import React from 'react';
import {AbsoluteFill, interpolate, Sequence, staticFile} from 'remotion';
import {Audio} from '@remotion/media';
import {Camera} from './components/Camera';
import {Captions} from './components/Captions';
import type {TimedScene, VideoProps} from './timeline';
import {BeachTides} from './scenes/BeachTides';
import {CityCollapse} from './scenes/CityCollapse';
import {FrozenEdge} from './scenes/FrozenEdge';
import {LivingRoom} from './scenes/LivingRoom';
import {MoonHeist} from './scenes/MoonHeist';
import {NewsStudio} from './scenes/NewsStudio';
import {SpaceReveal} from './scenes/SpaceReveal';
import {Spaghetti} from './scenes/Spaghetti';

const MUSIC_VOLUME = 0.32;
const DUCK = 0.25; // -12 dB while someone is talking

const SceneVisual: React.FC<{scene: TimedScene}> = ({scene}) => {
  switch (scene.env) {
    case 'livingRoomHook':
      return <LivingRoom scene={scene} variant="hook" />;
    case 'livingRoomLoop':
      return <LivingRoom scene={scene} variant="loop" />;
    case 'newsBlackHole':
      return <NewsStudio scene={scene} variant="blackhole" />;
    case 'newsTidal':
      return <NewsStudio scene={scene} variant="tidal" />;
    case 'spaceReveal':
      return <SpaceReveal scene={scene} />;
    case 'beachTides':
      return <BeachTides scene={scene} />;
    case 'moonHeist':
      return <MoonHeist scene={scene} />;
    case 'cityCollapse':
      return <CityCollapse scene={scene} />;
    case 'spaghetti':
      return <Spaghetti scene={scene} />;
    case 'frozenEdge':
      return <FrozenEdge scene={scene} />;
    default:
      return <AbsoluteFill style={{backgroundColor: '#111'}} />;
  }
};

const Scene: React.FC<{scene: TimedScene; audio: boolean}> = ({scene, audio}) => {
  const isLoop = scene.env === 'livingRoomLoop';
  return (
    <AbsoluteFill>
      <Camera
        durationInFrames={scene.durationInFrames}
        whip={scene.index > 0}
        direction={scene.index % 2 === 0 ? 1 : -1}
        // The loop scene zooms OUT so its last frame matches the hook's first frame.
        zoom={isLoop ? [1.12, 1] : [1, 1.12]}
        shakes={scene.sfx.map((s) => ({frame: s.startFrame, strength: s.shake}))}
      >
        <SceneVisual scene={scene} />
      </Camera>
      <Captions lines={scene.lines} />

      {audio ? (
        <>
          {scene.index > 0 ? <Audio src={staticFile('audio/whoosh.mp3')} volume={0.55} /> : null}
          {scene.lines.map((line) => (
            <Sequence key={line.id} from={line.startFrame} durationInFrames={line.durationInFrames + 2} layout="none" name={line.id}>
              <Audio src={staticFile(line.file)} />
            </Sequence>
          ))}
          {scene.sfx.map((s, i) => (
            <Sequence key={`${s.name}-${i}`} from={s.startFrame} layout="none" name={`sfx: ${s.name}`}>
              <Audio src={staticFile(s.file)} volume={s.volume} />
            </Sequence>
          ))}
        </>
      ) : null}
    </AbsoluteFill>
  );
};

export const WhatIfVideo: React.FC<VideoProps> = ({timeline}) => {
  if (!timeline) return <AbsoluteFill style={{backgroundColor: '#000'}} />;
  const {speech} = timeline;

  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      {timeline.scenes.map((scene) => (
        <Sequence key={scene.id} from={scene.from} durationInFrames={scene.durationInFrames} name={scene.id}>
          <Scene scene={scene} audio={timeline.audioReady} />
        </Sequence>
      ))}
      {timeline.audioReady ? (
        <Audio
          src={staticFile('audio/drone.mp3')}
          loop
          loopVolumeCurveBehavior="extend"
          volume={(f) => {
            // Auto-duck: -12 dB whenever a voice line is playing, with short ramps.
            let duck = 0;
            for (const [a, b] of speech) {
              duck = Math.max(duck, interpolate(f, [a - 4, a, b, b + 6], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
            }
            return MUSIC_VOLUME * (1 - (1 - DUCK) * duck);
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};
