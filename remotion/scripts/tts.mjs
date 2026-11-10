// Generate voiceovers via the tts-elevenlabs edge function.
// Usage:
//   node tts.mjs            -> French (default), reads scripts.json, writes audio/<lesson>/...
//   node tts.mjs --lang en  -> English, reads scripts.en.json, writes audio/en/<lesson>/...
// Output: <audioDir>/<lesson>/line-N.mp3 + manifest[.<lang>].json with durations.
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { spawnSync } from "child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Parse --lang arg
const langIdx = process.argv.indexOf("--lang");
const LANG = langIdx >= 0 ? process.argv[langIdx + 1] : "fr";

const scriptsFile = LANG === "fr" ? "scripts.json" : `scripts.${LANG}.json`;
const SCRIPTS = JSON.parse(fs.readFileSync(path.join(__dirname, scriptsFile), "utf8"));

// FR keeps the original layout (audio/lesson-N/...); other langs go under audio/<lang>/lesson-N/...
const AUDIO_ROOT = path.resolve(__dirname, "../public/audio");
const OUT_ROOT = LANG === "fr" ? AUDIO_ROOT : path.join(AUDIO_ROOT, LANG);
const FILE_PREFIX = LANG === "fr" ? "audio" : `audio/${LANG}`;
const MANIFEST_PATH = LANG === "fr"
  ? path.join(AUDIO_ROOT, "manifest.json")
  : path.join(AUDIO_ROOT, `manifest.${LANG}.json`);

fs.mkdirSync(OUT_ROOT, { recursive: true });

const TTS_URL = "https://pvnbhyjzfpkqupohftgn.supabase.co/functions/v1/tts-elevenlabs";

function probeDuration(filePath) {
  const r = spawnSync("ffprobe", [
    "-v", "error", "-show_entries", "format=duration",
    "-of", "default=noprint_wrappers=1:nokey=1", filePath,
  ]);
  return parseFloat(r.stdout.toString().trim()) || 0;
}

async function tts(text, outPath) {
  // Direct ElevenLabs call when a key is in the environment; otherwise the app's TTS function.
  const key = process.env.ELEVENLABS_API_KEY;
  const res = key
    ? await fetch("https://api.elevenlabs.io/v1/text-to-speech/XB0fDUnXU5powFXDhCwa?output_format=mp3_44100_128", {
        method: "POST",
        headers: { "xi-api-key": key, "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          model_id: "eleven_multilingual_v2",
          voice_settings: { stability: 0.75, similarity_boost: 0.85, style: 0.15, use_speaker_boost: true, speed: 0.9 },
        }),
      })
    : await fetch(TTS_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`TTS failed ${res.status}: ${err}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(outPath, buf);
}

// Normalize loudness to broadcast standard (-16 LUFS, -1.5 dBTP).
// Matches ElevenLabs default output and ensures consistent audibility
// across FR/EN/EW voiceovers regardless of source.
function normalizeLoudness(filePath) {
  const tmpPath = filePath.replace(/\.mp3$/, ".norm.mp3");
  const r = spawnSync("ffmpeg", [
    "-y", "-hide_banner", "-loglevel", "error",
    "-i", filePath,
    "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
    "-ar", "44100", "-b:a", "128k",
    tmpPath,
  ]);
  if (r.status !== 0) {
    console.warn(`  ! loudnorm failed for ${filePath}, keeping original`);
    if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    return;
  }
  fs.renameSync(tmpPath, filePath);
}

console.log(`Generating audio for lang="${LANG}" from ${scriptsFile}`);
console.log(`Output: ${OUT_ROOT}`);
console.log(`Manifest: ${MANIFEST_PATH}\n`);

// Optional: --only lesson-7,lesson-8 -> only (re)generate those, keep the rest of the manifest
const onlyIdx = process.argv.indexOf("--only");
const ONLY = onlyIdx >= 0 ? process.argv[onlyIdx + 1].split(",") : null;
const manifest = ONLY && fs.existsSync(MANIFEST_PATH) ? JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8")) : {};
for (const [lessonId, lesson] of Object.entries(SCRIPTS)) {
  if (ONLY && !ONLY.includes(lessonId)) continue;
  const dir = path.join(OUT_ROOT, lessonId);
  fs.mkdirSync(dir, { recursive: true });
  const entries = [];
  for (let i = 0; i < lesson.lines.length; i++) {
    const line = lesson.lines[i];
    const file = path.join(dir, `line-${i}.mp3`);
    console.log(`[${lessonId}] line ${i}: "${line.text.slice(0, 50)}..."`);
    await tts(line.text, file);
    normalizeLoudness(file);
    const dur = probeDuration(file);
    entries.push({ pose: line.pose, text: line.text, file: `${FILE_PREFIX}/${lessonId}/line-${i}.mp3`, duration: dur });
    console.log(`  -> ${dur.toFixed(2)}s (normalized to -16 LUFS)`);
  }
  manifest[lessonId] = { title: lesson.title, lines: entries };
}
fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2));
console.log(`\nDone. Manifest written to ${MANIFEST_PATH}`);
