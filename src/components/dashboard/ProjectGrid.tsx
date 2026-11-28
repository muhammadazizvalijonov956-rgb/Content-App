"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  Copy,
  Loader2,
  Pencil,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  deleteProjectAction,
  duplicateProjectAction,
  renameProjectAction,
} from "@/app/dashboard/actions";
import { VIDEO_STYLES, VOICES, type Project } from "@/lib/types/project";

interface ProjectGridProps {
  projects: Project[];
}

export function ProjectGrid({ projects }: ProjectGridProps) {
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const filtered = projects.filter((p) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      p.title.toLowerCase().includes(q) ||
      p.topic.toLowerCase().includes(q)
    );
  });

  const startRename = (project: Project) => {
    setEditingId(project.id);
    setDraftTitle(project.title);
    setConfirmDeleteId(null);
  };

  const commitRename = (projectId: string) => {
    if (!draftTitle.trim()) {
      setEditingId(null);
      return;
    }
    startTransition(async () => {
      await renameProjectAction(projectId, draftTitle);
      setEditingId(null);
    });
  };

  const handleDelete = (projectId: string) => {
    startTransition(async () => {
      await deleteProjectAction(projectId);
      setConfirmDeleteId(null);
    });
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-serif text-3xl tracking-tight text-ink">
            Your Projects
          </h2>
          <p className="text-xs text-subtle">
            {projects.length} {projects.length === 1 ? "project" : "projects"} saved
            in your studio
          </p>
        </div>

        {projects.length > 0 && (
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-subtle" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter projects..."
              className="w-full rounded-xl border border-ink/10 bg-surface py-2 pr-3 pl-9 text-xs text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
            />
          </div>
        )}
      </div>

      {/* Empty State */}
      {projects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-ink/12 bg-surface/40 px-6 py-14 text-center">
          <p className="font-serif text-2xl text-ink">Your desk is clear.</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Pick one of the quick briefs above or type your own idea to spin up
            your first 9:16 project in Supabase.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-ink/10 bg-surface/40 px-6 py-10 text-center text-sm text-muted">
          No projects match &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((project) => {
            const styleMeta =
              VIDEO_STYLES.find((s) => s.id === project.style) ?? VIDEO_STYLES[0];
            const voiceMeta =
              VOICES.find((v) => v.id === project.voice) ?? VOICES[0];
            const sceneCount = Array.isArray(project.scenes)
              ? project.scenes.length
              : 0;
            const isEditing = editingId === project.id;
            const isConfirmingDelete = confirmDeleteId === project.id;

            return (
              <article
                key={project.id}
                className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-ink/10 bg-surface transition-colors hover:border-ink/22"
              >
                {/* Editorial Visual Header Strip */}
                <Link
                  href={`/dashboard/studio/${project.id}`}
                  className={`film-grain relative block h-36 bg-gradient-to-br ${styleMeta.gradient} p-4`}
                >
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest">
                    <span
                      className={`rounded border px-2 py-0.5 ${
                        project.status === "rendered"
                          ? "border-sand/30 bg-sand/15 text-sand"
                          : project.status === "scripted"
                          ? "border-accent/30 bg-accent/15 text-accent"
                          : "border-ink/15 bg-canvas/50 text-sand"
                      }`}
                    >
                      {project.status}
                    </span>
                    <span className="text-muted">{sceneCount} scenes</span>
                  </div>

                  <p className="mt-4 line-clamp-2 font-serif text-2xl leading-tight text-ink">
                    {project.title}
                  </p>

                  <span className="absolute right-3 bottom-3 flex h-7 w-7 items-center justify-center rounded-full border border-ink/15 bg-canvas/70 text-ink opacity-80 transition-all group-hover:border-sand group-hover:opacity-100">
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </Link>

                {/* Card Body & Controls */}
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    {isEditing ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={draftTitle}
                          autoFocus
                          onChange={(e) => setDraftTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") commitRename(project.id);
                            if (e.key === "Escape") setEditingId(null);
                          }}
                          className="w-full rounded-lg border border-accent bg-canvas px-2.5 py-1 text-sm text-ink focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => commitRename(project.id)}
                          aria-label="Save title"
                          className="cursor-pointer rounded-lg bg-ink p-1.5 text-canvas"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          aria-label="Cancel rename"
                          className="cursor-pointer rounded-lg border border-ink/10 p-1.5 text-muted hover:text-ink"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <p className="line-clamp-2 text-xs leading-relaxed text-muted">
                        {project.topic}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-ink/8 pt-3">
                    <span className="font-mono text-[10px] text-subtle">
                      {styleMeta.name} · {voiceMeta.name}
                    </span>

                    <div className="flex items-center gap-1">
                      {isConfirmingDelete ? (
                        <>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleDelete(project.id)}
                            className="cursor-pointer rounded-md bg-accent px-2 py-1 text-[11px] font-medium text-canvas"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="cursor-pointer rounded-md px-2 py-1 text-[11px] text-muted hover:text-ink"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => startRename(project)}
                            aria-label="Rename project"
                            className="cursor-pointer rounded-md p-1.5 text-subtle transition-colors hover:bg-elevated hover:text-ink"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={duplicatingId === project.id || isPending}
                            onClick={() => {
                              setDuplicatingId(project.id);
                              startTransition(async () => {
                                const res = await duplicateProjectAction(project.id);
                                if (res?.error) {
                                  // Error handling could be improved with toast
                                  console.error("Duplicate failed:", res.error);
                                }
                                setDuplicatingId(null);
                              });
                            }}
                            aria-label="Duplicate project"
                            className="cursor-pointer rounded-md p-1.5 text-subtle transition-colors hover:bg-elevated hover:text-sand disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {duplicatingId === project.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteId(project.id);
                              setEditingId(null);
                            }}
                            aria-label="Delete project"
                            className="cursor-pointer rounded-md p-1.5 text-subtle transition-colors hover:bg-elevated hover:text-accent"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}