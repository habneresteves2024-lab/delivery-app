#!/usr/bin/env node
/**
 * Song -> src/audio/analysis.json (envelopes + sync markers). Any format ffmpeg reads.
 *
 *   npm run analyze                           config.music.file
 *   npm run analyze -- path/to/song.wav       another file
 *   options: --out=file.json   --split=13.95  (force tempo changes, seconds, comma separated)
 *            --plot=marks.png  (waveform with the markers drawn over it)
 *
 * The beat grid is piecewise: each tempo segment gets its own period and phase, fitted to onsets.
 * 'vocal' markers are a HEURISTIC (mid-band entrances), not voice detection.
 */
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {config} from '../src/data/configuration.js';
import {ANALYSIS, ROOT, assertMusic} from './lib/music.mjs';

const args = process.argv.slice(2);
const opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const custom = args.find((a) => !a.startsWith('--'));
let file;
try { file = custom ? path.resolve(custom) : assertMusic(); } catch (e) { console.error(e.message); process.exit(1); }
if (!file) { console.error('config.music.file is empty: nothing to analyse.'); process.exit(1); }

const SR = 44100, RATE = 60;
const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], {maxBuffer: 2 ** 31 - 1});
const x = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + (raw.length & ~3)));
const duration = x.length / SR;
const r3 = (v) => Math.round(v * 1000) / 1000;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const db = (v) => 20 * Math.log10(v + 1e-6);
const quant = (a, q) => { const s = Float64Array.from(a).sort(); return s[Math.min(s.length - 1, Math.floor(q * s.length))] ?? 0; };
const mean = (a, i, j) => { let s = 0, n = 0; for (let k = Math.max(0, i); k < Math.min(a.length, j); k++) { s += a[k]; n++; } return n ? s / n : 0; };

/* ---------- continuous envelopes: FFT bands at 60 Hz ---------- */
const FN = 2048, hann = Float64Array.from({length: FN}, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / FN));
const fft = (re, im) => {
  for (let i = 1, j = 0; i < FN; i++) { let b = FN >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let l = 2; l <= FN; l <<= 1) for (let k = 0; k < l / 2; k++) {
    const c = Math.cos((-2 * Math.PI * k) / l), s = Math.sin((-2 * Math.PI * k) / l);
    for (let i = k; i < FN; i += l) { const j = i + l / 2, a = re[j] * c - im[j] * s, b = re[j] * s + im[j] * c; re[j] = re[i] - a; im[j] = im[i] - b; re[i] += a; im[i] += b; }
  }
};
const frames = Math.ceil(duration * RATE), bands = {bass: [25, 140], mid: [250, 3000], high: [5000, 15000]};
const E = {energy: [], bass: [], mid: [], high: []};
for (let f = 0; f < frames; f++) {
  const c = Math.round((f / RATE) * SR) - FN / 2, re = new Float64Array(FN), im = new Float64Array(FN);
  for (let i = 0; i < FN; i++) re[i] = (x[c + i] ?? 0) * hann[i];
  fft(re, im);
  let tot = 0; const acc = {bass: 0, mid: 0, high: 0};
  for (let k = 1; k < FN / 2; k++) { const p = re[k] ** 2 + im[k] ** 2, hz = (k * SR) / FN; tot += p; for (const b in bands) if (hz >= bands[b][0] && hz < bands[b][1]) acc[b] += p; }
  E.energy.push(Math.sqrt(tot)); for (const b in acc) E[b].push(Math.sqrt(acc[b]));
}
const shape = (a) => { // robust 0..1, gentle release so visuals do not flicker, true zero in silence
  const top = quant(a, 0.985) || 1; let p = 0;
  return a.map((v) => { const n = clamp(v / top) ** 0.8; p = Math.max(n, p * 0.86); return p < 0.012 ? 0 : p; });
};
const env = Object.fromEntries(Object.entries(E).map(([k, a]) => [k, shape(a)]));

/* ---------- onset function at 5 ms ---------- */
const H = 220, HT = H / SR, NH = Math.floor(x.length / H), ix = (t) => Math.round(t / HT);
const lowpass = (s, f) => { let y = s; for (let k = 0; k < 2; k++) { const g = 1 - Math.exp((-2 * Math.PI * f) / SR), o = new Float32Array(s.length); let z = 0; for (let i = 0; i < s.length; i++) { z += g * (y[i] - z); o[i] = z; } y = o; } return y; };
const rms = (s) => Float64Array.from({length: NH}, (_, i) => { let e = 0; for (let j = i * H; j < (i + 1) * H; j++) e += s[j] * s[j]; return Math.sqrt(e / H); });
const full = rms(x), low = rms(lowpass(x, 120));
// third difference = a steep high-pass; isolates drum clicks even under a dense synth bed
const click = Float64Array.from({length: NH}, (_, i) => { let m = 0; for (let j = Math.max(3, i * H); j < (i + 1) * H; j++) m = Math.max(m, Math.abs(x[j] - 3 * x[j - 1] + 3 * x[j - 2] - x[j - 3])); return m; });
const loud = quant(full, 0.95), cTop = quant(click, 0.997), lTop = quant(low, 0.98);
const rise = (e) => Float64Array.from({length: NH}, (_, i) => (i < 5 || i > NH - 4 ? 0 : Math.max(0, db(mean(e, i, i + 3)) - db(mean(e, i - 4, i)))));
const riseF = rise(full), riseL = rise(low);
const clickN = Float64Array.from({length: NH}, (_, i) => clamp((click[i] - 2 * mean(click, i - 24, i - 2)) / cTop, 0, 1.2));
const onset = Float64Array.from({length: NH}, (_, i) => clickN[i] * 1.4 + (full[i] > loud * 0.02 ? clamp(riseF[i] / 10) * 0.6 + clamp(riseL[i] / 14) * 0.4 : 0));
const sm = Float64Array.from({length: NH}, (_, i) => (onset[i - 2] ?? 0) * 0.3 + (onset[i - 1] ?? 0) * 0.7 + onset[i] + (onset[i + 1] ?? 0) * 0.7 + (onset[i + 2] ?? 0) * 0.3);
const peaks = (a, min, gap) => { // non-maximum suppression, strongest first
  const c = []; for (let i = 1; i < NH - 1; i++) if (a[i] >= min && a[i] >= a[i - 1] && a[i] > a[i + 1]) c.push(i);
  const o = []; for (const i of c.sort((p, q) => a[q] - a[p])) if (o.every((j) => Math.abs(i - j) * HT >= gap)) o.push(i); return o.sort((p, q) => p - q);
};
let endT = duration; for (let i = NH - 1; i > 0; i--) if (full[i] > loud * 0.012) { endT = i * HT; break; }

/* ---------- tempo segments ---------- */
const comb = (T, ph, a, b) => { let s = 0, n = 0; for (let t = a + ph; t < b; t += T) { s += sm[ix(t)] ?? 0; n++; } return n ? s / n : 0; };
/** Best (period, phase) in [a,b] for 92..184 BPM, ranked with a mild prior around 128 BPM. */
const fit = (a, b, lo = 60 / 184, hi = 60 / 92, dT = 0.0008) => {
  const base = mean(sm, ix(a), ix(b)) || 1; let best = {score: -1};
  for (let T = lo; T <= hi; T += dT) for (let p = 0; p < T; p += HT) {
    const s = ((comb(T, p, a, b) - 0.35 * comb(T, (p + T / 2) % T, a, b)) / base) * Math.exp(-0.5 * (Math.log2(60 / T / 128) / 0.55) ** 2);
    if (s > best.score) best = {score: s, T, first: a + p};
  }
  return best;
};
let cuts = (opt('split') ?? '').split(',').filter(Boolean).map(Number);
const win = 6;
if (!opt('split')) {
  const w = []; for (let t = 0; t + win <= endT; t += 1) { const f = fit(t, t + win, undefined, undefined, 0.002); w.push({t, bpm: 60 / f.T, score: f.score}); }
  // consecutive windows agreeing within 3 % form a run; runs shorter than 4 windows are noise
  const runs = []; for (const q of w) { const r = runs.at(-1); if (r && Math.abs(quant(r.b, 0.5) / q.bpm - 1) < 0.03) { r.b.push(q.bpm); r.t1 = q.t + win; } else runs.push({t0: q.t, t1: q.t + win, b: [q.bpm]}); }
  const solid = []; for (const r of runs.filter((q) => q.b.length >= 4)) { const p = solid.at(-1); if (p && Math.abs(quant(p.b, 0.5) / quant(r.b, 0.5) - 1) < 0.03) { p.t1 = r.t1; p.b.push(...r.b); } else solid.push(r); }
  for (let i = 1; i < solid.length; i++) { // the change sits where the new grid stops explaining the onsets
    const g = fit(solid[i].t0 + 2, Math.min(solid[i].t1, solid[i].t0 + 14)); let t = g.first; const strong = quant(sm, 0.9);
    const near = (u) => Math.max(...[-3, -2, -1, 0, 1, 2, 3].map((d) => sm[ix(u) + d] ?? 0));
    while (t - g.T > solid[i - 1].t0 + 3 && (near(t - g.T) > strong * 0.6 || near(t - 2 * g.T) > strong * 0.6)) t -= g.T;
    cuts.push(t);
  }
}
const loudness = (t, w) => Math.sqrt(mean(full.map((v) => v * v), ix(t), ix(t + w)));
const swellPeak = (t) => { let b = [0, t]; for (let u = t - 1.5; u <= t + 1.5; u += 0.02) { const v = loudness(u - 0.15, 0.3); if (v > b[0]) b = [v, u]; } return b[1]; };
const build = (a, b) => {
  const c = fit(a, b); let T = c.T, first = c.first, used = 0, resid = 0;
  for (const tol of [0.045, 0.03, 0.02]) { // least squares on the real onsets, tolerance narrowing
    const pts = []; for (let k = 0; first + k * T < b; k++) { const m = ix(first + k * T), d = Math.round(tol / HT); let bi = -1; for (let i = m - d; i <= m + d; i++) if ((sm[i] ?? 0) > (sm[bi] ?? 0)) bi = i; if (bi > 0 && sm[bi] > quant(sm, 0.85)) pts.push([k, (bi + 0.5) * HT, sm[bi]]); }
    if (pts.length < 4) break;
    let sw = 0, sk = 0, st = 0; for (const [k, t, w] of pts) { sw += w; sk += w * k; st += w * t; }
    let n = 0, dd = 0; for (const [k, t, w] of pts) { n += w * (k - sk / sw) * (t - st / sw); dd += w * (k - sk / sw) ** 2; }
    T = n / dd; first = st / sw - (T * sk) / sw; used = pts.length;
    resid = quant(pts.map(([k, t]) => Math.abs(t - first - k * T)), 0.5);
  }
  while (first - T >= a - 0.03) first -= T; while (first < a - 0.03) first += T;
  return {start: a, end: b, period: T, first, used, resid};
};
let bounds = [0, ...cuts, endT];
let segs = bounds.slice(0, -1).map((a, i) => build(a, bounds[i + 1]));
// A tempo change is felt at the drop: extend the new grid backwards to the swell peak when a beat falls there.
// Downbeat = the beat phase where the sub enters hardest (level x rise), voted over the whole segment.
segs.forEach((s, i) => {
  const vote = [0, 1, 2, 3].map((p) => { let v = 0, n = 0; for (let t = s.first + (p + (i ? 4 : 0)) * s.period; t < s.end - 0.2; t += 4 * s.period) { const now = mean(low, ix(t), ix(t + 0.1)), before = mean(low, ix(t - 0.07), ix(t - 0.01)); v += now * clamp(now / (before + 1e-4), 0, 6); n++; } return n ? v / n : 0; });
  const rank = [...vote].sort((a, b) => b - a); s.bar = s.first + vote.indexOf(rank[0]) * s.period; s.barConfidence = clamp(rank[0] / (rank[1] + 1e-9) - 1);
  if (!i) return;
  const bar = 4 * s.period; s.bar += Math.round((swellPeak(s.first) - s.bar) / bar) * bar;
  s.start = s.first = s.bar; segs[i - 1].end = s.first;
});

/* ---------- markers ---------- */
const markers = []; const add = (type, time, strength, extra) => time >= 0 && time <= duration && markers.push({time: Math.round(time * 1e4) / 1e4, type, strength: r3(clamp(strength)), ...extra});
const beats = [];
segs.forEach((s) => {
  const list = []; for (let t = s.first; t < s.end - 0.06; t += s.period) list.push(t);
  const acc = (t) => { const i = ix(t); return Math.max(...[-3, -2, -1, 0, 1, 2, 3].map((d) => sm[i + d] ?? 0)); };
  const ph = Math.round((s.bar - s.first) / s.period);
  const top = quant(list.map(acc), 0.9) || 1;
  list.forEach((t, i) => {
    const lv = clamp(loudness(t, 0.2) / loud); if (lv < 0.05 || t > endT) return;
    const down = (i - ph + 400) % 4 === 0, st = clamp(0.2 + 0.5 * clamp(acc(t) / top) + 0.3 * lv) * clamp(lv * 3, 0.3);
    beats.push({t, down}); add('beat', t, st); if (down) add('bar', t, clamp(st + 0.15));
  });
});
const toGrid = (t, tol, down) => { let b = null; for (const q of beats) if ((!down || q.down) && Math.abs(q.t - t) <= tol && (!b || Math.abs(q.t - t) < Math.abs(b - t))) b = q.t; return b; };
for (const i of peaks(Float64Array.from(riseL, (v, k) => v * clamp((low[k + 3] ?? 0) / lTop + 0.15)), 2.2, 0.19)) if (low[i + 3] > lTop * 0.12) add('bass', i * HT, 0.35 + 0.65 * clamp(Math.max(...low.slice(i, i + 12)) / lTop));
for (const i of peaks(clickN, 0.22, 0.1)) add('perc', (i + 0.5) * HT, clickN[i]);

// impacts: 300 ms loudness peaks well above their 8 s surroundings, placed on the downbeat they lead to
const L300 = Float64Array.from({length: Math.floor(duration * 50)}, (_, i) => db(loudness(i / 50 - 0.15, 0.3)));
const cand = []; for (let i = 0; i < L300.length; i++) { const t = i / 50, ex = L300[i] - quant(L300.slice(Math.max(0, i - 200), i + 200), 0.5); if (L300[i] > db(loud) - 3 && ex > 3.5) cand.push([ex, t]); }
const imp = []; for (const [ex, t] of cand.sort((a, b) => b[0] - a[0])) if (imp.every((q) => Math.abs(q[1] - t) > 4)) imp.push([ex, t]);
const impacts = imp.map(([ex, t]) => ({t: toGrid(t, 0.6, true) ?? toGrid(t, 0.3) ?? t, ex}));
impacts.forEach(({t, ex}) => add('impact', t, 0.6 + ex / 12));
for (const m of markers) if ((m.type === 'bar' || m.type === 'beat') && impacts.some((q) => Math.abs(q.t - m.time) < 0.01)) m.strength = 1;
// breaks: 2 s after is much quieter than 2 s before
const drop = []; for (let t = 2; t < endT - 2.2; t += 0.05) { const lo = (u) => db(mean(low, ix(u), ix(u + 1.2))); drop.push([Math.max(db(loudness(t - 1.6, 1.6)) - db(loudness(t, 1.6)), 0.45 * (lo(t - 1.2) - lo(t))), t]); }
const brk = []; for (const [d, t] of drop.sort((a, b) => b[0] - a[0])) if (d > 4 && brk.every((q) => Math.abs(q[1] - t) > 3)) brk.push([d, t]);
brk.forEach(([d, t]) => add('break', toGrid(t, 0.5, true) ?? toGrid(t, 0.25) ?? t, d / 10));
// vocal candidates: tonal mid band steps up and stays, away from impacts
const vc = []; for (let f = 30; f < frames - 40; f++) { const up = mean(env.mid, f, f + 36) - mean(env.mid, f - 30, f - 2), share = mean(E.mid, f, f + 36) / (mean(E.energy, f, f + 36) + 1e-9), t = f / RATE; if (up > 0.09 && share > 0.3 && impacts.every((q) => Math.abs(q.t - t) > 0.5)) vc.push([up, t]); }
const vo = []; for (const [u, t] of vc.sort((a, b) => b[0] - a[0])) if (vo.every((q) => Math.abs(q[1] - t) > 1.4)) vo.push([u, t]);
vo.forEach(([u, t]) => add('vocal', t, u * 3, {heuristic: true}));
markers.sort((a, b) => a.time - b.time || a.type.localeCompare(b.type));

/* ---------- output ---------- */
const need = Math.ceil((config.music.startFrom + config.video.durationInSeconds + 0.5) * RATE); // explicit zeros past the end of the song
const pad = (a) => [...a.map(r3), ...Array(Math.max(0, need - a.length)).fill(0)];
const main = [...segs].sort((a, b) => b.end - b.start - (a.end - a.start))[0];
const tempo = segs.map((s) => ({start: r3(s.start), end: r3(s.end), bpm: Math.round(6e3 / s.period) / 100, period: Math.round(s.period * 1e5) / 1e5, firstBeat: r3(s.first), firstBar: r3(s.bar), barConfidence: r3(s.barConfidence), fitOnsets: s.used, medianErrorMs: Math.round(s.resid * 1e4) / 10}));
const out = {file: custom ? path.basename(file) : config.music.file, bytes: fs.statSync(file).size, duration: r3(duration), soundEnd: r3(endT), rate: RATE, bpm: Math.round(6e3 / main.period) / 100, tempo, energy: pad(env.energy), bass: pad(env.bass), mid: pad(env.mid), high: pad(env.high), markers};
const dest = opt('out') ? path.resolve(opt('out')) : ANALYSIS;
// one marker per line keeps the file reviewable
fs.writeFileSync(dest, JSON.stringify({...out, markers: 0}).replace(/0}$/, `[\n${markers.map((m) => JSON.stringify(m)).join(',\n')}\n]}`) + '\n');
console.log(`${path.relative(ROOT, dest)}  ${out.duration}s, sound ends ${out.soundEnd}s`);
console.table(tempo);
const n = {}; markers.forEach((m) => (n[m.type] = (n[m.type] ?? 0) + 1)); console.log(n);
for (const t of ['impact', 'break', 'vocal']) console.log(`${t.padEnd(7)}`, markers.filter((m) => m.type === t).map((m) => `${m.time.toFixed(3)} (${m.strength})`).join('  '));

if (opt('plot')) {
  const col = {beat: '0x777777', bar: 'white', bass: '0x3377ff', perc: '0x33dd77', impact: 'red', vocal: 'magenta', break: 'yellow'}, W = 2400, from = +(opt('from') ?? 0), to = +(opt('to') ?? duration), rows = Object.keys(col);
  const boxes = markers.filter((m) => m.time >= from && m.time <= to).map((m) => { const k = rows.indexOf(m.type), tall = ['bar', 'impact', 'break'].includes(m.type); return `drawbox=x=${Math.round(((m.time - from) / (to - from)) * W)}:y=${tall ? 0 : 402 + k * 14}:w=${tall ? 2 : 3}:h=${tall ? 400 : 12}:color=${col[m.type]}@0.9:t=fill`; });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from), '-i', file, '-filter_complex', `aformat=channel_layouts=mono,showwavespic=s=${W}x400:colors=0xbb6622,pad=${W}:510:0:0:black,${boxes.join(',')}`, '-frames:v', '1', opt('plot')]);
}
