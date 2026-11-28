"use client";

import { useState, useTransition } from "react";
import { ArrowRight, Film, Loader2, Mic } from "lucide-react";
import { createProjectAction } from "@/app/dashboard/actions";
import {
  STARTER_BLUEPRINTS,
  VIDEO_STYLES,
  VOICES,
  type VideoStyleId,
  type VoiceId,
} from "@/lib/types/project";

export function PromptComposer() {
  const [topic, setTopic] = useState("");
  const [style, setStyle] = useState<VideoStyleId>("editorial-essay");
  const [voice, setVoice] = useState<VoiceId>("marcus");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (topic.trim().length < 5) {
      setError("Write a short topic or idea first (at least 5 characters).");
      return;
    }

    startTransition(async () => {
      const res = await createProjectAction({ topic, style, voice });
      if (res?.error) {
        setError(res.error);
      }
    });
  };

  const applyBlueprint = (bp: (typeof STARTER_BLUEPRINTS)[number]) => {
    setTopic(bp.topic);
    setStyle(bp.style);
    setVoice(bp.voice);
    setError(null);
  };

  return (
    <section className="space-y-4">
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-ink/12 bg-surface p-5 shadow-2xl shadow-black/30 transition-colors focus-within:border-ink/25"
      >
        <div className="flex items-center justify-between pb-3">
          <label
            htmlFor="director-prompt"
            className="font-mono text-[11px] uppercase tracking-widest text-accent"
          >
            New 9:16 Project · AI Director
          </label>
          <span className="font-mono text-[11px] text-subtle">1080 × 1920</span>
        </div>

        <textarea
          id="director-prompt"
          rows={3}
          value={topic}
          onChange={(e) => {
            setTopic(e.target.value);
            if (error) setError(null);
          }}
          placeholder="What story are we directing today? e.g. Why the Concorde failed even though it was twice as fast as every jet..."
          className="w-full resize-none bg-transparent text-base leading-relaxed text-ink placeholder:text-subtle focus:outline-none"
        />

        {error && <p className="mt-2 text-xs text-accent">{error}</p>}

        {/* Controls Footer */}
        <div className="mt-4 flex flex-col gap-3 border-t border-ink/8 pt-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Style Picker */}
            <div className="flex items-center gap-2 rounded-xl border border-ink/10 bg-canvas px-3 py-1.5">
              <Film className="h-3.5 w-3.5 text-muted" />
              <select
                aria-label="Visual style"
                value={style}
                onChange={(e) => setStyle(e.target.value as VideoStyleId)}
                className="cursor-pointer bg-transparent text-xs font-medium text-ink focus:outline-none"
              >
                {VIDEO_STYLES.map((s) => (
                  <option key={s.id} value={s.id} className="bg-surface text-ink">
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Voice Picker */}
            <div className="flex items-center gap-2 rounded-xl border border-ink/10 bg-canvas px-3 py-1.5">
              <Mic className="h-3.5 w-3.5 text-muted" />
              <select
                aria-label="Narrator voice"
                value={voice}
                onChange={(e) => setVoice(e.target.value as VoiceId)}
                className="cursor-pointer bg-transparent text-xs font-medium text-ink focus:outline-none"
              >
                {VOICES.map((v) => (
                  <option key={v.id} value={v.id} className="bg-surface text-ink">
                    {v.name} · {v.tone}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-ink px-5 py-2.5 text-sm font-medium text-canvas transition-colors hover:bg-sand disabled:opacity-60"
          >
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Opening studio...
              </>
            ) : (
              <>
                Create project
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </form>

      {/* Starter Prompts Row */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[11px] uppercase tracking-wider text-subtle">
          Quick briefs:
        </span>
        {STARTER_BLUEPRINTS.map((bp) => (
          <button
            key={bp.title}
            type="button"
            onClick={() => applyBlueprint(bp)}
            className="cursor-pointer rounded-lg border border-ink/10 bg-surface/60 px-3 py-1.5 text-xs text-muted transition-colors hover:border-ink/25 hover:text-ink"
          >
            {bp.title}{" "}
            <span className="ml-1 font-mono text-[10px] text-subtle">{bp.tag}</span>
          </button>
        ))}
      </div>
    </section>
  );
}