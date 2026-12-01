import React from 'react';
import {interpolate, random, useCurrentFrame} from 'remotion';
import {AnimatedStickman} from '../components/AnimatedStickman';
import {BlackHole, Stage} from '../components/SpaceProps';
import type {SceneProps} from './types';
import {sfxFrame} from './types';

const BUILDINGS = [
  {x: 20, w: 150, h: 560, c: '#2b2140'},
  {x: 160, w: 120, h: 760, c: '#3a2c55'},
  {x: 270, w: 170, h: 480, c: '#2f2447'},
  {x: 430, w: 140, h: 860, c: '#45346a'},
  {x: 560, w: 160, h: 620, c: '#33274d'},
  {x: 710, w: 130, h: 740, c: '#3d2f5c'},
  {x: 830, w: 230, h: 520, c: '#2b2140'},
];
const GROUND = 1160;

/** Scene 6 — explosion, the skyline crumbles and debris falls UP into the black hole. */
export const CityCollapse: React.FC<SceneProps> = ({scene}) => {
  const frame = useCurrentFrame();
  const boom = sfxFrame(scene, 'explosion', 27);
  const since = frame - boom;
  const after = since >= 0;

  const flash = interpolate(since, [0, 2, 10], [0, 0.9, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const fireR = after ? interpolate(since, [0, 18], [20, 520], {extrapolateRight: 'clamp'}) : 0;
  const fireO = after ? interpolate(since, [0, 30], [1, 0], {extrapolateRight: 'clamp'}) : 0;
  const crack = after ? interpolate(since, [0, 12], [1, 0], {extrapolateRight: 'clamp'}) : 1;
  const steveX = interpolate(frame, [0, scene.durationInFrames], [80, 1000]);

  return (
    <Stage background="#2a0606">
      <defs>
        <linearGradient id="cc-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#120314" />
          <stop offset="0.6" stopColor="#7a1a12" />
          <stop offset="1" stopColor="#ff7a1a" />
        </linearGradient>
        <radialGradient id="cc-fire">
          <stop offset="0" stopColor="#fff3b0" />
          <stop offset="0.4" stopColor="#ffb000" />
          <stop offset="1" stopColor="#ff2a00" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#cc-sky)" />
      <BlackHole cx={540} cy={290} r={115} frame={frame} id="cc-bh" />

      {BUILDINGS.map((b, i) => {
        const dir = i % 2 === 0 ? -1 : 1;
        const delay = i * 2;
        const tilt = after ? interpolate(since - delay, [0, 30], [0, dir * (12 + i * 3)], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 0;
        const drop = after ? interpolate(since - delay, [0, 30], [0, 80 + i * 20], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 0;
        const pivotX = b.x + (dir > 0 ? b.w : 0);
        return (
          <g key={i} transform={`translate(0 ${drop}) rotate(${tilt} ${pivotX} ${GROUND})`}>
            <rect x={b.x} y={GROUND - b.h} width={b.w} height={b.h} fill={b.c} stroke="#000" strokeWidth={5} />
            {Array.from({length: Math.floor(b.h / 70)}, (_, r) =>
              Array.from({length: Math.floor(b.w / 45)}, (__, c) => (
                <rect
                  key={`${r}-${c}`}
                  x={b.x + 14 + c * 45}
                  y={GROUND - b.h + 20 + r * 70}
                  width={22}
                  height={34}
                  fill={random(`w${i}-${r}-${c}`) > 0.45 ? '#ffd36e' : '#1a1328'}
                  opacity={after && random(`o${i}-${r}-${c}`) > 0.5 ? 0.3 : 1}
                />
              )),
            )}
          </g>
        );
      })}

      {/* debris pulled up toward the black hole */}
      {after
        ? Array.from({length: 40}, (_, i) => {
            const t = Math.max(0, since - random(`t${i}`) * 10);
            const x0 = 80 + random(`x${i}`) * 920;
            const k = Math.min(1, t / 70);
            const x = x0 + (540 - x0) * k * k;
            const y = GROUND - 80 - (GROUND - 380) * k * k - t * 2;
            const s = 8 + random(`s${i}`) * 22;
            return <rect key={i} x={x} y={y} width={s} height={s} fill="#3a2c55" stroke="#000" strokeWidth={3} transform={`rotate(${t * 12} ${x} ${y})`} />;
          })
        : null}

      {/* ground + cracks */}
      <rect x={0} y={GROUND} width={1080} height={760} fill="#1c1410" />
      <path
        d="M 540 1160 L 500 1260 L 560 1340 L 480 1470 L 540 1600 M 500 1260 L 380 1300 L 300 1420 M 560 1340 L 700 1380 L 820 1520"
        stroke="#ff7a1a"
        strokeWidth={14}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        strokeDasharray="1"
        strokeDashoffset={crack}
      />

      <circle cx={540} cy={GROUND - 120} r={fireR} fill="url(#cc-fire)" opacity={fireO} />
      <AnimatedStickman x={steveX} y={GROUND + 40} size={0.9} pose="run" face="panicked" color="#fff" />
      <rect x={0} y={0} width={1080} height={1920} fill="#fff" opacity={flash} />
    </Stage>
  );
};
