import analysis from './analysis.json';
import {config} from '../data/configuration.js';
import {manualMarkers} from '../data/timeline.js';
const {fps} = config.video;
const off = config.music.startFrom;
const at = (arr, frame) => {
  const p = (frame / fps + off) * analysis.rate;
  const i = Math.floor(p);
  const a = arr[i] ?? 0;
  const b = arr[i + 1] ?? a;
  return (a + (b - a) * (p - i)) * config.intensity.audioReactivity;
};
/** Continuous envelopes, 0..1, absolute video frame. */
export const energyAt = (f) => at(analysis.energy, f);
export const bassAt = (f) => at(analysis.bass, f);
export const midAt = (f) => at(analysis.mid, f);
export const highAt = (f) => at(analysis.high, f);

/** Markers in video time: {frame, time, type, strength}. */
export const markers = [
  ...analysis.markers
    .map((m) => ({...m, time: m.time - off}))
    .filter((m) => m.time >= 0 && !manualMarkers.remove.some((r) => r.type === m.type && Math.abs(r.time - m.time) < 0.06)),
  ...manualMarkers.add.map((m) => ({strength: 1, ...m})),
]
  .map((m) => ({...m, frame: Math.round(m.time * fps)}))
  .sort((a, b) => a.frame - b.frame);
const byType = {};
for (const m of markers) (byType[m.type] ??= []).push(m);
export const markersOf = (type) => byType[type] ?? [];

/** Decaying hit 1→0 after the latest marker of `type`. decay = half-life in frames. */
export const pulse = (frame, type = 'bass', decay = 4) => {
  const list = markersOf(type);
  let last = null;
  for (const m of list) { if (m.frame <= frame) last = m; else break; }
  return last ? last.strength * Math.pow(0.5, (frame - last.frame) / decay) * config.intensity.audioReactivity : 0;
};
/** Closest marker frame to `frame` (snapping helper). */
export const snap = (frame, type = 'beat', maxDist = 6) => {
  let best = frame, d = maxDist + 1;
  for (const m of markersOf(type)) { const x = Math.abs(m.frame - frame); if (x < d) { d = x; best = m.frame; } }
  return best;
};
/** Tempo of the longest segment. The song may change tempo: prefer tempoAt / beatPhase, or snap to markers. */
export const bpm = analysis.bpm;
/** Tempo segment at an absolute frame: {bpm, period, firstBeat, firstBar, start, end} in SONG seconds. */
export const tempoAt = (frame) => {
  const t = frame / fps + off, list = analysis.tempo ?? [];
  return list.find((s) => t >= s.start && t < s.end) ?? list[t < 0 ? 0 : list.length - 1] ?? {bpm, period: 60 / bpm, firstBeat: 0, firstBar: 0, start: 0, end: 0};
};
/** Position inside the current beat (beats=1) or bar (beats=4), 0..1, continuous. */
export const beatPhase = (frame, beats = 1) => {
  const s = tempoAt(frame), p = (frame / fps + off - (beats > 1 ? s.firstBar : s.firstBeat)) / (s.period * beats);
  return p - Math.floor(p);
};
/** Frame at which the song becomes silent. */
export const soundEndFrame = Math.round(((analysis.soundEnd ?? analysis.duration ?? 0) - off) * fps);
