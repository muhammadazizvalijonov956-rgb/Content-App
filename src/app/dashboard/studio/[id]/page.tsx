import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { StudioWorkspace } from "@/components/studio/StudioWorkspace";
import { getDailyTtsUsage } from "@/lib/audio/quota";
import type { Project, TtsQuota } from "@/lib/types/project";

interface StudioPageProps {
  params: Promise<{ id: string }>;
}

async function StudioLoader({ params }: StudioPageProps) {
  await connection();
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const { data } = await supabase
    .from("projects")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (!data) {
    notFound();
  }

  const initialTtsQuota = await getDailyTtsUsage(supabase, user.id);

  return <StudioWorkspace initialProject={data as Project} initialTtsQuota={initialTtsQuota} />;
}

export default function StudioPage({ params }: StudioPageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-canvas font-mono text-xs text-muted">
          Opening studio...
        </div>
      }
    >
      <StudioLoader params={params} />
    </Suspense>
  );
}