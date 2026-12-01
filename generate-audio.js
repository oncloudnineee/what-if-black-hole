#!/usr/bin/env node
/**
 * generate-audio.js — creates every voice line and sound effect with ElevenLabs.
 *
 *   npm run audio -- --key YOUR_ELEVENLABS_API_KEY
 *
 * Options:
 *   --key <key>     ElevenLabs API key (or set ELEVENLABS_API_KEY, or put it in .env)
 *   --force         regenerate files that already exist
 *   --only voices   only voice lines   |   --only sfx   only sound effects
 *
 * Output (all in public/audio/):
 *   <lineId>.mp3       one file per spoken line (3 different voices)
 *   <sfxName>.mp3      whoosh, explosion, alarm, impact, stretch, drone
 *   manifest.json      exact duration (ms precision) of every file + word-level timestamps
 *
 * Requires Node.js 18+ (uses built-in fetch). No npm packages needed.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const SCRIPT = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'script.json'), 'utf8'));
const OUT_DIR = path.join(ROOT, 'public', 'audio');
const MANIFEST_PATH = path.join(OUT_DIR, 'manifest.json');
const API = 'https://api.elevenlabs.io/v1';
const OUTPUT_FORMAT = 'mp3_44100_128';

// ---------------------------------------------------------------- CLI / key
function parseArgs(argv) {
  const args = {force: false, only: null, key: null};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--force') args.force = true;
    else if (a === '--only') args.only = argv[++i];
    else if (a.startsWith('--only=')) args.only = a.slice(7);
    else if (a === '--key') args.key = argv[++i];
    else if (a.startsWith('--key=')) args.key = a.slice(6);
  }
  return args;
}

function readDotEnvKey() {
  const p = path.join(ROOT, '.env');
  if (!fs.existsSync(p)) return null;
  const m = fs.readFileSync(p, 'utf8').match(/^\s*ELEVENLABS_API_KEY\s*=\s*"?([^"\r\n]+)"?/m);
  return m ? m[1].trim() : null;
}

// ---------------------------------------------------------------- MP3 duration (no dependencies)
const BITRATES = {
  // [versionKey][layer] -> kbps table indexed by bitrate index
  V1L1: [0, 32, 64, 96, 128, 160, 192, 224, 256, 288, 320, 352, 384, 416, 448],
  V1L2: [0, 32, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 384],
  V1L3: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320],
  V2L1: [0, 32, 48, 56, 64, 80, 96, 112, 128, 144, 160, 176, 192, 224, 256],
  V2L23: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160],
};
const SAMPLE_RATES = {3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000]};

/** Sums every MPEG audio frame => exact duration in seconds. */
function mp3DurationSeconds(buf) {
  let offset = 0;
  if (buf.length > 10 && buf.toString('latin1', 0, 3) === 'ID3') {
    const size = ((buf[6] & 0x7f) << 21) | ((buf[7] & 0x7f) << 14) | ((buf[8] & 0x7f) << 7) | (buf[9] & 0x7f);
    offset = 10 + size + ((buf[5] & 0x10) ? 10 : 0);
  }
  let seconds = 0;
  let first = true;
  while (offset + 4 <= buf.length) {
    if (buf[offset] !== 0xff || (buf[offset + 1] & 0xe0) !== 0xe0) { offset++; continue; }
    const version = (buf[offset + 1] >> 3) & 0x03; // 3=V1, 2=V2, 0=V2.5
    const layerBits = (buf[offset + 1] >> 1) & 0x03; // 3=L1, 2=L2, 1=L3
    const brIndex = (buf[offset + 2] >> 4) & 0x0f;
    const srIndex = (buf[offset + 2] >> 2) & 0x03;
    const padding = (buf[offset + 2] >> 1) & 0x01;
    if (version === 1 || layerBits === 0 || brIndex === 0 || brIndex === 15 || srIndex === 3) { offset++; continue; }
    const layer = 4 - layerBits;
    const sampleRate = SAMPLE_RATES[version][srIndex];
    const table = version === 3 ? BITRATES[`V1L${layer}`] : (layer === 1 ? BITRATES.V2L1 : BITRATES.V2L23);
    const bitrate = table[brIndex] * 1000;
    let samples;
    let frameLen;
    if (layer === 1) { samples = 384; frameLen = (Math.floor((12 * bitrate) / sampleRate) + padding) * 4; }
    else if (layer === 2 || version === 3) { samples = 1152; frameLen = Math.floor((144 * bitrate) / sampleRate) + padding; }
    else { samples = 576; frameLen = Math.floor((72 * bitrate) / sampleRate) + padding; }
    if (frameLen < 4) { offset++; continue; }
    // Skip the Xing/Info header frame — decoders don't play it.
    const tag = buf.toString('latin1', offset + 4, Math.min(buf.length, offset + 64));
    if (!(first && (tag.includes('Xing') || tag.includes('Info')))) seconds += samples / sampleRate;
    first = false;
    offset += frameLen;
  }
  return Math.round(seconds * 1000) / 1000;
}

// ---------------------------------------------------------------- text helpers
const stripMarks = (text) => text.replace(/\*/g, '');
const normalize = (w) => w.toLowerCase().replace(/[^a-z0-9']/g, '');

/** Words wrapped in *asterisks* in script.json get the yellow highlight. */
function highlightedSet(text) {
  return new Set(text.split(/\s+/).filter((t) => t.includes('*')).map((t) => normalize(stripMarks(t))));
}

/** Converts ElevenLabs character alignment into word timings. */
function wordsFromAlignment(alignment, markedText) {
  const chars = alignment.characters;
  const starts = alignment.character_start_times_seconds;
  const ends = alignment.character_end_times_seconds;
  const hl = highlightedSet(markedText);
  const words = [];
  let cur = null;
  for (let i = 0; i < chars.length; i++) {
    if (/\s/.test(chars[i])) {
      if (cur) { words.push(cur); cur = null; }
      continue;
    }
    if (!cur) cur = {text: '', start: starts[i], end: ends[i]};
    cur.text += chars[i];
    cur.end = ends[i];
  }
  if (cur) words.push(cur);
  return words.map((w) => ({
    text: w.text,
    start: Math.round(w.start * 1000) / 1000,
    end: Math.round(w.end * 1000) / 1000,
    highlight: hl.has(normalize(w.text)),
  }));
}

// ---------------------------------------------------------------- ElevenLabs calls
async function apiError(res, what) {
  let body = '';
  try { body = await res.text(); } catch (_) { /* ignore */ }
  let hint = '';
  if (res.status === 401) hint = '\n  -> Your API key was rejected. Check it at https://elevenlabs.io/app/settings/api-keys';
  if (res.status === 404) hint = '\n  -> Voice not found. Pick another voice ID and put it in src/script.json ("voices").';
  if (res.status === 429) hint = '\n  -> Rate limited / out of credits. Wait a minute or check your ElevenLabs plan.';
  return new Error(`${what} failed (HTTP ${res.status}): ${body.slice(0, 400)}${hint}`);
}

async function ttsWithTimestamps(key, voice, text) {
  const res = await fetch(`${API}/text-to-speech/${voice.voiceId}/with-timestamps?output_format=${OUTPUT_FORMAT}`, {
    method: 'POST',
    headers: {'xi-api-key': key, 'Content-Type': 'application/json'},
    body: JSON.stringify({text, model_id: SCRIPT.model, voice_settings: voice.settings}),
  });
  if (!res.ok) throw await apiError(res, `Text-to-speech "${text}"`);
  const json = await res.json();
  return {audio: Buffer.from(json.audio_base64, 'base64'), alignment: json.alignment || json.normalized_alignment};
}

async function soundEffect(key, prompt, durationSeconds) {
  const res = await fetch(`${API}/sound-generation?output_format=${OUTPUT_FORMAT}`, {
    method: 'POST',
    headers: {'xi-api-key': key, 'Content-Type': 'application/json', Accept: 'audio/mpeg'},
    body: JSON.stringify({text: prompt, duration_seconds: durationSeconds, prompt_influence: 0.6}),
  });
  if (!res.ok) throw await apiError(res, `Sound effect "${prompt}"`);
  return Buffer.from(await res.arrayBuffer());
}

// ---------------------------------------------------------------- main
async function main() {
  const args = parseArgs(process.argv.slice(2));
  const key = args.key || process.env.ELEVENLABS_API_KEY || readDotEnvKey();
  if (!key) {
    console.error('Missing API key. Run:  npm run audio -- --key YOUR_ELEVENLABS_API_KEY');
    process.exit(1);
  }
  if (typeof fetch !== 'function') {
    console.error('Node.js 18 or newer is required (built-in fetch).');
    process.exit(1);
  }
  fs.mkdirSync(OUT_DIR, {recursive: true});

  const old = fs.existsSync(MANIFEST_PATH) ? JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')) : {lines: {}, sfx: {}};
  const manifest = {generatedAt: new Date().toISOString(), fps: 30, lines: {}, sfx: {}};

  // ---- voice lines
  if (args.only !== 'sfx') {
    console.log('\nVoice lines');
    for (const scene of SCRIPT.scenes) {
      for (const line of scene.lines) {
        const file = `audio/${line.id}.mp3`;
        const abs = path.join(OUT_DIR, `${line.id}.mp3`);
        const voice = SCRIPT.voices[line.speaker];
        if (!voice) throw new Error(`Unknown speaker "${line.speaker}" in line ${line.id}`);
        const cached = old.lines && old.lines[line.id];
        if (!args.force && fs.existsSync(abs) && cached && cached.text === line.text) {
          manifest.lines[line.id] = {...cached, duration: mp3DurationSeconds(fs.readFileSync(abs))};
          console.log(`  = ${line.id.padEnd(8)} (cached) ${manifest.lines[line.id].duration.toFixed(3)}s`);
          continue;
        }
        const {audio, alignment} = await ttsWithTimestamps(key, voice, stripMarks(line.text));
        fs.writeFileSync(abs, audio);
        const duration = mp3DurationSeconds(audio);
        manifest.lines[line.id] = {
          file, speaker: line.speaker, text: line.text, duration,
          words: wordsFromAlignment(alignment, line.text),
        };
        console.log(`  + ${line.id.padEnd(8)} [${voice.label.padEnd(8)}] ${duration.toFixed(3)}s  "${stripMarks(line.text)}"`);
      }
    }
  } else {
    manifest.lines = old.lines || {};
  }

  // ---- sound effects
  if (args.only !== 'voices') {
    console.log('\nSound effects');
    for (const [name, def] of Object.entries(SCRIPT.sfx)) {
      const abs = path.join(OUT_DIR, `${name}.mp3`);
      const prev = old.sfx && old.sfx[name];
      const unchanged = prev && prev.prompt === def.prompt && prev.requested === def.duration;
      if (!args.force && fs.existsSync(abs) && unchanged) {
        manifest.sfx[name] = {...prev, duration: mp3DurationSeconds(fs.readFileSync(abs))};
        console.log(`  = ${name.padEnd(10)} (cached) ${manifest.sfx[name].duration.toFixed(3)}s`);
        continue;
      }
      const audio = await soundEffect(key, def.prompt, def.duration);
      fs.writeFileSync(abs, audio);
      manifest.sfx[name] = {file: `audio/${name}.mp3`, prompt: def.prompt, requested: def.duration, duration: mp3DurationSeconds(audio)};
      console.log(`  + ${name.padEnd(10)} ${manifest.sfx[name].duration.toFixed(3)}s`);
    }
  } else {
    manifest.sfx = old.sfx || {};
  }

  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2));

  // ---- pacing report (mirrors the timing rules in src/timeline.ts)
  const FPS = 30, LEAD = 3, GAP = 5, TAIL = 8;
  let total = 0;
  console.log('\nScene lengths');
  for (const scene of SCRIPT.scenes) {
    let frames = LEAD;
    scene.lines.forEach((l, i) => {
      const d = manifest.lines[l.id] ? manifest.lines[l.id].duration : 0;
      frames += Math.ceil(d * FPS) + (i < scene.lines.length - 1 ? GAP : 0);
    });
    frames = Math.max(frames + TAIL, Math.ceil((scene.minSeconds || 2.2) * FPS));
    total += frames;
    const s = frames / FPS;
    console.log(`  ${scene.id.padEnd(14)} ${s.toFixed(2)}s${s > 5 ? '   <-- over 5s: shorten this line in src/script.json' : ''}`);
  }
  const secs = total / FPS;
  console.log(`\nTotal: ${secs.toFixed(2)}s ${secs < 35 || secs > 45 ? '(outside the 35-45s target — adjust lines or voice speed)' : '(within 35-45s)'}`);
  console.log(`Manifest written to public/audio/manifest.json\nNext: npm run render`);
}

main().catch((err) => {
  console.error(`\nERROR: ${err.message}`);
  process.exit(1);
});
