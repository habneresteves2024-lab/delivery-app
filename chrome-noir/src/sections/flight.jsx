/**
 * FLIGHT — a whole passage as one continuous camera move (docs/PRODUCTION.md §14). A shot with a `flight` key is drawn here:
 * its cues with preset 'flight' become words standing in one 3D space, the nebula behind follows the same camera.
 *
 * shot.flight = {nebula: {red?, light?, density?, seed}, threads, dof, objects: [{word: cue id, offset, kind: 'halves'|'clock'|'rings'|'lips', offset, rot, size, front, state}]}
 * cue.flight  = {material: 'white'|'chrome'|'outline', letterIn: 'flip'|'rise'|'spin'|'scatter'|'none', via: 'counter', burst, steady: true = frame the whole line from its first word, view, size, pos, rot, …}
 * cue.flight.view = how the camera frames the word: {yaw, pitch, roll (degrees), dist (1 = whole word, 0.5 = close crop), x, y (aim, in cap heights)}
 *   each value: 8 constant · [a, b] travels across the word · [[0, a], [14, b], …] keyframes in frames since the cue starts
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FlightWorld, flightCameraAt} from '../components/FlightWorld.jsx';
import {Nebula} from '../components/Nebula.jsx';
import {pulse} from '../audio/BeatTimeline.js';
import {moodOf} from '../data/moods.js';
import {createTwoHalves} from '../lib/three/twoHalves.js';
import {createClock, createLips, createRings} from '../lib/three/symbols.js';
import {measure} from '../lib/flight.js';
import {clamp, ease, lerp, prog} from '../lib/math.js';

const value = (v, t, D, d) => {
  if (v == null) return d;
  if (!Array.isArray(v)) return v;
  if (!Array.isArray(v[0])) return lerp(v[0], v[1], prog(t, 0, D));
  let i = v.findIndex(([f]) => f > t); if (i < 0) return v[v.length - 1][1]; if (i === 0) return v[0][1];
  return lerp(v[i - 1][1], v[i][1], prog(t, v[i - 1][0], v[i][0], ease.outCubic ?? ((x) => 1 - (1 - x) ** 3)));
};
/** The camera never stops: on top of the framing it pushes in, arcs around the word and leans in on the backbeat. */
const viewOf = (view = {}, start, end, side, sung, fill = 0.6) => (f) => {
  const t = f - start, D = Math.max(8, end - start), u = prog(t, 0, D), beat = pulse(Math.max(start, f), 'beat', 6);
  const [grow, shift] = sung(f);
  return {
    yaw: value(view.yaw, t, D, 0) + side * lerp(-3.5, 3.5, u), pitch: value(view.pitch, t, D, 0), roll: value(view.roll, t, D, 0),
    // however close the shot wants to be, the sung words stay inside the frame
    dist: Math.max(value(view.dist, t, D, 1) * (1.03 - 0.08 * u - 0.02 * beat), fill / 0.8) * grow, x: value(view.x, t, D, 0) + shift, y: value(view.y, t, D, 0),
  };
};
/** The frame belongs to the words sung so far: close on the first one, opening as the line grows. -> [distance factor, aim offset] */
const framing = (text, at = []) => {
  const {w, at: centre} = measure(text.toUpperCase()), ends = [];
  [...text].forEach((ch, i) => { if (/\s/.test(ch)) ends.push(centre[i - 1] + 0.3); }); ends.push(w / 2);
  const pose = ends.map((r) => [clamp(((r + w / 2) / w) * 1.12, 0.64, 1), (r - w / 2) / 2]);
  return (f) => pose.reduce((p, q, i) => { if (!i) return q; const k = prog(f, (at[i] ?? 0) - 5, (at[i] ?? 0) + 4, ease.inOut); return [lerp(p[0], q[0], k), lerp(p[1], q[1], k)]; }, pose[0]);
};
const makers = {halves: (o) => createTwoHalves({seed: o.seed ?? 'halves'}), clock: () => createClock(), lips: () => createLips(), rings: (o) => createRings({count: o.count ?? 7})};
const worlds = new Map();
/** Words and objects of a shot, built once: FlightWorld caches its geometry on the identity of `words`. */
const worldOf = (shot, cues, resolve) => {
  if (worlds.has(shot.id)) return worlds.get(shot.id);
  const words = cues.filter((q) => q.preset === 'flight').map((q, i) => ({
    cam: viewOf(q.flight?.view, Math.max(q.start, shot.start), Math.min(q.end, shot.end), i % 2 ? 1 : -1, q.flight?.steady ? () => [1, 0] : framing(String(q.text), q.at), (q.fill ?? 60) / 100), sung: q.at,
    id: q.id, text: q.text, start: Math.max(q.start, shot.start), end: Math.min(q.end, shot.end), emphasis: q.emphasis, mood: q.mood ?? shot.mood,
    fill: q.fill ? Math.min(95, q.fill) / 100 : undefined, ...q.flight,
  })).sort((a, b) => a.start - b.start);
  // `anchor`: a flight without 3D words, only objects (they sit at word 'anchor'); the type is drawn flat in front
  if (shot.flight.anchor) words.push({id: 'anchor', text: '', start: shot.start, end: shot.end, size: 1, mood: shot.mood, cam: viewOf(shot.flight.anchor, shot.start, shot.end, 1, () => [1, 0], 0)});
  // leave a line only after its last word has been read
  words.forEach((w, i) => { const p = words[i - 1]; if (p?.sung) w.whipFrames ??= clamp(Math.round((w.start - p.sung[p.sung.length - 1]) * 0.36), 5, 9); });
  const ids = new Set(words.map((w) => w.id));
  const objects = (shot.flight.objects ?? []).filter((o) => ids.has(o.word)).map((o, i) => ({
    ...o, id: `${shot.id}.${i}`, create: () => makers[o.kind ?? 'halves'](o),
    state: (f) => ({time: f, ...resolve(o.state, {f, t: f - shot.start, p: (f - shot.start) / Math.max(1, shot.end - shot.start)})}),
  }));
  const w = {words, objects};
  worlds.set(shot.id, w);
  return w;
};
const nebulaCam = (words, f) => { const k = flightCameraAt(words, f); return {x: k.x, y: k.y, z: -k.z * 0.12, roll: k.roll, zoom: k.zoom}; };

export const Flight = ({shot, cues, c, resolve}) => {
  const {words, objects} = worldOf(shot, cues, resolve);
  const {nebula = {}, threads = 0.8, dof = 1, samples = 10} = resolve({...shot.flight, objects: undefined}, c);
  // the light changes with the meaning of the word being reached, over the length of a whip
  const i = Math.max(0, words.findLastIndex((w) => w.start - 8 <= c.f));
  const at = (w) => { const M = moodOf(w?.mood ?? shot.mood); return {red: M.red * M.saturation, light: M.light}; };
  const k = i ? prog(c.f, words[i].start - 8, words[i].start + 6, ease.inOut) : 1, a = at(words[i - 1]), b = at(words[i]);
  const sky = {red: lerp(a.red, b.red, k), light: lerp(a.light, b.light, k)};
  const cam = words.length ? {camera: nebulaCam(words, c.f), prevCamera: nebulaCam(words, c.f - 1)} : {};
  return (
    <AbsoluteFill>
      <Nebula absFrame={c.f} {...cam} {...sky} density={0.4} {...nebula} />
      {words.length ? <FlightWorld words={words} objects={objects} absFrame={c.f} threads={threads} dof={dof} samples={samples} /> : null}
    </AbsoluteFill>
  );
};
