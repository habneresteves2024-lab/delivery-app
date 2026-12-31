import React, {useLayoutEffect, useRef} from 'react';
import {useCurrentFrame} from 'remotion';
import {config} from '../data/configuration.js';
import {bassAt, pulse} from '../audio/BeatTimeline.js';
import {clamp, ease, lerp, rnd} from '../lib/math.js';
import {C, H, HOT, W, hash, layer, noise, rgb, tint} from './drawing.js';
import {disc} from './ParticleSystem.jsx';

/* Out-of-focus smoke. Three tileable plates of warped density are lit once, then flown through as slabs in depth:
   each slab grows from far to near, is faded at both ends and replaced, so the camera can travel for ever. */
const T = 448, TAU = Math.PI * 2;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const pn = (x, y, per, s) => { // value noise with period `per`
  const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi;
  fx = fx * fx * fx * (fx * (fx * 6 - 15) + 10); fy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const w = (n) => ((n % per) + per) % per, h = (i, j) => hash(w(i) + w(j) * 97, s), a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
  return a + (b - a) * fx + (c - a + (a - b - c + d) * fx) * fy;
};
const pf = (u, v, p, s) => pn(u * p, v * p, p, s) * 0.55 + pn(u * p * 2, v * p * 2, p * 2, s + 1) * 0.29 + pn(u * p * 4, v * p * 4, p * 4, s + 2) * 0.16;
let plates = null;
const getPlates = () => {
  if (plates) return plates;
  const K = rgb(C.black), D = rgb(C.deepRed), E = rgb(C.red), G = rgb(C.graphite), I = rgb(C.chrome);
  return (plates = [11, 37, 71].map((s) => {
    const den = new Float32Array(T * T);
    for (let j = 0, i = 0; j < T; j++) for (let k = 0; k < T; k++, i++) {
      const u = k / T, v = j / T, a = pf(u, v, 3, s) - 0.5, b = pf(u + 0.37, v + 0.71, 3, s + 5) - 0.5;
      const x = u + a * 0.3, y = v + b * 0.3, n = pf(x, y, 3, s + 9), body = pn(u * 2 + a, v * 2 + b, 2, s + 21);
      den[i] = sm(0.46, 0.84, n * 0.72 + body * 0.32 - 0.02);
    }
    const at = (x, y) => den[((y + T) % T) * T + ((x + T) % T)];
    return ['red', 'neutral'].map((kind) => {
      const c = document.createElement('canvas'); c.width = c.height = T; const q = c.getContext('2d'), im = q.createImageData(T, T);
      for (let j = 0, i = 0; j < T; j++) for (let k = 0; k < T; k++, i++) {
        const d = den[i], relief = clamp(0.5 - 2.6 * (at(k + 7, j + 8) - at(k - 7, j - 8))), l = d * (0.35 + 0.65 * relief), dz = (hash(i, 7) + hash(i, 91) - 1) * 0.9;
        for (let m = 0; m < 3; m++) {
          const v = kind === 'red' ? (D[m] * sm(0, 0.62, l) * 0.5 + (E[m] - D[m] * 0.5) * sm(0.4, 0.95, l) ** 1.3 * 0.62) : G[m] * sm(0, 0.5, l) * 0.7 + (I[m] - G[m]) * sm(0.35, 1, l) * 0.42;
          im.data[i * 4 + m] = v > 0.4 ? v + dz + 0.5 : 0;
        }
        im.data[i * 4 + 3] = 255;
      }
      q.putImageData(im, 0, 0); return c;
    });
  }));
};
let tooth = null;
const getTooth = () => {
  if (tooth) return tooth;
  tooth = document.createElement('canvas'); tooth.width = tooth.height = 256; const c = tooth.getContext('2d'), im = c.createImageData(256, 256), k = rgb(C.chrome);
  for (let i = 0; i < 65536; i++) { const n = hash(i, 23) + hash(i, 57) - 1; im.data.set(n > 0 ? [...k, n * 7] : [0, 0, 0, -n * 26], i * 4); }
  c.putImageData(im, 0, 0); return tooth;
};
const CAM = {x: 0, y: 0, z: 0, roll: 0, zoom: 1};
const SLABS = 5, NEAR = 3.6, FAR = 0.62;
const depth = (k) => FAR * (NEAR / FAR) ** k;
let half = null;

/**
 * Main background of the film: opaque, black dominant.
 * camera: {x, y} in frame widths / heights at the middle distance, z in "rooms" flown through (1 = one slab), roll in degrees, zoom 1 = neutral.
 * prevCamera (camera one frame ago) stretches the dust into streaks during whips. red 0..1, light 0..1 (neutral smoke), density 0..1 (how much smoke), dust 0..1.
 */
export const Nebula = ({absFrame, camera, prevCamera, red = 0.75, light = 0.12, density = 0.5, seed = 1, dust = 1, reactive = 1, opacity = 1}) => {
  const frame = useCurrentFrame(), t = absFrame ?? frame, ref = useRef(null);
  useLayoutEffect(() => {
    const P = getPlates(), cam = {...CAM, ...camera}, env = config.intensity.environment, w = W / 2, h = H / 2;
    if (!half) { half = document.createElement('canvas'); half.width = w; half.height = h; }
    const q = half.getContext('2d'), breathe = 1 + reactive * (0.16 * bassAt(t) + 0.22 * pulse(t, 'impact', 7)), Z = cam.z + t * 0.0022;
    q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; q.fillStyle = C.black; q.fillRect(0, 0, w, h);
    q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'medium';
    const order = Array.from({length: SLABS}, (_, i) => { const a = i / SLABS + Z / SLABS, n = Math.floor(a); return {i, n, k: a - n}; }).sort((a, b) => a.k - b.k);
    const slab = (img, s, id, al, op) => { // endless plate under the camera transform
      if (al < 0.01) return;
      const z = depth(s.k) * cam.zoom, base = (w * 1.05) / T, pat = q.createPattern(img, 'repeat');
      // the plate is moved, not the rectangle, so travel is unlimited; all slabs share one drift direction
      pat.setTransform(new DOMMatrix().translate(w / 2, h / 2).rotate(-cam.roll).scale(z).translate(-cam.x * w, -cam.y * h)
        .rotate(-28 + 26 * (rnd(`nr${seed}-${id}`) - 0.5)).scale(base * 1.45, base * 0.72).translate(rnd(`nx${seed}-${id}`) * T + t * 0.05, rnd(`ny${seed}-${id}`) * T - t * 0.035));
      q.globalCompositeOperation = op; q.globalAlpha = clamp(al); q.fillStyle = pat; q.fillRect(0, 0, w, h);
    };
    for (const s of order) {
      const id = `${s.i}-${s.n}`, fade = sm(0, 0.3, s.k) * (1 - sm(0.62, 1, s.k)), a = fade * (0.38 + 0.8 * density) * env * breathe, img = P[Math.floor(rnd(`np${seed}-${id}`) * 3)];
      slab(img[0], s, id, a * red * 0.95, 'lighter'); slab(img[1], s, id, a * clamp(light * 2.4) * (1 - 0.75 * red), 'lighter');
    }
    // large soft shadows keep more than half of the frame black, and hold a quiet place for the word
    q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1;
    const vx = w * (0.5 + 0.1 * Math.sin(t * 0.006 + seed) - cam.x * 0.02), hold = q.createRadialGradient(vx, h * 0.5, 0, vx, h * 0.5, w * 0.34), k = lerp(0.62, 0.3, density);
    hold.addColorStop(0, tint(C.black, k)); hold.addColorStop(0.55, tint(C.black, k * 0.66)); hold.addColorStop(1, tint(C.black, 0)); q.fillStyle = hold; q.fillRect(0, 0, w, h);
    const v = q.createRadialGradient(w / 2, h / 2, h * 0.5, w / 2, h / 2, w * 0.62); v.addColorStop(0, tint(C.black, 0)); v.addColorStop(1, tint(C.black, 0.55)); q.fillStyle = v; q.fillRect(0, 0, w, h);
    const c = ref.current.getContext('2d'); c.globalAlpha = 1; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(half, 0, 0, W, H);
    c.fillStyle = c.createPattern(getTooth(), 'repeat'); c.fillRect(0, 0, W, H);
    // floating dust in the same space, focused at the word's distance
    const n = Math.round(150 * dust * config.intensity.particles), wrap = (a, m) => ((a % m) + m) % m, prev = {...cam, ...prevCamera};
    const proj = (p, m, z0) => { const a = p.d + z0 / SLABS, kk = a - Math.floor(a), z = depth(kk) * m.zoom, r = (-m.roll * Math.PI) / 180; const span = 1.2 / depth(kk) + 0.12;
      const x = (wrap(p.x * span + t * 0.0004 * p.v - m.x * 1 + span / 2, span) - span / 2) * W * z, y = (wrap(p.y * span - t * 0.0003 * p.v - m.y + span / 2, span) - span / 2) * H * z; return [W / 2 + x * Math.cos(r) - y * Math.sin(r), H / 2 + x * Math.sin(r) + y * Math.cos(r), kk, z]; };
    for (let i = 0; i < n; i++) {
      const p = {x: rnd(`dx${seed}${i}`), y: rnd(`dy${seed}${i}`), d: rnd(`dd${seed}${i}`), v: rnd(`dv${seed}${i}`) * 2 - 1, s: rnd(`ds${seed}${i}`)}, [x, y, kk, z] = proj(p, cam, Z);
      if (x < -80 || y < -80 || x > W + 80 || y > H + 80) continue;
      const coc = Math.abs(kk - 0.42) * 22 * kk, r = 1.5 + p.s ** 3 * 3.4 * z + coc * (0.35 + p.s), a = clamp((1.15 / (1 + coc * 0.5)) * sm(0, 0.2, kk) * (1 - sm(0.82, 1, kk)) * (0.6 + 0.4 * Math.sin(t * 0.05 + i))), warm = p.s > 0.72 && red > 0.1;
      if (a < 0.02) continue;
      if (prevCamera) { const [X, Y] = proj(p, prev, prev.z + (t - 1) * 0.0022), L = Math.hypot(x - X, y - Y); if (L > 5 && L < 700) { c.globalAlpha = a * clamp(9 / L + 0.25); c.strokeStyle = warm ? C.red : C.chrome; c.lineCap = 'round'; c.lineWidth = r * 1.4; c.beginPath(); c.moveTo(X, Y); c.lineTo(x, y); c.stroke(); continue; } }
      c.globalAlpha = a;
      if (r < 5) c.drawImage(disc(warm ? C.red : C.chrome), x - r * 1.7, y - r * 1.7, r * 3.4, r * 3.4);
      else { c.globalAlpha = a * 0.75; c.fillStyle = warm ? C.red : C.chrome; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.globalAlpha = a * 0.5; c.strokeStyle = warm ? HOT : C.white; c.lineWidth = 1.2; c.stroke(); }
    }
    c.globalAlpha = 1;
  });
  return <div style={{...layer, background: C.black}}><canvas ref={ref} width={W} height={H} style={{...layer, opacity}} /></div>;
};

/**
 * Luminous filaments. Transparent.
 * burst: threads leave `from` in every direction. link: one twisted cord ties `from` to `to`.
 * progress 0..1 grows them; tension 0 slack … 1 taut and trembling; fray 0..1 opens the cord; snap 0..1 breaks it in the middle. Points in percent.
 */
export const Threads = ({variant = 'link', from = {x: 50, y: 50}, to = {x: 80, y: 40}, progress = 1, tension = 0.4, fray = 0, snap = 0, red = 0.7, count, seed = 1, absFrame, opacity = 1, width = 1}) => {
  const frame = useCurrentFrame(), t = absFrame ?? frame, ref = useRef(null);
  useLayoutEffect(() => {
    const c = ref.current.getContext('2d'); c.globalAlpha = 1; c.clearRect(0, 0, W, H); c.lineCap = 'round'; c.lineJoin = 'round';
    const A = [(from.x / 100) * W, (from.y / 100) * H], B = [(to.x / 100) * W, (to.y / 100) * H], hit = clamp(pulse(t, 'beat', 5));
    const stroke = (pts, w, a, col) => { if (pts.length < 2) return; const go = () => { c.beginPath(); c.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++) c.quadraticCurveTo(...pts[i], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); c.lineTo(...pts.at(-1)); c.stroke(); };
      c.strokeStyle = col; c.globalAlpha = clamp(a * 0.07); c.lineWidth = w * 9; go(); c.globalAlpha = clamp(a * 0.16); c.lineWidth = w * 3.6; go(); c.globalAlpha = clamp(a); c.lineWidth = w; go(); };
    if (variant === 'burst') {
      const n = count ?? 38, grow = ease.outQuint(clamp(progress));
      for (let i = 0; i < n; i++) {
        const r = (k) => rnd(`tb${seed}${k}${i}`), ang = ((i + (r('a') - 0.5) * 1.3) / n) * TAU, L = (420 + 900 * r('l')) * grow, bend = (r('b') - 0.5) * 1.5, wob = 10 + 34 * r('w'), col = r('c') < red ? (r('h') > 0.7 ? HOT : C.red) : C.chrome, N = 22, pts = [];
        for (let j = 0; j <= N; j++) { const q = j / N, d = 26 + L * q, th = ang + bend * q * q, o = (noise(q * 4.2 + i * 7.3, t * 0.022 + i) - 0.5) * 2 * wob * q; pts.push([A[0] + Math.cos(th) * d - Math.sin(th) * o, A[1] + Math.sin(th) * d * 0.86 + Math.cos(th) * o]); }
        // taper: three overlapping lengths, brightest near the source
        const w = (1 + 2.4 * r('s') ** 2) * width, a = (0.3 + 0.6 * r('o')) * (1 + 0.4 * hit); stroke(pts, w * 0.55, a * 0.45, col); stroke(pts.slice(0, 15), w * 0.8, a * 0.5, col); stroke(pts.slice(0, 8), w * 1.25, a * 0.6, col);
      }
    } else {
      const n = count ?? 6, dx = B[0] - A[0], dy = B[1] - A[1], D = Math.hypot(dx, dy) || 1, nx = -dy / D, ny = dx / D, sag = (1 - clamp(tension)) * D * 0.2, shake = tension ** 3 * 5, S = ease.outQuint(clamp(snap));
      for (let i = 0; i < n; i++) {
        const r = (k) => rnd(`tl${seed}${k}${i}`), col = r('c') < red ? (i % 3 ? C.red : HOT) : C.chrome, N = 56, cut = 0.5 + (r('x') - 0.5) * 0.16, left = [], right = [];
        for (let j = 0; j <= N; j++) {
          const q = j / N; if (q > progress) break;
          const env = Math.sin(Math.PI * q), tw = Math.sin(q * D * 0.018 + (i / n) * TAU + t * 0.03) * (2.2 + 30 * fray * env * (0.4 + r('f'))) + (noise(q * 9 + i * 5, t * 0.03 + i) - 0.5) * 46 * fray * env + Math.sin(q * Math.PI * 3 + t * 2.3) * shake * env;
          const side = q < cut ? 0 : 1, e = side ? (1 - q) / (1 - cut) : q / cut; // 0 at the anchor, 1 at the break
          const pull = 1 - 0.72 * S * e, droop = S * e * e * (70 + 90 * r('d')), curl = S * e * e * 34 * Math.sin(e * 2.6 + r('k') * 6 + t * 0.05), qq = side ? 1 - (1 - q) * pull : q * pull;
          (side ? right : left).push([A[0] + dx * qq + nx * (tw + curl), A[1] + dy * qq + ny * (tw + curl) + Math.sin(Math.PI * qq) * sag * (1 - S) + droop]);
        }
        const w = (1.5 + 1.6 * r('w')) * width, a = 0.5 + 0.4 * r('o') + 0.25 * hit;
        if (S < 0.001) stroke([...left, ...right], w, a, col); else { stroke(left, w, a, col); stroke(right, w, a, col); }
      }
      if (progress > 0.02) for (const p of progress >= 1 ? [A, B] : [A]) { c.globalAlpha = 0.8; c.drawImage(disc(C.red), p[0] - 16, p[1] - 16, 32, 32); c.fillStyle = HOT; c.beginPath(); c.arc(...p, 2.4, 0, TAU); c.fill(); }
    }
    c.globalAlpha = 1;
  });
  return <canvas ref={ref} width={W} height={H} style={{...layer, opacity}} />;
};
