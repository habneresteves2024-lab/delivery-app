import React from 'react';
import {Audio, interpolate, staticFile, useVideoConfig} from 'remotion';
import {config} from '../data/configuration.js';
// A missing file fails the render with a 404 on public/<file>; `assertMusic` (scripts/lib/music.mjs) explains it up front.
export const AudioTrack = () => {
  const {fps, durationInFrames: d} = useVideoConfig();
  const m = config.music;
  if (!m.file) return null;
  return (
    <Audio
      src={staticFile(m.file)}
      startFrom={Math.round(m.startFrom * fps)}
      volume={(f) => m.volume * interpolate(f, [0, Math.max(1, m.fadeInSeconds * fps), d - Math.max(2, m.fadeOutSeconds * fps), d - 1], [0, 1, 1, m.fadeOutSeconds ? 0 : 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}
    />
  );
};
