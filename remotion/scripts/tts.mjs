// Generate French voiceovers for each lesson script line via ElevenLabs.
// Output: remotion/public/audio/<lesson>/line-N.mp3 + manifest.json with durations.
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { spawnSync } from "child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCRIPTS = JSON.parse(fs.readFileSync(path.join(__dirname, "scripts.json"), "utf8"));
const OUT_ROOT = path.resolve(__dirname, "../public/audio");
fs.mkdirSync(OUT_ROOT, { recursive: true });

const KEY = process.env.ELEVENLABS_API_KEY;
if (!KEY) { console.error("ELEVENLABS_API_KEY missing"); process.exit(1); }

// Charlotte — warm female multilingual voice, great for French
const VOICE_ID = "XB0fDUnXU5powFXDhCwa";
const MODEL = "eleven_multilingual_v2";

function probeDuration(filePath) {
  const r = spawnSync("ffprobe", [
    "-v", "error", "-show_entries", "format=duration",
    "-of", "default=noprint_wrappers=1:nokey=1", filePath,
  ]);
  return parseFloat(r.stdout.toString().trim()) || 0;
}

async function tts(text, outPath) {
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}?output_format=mp3_44100_128`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "xi-api-key": KEY, "Content-Type": "application/json" },
    body: JSON.stringify({
      text,
      model_id: MODEL,
      voice_settings: { stability: 0.55, similarity_boost: 0.75, style: 0.35, use_speaker_boost: true, speed: 1.0 },
    }),
  });
  if (!res.ok) throw new Error(`TTS failed ${res.status}: ${await res.text()}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(outPath, buf);
}

const manifest = {};
for (const [lessonId, lesson] of Object.entries(SCRIPTS)) {
  const dir = path.join(OUT_ROOT, lessonId);
  fs.mkdirSync(dir, { recursive: true });
  const entries = [];
  for (let i = 0; i < lesson.lines.length; i++) {
    const line = lesson.lines[i];
    const file = path.join(dir, `line-${i}.mp3`);
    console.log(`[${lessonId}] line ${i}: "${line.text.slice(0, 50)}..."`);
    await tts(line.text, file);
    const dur = probeDuration(file);
    entries.push({ pose: line.pose, text: line.text, file: `audio/${lessonId}/line-${i}.mp3`, duration: dur });
    console.log(`  -> ${dur.toFixed(2)}s`);
  }
  manifest[lessonId] = { title: lesson.title, lines: entries };
}
fs.writeFileSync(path.join(OUT_ROOT, "manifest.json"), JSON.stringify(manifest, null, 2));
console.log("\nDone. Manifest written.");
