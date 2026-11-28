import crypto from "crypto";
import type { VoiceId, WordTiming } from "@/lib/types/project";

interface ElevenVoice {
  voice_id: string;
  name: string;
  category?: string;
  labels?: {
    gender?: string;
    description?: string;
    use_case?: string;
  };
}

let cachedVoiceMap: { expiresAt: number; map: Record<VoiceId, string> } | null =
  null;

export function hashNarration(voice: VoiceId, narration: string): string {
  return crypto
    .createHash("sha256")
    .update(`${voice}::${narration.trim()}`)
    .digest("hex")
    .slice(0, 16);
}

/**
 * Resolves our 3 studio voices (marcus, clara, devon) against the real voices
 * available on your ElevenLabs account so free-tier voice changes never 404.
 * You can also pin custom IDs later via ELEVENLABS_VOICE_MARCUS / CLARA / DEVON.
 */
export async function resolveElevenLabsVoiceId(
  voice: VoiceId,
  apiKey: string
): Promise<string> {
  const envOverride: Record<VoiceId, string | undefined> = {
    marcus: process.env.ELEVENLABS_VOICE_MARCUS,
    clara: process.env.ELEVENLABS_VOICE_CLARA,
    devon: process.env.ELEVENLABS_VOICE_DEVON,
  };

  if (envOverride[voice]?.trim()) {
    return envOverride[voice]!.trim();
  }

  if (cachedVoiceMap && Date.now() < cachedVoiceMap.expiresAt) {
    return cachedVoiceMap.map[voice];
  }

  const res = await fetch("https://api.elevenlabs.io/v1/voices", {
    headers: { "xi-api-key": apiKey },
    signal: AbortSignal.timeout(15000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(
      `ElevenLabs /v1/voices failed (${res.status}): ${errText.slice(0, 160)}`
    );
  }

  const data = (await res.json()) as { voices?: ElevenVoice[] };
  const voices = data.voices ?? [];

  if (voices.length === 0) {
    throw new Error("No voices available on this ElevenLabs API key.");
  }

  const males = voices.filter(
    (v) => v.labels?.gender?.toLowerCase() === "male"
  );
  const females = voices.filter(
    (v) => v.labels?.gender?.toLowerCase() === "female"
  );

  // Pick distinct male/female voices with clean fallbacks
  const marcus =
    males.find((v) => /george|brian|adam|daniel|callum/i.test(v.name)) ??
    males[0] ??
    voices[0];

  const clara =
    females.find((v) => /sarah|alice|rachel|jessica|matilda|laura/i.test(v.name)) ??
    females[0] ??
    voices[Math.min(1, voices.length - 1)];

  const devon =
    males.find(
      (v) =>
        v.voice_id !== marcus.voice_id &&
        /chris|liam|eric|will|charlie|josh|roger/i.test(v.name)
    ) ??
    males.find((v) => v.voice_id !== marcus.voice_id) ??
    voices.find(
      (v) => v.voice_id !== marcus.voice_id && v.voice_id !== clara.voice_id
    ) ??
    voices[0];

  const map: Record<VoiceId, string> = {
    marcus: marcus.voice_id,
    clara: clara.voice_id,
    devon: devon.voice_id,
  };

  cachedVoiceMap = {
    expiresAt: Date.now() + 10 * 60 * 1000, // cache for 10 min
    map,
  };

  return map[voice];
}

interface ElevenAlignment {
  characters?: string[];
  character_start_times_seconds?: number[];
  character_end_times_seconds?: number[];
}

function extractWordTimings(alignment?: ElevenAlignment): WordTiming[] {
  const chars = alignment?.characters ?? [];
  const starts = alignment?.character_start_times_seconds ?? [];
  const ends = alignment?.character_end_times_seconds ?? [];

  if (chars.length === 0 || chars.length !== starts.length || chars.length !== ends.length) {
    return [];
  }

  const words: WordTiming[] = [];
  let current = "";
  let wordStart = -1;
  let wordEnd = 0;

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (/\s/.test(ch)) {
      if (current.length > 0) {
        words.push({ word: current, startSec: wordStart, endSec: wordEnd });
        current = "";
        wordStart = -1;
      }
    } else {
      if (wordStart === -1) wordStart = starts[i];
      wordEnd = ends[i];
      current += ch;
    }
  }

  if (current.length > 0) {
    words.push({ word: current, startSec: wordStart, endSec: wordEnd });
  }

  return words;
}

export async function synthesizeSceneSpeech(input: {
  text: string;
  voice: VoiceId;
  apiKey: string;
}): Promise<{ buffer: Buffer; durationSec: number; words: WordTiming[] }> {
  const voiceId = await resolveElevenLabsVoiceId(input.voice, input.apiKey);

  const url = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/with-timestamps?output_format=mp3_44100_128`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "xi-api-key": input.apiKey,
    },
    body: JSON.stringify({
      text: input.text,
      model_id: "eleven_flash_v2_5",
      voice_settings: {
        stability: 0.52,
        similarity_boost: 0.78,
      },
    }),
    signal: AbortSignal.timeout(30000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(
      `ElevenLabs TTS failed (${res.status}): ${errText.slice(0, 200)}`
    );
  }

  const data = (await res.json()) as {
    audio_base64?: string;
    alignment?: ElevenAlignment;
    normalized_alignment?: ElevenAlignment;
  };

  if (!data.audio_base64) {
    throw new Error("ElevenLabs returned no audio_base64 data.");
  }

  const buffer = Buffer.from(data.audio_base64, "base64");
  const alignment = data.alignment ?? data.normalized_alignment;
  const words = extractWordTimings(alignment);

  const lastEndSec =
    words.length > 0
      ? words[words.length - 1].endSec
      : buffer.length / 16000;

  const durationSec = Math.max(
    2.5,
    Math.min(20, Math.ceil((lastEndSec + 0.4) * 10) / 10)
  );

  return { buffer, durationSec, words };
}