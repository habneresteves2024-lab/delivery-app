import React from 'react';
import {config} from '../data/configuration.js';
import {clamp, rnd} from '../lib/math.js';
import {EPS, H, W, col, overlay, rgb, rgba} from './core.jsx';

// Eased falloff stops: no visible disc edge, no Mach band.
const falloff = (color, a, r = 100) => [[0, 1], [0.08, 0.8], [0.18, 0.56], [0.32, 0.33], [0.5, 0.15], [0.7, 0.05], [0.86, 0.012], [1, 0]]
  .map(([s, v]) => `${rgba(color, a * v)} ${(s * r).toFixed(1)}%`).join(', ');

/**
 * Lamp hit: hot core, wide coloured bloom, anamorphic streak. x,y percent.
 * Light colours are capped so the frame never strobes white; red may reach a full bloom.
 */
export const LightFlash = ({amount = 0, color = 'red', x = 50, y = 50, streak = 1}) => {
  const a = clamp(amount * config.intensity.flash, 0, 1.2);
  if (a < EPS) return null;
  const [r, g, b] = rgb(color);
  const light = (0.3 * r + 0.59 * g + 0.11 * b) / 255;
  const cap = light > 0.5 ? 0.42 : 0.9;
  const at = `at ${x}% ${y}%`;
  const s = 0.55 + 0.45 * a;
  return (
    <div style={{...overlay, mixBlendMode: 'screen', background: [
      `radial-gradient(${520 * s}px ${8 + 10 * a}px ${at}, ${falloff('white', 0.9 * a * streak)})`,
      `radial-gradient(${1500 * s}px ${26 + 44 * a}px ${at}, ${falloff(color, 0.95 * a * streak)})`,
      `radial-gradient(${120 * s}px ${84 * s}px ${at}, ${falloff('white', a * (light > 0.5 ? 0.65 : 0.5))})`,
      `radial-gradient(${1450 * s}px ${900 * s}px ${at}, ${falloff(color, cap * a)})`,
    ].join(',')}} />
  );
};

/** Anamorphic streaks: hairline core inside a soft flare, each on its own lane and clock. progress 0..1 = one pass. */
export const LightStreaks = ({progress = 0, count = 5, seed = 'st', color = 'red', amount = 1}) => {
  const p = clamp(progress), k = amount * config.intensity.flash;
  if (p <= 0 || p >= 1 || k < EPS) return null;
  return (
    <div style={{...overlay, mixBlendMode: 'screen'}}>
      {Array.from({length: Math.min(24, count)}, (_, i) => {
        const r = (n, a, b) => rnd(`${seed}${i}${n}`, a, b);
        const start = r('s', 0, 0.35), q = clamp((p - start) / (1 - 0.35));
        const env = Math.sin(Math.PI * q) ** 0.8;
        if (env < 0.01) return null;
        const hero = i % 4 === 0, dir = i % 2 ? -1 : 1;
        const len = r('l', 0.5, 0.9) * W * (hero ? 1.25 : 0.7) * (0.5 + 0.7 * env), th = hero ? 34 : r('t', 9, 18);
        const travel = 1 - (1 - q) ** 3; // fast in, drifts out
        const cx = W * (dir > 0 ? -0.15 + 1.1 * travel : 1.15 - 1.1 * travel);
        const y = H * ((i + r('y', 0.2, 0.8)) / count);
        const chrome = i % 4 === 2;
        const e = env * k * (hero ? 1 : 0.65);
        return (
          <div key={i} style={{position: 'absolute', left: cx - len / 2, top: y - th * 3, width: len, height: th * 6, background: [
            `radial-gradient(50% 1.6px at 50% 50%, ${falloff(chrome ? 'chrome' : 'white', 0.95 * e)})`,
            `radial-gradient(50% ${th * 0.32}px at 50% 50%, ${falloff(chrome ? 'chrome' : color, (chrome ? 0.45 : 1) * e)})`,
            `radial-gradient(42% 50% at 50% 50%, ${falloff(chrome ? 'chrome' : 'deepRed', (chrome ? 0.08 : 0.42) * e)})`,
          ].join(',')}} />
        );
      })}
    </div>
  );
};
