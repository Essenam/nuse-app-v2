// Render lesson videos.
// Usage:
//   node render-all.mjs                    -> all FR lessons
//   node render-all.mjs lesson-1           -> only lesson-1 FR
//   node render-all.mjs --lang en          -> all EN lessons -> lesson-N-en.mp4
//   node render-all.mjs lesson-1 --lang en -> only lesson-1 EN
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

// --- args ---
const argv = process.argv.slice(2);
const langIdx = argv.indexOf("--lang");
const LANG = langIdx >= 0 ? argv[langIdx + 1] : "fr";
const positional = argv.filter((a, i) => a !== "--lang" && argv[i - 1] !== "--lang");
const onlyId = positional[0];

const manifestFile =
  LANG === "fr" ? "manifest.json" : `manifest.${LANG}.json`;
const manifest = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, "../public/audio/" + manifestFile), "utf8")
);

const lessonIds = onlyId ? [onlyId] : Object.keys(manifest);
// In Remotion, FR comp id == lesson id; EN comp id == "<lesson>-en"
const compIdFor = (lessonId) => (LANG === "fr" ? lessonId : `${lessonId}-${LANG}`);
const outNameFor = (lessonId) =>
  LANG === "fr" ? `${lessonId}.mp4` : `${lessonId}-${LANG}.mp4`;

console.log(`Rendering lang="${LANG}" (manifest: ${manifestFile})`);
console.log(`Lessons: ${lessonIds.join(", ")}\n`);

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

for (const lessonId of lessonIds) {
  const compId = compIdFor(lessonId);
  console.log(`\n=== ${compId} ===`);
  const composition = await selectComposition({ serveUrl: bundled, id: compId, puppeteerInstance: browser });
  console.log(`  ${composition.durationInFrames}f @ ${composition.fps}fps`);

  const videoOnly = path.join(TMP, `${compId}-video.mp4`);
  const audioOnly = path.join(TMP, `${compId}-audio.wav`);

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

  const finalOut = path.join(OUT_DIR, outNameFor(lessonId));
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
  if (r.status !== 0) throw new Error(`ffmpeg mux failed for ${compId}`);
  const stat = fs.statSync(finalOut);
  console.log(`✓ ${finalOut} (${(stat.size / 1024 / 1024).toFixed(2)} MB)`);
}

await browser.close({ silent: false });
console.log("\nAll videos rendered to", OUT_DIR);
