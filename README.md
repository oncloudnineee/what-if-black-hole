# What If a Black Hole Approached Earth? — Remotion + ElevenLabs

A ~40 second vertical short (1080×1920, 30 fps). It has 10 scenes, three ElevenLabs voices (Narrator, Steve the panicked citizen, and a News Anchor), and ElevenLabs sound effects. The animated stickman and every background are drawn in SVG. Captions appear word by word, and the ending loops back into the opening.

## You need

- **Node.js 18 or newer.** Check with `node -v`. Get it at https://nodejs.org if needed.
- **An ElevenLabs API key.** Find it at https://elevenlabs.io/app/settings/api-keys.

## The 3 commands

Open a terminal inside this folder and run:

```bash
npm install
npm run audio -- --key YOUR_ELEVENLABS_API_KEY
npm run render
```

Here's what each one does:

1. **`npm install`** downloads Remotion and React.
2. **`npm run audio`** creates 14 voice lines and 6 sound effects in `public/audio/`. It also writes `public/audio/manifest.json`, which holds the exact length of every file plus a timestamp for every word. At the end it prints how long each scene and the whole video will be.
3. **`npm run render`** renders the finished video to **`out/what-if-final.mp4`**. The first render also downloads a headless Chrome browser, which takes a minute.

Want to watch it before rendering? Run `npm run dev` to open Remotion Studio in your browser. It works even before the audio exists, in which case it estimates the timing and plays silently.

## How the timing snaps to the audio

The composition is never given a hard-coded length. Every time it loads, `calculateMetadata` in `src/timeline.ts` does the following:

1. It reads `public/audio/manifest.json`.
2. It measures each voice file with `getAudioDurationInSeconds` from `@remotion/media-utils`. If that fails, it falls back to the length `generate-audio.js` measured from the MP3 frames.
3. It sizes each scene as: a 3-frame lead-in, then the lines (with a 5-frame gap between them), then an 8-frame hold.
4. It places each caption word using ElevenLabs' character timestamps.
5. It sets the total video length to the sum of all scenes.

If you change a line and regenerate it, the scenes, captions, sound-effect cues and video length all update automatically. File lengths are measured to the millisecond, then rounded to the nearest frame (1/30 s), since a video can't cut between frames.

## Customizing

Everything you'd want to change is in **`src/script.json`**:

- **Lines and highlights.** Change any spoken line. Wrap a word in `*asterisks*` to make it a yellow `#FFE600` action word.
- **Voices.** The defaults are ElevenLabs library voices: Brian (narrator), Liam (Steve) and Daniel (anchor). If your account doesn't have one of them, the script tells you. To use a different voice, paste its ID from the ElevenLabs Voice Library into `voiceId`.
- **Sound effects.** Change the prompts and lengths under `sfx`. Each scene's `sfx` list decides when an effect plays: `at` is seconds from the start of the scene, or `atLine` ties it to the start of a line. `shake` sets how hard the screen shakes.

After editing, run `npm run audio` again. Files that haven't changed are reused, so they don't cost credits again. Add `--force` to regenerate everything, or `--only voices` / `--only sfx` to regenerate just one kind.

**What it costs:** about 560 characters of text-to-speech and about 28 seconds of sound effects. Check https://elevenlabs.io/pricing for how many credits that uses on your plan.

## Project layout

```
generate-audio.js            one-command ElevenLabs generator (no extra packages needed)
src/script.json              script, voices, sound effects, cue points
src/timeline.ts              calculateMetadata: reads durations, builds the timeline
src/Root.tsx                 registers the "WhatIfVideo" composition
src/WhatIfVideo.tsx          scenes, voice and SFX audio, music ducked -12 dB under speech
src/components/
  AnimatedStickman.tsx       faces: neutral/happy/shocked/angry/panicked/dead
                             poses: idle/sit/run/wave/panicWave/float/point/stretch
  Camera.tsx                 whip-pan cuts, zoom-in, screen shake, flash frame
  Captions.tsx               word-by-word captions, black outline, yellow action words
  SpaceProps.tsx             black hole with lensing, starfield, Earth, Moon
src/scenes/                  living room, news studio + ticker, space, beach,
                             Moon heist, city collapse, spaghettification, frozen edge
```

## Troubleshooting

- **`npm install` complains about version 4.0.528:** run `npx remotion upgrade`, which moves all Remotion packages to the latest matching version.
- **HTTP 401 from ElevenLabs:** the API key is wrong or has expired.
- **HTTP 404 from ElevenLabs:** that voice ID isn't on your account. Change `voiceId` in `src/script.json`.
- **A scene is longer than 5 seconds, or the video is outside 35–45 s:** `npm run audio` flags this. Shorten the line, or raise that voice's `speed` (allowed range 0.7–1.2).
