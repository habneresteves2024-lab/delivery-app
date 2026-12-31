/** Shared drafting helpers for the DESENHO modules: palette tints, 12-column grid, progress envelopes, beat clock. */
import {config} from '../data/configuration.js';
import {bpm, markersOf} from '../audio/BeatTimeline.js';
import {clamp, ease, prog} from '../lib/math.js';
export const C = config.colors;
export const W = config.video.width;
export const H = config.video.height;
export const M = 96; // page margin
export const GUT = 24;
export const COL = (W - 2 * M - 11 * GUT) / 12; // 122 px at 1920
/** Left edge of column i (0..11); colR = right edge. */
export const colX = (i) => M + i * (COL + GUT);
export const colR = (i) => colX(i) + COL;
export const rowY = (i, n = 8) => M + (i * (H - 2 * M)) / n;

export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const mix = (a, b, t) => {
  const A = rgb(a), B = rgb(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
};
export const tint = (hex, alpha) => `rgba(${rgb(hex).join(',')},${clamp(alpha).toFixed(4)})`;
export const HOT = mix(C.red, C.white, 0.72); // laser core

/**
 * Envelope for something that draws ON (progress 0 → .34) and OFF (.72 → 1).
 * `delay` 0..1 staggers items. Returns the visible span [b, a] of the stroke, and `on` for opacity.
 */
export const span = (p, delay = 0) => {
  const a = prog(p, delay * 0.16, delay * 0.16 + 0.18, ease.inOut);
  const b = prog(p, 0.72 + delay * 0.12, 0.72 + delay * 0.12 + 0.16, ease.inOut);
  return {a, b, on: a * (1 - b)};
};
export const pad = (n, l = 2) => String(Math.floor(Math.abs(n))).padStart(l, '0');
export const layer = {position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', overflow: 'hidden'};

/* ---- deterministic value noise + static dither, shared by the light rasters ---- */
export const hash = (i, k) => { let x = Math.imul(i + 1, 374761393) ^ Math.imul(k, 668265263); x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
const lattice = Float32Array.from({length: 128 * 128}, (_, i) => hash(i, 5));
export const noise = (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const x0 = xi & 127, x1 = (xi + 1) & 127, y0 = (yi & 127) * 128, y1 = ((yi + 1) & 127) * 128;
  const a = lattice[y0 + x0], b = lattice[y0 + x1], c = lattice[y1 + x0], d = lattice[y1 + x1];
  return a + (b - a) * fx + (c - a + (a - b - c + d) * fx) * fy;
};
export const fbm = (x, y) => noise(x, y) * 0.54 + noise(x * 2.03 + 17, y * 2.03 + 9) * 0.28 + noise(x * 4.1 + 41, y * 4.1 + 63) * 0.18;

/* ---- beat clock: counts the REAL beat markers, so tempo changes and silences are followed ---- */
const {fps} = config.video;
const marks = markersOf('beat').filter((m, i, a) => !i || m.frame > a[i - 1].frame);
const beats = marks.map((m) => m.frame), times = marks.map((m) => m.time);
const fallback = (60 * fps) / (bpm > 0 ? bpm : 120);
/** Frame on which beat `n` (0-based) falls. Extrapolates only when the analysis is empty or before its first beat. */
export const beatFrame = (n) => {
  if (!beats.length) return n * fallback;
  if (n < 0) return beats[0] + n * fallback;
  return n < beats.length ? beats[n] : Infinity;
};
/** {n: index of the last beat, since: frames since it, pos: continuous beat position}. Holds still in silence. */
export const beatClock = (f) => {
  let n;
  if (!beats.length) n = Math.floor(f / fallback + 1e-6);
  else { n = -1; while (n + 1 < beats.length && beats[n + 1] <= f) n++; }
  const from = beatFrame(n), next = beatFrame(n + 1), len = Number.isFinite(next) ? Math.max(1, Math.min(next - from, 30)) : fallback;
  return {n, since: f - from, pos: n + clamp((f - from) / len)};
};
/** Tempo measured from the markers around a frame; null where no beat is sounding. */
export const tempoAt = (f) => {
  if (!beats.length) return bpm > 0 ? bpm : null;
  const near = times.filter((t) => Math.abs(t * fps - f) < 120);
  if (!near.some((t) => Math.abs(t * fps - f) < 32)) return null;
  const d = near.slice(1).map((t, i) => t - near[i]).filter((x) => x > 0.2 && x < 1);
  return d.length ? (60 * d.length) / d.reduce((a, b) => a + b, 0) : null;
};
