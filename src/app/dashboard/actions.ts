"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { VideoStyleId, VoiceId, Project } from "@/lib/types/project";

export async function createProjectAction(input: {
  topic: string;
  title?: string;
  style: VideoStyleId;
  voice: VoiceId;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const cleanTopic = input.topic.trim();
  if (cleanTopic.length < 5) {
    return { error: "Give the AI Director at least a short sentence to work with." };
  }

  const derivedTitle =
    input.title?.trim() ||
    cleanTopic.split(/[.!?\n]/)[0].slice(0, 64).trim() ||
    "Untitled Short";

  const { data, error } = await supabase
    .from("projects")
    .insert({
      user_id: user.id,
      title: derivedTitle,
      topic: cleanTopic,
      style: input.style,
      voice: input.voice,
      status: "draft",
      scenes: [],
    })
    .select("id")
    .single();

  if (error || !data) {
    return { error: error?.message || "Failed to create project." };
  }

  revalidatePath("/dashboard");
  redirect(`/dashboard/studio/${data.id}`);
}

export async function renameProjectAction(projectId: string, newTitle: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  const cleanTitle = newTitle.trim().slice(0, 80);
  if (!cleanTitle) {
    return { error: "Title cannot be empty." };
  }

  const { error } = await supabase
    .from("projects")
    .update({ title: cleanTitle })
    .eq("id", projectId)
    .eq("user_id", user.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/dashboard");
  return { success: true };
}

export async function deleteProjectAction(projectId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  const { error } = await supabase
    .from("projects")
    .delete()
    .eq("id", projectId)
    .eq("user_id", user.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/dashboard");
  return { success: true };
}

export async function duplicateProjectAction(projectId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  // Fetch the original project
  const { data: project, error: fetchError } = await supabase
    .from("projects")
    .select("*")
    .eq("id", projectId)
    .eq("user_id", user.id)
    .single();

  if (fetchError || !project) {
    return { error: "Project not found" };
  }

  // Create a duplicate with "Copy of " prefix
  const duplicateTitle = project.title.startsWith("Copy of ")
    ? project.title
    : `Copy of ${project.title}`;

  const { data: newProject, error: insertError } = await supabase
    .from("projects")
    .insert({
      user_id: user.id,
      title: duplicateTitle.slice(0, 80),
      topic: project.topic,
      style: project.style,
      voice: project.voice,
      music_track: project.music_track,
      sfx_enabled: project.sfx_enabled,
      caption_style: project.caption_style,
      status: "draft",
      scenes: project.scenes,
    })
    .select("id")
    .single();

  if (insertError || !newProject) {
    return { error: insertError?.message || "Failed to duplicate project." };
  }

  revalidatePath("/dashboard");
  return { success: true, projectId: newProject.id };
}

export async function updateEmailAction(newEmail: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  const trimmedEmail = newEmail.trim().toLowerCase();

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(trimmedEmail)) {
    return { error: "Invalid email format." };
  }

  // Check if email is different from current
  if (trimmedEmail === user.email?.toLowerCase()) {
    return { error: "This is already your current email." };
  }

  const { error } = await supabase.auth.updateUser({
    email: trimmedEmail,
  });

  if (error) {
    return { error: error.message };
  }

  return { success: true };
}