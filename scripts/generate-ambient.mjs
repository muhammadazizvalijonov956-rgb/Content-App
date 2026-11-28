import fs from "fs";
import path from "path";

const SAMPLE_RATE = 44100;
const DURATION_SEC = 18;
const NUM_SAMPLES = SAMPLE_RATE * DURATION_SEC;

function writeWav(filePath, samples) {
  const dataSize = samples.length * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16); // PCM
  buffer.writeUInt16LE(1, 20);  // format = PCM
  buffer.writeUInt16LE(1, 22);  // mono (clean & lightweight)
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }

  fs.writeFileSync(filePath, buffer);
}

function renderPad(freqs, lfoHz) {
  const samples = new Float32Array(NUM_SAMPLES);

  for (let i = 0; i < NUM_SAMPLES; i++) {
    const t = i / SAMPLE_RATE;

    // Gentle breathing LFO so the pad feels alive, never a flat beep
    const swell = 0.72 + 0.28 * Math.sin(2 * Math.PI * lfoHz * t - Math.PI / 2);

    // Smooth 1.2s crossfade edges so looping is seamless
    const fadeIn = Math.min(1, t / 1.2);
    const fadeOut = Math.min(1, (DURATION_SEC - t) / 1.2);
    const env = fadeIn * fadeOut * swell;

    let mix = 0;
    for (let fIdx = 0; fIdx < freqs.length; fIdx++) {
      const f = freqs[fIdx];
      const weight = fIdx === 0 ? 0.36 : 0.22;
      // Soft detuned harmonic pair for warm analog feel
      mix +=
        weight *
        (Math.sin(2 * Math.PI * f * t) +
          0.35 * Math.sin(2 * Math.PI * (f * 1.0025) * t));
    }

    samples[i] = mix * env * 0.42;
  }

  return samples;
}

// 1. Warm Cinema (D minor 9 — editorial & reflective)
writeWav(
  path.join("public", "audio", "warm-cinema.wav"),
  renderPad([73.42, 146.83, 220.0, 261.63, 329.63], 1 / 6)
);

// 2. Deep Focus (A minor 9 — sharp documentary tension)
writeWav(
  path.join("public", "audio", "deep-focus.wav"),
  renderPad([55.0, 110.0, 164.81, 196.0, 246.94], 1 / 4.5)
);

console.log("Generated public/audio/warm-cinema.wav and public/audio/deep-focus.wav");