import { join } from "path";
import { fileURLToPath } from "url";
import ffmpeg from "fluent-ffmpeg";
import ffmpegPath from "@ffmpeg-installer/ffmpeg";
import ffprobePath from "@ffprobe-installer/ffprobe";

ffmpeg.setFfmpegPath(ffmpegPath.path);
ffmpeg.setFfprobePath(ffprobePath.path);

const __filename = fileURLToPath(import.meta.url);
const __dirname = join(__filename, "..");

const sfxFiles = [
  { file: "whoosh", currentPeak: -7.2 },
  { file: "thud", currentPeak: -2.1 },
  { file: "tick", currentPeak: -6.2 },
  { file: "shutter", currentPeak: -5.6 },
  { file: "riser", currentPeak: -7.2 },
  { file: "chime", currentPeak: -7.6 },
  { file: "pop", currentPeak: -4.3 },
  { file: "glitch", currentPeak: -9.3 },
];

const TARGET_PEAK_DB = -1.5;

async function normalizeFile(file: string, currentPeak: number): Promise<void> {
  const inputPath = join(__dirname, "..", "public", "audio", "sfx", `${file}.wav`);
  const outputPath = join(__dirname, "..", "public", "audio", "sfx", `${file}_normalized.wav`);

  const gainDb = TARGET_PEAK_DB - currentPeak;

  console.log(`Normalizing ${file}.wav: current peak ${currentPeak} dB → target ${TARGET_PEAK_DB} dB (gain: ${gainDb.toFixed(2)} dB)`);

  return new Promise((resolve, reject) => {
    ffmpeg(inputPath)
      .audioFilters(`volume=${gainDb}dB`)
      .output(outputPath)
      .on("end", () => {
        console.log(`  ✓ Saved to ${file}_normalized.wav`);
        resolve();
      })
      .on("error", (err) => {
        reject(err);
      })
      .run();
  });
}

async function verifyNormalized(file: string): Promise<void> {
  const outputPath = join(__dirname, "..", "public", "audio", "sfx", `${file}_normalized.wav`);

  return new Promise((resolve, reject) => {
    ffmpeg(outputPath)
      .audioFilters("volumedetect")
      .outputFormat("null")
      .output("-")
      .on("end", (stdout: string, stderr: string) => {
        const maxMatch = stderr.match(/max_volume:\s*([-\d.]+)\s*dB/);
        if (maxMatch) {
          console.log(`  ✓ Verified: ${file}_normalized.wav peak = ${maxMatch[1]} dB`);
        }
        resolve();
      })
      .on("error", (err) => {
        reject(err);
      })
      .run();
  });
}

async function main() {
  console.log(`Normalizing all SFX files to ${TARGET_PEAK_DB} dBFS peak (creating _normalized versions)...\n`);

  // Step 1: Create normalized versions
  for (const sfx of sfxFiles) {
    await normalizeFile(sfx.file, sfx.currentPeak);
  }

  console.log("\nVerifying normalized files...\n");

  // Step 2: Verify normalized files
  for (const sfx of sfxFiles) {
    await verifyNormalized(sfx.file);
  }

  console.log("\n✓ All SFX files normalized! _normalized.wav versions created.");
  console.log("  You can manually replace originals if desired.");
}

main().catch(console.error);