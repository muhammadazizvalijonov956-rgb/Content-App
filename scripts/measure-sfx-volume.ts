import { createReadStream } from "fs";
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
  "whoosh",
  "thud",
  "tick",
  "shutter",
  "riser",
  "chime",
  "pop",
  "glitch",
];

interface VolumeInfo {
  file: string;
  mean_volume: string;
  max_volume: string;
  peak_amplitude: string;
  peak_level_db: string;
}

async function analyzeFile(file: string): Promise<VolumeInfo> {
  const inputPath = join(__dirname, "..", "public", "audio", "sfx", `${file}.wav`);

  return new Promise((resolve, reject) => {
    ffmpeg(inputPath)
      .audioFilters("volumedetect")
      .outputFormat("null")
      .output("-")
      .on("end", (stdout: string, stderr: string) => {
        // Print full stderr to see all output
        console.log(`\n--- ${file} stderr ---`);
        console.log(stderr);

        // Parse the output for volume information
        const meanMatch = stderr.match(/mean_volume:\s*([-\d.]+)\s*dB/);
        const maxMatch = stderr.match(/max_volume:\s*([-\d.]+)\s*dB/);
        const peakMatch = stderr.match(/peak_amplitude:\s*([-\d.]+)/);
        const peakLevelMatch = stderr.match(/peak_level:\s*([-\d.]+)\s*dB/);

        resolve({
          file,
          mean_volume: meanMatch ? meanMatch[1] : "N/A",
          max_volume: maxMatch ? maxMatch[1] : "N/A",
          peak_amplitude: peakMatch ? peakMatch[1] : "N/A",
          peak_level_db: peakLevelMatch ? peakLevelMatch[1] : "N/A",
        });
      })
      .on("error", (err) => {
        reject(err);
      })
      .run();
  });
}

async function main() {
  console.log("Measuring peak amplitude of SFX files...\n");
  console.log("File\t\t\tMean (dB)\tMax (dB)\tPeak Amp\tPeak (dB)");
  console.log("─".repeat(80));

  const results: VolumeInfo[] = [];

  for (const file of sfxFiles) {
    try {
      const info = await analyzeFile(file);
      results.push(info);
      console.log(`${file}\t\t${info.mean_volume}\t\t${info.max_volume}\t\t${info.peak_amplitude}\t\t${info.peak_level_db}`);
    } catch (err) {
      console.error(`Error analyzing ${file}:`, err);
    }
  }

  console.log("\n─".repeat(80));
  console.log("Summary:");

  // Calculate average peak
  const validResults = results.filter(r => r.peak_level_db !== "N/A");
  if (validResults.length > 0) {
    const avgPeak = validResults.reduce((sum, r) => sum + parseFloat(r.peak_level_db), 0) / validResults.length;
    console.log(`Average peak level: ${avgPeak.toFixed(2)} dB`);

    const targetPeak = -1.5;
    console.log(`Target peak level: ${targetPeak} dBFS`);
    console.log(`Average adjustment needed: ${(targetPeak - avgPeak).toFixed(2)} dB`);
  }
}

main().catch(console.error);