import React from "react";
import {
  AbsoluteFill,
  Img,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Audio } from "@remotion/media";
import type {
  CaptionStyleId,
  MusicTrackId,
  SceneItem,
  SceneLayoutId,
  SfxPresetId,
  VideoStyleId,
  VoiceId,
  WordTiming,
} from "@/lib/types/project";

export const VIDEO_FPS = 30;
export const VIDEO_WIDTH = 1080;
export const VIDEO_HEIGHT = 1920;

export interface EditorialShortProps {
  title: string;
  style: VideoStyleId;
  voice?: VoiceId;
  musicTrack?: MusicTrackId;
  sfxEnabled?: boolean;
  captionStyle?: CaptionStyleId;
  scenes: SceneItem[];
}

const STYLE_THEMES: Record<
  VideoStyleId,
  {
    bgTop: string;
    bgMid: string;
    bgBottom: string;
    glow: string;
    accent: string;
    sand: string;
    ink: string;
    muted: string;
    badgeBg: string;
    trackBg: string;
  }
> = {
  "editorial-essay": {
    bgTop: "#28221D",
    bgMid: "#1B1815",
    bgBottom: "#11100E",
    glow: "rgba(212, 115, 83, 0.17)",
    accent: "#D47353",
    sand: "#E5D3B3",
    ink: "#F2EFE9",
    muted: "#A69F95",
    badgeBg: "rgba(18, 17, 16, 0.7)",
    trackBg: "rgba(242, 239, 233, 0.1)",
  },
  "documentary-cut": {
    bgTop: "#1F2622",
    bgMid: "#151A17",
    bgBottom: "#0E110F",
    glow: "rgba(229, 211, 179, 0.14)",
    accent: "#E5D3B3",
    sand: "#D47353",
    ink: "#F2EFE9",
    muted: "#9BA39D",
    badgeBg: "rgba(14, 17, 15, 0.76)",
    trackBg: "rgba(242, 239, 233, 0.1)",
  },
  "minimalist-brief": {
    bgTop: "#271F1F",
    bgMid: "#191515",
    bgBottom: "#100E0E",
    glow: "rgba(212, 115, 83, 0.16)",
    accent: "#D47353",
    sand: "#E5D3B3",
    ink: "#F2EFE9",
    muted: "#A39A9A",
    badgeBg: "rgba(16, 14, 14, 0.76)",
    trackBg: "rgba(242, 239, 233, 0.1)",
  },
};

const SFX_META: Record<
  Exclude<SfxPresetId, "auto" | "none">,
  { frames: number; volume: number }
> = {
  whoosh: { frames: 14, volume: 0.9 },
  thud: { frames: 15, volume: 0.9 },
  tick: { frames: 5, volume: 0.85 },
  shutter: { frames: 6, volume: 0.9 },
  riser: { frames: 24, volume: 0.95 },
  chime: { frames: 22, volume: 0.9 },
  pop: { frames: 5, volume: 0.85 },
  glitch: { frames: 8, volume: 0.9 },
};

function buildFallbackWords(narration: string, durationSec: number): WordTiming[] {
  const tokens = narration.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];
  const speakWindow = Math.max(1.5, durationSec - 0.5);
  const perWord = speakWindow / tokens.length;
  return tokens.map((word, idx) => ({
    word,
    startSec: idx * perWord,
    endSec: (idx + 1) * perWord,
  }));
}

function formatAnimatedNumber(
  target: number,
  progress: number,
  suffix?: string
): string {
  const current = target * progress;
  const hasDecimals = !Number.isInteger(target);
  if (hasDecimals) {
    return current.toFixed(1);
  }

  const rounded = Math.round(current);
  const cleanSuffix = (suffix ?? "").trim().toLowerCase();
  const isResolutionOrRate = ["p", "fps", "hz", "x"].includes(cleanSuffix);
  const isLikelyYear = !cleanSuffix && target >= 1900 && target <= 2099;

  if (isResolutionOrRate || isLikelyYear) {
    return String(rounded);
  }

  return rounded.toLocaleString("en-US");
}

function formatStatSuffix(target: number, suffix?: string): string {
  const raw = suffix ?? "";
  if (
    raw.trim().toLowerCase() === "p" &&
    [480, 720, 1080, 1440, 2160].includes(target)
  ) {
    return "p";
  }
  return raw;
}

function getActiveChunk(
  words: WordTiming[],
  currentSec: number,
  chunkSize: number
): { chunk: WordTiming[]; activeLocalIdx: number } {
  if (words.length === 0) return { chunk: [], activeLocalIdx: -1 };

  let currentIdx = words.findIndex(
    (w) => currentSec >= w.startSec - 0.04 && currentSec <= w.endSec + 0.08
  );

  // Hold the last spoken word during short pauses so captions don't flash empty
  if (currentIdx === -1) {
    for (let i = words.length - 1; i >= 0; i--) {
      if (currentSec >= words[i].startSec) {
        currentIdx = i;
        break;
      }
    }
    if (currentIdx === -1) currentIdx = 0;
  }

  const chunkStart = Math.floor(currentIdx / chunkSize) * chunkSize;
  const chunk = words.slice(chunkStart, chunkStart + chunkSize);
  const activeLocalIdx = currentIdx - chunkStart;

  return { chunk, activeLocalIdx };
}

interface SceneSlideProps {
  scene: SceneItem;
  sceneIndex: number;
  durationInFrames: number;
  globalStartFrame: number;
  totalVideoFrames: number;
  theme: (typeof STYLE_THEMES)[VideoStyleId];
  sfxEnabled: boolean;
  captionStyle: CaptionStyleId;
}

const WAVE_BARS = 22;

const SceneSlide: React.FC<SceneSlideProps> = ({
  scene,
  sceneIndex,
  durationInFrames,
  globalStartFrame,
  totalVideoFrames,
  theme,
  sfxEnabled,
  captionStyle,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec = frame / fps;
  const layout: SceneLayoutId = scene.layout ?? "editorial-hero";

  const words =
    Array.isArray(scene.words) && scene.words.length > 0
      ? scene.words
      : buildFallbackWords(scene.narration, durationInFrames / fps);

  const activeWordIdx = words.findIndex(
    (w) => currentSec >= w.startSec - 0.04 && currentSec <= w.endSec + 0.08
  );
  const isSpeaking = activeWordIdx !== -1;

  const enterSpring = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 120 },
  });

  const headlineSpring = spring({
    frame: Math.max(0, frame - 4),
    fps,
    config: { damping: 20, stiffness: 110 },
  });

  const ruleWidth = interpolate(frame, [6, 26], [0, 180], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const captionOpacity = interpolate(frame, [8, 20], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const glowX = interpolate(frame, [0, durationInFrames], [-80, 90]);
  const glowY = interpolate(frame, [0, durationInFrames], [-40, 50]);
  const subtleScale = interpolate(frame, [0, durationInFrames], [1, 1.028]);
  const bgZoom = interpolate(frame, [0, durationInFrames], [1.0, 1.11]);
  const bgPanY = interpolate(frame, [0, durationInFrames], [0, -24]);
  const scrimOpacity =
    typeof scene.bgDim === "number" ? scene.bgDim : 0.65;

  const fadeOut = interpolate(
    frame,
    [Math.max(0, durationInFrames - 8), durationInFrames],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const overallProgressPct = Math.min(
    100,
    ((globalStartFrame + frame) / Math.max(1, totalVideoFrames)) * 100
  );

  const countProgress = interpolate(frame, [4, 34], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const easedCount = 1 - Math.pow(1 - countProgress, 3);

  const leftMetric = scene.compareLeft ?? {
    label: "Old Way",
    value: 80,
    display: "4 HRS",
  };
  const rightMetric = scene.compareRight ?? {
    label: "New Way",
    value: 15,
    display: "2 MIN",
  };
  const maxBar = Math.max(leftMetric.value, rightMetric.value, 1);
  const leftBarSpring = spring({
    frame: Math.max(0, frame - 6),
    fps,
    config: { damping: 18, stiffness: 95 },
  });
  const rightBarSpring = spring({
    frame: Math.max(0, frame - 18),
    fps,
    config: { damping: 18, stiffness: 95 },
  });

  const bullets =
    Array.isArray(scene.bullets) && scene.bullets.length > 0
      ? scene.bullets
      : ["Instant paced scenes", "Editorial motion graphics", "1080×1920 MP4 export"];

  const statTarget = scene.statNumber ?? 100;

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(180deg, ${theme.bgTop} 0%, ${theme.bgMid} 52%, ${theme.bgBottom} 100%)`,
        color: theme.ink,
        opacity: fadeOut,
        overflow: "hidden",
        fontFamily: "var(--font-sans), Inter, system-ui, sans-serif",
      }}
    >
      {/* Synced Built-In Studio SFX (0 credits) */}
      {sfxEnabled && scene.sfxPreset && scene.sfxPreset !== "auto" ? (
        scene.sfxPreset !== "none" && (
          <Sequence
            from={0}
            durationInFrames={Math.min(
              durationInFrames,
              SFX_META[scene.sfxPreset].frames
            )}
          >
            <Audio
              src={`/audio/sfx/${scene.sfxPreset}.wav`}
              volume={SFX_META[scene.sfxPreset].volume}
            />
          </Sequence>
        )
      ) : (
        <>
          {sfxEnabled && sceneIndex > 0 && (
            <Sequence from={0} durationInFrames={14}>
              <Audio src="/audio/sfx/whoosh.wav" volume={0.9} />
            </Sequence>
          )}
          {sfxEnabled &&
            (layout === "stat-counter" || layout === "editorial-hero") && (
              <Sequence from={2} durationInFrames={15}>
                <Audio src="/audio/sfx/thud.wav" volume={0.9} />
              </Sequence>
            )}
          {sfxEnabled && layout === "pull-quote" && (
            <Sequence from={3} durationInFrames={22}>
              <Audio src="/audio/sfx/chime.wav" volume={0.9} />
            </Sequence>
          )}
          {sfxEnabled && layout === "comparison-bars" && (
            <>
              <Sequence from={6} durationInFrames={5}>
                <Audio src="/audio/sfx/tick.wav" volume={0.85} />
              </Sequence>
              <Sequence from={18} durationInFrames={5}>
                <Audio src="/audio/sfx/tick.wav" volume={0.85} />
              </Sequence>
            </>
          )}
          {sfxEnabled &&
            layout === "bullet-stack" &&
            bullets.map((_, bIdx) => (
              <Sequence
                key={`tick-${bIdx}`}
                from={Math.min(durationInFrames - 6, 6 + bIdx * 12)}
                durationInFrames={5}
              >
                <Audio src="/audio/sfx/tick.wav" volume={0.85} />
              </Sequence>
            ))}
        </>
      )}

      {/* Optional Per-Scene Background Image with Ken Burns Slow Zoom */}
      {scene.bgImageUrl && (
        <AbsoluteFill style={{ overflow: "hidden" }}>
          <Img
            src={scene.bgImageUrl}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              transform: `scale(${bgZoom}) translateY(${bgPanY}px)`,
            }}
          />
          {/* Dark Editorial Scrim so text stays razor-sharp over bright photos */}
          <AbsoluteFill
            style={{
              background: `linear-gradient(180deg, rgba(17,16,14,${Math.min(0.92, scrimOpacity + 0.1)}) 0%, rgba(17,16,14,${scrimOpacity}) 50%, rgba(17,16,14,${Math.min(0.95, scrimOpacity + 0.16)}) 100%)`,
            }}
          />
        </AbsoluteFill>
      )}

      {/* Drifting Warm Studio Backlight */}
      <div
        style={{
          position: "absolute",
          top: 160 + glowY,
          left: 140 + glowX,
          width: 820,
          height: 820,
          borderRadius: 9999,
          background: `radial-gradient(circle, ${theme.glow} 0%, rgba(0,0,0,0) 70%)`,
        }}
      />

      {/* Hairline Overall Progress Bar (Top Edge) */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: 6,
          backgroundColor: "rgba(242, 239, 233, 0.08)",
        }}
      >
        <div
          style={{
            width: `${overallProgressPct}%`,
            height: "100%",
            backgroundColor: theme.accent,
          }}
        />
      </div>

      {/* Main Layout Container with Subtle Slow Zoom */}
      <AbsoluteFill
        style={{
          padding: "130px 76px 110px 76px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          transform: `scale(${subtleScale})`,
        }}
      >
        {/* Upper Stage: Minimalist Reactive 2D Voice Waveform */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent:
              layout === "pull-quote" || layout === "stat-counter"
                ? "center"
                : "flex-start",
            gap: 10,
            height: 70,
            opacity: 0.85,
          }}
        >
          {Array.from({ length: WAVE_BARS }).map((_, idx) => {
            const centerWeight =
              1 - Math.abs(idx - (WAVE_BARS - 1) / 2) / (WAVE_BARS / 1.5);
            const wave =
              0.5 +
              0.5 *
                Math.sin(
                  frame * (0.28 + (idx % 4) * 0.06) + idx * 0.75
                );
            const energy = isSpeaking ? 1 : 0.22;
            const barHeight = Math.round(
              10 + 54 * Math.max(0.2, centerWeight) * wave * energy
            );

            return (
              <div
                key={idx}
                style={{
                  width: 8,
                  height: barHeight,
                  borderRadius: 999,
                  backgroundColor:
                    idx % 5 === 0 ? theme.accent : "rgba(229, 211, 179, 0.65)",
                }}
              />
            );
          })}
        </div>

        {/* Dynamic Center Visual Stage */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 40,
            width: "100%",
          }}
        >
          {/* LAYOUT 1: EDITORIAL HERO */}
          {layout === "editorial-hero" && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-start",
                gap: 36,
              }}
            >
              <div
                style={{
                  padding: "14px 28px",
                  borderRadius: 14,
                  border: "2px solid rgba(242, 239, 233, 0.16)",
                  backgroundColor: theme.badgeBg,
                  fontFamily: "var(--font-mono), monospace",
                  fontSize: 28,
                  letterSpacing: "0.12em",
                  color: theme.sand,
                  transform: `translateY(${(1 - enterSpring) * 30}px)`,
                  opacity: enterSpring,
                }}
              >
                {scene.visualStat}
              </div>

              <div
                style={{
                  fontFamily: "var(--font-serif), Georgia, serif",
                  fontSize: 98,
                  lineHeight: 1.05,
                  letterSpacing: "-0.02em",
                  color: theme.ink,
                  transform: `translateY(${(1 - headlineSpring) * 42}px)`,
                  opacity: headlineSpring,
                }}
              >
                {scene.headline}
              </div>

              <div
                style={{
                  width: ruleWidth,
                  height: 5,
                  borderRadius: 999,
                  backgroundColor: theme.accent,
                }}
              />
            </div>
          )}

          {/* LAYOUT 2: ANIMATED STAT COUNTER */}
          {layout === "stat-counter" && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                textAlign: "center",
                gap: 24,
              }}
            >
              <div
                style={{
                  fontFamily: "var(--font-mono), monospace",
                  fontSize: 26,
                  letterSpacing: "0.18em",
                  textTransform: "uppercase",
                  color: theme.accent,
                  opacity: enterSpring,
                }}
              >
                {scene.visualStat}
              </div>

              <div
                style={{
                  fontFamily: "var(--font-serif), Georgia, serif",
                  fontSize: 184,
                  lineHeight: 0.95,
                  letterSpacing: "-0.03em",
                  color: theme.sand,
                  transform: `scale(${0.86 + 0.14 * enterSpring})`,
                  opacity: enterSpring,
                }}
              >
                {formatAnimatedNumber(statTarget, easedCount, scene.statSuffix)}
                <span style={{ fontSize: 108, color: theme.accent }}>
                  {formatStatSuffix(statTarget, scene.statSuffix)}
                </span>
              </div>

              <div
                style={{
                  width: ruleWidth,
                  height: 5,
                  borderRadius: 999,
                  backgroundColor: theme.accent,
                }}
              />

              <div
                style={{
                  fontFamily: "var(--font-serif), Georgia, serif",
                  fontSize: 56,
                  lineHeight: 1.15,
                  color: theme.ink,
                  maxWidth: 840,
                  opacity: headlineSpring,
                }}
              >
                {scene.statLabel || scene.headline}
              </div>
            </div>
          )}

          {/* LAYOUT 3: COMPARISON BARS */}
          {layout === "comparison-bars" && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 34,
                width: "100%",
              }}
            >
              <div
                style={{
                  fontFamily: "var(--font-serif), Georgia, serif",
                  fontSize: 74,
                  lineHeight: 1.08,
                  color: theme.ink,
                  opacity: enterSpring,
                  transform: `translateY(${(1 - enterSpring) * 24}px)`,
                }}
              >
                {scene.headline}
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontFamily: "var(--font-mono), monospace",
                    fontSize: 28,
                    color: theme.muted,
                  }}
                >
                  <span>{leftMetric.label.toUpperCase()}</span>
                  <span>{leftMetric.display}</span>
                </div>
                <div
                  style={{
                    width: "100%",
                    height: 54,
                    borderRadius: 16,
                    backgroundColor: theme.trackBg,
                    overflow: "hidden",
                    padding: 6,
                  }}
                >
                  <div
                    style={{
                      width: `${Math.max(12, (leftMetric.value / maxBar) * 100 * leftBarSpring)}%`,
                      height: "100%",
                      borderRadius: 11,
                      backgroundColor: "rgba(242, 239, 233, 0.34)",
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontFamily: "var(--font-mono), monospace",
                    fontSize: 28,
                    color: theme.sand,
                  }}
                >
                  <span>{rightMetric.label.toUpperCase()}</span>
                  <span style={{ color: theme.accent }}>
                    {rightMetric.display}
                  </span>
                </div>
                <div
                  style={{
                    width: "100%",
                    height: 54,
                    borderRadius: 16,
                    backgroundColor: theme.trackBg,
                    overflow: "hidden",
                    padding: 6,
                  }}
                >
                  <div
                    style={{
                      width: `${Math.max(12, (rightMetric.value / maxBar) * 100 * rightBarSpring)}%`,
                      height: "100%",
                      borderRadius: 11,
                      backgroundColor: theme.accent,
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* LAYOUT 4: PULL QUOTE */}
          {layout === "pull-quote" && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                textAlign: "center",
                gap: 28,
                padding: "20px 12px",
              }}
            >
              <div
                style={{
                  fontFamily: "var(--font-serif), Georgia, serif",
                  fontSize: 180,
                  lineHeight: 0.6,
                  color: theme.accent,
                  opacity: enterSpring * 0.85,
                }}
              >
                &ldquo;
              </div>

              <div
                style={{
                  fontFamily: "var(--font-serif), Georgia, serif",
                  fontStyle: "italic",
                  fontSize: 82,
                  lineHeight: 1.12,
                  color: theme.ink,
                  transform: `translateY(${(1 - headlineSpring) * 32}px)`,
                  opacity: headlineSpring,
                }}
              >
                {scene.headline}
              </div>

              <div
                style={{
                  padding: "10px 24px",
                  borderRadius: 999,
                  border: "2px solid rgba(229, 211, 179, 0.22)",
                  fontFamily: "var(--font-mono), monospace",
                  fontSize: 24,
                  letterSpacing: "0.14em",
                  color: theme.sand,
                }}
              >
                {scene.visualStat}
              </div>
            </div>
          )}

          {/* LAYOUT 5: STAGGERED BULLET STACK */}
          {layout === "bullet-stack" && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 28,
                width: "100%",
              }}
            >
              <div
                style={{
                  fontFamily: "var(--font-serif), Georgia, serif",
                  fontSize: 72,
                  lineHeight: 1.08,
                  color: theme.ink,
                  opacity: enterSpring,
                }}
              >
                {scene.headline}
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                {bullets.map((bullet, bIdx) => {
                  const bSpring = spring({
                    frame: Math.max(0, frame - (6 + bIdx * 12)),
                    fps,
                    config: { damping: 18, stiffness: 120 },
                  });

                  return (
                    <div
                      key={`${bIdx}-${bullet}`}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 24,
                        padding: "26px 32px",
                        borderRadius: 22,
                        border: "2px solid rgba(242, 239, 233, 0.14)",
                        backgroundColor: theme.badgeBg,
                        opacity: bSpring,
                        transform: `translateX(${(1 - bSpring) * 48}px)`,
                      }}
                    >
                      <div
                        style={{
                          width: 48,
                          height: 48,
                          borderRadius: 999,
                          backgroundColor: theme.accent,
                          color: "#11100E",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontFamily: "var(--font-mono), monospace",
                          fontSize: 24,
                          fontWeight: 700,
                          flexShrink: 0,
                        }}
                      >
                        0{bIdx + 1}
                      </div>
                      <div
                        style={{
                          fontSize: 38,
                          lineHeight: 1.25,
                          color: theme.ink,
                          fontWeight: 500,
                        }}
                      >
                        {bullet}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Caption Engine: 3 Switchable Styles */}
          {captionStyle === "editorial-card" && (
            <div
              style={{
                width: "100%",
                padding: "34px 38px",
                borderRadius: 28,
                border: "2px solid rgba(242, 239, 233, 0.12)",
                backgroundColor: theme.badgeBg,
                fontSize: 40,
                lineHeight: 1.44,
                opacity: captionOpacity,
                display: "flex",
                flexWrap: "wrap",
                columnGap: 13,
                rowGap: 6,
              }}
            >
              {words.map((w, idx) => {
                const isCurrent = idx === activeWordIdx;
                const isSpoken = currentSec >= w.startSec;

                return (
                  <span
                    key={`${idx}-${w.word}`}
                    style={{
                      color: isCurrent
                        ? theme.accent
                        : isSpoken
                          ? theme.ink
                          : "rgba(242, 239, 233, 0.36)",
                      fontWeight: isCurrent ? 700 : 400,
                      transform: isCurrent ? "scale(1.04)" : "scale(1)",
                      display: "inline-block",
                    }}
                  >
                    {w.word}
                  </span>
                );
              })}
            </div>
          )}

          {captionStyle === "karaoke-bold" && (() => {
            const { chunk, activeLocalIdx } = getActiveChunk(words, currentSec, 4);
            return (
              <div
                style={{
                  width: "100%",
                  minHeight: 170,
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "center",
                  columnGap: 18,
                  rowGap: 14,
                  padding: "16px 8px",
                  opacity: captionOpacity,
                }}
              >
                {chunk.map((w, idx) => {
                  const isCurrent = idx === activeLocalIdx && isSpeaking;
                  return (
                    <span
                      key={`${idx}-${w.word}`}
                      style={{
                        fontFamily: "var(--font-sans), Inter, system-ui, sans-serif",
                        fontSize: 64,
                        fontWeight: 800,
                        letterSpacing: "-0.02em",
                        lineHeight: 1.15,
                        padding: isCurrent ? "6px 20px" : "6px 4px",
                        borderRadius: 16,
                        backgroundColor: isCurrent ? theme.accent : "transparent",
                        color: isCurrent ? "#11100E" : theme.ink,
                        textShadow: isCurrent
                          ? "none"
                          : "0 6px 24px rgba(0, 0, 0, 0.75)",
                        transform: isCurrent ? "scale(1.06)" : "scale(1)",
                        display: "inline-block",
                      }}
                    >
                      {w.word}
                    </span>
                  );
                })}
              </div>
            );
          })()}

          {captionStyle === "minimal-subtitle" && (() => {
            const { chunk, activeLocalIdx } = getActiveChunk(words, currentSec, 7);
            return (
              <div
                style={{
                  width: "100%",
                  display: "flex",
                  justifyContent: "center",
                  padding: "12px 16px",
                  opacity: captionOpacity,
                }}
              >
                <div
                  style={{
                    display: "inline-flex",
                    flexWrap: "wrap",
                    justifyContent: "center",
                    columnGap: 11,
                    rowGap: 4,
                    padding: "16px 28px",
                    borderRadius: 14,
                    backgroundColor: "rgba(12, 11, 10, 0.72)",
                    fontSize: 36,
                    lineHeight: 1.38,
                  }}
                >
                  {chunk.map((w, idx) => {
                    const isCurrent = idx === activeLocalIdx && isSpeaking;
                    return (
                      <span
                        key={`${idx}-${w.word}`}
                        style={{
                          color: isCurrent ? theme.sand : theme.ink,
                          fontWeight: isCurrent ? 700 : 400,
                          display: "inline-block",
                        }}
                      >
                        {w.word}
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>

        {/* Clean Centered Brand Watermark */}
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            fontFamily: "var(--font-mono), monospace",
            fontSize: 24,
            letterSpacing: "0.14em",
            color: theme.muted,
            opacity: 0.72,
          }}
        >
          <span>CONTENTAPP.CFD</span>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const EditorialShort: React.FC<EditorialShortProps> = ({
  title,
  style,
  musicTrack = "warm-cinema",
  sfxEnabled = true,
  captionStyle = "editorial-card",
  scenes,
}) => {
  const theme = STYLE_THEMES[style] ?? STYLE_THEMES["editorial-essay"];

  if (!scenes || scenes.length === 0) {
    return (
      <AbsoluteFill
        style={{
          background: `linear-gradient(180deg, ${theme.bgTop} 0%, ${theme.bgBottom} 100%)`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "120px 80px 110px 80px",
          textAlign: "center",
          color: theme.ink,
        }}
      >
        <div style={{ height: 28 }} />
        <div>
          <div
            style={{
              fontFamily: "var(--font-serif), Georgia, serif",
              fontSize: 84,
              lineHeight: 1.1,
            }}
          >
            {title}
          </div>
          <div
            style={{
              marginTop: 28,
              fontFamily: "var(--font-sans), system-ui, sans-serif",
              fontSize: 32,
              color: theme.muted,
            }}
          >
            Generate a script to preview your 9:16 video.
          </div>
        </div>
        <div
          style={{
            fontFamily: "var(--font-mono), monospace",
            fontSize: 24,
            letterSpacing: "0.14em",
            color: theme.muted,
            opacity: 0.72,
          }}
        >
          contentapp.cfd
        </div>
      </AbsoluteFill>
    );
  }

  const sceneFrames = scenes.map((s) =>
    Math.max(VIDEO_FPS * 2, Math.round((s.durationSec || 6) * VIDEO_FPS))
  );
  const totalVideoFrames = sceneFrames.reduce((a, b) => a + b, 0);

  let runningFrame = 0;

  return (
    <AbsoluteFill style={{ backgroundColor: theme.bgBottom }}>
      {musicTrack !== "none" ? (
        <Audio src={`/audio/${musicTrack}.wav`} volume={0.14} loop />
      ) : null}

      {scenes.map((scene, idx) => {
        const durationInFrames = sceneFrames[idx];
        const from = runningFrame;
        runningFrame += durationInFrames;

        return (
          <Sequence
            key={scene.id}
            from={from}
            durationInFrames={durationInFrames}
          >
            {scene.audioUrl ? <Audio src={scene.audioUrl} volume={1} /> : null}
            <SceneSlide
              scene={scene}
              sceneIndex={idx}
              durationInFrames={durationInFrames}
              globalStartFrame={from}
              totalVideoFrames={totalVideoFrames}
              theme={theme}
              sfxEnabled={sfxEnabled}
              captionStyle={captionStyle}
            />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};