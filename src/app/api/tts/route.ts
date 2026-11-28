import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  hashNarration,
  synthesizeSceneSpeech,
} from "@/lib/audio/elevenlabs";
import { getDailyTtsUsage, DAILY_TTS_CHAR_LIMIT } from "@/lib/audio/quota";
import type { SceneItem, VoiceId } from "@/lib/types/project";

const MAX_CHARS_PER_REQUEST = 2200;

export async function POST(request: Request) {
  try {
    const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: "ELEVENLABS_API_KEY is missing in .env.local." },
        { status: 500 }
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Explicitly type supabase for getDailyTtsUsage
    const typedSupabase = supabase as Awaited<ReturnType<typeof createClient>>;

    const body = await request.json();
    const projectId = typeof body?.projectId === "string" ? body.projectId : "";
    const voice = (body?.voice ?? "marcus") as VoiceId;
    const incomingScenes = Array.isArray(body?.scenes)
      ? (body.scenes as SceneItem[])
      : null;

    if (!projectId) {
      return NextResponse.json({ error: "Missing projectId" }, { status: 400 });
    }

    // 1. Verify project ownership
    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("id, scenes, voice")
      .eq("id", projectId)
      .eq("user_id", user.id)
      .single();

    if (projectError || !project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const scenes: SceneItem[] =
      incomingScenes && incomingScenes.length > 0
        ? incomingScenes
        : Array.isArray(project.scenes)
          ? (project.scenes as SceneItem[])
          : [];

    if (scenes.length === 0) {
      return NextResponse.json(
        { error: "Generate or add scenes before voicing." },
        { status: 400 }
      );
    }

    // 2. Count only uncached characters to guard your credits
    let charsToSynthesize = 0;
    for (const scene of scenes) {
      const text = scene.narration?.trim() ?? "";
      const hash = hashNarration(voice, text);
      if (text && !(scene.audioUrl && scene.audioHash === hash)) {
        charsToSynthesize += text.length;
      }
    }

    if (charsToSynthesize > MAX_CHARS_PER_REQUEST) {
      return NextResponse.json(
        {
          error: `Script is too long for one voiceover pass (${charsToSynthesize} chars; max ${MAX_CHARS_PER_REQUEST}). Tighten your scenes first.`,
        },
        { status: 400 }
      );
    }

    // Quota check: enforce daily TTS character limit
    const quota = await getDailyTtsUsage(supabase, user.id);
    if (charsToSynthesize > 0 && quota.usedToday + charsToSynthesize > DAILY_TTS_CHAR_LIMIT) {
      return NextResponse.json(
        {
          error: `Daily voiceover limit reached (${quota.usedToday}/${DAILY_TTS_CHAR_LIMIT} chars used today). Resets at midnight UTC.`,
          ttsQuota: quota,
        },
        { status: 429 }
      );
    }

    // 3. Synthesize only changed/unvoiced scenes & upload to Supabase Storage
    const updatedScenes: SceneItem[] = [];
    let generatedCount = 0;
    let cachedCount = 0;
    let charsSynthesized = 0;

    for (const scene of scenes) {
      const text = scene.narration?.trim() ?? "";
      if (!text) {
        updatedScenes.push(scene);
        continue;
      }

      const hash = hashNarration(voice, text);

      if (scene.audioUrl && scene.audioHash === hash) {
        cachedCount++;
        updatedScenes.push(scene);
        continue;
      }

      const hasCachedAudio =
       Boolean(scene.audioUrl) &&
       scene.audioHash === hash &&
       Array.isArray(scene.words) &&
       scene.words.length > 0;

      const { buffer, durationSec, words } = await synthesizeSceneSpeech({
        text,
        voice,
        apiKey,
      });

      charsSynthesized += text.length;

      const storagePath = `${user.id}/${projectId}/${scene.id}-${hash}.mp3`;

      const { error: uploadError } = await supabase.storage
        .from("voiceovers")
        .upload(storagePath, buffer, {
          contentType: "audio/mpeg",
          upsert: true,
        });

      if (uploadError) {
        throw new Error(
          `Supabase Storage upload failed: ${uploadError.message}`
        );
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from("voiceovers").getPublicUrl(storagePath);

      generatedCount++;
      updatedScenes.push({
        ...scene,
        durationSec,
        audioUrl: publicUrl,
        audioHash: hash,
        words: hasCachedAudio ? scene.words : words,
      });
    }

    // 4. Persist synced scenes & audio URLs to Postgres
    const { error: updateError } = await supabase
      .from("projects")
      .update({
        voice,
        scenes: updatedScenes,
        status: "scripted",
      })
      .eq("id", projectId)
      .eq("user_id", user.id);

    if (updateError) {
      return NextResponse.json(
        { error: `Audio created, but failed to save: ${updateError.message}` },
        { status: 500 }
      );
    }

    // Log TTS usage if any characters were synthesized
    if (charsSynthesized > 0) {
      await supabase.from("tts_usage").insert({
        user_id: user.id,
        project_id: projectId,
        chars_used: charsSynthesized,
      });
    }

    // Return updated quota
    const updatedQuota = await getDailyTtsUsage(supabase, user.id);

    return NextResponse.json({
      scenes: updatedScenes,
      generatedCount,
      cachedCount,
      ttsQuota: updatedQuota,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Voiceover failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}