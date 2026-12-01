import React from 'react';
import {Easing, interpolate, random, useCurrentFrame} from 'remotion';
import {AnimatedStickman} from '../components/AnimatedStickman';
import {BlackHole, Stage, Starfield} from '../components/SpaceProps';
import type {SceneProps} from './types';
import {lineStart} from './types';

/** Scene 8 — Steve gets spaghettified toward the black hole. */
export const Spaghetti: React.FC<SceneProps> = ({scene}) => {
  const frame = useCurrentFrame();
  const dur = scene.durationInFrames;
  const narratorAt = lineStart(scene, 1);
  const stretch = interpolate(frame, [0, dur], [1, 2.5], {extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  const face = frame >= narratorAt + 8 ? 'dead' : 'panicked';

  return (
    <Stage background="#0a0210">
      <Starfield frame={frame} count={300} seed="sp" lens={{cx: 540, cy: 230, r: 190}} drift={2.4} />
      <BlackHole cx={540} cy={230} r={190} frame={frame} id="sp-bh" />
      {/* noodles streaming into the black hole */}
      {Array.from({length: 14}, (_, i) => {
        const x = 120 + random(`n${i}`) * 840;
        const speed = 7 + random(`v${i}`) * 9;
        const y = 1250 - ((frame * speed + random(`o${i}`) * 900) % 950);
        const pull = (540 - x) * (1 - (y - 300) / 950) * 0.6;
        const d = `M ${x + pull} ${y} q 18 -30 0 -60 q -18 -30 0 -60 q 18 -30 0 -60`;
        return <path key={i} d={d} stroke="#f5d36b" strokeWidth={9} fill="none" strokeLinecap="round" opacity={0.85} />;
      })}
      {/* speed lines */}
      {Array.from({length: 10}, (_, i) => {
        const x = 60 + i * 105;
        const y = 1500 - ((frame * 40 + i * 170) % 1300);
        return <path key={i} d={`M ${x} ${y} L ${x + (540 - x) * 0.08} ${y - 140}`} stroke="#fff" strokeWidth={4} opacity={0.35} />;
      })}
      <AnimatedStickman x={540} y={1180} size={0.95} pose="stretch" face={face} stretch={stretch} color="#fff" />
    </Stage>
  );
};
