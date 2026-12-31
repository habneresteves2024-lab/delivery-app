import React, {useLayoutEffect, useRef} from 'react';
import {useCurrentFrame} from 'remotion';
import {config} from '../data/configuration.js';
import {energyAt} from '../audio/BeatTimeline.js';
import {clamp, ease, lerp, rnd} from '../lib/math.js';
import {paintLight} from './Background.jsx';
import {disc} from './ParticleSystem.jsx';
import {C, H, HOT, W, fbm, layer, mix, noise, rgb, tint} from './drawing.js';

/* The story in light: two people far away, a moon, a city that belongs to others, a lamp leaving, a reflection that stays.
   Red is always the presence of the other person. Everything is drawn, nothing is an icon. */
const g = (d) => Math.exp(-d * d);
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/* ---------- light on a wet black floor ---------- */
/** cx: glow centre; hz: horizon; w,h: glow size; rx,rw: red centre and width. All fractions of the frame. */
const stage = ({cx = 0.5, hz = 0.62, w = 0.34, h = 0.2, rx = 0.5, rw = 0.09, rh = 0.16, floor = 0.62}) => (u, v, t, o) => {
  const sky = (x, y) => 0.62 * g((x - cx) / w) * g(y / h) + 0.38 * g((x - cx) / (w * 0.62)) * g(y / (h * 0.24));
  const red = (x, y) => 0.8 * g((x - rx) / rw) * g((y - 0.05) / rh) + 0.3 * g((x - rx) / (rw * 3)) * g(y / (rh * 0.7));
  if (v < hz) { const y = hz - v; o[0] = sky(u, y) * (0.86 + 0.28 * fbm(u * 2.4 - t * 0.0016 + 20, v * 10 + 30)); o[1] = red(u, y); return; }
  const d = (v - hz) / (1 - hz), z = 1 / (d + 0.1), n = noise((u - 0.5) * z * 11 + 64, z * 8 + t * 0.004) - 0.5;
  const y = (v - hz) * 0.6 + n * 0.014, x = u + n * 0.02 * (0.3 + d), f = floor * (0.32 + 0.68 * (1 - d) ** 2.2);
  o[0] = sky(x, y) * f; o[1] = red(x, y) * f * 1.25;
};

/* ---------- figures ---------- */
/* Tailored outline in units of body height, y up from the ground, +x = the side the person faces (three-quarter view).
   Head is 1/8 of the height; raised collar, set shoulders, sleeves into pockets, coat to the knee or calf. */
const BODY = [
  {front: [[0.026, 0.88], [0.046, 0.86], [0.088, 0.84], [0.117, 0.806], [0.126, 0.74], [0.124, 0.64], [0.119, 0.54], [0.11, 0.472], [0.101, 0.458], [0.104, 0.37], [0.114, 0.252]],
    back: [[-0.036, 0.888], [-0.052, 0.865], [-0.094, 0.843], [-0.122, 0.806], [-0.13, 0.735], [-0.126, 0.63], [-0.118, 0.54], [-0.106, 0.47], [-0.1, 0.455], [-0.109, 0.36], [-0.13, 0.24]], leg: 0.03, h: 1},
  {front: [[0.02, 0.876], [0.036, 0.856], [0.07, 0.838], [0.093, 0.806], [0.099, 0.74], [0.094, 0.65], [0.083, 0.575], [0.077, 0.545], [0.083, 0.47], [0.1, 0.32], [0.117, 0.186]],
    back: [[-0.032, 0.882], [-0.044, 0.86], [-0.075, 0.84], [-0.097, 0.806], [-0.102, 0.735], [-0.096, 0.65], [-0.084, 0.575], [-0.077, 0.545], [-0.086, 0.46], [-0.112, 0.31], [-0.138, 0.174]], leg: 0.022, h: 0.93, hair: true},
];
/* Catmull-Rom through the points, so shoulders and cuffs stay where they were drawn. */
const curve = (p, q) => { for (let i = 0; i < q.length - 1; i++) { const a = q[Math.max(0, i - 1)], b = q[i], c = q[i + 1], d = q[Math.min(q.length - 1, i + 2)], k = 0.15; p.bezierCurveTo(b[0] + (c[0] - a[0]) * k, b[1] + (c[1] - a[1]) * k, c[0] - (d[0] - b[0]) * k, c[1] - (d[1] - b[1]) * k, c[0], c[1]); } };
const bodyPath = (B, stride) => {
  const p = new Path2D(), parts = [p], hem = B.back.at(-1)[1]; // separate paths: overlapping outlines must never cut holes in each other
  p.moveTo(...B.back[0]); p.lineTo(...B.front[0]); curve(p, B.front);
  p.quadraticCurveTo(-0.01, hem - 0.014, ...B.back.at(-1)); curve(p, [...B.back].reverse()); p.closePath();
  const head = new Path2D(); // skull, brow, jaw in one soft shape
  head.moveTo(0.004, 1); head.bezierCurveTo(0.036, 1.001, 0.047, 0.972, 0.044, 0.943); head.bezierCurveTo(0.043, 0.918, 0.036, 0.902, 0.02, 0.898); head.lineTo(0.022, 0.868); head.lineTo(-0.034, 0.868); head.bezierCurveTo(-0.033, 0.9, -0.046, 0.92, -0.044, 0.95); head.bezierCurveTo(-0.041, 0.982, -0.024, 1, 0.004, 1); parts.push(head);
  if (B.hair) { const r = new Path2D(); r.moveTo(0.014, 1.006); r.bezierCurveTo(-0.034, 1.012, -0.06, 0.975, -0.058, 0.93); r.bezierCurveTo(-0.057, 0.89, -0.062, 0.868, -0.052, 0.848); r.lineTo(0.004, 0.852); r.lineTo(0.02, 0.97); r.closePath(); parts.push(r); }
  for (const s of [1, -1]) { // trouser legs and shoes
    const f = s * (0.03 + stride * 0.07) - 0.006, k = s * 0.034 - 0.006, l = new Path2D(), lift = s < 0 ? Math.abs(stride) * 0.012 : 0, w = B.leg;
    l.moveTo(k - w - 0.006, hem + 0.05); l.lineTo(k + w + 0.004, hem + 0.05); l.lineTo(f + w * 0.8, 0.03 + lift); l.quadraticCurveTo(f + 0.05, 0.024 + lift, f + 0.056, lift + 0.004); l.lineTo(f + 0.05, lift); l.lineTo(f - w * 0.95, lift); l.lineTo(f - w * 0.85, 0.05 + lift); l.closePath(); parts.push(l);
  }
  return parts;
};
let sheet = null, rimSheet = null;
/** Draws one standing person with rim light and a long, broken reflection. dir +1 faces right. */
const person = (c, {x, y, h, dir = 1, who = 0, stride = 0, near, nearA = 1, far = C.chrome, farA = 0.35, reflect = 0.8, body = 1, rim: amount = 1, t = 0, stretch = 1.25}) => {
  const B = BODY[who], S = h * B.h, w = Math.ceil(h * 0.62), hh = Math.ceil(h * 1.04), P = bodyPath(B, stride);
  sheet ??= canvas(8, 8); rimSheet ??= canvas(8, 8);
  sheet.width = rimSheet.width = w; sheet.height = rimSheet.height = hh;
  const s = sheet.getContext('2d'), r = rimSheet.getContext('2d');
  const pose = (q, ox = 0, oy = 0) => q.setTransform(S * dir, 0, 0, -S, w / 2 + ox, hh - 1 + oy);
  pose(s); const base = s.createLinearGradient(0, 1, 0, 0); base.addColorStop(0, mix(C.black, C.graphite, 0.3)); base.addColorStop(1, C.black); s.fillStyle = base; P.forEach((q) => s.fill(q));
  s.globalCompositeOperation = 'source-atop';
  const rim = (color, a, dx, dy, top = 0) => { // what is left of the shape after removing a shifted copy
    r.setTransform(1, 0, 0, 1, 0, 0); r.globalCompositeOperation = 'source-over'; r.clearRect(0, 0, w, hh); pose(r); r.fillStyle = color; P.forEach((q) => r.fill(q));
    r.globalCompositeOperation = 'destination-out'; pose(r, dx, dy); r.fillStyle = C.black; P.forEach((q) => r.fill(q));
    s.setTransform(1, 0, 0, 1, 0, 0); s.globalAlpha = clamp(a); if (top) s.drawImage(rimSheet, 0, top, w, hh - top, 0, top, w, hh - top); else s.drawImage(rimSheet, 0, 0); s.globalAlpha = 1;
  };
  const k = h / 330;
  // amount 1 = a hairline of light; above 1 the lit edge widens (about 7 px at 2) and rolls softly over shoulder, arm and hem
  const lift = Math.max(0, amount - 1), low = Math.min(1, amount), nA = low * lerp(nearA, 1, clamp(lift));
  if (lift) for (const [dx, a] of [[46, 0.05], [39, 0.05], [33, 0.06], [27.5, 0.07], [22.5, 0.08], [18, 0.1], [14.5, 0.13], [11.5, 0.18], [9.2, 0.28]]) rim(near, a * nA * Math.min(1, lift), -dx * dir * k, 0.22 * dx * k, dx > 12 ? hh * 0.14 : 0);
  for (const [dx, a] of [[14, 0.05], [10.5, 0.06], [7.5, 0.08], [5, 0.12], [3.2, 0.2], [1.9, 0.38], [0.9, 0.9]]) rim(near, a * nA, -dx * dir * k, 0.25 * dx * k, dx > 4 ? hh * 0.14 : 0);
  if (lift) for (const [dx, a] of [[7.4, 0.45], [6.2, 0.6], [4.6, 0.8]]) rim(near, a * nA * Math.min(1, lift), -dx * Math.min(1.5, lift) * dir * k, 0.2 * dx * k);
  rim(far, clamp(farA * 0.4 * low + 0.22 * lift), (1.1 + 0.7 * lift) * dir * k, 0.5 * k);
  // the near sleeve and the coat's closing edge, barely caught by the light
  pose(s); s.strokeStyle = near; s.lineCap = 'round';
  const m = who ? 0.8 : 1, fold = (a, w, ...q) => { s.globalAlpha = a * nearA; s.lineWidth = w; s.beginPath(); s.moveTo(q[0] * m, q[1]); s.bezierCurveTo(q[2] * m, q[3], q[4] * m, q[5], q[6] * m, q[7]); s.stroke(); };
  fold(0.2, 0.0035, 0.074, 0.77, 0.086, 0.68, 0.08, 0.57, 0.09, 0.48); fold(0.07, 0.0035, 0.03, 0.85, 0.05, 0.74, 0.034, 0.5, 0.05, 0.27);
  s.globalAlpha = 1; s.setTransform(1, 0, 0, 1, 0, 0);
  const fade = s.createLinearGradient(0, 0, 0, hh); fade.addColorStop(0.5, tint(C.black, 0)); fade.addColorStop(1, tint(C.black, 0.72 / (1 + 1.4 * lift))); s.fillStyle = fade; s.fillRect(0, 0, w, hh);
  // reflection: rows sampled upward from the feet, widening ripple, fading with depth
  const len = hh * stretch;
  for (let d = 0; d < len && y + d < H; d += 2) {
    const q = d / len, sy = hh - 2 - d / stretch;
    if (sy < 0) break;
    const wob = (noise(d * 0.11 + 7, t * 0.02 + 3) - 0.5) * (3 + 26 * q) * k;
    for (const [o, a] of [[0, 1], [5 * q * k + 1, 0.5]]) { c.globalAlpha = reflect * a * (1 - q) ** 1.15; c.drawImage(sheet, 0, sy, w, 2, x - w / 2 + wob + o, y + d, w, 2.4); }
  }
  if (body > 0) { c.globalAlpha = body; c.drawImage(sheet, x - w / 2, y - hh + 1); }
  c.globalAlpha = 1;
};
const horizonLine = (c, y, a, cx = 0.5) => { const l = c.createLinearGradient(0, 0, W, 0); l.addColorStop(clamp(cx - 0.42), tint(C.chrome, 0)); l.addColorStop(cx, tint(C.chrome, a)); l.addColorStop(clamp(cx + 0.42), tint(C.chrome, 0)); c.fillStyle = l; c.fillRect(0, y, W, 1); };

/* ---------- moon ---------- */
let moonCv = null;
/** A machined sphere: hard limb, soft terminator, lit from one side. phase 0 full … 1 new. */
const drawMoon = (c, {x, y, r, phase, side = 1, red = 0, bright = 1}) => {
  const R = Math.round(r), n = 2 * R + 4;
  moonCv ??= canvas(8, 8); moonCv.width = moonCv.height = n;
  const q = moonCv.getContext('2d'), im = q.createImageData(n, n), A = rgb(C.black), I = rgb(C.chrome), E = rgb(C.red), th = phase * Math.PI, lx = Math.sin(th) * side, lz = Math.cos(th);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const X = (i + 0.5 - n / 2) / R, Y = (j + 0.5 - n / 2) / R, d2 = X * X + Y * Y, d = Math.sqrt(d2), cover = clamp((1 - d) * R + 0.5);
    if (!cover) continue;
    const Z = Math.sqrt(Math.max(0, 1 - d2)), l = X * lx * 0.985 - Y * 0.17 + Z * lz;
    const grain = 0.93 + 0.14 * noise(d * R * 0.55 + 40, 3) + 0.05 * (noise(X * 9 + 30, Y * 9 + 30) - 0.5); // lathe marks
    const lit = sm(-0.02, 0.5, l) ** 0.8 * grain * bright, re = red * 0.75 * sm(0.55, 1, d) * sm(0.1, 0.9, -X * side), edge = 0.13 * sm(0.93, 1, d), k = (j * n + i) * 4;
    for (let m = 0; m < 3; m++) im.data[k + m] = A[m] + (I[m] - A[m]) * Math.min(1, lit + edge * 0.6 + 0.012) + (E[m] - A[m]) * re;
    im.data[k + 3] = 255 * cover;
  }
  q.putImageData(im, 0, 0);
  c.drawImage(moonCv, x - n / 2, y - n / 2);
};

/* ---------- scenes: back(c) paints behind the children, front(c) in front ---------- */
const HZ = 0.64;
const stride = (travel, h, amount) => Math.sin((travel / (h * 0.42)) * Math.PI) * amount;
const pair = (a) => { const d = a.distance ?? lerp(1, 0.22, ease.inOut(a.p)); return {d, r: a.red ?? (1 - d) ** 1.6, sep: lerp(0.054, 0.62, d)}; };
let fogCv = null;
const S = {
  /* Two people. distance 1 = opposite ends of the frame, 0 = coats touching. The light between them is red only when they are close. */
  figures: {
    back: (c, a) => {
      const {r, sep} = pair(a);
      paintLight(c, stage({cx: a.cx, hz: HZ, w: 0.36, rx: a.cx, rw: Math.max(0.03, sep * 0.32), rh: 0.17}), a.t, a.light, 0.95 * r);
      horizonLine(c, HZ * H, a.light * 0.9, a.cx);
    },
    front: (c, a) => {
      const {d, r, sep: s} = pair(a), sep = s * W, y = HZ * H + 0.16 * a.size, amt = 0.75 * sm(0.03, 0.14, d) * (1 - sm(0.93, 1, d));
      const near = mix(C.chrome, C.red, clamp(r * 1.15)), nearA = 0.55 + 0.45 * r;
      person(c, {x: a.cx * W - sep / 2, y, h: a.size, dir: 1, who: 0, stride: stride(sep / 2, a.size, amt), near, nearA, farA: 0.26, rim: a.rim, t: a.t});
      person(c, {x: a.cx * W + sep / 2, y: y + 3, h: a.size, dir: -1, who: 1, stride: stride(sep / 2 + 40, a.size, amt), near, nearA, farA: 0.26, rim: a.rim, t: a.t + 50});
    },
  },
  /* One person, off centre, turned to the place where nobody stands. distance pushes the only light away. */
  figureAlone: {
    back: (c, a) => {
      const lx = a.cx + lerp(0.14, 0.5, a.distance ?? 0.7);
      paintLight(c, stage({cx: lx, hz: HZ, w: 0.24, h: 0.15, rx: lx, rw: 0.05, rh: 0.1}), a.t, a.light, a.red ?? 0.12);
      horizonLine(c, HZ * H, a.light * 0.7, clamp(lx, 0.1, 0.9));
    },
    front: (c, a) => {
      if (!a.backdrop) { // over another scene: lit air behind the body, so the silhouette separates
        const x = a.cx * W, y = HZ * H - 0.3 * a.size, R = a.size * 0.95, l = c.createRadialGradient(0, 0, 0, 0, 0, R);
        for (let i = 0; i <= 10; i++) l.addColorStop(i / 10, tint(C.chrome, 0.25 * (g((i / 10) * 1.75) - g(1.75)) / (1 - g(1.75))));
        c.save(); c.translate(x, y); c.scale(0.72, 1); c.fillStyle = l; c.fillRect(-R, -R, 2 * R, 2 * R); c.restore();
      }
      person(c, {x: a.cx * W, y: HZ * H + 0.22 * a.size, h: a.size, dir: 1, who: 0, near: mix(C.chrome, C.red, a.red ?? 0.12), nearA: 0.75, farA: 0.12, rim: a.rim, t: a.t});
    },
  },
  /* The moon as a machined disc. distance = phase (0 full, 1 new). Its image lies broken on the water. */
  moon: {
    back: (c, a) => {
      const hz = 0.76, ph = a.distance ?? lerp(0.78, 0.6, a.p), r = 0.74 * a.size, x = a.cx * W, y = a.cy * H - 26 * a.p, L = a.light, col = 1 - ph * 0.8;
      paintLight(c, stage({cx: a.cx + 0.03, hz, w: 0.3, h: 0.3, rx: a.cx - 0.08, rw: 0.1, rh: 0.3, floor: 0.5}), a.t, L * 0.6, (a.red ?? 0) * 0.35);
      drawMoon(c, {x, y, r, phase: ph, side: a.side, red: a.red ?? 0, bright: clamp(0.5 + L * 3)});
      for (let i = 0; i < 46; i++) { // glitter column, each glint a flat dash
        const d = ((i + 0.5) / 46) ** 1.35, yy = lerp(hz * H + 5, H, d), w = lerp(26, 210, d) * (0.35 + 0.9 * noise(i * 1.7 + 9, a.t * 0.022 + 4)) * lerp(0.6, 1, col), off = (noise(i * 2.3, a.t * 0.016 + 50) - 0.5) * lerp(30, 190, d) + a.side * r * 0.62 * (1 - d * 0.6);
        const gl = c.createLinearGradient(x + off - w, 0, x + off + w, 0), al = (0.5 - 0.4 * d) * clamp(0.4 + L * 3) * (0.4 + 0.6 * noise(i * 3.1, a.t * 0.05));
        gl.addColorStop(0, tint(C.chrome, 0)); gl.addColorStop(0.5, tint(C.chrome, al)); gl.addColorStop(1, tint(C.chrome, 0)); c.fillStyle = gl; c.fillRect(x + off - w, yy, w * 2, 1.4 + 2.8 * d);
      }
      horizonLine(c, hz * H, L * 0.8, a.cx);
    },
  },
  /* A city seen from too far away: sparse lights out of focus over black water. distance pushes them away and dims them. */
  city: {
    back: (c, a) => {
      const hz = 0.6, d = a.distance ?? 0.5, L = a.light, near = lerp(1.5, 0.62, d);
      paintLight(c, stage({cx: 0.62, hz, w: 0.42, h: 0.12, rx: 0.3, rw: 0.1, rh: 0.08, floor: 0.6}), a.t, L * 0.55, (a.red ?? 0.15) * 0.4);
      for (let i = 0; i < 84; i++) {
        const cl = [0.18, 0.55, 0.66, 0.86][Math.floor(rnd(`cc${i}`) * 4)], x = (0.5 + (cl + (rnd(`cx${i}`) + rnd(`cX${i}`) - 1) * 0.17 - 0.5) * lerp(1.25, 0.9, d)) * W + a.t * 0.05 * (0.4 + rnd(`cs${i}`));
        const up = -Math.log(1 - 0.97 * rnd(`cy${i}`)) * 27 * near, y = hz * H - 5 - up, sz = (4 + 15 * rnd(`cr${i}`) ** 3) * near * lerp(1, 1.4, a.p), red = rnd(`cd${i}`) < 0.1 + 0.25 * (a.red ?? 0.15);
        const al = clamp((0.16 + 0.55 * rnd(`ca${i}`)) * (0.85 + 0.15 * Math.sin(a.t * 0.05 * (0.4 + rnd(`cf${i}`)) + i)) * lerp(1.1, 0.6, d) * clamp(0.45 + L * 4)), col = red ? C.red : C.chrome;
        // lens disc: flat, with a slightly brighter edge, as a real aperture gives
        c.fillStyle = tint(col, al * lerp(0.95, 0.34, clamp(sz / 16))); c.beginPath(); c.arc(x, y, sz, 0, TAU); c.fill();
        if (sz > 6) { c.strokeStyle = tint(col, al * 0.4); c.lineWidth = 1; c.stroke(); }
        const len = (60 + 190 * rnd(`cl${i}`)) * near, y0 = hz * H + 3 + up * 0.6, s = c.createLinearGradient(0, y0, 0, y0 + len);
        s.addColorStop(0, tint(col, al * 0.34)); s.addColorStop(1, tint(col, 0)); c.fillStyle = s;
        for (let k = 0; k < len; k += 5) c.fillRect(x - sz * 0.6 + (noise(k * 0.13 + i, a.t * 0.03 + i) - 0.5) * (4 + k * 0.07), y0 + k, sz * 1.2, 3.4);
      }
      horizonLine(c, hz * H, L * 0.35);
    },
  },
  /* One lamp leaving down a wet road. progress carries it away; the places it has been stay as after-images. */
  recedingLight: {
    back: (c, a) => {
      const q = a.distance ?? a.p, hz = 0.5, at = (k) => { const s = 1 / (1 + 15 * k ** 1.5); return [lerp(a.cx * W, 0.27 * W, s), hz * H - 6 + 0.2 * H * s, s]; };
      const [x, y, s] = at(q), r = a.red ?? 0.6, col = mix(C.chrome, C.red, r), L = clamp(a.light * 5, 0.25, 1);
      paintLight(c, (u, v, t, o) => {
        const dx = (u - x / W) * 1.78, dy = v - y / H, f = v > hz, n = f ? noise(((u - 0.5) * 9) / (v - hz + 0.05) + 64, 1.2 / (v - hz + 0.05)) : 0, wid = 0.012 + 0.09 * s + (f ? (v - hz) * 0.05 : 0);
        const lane = f && v > y / H ? g((dx + (n - 0.5) * 0.05) / wid) * Math.exp(-(v - y / H) * lerp(7, 3, s)) * (0.45 + 0.8 * n) : 0, e = 0.5 * g(Math.hypot(dx, dy) / (0.05 + 0.34 * s)) + lane * 0.95;
        o[0] = e * (1 - r) * 0.8 + 0.05 * g((v - hz) / 0.06); o[1] = r > 0 ? e * (0.25 + 0.75 * r) : 0;
      }, a.t, L * 0.75, L);
      for (let i = 1; i <= 7; i++) { const k = q - i * 0.075; if (k < 0) break; const [gx, gy, gs] = at(k); c.strokeStyle = tint(col, 0.34 * (1 - i / 8) * L); c.lineWidth = 1.2; c.beginPath(); c.arc(gx, gy, 5 + 58 * gs, 0, TAU); c.stroke(); }
      horizonLine(c, hz * H, 0.12 * L, 0.6);
      const R = 5 + 58 * s; c.globalAlpha = L; c.drawImage(disc(r > 0.4 ? C.red : C.chrome), x - R * 3, y - R * 3, R * 6, R * 6); c.fillStyle = mix(HOT, C.white, 0.5); c.beginPath(); c.arc(x, y, R * 0.62, 0, TAU); c.fill(); c.globalAlpha = 1;
    },
  },
  /* One person stands; the floor still holds two. With text: the word stands on the floor and its reflection leaves first. */
  reflection: {
    back: (c, a) => {
      const d = a.distance ?? a.p;
      paintLight(c, stage({cx: a.cx, hz: HZ, w: 0.4, h: 0.2, rx: a.cx + 0.07 + d * 0.1, rw: 0.08, rh: 0.07}), a.t, a.light, (a.red ?? 0.35) * (1 - 0.6 * d));
      horizonLine(c, HZ * H, a.light * 0.9, a.cx);
      if (a.text) words(c, a, HZ * H + 26);
    },
    front: (c, a) => {
      if (a.text) return;
      const d = a.distance ?? a.p, y = HZ * H + 0.2 * a.size, near = mix(C.chrome, C.red, a.red ?? 0.35);
      person(c, {x: a.cx * W + lerp(0.052, 0.17, ease.inOut(clamp(d))) * W, y: y + 2, h: a.size, dir: -1, who: 1, near, nearA: 1 - 0.4 * d, farA: 0.2, body: 0, reflect: 0.85 * (1 - 0.72 * d), rim: a.rim, t: a.t + 50});
      person(c, {x: a.cx * W, y, h: a.size, dir: 1, who: 0, near, nearA: 0.8, farA: 0.22, rim: a.rim, t: a.t});
    },
  },
  /* A word (or any child) standing inside moving fog. progress 0→.35 surfaces, .7→1 is taken back. */
  fogText: {
    back: (c, a) => {
      const r = a.red ?? 0;
      paintLight(c, (u, v, t, o) => { o[0] = o[1] = g(Math.hypot((u - a.cx) / 0.46, (v - a.cy) / 0.36)) * (0.5 + fbm(u * 2.2 - t * 0.003 + 30, v * 4 + 10)); }, a.t, a.light * (1 - 0.6 * r), r * 0.6);
      if (a.text) words(c, a, null);
    },
    front: (c, a) => {
      const seen = Math.min(sm(0, 0.36, a.p), 1 - sm(0.68, 1, a.p)), w = 384, h = 216, r = a.red ?? 0;
      fogCv ??= canvas(w, h);
      const q = fogCv.getContext('2d'), im = q.createImageData(w, h), A = rgb(C.black), I = rgb(C.chrome), D = rgb(C.deepRed);
      for (let j = 0, i = 0; j < h; j++) for (let k = 0; k < w; k++, i += 4) {
        const u = k / w, v = j / h, wx = noise(u * 2 + 9, v * 2 + a.t * 0.004) - 0.5, f = fbm(u * 3.2 + wx * 1.5 - a.t * 0.006 + 40, v * 5.2 + wx + 20 - a.t * 0.0015);
        const al = sm(lerp(-0.1, 0.42, seen), lerp(0.42, 0.8, seen), f + 0.2 * sm(-0.3, 0.42, v - a.cy)), b = a.light * (0.35 + 1.1 * f) * g(Math.hypot((u - a.cx) / 0.6, (v - a.cy) / 0.6));
        for (let m = 0; m < 3; m++) im.data[i + m] = A[m] + (I[m] - A[m]) * b * (1 - 0.6 * r) + (D[m] - A[m]) * r * b * 2.4;
        im.data[i + 3] = 250 * al;
      }
      q.putImageData(im, 0, 0); c.imageSmoothingQuality = 'high'; c.drawImage(fogCv, 0, 0, W, H);
    },
  },
};
/** Lit word on canvas. base != null: stands on the floor at that y, with a reflection that leaves as distance grows. */
const words = (c, a, base) => {
  c.font = `400px ${config.fonts.massive}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  const m = c.measureText(a.text), k = Math.min((a.fill * W) / m.width, 420 / m.actualBoundingBoxAscent), cap = m.actualBoundingBoxAscent * k, x = a.cx * W, y = base ?? a.cy * H + cap / 2;
  c.font = `${400 * k}px ${config.fonts.massive}`;
  const b = clamp(0.45 + a.light * 2.4), paint = (q, bottom) => { const l = q.createLinearGradient(0, bottom - cap, 0, bottom); for (const [s, v] of [[0, 1.1], [0.42, 0.62], [0.5, 0.16], [0.54, 0.34], [1, 0.92]]) l.addColorStop(s, mix(C.black, C.chrome, clamp(v * b))); return l; };
  c.fillStyle = paint(c, y); c.fillText(a.text, x, y);
  if (base == null) return;
  const d = a.distance ?? a.p, w = Math.ceil(m.width * k) + 80, h = Math.ceil(cap), cv = canvas(w, h), q = cv.getContext('2d');
  q.font = c.font; q.textAlign = 'center'; q.fillStyle = paint(q, h); q.fillText(a.text, w / 2, h);
  for (let i = 0; i < h && y + 6 + i < H; i += 2) { const e = i / h; c.globalAlpha = 0.55 * (1 - e) ** 1.4 * (1 - 0.85 * d); c.drawImage(cv, 0, h - 2 - i, w, 2, x - w / 2 + (noise(i * 0.09 + 5, a.t * 0.02) - 0.5) * (2 + 34 * e * (0.4 + d)), y + 5 + i * (1 + 0.25 * d), w, 2.6); }
  c.globalAlpha = 1;
};

const DEF = {figures: [50, 50, 310], figureAlone: [27, 50, 300], moon: [64, 36, 300], city: [50, 50, 0], recedingLight: [64, 50, 0], reflection: [44, 50, 320], fogText: [50, 50, 0]};
/**
 * Full-frame storytelling scene. `children` are placed BETWEEN the environment and its foreground
 * (behind the figures, inside the fog), so type can live in the scene.
 * progress drives the scene's own movement (no automatic fades: use `opacity`); distance 0 together … 1 apart (moon: phase, city: remoteness);
 * red 0..1 = presence of the other (figures: defaults to closeness); light = brightest neutral area; cx,cy percent; size = body height px;
 * rim scales the light on the figures' edges (0 none, 1 hairline, 2 broad and readable);
 * backdrop={false} leaves out the opaque environment (figures and fog stay).
 */
export const Narrative = ({variant = 'figures', progress = 0.5, absFrame, distance, red, light = 0.26, text, fill = 0.66, cx, cy, size, side = 1, rim = 1, opacity = 1, backdrop = true, children}) => {
  const frame = useCurrentFrame(), t = absFrame ?? frame, back = useRef(null), front = useRef(null), D = DEF[variant] ?? DEF.figures, scene = S[variant] ?? S.figures;
  const env = config.intensity.environment, L = light * env * (1 + 0.12 * energyAt(t));
  useLayoutEffect(() => {
    const a = {p: clamp(progress), t, distance, red: red == null ? undefined : clamp(red * env), light: L, text, fill, cx: (cx ?? D[0]) / 100, cy: (cy ?? D[1]) / 100, size: size ?? D[2], side, rim, backdrop};
    if (back.current) { const c = back.current.getContext('2d'); c.globalAlpha = 1; scene.back(c, a); }
    const f = front.current.getContext('2d'); f.globalAlpha = 1; f.clearRect(0, 0, W, H); scene.front?.(f, a);
  });
  const st = {position: 'absolute', inset: 0, width: '100%', height: '100%'};
  return (
    <div style={{...layer, opacity}}>
      {backdrop ? <canvas ref={back} width={W} height={H} style={st} /> : null}
      <div style={st}>{children}</div>
      <canvas ref={front} width={W} height={H} style={st} />
    </div>
  );
};
