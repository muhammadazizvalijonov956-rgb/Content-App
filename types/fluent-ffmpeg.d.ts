declare module "fluent-ffmpeg" {
  interface FfmpegCommand {
    audioFilters(filter: string): FfmpegCommand;
    outputFormat(format: string): FfmpegCommand;
    output(path: string): FfmpegCommand;
    on(event: "end", callback: (stdout: string, stderr: string) => void): FfmpegCommand;
    on(event: "error", callback: (err: Error) => void): FfmpegCommand;
    run(): void;
  }

  function ffmpeg(input: string): FfmpegCommand;

  namespace ffmpeg {
    function setFfmpegPath(path: string): void;
    function setFfprobePath(path: string): void;
  }

  export = ffmpeg;
}