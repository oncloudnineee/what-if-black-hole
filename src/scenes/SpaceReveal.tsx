import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {AnimatedStickman} from '../components/AnimatedStickman';
import {BlackHole, Stage, Starfield} from '../components/SpaceProps';
import type {SceneProps} from './types';

/** Scene 3 — the invisible black hole bends starlight; it only "lights up" at the end. */
export const SpaceReveal: React.FC<SceneProps> = ({scene}) => {
  const frame = useCurrentFrame();
  const dur = scene.durationInFrames;
  const r = interpolate(frame, [0, dur], [40, 150], {extrapolateRight: 'clamp'});
  const heat = interpolate(frame, [dur * 0.55, dur * 0.85], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  return (
    <Stage background="#02020a">
      <Starfield frame={frame} count={420} seed="reveal" lens={{cx: 540, cy: 560, r}} drift={0.6} />
      <circle cx={540} cy={560} r={r} fill="#000" />
      <g opacity={heat}>
        <BlackHole cx={540} cy={560} r={r} frame={frame} id="sr-bh" heat={heat} />
      </g>
      {/* Earth's curved horizon with Steve looking up */}
      <circle cx={540} cy={2380} r={1260} fill="#1b4fa8" />
      <circle cx={540} cy={2380} r={1260} fill="none" stroke="#7fd4ff" strokeWidth={22} opacity={0.6} />
      <path d="M 120 1180 q 120 -40 260 -10 q 80 20 180 -10 l 0 120 l -440 0 Z" fill="#3fae5a" opacity={0.9} />
      <AnimatedStickman x={300} y={1150} size={0.75} pose="point" face="shocked" color="#fff" delay={4} />
    </Stage>
  );
};
