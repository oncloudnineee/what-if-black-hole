import {CalculateMetadataFunction, staticFile} from 'remotion';
import {getAudioDurationInSeconds} from '@remotion/media-utils';
import scriptJson from './script.json';

// ---------------------------------------------------------------- timing rules
export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
const LEAD_FRAMES = 3; // breath before the first line of a scene
const GAP_FRAMES = 5; // pause between two lines in the same scene
const TAIL_FRAMES = 8; // hold after the last line before the hard cut
const DEFAULT_MIN_SECONDS = 2.2;

// ---------------------------------------------------------------- script types
export type Speaker = 'narrator' | 'citizen' | 'anchor';
type ScriptLine = {id: string; speaker: Speaker; text: string};
type ScriptSfx = {name: string; at?: number; atLine?: number; offset?: number; volume?: number; shake?: number};
export type ScriptScene = {id: string; env: string; minSeconds?: number; lines: ScriptLine[]; sfx: ScriptSfx[]};
type ScriptFile = {
  voices: Record<Speaker, {label: string}>;
  scenes: ScriptScene[];
};
export const SCRIPT = scriptJson as unknown as ScriptFile;

// ---------------------------------------------------------------- manifest (written by generate-audio.js)
type ManifestWord = {text: string; start: number; end: number; highlight: boolean};
type Manifest = {
  lines: Record<string, {file: string; duration: number; words: ManifestWord[]}>;
  sfx: Record<string, {file: string; duration: number}>;
};

// ---------------------------------------------------------------- timeline types (passed as props)
export type TimedWord = {text: string; highlight: boolean; startFrame: number; endFrame: number};
export type TimedLine = {
  id: string;
  speaker: Speaker;
  file: string;
  startFrame: number; // relative to the scene
  durationInFrames: number;
  durationInSeconds: number;
  words: TimedWord[];
};
export type TimedSfx = {name: string; file: string; startFrame: number; volume: number; shake: number};
export type TimedScene = {
  id: string;
  env: string;
  index: number;
  from: number; // absolute start frame
  durationInFrames: number;
  lines: TimedLine[];
  sfx: TimedSfx[];
};
export type Timeline = {
  scenes: TimedScene[];
  speech: [number, number][]; // absolute frame ranges where someone is talking (for music ducking)
  audioReady: boolean;
  totalFrames: number;
};
export type VideoProps = {timeline: Timeline | null};

// ---------------------------------------------------------------- helpers
const loadManifest = async (): Promise<Manifest | null> => {
  try {
    const res = await fetch(staticFile('audio/manifest.json'));
    if (!res.ok) return null;
    return (await res.json()) as Manifest;
  } catch {
    return null;
  }
};

/**
 * Dynamic duration reader: asks the browser for the real length of the audio file,
 * falling back to the millisecond-accurate value measured by generate-audio.js.
 */
const measureDuration = async (file: string, fallback: number): Promise<number> => {
  try {
    const seconds = await getAudioDurationInSeconds(staticFile(file));
    if (Number.isFinite(seconds) && seconds > 0) return seconds;
  } catch {
    // ignore — use the manifest value
  }
  return fallback;
};

const cleanWords = (text: string) =>
  text.split(/\s+/).filter(Boolean).map((t) => ({text: t.replace(/\*/g, ''), highlight: t.includes('*')}));

/** Used before audio exists (Studio preview): estimates timing from word count. */
const estimateWords = (text: string): {duration: number; words: ManifestWord[]} => {
  const tokens = cleanWords(text);
  const weights = tokens.map((t) => t.text.length + 3);
  const total = weights.reduce((a, b) => a + b, 0);
  const duration = Math.max(1.0, tokens.length / 2.9);
  let acc = 0;
  const words = tokens.map((t, i) => {
    const start = (acc / total) * duration;
    acc += weights[i];
    return {...t, start, end: (acc / total) * duration - 0.03};
  });
  return {duration, words};
};

const toFrames = (seconds: number) => Math.round(seconds * FPS);

// ---------------------------------------------------------------- calculateMetadata
export const calculateMetadata: CalculateMetadataFunction<VideoProps> = async () => {
  const manifest = await loadManifest();
  const audioReady = manifest !== null;

  const scenes: TimedScene[] = [];
  const speech: [number, number][] = [];
  let cursor = 0;

  for (const [index, scene] of SCRIPT.scenes.entries()) {
    let t = LEAD_FRAMES;
    const lines: TimedLine[] = [];

    for (const [i, line] of scene.lines.entries()) {
      const entry = manifest?.lines[line.id];
      const file = `audio/${line.id}.mp3`;
      let durationInSeconds: number;
      let words: ManifestWord[];
      if (entry) {
        durationInSeconds = await measureDuration(file, entry.duration);
        words = entry.words;
      } else {
        const est = estimateWords(line.text);
        durationInSeconds = est.duration;
        words = est.words;
      }
      const durationInFrames = Math.ceil(durationInSeconds * FPS);
      lines.push({
        id: line.id,
        speaker: line.speaker,
        file,
        startFrame: t,
        durationInFrames,
        durationInSeconds,
        words: words.map((w) => ({
          text: w.text,
          highlight: w.highlight,
          startFrame: t + toFrames(w.start),
          endFrame: t + Math.max(toFrames(w.end), toFrames(w.start) + 1),
        })),
      });
      speech.push([cursor + t, cursor + t + durationInFrames]);
      t += durationInFrames + (i < scene.lines.length - 1 ? GAP_FRAMES : 0);
    }

    const durationInFrames = Math.max(t + TAIL_FRAMES, Math.ceil((scene.minSeconds ?? DEFAULT_MIN_SECONDS) * FPS));

    const sfx: TimedSfx[] = scene.sfx.map((s) => {
      const anchor = s.atLine !== undefined ? (lines[s.atLine]?.startFrame ?? 0) : 0;
      const startFrame = Math.max(0, anchor + toFrames((s.at ?? 0) + (s.offset ?? 0)));
      return {
        name: s.name,
        file: manifest?.sfx[s.name]?.file ?? `audio/${s.name}.mp3`,
        startFrame,
        volume: s.volume ?? 0.6,
        shake: s.shake ?? 0,
      };
    });

    scenes.push({id: scene.id, env: scene.env, index, from: cursor, durationInFrames, lines, sfx});
    cursor += durationInFrames;
  }

  return {
    durationInFrames: cursor,
    props: {timeline: {scenes, speech, audioReady, totalFrames: cursor}},
  };
};
