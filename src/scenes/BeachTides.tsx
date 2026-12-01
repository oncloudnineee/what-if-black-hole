import React from 'react';
import {interpolate, random, useCurrentFrame} from 'remotion';
import {AnimatedStickman} from '../components/AnimatedStickman';
import {BlackHole, Stage, Starfield} from '../components/SpaceProps';
import type {SceneProps} from './types';
import {lineStart} from './types';

/** Scene 4 — the ocean bulges up toward the black hole and steals Steve's beach house. */
export const BeachTides: React.FC<SceneProps> = ({scene}) => {
  const frame = useCurrentFrame();
  const dur = scene.durationInFrames;
  const cs = lineStart(scene, 1);
  const since = frame - cs;
  const panic = frame >= cs;

  const base = interpolate(frame, [0, dur], [1010, 930], {extrapolateRight: 'clamp'});
  const bulge = interpolate(frame, [0, dur], [60, 470], {extrapolateRight: 'clamp'});
  const pts: string[] = [];
  for (let x = 0; x <= 1080; x += 20) {
    const y = base - bulge * Math.exp(-Math.pow((x - 540) / 240, 2)) + 14 * Math.sin(x / 55 + frame * 0.3);
    pts.push(`${x} ${y.toFixed(1)}`);
  }
  const water = `M 0 1920 L ${pts.join(' L ')} L 1080 1920 Z`;

  const houseLift = panic ? interpolate(since, [0, 45], [0, -560], {extrapolateRight: 'clamp'}) : 0;
  const houseTilt = panic ? interpolate(since, [0, 45], [0, 28], {extrapolateRight: 'clamp'}) : 0;
  const steveX = panic ? interpolate(since, [0, 50], [300, 560], {extrapolateRight: 'clamp'}) : 300;

  return (
    <Stage background="#160a2e">
      <defs>
        <linearGradient id="bt-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0d0620" />
          <stop offset="1" stopColor="#5b2a6e" />
        </linearGradient>
        <linearGradient id="bt-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3fb7ff" />
          <stop offset="1" stopColor="#0a3b8c" />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#bt-sky)" />
      <Starfield frame={frame} count={140} seed="bt" height={900} lens={{cx: 540, cy: 300, r: 95}} />
      <BlackHole cx={540} cy={300} r={95} frame={frame} id="bt-bh" />
      {/* water droplets falling UP */}
      {Array.from({length: 26}, (_, i) => {
        const x = 300 + random(`d${i}`) * 480;
        const y = 900 - ((frame * (6 + random(`v${i}`) * 8) + random(`o${i}`) * 600) % 600);
        return <ellipse key={i} cx={x} cy={y} rx={6} ry={12} fill="#7fd4ff" opacity={0.75} />;
      })}
      <path d={water} fill="url(#bt-sea)" />
      <path d={`M 0 ${base + 30} L 1080 ${base + 30}`} stroke="#fff" strokeWidth={4} opacity={0.25} strokeDasharray="40 30" strokeDashoffset={-frame * 6} />
      {/* beach */}
      <path d="M 0 1110 Q 540 1060 1080 1110 L 1080 1920 L 0 1920 Z" fill="#f1d38c" />
      <path d="M 0 1110 Q 540 1060 1080 1110" stroke="#fff" strokeWidth={10} opacity={0.6} fill="none" />
      {/* beach house */}
      <g transform={`translate(800 ${1120 + houseLift}) rotate(${houseTilt})`}>
        <rect x={-110} y={-170} width={220} height={170} fill="#ff8fa3" stroke="#5c2a33" strokeWidth={8} />
        <path d="M -135 -165 L 0 -265 L 135 -165 Z" fill="#c0392b" stroke="#5c2a33" strokeWidth={8} />
        <rect x={-25} y={-90} width={50} height={90} fill="#5c2a33" />
        <rect x={-85} y={-140} width={45} height={40} fill="#bfe9ff" stroke="#5c2a33" strokeWidth={5} />
        <rect x={40} y={-140} width={45} height={40} fill="#bfe9ff" stroke="#5c2a33" strokeWidth={5} />
      </g>
      {/* umbrella */}
      <path d="M 140 1180 L 160 960" stroke="#5c2a33" strokeWidth={8} />
      <path d="M 50 990 Q 160 880 270 950 Z" fill="#ffd166" stroke="#5c2a33" strokeWidth={6} />
      <AnimatedStickman x={steveX} y={1190} size={0.95} pose={panic ? 'run' : 'point'} face={panic ? 'panicked' : 'shocked'} />
    </Stage>
  );
};
