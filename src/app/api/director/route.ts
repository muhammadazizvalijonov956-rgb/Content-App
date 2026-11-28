import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateScriptWithPool } from "@/lib/ai/director";
import type { VideoStyleId, VoiceId } from "@/lib/types/project";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const projectId = typeof body?.projectId === "string" ? body.projectId : "";
    const topicOverride = typeof body?.topic === "string" ? body.topic.trim() : "";

    if (!projectId) {
      return NextResponse.json({ error: "Missing projectId" }, { status: 400 });
    }

    // 1. Verify project ownership
    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("*")
      .eq("id", projectId)
      .eq("user_id", user.id)
      .single();

    if (projectError || !project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    // 2. Enforce daily free-tier rate limit per user
    const dailyLimit = Number(process.env.FREE_DAILY_GENERATION_LIMIT ?? 10);
    const sinceIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    const { count, error: countError } = await supabase
      .from("ai_usage_logs")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gte("created_at", sinceIso);

    if (!countError && (count ?? 0) >= dailyLimit) {
      return NextResponse.json(
        {
          error: `Daily free limit reached (${dailyLimit} generations / 24h). Try again tomorrow or upgrade later.`,
        },
        { status: 429 }
      );
    }

    const effectiveTopic = topicOverride.length >= 5 ? topicOverride : project.topic;
    const style = (body?.style ?? project.style) as VideoStyleId;
    const voice = (body?.voice ?? project.voice) as VoiceId;

    // 3. Call AI Director with key-pool failover
    const { scenes } = await generateScriptWithPool({
      topic: effectiveTopic,
      style,
      voice,
    });

    // 4. Persist scenes + log usage
    const { error: updateError } = await supabase
      .from("projects")
      .update({
        topic: effectiveTopic,
        style,
        voice,
        scenes,
        status: "scripted",
      })
      .eq("id", projectId)
      .eq("user_id", user.id);

    if (updateError) {
      return NextResponse.json(
        { error: `Generated script, but failed to save: ${updateError.message}` },
        { status: 500 }
      );
    }

    await supabase.from("ai_usage_logs").insert({
      user_id: user.id,
      project_id: projectId,
    });

    return NextResponse.json({
      scenes,
      remainingToday: Math.max(0, dailyLimit - ((count ?? 0) + 1)),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "AI Director failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}