import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition, openBrowser } from "@remotion/renderer";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const id = process.argv[2] || "lesson-1";
const OUT = `/tmp/${id}.mp4`;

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

console.log(`Rendering ${id}…`);
const composition = await selectComposition({ serveUrl: bundled, id, puppeteerInstance: browser });
console.log(`  duration ${composition.durationInFrames} frames @ ${composition.fps}fps`);

await renderMedia({
  composition,
  serveUrl: bundled,
  codec: "h264",
  outputLocation: OUT,
  puppeteerInstance: browser,
  audioCodec: "mp3",
  concurrency: 1,
});

await browser.close({ silent: false });
const stat = fs.statSync(OUT);
console.log(`✓ ${OUT} (${(stat.size / 1024 / 1024).toFixed(2)} MB)`);
