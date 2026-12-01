import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';

export type StickFace = 'neutral' | 'happy' | 'shocked' | 'angry' | 'panicked' | 'dead';
export type StickPose = 'idle' | 'sit' | 'run' | 'wave' | 'panicWave' | 'float' | 'point' | 'stretch';

export type StickmanProps = {
  /** x of the feet in the parent SVG */
  x: number;
  /** y of the feet (ground line) in the parent SVG */
  y: number;
  size?: number;
  face?: StickFace;
  pose?: StickPose;
  /** 1 = facing right, -1 = facing left */
  facing?: 1 | -1;
  color?: string;
  /** frame (scene-relative) at which the figure springs into view (0 = visible immediately) */
  delay?: number;
  /** vertical stretch factor (spaghettification) */
  stretch?: number;
  /** tie colour for the news anchor */
  tie?: string;
  /** override the animation clock (e.g. to slow down / freeze time) */
  time?: number;
  rotate?: number;
};

// Limb angles in degrees: 0 = straight down, +90 = forward (facing direction), 180 = up.
// Each limb is [upper segment angle, bend of lower segment relative to upper].
type Rig = {
  lean: number;
  bob: number;
  spin: number;
  armBack: [number, number];
  armFront: [number, number];
  legBack: [number, number];
  legFront: [number, number];
};

const S = Math.sin;
const rad = (deg: number) => (deg * Math.PI) / 180;

const rigFor = (pose: StickPose, t: number): Rig => {
  switch (pose) {
    case 'sit':
      return {lean: -4, bob: S(t * 0.12) * 1.5, spin: 0, armBack: [-15, 40], armFront: [25, 35], legBack: [86, -88], legFront: [92, -92]};
    case 'run': {
      const p = t * 0.55;
      return {
        lean: 14,
        bob: -Math.abs(S(p)) * 10,
        spin: 0,
        armBack: [-55 * S(p), 75],
        armFront: [55 * S(p), 75],
        legBack: [42 * S(p), -55 * Math.max(0, S(p + 1.4)) - 8],
        legFront: [-42 * S(p), -55 * Math.max(0, S(p + 1.4 + Math.PI)) - 8],
      };
    }
    case 'wave':
      return {lean: 0, bob: S(t * 0.15) * 2, spin: 0, armBack: [-12, -6], armFront: [150 + 22 * S(t * 0.45), 25 * S(t * 0.45)], legBack: [-7, 0], legFront: [7, 0]};
    case 'panicWave': {
      const p = t * 0.9;
      return {
        lean: 3 * S(p * 1.7),
        bob: -Math.abs(S(p)) * 9,
        spin: 4 * S(p * 0.8),
        armBack: [-165 + 32 * S(p), 35 * S(p + 1)],
        armFront: [165 + 32 * S(p + Math.PI), -35 * S(p + 2)],
        legBack: [-18 + 16 * S(p), -18],
        legFront: [18 + 16 * S(p + Math.PI), -18],
      };
    }
    case 'float':
      return {
        lean: 0,
        bob: S(t * 0.07) * 14,
        spin: 9 * S(t * 0.05),
        armBack: [-70 + 14 * S(t * 0.08), 30],
        armFront: [70 + 14 * S(t * 0.08 + 1), -30],
        legBack: [-22 + 10 * S(t * 0.06), 28],
        legFront: [26 + 10 * S(t * 0.06 + 2), -24],
      };
    case 'point':
      return {lean: 2, bob: S(t * 0.15) * 2, spin: 0, armBack: [-35, 105], armFront: [118 + 4 * S(t * 0.3), -8], legBack: [-9, 0], legFront: [9, 0]};
    case 'stretch':
      return {lean: 0, bob: 0, spin: 3 * S(t * 0.4), armBack: [-172 + 6 * S(t * 0.6), 0], armFront: [172 - 6 * S(t * 0.6), 0], legBack: [-6, 0], legFront: [6, 0]};
    case 'idle':
    default:
      return {lean: 0, bob: S(t * 0.12) * 2, spin: 0, armBack: [-14 + 3 * S(t * 0.1), -10], armFront: [14 - 3 * S(t * 0.1), 10], legBack: [-7, 0], legFront: [7, 0]};
  }
};

// Body proportions (size = 1 => ~340px tall)
const HEAD_R = 50;
const TORSO = 125;
const UPPER_ARM = 66;
const FOREARM = 62;
const THIGH = 70;
const SHIN = 68;
const STROKE = 15;

const segment = (x: number, y: number, angle: number, len: number, facing: number) => [x + S(rad(angle)) * len * facing, y + Math.cos(rad(angle)) * len] as const;

const limbPath = (x: number, y: number, [a1, a2]: [number, number], l1: number, l2: number, facing: number) => {
  const [x1, y1] = segment(x, y, a1, l1, facing);
  const [x2, y2] = segment(x1, y1, a1 + a2, l2, facing);
  return {d: `M ${x.toFixed(1)} ${y.toFixed(1)} L ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`, end: [x2, y2] as const};
};

const Face: React.FC<{face: StickFace; t: number}> = ({face, t}) => {
  const ink = '#111';
  switch (face) {
    case 'happy':
      return (
        <g>
          <circle cx={-17} cy={-8} r={6} fill={ink} />
          <circle cx={17} cy={-8} r={6} fill={ink} />
          <path d="M -20 12 Q 0 34 20 12" stroke={ink} strokeWidth={6} fill="none" strokeLinecap="round" />
        </g>
      );
    case 'shocked':
      return (
        <g>
          <path d="M -32 -34 L -8 -40 M 32 -34 L 8 -40" stroke={ink} strokeWidth={5} strokeLinecap="round" />
          <circle cx={-17} cy={-12} r={13} fill="#fff" stroke={ink} strokeWidth={4} />
          <circle cx={17} cy={-12} r={13} fill="#fff" stroke={ink} strokeWidth={4} />
          <circle cx={-17} cy={-12} r={4.5} fill={ink} />
          <circle cx={17} cy={-12} r={4.5} fill={ink} />
          <ellipse cx={0} cy={22} rx={11} ry={15} fill={ink} />
        </g>
      );
    case 'angry':
      return (
        <g>
          <path d="M -32 -30 L -8 -18 M 32 -30 L 8 -18" stroke={ink} strokeWidth={6} strokeLinecap="round" />
          <circle cx={-17} cy={-6} r={6} fill={ink} />
          <circle cx={17} cy={-6} r={6} fill={ink} />
          <path d="M -20 26 Q 0 10 20 26" stroke={ink} strokeWidth={6} fill="none" strokeLinecap="round" />
        </g>
      );
    case 'panicked': {
      const jx = S(t * 2.3) * 3;
      const jy = S(t * 3.1) * 3;
      const drop = (t * 3) % 40;
      return (
        <g>
          <path d="M -30 -38 L -8 -30 M 30 -38 L 8 -30" stroke={ink} strokeWidth={5} strokeLinecap="round" />
          <circle cx={-17} cy={-10} r={14} fill="#fff" stroke={ink} strokeWidth={4} />
          <circle cx={17} cy={-10} r={14} fill="#fff" stroke={ink} strokeWidth={4} />
          <circle cx={-17 + jx} cy={-10 + jy} r={4} fill={ink} />
          <circle cx={17 + jx} cy={-10 - jy} r={4} fill={ink} />
          <path d="M -22 24 Q -11 14 0 24 Q 11 34 22 24" stroke={ink} strokeWidth={6} fill="none" strokeLinecap="round" />
          <path d={`M 46 ${-22 + drop} q 7 12 0 16 q -7 -4 0 -16 Z`} fill="#6ec8ff" opacity={1 - drop / 40} />
          <path d={`M -48 ${-30 + ((drop + 20) % 40)} q 6 10 0 14 q -6 -4 0 -14 Z`} fill="#6ec8ff" opacity={1 - ((drop + 20) % 40) / 40} />
        </g>
      );
    }
    case 'dead':
      return (
        <g stroke={ink} strokeWidth={6} strokeLinecap="round">
          <path d="M -26 -18 L -10 -2 M -10 -18 L -26 -2 M 10 -18 L 26 -2 M 26 -18 L 10 -2" />
          <path d="M -16 22 L 16 22" />
          <path d="M 4 22 q 4 14 10 0" fill="#ff6b8a" stroke={ink} strokeWidth={3} />
        </g>
      );
    case 'neutral':
    default:
      return (
        <g>
          <circle cx={-17} cy={-8} r={6} fill={ink} />
          <circle cx={17} cy={-8} r={6} fill={ink} />
          <path d="M -14 20 L 14 20" stroke={ink} strokeWidth={6} strokeLinecap="round" />
        </g>
      );
  }
};

export const AnimatedStickman: React.FC<StickmanProps> = ({
  x,
  y,
  size = 1,
  face = 'neutral',
  pose = 'idle',
  facing = 1,
  color = '#111',
  delay = 0,
  stretch = 1,
  tie,
  time,
  rotate = 0,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = time ?? frame;
  const rig = rigFor(pose, t);

  // Spring "pop" when the character enters.
  // Only characters with a delay "pop" in — delay 0 means already on screen at the first frame.
  const pop = delay > 0 ? spring({frame: frame - delay, fps, config: {damping: 11, stiffness: 190, mass: 0.7}}) : 1;
  if (frame < delay) return null;

  // Legs first, so we know how high the hip must sit for the lowest foot to touch the ground.
  const legBackRel = limbPath(0, 0, rig.legBack, THIGH, SHIN, facing);
  const legFrontRel = limbPath(0, 0, rig.legFront, THIGH, SHIN, facing);
  const hipY = -Math.max(legBackRel.end[1], legFrontRel.end[1]) + rig.bob;
  const legBack = limbPath(0, hipY, rig.legBack, THIGH, SHIN, facing);
  const legFront = limbPath(0, hipY, rig.legFront, THIGH, SHIN, facing);

  const neck = segment(0, hipY, 180 + rig.lean, TORSO, facing);
  const shoulder = segment(0, hipY, 180 + rig.lean, TORSO - 18, facing);
  const head = segment(neck[0], neck[1], 180 + rig.lean, HEAD_R + 6, facing);
  const armBack = limbPath(shoulder[0], shoulder[1], rig.armBack, UPPER_ARM, FOREARM, facing);
  const armFront = limbPath(shoulder[0], shoulder[1], rig.armFront, UPPER_ARM, FOREARM, facing);

  const sx = size * pop * (1 / Math.sqrt(stretch));
  const sy = size * pop * stretch;

  const line = {stroke: color, strokeWidth: STROKE, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none'};

  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate + rig.spin}) scale(${sx.toFixed(4)} ${sy.toFixed(4)})`}>
      <ellipse cx={0} cy={4} rx={70} ry={12} fill="#000" opacity={0.18} />
      <path d={legBack.d} {...line} />
      <path d={armBack.d} {...line} />
      <path d={`M 0 ${hipY.toFixed(1)} L ${neck[0].toFixed(1)} ${neck[1].toFixed(1)}`} {...line} />
      {tie ? (
        <path
          d={`M ${neck[0]} ${neck[1] + 4} l -11 14 l 11 46 l 11 -46 Z`}
          fill={tie}
          stroke={color}
          strokeWidth={3}
        />
      ) : null}
      <path d={legFront.d} {...line} />
      <path d={armFront.d} {...line} />
      <circle cx={armFront.end[0]} cy={armFront.end[1]} r={9} fill={color} />
      <circle cx={armBack.end[0]} cy={armBack.end[1]} r={9} fill={color} />
      <g transform={`translate(${head[0].toFixed(1)} ${head[1].toFixed(1)}) rotate(${(rig.lean * facing) / 2}) scale(${Math.pow(stretch, 0.25).toFixed(4)} ${Math.pow(stretch, -0.5).toFixed(4)})`}>
        <circle cx={0} cy={0} r={HEAD_R} fill="#fff" stroke={color} strokeWidth={STROKE * 0.75} />
        <Face face={face} t={t} />
      </g>
    </g>
  );
};
