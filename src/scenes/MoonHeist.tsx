import React from 'react';
import {Easing, interpolate, useCurrentFrame} from 'remotion';
import {loadFont} from '@remotion/google-fonts/Montserrat';
import {AnimatedStickman} from '../components/AnimatedStickman';
import {BlackHole, Earth, Moon, Stage, Starfield} from '../components/SpaceProps';
import type {SceneProps} from './types';
import {lineStart} from './types';

const {fontFamily} = loadFont('normal', {weights: ['900'], subsets: ['latin']});

/** Scene 5 — the Moon gets yanked out of orbit and spirals into the black hole. */
export const MoonHeist: React.FC<SceneProps> = ({scene}) => {
  const frame = useCurrentFrame();
  const dur = scene.durationInFrames;
  const cs = lineStart(scene, 1);
  const angry = frame >= cs;

  const p = interpolate(frame, [4, dur * 0.85], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.cubic)});
  const startX = 170;
  const startY = 760;
  const holeX = 820;
  const holeY = 300;
  const moonX = startX + (holeX - startX) * p + Math.sin(p * Math.PI) * -120;
  const moonY = startY + (holeY - startY) * p;
  const moonR = interpolate(p, [0, 0.8, 1], [70, 50, 6]);

  return (
    <Stage background="#02020a">
      <Starfield frame={frame} count={260} seed="mh" lens={{cx: holeX, cy: holeY, r: 105}} />
      <BlackHole cx={holeX} cy={holeY} r={105} frame={frame} id="mh-bh" />
      {/* broken orbit */}
      <ellipse cx={540} cy={1180} rx={520} ry={470} fill="none" stroke="#9fb4ff" strokeWidth={5} strokeDasharray="22 20" opacity={0.5 * (1 - p)} />
      {/* moon trail */}
      {Array.from({length: 8}, (_, i) => {
        const q = Math.max(0, p - i * 0.025);
        return (
          <circle
            key={i}
            cx={startX + (holeX - startX) * q + Math.sin(q * Math.PI) * -120}
            cy={startY + (holeY - startY) * q}
            r={moonR * (1 - i * 0.1)}
            fill="#d9d9e0"
            opacity={0.12 * (8 - i) * (p > 0 ? 0.35 : 0)}
          />
        );
      })}
      <Moon cx={moonX} cy={moonY} r={moonR} squash={1 + p * 1.6} rotate={-40} />
      <Earth cx={540} cy={1250} r={290} id="mh-earth" />
      <AnimatedStickman x={540} y={968} size={0.6} pose={angry ? 'panicWave' : 'wave'} face={angry ? 'angry' : 'neutral'} color="#fff" />
      {/* mini live banner */}
      <g>
        <rect x={80} y={130} width={560} height={78} rx={10} fill="#e10600" stroke="#000" strokeWidth={5} />
        <text x={360} y={184} fontFamily={fontFamily} fontWeight={900} fontSize={44} fill="#fff" textAnchor="middle">
          LIVE: MOON MISSING
        </text>
      </g>
    </Stage>
  );
};
