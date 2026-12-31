import React, {useLayoutEffect, useRef} from 'react';
import {useCurrentFrame} from 'remotion';
import {config} from '../data/configuration.js';
import {pulse} from '../audio/BeatTimeline.js';
import {clamp} from '../lib/math.js';
import {C, H, W, fbm, hash, layer, noise, rgb} from './drawing.js';

/* Light is computed in floating point on a small raster, dithered, enlarged, then given a fine static
   tooth at full resolution. This keeps very dark ramps free of 8-bit steps. */
const LW = 640, LH = 360;
const dither = Float32Array.from({length: LW * LH}, (_, i) => hash(i, 7) + hash(i, 91) - 1);
const g = (d) => Math.exp(-d * d);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export const HORIZON = 0.7; // floor line, fraction of the height
/* o[0] = neutral light, o[1] = red light, both normalised so the brightest area is about 1. u,v in 0..1, t in frames. */
const shade = {
  // Black lacquer: one huge soft source, off-axis.
  void: (u, v, t, o) => {
    o[0] = g((u - 0.3) / 0.52) * g((v - 0.2) / 0.62) + 0.22 * g((u - 0.92) / 0.2) * g((v - 0.8) / 0.5);
    o[1] = 0.9 * g((u - 1.02) / 0.4) * g((v - 1.04) / 0.5);
  },
  // Wide strip light behind the horizon, mirrored in polished black stone.
  floor: (u, v, t, o) => {
    const wall = (x, h) => 0.56 * g((x - 0.5) / 0.36) * g(h / 0.3) + 0.44 * g((x - 0.5) / 0.23) * g(h / 0.07);
    const redw = (x, h) => 0.7 * g((x - 0.76) / 0.2) * g(h / 0.045) + 0.36 * g((x - 0.76) / 0.27) * g(h / 0.16);
    if (v < HORIZON) { const h = HORIZON - v; o[0] = wall(u, h); o[1] = redw(u, h); return; }
    const d = (v - HORIZON) / (1 - HORIZON), z = 1 / (d + 0.09); // d: 0 horizon, 1 near edge
    const rough = noise((u - 0.5) * z * 9 + 60, z * 7) - 0.5;
    const x = u + rough * 0.018 * (0.3 + d), h = (v - HORIZON) * 0.66 + rough * 0.012;
    const fres = 0.26 + 0.56 * (1 - d) ** 3;
    const pool = 0.38 * g((u - 0.5) / (0.2 + 0.16 * d)) * g((d - 0.42) / 0.3) * (0.86 + 0.28 * noise(u * 26, z * 5 + 30));
    o[0] = wall(x, h) * fres + pool;
    o[1] = redw(x, h) * fres * 1.15 + 0.12 * g((u - 0.79) / 0.2) * g((d - 0.35) / 0.4);
  },
  // Low, layered smoke, lit from the upper right.
  fog: (u, v, t, o) => {
    const wx = noise(u * 2.2 + t * 0.002, v * 2.4 + 4) - 0.5;
    const f = fbm(u * 3.1 + wx * 1.3 - t * 0.0042 + 30, v * 4.6 + wx + t * 0.0012);
    const body = smooth(0.2, 0.86, f) * smooth(0.12, 1.02, v + (f - 0.5) * 0.35);
    o[0] = 1.25 * body * (0.25 + 0.75 * g((u - 0.72) / 0.42) * g((v - 0.55) / 0.6)) + 0.16 * g((u - 0.78) / 0.4) * g((v - 0.1) / 0.5);
    o[1] = 1.25 * body * g((u - 0.16) / 0.34) * g((v - 0.92) / 0.5);
  },
  // Backlight behind the subject, cut by slow horizontal strata.
  haze: (u, v, t, o) => {
    const k = 0.58 + 0.84 * fbm(u * 1.5 - t * 0.003 + 20, v * 9 + 20);
    o[0] = g(Math.hypot((u - 0.5) / 0.44, (v - 0.47) / 0.4)) * k;
    o[1] = 0.8 * g(Math.hypot((u - 0.5) / 0.6, (v - 0.62) / 0.34)) * k;
  },
  // Deep red mass rising from below the frame, never reaching the upper third.
  redglow: (u, v, t, o) => {
    const k = fbm(u * 2.4 + t * 0.003, v * 2.8 - t * 0.004 + 40);
    o[0] = g((u - 0.2) / 0.5) * g((v - 0.1) / 0.5);
    o[1] = 1.15 * g(Math.hypot((u - 0.54) / 0.62, (v - 1.16) / 0.52)) * (0.7 + 0.6 * k) + 0.1 * g((v - 0.8) / 0.5) * k;
  },
};
let tooth = null;
const getTooth = () => {
  if (tooth) return tooth;
  tooth = document.createElement('canvas'); tooth.width = tooth.height = 256;
  const c = tooth.getContext('2d'), im = c.createImageData(256, 256), chrome = rgb(C.chrome);
  for (let i = 0; i < 65536; i++) {
    const n = hash(i, 23) + hash(i, 57) - 1;
    im.data.set(n > 0 ? [...chrome, n * 7] : [0, 0, 0, -n * 26], i * 4);
  }
  c.putImageData(im, 0, 0);
  return tooth;
};
let small = null, image = null;
/** Paints a light function onto a full-frame 2D context. Shared with Narrative.jsx. */
export const paintLight = (ctx, fn, t, L, R) => {
  if (!small) {
    small = document.createElement('canvas'); small.width = LW; small.height = LH;
    image = small.getContext('2d').createImageData(LW, LH);
  }
  const o = [0, 0], px = image.data, K = rgb(C.black), I = rgb(C.chrome), D = rgb(C.deepRed), E = rgb(C.red);
  for (let y = 0, i = 0; y < LH; y++) {
    const v = (y + 0.5) / LH;
    for (let x = 0; x < LW; x++, i++) {
      fn((x + 0.5) / LW, v, t, o);
      const n = o[0] * L, r = Math.min(1, o[1] * R), q = r * r * 0.7, d = dither[i] * 0.9 + 0.5, j = i * 4;
      for (let c = 0; c < 3; c++) px[j + c] = Math.floor(K[c] + (I[c] - K[c]) * n + (D[c] + (E[c] - D[c]) * q - K[c]) * r + d);
      px[j + 3] = 255;
    }
  }
  small.getContext('2d').putImageData(image, 0, 0);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(small, 0, 0, W, H);
  ctx.fillStyle = ctx.createPattern(getTooth(), 'repeat');
  ctx.fillRect(0, 0, W, H);
};

/**
 * light: brightest neutral area as a fraction of chrome (0.05 barely there, 0.15 clear, 0.3 bright).
 * red: brightest red area, 0..1 (1 = full palette red). reactive: how much the bass breathes the light.
 */
export const Background = ({variant = 'void', red, light = 0.1, absFrame, reactive = 1}) => {
  const frame = useCurrentFrame();
  const t = absFrame ?? frame;
  const ref = useRef(null);
  const env = config.intensity.environment;
  const beat = reactive * pulse(t, 'bass', 5);
  const L = light * env * (1 + 0.14 * beat), R = (red ?? (variant === 'redglow' ? 0.8 : 0)) * env * (1 + 0.15 * beat);
  useLayoutEffect(() => { paintLight(ref.current.getContext('2d'), shade[variant] ?? shade.void, t, L, R); }, [variant, L, R, t]);
  return (
    <div style={{...layer, background: C.black}}>
      <canvas ref={ref} width={W} height={H} style={{width: '100%', height: '100%', display: 'block'}} />
      {variant === 'floor' ? (
        <div style={{position: 'absolute', left: 0, right: 0, top: `${HORIZON * 100}%`, height: 1, opacity: clamp(L * 2.4) * 0.7,
          background: `linear-gradient(90deg, transparent 8%, ${C.chrome} 50%, transparent 92%)`}} />
      ) : null}
    </div>
  );
};
