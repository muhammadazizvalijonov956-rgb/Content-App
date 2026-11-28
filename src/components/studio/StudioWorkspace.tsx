"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Player, type PlayerRef } from "@remotion/player";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Download,
  Film,
  LayoutTemplate,
  Loader2,
  Mic,
  Music,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Save,
  ImagePlus,
  Captions,
  Shield,
  Sparkles,
  Trash2,
  Volume2,
  Wand2,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { saveStudioProjectAction, logExportAction } from "@/app/dashboard/studio/[id]/actions";
import {
  EditorialShort,
  VIDEO_FPS,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
} from "@/remotion/EditorialShort";
import {
  MUSIC_TRACKS,
  SCENE_LAYOUTS,
  SFX_PRESETS,
  VIDEO_STYLES,
  VOICES,
  CAPTION_STYLES,
  type CaptionStyleId,
  type MusicTrackId,
  type Project,
  type SceneItem,
  type SceneLayoutId,
  type SfxPresetId,
  type TtsQuota,
  type VideoStyleId,
  type VoiceId,
} from "@/lib/types/project";
import { SafeZoneOverlay } from "@/components/studio/SafeZoneOverlay";

interface StudioWorkspaceProps {
  initialProject: Project;
  initialTtsQuota?: TtsQuota;
}

export function StudioWorkspace({ initialProject, initialTtsQuota }: StudioWorkspaceProps) {
  const playerRef = useRef<PlayerRef>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [title, setTitle] = useState(initialProject.title);
  const [topic, setTopic] = useState(initialProject.topic);
  const [style, setStyle] = useState<VideoStyleId>(initialProject.style);
  const [voice, setVoice] = useState<VoiceId>(initialProject.voice);
  const [musicTrack, setMusicTrack] = useState<MusicTrackId>(
    initialProject.music_track ?? "warm-cinema"
  );
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(
    initialProject.sfx_enabled ?? true
  );
  const [captionStyle, setCaptionStyle] = useState<CaptionStyleId>(
    (initialProject.caption_style as CaptionStyleId | null | undefined) ??
      "editorial-card"
  );
  const [showSafeZone, setShowSafeZone] = useState(false);
  const [uploadingSceneId, setUploadingSceneId] = useState<string | null>(null);

  const [scenes, setScenes] = useState<SceneItem[]>(
    Array.isArray(initialProject.scenes) ? initialProject.scenes : []
  );

  const [activeSceneIndex, setActiveSceneIndex] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isVoicing, setIsVoicing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [ttsQuota, setTtsQuota] = useState<TtsQuota | null>(initialTtsQuota ?? null);
  const [dirty, setDirty] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [isSaving, startSaveTransition] = useTransition();

  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [encodedFrames, setEncodedFrames] = useState(0);

  const voicedCount = useMemo(
    () => scenes.filter((s) => Boolean(s.audioUrl)).length,
    [scenes]
  );

  const hasAudio = voicedCount > 0 || musicTrack !== "none" || sfxEnabled;

  const totalDurationSec = useMemo(
    () =>
      Math.round(
        scenes.reduce((sum, s) => sum + (s.durationSec || 6), 0) * 10
      ) / 10,
    [scenes]
  );

  const durationInFrames = useMemo(
    () => Math.max(VIDEO_FPS * 3, Math.round(totalDurationSec * VIDEO_FPS)),
    [totalDurationSec]
  );

  const inputProps = useMemo(
    () => ({ title, style, voice, musicTrack, sfxEnabled, scenes, captionStyle }),
    [title, style, voice, musicTrack, sfxEnabled, scenes, captionStyle]
  );

  const previewSfx = (preset: SfxPresetId) => {
    const file =
      preset === "auto" ? "whoosh" : preset === "none" ? null : preset;
    if (!file) return;
    const audio = new window.Audio(`/audio/sfx/${file}.wav`);
    audio.volume = 0.9;
    audio.play().catch(() => {});
  };

  const handleUploadSceneBg = async (index: number, file: File) => {
    const scene = scenes[index];
    if (!scene) return;

    setError(null);
    setUploadingSceneId(scene.id);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("projectId", initialProject.id);
      formData.append("sceneId", scene.id);

      const res = await fetch("/api/media/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Failed to upload background image.");
        return;
      }

      updateScene(index, {
        bgImageUrl: data.publicUrl,
        bgDim: scene.bgDim ?? 0.65,
      });
    } catch {
      setError("Network error uploading background image.");
    } finally {
      setUploadingSceneId(null);
    }
  };

  const jumpToScene = (index: number) => {
    let startFrame = 0;
    for (let i = 0; i < index; i++) {
      startFrame += Math.round((scenes[i]?.durationSec || 6) * VIDEO_FPS);
    }
    setActiveSceneIndex(index);
    playerRef.current?.seekTo(startFrame);
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    setError(null);
    setStatusBanner(null);
    playerRef.current?.pause();

    try {
      const res = await fetch("/api/director", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: initialProject.id,
          topic,
          style,
          voice,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data?.error || "Failed to generate script.");
        return;
      }

      setScenes(data.scenes);
      setActiveSceneIndex(0);
      setDirty(false);

      setTimeout(() => {
        playerRef.current?.seekTo(0);
        playerRef.current?.play();
      }, 100);
    } catch {
      setError("Network error contacting AI Director.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateVoiceover = async () => {
    if (scenes.length === 0) {
      setError("Generate or add scenes before creating voiceovers.");
      return;
    }

    setIsVoicing(true);
    setError(null);
    setStatusBanner(null);
    playerRef.current?.pause();

    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: initialProject.id,
          voice,
          scenes,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data?.error || "Failed to synthesize voiceover.");
        if (data.ttsQuota) setTtsQuota(data.ttsQuota);
        return;
      }

      setScenes(data.scenes);
      setDirty(false);
      if (data.ttsQuota) setTtsQuota(data.ttsQuota);
      setStatusBanner(
        data.generatedCount > 0
          ? `Voiced ${data.generatedCount} scene${data.generatedCount === 1 ? "" : "s"} (${data.cachedCount} reused from cache). Durations auto-synced.`
          : "All scenes already have up-to-date voiceovers (0 credits used)."
      );

      setTimeout(() => {
        playerRef.current?.seekTo(0);
        playerRef.current?.play();
      }, 150);
    } catch {
      setError("Network error contacting Voiceover engine.");
    } finally {
      setIsVoicing(false);
    }
  };

  const handleSave = () => {
    setError(null);
    startSaveTransition(async () => {
      const res = await saveStudioProjectAction({
        projectId: initialProject.id,
        title,
        topic,
        style,
        voice,
        musicTrack,
        sfxEnabled,
        scenes,
        captionStyle: "editorial-card"
      });

      if (res?.error) {
        setError(res.error);
        return;
      }

      setDirty(false);
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 2000);
    });
  };

  const handleExportMp4 = async () => {
    if (scenes.length === 0) {
      setError("Generate or add at least one scene before exporting.");
      return;
    }

    setError(null);
    setStatusBanner(null);
    setIsExporting(true);
    setExportProgress(0);
    setEncodedFrames(0);
    playerRef.current?.pause();

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const { canRenderMediaOnWeb, renderMediaOnWeb } = await import(
        "@remotion/web-renderer"
      );

      const support = await canRenderMediaOnWeb({
        container: "mp4",
        videoCodec: "h264",
        width: VIDEO_WIDTH,
        height: VIDEO_HEIGHT,
        muted: !hasAudio,
      });

      if (!support.canRender) {
        const reason =
          support.issues?.[0]?.message ||
          "Your browser does not support WebCodecs H.264/AAC MP4 encoding. Try desktop Chrome or Edge.";
        setError(reason);
        return;
      }

      const { getBlob } = await renderMediaOnWeb({
        composition: {
          id: "EditorialShort",
          component: EditorialShort,
          durationInFrames,
          fps: VIDEO_FPS,
          width: VIDEO_WIDTH,
          height: VIDEO_HEIGHT,
          defaultProps: inputProps,
        },
        inputProps,
        container: "mp4",
        videoCodec: "h264",
        videoBitrate: "high",
        muted: !hasAudio,
        signal: controller.signal,
        onProgress: ({ encodedFrames: frames }) => {
          setEncodedFrames(frames);
          setExportProgress(
            Math.min(100, Math.round((frames / durationInFrames) * 100))
          );
        },
      });

      const blob = await getBlob();
      const url = URL.createObjectURL(blob);
      const safeName =
        title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") || "contentapp-short";

      const link = document.createElement("a");
      link.href = url;
      link.download = `${safeName}-1080x1920.mp4`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);

      setExportProgress(100);
      setStatusBanner(
        `Exported ${safeName}-1080x1920.mp4 (${hasAudio ? "with synced AAC audio" : "silent"})`
      );

      // Log successful export
      try {
        await logExportAction({
          projectId: initialProject.id,
          format: "mp4",
          status: "rendered",
        });
      } catch (logErr) {
        console.warn("Failed to log export:", logErr);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setStatusBanner("Export canceled.");
      } else {
        const msg = err instanceof Error ? err.message : "MP4 export failed.";
        setError(`Export failed: ${msg}`);

        // Log failed export
        try {
          await logExportAction({
            projectId: initialProject.id,
            format: "mp4",
            status: "failed",
            errorMessage: msg,
          });
        } catch (logErr) {
          console.warn("Failed to log failed export:", logErr);
        }
      }
    } finally {
      setIsExporting(false);
      abortRef.current = null;
    }
  };

  const handleCancelExport = () => {
    abortRef.current?.abort();
  };

  const updateScene = (index: number, patch: Partial<SceneItem>) => {
    setScenes((prev) =>
      prev.map((scene, idx) => (idx === index ? { ...scene, ...patch } : scene))
    );
    setDirty(true);
  };

  const changeSceneLayout = (index: number, nextLayout: SceneLayoutId) => {
    const current = scenes[index];
    if (!current) return;

    const patch: Partial<SceneItem> = { layout: nextLayout };

    if (nextLayout === "stat-counter" && current.statNumber === undefined) {
      patch.statNumber = 100;
      patch.statSuffix = "%";
      patch.statLabel = current.headline;
    }
    if (nextLayout === "comparison-bars" && !current.compareLeft) {
      patch.compareLeft = { label: "Old Way", value: 80, display: "4 HRS" };
      patch.compareRight = { label: "New Way", value: 15, display: "2 MIN" };
    }
    if (
      nextLayout === "bullet-stack" &&
      (!current.bullets || current.bullets.length === 0)
    ) {
      patch.bullets = [
        "Instant paced scenes",
        "Editorial motion graphics",
        "1080×1920 MP4 export",
      ];
    }

    updateScene(index, patch);
  };

  const moveScene = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= scenes.length) return;
    setScenes((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
    setActiveSceneIndex(target);
    setDirty(true);
  };

  const addScene = () => {
    const nextNum = String(scenes.length + 1).padStart(2, "0");
    const newScene: SceneItem = {
      id: crypto.randomUUID(),
      label: `SCENE ${nextNum}`,
      layout: "editorial-hero",
      headline: "New scene headline",
      narration: "Write your voiceover sentence for this beat.",
      visualStat: `BEAT ${nextNum}`,
      durationSec: 6,
      sfxPreset: "auto",
    };
    setScenes((prev) => [...prev, newScene]);
    setDirty(true);
    setTimeout(() => jumpToScene(scenes.length), 50);
  };

  const removeScene = (index: number) => {
    setScenes((prev) => prev.filter((_, idx) => idx !== index));
    setActiveSceneIndex(0);
    setDirty(true);
  };

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Studio Top Bar */}
      <header className="sticky top-0 z-40 border-b border-ink/8 bg-canvas/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-ink/12 bg-surface px-3 py-1.5 text-xs text-muted transition-colors hover:border-ink/25 hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Desk
            </Link>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setDirty(true);
              }}
              aria-label="Project title"
              className="min-w-0 flex-1 truncate rounded-lg bg-transparent px-2 py-1 font-serif text-xl text-ink focus:bg-surface focus:outline-none sm:text-2xl"
            />
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving || !dirty}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors ${
                dirty
                  ? "border border-ink/25 bg-elevated text-ink hover:border-sand"
                  : "border border-ink/10 bg-surface text-muted"
              } disabled:cursor-default disabled:opacity-70`}
            >
              {isSaving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : justSaved ? (
                <Check className="h-3.5 w-3.5 text-accent" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              {isSaving
                ? "Saving..."
                : justSaved
                  ? "Saved"
                  : dirty
                    ? "Save"
                    : "Saved"}
            </button>

            <button
              type="button"
              onClick={handleExportMp4}
              disabled={isExporting || isVoicing || scenes.length === 0}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-xs font-medium text-canvas transition-colors hover:bg-sand disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isExporting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Rendering {exportProgress}%
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" />
                  Export 1080p MP4
                </>
              )}
            </button>

            <div className="hidden sm:block">
              <BrandLogo showWordmark={false} size="sm" />
            </div>
          </div>
        </div>

        {isExporting && (
          <div className="border-t border-ink/8 bg-surface px-6 py-2.5">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
              <div className="flex flex-1 items-center gap-3">
                <span className="font-mono text-[11px] text-sand">
                  Encoding {hasAudio ? "H.264 + AAC" : "H.264"} 1080×1920 ·{" "}
                  {encodedFrames} / {durationInFrames} frames ({exportProgress}%)
                </span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/12">
                  <div
                    className="h-full rounded-full bg-accent transition-all duration-150"
                    style={{ width: `${exportProgress}%` }}
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={handleCancelExport}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-ink/15 px-2.5 py-1 text-[11px] text-muted hover:text-ink"
              >
                <X className="h-3 w-3" />
                Cancel
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Split-Screen Studio */}
      <main className="mx-auto grid max-w-7xl gap-8 px-6 py-8 lg:grid-cols-12">
        {/* LEFT COLUMN */}
        <div className="space-y-6 lg:col-span-7">
          {statusBanner && (
            <div className="flex items-center justify-between rounded-xl border border-sand/30 bg-surface px-4 py-3 text-xs text-sand">
              <span>{statusBanner}</span>
              <button
                type="button"
                onClick={() => setStatusBanner(null)}
                className="cursor-pointer text-muted hover:text-ink"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* AI Director Control Box */}
          <section className="rounded-2xl border border-ink/10 bg-surface p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-widest text-accent">
                AI Director · Multi-Layout 2D Engine
              </span>
              {ttsQuota && (
                <span className="font-mono text-[11px] text-subtle">
                  {ttsQuota.remainingChars.toLocaleString("en-US")} TTS chars left today
                </span>
              )}
            </div>

            <textarea
              rows={2}
              value={topic}
              onChange={(e) => {
                setTopic(e.target.value);
                setDirty(true);
              }}
              className="mt-2.5 w-full resize-none rounded-xl border border-ink/10 bg-canvas px-3.5 py-2.5 text-sm leading-relaxed text-ink focus:border-accent focus:outline-none"
              placeholder="Describe the story, hook, or facts you want covered..."
            />

            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-2 rounded-lg border border-ink/10 bg-canvas px-2.5 py-1.5">
                  <Film className="h-3.5 w-3.5 text-muted" />
                  <select
                    aria-label="Visual style"
                    value={style}
                    onChange={(e) => {
                      setStyle(e.target.value as VideoStyleId);
                      setDirty(true);
                    }}
                    className="cursor-pointer bg-transparent text-xs text-ink focus:outline-none"
                  >
                    {VIDEO_STYLES.map((s) => (
                      <option key={s.id} value={s.id} className="bg-surface">
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2 rounded-lg border border-ink/10 bg-canvas px-2.5 py-1.5">
                  <Mic className="h-3.5 w-3.5 text-muted" />
                  <select
                    aria-label="Narrator voice"
                    value={voice}
                    onChange={(e) => {
                      setVoice(e.target.value as VoiceId);
                      setDirty(true);
                    }}
                    className="cursor-pointer bg-transparent text-xs text-ink focus:outline-none"
                  >
                    {VOICES.map((v) => (
                      <option key={v.id} value={v.id} className="bg-surface">
                        {v.name} · {v.tone}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2 rounded-lg border border-ink/10 bg-canvas px-2.5 py-1.5">
                  <Music className="h-3.5 w-3.5 text-muted" />
                  <select
                    aria-label="Background music"
                    value={musicTrack}
                    onChange={(e) => {
                      setMusicTrack(e.target.value as MusicTrackId);
                      setDirty(true);
                    }}
                    className="cursor-pointer bg-transparent text-xs text-ink focus:outline-none"
                  >
                    {MUSIC_TRACKS.map((m) => (
                      <option key={m.id} value={m.id} className="bg-surface">
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSfxEnabled((prev) => !prev);
                    setDirty(true);
                  }}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors ${
                    sfxEnabled
                      ? "border-accent/45 bg-accent/12 text-sand"
                      : "border-ink/10 bg-canvas text-subtle hover:text-muted"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  SFX {sfxEnabled ? "On" : "Off"}
                </button>
              </div>

              <div className="flex items-center gap-2 rounded-lg border border-ink/10 bg-canvas px-2.5 py-1.5">
                  <Captions className="h-3.5 w-3.5 text-muted" />
                  <select
                    aria-label="Caption style"
                    value={captionStyle}
                    onChange={(e) => {
                      setCaptionStyle(e.target.value as CaptionStyleId);
                      setDirty(true);
                    }}
                    className="cursor-pointer bg-transparent text-xs text-ink focus:outline-none"
                  >
                    {CAPTION_STYLES.map((c) => (
                      <option key={c.id} value={c.id} className="bg-surface">
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

              <button
                type="button"
                onClick={handleGenerate}
                disabled={isGenerating || isVoicing}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-accent px-4 py-2 text-xs font-medium text-canvas transition-colors hover:bg-accent-hover disabled:opacity-60"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Directing scenes...
                  </>
                ) : scenes.length > 0 ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5" />
                    Regenerate script
                  </>
                ) : (
                  <>
                    <Wand2 className="h-3.5 w-3.5" />
                    Generate script
                  </>
                )}
              </button>
            </div>

            {error && (
              <div className="mt-3 rounded-xl border border-accent/40 bg-accent/10 px-3.5 py-2.5 text-xs text-sand">
                {error}
              </div>
            )}
          </section>

          {/* Scene Cards List */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-2xl text-ink">Scene Cards</h2>
                <p className="font-mono text-[11px] text-subtle">
                  {scenes.length} scenes · {totalDurationSec}s · {voicedCount}/
                  {scenes.length} voiced
                </p>
              </div>

              <div className="flex items-center gap-2">
                {ttsQuota && (
                  <span className="inline-flex items-center gap-1 rounded-lg border border-ink/10 bg-surface px-2.5 py-1.5 font-mono text-[10px] text-subtle">
                    <Volume2 className="h-3 w-3" />
                    {ttsQuota.remainingChars.toLocaleString("en-US")} chars left today
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleGenerateVoiceover}
                  disabled={isVoicing || isGenerating || scenes.length === 0}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-accent/40 bg-accent/12 px-3 py-1.5 text-xs font-medium text-sand transition-colors hover:bg-accent/20 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isVoicing ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Voicing scenes...
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5 text-accent" />
                      {voicedCount > 0 ? "Sync Voiceover" : "Generate Voiceover"}
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={addScene}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-ink/12 bg-surface px-3 py-1.5 text-xs text-muted transition-colors hover:border-ink/25 hover:text-ink"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add scene
                </button>
              </div>
            </div>

            {scenes.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-ink/12 bg-surface/40 px-6 py-14 text-center">
                <p className="font-serif text-2xl text-ink">
                  No scenes directed yet.
                </p>
                <p className="mx-auto mt-2 max-w-sm text-xs leading-relaxed text-muted">
                  Click <strong className="text-ink">Generate script</strong>{" "}
                  above to generate paced 9:16 scenes, or add a scene manually.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {scenes.map((scene, idx) => {
                  const isActive = idx === activeSceneIndex;
                  const layout = scene.layout ?? "editorial-hero";

                  return (
                    <div
                      key={scene.id}
                      onClick={() => jumpToScene(idx)}
                      className={`cursor-pointer rounded-2xl border p-4 transition-colors ${
                        isActive
                          ? "border-accent/60 bg-surface"
                          : "border-ink/10 bg-surface/50 hover:border-ink/20"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[10px] uppercase tracking-widest text-accent">
                            {scene.label}
                          </span>

                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center gap-1 rounded border border-ink/12 bg-canvas px-2 py-0.5"
                          >
                            <LayoutTemplate className="h-3 w-3 text-subtle" />
                            <select
                              aria-label="Scene layout"
                              value={layout}
                              onChange={(e) =>
                                changeSceneLayout(
                                  idx,
                                  e.target.value as SceneLayoutId
                                )
                              }
                              className="cursor-pointer bg-transparent font-mono text-[10px] text-sand focus:outline-none"
                            >
                              {SCENE_LAYOUTS.map((l) => (
                                <option
                                  key={l.id}
                                  value={l.id}
                                  className="bg-surface text-ink"
                                >
                                  {l.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          <input
                            type="text"
                            value={scene.visualStat}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) =>
                              updateScene(idx, { visualStat: e.target.value })
                            }
                            aria-label="Visual stat badge"
                            className="w-28 rounded border border-ink/10 bg-canvas px-2 py-0.5 font-mono text-[10px] uppercase text-sand focus:border-accent focus:outline-none"
                          />

                          {scene.audioUrl && (
                            <span className="inline-flex items-center gap-1 rounded bg-accent/15 px-1.5 py-0.5 font-mono text-[10px] text-sand">
                              <Volume2 className="h-2.5 w-2.5 text-accent" />
                              Voiced
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <label className="mr-1 flex items-center gap-1 font-mono text-[10px] text-subtle">
                            <input
                              type="number"
                              step={0.5}
                              min={2.5}
                              max={20}
                              value={scene.durationSec}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) =>
                                updateScene(idx, {
                                  durationSec: Math.max(
                                    2.5,
                                    Math.min(20, Number(e.target.value) || 6)
                                  ),
                                })
                              }
                              className="w-12 rounded border border-ink/10 bg-canvas px-1.5 py-0.5 text-center font-mono text-[11px] text-ink focus:border-accent focus:outline-none"
                            />
                            s
                          </label>

                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={(e) => {
                              e.stopPropagation();
                              moveScene(idx, -1);
                            }}
                            aria-label="Move scene up"
                            className="cursor-pointer rounded p-1 text-subtle hover:bg-elevated hover:text-ink disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            disabled={idx === scenes.length - 1}
                            onClick={(e) => {
                              e.stopPropagation();
                              moveScene(idx, 1);
                            }}
                            aria-label="Move scene down"
                            className="cursor-pointer rounded p-1 text-subtle hover:bg-elevated hover:text-ink disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeScene(idx);
                            }}
                            aria-label="Remove scene"
                            className="cursor-pointer rounded p-1 text-subtle hover:bg-elevated hover:text-accent"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <input
                        type="text"
                        value={scene.headline}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) =>
                          updateScene(idx, { headline: e.target.value })
                        }
                        aria-label="Scene headline"
                        className="mt-2.5 w-full rounded-lg border border-transparent bg-transparent font-serif text-xl text-ink focus:border-ink/15 focus:bg-canvas focus:px-2.5 focus:py-1 focus:outline-none"
                      />

                      {layout === "stat-counter" && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="mt-2 grid grid-cols-3 gap-2 rounded-xl border border-ink/8 bg-canvas/50 p-2.5"
                        >
                          <input
                            type="number"
                            value={scene.statNumber ?? 100}
                            onChange={(e) =>
                              updateScene(idx, {
                                statNumber: Number(e.target.value) || 0,
                              })
                            }
                            placeholder="Number"
                            className="rounded-lg border border-ink/10 bg-canvas px-2.5 py-1 font-mono text-xs text-sand focus:border-accent focus:outline-none"
                          />
                          <input
                            type="text"
                            value={scene.statSuffix ?? ""}
                            onChange={(e) =>
                              updateScene(idx, { statSuffix: e.target.value })
                            }
                            placeholder="Suffix (%, YRS)"
                            className="rounded-lg border border-ink/10 bg-canvas px-2.5 py-1 font-mono text-xs text-ink focus:border-accent focus:outline-none"
                          />
                          <input
                            type="text"
                            value={scene.statLabel ?? ""}
                            onChange={(e) =>
                              updateScene(idx, { statLabel: e.target.value })
                            }
                            placeholder="Caption under stat"
                            className="rounded-lg border border-ink/10 bg-canvas px-2.5 py-1 text-xs text-ink focus:border-accent focus:outline-none"
                          />
                        </div>
                      )}

                      {layout === "comparison-bars" && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="mt-2 grid gap-2 rounded-xl border border-ink/8 bg-canvas/50 p-2.5 sm:grid-cols-2"
                        >
                          <div className="flex gap-1.5">
                            <input
                              type="text"
                              value={scene.compareLeft?.label ?? "Old Way"}
                              onChange={(e) =>
                                updateScene(idx, {
                                  compareLeft: {
                                    label: e.target.value,
                                    value: scene.compareLeft?.value ?? 80,
                                    display:
                                      scene.compareLeft?.display ?? "4 HRS",
                                  },
                                })
                              }
                              placeholder="Bar 1 label"
                              className="w-full rounded-lg border border-ink/10 bg-canvas px-2 py-1 text-xs text-ink focus:border-accent focus:outline-none"
                            />
                            <input
                              type="text"
                              value={scene.compareLeft?.display ?? "4 HRS"}
                              onChange={(e) =>
                                updateScene(idx, {
                                  compareLeft: {
                                    label:
                                      scene.compareLeft?.label ?? "Old Way",
                                    value: scene.compareLeft?.value ?? 80,
                                    display: e.target.value,
                                  },
                                })
                              }
                              placeholder="4 HRS"
                              className="w-20 rounded-lg border border-ink/10 bg-canvas px-2 py-1 font-mono text-xs text-muted focus:border-accent focus:outline-none"
                            />
                          </div>
                          <div className="flex gap-1.5">
                            <input
                              type="text"
                              value={scene.compareRight?.label ?? "New Way"}
                              onChange={(e) =>
                                updateScene(idx, {
                                  compareRight: {
                                    label: e.target.value,
                                    value: scene.compareRight?.value ?? 15,
                                    display:
                                      scene.compareRight?.display ?? "2 MIN",
                                  },
                                })
                              }
                              placeholder="Bar 2 label"
                              className="w-full rounded-lg border border-ink/10 bg-canvas px-2 py-1 text-xs text-ink focus:border-accent focus:outline-none"
                            />
                            <input
                              type="text"
                              value={scene.compareRight?.display ?? "2 MIN"}
                              onChange={(e) =>
                                updateScene(idx, {
                                  compareRight: {
                                    label:
                                      scene.compareRight?.label ?? "New Way",
                                    value: scene.compareRight?.value ?? 15,
                                    display: e.target.value,
                                  },
                                })
                              }
                              placeholder="2 MIN"
                              className="w-20 rounded-lg border border-ink/10 bg-canvas px-2 py-1 font-mono text-xs text-sand focus:border-accent focus:outline-none"
                            />
                          </div>
                        </div>
                      )}

                      {layout === "bullet-stack" && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="mt-2 space-y-1.5 rounded-xl border border-ink/8 bg-canvas/50 p-2.5"
                        >
                          {(scene.bullets ?? ["", "", ""]).map((b, bIdx) => (
                            <input
                              key={bIdx}
                              type="text"
                              value={b}
                              onChange={(e) => {
                                const next = [...(scene.bullets ?? ["", "", ""])];
                                next[bIdx] = e.target.value;
                                updateScene(idx, { bullets: next });
                              }}
                              placeholder={`Point 0${bIdx + 1}`}
                              className="w-full rounded-lg border border-ink/10 bg-canvas px-2.5 py-1 text-xs text-ink focus:border-accent focus:outline-none"
                            />
                          ))}
                        </div>
                      )}

                      <textarea
                        rows={2}
                        value={scene.narration}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) =>
                          updateScene(idx, { narration: e.target.value })
                        }
                        aria-label="Scene narration"
                        className="mt-2 w-full resize-none rounded-lg border border-ink/8 bg-canvas/60 px-3 py-2 text-xs leading-relaxed text-muted focus:border-accent focus:text-ink focus:outline-none"
                      />

                      {/* Per-Scene Background Image Upload + Dimmer */}
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-ink/8 bg-canvas/40 px-2.5 py-1.5"
                      >
                        <div className="flex items-center gap-2">
                          {scene.bgImageUrl ? (
                            <img
                              src={scene.bgImageUrl}
                              alt=""
                              className="h-6 w-6 rounded object-cover border border-ink/15"
                            />
                          ) : (
                            <ImagePlus className="h-3.5 w-3.5 text-subtle" />
                          )}

                          <label className="cursor-pointer font-mono text-[10px] uppercase tracking-wider text-sand hover:underline">
                            {uploadingSceneId === scene.id
                              ? "Uploading..."
                              : scene.bgImageUrl
                                ? "Change BG"
                                : "Add BG Image"}
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              className="hidden"
                              disabled={uploadingSceneId === scene.id}
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) handleUploadSceneBg(idx, f);
                                e.target.value = "";
                              }}
                            />
                          </label>
                        </div>

                        {scene.bgImageUrl && (
                          <div className="flex items-center gap-2">
                            <label className="flex items-center gap-1.5 font-mono text-[10px] text-subtle">
                              Dim
                              <input
                                type="range"
                                min={0.35}
                                max={0.85}
                                step={0.05}
                                value={scene.bgDim ?? 0.65}
                                onChange={(e) =>
                                  updateScene(idx, {
                                    bgDim: Number(e.target.value),
                                  })
                                }
                                className="w-16 accent-accent"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() =>
                                updateScene(idx, { bgImageUrl: undefined })
                              }
                              aria-label="Remove background image"
                              className="cursor-pointer rounded p-0.5 text-subtle hover:bg-elevated hover:text-accent"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        )}
                      </div>
                      
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-ink/8 bg-canvas/40 px-2.5 py-1.5"
                      >
                        <div className="flex items-center gap-2">
                          <Sparkles className="h-3 w-3 text-accent" />
                          <span className="font-mono text-[10px] uppercase tracking-wider text-subtle">
                            SFX
                          </span>
                          <select
                            aria-label="Scene sound effect"
                            value={scene.sfxPreset ?? "auto"}
                            onChange={(e) => {
                              const next = e.target.value as SfxPresetId;
                              updateScene(idx, { sfxPreset: next });
                              previewSfx(next);
                            }}
                            className="cursor-pointer bg-transparent text-xs text-sand focus:outline-none"
                          >
                            {SFX_PRESETS.map((p) => (
                              <option
                                key={p.id}
                                value={p.id}
                                className="bg-surface text-ink"
                              >
                                {p.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <button
                          type="button"
                          disabled={(scene.sfxPreset ?? "auto") === "none"}
                          onClick={() => previewSfx(scene.sfxPreset ?? "auto")}
                          aria-label="Preview sound effect"
                          className="inline-flex cursor-pointer items-center gap-1 rounded border border-ink/10 bg-surface px-2 py-0.5 font-mono text-[10px] text-muted transition-colors hover:border-ink/25 hover:text-ink disabled:opacity-35"
                        >
                          <Play className="h-2.5 w-2.5" />
                          Test
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* RIGHT COLUMN */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 flex flex-col items-center">
            <div className="w-full max-w-[340px] rounded-[28px] border border-ink/12 bg-surface p-3 shadow-2xl shadow-black/60">
              {/* 1. Added "relative" here */}
              <div className="relative overflow-hidden rounded-[20px] border border-ink/10 bg-canvas">
                <Player
                  ref={playerRef}
                  component={EditorialShort}
                  inputProps={inputProps}
                  durationInFrames={durationInFrames}
                  compositionWidth={VIDEO_WIDTH}
                  compositionHeight={VIDEO_HEIGHT}
                  fps={VIDEO_FPS}
                  controls
                  loop
                  style={{
                    width: "100%",
                    aspectRatio: "9 / 16",
                  }}
                />
                {/* 2. The transparent sticker sits right on top of the Player */}
                {showSafeZone && <SafeZoneOverlay />}
              </div>

              {/* 3. The Safe Zone ON/OFF button */}
              <div className="mt-3 flex items-center justify-between px-2 font-mono text-[10px] uppercase tracking-widest text-subtle">
                <span>1080 × 1920 · {VIDEO_FPS} FPS</span>
                <button
                  type="button"
                  onClick={() => setShowSafeZone((prev) => !prev)}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded px-2 py-0.5 transition-colors ${
                    showSafeZone
                      ? "bg-accent/20 text-accent"
                      : "text-sand hover:bg-elevated"
                  }`}
                >
                  <Shield className="h-3 w-3" />
                  {showSafeZone ? "Safe Zone On" : "Safe Zone"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}