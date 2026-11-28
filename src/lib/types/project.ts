export type VideoStyleId =
  | "editorial-essay"
  | "documentary-cut"
  | "minimalist-brief";

export type VoiceId = "marcus" | "clara" | "devon";

export type MusicTrackId = "none" | "warm-cinema" | "deep-focus";

export type SceneLayoutId =
  | "editorial-hero"
  | "stat-counter"
  | "comparison-bars"
  | "pull-quote"
  | "bullet-stack";

export type SfxPresetId =
  | "auto"
  | "none"
  | "whoosh"
  | "thud"
  | "tick"
  | "shutter"
  | "riser"
  | "chime"
  | "pop"
  | "glitch";

export type ProjectStatus = "draft" | "scripted" | "rendered";

export interface TtsQuota {
  usedToday: number;
  limit: number;
  remainingChars: number;
}

export interface WordTiming {
  word: string;
  startSec: number;
  endSec: number;
}

export interface ComparisonMetric {
  label: string;
  value: number;
  display: string;
}

export interface SceneItem {
  id: string;
  label: string;
  layout?: SceneLayoutId;
  headline: string;
  narration: string;
  visualStat: string;
  durationSec: number;
  // Layout-specific 2D motion data
  statNumber?: number;
  statSuffix?: string;
  statLabel?: string;
  compareLeft?: ComparisonMetric;
  compareRight?: ComparisonMetric;
  bullets?: string[];
  // Synced audio fields
  audioUrl?: string;
  audioHash?: string;
  words?: WordTiming[];
  sfxPreset?: SfxPresetId;
  // Optional per-scene background image
  bgImageUrl?: string;
  bgDim?: number; // 0.35 to 0.85 dark scrim opacity (default 0.65)
}

export interface Project {
  caption_style: string;
  id: string;
  user_id: string;
  title: string;
  topic: string;
  style: VideoStyleId;
  voice: VoiceId;
  music_track?: MusicTrackId;
  sfx_enabled?: boolean;
  status: ProjectStatus;
  scenes: SceneItem[];
  created_at: string;
  updated_at: string;
}

export const SCENE_LAYOUTS: {
  id: SceneLayoutId;
  name: string;
  short: string;
}[] = [
  { id: "editorial-hero", name: "Editorial Hero", short: "Hero" },
  { id: "stat-counter", name: "Stat Counter", short: "Stat" },
  { id: "comparison-bars", name: "Comparison Bars", short: "Compare" },
  { id: "pull-quote", name: "Pull Quote", short: "Quote" },
  { id: "bullet-stack", name: "Bullet Stack", short: "Bullets" },
];

export const SFX_PRESETS: { id: SfxPresetId; name: string }[] = [
  { id: "auto", name: "Auto (Layout)" },
  { id: "whoosh", name: "Soft Whoosh" },
  { id: "thud", name: "Sub-Bass Thud" },
  { id: "shutter", name: "Camera Shutter" },
  { id: "riser", name: "Tension Riser" },
  { id: "chime", name: "Editorial Chime" },
  { id: "pop", name: "Clean Pop" },
  { id: "tick", name: "Mechanical Tick" },
  { id: "glitch", name: "Digital Glitch" },
  { id: "none", name: "Mute Scene SFX" },
];

export type CaptionStyleId =
  | "editorial-card"
  | "karaoke-bold"
  | "minimal-subtitle";

export const MUSIC_TRACKS: { id: MusicTrackId; name: string }[] = [
  { id: "warm-cinema", name: "Warm Cinema Pad" },
  { id: "deep-focus", name: "Deep Focus Tension" },
  { id: "none", name: "No Music" },
];

export const CAPTION_STYLES: { id: CaptionStyleId; name: string }[] = [
  { id: "editorial-card", name: "Editorial Card" },
  { id: "karaoke-bold", name: "Bold Karaoke" },
  { id: "minimal-subtitle", name: "Minimal Subtitle" },
];

export const VIDEO_STYLES: {
  id: VideoStyleId;
  name: string;
  mood: string;
  gradient: string;
}[] = [
  {
    id: "editorial-essay",
    name: "Editorial Essay",
    mood: "Warm serif & slow cuts",
    gradient: "from-[#28221D] via-[#1B1815] to-[#11100E]",
  },
  {
    id: "documentary-cut",
    name: "Documentary Cut",
    mood: "Deep pine & data callouts",
    gradient: "from-[#1F2421] via-[#161917] to-[#0F1110]",
  },
  {
    id: "minimalist-brief",
    name: "Minimalist Brief",
    mood: "Sharp thesis & punchy pacing",
    gradient: "from-[#251E1E] via-[#191616] to-[#110F0F]",
  },
];

export const VOICES: {
  id: VoiceId;
  name: string;
  tone: string;
}[] = [
  { id: "marcus", name: "Marcus", tone: "Warm Baritone" },
  { id: "clara", name: "Clara", tone: "Crisp Narrator" },
  { id: "devon", name: "Devon", tone: "Direct Studio" },
];

export const STARTER_BLUEPRINTS: {
  title: string;
  topic: string;
  style: VideoStyleId;
  voice: VoiceId;
  tag: string;
}[] = [
  {
    title: "Why Roman Concrete Still Stands",
    topic:
      "Explain why ancient Roman harbor concrete has survived 2,000 years underwater while modern steel-reinforced concrete decays in decades.",
    style: "editorial-essay",
    voice: "marcus",
    tag: "History · 45s",
  },
  {
    title: "The Quietest Room on Earth",
    topic:
      "Break down what happens to your brain inside an anechoic chamber at -20.6 dBA where you begin hearing your own heartbeat and lungs.",
    style: "documentary-cut",
    voice: "clara",
    tag: "Science · 45s",
  },
  {
    title: "Why Most Solo Apps Never Ship",
    topic:
      "A blunt breakdown of why indie developers waste weeks building dashboards and payment pages before validating their core loop.",
    style: "minimalist-brief",
    voice: "devon",
    tag: "Builder · 35s",
  },
];