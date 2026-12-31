/**
 * Shared 2D type toolbox: measuring, fitting, fills and impact curves.
 * Pure functions only. Font metrics are read with canvas measureText once the fonts are loaded (see TypeKit useFonts).
 */
import {config} from '../data/configuration.js';
import {clamp} from '../lib/math.js';

const C = config.colors;
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** Mix two palette colours. */
export const mix = (a, b, t, alpha = 1) => {
  const A = hex(a), B = hex(b);
  return `rgba(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')},${alpha})`;
};
export const alpha = (c, a) => mix(c, c, 0, a);

/* ------------------------------------------------------------------ measuring */
const REF = 200;
let ctx;
const cache = new Map();
const metric = (text, font, weight) => {
  const key = `${weight}|${font}|${text}`;
  if (cache.has(key)) return cache.get(key);
  ctx ??= document.createElement('canvas').getContext('2d');
  ctx.font = `${weight} ${REF}px ${font}`;
  const m = ctx.measureText(text);
  const r = {w: m.width / REF, asc: m.fontBoundingBoxAscent / REF, desc: m.fontBoundingBoxDescent / REF, cap: m.actualBoundingBoxAscent / REF};
  cache.set(key, r);
  return r;
};
/** One line of type at `size`. Glyph x runs from 0 to w; tracking in em. */
const line = (text, {font, weight, size, tracking}) => {
  const {cap, asc, desc} = metric('H', font, weight);
  const chars = [...text];
  const glyphs = [];
  chars.forEach((ch, i) => {
    const w = metric(ch, font, weight).w;
    const x = metric(chars.slice(0, i + 1).join(''), font, weight).w - w + i * tracking;
    glyphs.push({ch, x: x * size, w: w * size});
  });
  const w = (metric(text, font, weight).w + Math.max(0, chars.length - 1) * tracking) * size;
  return {text, w, glyphs, cap: cap * size, asc: asc * size, desc: desc * size};
};
const partitions = (words, k) => {
  if (k === 1) return [[words.join(' ')]];
  const out = [];
  for (let i = 1; i <= words.length - k + 1; i++) for (const rest of partitions(words.slice(i), k - 1)) out.push([words.slice(0, i).join(' '), ...rest]);
  return out;
};
/**
 * Auto-fit block. W/H = box in px. Stays on one line while that keeps caps taller than `minCap` px, otherwise
 * breaks at words into the row count which gives the largest type. `rows` forces a row count.
 */
export const fit = (raw, {font = config.fonts.massive, weight = 400, W, H, maxSize = 4000, tracking = 0, leading = 1.1, minCap = 0, rows, upper = true}) => {
  const text = (upper ? String(raw).toUpperCase() : String(raw)).trim().replace(/\s+/g, ' ') || ' ';
  const words = text.split(' ');
  const {cap} = metric('H', font, weight);
  const sizeOf = (ls) => Math.min(maxSize, W / Math.max(...ls.map((l) => line(l, {font, weight, size: 1, tracking}).w)), H / (cap * (1 + (ls.length - 1) * leading)));
  const bestOf = (k) => partitions(words, k).reduce((b, ls) => { const s = sizeOf(ls); return !b || s > b.size ? {ls, size: s} : b; }, null);
  const kMax = Math.min(words.length, 4);
  let best = bestOf(rows ? Math.min(rows, words.length) : 1);
  if (!rows && best.size * cap < minCap) for (let k = 2; k <= kMax; k++) { const b = bestOf(k); if (b.size > best.size * 1.05) best = b; }
  const {ls, size} = best;
  const lines = ls.map((l) => line(l, {font, weight, size, tracking}));
  const w = Math.max(...lines.map((l) => l.w));
  const pitch = cap * size * leading;
  const h = cap * size + (lines.length - 1) * pitch;
  const n = lines.reduce((s, l) => s + l.glyphs.filter((g) => g.ch !== ' ').length, 0);
  let k = 0;
  lines.forEach((l, r) => {
    l.row = r;
    l.x = -l.w / 2;                              // block origin = centre of the cap-height block
    l.y = -h / 2 + r * pitch + (cap * size) / 2; // cap-centre of the row
    l.glyphs = l.glyphs.filter((g) => g.ch !== ' ').map((g) => ({...g, k, n, u: n > 1 ? k++ / (n - 1) : (k++, 0.5), row: r, cx: l.x + g.x + g.w / 2, cy: l.y}));
  });
  return {lines, w, h, n, size, tracking, font, weight, cap: cap * size, asc: lines[0].asc, desc: lines[0].desc, pitch};
};

/* ------------------------------------------------------------------ fills */
/**
 * CSS for a fill. `m` needs asc/cap/desc. W and x place the glyph in the whole word, so light travels across the word.
 * fills: chrome | steel (darker chrome) | redChrome | white | light | graphite | red | deepRed | outline | outlineRed | outlineDim
 */
export const fillStyle = (fill, m, {W = m.w ?? 1000, x = 0, sweep = 0.5} = {}) => {
  const solid = {white: C.white, light: C.chrome, graphite: mix(C.graphite, C.chrome, 0.12), dark: C.graphite, red: C.red, deepRed: C.deepRed}[fill];
  if (solid) return {color: solid};
  const sw = Math.max(1.5, m.cap * 0.011);
  if (fill === 'outline') return {color: 'transparent', WebkitTextStroke: `${sw}px ${C.chrome}`};
  if (fill === 'outlineRed') return {color: 'transparent', WebkitTextStroke: `${sw}px ${C.red}`};
  if (fill === 'outlineDim') return {color: 'transparent', WebkitTextStroke: `${sw}px ${mix(C.graphite, C.chrome, 0.5)}`};
  const top = m.asc - m.cap;
  const p = (v) => `${(top + m.cap * v).toFixed(1)}px`;
  const hi = fill === 'redChrome' ? C.red : C.chrome;
  const lo = fill === 'redChrome' ? C.deepRed : C.graphite;
  const k = fill === 'steel' ? 0.45 : 1;
  const t = (a) => mix(lo, hi, a * k);
  const spec = mix(hi, C.white, fill === 'steel' ? 0.15 : 0.9);
  // edge highlight · sky falling to mid grey · bright horizon · hard black ground line · dark lower band · floor bounce · rim
  const v = `linear-gradient(180deg, ${spec} ${p(0)}, ${t(0.95)} ${p(0.025)}, ${t(0.62)} ${p(0.2)}, ${t(0.8)} ${p(0.36)}, ${spec} ${p(0.485)}, ${mix(C.black, lo, 0.55)} ${p(0.505)}, ${t(0.1)} ${p(0.58)}, ${t(0.34)} ${p(0.74)}, ${t(0.86)} ${p(0.93)}, ${spec} ${p(0.985)}, ${t(0.4)} ${p(1)})`;
  const c = -20 + sweep * 140;
  const wh = (a) => alpha(C.white, a * (fill === 'steel' ? 0.5 : 1));
  const s = `linear-gradient(108deg, ${wh(0)} ${c - 15}%, ${wh(0.18)} ${c - 6}%, ${wh(0.95)} ${c - 0.8}%, ${wh(0.95)} ${c + 0.8}%, ${alpha(C.black, 0.35)} ${c + 1.6}%, ${alpha(C.black, 0)} ${c + 13}%)`;
  return {
    color: 'transparent', WebkitTextFillColor: 'transparent',
    backgroundImage: `${s}, ${v}`, backgroundSize: `${W}px 100%`, backgroundPosition: `${-x}px 0`, backgroundRepeat: 'repeat-x',
    WebkitBackgroundClip: 'text', backgroundClip: 'text',
  };
};

/* ------------------------------------------------------------------ impact curves */
/** 1 → 0. Accelerates INTO the hit at frame T, overshoots ~1.5 frames later, rings out within ~7 frames. */
export const strike = (t, T = 4, over = 0.06, pow = 2.6) => {
  if (t <= 0) return 1;
  if (t < T) return 1 - Math.pow(t / T, pow);
  const u = t - T;
  return -over * Math.sin(u * 1.15) * Math.exp(-u * 0.42);
};
/** 0 → 1. Leaves violently, brakes hard, small overshoot. */
export const snapIn = (t, T = 8, over = 0.05) => {
  if (t <= 0) return 0;
  const p = clamp(t / T);
  const base = 1 - Math.pow(1 - p, 5);
  const u = t - T * 0.45;
  return base + (u > 0 ? over * Math.sin(u * 0.62) * Math.exp(-u * 0.3) : 0);
};
/** Small negative wind-up lasting `a` frames, 0 outside. */
export const windup = (t, a = 3) => (t <= 0 || t >= a ? 0 : Math.sin((t / a) * Math.PI));
/** Per-letter delay, capped so that long texts do not take forever. */
export const step = (k, n, per = 1, max = 6) => k * Math.min(per, max / Math.max(1, n - 1));
/** Decaying impact envelope starting at T. */
export const after = (t, T, half = 3) => (t < T ? 0 : Math.pow(0.5, (t - T) / half));
