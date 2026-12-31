/** Staged moves for the extruded chrome letters. Same props as the 2D typography components, plus Chrome3D props (light, depth, bend…). */
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {config} from '../data/configuration.js';
import {pulse} from '../audio/BeatTimeline.js';
import {clamp, ease, lerp, prog} from '../lib/math.js';
import {Chrome3D} from './Chrome3D.jsx';
import {Exit, useFonts} from './TypeKit.jsx';
import {after, fit, snapIn, step, strike} from './typeStyles.js';

const FW = 5.6, FH = 3.15; // world size of the frame at z = 0 with the default camera

const moves = {
  /** Emerges from the far dark, always decelerating, never arriving. */
  approach: ({t, D, q}) => {
    const s = prog(t, 0, D, (x) => lerp(1 - Math.pow(1 - x, 4), x, 0.12));
    return {pose: {z: lerp(-26, 0.12, s), ry: lerp(0.75, -0.06, s), rx: lerp(-0.22, 0.03, s)}, sweep: lerp(-0.3, 0.75, s), key: clamp(0.15 + s * 1.05), opacity: clamp(t / 6)};
  },
  /** Thrown from behind the lens, stops dead, rocks back. */
  slam: ({t, e, q}) => {
    const s = strike(t, 5, 0.06 + 0.06 * e, 2);
    return {pose: {z: 4.1 * s + 0.16 * q, rx: -0.9 * s + 0.05 * q, ry: 0.16 * after(t, 5, 5) + lerp(-0.13, 0.13, q)}, letterPose: (i, n) => ({rx: 0.55 * after(t, 5 + Math.abs(i - (n - 1) / 2) * 0.7, 2.2) * Math.sin((t - 5) * 1.3), z: 0}), sweep: 0.15 + 0.75 * snapIn(t - 4, 40, 0)};
  },
  /** Every letter is a revolving slab; the word closes left to right, then the whole plate keeps turning a few degrees. */
  turn: ({t, D, e, q}) => ({
    pose: {ry: lerp(-0.34, 0.3, q), rx: lerp(0.1, -0.05, q), z: 0.2 * q},
    letterPose: (i, n) => ({ry: -Math.PI * 1.5 * (1 - snapIn(t - step(i, n, 1.5, 8), 14, 0.05 + 0.04 * e))}),
    sweep: lerp(0, 1, prog(t, 0, D, ease.outQuint)), opacity: clamp(t / 2 + 0.3),
  }),
  /** Hangs whole, inhales, shatters at `at`; shards rush out then float in slow motion. */
  explode: ({t, D, e, q, at}) => {
    const T = at ?? Math.round(clamp(D * 0.46, 12, 40));
    const u = Math.max(0, t - T);
    const s = strike(t, 4, 0.05, 2);
    return {pose: {z: 2.6 * s + 0.1 * prog(t, 4, T) - 0.35 * prog(t, T - 4, T, ease.inExpo) * (t < T ? 1 : 0), ry: lerp(-0.2, 0.22, q)}, explode: t < T ? 0 : clamp((0.34 + 0.3 * e) * (1 - Math.exp(-(u + 1) * 0.42)) + 0.007 * u), sweep: 0.2 + 0.6 * q, red: 0.5 + 1.2 * after(t, T, 7)};
  },
  /** Letters come down a corridor one behind the other, swerving off the walls, and lock into the line in reading order. */
  corridor: ({t, D, e, q}) => ({
    pose: {z: 0.35 * q, rx: 0.04 - 0.08 * q},
    letterPose: (i, n) => {
      const b = strike(t - step(i, n, 1.6, 9), 8, 0.03 + 0.03 * e, 1.7);
      const w = i % 2 ? 1 : -1;
      return {z: -17 * b, x: w * 1.5 * b, y: 0.35 * w * b, ry: w * 1.25 * b, rz: -w * 0.25 * b};
    },
    sweep: lerp(-0.2, 0.9, prog(t, 0, D, ease.outQuint)), opacity: clamp(t / 3 + 0.2),
  }),
};

export const Chrome3DPreset = ({text, variant = 'slam', durationInFrames, x = 50, y = 50, scale = 1, emphasis = 0.7, exit = 'cut', absFrame, light, at, pose, upper = true, ...rest}) => {
  const t = useCurrentFrame();
  const vc = useVideoConfig();
  const ready = useFonts();
  const D = durationInFrames ?? vc.durationInFrames;
  if (!ready) return null;
  const e = clamp(emphasis);
  const word = upper ? String(text).toUpperCase() : text;
  const L = fit(text, {W: 1e5, H: 1e3, rows: 1});
  const w = L.w / L.cap; // width in cap heights = world units
  const size = (w > 5 ? 0.98 : Math.min(4.9 / w, 2)) * scale;
  const m = moves[variant]({t, D, e, q: clamp(t / Math.max(1, D - 1)), at});
  const kick = absFrame == null ? 0 : pulse(absFrame, 'bass', 4) * e * config.intensity.animation;
  const p = {...m.pose, ...pose};
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <Exit kind={exit} f={t} D={D} cx={x} cy={y}>
        <Chrome3D {...rest} text={word} letterPose={m.letterPose} explode={m.explode ?? 0} opacity={m.opacity ?? 1}
          pose={{...p, x: (p.x ?? 0) + ((x - 50) / 100) * FW, y: (p.y ?? 0) - ((y - 50) / 100) * FH, scale: size * (1 + 0.012 * kick)}}
          light={{sweep: m.sweep, red: m.red ?? 0.5, key: (m.key ?? 1) * (1 + 0.18 * kick), ...light}} />
      </Exit>
    </AbsoluteFill>
  );
};
