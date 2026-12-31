import React, {useLayoutEffect, useRef} from 'react';
import {useCurrentFrame} from 'remotion';
import {config} from '../data/configuration.js';
import {clamp, rnd} from '../lib/math.js';
import {C, EPS, H, W, fill, overlay, rgba} from './core.jsx';

const N = 1024;
let tile = null;
/** One seamless gaussian grain tile per page: fine grain + 2 px clumps, unit contrast around 50 % grey. */
const grainTile = () => {
  if (tile) return tile;
  let s = 0x6e6f6972;
  const u = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const f = new Float32Array(N * N);
  for (let i = 0; i < f.length; i++) f[i] = u() + u() + u() - 1.5;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const ctx = c.getContext('2d'), im = ctx.createImageData(N, N), m = N - 1;
  for (let y = 0, p = 0; y < N; y++) for (let x = 0; x < N; x++, p += 4) {
    const at = (dx, dy) => f[((y + dy) & m) * N + ((x + dx) & m)];
    const v = 0.5 * at(0, 0) + 0.42 * (at(1, 0) + at(0, 1) + at(-1, 0) + at(0, -1)) + 0.22 * (at(1, 1) + at(-1, 1) + at(1, -1) + at(-1, -1));
    im.data[p] = im.data[p + 1] = im.data[p + 2] = 128 + 92 * v; im.data[p + 3] = 255;
  }
  ctx.putImageData(im, 0, 0);
  return (tile = c);
};

/**
 * Film grain, new offset + mirror every frame. Overlay blend → density peaks in the mid-tones, clean blacks and highlights;
 * enough of it survives in dark greys to dither gradients. Keep it LAST, above everything, same stacking context.
 */
export const FilmGrain = ({amount = 0.35, seed = 'grain'}) => {
  const frame = useCurrentFrame();
  const ref = useRef(null);
  const a = clamp(amount * config.intensity.grain, 0, 1.5);
  const on = a > EPS;
  useLayoutEffect(() => {
    if (!on) return;
    const ctx = ref.current.getContext('2d');
    const r = (k) => rnd(`${seed}${frame}${k}`);
    ctx.setTransform(r('fx') > 0.5 ? 1 : -1, 0, 0, r('fy') > 0.5 ? 1 : -1, -Math.floor(r('x') * N), -Math.floor(r('y') * N));
    ctx.fillStyle = ctx.createPattern(grainTile(), 'repeat');
    ctx.fillRect(-4 * N, -4 * N, 8 * N, 8 * N);
  }, [frame, on, seed]);
  if (!on) return null;
  return (
    <canvas ref={ref} width={W} height={H} style={{...fill, pointerEvents: 'none', mixBlendMode: 'overlay', opacity: Math.min(1, a * 0.6)}} />
  );
};

/** Soft optical falloff, slightly wider than tall. amount 1 = corners almost black, centre untouched. */
export const Vignette = ({amount = 0.5}) => {
  const a = clamp(amount, 0, 1);
  if (a < EPS) return null;
  const stops = [[38, 0], [50, 0.05], [62, 0.17], [74, 0.37], [86, 0.62], [100, 0.92]].map(([p, v]) => `${rgba('black', v * a)} ${p}%`);
  return <div style={{...overlay, background: `radial-gradient(69% 71% at 50% 50%, ${stops.join(',')})`}} />;
};

/** amount 1 = 2.39:1 bars. */
export const Letterbox = ({amount = 1, ratio = 2.39}) => {
  const h = Math.max(0, (H - W / ratio) / 2) * clamp(amount);
  if (h < 0.5) return null;
  const bar = {position: 'absolute', left: 0, width: '100%', height: h, background: C.black};
  return <div style={overlay}><div style={{...bar, top: 0}} /><div style={{...bar, bottom: 0}} /></div>;
};

/** Phosphor pitch of 4 px plus one slow brighter roll bar. Darkens only light areas. */
export const Scanlines = ({amount = 0.3}) => {
  const frame = useCurrentFrame();
  const a = clamp(amount * config.intensity.glitch, 0, 1);
  if (a < EPS) return null;
  const y = ((frame * 5) % (H * 1.6)) - H * 0.3;
  return (
    <div style={overlay}>
      <div style={{...fill, background: `repeating-linear-gradient(180deg, ${rgba('black', 0)} 0px, ${rgba('black', 0.75 * a)} 2px, ${rgba('black', 0)} 4px)`}} />
      <div style={{position: 'absolute', left: 0, top: y, width: '100%', height: 260, background: `linear-gradient(180deg, ${rgba('chrome', 0)}, ${rgba('chrome', 0.07 * a)} 85%, ${rgba('chrome', 0)})`}} />
    </div>
  );
};
