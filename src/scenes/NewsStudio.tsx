import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/google-fonts/Montserrat';
import {AnimatedStickman} from '../components/AnimatedStickman';
import {BlackHole, Earth, Stage, Starfield} from '../components/SpaceProps';
import type {SceneProps} from './types';

const {fontFamily} = loadFont('normal', {weights: ['900'], subsets: ['latin']});

type Variant = 'blackhole' | 'tidal';

const COPY: Record<Variant, {headline: string; ticker: string}> = {
  blackhole: {
    headline: 'BREAKING NEWS',
    ticker: 'BLACK HOLE ENTERS SOLAR SYSTEM  •  NASA: "WE CAN\'T SEE IT"  •  STARS BENDING OVER NORTH AMERICA  •  ',
  },
  tidal: {
    headline: 'TIDAL ALERT',
    ticker: 'EVERYTHING IS STRETCHING  •  STAY INDOORS  •  DO NOT LOOK UP  •  PASTA SALES UP 900%  •  ',
  },
};

export const NewsStudio: React.FC<SceneProps & {variant: Variant}> = ({scene, variant}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const dur = scene.durationInFrames;
  const copy = COPY[variant];

  const lowerThird = spring({frame: frame - 3, fps, config: {damping: 14, stiffness: 160}});
  const tickerX = 1080 - ((frame * 11) % 2400);
  const live = Math.floor(frame / 12) % 2 === 0;

  // Screen graphic
  const arrowProgress = interpolate(frame, [6, dur * 0.8], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const stretch = interpolate(frame, [0, dur], [1, 1.55], {extrapolateRight: 'clamp'});
  const arrowPulse = 1 + 0.15 * Math.sin(frame * 0.5);

  return (
    <Stage background="#04102b">
      <defs>
        <linearGradient id="ns-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0c2a6b" />
          <stop offset="1" stopColor="#020713" />
        </linearGradient>
        <clipPath id="ns-screen">
          <rect x={140} y={170} width={800} height={540} rx={22} />
        </clipPath>
      </defs>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#ns-bg)" />
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d={`M ${180 + i * 360} 0 L ${60 + i * 360 + 40 * Math.sin(frame * 0.05 + i)} 1200 L ${300 + i * 360 + 40 * Math.sin(frame * 0.05 + i)} 1200 Z`}
          fill="#5aa2ff"
          opacity={0.06}
        />
      ))}

      {/* video wall */}
      <rect x={128} y={158} width={824} height={564} rx={30} fill="#000" stroke="#2b6cff" strokeWidth={8} />
      <g clipPath="url(#ns-screen)">
        <rect x={140} y={170} width={800} height={540} fill="#03030c" />
        <Starfield frame={frame} count={110} seed="ns" height={720} />
        {variant === 'blackhole' ? (
          <>
            <BlackHole cx={380} cy={400} r={70} frame={frame} id="ns-bh" />
            <Earth cx={790} cy={560} r={70} id="ns-earth" />
            <path
              d="M 470 430 Q 640 420 720 520"
              stroke="#ff3b30"
              strokeWidth={14}
              fill="none"
              strokeDasharray="420"
              strokeDashoffset={420 * (1 - arrowProgress)}
              strokeLinecap="round"
            />
            <path d="M 700 470 L 735 535 L 665 530 Z" fill="#ff3b30" opacity={arrowProgress > 0.95 ? 1 : 0} />
          </>
        ) : (
          <>
            <BlackHole cx={540} cy={250} r={55} frame={frame} id="ns-bh2" />
            <Earth cx={540} cy={520} r={110} id="ns-earth2" squash={stretch} />
            {[-1, 1].map((d) => (
              <path
                key={d}
                d={`M 540 ${520 + d * 110 * stretch + d * 20} l 0 ${d * 60 * arrowPulse} m -26 ${-d * 26} l 26 ${d * 26} l 26 ${-d * 26}`}
                stroke="#FFE600"
                strokeWidth={12}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
          </>
        )}
      </g>
      <g opacity={live ? 1 : 0.35}>
        <rect x={160} y={190} width={118} height={52} rx={10} fill="#ff1f1f" />
        <text x={219} y={230} fontFamily={fontFamily} fontWeight={900} fontSize={34} fill="#fff" textAnchor="middle">
          LIVE
        </text>
      </g>

      {/* anchor behind the desk */}
      <AnimatedStickman x={540} y={1180} size={1.05} pose="point" facing={-1} face={variant === 'tidal' ? 'shocked' : 'angry'} tie="#d0021b" color="#f2f5ff" />

      {/* desk */}
      <path d="M 90 1000 L 990 1000 L 930 1190 L 150 1190 Z" fill="#132a63" stroke="#2b6cff" strokeWidth={6} />
      <rect x={90} y={990} width={900} height={22} rx={8} fill="#5aa2ff" />
      <text x={540} y={1120} fontFamily={fontFamily} fontWeight={900} fontSize={64} fill="#ffffff" opacity={0.9} textAnchor="middle" letterSpacing={6}>
        WHAT IF NEWS
      </text>

      {/* lower third (sits below the caption band) */}
      <g transform={`translate(${(lowerThird - 1) * 1100} 0)`}>
        <rect x={50} y={1500} width={520} height={96} rx={10} fill="#e10600" stroke="#000" strokeWidth={6} />
        <text x={310} y={1566} fontFamily={fontFamily} fontWeight={900} fontSize={54} fill="#fff" textAnchor="middle">
          {copy.headline}
        </text>
      </g>
      <rect x={0} y={1596} width={1080} height={84} fill="#ffffff" />
      <rect x={0} y={1596} width={1080} height={8} fill="#e10600" />
      <text x={tickerX} y={1656} fontFamily={fontFamily} fontWeight={900} fontSize={46} fill="#0b1a3a">
        {copy.ticker + copy.ticker}
      </text>
    </Stage>
  );
};
