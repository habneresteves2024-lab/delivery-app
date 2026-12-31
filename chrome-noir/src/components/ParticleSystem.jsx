import React, {useLayoutEffect, useMemo, useRef} from 'react';
import {useCurrentFrame} from 'remotion';
import {config} from '../data/configuration.js';
import {pulse} from '../audio/BeatTimeline.js';
import {clamp, ease, lerp, prog, rnd} from '../lib/math.js';
import {C, H, HOT, W, hash, layer, mix, noise, tint} from './drawing.js';

const COUNT = {dust: 130, sparks: 150, embers: 90, shards: 60, rain: 170, gather: 6500};
const wrap = (v, m) => ((v % m) + m) % m;
const TAU = Math.PI * 2;
const discs = {};
/** Pre-rendered soft disc: blur without a filter. */
export const disc = (color) => {
  if (discs[color]) return discs[color];
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, tint(color, 1)); g.addColorStop(0.35, tint(color, 0.62)); g.addColorStop(0.7, tint(color, 0.14)); g.addColorStop(1, tint(color, 0));
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return (discs[color] = c);
};

/* ---- 'gather' targets: the shape is rasterised once and sampled; edge pixels are favoured so the outline reads ---- */
const targets = {};
const sample = (shape, n, seed) => {
  const key = `${shape}|${n}|${seed}`;
  if (targets[key]) return targets[key];
  const w = 960, h = 540, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d', {willReadFrequently: true}); c.fillStyle = C.white; c.translate(w / 2, h / 2);
  if (shape === 'heart') {
    c.beginPath(); c.moveTo(0, -92); c.bezierCurveTo(-44, -196, -218, -176, -204, -34); c.bezierCurveTo(-192, 70, -66, 132, 0, 206); c.bezierCurveTo(66, 132, 192, 70, 204, -34); c.bezierCurveTo(218, -176, 44, -196, 0, -92); c.fill();
    // the symbol is TWO halves: a seam of darkness stays open between them
    c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.moveTo(-13, -200); c.lineTo(-13, 215); c.lineTo(13, 215); c.lineTo(13, -200); c.fill();
  } else if (shape === 'crescent') {
    c.beginPath(); c.arc(0, 0, 200, 0, TAU); c.fill(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(88, -26, 176, 0, TAU); c.fill();
  } else {
    let s = 400; c.font = `${s}px ${config.fonts.massive}`; c.textAlign = 'center';
    s = Math.min(330, (s * 830) / Math.max(1, c.measureText(shape).width)); c.font = `${s}px ${config.fonts.massive}`;
    const m = c.measureText(shape); c.fillText(shape, 0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  }
  const d = c.getImageData(0, 0, w, h).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 127, inside = [], edge = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) (on(x - 3, y) && on(x + 3, y) && on(x, y - 3) && on(x, y + 3) ? inside : edge).push([x, y]);
  if (!edge.length) return (targets[key] = []);
  const sd = Math.floor(rnd(`gs${seed}`) * 1e6);
  return (targets[key] = Array.from({length: n}, (_, i) => {
    const r = (k) => hash(i + sd, k), isEdge = r(1) < 0.3 || !inside.length, from = isEdge ? edge : inside, q = from[Math.floor(r(2) * from.length)];
    // lit like a solid: how far the point is from the rim towards the light (upper left) sets its brightness
    let lit = 1; if (!isEdge) { let k = 0; while (k < 11 && on(q[0] - k * 7, q[1] - k * 6)) k++; lit = 0.16 + 0.84 * (1 - k / 11) ** 1.7; } else lit = on(q[0] - 6, q[1] - 5) ? 0.4 : 1;
    const j = (r(9) + r(10) + r(11) - 1.5) * (isEdge ? 9 : 3), j2 = (r(12) + r(13) + r(14) - 1.5) * (isEdge ? 9 : 3); // powder, not a contour line
    let px = q[0] + j - w / 2;
    if (shape === 'heart') { const sd = q[0] < w / 2 ? -1 : 1; if (px * sd < 12) px = sd * (12 + r(15) * 6); if (isEdge && Math.abs(q[0] - w / 2) < 18) lit *= 0.55; } // keep the seam dark
    return {x: px / w, y: (q[1] + j2) / h - 0.5, edge: isEdge, lit, a: r(5), b: r(6), c: r(7), d: r(8)};
  }));
};

/* All motion is closed-form in the frame number, so any frame can be rendered in isolation. */
const draw = {
  dust: (c, P, t, k, beat) => {
    for (const p of P) {
      const z = p.a ** 2.2; // few near, many far
      const x = wrap(p.b * W + t * (0.18 + z * 1.1) * (p.c > 0.35 ? 1 : -0.5) + Math.sin(t * 0.013 + p.d * TAU) * 26 * (0.3 + z), W + 120) - 60;
      const y = wrap(p.e * H - t * (0.1 + z * 0.5) + Math.cos(t * 0.011 + p.f * TAU) * 20, H + 120) - 60;
      const s = 4 + z * 25, tw = 0.55 + 0.45 * Math.sin(t * (0.03 + p.g * 0.05) + p.h * TAU);
      c.globalAlpha = clamp(k * tw * (z > 0.45 ? 0.1 : 0.9 - z) * (1 + beat * 0.5));
      c.drawImage(disc(p.g > 0.94 ? C.red : C.chrome), x - s / 2, y - s / 2, s, s);
    }
  },
  sparks: (c, P, t, k, beat, o) => {
    if (t < 0) return;
    c.lineCap = 'round';
    for (const p of P) {
      const life = 9 + p.a * p.a * 38;
      if (t > life) continue;
      const ang = p.b * TAU, v = 16 + 66 * p.c ** 2, drag = 0.075 + p.d * 0.05;
      const at = (f) => { const d = (1 - Math.exp(-drag * f)) / drag; return [o.x + Math.cos(ang) * v * d, o.y + Math.sin(ang) * v * 0.72 * d + 0.17 * f * f]; };
      const [x1, y1] = at(t + 1), [x0, y0] = at(Math.max(0.25, t - 0.5 - p.e * 0.7)), q = t / life;
      c.globalAlpha = clamp(k * (1 - q) ** 0.8);
      c.lineWidth = (0.9 + p.f * 2.3) * (1 - q * 0.6);
      c.strokeStyle = q < 0.22 ? C.white : q < 0.5 ? (p.g > 0.45 ? C.chrome : HOT) : p.g > 0.45 ? mix(C.chrome, C.graphite, q) : mix(C.red, C.deepRed, q);
      c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    }
  },
  embers: (c, P, t, k, beat) => {
    for (const p of P) {
      const life = 90 + p.a * 120, f = wrap(t + p.b * life * 7, life), q = f / life, z = p.c ** 1.6;
      const x = p.d * W + Math.sin(f * 0.035 + p.e * TAU) * (30 + 50 * z) + Math.sin(f * 0.011 + p.f * TAU) * 60;
      const y = H + 30 - q * (420 + 620 * p.g) * (0.7 + 0.5 * z);
      const s = 6 + z * 12, al = Math.sin(Math.PI * q) ** 0.7 * (0.6 + 0.4 * Math.sin(t * (0.2 + p.h * 0.3) + p.a * TAU));
      c.globalAlpha = clamp(k * al * (1 + beat * 0.4) * (z > 0.6 ? 0.45 : 0.9));
      c.drawImage(disc(z > 0.6 ? C.deepRed : C.red), x - s, y - s, s * 2, s * 2);
      if (z < 0.6) { c.fillStyle = HOT; c.beginPath(); c.arc(x, y, 0.8 + z * 1.4, 0, TAU); c.fill(); }
    }
  },
  shards: (c, P, t, k, beat, o) => {
    if (t < 0) return;
    for (const p of P) {
      const ang = p.a * TAU, sp = 12 + 34 * p.b, d = (1 - Math.exp(-0.05 * (t + 1))) / 0.05;
      const z = 1 + (p.c - 0.25) * d * 0.075; // toward or away from the lens
      if (z < 0.15 || z > 7) continue;
      const x = o.x + Math.cos(ang) * sp * d * z, y = o.y + Math.sin(ang) * sp * 0.62 * d * z + 0.11 * t * t;
      if (x < -300 || x > W + 300 || y > H + 300 || y < -300) continue;
      const size = (9 + 44 * p.d ** 2.4) * z;
      const rx = p.e * TAU + t * (0.05 + p.f * 0.16), ry = p.g * TAU + t * (0.04 + p.h * 0.13), rz = ang + t * 0.02 * (p.f - 0.5);
      const V = [[-0.5, -0.9 - p.h], [0.35 + p.c * 0.3, -0.1], [0.05, 1 + p.g], [-0.4, 0.3]].map(([a, b]) => {
        const X = a * Math.cos(ry), Y = b * Math.cos(rx) - a * Math.sin(ry) * Math.sin(rx) * 0.5;
        return [x + size * (X * Math.cos(rz) - Y * Math.sin(rz)), y + size * (X * Math.sin(rz) + Y * Math.cos(rz))];
      });
      const spec = Math.abs(Math.cos(rx) * Math.cos(ry)) ** 14 + 0.35 * Math.abs(Math.sin(rx + ry)) ** 20;
      const g = c.createLinearGradient(V[0][0], V[0][1], V[2][0], V[2][1]), edge = p.g > 0.9 ? C.red : C.chrome;
      g.addColorStop(0, mix(C.graphite, C.white, clamp(spec))); g.addColorStop(0.48, mix(C.black, C.chrome, clamp(0.12 + spec * 0.8)));
      g.addColorStop(0.52, mix(C.black, C.graphite, 0.6)); g.addColorStop(1, mix(C.graphite, edge, clamp(0.2 + spec)));
      c.globalAlpha = clamp(k * (1.25 - t / (42 + p.h * 30)));
      c.beginPath(); V.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath();
      c.fillStyle = g; c.fill(); c.lineWidth = 1; c.strokeStyle = tint(edge, 0.55); c.stroke();
    }
  },
  rain: (c, P, t, k, beat) => {
    const slant = 0.055;
    for (const p of P) {
      const z = p.a ** 1.8, v = 26 + 46 * z, len = 46 + 190 * z, cycle = (H + len + 200) * (1 + p.c * 0.6);
      const y = wrap(p.b * cycle * 3 + t * v, cycle) - 100;
      if (y - len > H) continue;
      const x = p.d * (W + 160) - 80 - y * slant, g = c.createLinearGradient(0, y - len, 0, y), col = p.e > 0.95 ? C.red : C.chrome;
      g.addColorStop(0, tint(col, 0)); g.addColorStop(0.86, tint(col, 0.2 + 0.24 * z)); g.addColorStop(1, tint(col, 0.42 + 0.34 * z));
      c.globalAlpha = clamp(k * (0.8 + beat * 0.4));
      c.strokeStyle = g; c.lineWidth = 0.8 + z * 1.3;
      c.beginPath(); c.moveTo(x + len * slant, y - len); c.lineTo(x, y); c.stroke();
    }
  },
  /* q 0 = cloud, 1 = shape. Points travel along a curl-like drift, not straight lines, and settle one after another. */
  gather: (c, P, t, k, beat, o, {q, scale, red, spread}) => {
    const cr = disc(C.chrome), rd = disc(C.red);
    for (const p of P) {
      const e = ease.inOut(clamp((q * 1.45 - p.a * 0.45)));
      const free = 1 - e, dir = p.b * TAU, far = (180 + 760 * p.c) * spread;
      const dx = Math.cos(dir) * far + Math.sin(t * 0.017 + p.d * TAU) * 34, dy = Math.sin(dir) * far * 0.6 + Math.cos(t * 0.014 + p.c * TAU) * 34;
      const tx = o.x + p.x * W * scale, ty = o.y + p.y * H * scale;
      const curl = (noise(tx * 0.006 + 9, ty * 0.006 + t * 0.006) - 0.5) * 420 * free * e;
      const x = tx + dx * free + curl + (p.b - 0.5) * 1.6 * Math.sin(t * 0.09 + p.d * TAU), y = ty + dy * free - curl * 0.7;
      if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue;
      const isRed = p.d < red, big = p.c > 0.985 ? 2.2 : 1, s = (3.6 + 4.2 * p.b * p.b) * big * (1 + free * 1.2 * p.a);
      c.globalAlpha = clamp(k * lerp(0.42, 0.12 + 1.25 * p.lit, e) * (0.72 + 0.28 * Math.sin(t * 0.11 + p.b * 40)) * (1 + beat * 0.3));
      c.drawImage(isRed ? rd : cr, x - s / 2, y - s / 2, s, s);
    }
  },
};

/**
 * origin: percent of the frame. burstFrame: LOCAL frame of the burst (sparks, shards).
 * gather: shape 'heart' | 'crescent' | any word; progress 0→.38 condenses, holds, .66→1 disperses
 * (or drive it yourself with amount 0..1); scale; red = share of red points; spread = size of the free cloud.
 */
export const ParticleSystem = ({variant = 'dust', count, seed = 1, burstFrame = 0, absFrame, intensity = 1, origin = {x: 50, y: 50}, shape = 'heart', progress = 0.5, amount, scale = 1, red = 0.12, spread = 1}) => {
  const frame = useCurrentFrame();
  const ref = useRef(null);
  const n = Math.round(count ?? COUNT[variant] ?? 100), gather = variant === 'gather';
  const P = useMemo(() => gather ? null : Array.from({length: n}, (_, i) => Object.fromEntries([...'abcdefgh'].map((k) => [k, rnd(`${seed}-${variant}-${i}${k}`)]))), [n, seed, variant, gather]);
  const k = intensity * config.intensity.particles;
  const beat = pulse(absFrame ?? frame, 'perc', 3);
  const burst = variant === 'sparks' || variant === 'shards';
  const q = amount ?? prog(progress, 0, 0.38) * (1 - prog(progress, 0.66, 1));
  const veil = amount != null ? 1 : prog(progress, 0, 0.1) * (1 - prog(progress, 0.84, 1));
  useLayoutEffect(() => {
    const c = ref.current.getContext('2d');
    c.globalAlpha = 1; c.clearRect(0, 0, W, H);
    const pts = gather ? sample(shape, n, seed) : P;
    if (k > 0.001) draw[variant]?.(c, pts, burst ? frame - burstFrame : absFrame ?? frame, k * (gather ? veil : 1), beat, {x: (origin.x / 100) * W, y: (origin.y / 100) * H}, {q, scale, red, spread});
  });
  return <canvas ref={ref} width={W} height={H} style={layer} />;
};
