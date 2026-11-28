import crypto from "crypto";
import type {
  SceneItem,
  SceneLayoutId,
  VideoStyleId,
  VoiceId,
} from "@/lib/types/project";

interface DirectorInput {
  topic: string;
  style: VideoStyleId;
  voice: VoiceId;
}

interface ProviderConfig {
  name: string;
  url: string;
  keys: string[];
  models: string[];
  extraHeaders?: Record<string, string>;
}

const VALID_LAYOUTS: SceneLayoutId[] = [
  "editorial-hero",
  "stat-counter",
  "comparison-bars",
  "pull-quote",
  "bullet-stack",
];

const STYLE_NOTES: Record<VideoStyleId, string> = {
  "editorial-essay":
    "Thoughtful, cinematic, magazine-essay tone. Crisp headlines, intriguing facts, calm pacing.",
  "documentary-cut":
    "Investigative documentary tone. Concrete numbers, tension-building reveals, sharp data callouts.",
  "minimalist-brief":
    "Blunt, high-signal, punchy sentences. Zero fluff. Thesis -> proof -> takeaway.",
};

function parseCsv(raw?: string): string[] {
  return (raw ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function getProviderChain(): ProviderConfig[] {
  const providers: ProviderConfig[] = [
    {
      name: "Google AI Studio",
      url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
      keys: parseCsv(process.env.GOOGLE_AI_API_KEYS),
      models: ["gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.5-flash-lite"],
    },
    {
      name: "Groq",
      url: "https://api.groq.com/openai/v1/chat/completions",
      keys: parseCsv(process.env.GROQ_API_KEYS),
      models: ["openai/gpt-oss-120b", "qwen/qwen3.8-27b", "openai/gpt-oss-20b"],
    },
    {
      name: "OpenRouter",
      url: "https://openrouter.ai/api/v1/chat/completions",
      keys: parseCsv(process.env.OPENROUTER_API_KEYS),
      models: [
        "google/gemma-4-31b-it:free",
        "nvidia/nemotron-3.5-super-vl:free",
      ],
      extraHeaders: {
        "HTTP-Referer": "https://contentapp.cfd",
        "X-Title": "ContentApp",
      },
    },
  ];

  return providers.filter((p) => p.keys.length > 0);
}

function buildPrompt({ topic, style }: DirectorInput): string {
  return `You are the AI Director for a 9:16 vertical short-form 2D motion-graphics studio.
Turn the user's topic into a tight 5-scene vertical video script (~35 to 45 seconds total).

Style direction: ${STYLE_NOTES[style]}
Topic: "${topic}"

RULES:
- Output ONLY a valid JSON array of 5 objects. No markdown fences, no intro text, no commentary.
- NEVER use the same "layout" on two consecutive scenes. Use a dynamic visual mix across the 5 scenes (e.g., Scene 1 "editorial-hero", Scene 2 "stat-counter" or "comparison-bars", Scene 3 "bullet-stack", Scene 4 "pull-quote" or "comparison-bars", Scene 5 "editorial-hero").
- Write clean, natural display text for numbers, resolutions, and domains (e.g. "1080×1920", "contentapp.cfd", "$19"). NEVER spell them out phonetically like "ten-eighty" or "dot cfd".
- Each object MUST have these core keys:
  - "label": short uppercase tag like "SCENE 01 · HOOK", "SCENE 02 · PROOF", "SCENE 03 · BREAKDOWN", "SCENE 04 · INSIGHT", "SCENE 05 · PAYOFF"
  - "layout": one of "editorial-hero" | "stat-counter" | "comparison-bars" | "pull-quote" | "bullet-stack"
  - "headline": punchy on-screen display title (max 9 words)
  - "narration": natural spoken voiceover sentence (12 to 22 words, conversational, no hashtags, no emojis)
  - "visualStat": ultra-short badge/metric (1 to 3 words, e.g. "2,000 YRS", "0 KEYFRAMES", "RULE 01")
  - "durationSec": integer between 5 and 10 matching spoken length

LAYOUT-SPECIFIC FIELDS (include when using that layout):
- If layout is "stat-counter": include "statNumber" (number, e.g. 2000 or 4), "statSuffix" (short string like " YRS", " HRS", "%", "×"), and "statLabel" (short 3-5 word caption under the number).
- If layout is "comparison-bars": include "compareLeft" and "compareRight", each with { "label": "short label", "value": positive number for relative bar width, "display": "4 HRS" }.
- If layout is "bullet-stack": include "bullets" as an array of 3 crisp strings (max 6 words each).

Return ONLY the raw JSON array starting with [ and ending with ].`;
}

async function callProvider(
  provider: ProviderConfig,
  apiKey: string,
  model: string,
  prompt: string
): Promise<string> {
  const res = await fetch(provider.url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      ...(provider.extraHeaders ?? {}),
    },
    body: JSON.stringify({
      model,
      temperature: 0.7,
      messages: [
        {
          role: "system",
          content:
            "You return strictly valid JSON arrays for 2D motion-graphics video scripts. Never wrap output in markdown.",
        },
        { role: "user", content: prompt },
      ],
    }),
    signal: AbortSignal.timeout(30000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status}: ${errText.slice(0, 180)}`);
  }

  const data = await res.json();
  const text: unknown = data?.choices?.[0]?.message?.content;

  if (typeof text !== "string" || !text.trim()) {
    throw new Error("Empty response content.");
  }

  return text;
}

function sanitizeMetric(
  raw: unknown,
  fallbackLabel: string,
  fallbackValue: number,
  fallbackDisplay: string
) {
  const obj = raw as Record<string, unknown> | undefined;
  const label =
    typeof obj?.label === "string" && obj.label.trim()
      ? obj.label.trim().slice(0, 28)
      : fallbackLabel;
  const rawVal = Number(obj?.value);
  const value = Number.isFinite(rawVal) && rawVal > 0 ? rawVal : fallbackValue;
  const display =
    typeof obj?.display === "string" && obj.display.trim()
      ? obj.display.trim().slice(0, 16)
      : fallbackDisplay;
  return { label, value, display };
}

function parseAndSanitizeScenes(rawText: string): SceneItem[] {
  const cleaned = rawText
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  const start = cleaned.indexOf("[");
  const end = cleaned.lastIndexOf("]");

  if (start === -1 || end === -1 || end <= start) {
    throw new Error("Model did not return a JSON array.");
  }

  const parsed = JSON.parse(cleaned.slice(start, end + 1));

  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error("Parsed JSON was not a non-empty array.");
  }

  const defaultRotation: SceneLayoutId[] = [
    "editorial-hero",
    "stat-counter",
    "bullet-stack",
    "comparison-bars",
    "editorial-hero",
  ];

  return parsed.slice(0, 8).map((item, idx) => {
    const num = String(idx + 1).padStart(2, "0");
    const rawDuration = Number(item?.durationSec);
    const durationSec =
      Number.isFinite(rawDuration) && rawDuration >= 3 && rawDuration <= 15
        ? Math.round(rawDuration)
        : 7;

    const layout: SceneLayoutId = VALID_LAYOUTS.includes(item?.layout)
      ? item.layout
      : defaultRotation[idx % defaultRotation.length];

    const scene: SceneItem = {
      id: crypto.randomUUID(),
      label:
        typeof item?.label === "string" && item.label.trim()
          ? item.label.trim().slice(0, 32).toUpperCase()
          : `SCENE ${num}`,
      layout,
      headline:
        typeof item?.headline === "string" && item.headline.trim()
          ? item.headline.trim().slice(0, 110)
          : "Untitled Scene",
      narration:
        typeof item?.narration === "string" && item.narration.trim()
          ? item.narration.trim().slice(0, 320)
          : "Add your voiceover line here.",
      visualStat:
        typeof item?.visualStat === "string" && item.visualStat.trim()
          ? item.visualStat.trim().slice(0, 20).toUpperCase()
          : `BEAT ${num}`,
      durationSec,
      sfxPreset: "auto",
    };

    if (layout === "stat-counter") {
      const rawStat = Number(item?.statNumber);
      scene.statNumber = Number.isFinite(rawStat) ? rawStat : 100;
      scene.statSuffix =
        typeof item?.statSuffix === "string"
          ? item.statSuffix.slice(0, 10)
          : "%";
      scene.statLabel =
        typeof item?.statLabel === "string" && item.statLabel.trim()
          ? item.statLabel.trim().slice(0, 48)
          : scene.headline;
    }

    if (layout === "comparison-bars") {
      scene.compareLeft = sanitizeMetric(
        item?.compareLeft,
        "Old Way",
        80,
        "4 HRS"
      );
      scene.compareRight = sanitizeMetric(
        item?.compareRight,
        "New Way",
        15,
        "2 MIN"
      );
    }

    if (layout === "bullet-stack") {
      const rawBullets = Array.isArray(item?.bullets)
        ? item.bullets
            .filter(
              (b: unknown): b is string =>
                typeof b === "string" && b.trim().length > 0
            )
            .map((b: string) => b.trim().slice(0, 56))
            .slice(0, 3)
        : [];
      scene.bullets =
        rawBullets.length > 0
          ? rawBullets
          : [
              "Instant paced scenes",
              "Editorial motion graphics",
              "1080×1920 MP4 export",
            ];
    }

    return scene;
  });
}

export async function generateScriptWithPool(
  input: DirectorInput
): Promise<{ scenes: SceneItem[]; modelUsed: string }> {
  const providers = getProviderChain();

  if (providers.length === 0) {
    throw new Error(
      "No AI keys configured. Add GOOGLE_AI_API_KEYS or GROQ_API_KEYS to .env.local and restart npm run dev."
    );
  }

  const prompt = buildPrompt(input);
  const errors: string[] = [];

  for (const provider of providers) {
    for (const model of provider.models) {
      for (let i = 0; i < provider.keys.length; i++) {
        try {
          const rawText = await callProvider(
            provider,
            provider.keys[i],
            model,
            prompt
          );
          const scenes = parseAndSanitizeScenes(rawText);
          console.log(`[AI Director] Success via ${provider.name} (${model})`);
          return { scenes, modelUsed: `${provider.name} / ${model}` };
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          const line = `[${provider.name} | ${model}]: ${msg}`;
          errors.push(line);
          console.warn(`[AI Director] Failover -> ${line}`);
        }
      }
    }
  }

  throw new Error(`All providers failed. First error: ${errors[0]}`);
}