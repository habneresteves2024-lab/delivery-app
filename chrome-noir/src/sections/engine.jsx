/**
 * SHOT ENGINE — turns one entry of data/shots.js plus the cues of data/lyrics.js into a picture.
 *
 * Animated values, usable for ANY number in a shot, at any depth:
 *   0.4            constant
 *   [0, 1]         linear across the shot
 *   kf([[f,v],…])  keyframes on ABSOLUTE frames (see data/shots.js), optional ease name
 *   (c) => …       function of c = {f absolute frame, t local frame, p 0..1, D, energy, bass, high}
 */
import React from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame} from 'remotion';
import {config} from '../data/configuration.js';
import {lyrics} from '../data/lyrics.js';
import {moodOf} from '../data/moods.js';
import {bassAt, energyAt, highAt} from '../audio/BeatTimeline.js';
import {clamp, ease, lerp, prog} from '../lib/math.js';
import {Camera, CameraShake, ChromaticAberration, DirectionalBlur, Distort, Glitch, HorizontalDisplacement, MotionTrail, RGBSplit} from '../effects/index.js';
import {Chrome3D} from '../components/Chrome3D.jsx';
import {presets} from '../components/presets.js';
import {layerTypes} from './layers.jsx';
import {scenePresets} from './type.jsx';
import {Flight} from './flight.jsx';
const allPresets = {...presets, ...scenePresets};

const rad = Math.PI / 180;
export const resolve = (v, c) => {
  if (typeof v === 'function') return v(c);
  if (v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.length === 2 && typeof v[0] === 'number' ? lerp(v[0], v[1], c.p) : v;
  if (v.$kf) {
    const k = v.$kf;
    if (c.f <= k[0][0]) return k[0][1];
    for (let i = 1; i < k.length; i++) if (c.f <= k[i][0]) return lerp(k[i - 1][1], k[i][1], prog(c.f, k[i - 1][0], k[i][0], ease[k[i][2] ?? v.ease]));
    return k[k.length - 1][1];
  }
  if (React.isValidElement(v)) return v;
  return Object.fromEntries(Object.entries(v).map(([a, b]) => [a, resolve(b, c)]));
};

/* ------------------------------------------------------------ mood */
const WORLD = new Set(['metal', 'env', 'halves', 'narrative', 'particles', 'streaks']);
/** The shot as directed when the cue shares its mood; re-dressed from the mood table when it does not. */
const dress = (shot, cue) => {
  const mood = cue?.mood ?? shot.mood, M = moodOf(mood), own = mood === shot.mood;
  const red = M.red * M.saturation;
  const fillIn = (l) => {
    if (l.c === 'bg') return own ? {red, light: M.light, ...l} : {...l, red, light: M.light, variant: l.variant === 'flat' ? 'haze' : l.variant};
    if (l.c === 'particles') return {...M.particles, ...l};
    if (l.c === 'halves') return own ? l : {...l, ...M.halves, light: {...l.light, red, inner: M.halves.inner}};
    return l;
  };
  const camera = {zoom: M.zoom, ...shot.camera};
  if (own) return {M, own, camera, layers: shot.layers.map(fillIn), three: {...shot.three, light: {red, ...shot.three?.light}}};
  const kept = shot.layers.filter((l) => !WORLD.has(l.c)).map(fillIn);
  const at = Math.max(0, kept.findIndex((l) => l.c !== 'bg'));
  const world = [...M.world.map((l) => ({red, light: M.light, ...l, text: undefined})), ...(M.particles ? [{c: 'particles', ...M.particles}] : [])];
  return {M, own, camera: {...camera, zoom: M.zoom}, layers: [...kept.slice(0, at), ...world, ...kept.slice(at)],
    three: {...shot.three, explode: mood === 'intensity' ? shot.three?.explode : 0, light: {...shot.three?.light, red}}};
};

/* ------------------------------------------------------------ 3D type */
/** `fill` is the wanted word width in % of the frame at the resting distance, so any text length is framed alike. */
export const wordScale = (text, fill, {dist, fov, ry = 0}) => {
  const visH = 2 * dist * Math.tan((fov / 2) * rad), visW = (visH * config.video.width) / config.video.height;
  const est = Math.max(0.5, [...text].length * 0.47), w = Math.min((visW * fill) / 100 / Math.max(0.5, Math.cos(ry * rad)), visH * 0.8 * Math.max(1, est));
  return w;
};
const letterRigs = {
  ripple: (a, c) => (i, n) => ({z: a * c.bass * Math.sin(i * 0.9 - c.t * 0.22)}),
  // each letter stands alone on the road: alternate sides, one behind the other
  corridor: (a) => (i, n) => ({z: -i * a, rx: 0, ry: (i % 2 ? -1 : 1) * 0.18}),
  // each word stays out of sight until it is sung, then swings in from behind the lens
  sung: (a, c) => (i) => {
    const q = c.cue; if (!q?.at) return {};
    const w = [...q.text].reduce((o, ch) => { if (/\s/.test(ch)) o.n++; else o.list.push(o.n); return o; }, {n: 0, list: []}).list[i] ?? 0;
    const k = prog(c.f, q.at[w] - 4, q.at[w] + 3, ease.outCubic);
    return {scale: k ? 1 : 0, z: 1.4 * (1 - k), ry: -1.1 * (1 - k)};
  },
  loose: (a, c) => (i, n) => ({rx: a * Math.sin(i * 2.1 + c.t * 0.05), ry: a * 1.6 * Math.sin(i * 1.3 + 1), y: a * 0.25 * Math.sin(i * 1.9)}),
};
export const typeProps = (text, T, c) => {
  const {fill = 80, ref = {}, pose = {}, camera = {}, rig, rigAmount = 0.12, ...rest} = T;
  const s = wordScale(text, fill, {dist: ref.dist ?? 5, fov: ref.fov ?? 35, ry: ref.ry ?? 0});
  return {...rest, text, fit: 1, letterPose: rig ? letterRigs[rig](rigAmount, c) : undefined,
    pose: {...pose, rx: (pose.rx ?? 0) * rad, ry: (pose.ry ?? 0) * rad, rz: (pose.rz ?? 0) * rad, scale: (pose.scale ?? 1) * s}, camera};
};
const Word3D = ({cue, three, c, D}) => {
  const {fadeIn = 0, ...T} = resolve(three, c);
  const t = c.f - cue.start;
  const out = cue.transition === 'fade' ? 1 - prog(t, D - 10, D - 1) : 1;
  return <Chrome3D {...typeProps(cue.text, T, c)} opacity={(fadeIn ? prog(t, 0, fadeIn) : 1) * out} seed={cue.id} {...cue.props} />;
};

/* ------------------------------------------------------------ cues */
const Cue = ({cue, shot, three, c, D}) => {
  const is3D = String(cue.preset).startsWith('chrome3d.');
  if (is3D && shot.three) return <Word3D cue={cue} three={three} c={c} D={D} />;
  const p = allPresets[cue.preset] ?? presets['massive.slam'], X = p.component, lead = cue.lead ?? p.lead ?? 0;
  const fill = cue.fill ? {width: cue.fill / 100 / (cue.scale ?? 1)} : null;
  return (
    <Sequence from={-lead} durationInFrames={D + lead} layout="none">
      <X {...p.props} text={cue.text} durationInFrames={D + lead} x={cue.x ?? 50} y={cue.y ?? 50} scale={cue.scale ?? 1} emphasis={cue.emphasis ?? 0.6}
        exit={cue.transition ?? 'cut'} seed={cue.id} absFrame={shot.breathe ? c.f : undefined} at={cue.at?.map((a) => a - cue.start + lead)} {...fill} {...cue.props} />
    </Sequence>
  );
};
export const cuesOf = (shot) => lyrics.filter((q) => String(q.text ?? '').trim() && q.end > q.start && q.start < shot.end && q.end > shot.start);

/* ------------------------------------------------------------ effects around the type */
const wrappers = {
  hslice: HorizontalDisplacement, glitch: Glitch, aberration: ChromaticAberration, rgb: RGBSplit, blur: DirectionalBlur, trail: MotionTrail, distort: Distort,
};
const order = Object.keys(wrappers);
const Effects = ({fx = {}, children}) => order.filter((k) => fx[k]).reduceRight((node, k) => React.createElement(wrappers[k], fx[k], node), children);

const Layers = ({list, c, text}) => list.map((l, i) => {
  const X = layerTypes[l.c];
  if (!X) return null;
  const {c: _, front, under, text: carries, ...p} = resolve(l, c);
  return <X key={`${l.c}${i}`} {...p} text={carries === true ? text?.text : carries} typeProps={typeProps} ctx={c} />;
});

export const Shot = ({shot}) => {
  const t = useCurrentFrame(), D = shot.end - shot.start, f = shot.start + t;
  const c = {f, t, D, p: clamp(t / Math.max(1, D - 1)), energy: energyAt(f), bass: bassAt(f), high: highAt(f)};
  const cues = cuesOf(shot);
  const active = [...cues].reverse().find((q) => q.start <= f) ?? cues[0];
  const {layers, camera, three} = shot.flight ? {layers: shot.layers ?? [], camera: shot.camera ?? {zoom: 1}} : dress(shot, active);
  // a layer with text:true renders the 3D word inside its own scene, so the symbol can pass before and behind it
  const host = layers.find((l) => l.text === true), hosted = host ? cues.find((q) => q.start <= f && q.end > f && String(q.preset).startsWith('chrome3d.')) : null;
  c.cue = hosted;
  const cam = resolve(camera, c), shake = resolve(shot.shake ?? 0, c);
  const back = layers.filter((l) => l.c === 'bg' || l.under), front = layers.filter((l) => l.front), mid = layers.filter((l) => l.c !== 'bg' && !l.under && !l.front);
  return (
    <AbsoluteFill style={{background: config.colors.black, overflow: 'hidden'}}>
      <Layers list={back} c={c} />
      <CameraShake amount={shake} seed={shot.id}>
        <Camera {...cam}>
          {shot.flight ? <Flight shot={shot} cues={cues} c={c} resolve={resolve} /> : null}
          <Layers list={mid} c={c} text={hosted} />
          <Effects fx={resolve(shot.fx, c)}>
            {cues.filter((q) => q !== hosted && !(shot.flight && q.preset === 'flight')).map((q) => (
              <Sequence key={q.id} from={q.start - shot.start} durationInFrames={q.end - q.start} layout="none">
                <AbsoluteFill style={{opacity: resolve(q.opacity ?? 1, c)}}><Cue cue={q} shot={shot} three={three} c={c} D={q.end - q.start} /></AbsoluteFill>
              </Sequence>
            ))}
          </Effects>
          <Layers list={front} c={c} />
        </Camera>
      </CameraShake>
    </AbsoluteFill>
  );
};
