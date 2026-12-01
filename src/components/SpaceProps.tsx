import React from 'react';
import {random} from 'remotion';

export const W = 1080;
export const H = 1920;

type Lens = {cx: number; cy: number; r: number};

/** Twinkling starfield. With `lens`, stars are pushed outward and smeared into arcs around the black hole. */
export const Starfield: React.FC<{frame: number; count?: number; seed?: string; drift?: number; lens?: Lens; height?: number; opacity?: number}> = ({
  frame,
  count = 320,
  seed = 'stars',
  drift = 0.4,
  lens,
  height = H,
  opacity = 1,
}) => {
  const stars: React.ReactNode[] = [];
  for (let i = 0; i < count; i++) {
    let x = random(`${seed}-x-${i}`) * W;
    let y = (random(`${seed}-y-${i}`) * height + frame * drift * (0.4 + random(`${seed}-d-${i}`))) % height;
    const size = Math.pow(random(`${seed}-s-${i}`), 3) * 3.2 + 0.9;
    const twinkle = 0.55 + 0.45 * Math.sin(frame * 0.12 + i * 1.7);
    let rx = size;
    let ry = size;
    let angle = 0;
    if (lens) {
      const dx = x - lens.cx;
      const dy = y - lens.cy;
      const d = Math.max(1, Math.hypot(dx, dy));
      if (d < lens.r * 1.05) continue; // hidden behind the event horizon
      const push = 1 + (lens.r * lens.r * 1.4) / (d * d);
      x = lens.cx + dx * push;
      y = lens.cy + dy * push;
      rx = size * (1 + (lens.r * 2.2) / d);
      angle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    }
    stars.push(
      <ellipse
        key={i}
        cx={x}
        cy={y}
        rx={rx}
        ry={ry}
        fill="#fff"
        opacity={twinkle * opacity}
        transform={angle ? `rotate(${angle.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})` : undefined}
      />,
    );
  }
  return <g>{stars}</g>;
};

/** Black hole: glow, accretion disk (back + front halves), photon ring and event-horizon shadow. */
export const BlackHole: React.FC<{cx: number; cy: number; r: number; frame: number; id: string; heat?: number; tilt?: number}> = ({
  cx,
  cy,
  r,
  frame,
  id,
  heat = 1,
  tilt = -12,
}) => {
  const rx = r * 2.4;
  const ry = r * 0.5;
  const dash = `${(r * 0.5).toFixed(1)} ${(r * 0.22).toFixed(1)}`;
  const spin = -frame * r * 0.12;
  return (
    <g>
      <defs>
        <radialGradient id={`${id}-glow`}>
          <stop offset="0.38" stopColor="#ffb347" stopOpacity={0.95 * heat} />
          <stop offset="0.55" stopColor="#ff6a1f" stopOpacity={0.45 * heat} />
          <stop offset="1" stopColor="#ff2d00" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={`${id}-disk`} x1="0" x2="1">
          <stop offset="0" stopColor="#ff7a18" />
          <stop offset="0.5" stopColor="#fff1c1" />
          <stop offset="1" stopColor="#ff4e00" />
        </linearGradient>
      </defs>
      <circle cx={cx} cy={cy} r={r * 3} fill={`url(#${id}-glow)`} />
      <g transform={`rotate(${tilt} ${cx} ${cy})`}>
        {/* lensed far side of the disk, bent up over the top of the hole */}
        <path
          d={`M ${cx - r * 1.28} ${cy} A ${r * 1.28} ${r * 1.28} 0 0 1 ${cx + r * 1.28} ${cy}`}
          stroke={`url(#${id}-disk)`}
          strokeWidth={r * 0.2}
          fill="none"
          opacity={0.85 * heat}
        />
        <ellipse cx={cx} cy={cy} rx={rx} ry={ry} stroke={`url(#${id}-disk)`} strokeWidth={r * 0.32} fill="none" opacity={0.55 * heat} />
        <circle cx={cx} cy={cy} r={r} fill="#000" />
        <circle cx={cx} cy={cy} r={r * 1.06} stroke="#ffe7b0" strokeWidth={Math.max(2, r * 0.05)} fill="none" opacity={0.9 * heat} />
        {/* front half of the disk crossing in front of the shadow */}
        <path
          d={`M ${cx - rx} ${cy} A ${rx} ${ry} 0 0 0 ${cx + rx} ${cy}`}
          stroke={`url(#${id}-disk)`}
          strokeWidth={r * 0.32}
          fill="none"
          opacity={0.95 * heat}
        />
        <path
          d={`M ${cx - rx} ${cy} A ${rx} ${ry} 0 0 0 ${cx + rx} ${cy}`}
          stroke="#fff6dc"
          strokeWidth={r * 0.08}
          strokeDasharray={dash}
          strokeDashoffset={spin}
          fill="none"
          opacity={0.7 * heat}
        />
      </g>
    </g>
  );
};

export const Earth: React.FC<{cx: number; cy: number; r: number; id: string; squash?: number; tint?: number}> = ({cx, cy, r, id, squash = 1, tint = 0}) => (
  <g transform={`translate(${cx} ${cy}) scale(${(1 / Math.sqrt(squash)).toFixed(3)} ${squash.toFixed(3)})`}>
    <defs>
      <radialGradient id={`${id}-ocean`} cx="0.4" cy="0.35" r="0.75">
        <stop offset="0" stopColor="#4fb4ff" />
        <stop offset="0.7" stopColor="#1557c0" />
        <stop offset="1" stopColor="#072866" />
      </radialGradient>
      <clipPath id={`${id}-clip`}>
        <circle cx={0} cy={0} r={r} />
      </clipPath>
    </defs>
    <circle cx={0} cy={0} r={r * 1.06} fill="#7fd4ff" opacity={0.25} />
    <circle cx={0} cy={0} r={r} fill={`url(#${id}-ocean)`} />
    <g clipPath={`url(#${id}-clip)`} fill="#3fae5a">
      <path d={`M ${-r * 0.6} ${-r * 0.5} q ${r * 0.3} ${-r * 0.3} ${r * 0.55} ${-r * 0.05} q ${r * 0.1} ${r * 0.35} ${-r * 0.15} ${r * 0.45} q ${-r * 0.35} ${r * 0.05} ${-r * 0.4} ${-r * 0.4} Z`} />
      <path d={`M ${r * 0.15} ${-r * 0.1} q ${r * 0.45} ${-r * 0.15} ${r * 0.6} ${r * 0.25} q ${-r * 0.05} ${r * 0.45} ${-r * 0.35} ${r * 0.5} q ${-r * 0.3} ${-r * 0.3} ${-r * 0.25} ${-r * 0.75} Z`} />
      <path d={`M ${-r * 0.75} ${r * 0.2} q ${r * 0.25} ${-r * 0.05} ${r * 0.35} ${r * 0.25} q ${-r * 0.1} ${r * 0.3} ${-r * 0.35} ${r * 0.2} Z`} />
    </g>
    <circle cx={0} cy={0} r={r} fill="#ff2a00" opacity={tint} />
    <circle cx={0} cy={0} r={r} fill="none" stroke="#bfe9ff" strokeWidth={r * 0.04} opacity={0.6} />
  </g>
);

export const Moon: React.FC<{cx: number; cy: number; r: number; squash?: number; rotate?: number}> = ({cx, cy, r, squash = 1, rotate = 0}) => (
  <g transform={`translate(${cx} ${cy}) rotate(${rotate}) scale(${(1 / Math.sqrt(squash)).toFixed(3)} ${squash.toFixed(3)})`}>
    <circle cx={0} cy={0} r={r} fill="#d9d9e0" stroke="#9a9aa8" strokeWidth={r * 0.06} />
    <circle cx={-r * 0.35} cy={-r * 0.25} r={r * 0.2} fill="#b7b7c2" />
    <circle cx={r * 0.3} cy={r * 0.15} r={r * 0.28} fill="#bdbdc8" />
    <circle cx={-r * 0.1} cy={r * 0.5} r={r * 0.12} fill="#b0b0bb" />
  </g>
);

/** Full-frame SVG wrapper with the 1080x1920 coordinate system used by every scene. */
export const Stage: React.FC<{children: React.ReactNode; background?: string}> = ({children, background}) => (
  <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{position: 'absolute', inset: 0, background}}>
    {children}
  </svg>
);
