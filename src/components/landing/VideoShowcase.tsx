"use client";

import { useEffect, useState } from "react";
import { Play, Pause, RotateCcw } from "lucide-react";

interface Scene {
  label: string;
  headline: string;
  caption: string;
  visualStat: string;
}

interface Preset {
  id: string;
  name: string;
  aspectBg: string;
  accentClass: string;
  voice: string;
  durationSec: number;
  scenes: Scene[];
}

const PRESETS: Preset[] = [
  {
    id: "essay",
    name: "Editorial Essay",
    aspectBg: "from-[#28221D] via-[#1B1815] to-[#11100E]",
    accentClass: "text-accent",
    voice: "Marcus · Warm Baritone",
    durationSec: 15,
    scenes: [
      {
        label: "SCENE 01 · HOOK",
        headline: "Why Rome’s concrete outlasted modern steel.",
        caption: "Two thousand years underwater—and it still refuses to crack.",
        visualStat: "2,000 YRS",
      },
      {
        label: "SCENE 02 · INSIGHT",
        headline: "They mixed volcanic ash with quicklime at high heat.",
        caption: "Every hairline fracture triggers a self-healing mineral reaction.",
        visualStat: "SELF-HEAL",
      },
      {
        label: "SCENE 03 · PAYOFF",
        headline: "Modern piers decay in fifty years. Roman harbors still stand.",
        caption: "Sometimes older engineering wasn’t primitive—just patient.",
        visualStat: "1080 × 1920",
      },
    ],
  },
  {
    id: "documentary",
    name: "Documentary Cut",
    aspectBg: "from-[#1F2421] via-[#161917] to-[#0F1110]",
    accentClass: "text-sand",
    voice: "Clara · Crisp Narrator",
    durationSec: 15,
    scenes: [
      {
        label: "SCENE 01 · OPENING",
        headline: "The quietest room on Earth breaks your focus in 9 minutes.",
        caption: "Inside Microsoft’s chamber, sound drops to minus twenty decibels.",
        visualStat: "-20.6 dBA",
      },
      {
        label: "SCENE 02 · TENSION",
        headline: "When the room goes silent, your own body becomes the noise.",
        caption: "You start hearing your lungs expand and blood pulse behind your ears.",
        visualStat: "CHAMBER 87",
      },
      {
        label: "SCENE 03 · CLOSE",
        headline: "Total silence isn’t peaceful. It strips away your balance.",
        caption: "Human ears were built for a world that never truly stops.",
        visualStat: "30 FPS · MP4",
      },
    ],
  },
  {
    id: "founder",
    name: "Minimalist Brief",
    aspectBg: "from-[#251E1E] via-[#191616] to-[#110F0F]",
    accentClass: "text-accent",
    voice: "Devon · Direct Studio",
    durationSec: 15,
    scenes: [
      {
        label: "SCENE 01 · THESIS",
        headline: "Most software fails because it solves a fake bottleneck.",
        caption: "Founders polish dashboards before proving the core loop works.",
        visualStat: "RULE 01",
      },
      {
        label: "SCENE 02 · PROOF",
        headline: "Ship the ugly engine first. Earn the right to decorate it.",
        caption: "One working workflow beats twenty slides of pitch-deck promises.",
        visualStat: "V1 SHIPPED",
      },
      {
        label: "SCENE 03 · ACTION",
        headline: "Cut half your features today. Launch before Friday.",
        caption: "Momentum is the only metric that compounds early.",
        visualStat: "READY",
      },
    ],
  },
];

export function VideoShowcase() {
  const [presetIdx, setPresetIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0); // 0 to 100
  const [customHook, setCustomHook] = useState("");

  const preset = PRESETS[presetIdx];
  const sceneIdx = Math.min(2, Math.floor((progress / 100) * preset.scenes.length));
  const currentScene = preset.scenes[sceneIdx];

  const displayedHeadline =
    sceneIdx === 0 && customHook.trim().length > 0
      ? customHook.trim()
      : currentScene.headline;

  const currentSeconds = Math.floor((progress / 100) * preset.durationSec);

  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      setProgress((prev) => (prev >= 100 ? 0 : prev + 0.5));
    }, 75);
    return () => clearInterval(interval);
  }, [isPlaying]);

  const handlePresetChange = (idx: number) => {
    setPresetIdx(idx);
    setProgress(0);
    setIsPlaying(true);
  };

  const handleScrub = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    setProgress(pct);
  };

  return (
    <div className="flex flex-col items-center">
      {/* Style Selector Tabs */}
      <div className="mb-4 flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-ink/10 bg-surface p-1">
        {PRESETS.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            onClick={() => handlePresetChange(idx)}
            className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              idx === presetIdx
                ? "bg-elevated text-ink shadow-sm"
                : "text-muted hover:text-ink"
            }`}
          >
            {item.name}
          </button>
        ))}
      </div>

      {/* Warm Studio Frame wrapping 9:16 Video Canvas */}
      <div className="w-full max-w-[330px] rounded-[28px] border border-ink/12 bg-surface p-3 shadow-2xl shadow-black/60">
        <div
          className={`film-grain relative aspect-[9/16] w-full overflow-hidden rounded-[20px] border border-ink/10 bg-gradient-to-b ${preset.aspectBg} flex flex-col justify-between p-5`}
        >
          {/* Top Film Metadata Strip */}
          <div className="flex items-center justify-between font-mono text-[10px] tracking-widest text-muted">
            <span className="flex items-center gap-1.5">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isPlaying ? "bg-accent" : "bg-subtle"
                }`}
              />
              {currentScene.label}
            </span>
            <span>00:{String(currentSeconds).padStart(2, "0")} / 00:{preset.durationSec}</span>
          </div>

          {/* Center 2D Editorial Graphic Stage */}
          <div className="my-auto space-y-5 py-4">
            <div className="inline-block rounded-md border border-ink/12 bg-canvas/50 px-2.5 py-1 font-mono text-[11px] tracking-wider text-sand">
              {currentScene.visualStat}
            </div>

            <h2
              key={`${preset.id}-${sceneIdx}-${displayedHeadline}`}
              className="font-serif text-[32px] leading-[1.08] tracking-tight text-ink transition-opacity duration-300"
            >
              {displayedHeadline}
            </h2>

            {/* Subtle editorial rule */}
            <div className="h-px w-12 bg-accent/70" />

            {/* Kinetic Caption Block */}
            <p className="rounded-xl border border-ink/8 bg-canvas/65 p-3.5 text-sm leading-relaxed text-ink/90 backdrop-blur-sm">
              {currentScene.caption}
            </p>
          </div>

          {/* Bottom Voice + Timeline Scrubber */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-[11px] text-muted">
              <span className="font-mono">{preset.voice}</span>
              <span className={`font-mono ${preset.accentClass}`}>9:16 HD</span>
            </div>

            {/* Interactive Scrubber */}
            <div
              role="slider"
              aria-label="Video timeline"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress)}
              tabIndex={0}
              onClick={handleScrub}
              className="group relative h-2 w-full cursor-pointer rounded-full bg-ink/12"
            >
              <div
                className="h-full rounded-full bg-sand transition-all duration-75"
                style={{ width: `${progress}%` }}
              />
              {/* Scene cut markers */}
              <span className="pointer-events-none absolute top-0 left-1/3 h-full w-px bg-canvas/80" />
              <span className="pointer-events-none absolute top-0 left-2/3 h-full w-px bg-canvas/80" />
            </div>

            {/* Playback Controls */}
            <div className="flex items-center justify-between pt-0.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsPlaying((prev) => !prev)}
                  aria-label={isPlaying ? "Pause preview" : "Play preview"}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-ink/15 bg-canvas/80 text-ink transition-colors hover:border-sand"
                >
                  {isPlaying ? (
                    <Pause className="h-3.5 w-3.5" />
                  ) : (
                    <Play className="h-3.5 w-3.5 translate-x-[1px]" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProgress(0);
                    setIsPlaying(true);
                  }}
                  aria-label="Restart preview"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-ink/10 text-muted transition-colors hover:text-ink"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-widest text-subtle">
                Scene {sceneIdx + 1} / 3
              </span>
            </div>
          </div>
        </div>

        {/* Live Hook Tester Input */}
        <div className="mt-3 px-1">
          <label htmlFor="live-hook-input" className="sr-only">
            Test your own hook
          </label>
          <input
            id="live-hook-input"
            type="text"
            maxLength={72}
            value={customHook}
            onChange={(e) => {
              setCustomHook(e.target.value);
              setProgress(0);
            }}
            placeholder="Try typing your own Scene 1 hook..."
            className="w-full rounded-xl border border-ink/10 bg-canvas px-3.5 py-2 text-xs text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}