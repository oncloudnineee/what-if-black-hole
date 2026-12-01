import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';

export type ShakeCue = {frame: number; strength: number};

const WHIP_FRAMES = 7;

/**
 * Wraps a scene with retention editing:
 *  - whip-pan entrance (fast slide + motion blur) on every cut except the first
 *  - smooth constant zoom across the scene
 *  - decaying screen shake on loud sound effects
 *  - a white flash frame at the cut
 */
export const Camera: React.FC<{
  children: React.ReactNode;
  durationInFrames: number;
  whip: boolean;
  direction?: 1 | -1;
  zoom?: [number, number];
  shakes?: ShakeCue[];
}> = ({children, durationInFrames, whip, direction = 1, zoom = [1, 1.1], shakes = []}) => {
  const frame = useCurrentFrame();

  let shakeX = 0;
  let shakeY = 0;
  let shakeRot = 0;
  for (const cue of shakes) {
    if (frame < cue.frame || cue.strength <= 0) continue;
    const decay = Math.exp(-(frame - cue.frame) / 9);
    const amp = cue.strength * decay;
    shakeX += amp * Math.sin(frame * 2.9 + cue.frame);
    shakeY += amp * Math.cos(frame * 3.7 + cue.frame * 0.5);
    shakeRot += amp * 0.05 * Math.sin(frame * 2.1);
  }

  const whipX = whip
    ? interpolate(frame, [0, WHIP_FRAMES], [direction * 1300, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.out(Easing.cubic),
      })
    : 0;
  const blur = whip ? interpolate(frame, [0, WHIP_FRAMES], [36, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 0;

  return (
    <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#000'}}>
      <AbsoluteFill
        style={{
          scale: String(
            interpolate(frame, [0, durationInFrames], zoom, {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.inOut(Easing.quad),
            }),
          ),
          translate: `${(whipX + shakeX).toFixed(1)}px ${shakeY.toFixed(1)}px`,
          rotate: `${shakeRot.toFixed(2)}deg`,
          filter: blur > 0.5 ? `blur(${blur.toFixed(1)}px)` : undefined,
        }}
      >
        {children}
      </AbsoluteFill>
      {whip ? (
        <AbsoluteFill
          style={{
            backgroundColor: '#fff',
            opacity: interpolate(frame, [0, 5], [0.55, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};
