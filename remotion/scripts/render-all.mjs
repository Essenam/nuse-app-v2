import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition, openBrowser } from "@remotion/renderer";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import { spawnSync } from "child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, "../../public/videos");
fs.mkdirSync(OUT_DIR, { recursive: true });
const TMP = "/tmp/remotion-out";
fs.mkdirSync(TMP, { recursive: true });

const manifest = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, "../public/audio/manifest.json"), "utf8")
);
const ids = process.argv[2] ? [process.argv[2]] : Object.keys(manifest);

console.log("Bundling…");
const bundled = await bundle({
  entryPoint: path.resolve(__dirname, "../src/index.ts"),
  webpackOverride: (config) => config,
});

const browser = await openBrowser("chrome", {
  browserExecutable: "/bin/chromium",
  chromiumOptions: { args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"] },
  chromeMode: "chrome-for-testing",
});

for (const id of ids) {
  console.log(`\n=== ${id} ===`);
  const composition = await selectComposition({ serveUrl: bundled, id, puppeteerInstance: browser });
  console.log(`  ${composition.durationInFrames}f @ ${composition.fps}fps`);

  // 1. Render muted h264 video + raw wav audio separately
  const videoOnly = path.join(TMP, `${id}-video.mp4`);
  const audioOnly = path.join(TMP, `${id}-audio.wav`);

  await renderMedia({
    composition,
    serveUrl: bundled,
    codec: "h264",
    outputLocation: videoOnly,
    puppeteerInstance: browser,
    muted: true,
    concurrency: 1,
  });

  await renderMedia({
    composition,
    serveUrl: bundled,
    codec: "wav",
    outputLocation: audioOnly,
    puppeteerInstance: browser,
    concurrency: 1,
  });

  // 2. Mux together with system ffmpeg using native aac encoder
  const finalOut = path.join(OUT_DIR, `${id}.mp4`);
  const r = spawnSync(
    "ffmpeg",
    [
      "-y",
      "-i", videoOnly,
      "-i", audioOnly,
      "-c:v", "copy",
      "-c:a", "aac",
      "-b:a", "192k",
      "-shortest",
      finalOut,
    ],
    { stdio: "inherit" }
  );
  if (r.status !== 0) throw new Error(`ffmpeg mux failed for ${id}`);
  const stat = fs.statSync(finalOut);
  console.log(`✓ ${finalOut} (${(stat.size / 1024 / 1024).toFixed(2)} MB)`);
}

await browser.close({ silent: false });
console.log("\nAll videos rendered to", OUT_DIR);
