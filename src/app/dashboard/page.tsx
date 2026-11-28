import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { BrandLogo } from "@/components/BrandLogo";
import { PromptComposer } from "@/components/dashboard/PromptComposer";
import { ProjectGrid } from "@/components/dashboard/ProjectGrid";
import { ProfileMenu } from "@/components/dashboard/ProfileMenu";
import { getDailyTtsUsage } from "@/lib/audio/quota";
import type { Project } from "@/lib/types/project";

interface ExportLog {
  id: string;
  project_id: string;
  format: string;
  status: "rendered" | "failed";
  error_message: string | null;
  created_at: string;
  projects: Pick<Project, "id" | "title" | "status"> | null;
}

interface RawExportLog {
  id: string;
  project_id: string;
  format: string;
  status: "rendered" | "failed";
  error_message: string | null;
  created_at: string;
  projects: Array<Pick<Project, "id" | "title" | "status">> | null;
}

async function DashboardContent() {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const { data: projects, error } = await supabase
    .from("projects")
    .select("*")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });

  // Fetch recent export logs (last 8)
  const { data: exportLogs } = await supabase
    .from("export_logs")
    .select("id, project_id, format, status, error_message, created_at, projects:project_id (id, title, status)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(8);

  // Fetch TTS quota
  const ttsQuota = await getDailyTtsUsage(supabase, user.id);

  const displayName =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.email?.split("@")[0] ||
    "Creator";

  const avatarUrl = user.user_metadata?.avatar_url || null;

  const firstName = displayName.split(" ")[0];

  const recentExports: ExportLog[] = ((exportLogs as RawExportLog[]) ?? []).map(log => ({
    ...log,
    projects: log.projects?.[0] ?? null,
  }));

  const projectCount = (projects as Project[])?.length ?? 0;
  const exportCount = recentExports.length;

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Studio Top Bar */}
      <header className="sticky top-0 z-40 border-b border-ink/8 bg-canvas/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-6">
            <Link href="/dashboard">
              <BrandLogo size="sm" />
            </Link>
            <span className="hidden rounded-md border border-ink/10 bg-surface px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-muted sm:inline-block">
              Beta Studio
            </span>
          </div>

          <div className="flex items-center gap-4">
            <ProfileMenu
              user={{
                id: user.id,
                email: user.email ?? "",
                displayName,
                avatarUrl,
              }}
              ttsQuota={ttsQuota}
              stats={{
                projectCount,
                exportCount,
              }}
            />
          </div>
        </div>
      </header>

      {/* Workspace Main */}
      <main className="mx-auto max-w-6xl space-y-12 px-6 py-10">
        <section className="space-y-1.5">
          <p className="font-mono text-xs uppercase tracking-widest text-subtle">
            Director&apos;s Desk
          </p>
          <h1 className="font-serif text-4xl tracking-tight text-ink sm:text-5xl">
            Good to see you,{" "}
            <span className="italic text-sand">{firstName}</span>.
          </h1>
        </section>

        <PromptComposer />

        {error && (
          <div className="rounded-xl border border-accent/40 bg-accent/10 p-4 text-sm text-sand">
            Database error loading projects: {error.message}
          </div>
        )}

        <ProjectGrid projects={(projects as Project[]) ?? []} />

        {/* Recent Exports */}
        {recentExports.length > 0 && (
          <section id="recent-exports" className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl tracking-tight text-ink">Recent Exports</h2>
              <span className="font-mono text-[11px] text-subtle">
                {recentExports.length} export{recentExports.length !== 1 ? "s" : ""}
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {recentExports.map((log) => (
                <article
                  key={log.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-ink/10 bg-surface p-4 transition-colors hover:border-ink/22"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-[10px] uppercase tracking-widest text-accent">
                        {log.format.toUpperCase()}
                      </p>
                      <p className="mt-1 line-clamp-1 font-serif text-lg text-ink">
                        {log.projects?.title ?? "Unknown project"}
                      </p>
                      <p className="mt-1 font-mono text-[11px] text-subtle">
                        {new Date(log.created_at).toLocaleString("en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                    <span
                      className={`flex-shrink-0 inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] ${
                        log.status === "rendered"
                          ? "bg-sand/15 text-sand"
                          : "bg-accent/15 text-accent"
                      }`}
                    >
                      {log.status === "rendered" ? (
                        <>
                          <span className="relative h-1.5 w-1.5 rounded-full bg-sand" />
                          Rendered
                        </>
                      ) : (
                        <>
                          <span className="relative h-1.5 w-1.5 rounded-full bg-accent" />
                          Failed
                        </>
                      )}
                    </span>
                  </div>
                  {log.error_message && log.status === "failed" && (
                    <p className="mt-3 text-[11px] text-accent/80">{log.error_message}</p>
                  )}
                  <div className="mt-3 flex items-center justify-end gap-2">
                    <Link
                      href={`/dashboard/studio/${log.project_id}`}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-ink/10 bg-surface px-2.5 py-1 text-xs text-muted transition-colors hover:border-ink/25 hover:text-ink"
                    >
                      <ArrowUpRight className="h-3 w-3" />
                      Open
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-canvas font-mono text-xs text-muted">
          Loading director&apos;s desk...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}