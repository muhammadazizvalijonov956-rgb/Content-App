"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type {
  MusicTrackId,
  SceneItem,
  VideoStyleId,
  VoiceId,
  CaptionStyleId,
} from "@/lib/types/project";

export async function saveStudioProjectAction(input: {
  projectId: string;
  title: string;
  topic: string;
  style: VideoStyleId;
  voice: VoiceId;
  musicTrack: MusicTrackId;
  captionStyle: CaptionStyleId;
  sfxEnabled: boolean;
  scenes: SceneItem[];
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  const { error } = await supabase
    .from("projects")
    .update({
      title: input.title.trim().slice(0, 80) || "Untitled Short",
      topic: input.topic.trim(),
      style: input.style,
      voice: input.voice,
      music_track: input.musicTrack,
      sfx_enabled: input.sfxEnabled,
      caption_style: input.captionStyle,
      scenes: input.scenes,
      status: input.scenes.length > 0 ? "scripted" : "draft",
    })
    .eq("id", input.projectId)
    .eq("user_id", user.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/studio/${input.projectId}`);
  return { success: true };
}

export async function logExportAction(input: {
  projectId: string;
  format: "mp4" | "webm";
  status: "rendered" | "failed";
  errorMessage?: string;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  // Verify project ownership
  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id")
    .eq("id", input.projectId)
    .eq("user_id", user.id)
    .single();

  if (projectError || !project) {
    return { error: "Project not found" };
  }

  // Log the export
  const { error: insertError } = await supabase
    .from("export_logs")
    .insert({
      user_id: user.id,
      project_id: input.projectId,
      format: input.format,
      status: input.status,
      error_message: input.errorMessage ?? null,
    });

  if (insertError) {
    return { error: insertError.message };
  }

  // If rendered successfully, update project status to "rendered"
  if (input.status === "rendered") {
    await supabase
      .from("projects")
      .update({ status: "rendered" })
      .eq("id", input.projectId)
      .eq("user_id", user.id);
  }

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/studio/${input.projectId}`);
  return { success: true };
}