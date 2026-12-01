import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {AnimatedStickman} from '../components/AnimatedStickman';
import {BlackHole, Earth, Stage, Starfield} from '../components/SpaceProps';
import type {SceneProps} from './types';

/** Scene 9 (climax) — at the event horizon time slows to a stop, everything redshifts and freezes. */
export const FrozenEdge: React.FC<SceneProps> = ({scene}) => {
  const frame = useCurrentFrame();
  const dur = scene.durationInFrames;
  // Clock that decelerates to a dead stop: angle approaches a limit asymptotically.
  const slowTime = 30 * (1 - Math.exp(-frame / 22));
  const secondHand = 720 * (1 - Math.exp(-frame / 30));
  const red = interpolate(frame, [0, dur], [0.15, 0.6], {extrapolateRight: 'clamp'});

  return (
    <Stage background="#1a0000">
      <defs>
        <radialGradient id="fe-bg" cx="0.5" cy="0.3" r="0.9">
          <stop offset="0" stopColor="#5a0a00" />
          <stop offset="1" stopColor="#050000" />
        </radialGradient>
      </defs>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#fe-bg)" />
      <Starfield frame={slowTime} count={260} seed="fe" lens={{cx: 540, cy: 470, r: 320}} drift={0.3} />
      <BlackHole cx={540} cy={470} r={320} frame={slowTime} id="fe-bh" tilt={-8} />
      <Earth cx={540} cy={990} r={120} id="fe-earth" squash={1.35} tint={red} />
      {/* frozen clock */}
      <g transform="translate(860 1080)">
        <circle r={95} fill="#fff8e7" stroke="#000" strokeWidth={10} />
        {Array.from({length: 12}, (_, i) => (
          <path key={i} d="M 0 -80 L 0 -64" stroke="#000" strokeWidth={8} transform={`rotate(${i * 30})`} strokeLinecap="round" />
        ))}
        <path d="M 0 0 L 0 -48" stroke="#000" strokeWidth={10} strokeLinecap="round" transform="rotate(300)" />
        <path d="M 0 0 L 0 -72" stroke="#e10600" strokeWidth={6} strokeLinecap="round" transform={`rotate(${secondHand.toFixed(2)})`} />
        <circle r={9} fill="#000" />
      </g>
      <AnimatedStickman x={240} y={1160} size={0.85} pose="float" face="shocked" time={slowTime} color="#fff" rotate={-12} />
      <rect x={0} y={0} width={1080} height={1920} fill="#ff1e00" opacity={red * 0.35} />
    </Stage>
  );
};
