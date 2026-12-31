import React, {useLayoutEffect, useRef} from 'react';
import {useCurrentFrame} from 'remotion';
import {config} from '../data/configuration.js';
import {clamp, rnd} from '../lib/math.js';
import {EPS, H, W, fill, noise1, rgba} from './core.jsx';

/** Ragged light leaking past a worn gate: broken hairline plus soft bumps growing inwards. */
const edge = (ctx, key, top, a) => {
  const base = 38 + rnd(`${key}j`, -3, 3), y = (v) => (top ? v : H - v);
  const step = 4;
  for (let x = 0; x < W; x += step) {
    const wear = noise1(`${key}w`, x / 210), n = noise1(`${key}n`, x / 34), slow = noise1(`edge${top}`, x / 420 + 3);
    const v = clamp((slow + 0.5 * wear + 0.15) * 1.1);
    if (v < 0.02) continue;
    ctx.fillStyle = rgba('chrome', a * 0.5 * v);
    ctx.fillRect(x, y(base + n * 2.5), step, 2);
    const h = Math.max(0, n * 0.7 + wear * 0.6 - 0.1) * 34;
    if (h > 1) {
      const g = ctx.createLinearGradient(0, y(base), 0, y(base + h));
      g.addColorStop(0, rgba('chrome', a * 0.26 * v)); g.addColorStop(1, rgba('chrome', 0));
      ctx.fillStyle = g;
      ctx.fillRect(x, Math.min(y(base), y(base + h)), step, h);
    }
  }
};

/**
 * Old print: specks, curled hairs, a wandering scratch and worn top/bottom gate edges. State changes every 2 frames.
 * edges / hairs scale those parts separately (0 = off). Transparent; sits above the picture, below FilmGrain.
 */
export const FilmDust = ({amount = 0.5, absFrame, seed = 'dust', edges = 1, hairs = 1}) => {
  const local = useCurrentFrame();
  const f = Math.floor((absFrame ?? local) / 2);
  const ref = useRef(null);
  const a = clamp(amount * config.intensity.grain, 0, 1.5);
  const on = a > EPS;
  useLayoutEffect(() => {
    if (!on) return;
    const ctx = ref.current.getContext('2d');
    const r = (k, lo, hi) => rnd(`${seed}${f}${k}`, lo, hi);
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = 'round';
    const count = Math.round(r('n', 5, 15) * (0.4 + 0.8 * a));
    for (let i = 0; i < count; i++) {
      const big = r(`b${i}`) > 0.86, R = big ? r(`r${i}`, 2.4, 4.5) : r(`r${i}`, 0.7, 1.9);
      ctx.fillStyle = rgba('chrome', a * r(`a${i}`, 0.35, 1));
      ctx.beginPath();
      ctx.ellipse(r(`x${i}`, 0, W), r(`y${i}`, 0, H), R * r(`e${i}`, 1, 2.6), R, r(`t${i}`, 0, 3.14), 0, 6.2832);
      ctx.fill();
    }
    const nh = r('hn') < 0.5 ? 1 : r('hn') < 0.68 ? 2 : 0;
    for (let i = 0; i < nh && hairs > 0; i++) {
      let x = r(`hx${i}`, 0.04, 0.96) * W, y = r(`hy${i}`, 0.08, 0.92) * H, t = r(`ht${i}`, 0, 6.28);
      const curl = r(`hc${i}`, -0.16, 0.16), n = Math.round(r(`hl${i}`, 6, 20));
      ctx.strokeStyle = rgba('chrome', Math.min(1, a * hairs * r(`ha${i}`, 0.35, 0.8)));
      ctx.lineWidth = r(`hw${i}`, 1, 2);
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < n; k++) { t += curl + 0.22 * noise1(`${seed}${f}${i}`, k * 0.6); x += Math.cos(t) * 5; y += Math.sin(t) * 5; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    if (noise1(`${seed}sc`, f / 14) > 0.25) {
      ctx.fillStyle = rgba('chrome', a * 0.1);
      ctx.fillRect((0.5 + 0.42 * noise1(`${seed}sx`, f / 60)) * W + r('sj', -2, 2), 0, 1.5, H);
    }
    if (edges > 0) { edge(ctx, `${seed}${f}t`, true, a * edges); edge(ctx, `${seed}${f}b`, false, a * edges); }
  }, [f, on, a, seed, edges, hairs]);
  return on ? <canvas ref={ref} width={W} height={H} style={{...fill, pointerEvents: 'none'}} /> : null;
};
