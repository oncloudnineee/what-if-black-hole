import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/google-fonts/Montserrat';
import type {Speaker, TimedLine, TimedWord} from '../timeline';

const {fontFamily} = loadFont('normal', {weights: ['900'], subsets: ['latin']});

export const HIGHLIGHT = '#FFE600';
const CAPTION_CENTER_Y = 1335; // lower-middle safe zone (~70% of 1920)

const SPEAKER_TAG: Record<Speaker, {label: string; color: string} | null> = {
  narrator: null,
  citizen: {label: 'STEVE', color: '#ff3b30'},
  anchor: {label: 'NEWS ANCHOR', color: '#1f6bff'},
};

/** Thick black outline built from a ring of hard text-shadows (renders identically in every Chrome build). */
const outline = (r: number) =>
  Array.from({length: 16}, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    return `${(Math.cos(a) * r).toFixed(1)}px ${(Math.sin(a) * r).toFixed(1)}px 0 #000`;
  })
    .concat(`0 ${r + 6}px 0 #000`)
    .join(', ');

const OUTLINE = outline(9);

const CAPTION_SIDE = 80;
const CAPTION_WIDTH = 1080 - 2 * CAPTION_SIDE;
const COLUMN_GAP = 36;
const CAP_ADVANCE_EM = 0.78; // conservative average advance of Montserrat Black capitals

/**
 * Shrinks the punchy default size only when needed, so a burst wraps to at most two rows
 * (keeping clear of the news lower third/ticker) and no single word is wider than the frame.
 */
const fitFontSize = (words: TimedWord[], preferred: number) => {
  const width = (w: TimedWord, size: number) => w.text.length * size * CAP_ADVANCE_EM;
  const rows = (size: number) => {
    let n = 1;
    let x = 0;
    for (const w of words) {
      const ww = width(w, size);
      if (x > 0 && x + COLUMN_GAP + ww > CAPTION_WIDTH) {
        n++;
        x = ww;
      } else {
        x += (x > 0 ? COLUMN_GAP : 0) + ww;
      }
    }
    return n;
  };
  let size = preferred;
  while (size > 48 && (rows(size) > 2 || words.some((w) => width(w, size) > CAPTION_WIDTH))) size -= 4;
  return size;
};

/** Groups words into punchy 1-3 word bursts, breaking on punctuation. */
const chunk = (words: TimedWord[]) => {
  const chunks: TimedWord[][] = [];
  let cur: TimedWord[] = [];
  for (const w of words) {
    cur.push(w);
    const longPair = cur.length === 2 && cur[0].text.length + w.text.length > 13;
    if (cur.length === 3 || /[.,!?…:]$/.test(w.text) || longPair) {
      chunks.push(cur);
      cur = [];
    }
  }
  if (cur.length) chunks.push(cur);
  return chunks;
};

export const Captions: React.FC<{lines: TimedLine[]}> = ({lines}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const line = [...lines].reverse().find((l) => frame >= l.startFrame - 2);
  if (!line || line.words.length === 0) return null;
  if (frame > line.startFrame + line.durationInFrames + 12) return null;

  const chunks = chunk(line.words);
  const active = [...chunks].reverse().find((c) => frame >= c[0].startFrame - 1) ?? chunks[0];
  const chars = active.reduce((n, w) => n + w.text.length, 0);
  const fontSize = fitFontSize(active, chars > 15 ? 96 : chars > 10 ? 110 : 128);
  const tag = SPEAKER_TAG[line.speaker];

  return (
    <div
      style={{
        position: 'absolute',
        left: CAPTION_SIDE,
        right: CAPTION_SIDE,
        top: CAPTION_CENTER_Y,
        translate: '0 -50%',
        fontFamily,
        fontWeight: 900,
        pointerEvents: 'none',
      }}
    >
      {tag ? (
        // Sits above the words, so the words stay centred in the safe zone and never push down into the lower third.
        <div style={{position: 'absolute', left: 0, right: 0, bottom: '100%', marginBottom: 18, display: 'flex', justifyContent: 'center'}}>
          <div
            style={{
              backgroundColor: tag.color,
              color: '#fff',
              fontSize: 44,
              padding: '6px 22px',
              borderRadius: 14,
              border: '5px solid #000',
              letterSpacing: 2,
              rotate: '-3deg',
            }}
          >
            {tag.label}
          </div>
        </div>
      ) : null}
      <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: COLUMN_GAP, rowGap: 0}}>
        {active.map((w, i) => {
          const next = active[i + 1];
          const spoken = frame >= w.startFrame - 1;
          const isActive = spoken && (next ? frame < next.startFrame : frame <= w.endFrame + 4);
          const pop = spring({frame: frame - w.startFrame + 1, fps, config: {damping: 9, stiffness: 280, mass: 0.55}});
          return (
            <span
              key={`${w.text}-${w.startFrame}`}
              style={{
                display: 'inline-block',
                fontSize,
                lineHeight: 1.08,
                textTransform: 'uppercase',
                color: w.highlight ? HIGHLIGHT : '#fff',
                textShadow: OUTLINE,
                opacity: spoken ? 1 : 0,
                scale: String(spoken ? (0.4 + 0.6 * pop) * (isActive ? 1.08 : 1) : 0.4),
                rotate: isActive && w.highlight ? '-4deg' : '0deg',
              }}
            >
              {w.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};
