import fs from "fs";
import path from "path";

const SAMPLE_RATE = 44100;
const OUT_DIR = path.join("public", "audio", "sfx");
fs.mkdirSync(OUT_DIR, { recursive: true });

function writeWav(fileName, samples) {
  const dataSize = samples.length * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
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

  fs.writeFileSync(path.join(OUT_DIR, fileName), buffer);
}

// 1. Soft Editorial Whoosh (0.38s filtered air sweep for scene cuts)
function makeWhoosh() {
  const len = Math.floor(SAMPLE_RATE * 0.38);
  const out = new Float32Array(len);
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const p = i / len;
    const env = Math.sin(Math.PI * p) ** 1.6;
    const noise = Math.random() * 2 - 1;
    const cutoff = 0.03 + 0.16 * Math.sin(Math.PI * p);
    lp += cutoff * (noise - lp);
    out[i] = lp * env * 0.65;
  }
  return out;
}

// 2. Warm Sub-Bass Thud (0.42s pitch-drop impact for Hero & Stat reveals)
function makeThud() {
  const len = Math.floor(SAMPLE_RATE * 0.42);
  const out = new Float32Array(len);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const freq = 48 + 92 * Math.exp(-t * 18);
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const env = Math.min(1, t / 0.008) * Math.exp(-t * 8.5);
    out[i] = Math.sin(phase) * env * 0.85;
  }
  return out;
}

// 3. Crisp Mechanical Tick (0.09s subtle click for bullets & comparison bars)
function makeTick() {
  const len = Math.floor(SAMPLE_RATE * 0.09);
  const out = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.exp(-t * 68);
    const tone =
      0.65 * Math.sin(2 * Math.PI * 1150 * t) +
      0.35 * Math.sin(2 * Math.PI * 2400 * t);
    out[i] = tone * env * 0.55;
  }
  return out;
}

// 4. Camera Shutter Click (0.14s sharp dual-transient snap)
function makeShutter() {
  const len = Math.floor(SAMPLE_RATE * 0.14);
  const out = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const snap1 = Math.exp(-t * 140) * (Math.random() * 2 - 1);
    const t2 = Math.max(0, t - 0.045);
    const snap2 =
      t >= 0.045
        ? Math.exp(-t2 * 110) *
          (0.6 * (Math.random() * 2 - 1) + 0.4 * Math.sin(2 * Math.PI * 1800 * t2))
        : 0;
    out[i] = (snap1 * 0.7 + snap2 * 0.55) * 0.8;
  }
  return out;
}

// 5. Tension Riser (0.75s rising pitch + airy swell)
function makeRiser() {
  const len = Math.floor(SAMPLE_RATE * 0.75);
  const out = new Float32Array(len);
  let phase = 0;
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const p = i / len;
    const freq = 140 + 420 * p * p;
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const noise = Math.random() * 2 - 1;
    lp += (0.02 + 0.22 * p) * (noise - lp);
    const env = p ** 1.8 * Math.min(1, (1 - p) * 18);
    out[i] = (0.45 * Math.sin(phase) + 0.55 * lp) * env * 0.65;
  }
  return out;
}

// 6. Warm Editorial Chime (0.65s soft bell interval for Pull Quotes / Insights)
function makeChime() {
  const len = Math.floor(SAMPLE_RATE * 0.65);
  const out = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.min(1, t / 0.008) * Math.exp(-t * 5.2);
    const sig =
      0.55 * Math.sin(2 * Math.PI * 587.33 * t) +
      0.3 * Math.sin(2 * Math.PI * 880.0 * t) +
      0.15 * Math.sin(2 * Math.PI * 1760.0 * t) * Math.exp(-t * 9);
    out[i] = sig * env * 0.55;
  }
  return out;
}

// 7. Clean UI Pop (0.11s upward pitch blip)
function makePop() {
  const len = Math.floor(SAMPLE_RATE * 0.11);
  const out = new Float32Array(len);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const freq = 260 + 520 * Math.min(1, t / 0.045);
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const env = Math.min(1, t / 0.004) * Math.exp(-t * 38);
    out[i] = Math.sin(phase) * env * 0.72;
  }
  return out;
}

// 8. Subtle Digital Glitch Cut (0.18s stepped square bursts)
function makeGlitch() {
  const len = Math.floor(SAMPLE_RATE * 0.18);
  const out = new Float32Array(len);
  const freqs = [220, 880, 310, 1320, 440, 160];
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const step = Math.floor(t / 0.03);
    const f = freqs[step % freqs.length];
    const sq = Math.sin(2 * Math.PI * f * t) >= 0 ? 1 : -1;
    const env = Math.exp(-t * 12) * (step % 2 === 0 ? 1 : 0.45);
    out[i] = (0.5 * sq + 0.5 * (Math.random() * 2 - 1)) * env * 0.35;
  }
  return out;
}

writeWav("whoosh.wav", makeWhoosh());
writeWav("thud.wav", makeThud());
writeWav("tick.wav", makeTick());
writeWav("shutter.wav", makeShutter());
writeWav("riser.wav", makeRiser());
writeWav("chime.wav", makeChime());
writeWav("pop.wav", makePop());
writeWav("glitch.wav", makeGlitch());

console.log("Generated 8 studio SFX files in public/audio/sfx/");