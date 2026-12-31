import React from 'react';
import {Composition} from 'remotion';
import {config} from './data/configuration.js';
import {totalFrames} from './data/timeline.js';
import {ChromeNoir} from './compositions/ChromeNoir.jsx';
import {demos} from './demos/index.js';
const v = {width: config.video.width, height: config.video.height, fps: config.video.fps};
export const Root = () => (
  <>
    <Composition id="ChromeNoir" component={ChromeNoir} durationInFrames={totalFrames} {...v} />
    {demos.map((d) => <Composition key={d.id} id={`demo-${d.id}`} component={d.component} durationInFrames={d.durationInFrames} {...v} />)}
  </>
);
