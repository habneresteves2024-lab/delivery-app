import React from 'react';
import {Sequence, useCurrentFrame} from 'remotion';
import {presets} from './presets.js';

/**
 * Draws the cues of data/lyrics.js. Mount it at the film's root (cue.start/end are absolute frames); inside a Sequence pass
 * offset = that Sequence's absolute start. Later cues are drawn on top. cue.lead overrides the preset's lead (0 = start on cue.start).
 */
export const CueRenderer = ({cues = [], offset = 0}) => {
  const abs = useCurrentFrame() + offset;
  return cues.map((c, i) => {
    const preset = presets[c.preset];
    if (!preset) throw new Error(`Cue ${i} ("${c.text}"): unknown preset "${c.preset}". Use one of: ${Object.keys(presets).join(', ')}`);
    if (!(c.end > c.start)) throw new Error(`Cue ${i} ("${c.text}"): end (${c.end}) must be after start (${c.start})`);
    const lead = c.lead ?? preset.lead;
    const from = c.start - lead, D = c.end - from;
    if (abs < from || abs >= c.end) return null;
    const C = preset.component;
    const place = Object.fromEntries(['x', 'y', 'scale', 'emphasis'].filter((k) => c[k] != null).map((k) => [k, c[k]]));
    return (
      <Sequence key={i} from={from - offset} durationInFrames={D} name={`${c.preset} · ${c.text}`} layout="none">
        <C {...preset.props} {...place} text={c.text} exit={c.transition ?? 'cut'} seed={`cue${i}`} durationInFrames={D} absFrame={abs} {...c.props} />
      </Sequence>
    );
  });
};
