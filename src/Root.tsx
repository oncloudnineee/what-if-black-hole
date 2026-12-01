import React from 'react';
import {Composition} from 'remotion';
import {WhatIfVideo} from './WhatIfVideo';
import {calculateMetadata, FPS, HEIGHT, WIDTH} from './timeline';
import type {VideoProps} from './timeline';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="WhatIfVideo"
      component={WhatIfVideo}
      // Placeholder — calculateMetadata replaces this with the exact length of the generated audio.
      durationInFrames={1200}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
      defaultProps={{timeline: null} satisfies VideoProps}
      calculateMetadata={calculateMetadata}
    />
  );
};
