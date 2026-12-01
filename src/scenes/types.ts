import type {TimedScene} from '../timeline';

export type SceneProps = {scene: TimedScene};

/** Scene-relative frame at which line `i` starts (0 if the line doesn't exist). */
export const lineStart = (scene: TimedScene, i: number) => scene.lines[i]?.startFrame ?? 0;

/** Scene-relative frame of the first sound effect with this name (or `fallback`). */
export const sfxFrame = (scene: TimedScene, name: string, fallback = 0) =>
  scene.sfx.find((s) => s.name === name)?.startFrame ?? fallback;
