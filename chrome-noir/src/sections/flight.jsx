/**
 * FLIGHT — a whole passage as one continuous camera move (docs/PRODUCTION.md §14). A shot with a `flight` key is drawn here:
 * its cues with preset 'flight' become words standing in one 3D space, the nebula behind follows the same camera.
 *
 * shot.flight = {nebula: {red?, light?, density?, seed}, threads, dof, objects: [{word: cue id, offset, size, front, state: animated TwoHalves state}]}
 * cue.flight  = {material: 'white'|'chrome'|'outline', letterIn: 'flip'|'rise'|'spin'|'scatter'|'none', via: 'counter', burst, cam, size, pos, rot, …}
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FlightWorld, flightCameraAt} from '../components/FlightWorld.jsx';
import {Nebula} from '../components/Nebula.jsx';
import {moodOf} from '../data/moods.js';
import {createTwoHalves} from '../lib/three/twoHalves.js';
import {ease, lerp, prog} from '../lib/math.js';

const worlds = new Map();
/** Words and objects of a shot, built once: FlightWorld caches its geometry on the identity of `words`. */
const worldOf = (shot, cues, resolve) => {
  if (worlds.has(shot.id)) return worlds.get(shot.id);
  const words = cues.filter((q) => q.preset === 'flight').map((q) => ({
    id: q.id, text: q.text, start: Math.max(q.start, shot.start), end: Math.min(q.end, shot.end), emphasis: q.emphasis, mood: q.mood ?? shot.mood,
    fill: q.fill ? Math.min(95, q.fill) / 100 : undefined, ...q.flight,
  })).sort((a, b) => a.start - b.start);
  const ids = new Set(words.map((w) => w.id));
  const objects = (shot.flight.objects ?? []).filter((o) => ids.has(o.word)).map((o, i) => ({
    ...o, id: `${shot.id}.${i}`, create: () => createTwoHalves({seed: o.seed ?? 'halves'}),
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
