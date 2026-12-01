import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {AnimatedStickman} from '../components/AnimatedStickman';
import {BlackHole, Stage, Starfield} from '../components/SpaceProps';
import type {SceneProps} from './types';
import {lineStart} from './types';

/**
 * Scene 1 (hook) and scene 10 (loop). The loop variant eases back to exactly the
 * hook's first frame so the video repeats seamlessly.
 */
export const LivingRoom: React.FC<SceneProps & {variant: 'hook' | 'loop'}> = ({scene, variant}) => {
  const frame = useCurrentFrame();
  const dur = scene.durationInFrames;
  const hook = variant === 'hook';
  const reactAt = hook ? lineStart(scene, 1) : Number.POSITIVE_INFINITY;
  const reacted = frame >= reactAt;
  const sinceReact = frame - reactAt;

  const holeR = hook
    ? interpolate(frame, [0, dur], [44, 92], {extrapolateRight: 'clamp'})
    : interpolate(frame, [0, dur], [80, 44], {extrapolateRight: 'clamp'});
  const alarm = reacted ? 0.32 * (0.5 + 0.5 * Math.sin(frame * 0.7)) : 0;
  const jump = reacted
    ? interpolate(sinceReact, [0, 5, 12, 15], [0, -170, -10, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})
    : 0;
  const popcornY = reacted ? interpolate(sinceReact, [0, 25], [0, 1], {extrapolateRight: 'clamp'}) : 0;

  return (
    <Stage background="#e9c897">
      <defs>
        <linearGradient id="lr-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6dfb8" />
          <stop offset="1" stopColor="#d9ac76" />
        </linearGradient>
        <clipPath id="lr-window">
          <rect x={250} y={190} width={580} height={520} rx={10} />
        </clipPath>
        <radialGradient id="lr-alarm" cx="0.5" cy="0" r="1">
          <stop offset="0" stopColor="#ff1a1a" stopOpacity={1} />
          <stop offset="1" stopColor="#ff1a1a" stopOpacity={0} />
        </radialGradient>
      </defs>

      {/* wall + stripes */}
      <rect x={0} y={0} width={1080} height={1160} fill="url(#lr-wall)" />
      {Array.from({length: 14}, (_, i) => (
        <rect key={i} x={i * 80 + 20} y={0} width={14} height={1160} fill="#000" opacity={0.035} />
      ))}

      {/* window with the black hole outside */}
      <g clipPath="url(#lr-window)">
        <rect x={250} y={190} width={580} height={520} fill="#060616" />
        <Starfield frame={frame} count={120} seed="lr" lens={{cx: 540, cy: 430, r: holeR}} drift={0.2} />
        <BlackHole cx={540} cy={430} r={holeR} frame={frame} id="lr-bh" />
      </g>
      <rect x={250} y={190} width={580} height={520} rx={10} fill="none" stroke="#6b4423" strokeWidth={26} />
      <path d="M 540 190 L 540 710 M 250 450 L 830 450" stroke="#6b4423" strokeWidth={14} />
      <rect x={220} y={712} width={640} height={28} rx={8} fill="#7a4e29" />

      {/* picture frame + lamp */}
      <rect x={70} y={300} width={120} height={150} fill="#fff8e7" stroke="#6b4423" strokeWidth={10} />
      <path d="M 90 430 L 130 360 L 170 430 Z" fill="#7fb069" />
      <rect x={930} y={720} width={14} height={430} fill="#4a3220" />
      <path d="M 880 720 L 994 720 L 966 610 L 908 610 Z" fill="#ffd36e" stroke="#4a3220" strokeWidth={8} />

      {/* floor + rug */}
      <rect x={0} y={1150} width={1080} height={770} fill="#8a5a35" />
      {Array.from({length: 6}, (_, i) => (
        <path key={i} d={`M 0 ${1210 + i * 120} L 1080 ${1210 + i * 120}`} stroke="#000" opacity={0.12} strokeWidth={6} />
      ))}
      <ellipse cx={540} cy={1260} rx={430} ry={70} fill="#2e6f8e" opacity={0.85} />

      {/* couch */}
      <rect x={160} y={880} width={760} height={210} rx={60} fill="#c0392b" stroke="#7d1f15" strokeWidth={10} />
      <rect x={200} y={1040} width={680} height={120} rx={30} fill="#d64532" stroke="#7d1f15" strokeWidth={10} />
      <rect x={120} y={960} width={110} height={210} rx={40} fill="#c0392b" stroke="#7d1f15" strokeWidth={10} />
      <rect x={850} y={960} width={110} height={210} rx={40} fill="#c0392b" stroke="#7d1f15" strokeWidth={10} />

      {/* popcorn bowl that goes flying when Steve jumps */}
      <g transform={`translate(${700 + popcornY * 160} ${1060 - popcornY * 420}) rotate(${popcornY * 220})`}>
        <path d="M -50 0 L 50 0 L 36 50 L -36 50 Z" fill="#fff" stroke="#c0392b" strokeWidth={8} />
        {Array.from({length: 7}, (_, i) => (
          <circle key={i} cx={-40 + i * 13} cy={-8 - (i % 2) * 10 - popcornY * 60 * ((i % 3) + 1)} r={12} fill="#fff6c9" stroke="#e0c35a" strokeWidth={3} />
        ))}
      </g>

      {/* Steve */}
      {reacted ? (
        <AnimatedStickman x={470} y={1210 + jump} size={1.1} pose="panicWave" face={sinceReact < 10 ? 'shocked' : 'panicked'} />
      ) : (
        <AnimatedStickman x={470} y={1135} size={1.1} pose="sit" face={hook && frame > reactAt - 25 ? 'shocked' : 'neutral'} />
      )}

      {/* red alert wash */}
      <rect x={0} y={0} width={1080} height={1920} fill="url(#lr-alarm)" opacity={alarm} />
    </Stage>
  );
};
