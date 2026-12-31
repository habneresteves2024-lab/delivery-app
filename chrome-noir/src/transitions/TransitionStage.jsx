import React from 'react';
import {AbsoluteFill, Freeze, Sequence, useCurrentFrame, useVideoConfig} from 'remotion';
import {config} from '../data/configuration.js';
import {sections as dataSections} from '../data/timeline.js';
import {C, HIDE, clamp} from './kit.jsx';
import {transitionPresets} from './presets.js';

/** Frame window: p=0 at `start`, p=0.5 exactly at `hit`, p=1 at `end`. */
const windowOf = (hit, frames) => { const half = Math.max(2, Math.round(frames / 2)); return {hit, half, start: hit - half, end: hit + half}; };

/** State of one transition at a frame. null outside (start,end): there the picture is untouched A or B. */
const evaluate = ({preset, frame, win, intensity = 1, props = {}, seed = 'tr', uid, W, H}) => {
  if (frame <= win.start || frame >= win.end) return null;
  const def = transitionPresets[preset];
  if (!def) throw new Error(`Unknown transition preset "${preset}". Use one of: ${Object.keys(transitionPresets).join(', ')}`);
  const p = (frame - win.start) / (win.end - win.start);
  return def.compute({p, q1: clamp(p * 2), q2: clamp(p * 2 - 1), frame: frame - win.start, half: win.half, W, H, k: intensity * config.intensity.transitions, props, seed, uid});
};
const useUid = () => 't' + React.useId().replace(/[^a-zA-Z0-9]/g, '');
const Defs = ({children}) => <svg width="0" height="0" style={{position: 'absolute'}}><defs>{children}</defs></svg>;

const full = {position: 'absolute', inset: 0};
/** Two fixed wrappers per mounted scene: the tree never changes shape, so WebGL canvases survive the transition. */
const Layer = ({z = 1, outer, inner, opaque, children}) => (
  <div style={{...full, zIndex: z, ...outer}}>
    <div style={{...full, overflow: 'hidden', background: opaque ? C.black : undefined, ...inner}}>{children}</div>
  </div>
);

/** items: [{key, side:'a'|'b', node}] currently alive; st: evaluate() result or null. */
const Mixer = ({items, st, opaque}) => {
  const layers = [];
  for (const it of items) {
    const s = st?.[it.side];
    layers.push(<Layer key={it.key} z={st?.z?.[it.side]} outer={s?.outer} inner={s?.inner} opaque={opaque}>{it.node}</Layer>);
    for (const x of st?.extra ?? []) if (x.of === it.side && x.outer?.visibility !== 'hidden') layers.push(<Layer key={`${it.key}~${x.key}`} z={x.z} outer={x.outer} inner={x.inner} opaque={opaque}>{it.node}</Layer>);
  }
  return (
    <AbsoluteFill style={{overflow: 'hidden', isolation: 'isolate', pointerEvents: 'none'}}>
      <Defs key="defs">{st?.defs}</Defs>
      <div key="stage" style={{...full, isolation: 'isolate', ...st?.stage}}>
        <div key="under" style={{...full, zIndex: 0}}>{st?.under}</div>
        {layers}
        <div key="over" style={{...full, zIndex: st?.blend ? 'auto' : 9 /* a z-index would isolate mix-blend-mode */}}>{st?.overlay}</div>
      </div>
    </AbsoluteFill>
  );
};

/** Attach each transition to the section boundary it covers. boundary i sits between sections i-1 and i. */
export const planTransitions = (transitions, sections, fps) => {
  const planned = transitions.map((t, i) => {
    const def = transitionPresets[t.preset];
    const win = windowOf(Math.round(t.at * fps), (t.seconds ?? def?.seconds ?? 0.6) * fps);
    const boundary = sections.findIndex((s, j) => j > 0 && Math.abs(s.start - win.hit) < win.half);
    return {seed: `${t.preset}${i}`, ...t, win, boundary};
  });
  return {between: planned.filter((t) => t.boundary > 0), inside: planned.filter((t) => t.boundary < 0)};
};

const clock = (mode, local, duration) => (mode === 'extend' ? local : clamp(local, 0, duration - 1));

/**
 * Mounts one section, or two during an overlap.
 * renderSection(id, {section, absFrame, localFrame, duration}) → node. The section reads its own LOCAL frame from useCurrentFrame().
 * transition.preroll / postroll: 'freeze' (default) holds the incoming section on local frame 0 before its start and the
 * outgoing one on its last frame after its end; 'extend' lets the local clock run to negative / past the duration.
 */
export const TransitionStage = ({transitions = [], renderSection, sections = dataSections}) => {
  const frame = useCurrentFrame(), {fps, width: W, height: H} = useVideoConfig(), uid = useUid();
  const {between} = React.useMemo(() => planTransitions(transitions, sections, fps), [transitions, sections, fps]);
  const t = between.find((x) => frame > x.win.start && frame < x.win.end);
  let alive;
  if (t) alive = [[sections[t.boundary - 1], 'a'], [sections[t.boundary], 'b']];
  else {
    // a boundary with a transition switches with it, a bare boundary is a hard cut on section.start
    let cur = 0;
    sections.forEach((s, i) => { const b = between.find((x) => x.boundary === i); if (i && frame >= (b ? b.win.end : s.start)) cur = i; });
    alive = [[sections[cur], 'a']];
  }
  const st = t ? evaluate({...t, frame, uid, W, H}) : null;
  const items = alive.map(([s, side]) => {
    const mode = side === 'b' ? t?.preroll : t?.postroll, local = clock(mode, frame - s.start, s.duration);
    return {key: s.id, side, node: (
      <Freeze frame={local}>
        <Sequence layout="none" from={0} durationInFrames={Math.max(s.duration, local + 1)}>
          {renderSection(s.id, {section: s, absFrame: s.start + local, localFrame: local, duration: s.duration})}
        </Sequence>
      </Freeze>
    )};
  });
  return <Mixer items={items} st={st} opaque />;
};

/** Transitions that do NOT sit on a section boundary: only their physical overlay (blade, frames, masses…) passes over the picture. */
export const TransitionLayer = ({transitions = [], sections = dataSections}) => {
  const frame = useCurrentFrame(), {fps, width: W, height: H} = useVideoConfig(), uid = useUid();
  const {inside} = React.useMemo(() => planTransitions(transitions, sections, fps), [transitions, sections, fps]);
  const t = inside.find((x) => frame > x.win.start && frame < x.win.end);
  const st = t ? evaluate({...t, frame, uid, W, H}) : null;
  return <AbsoluteFill style={{overflow: 'hidden', pointerEvents: 'none'}}><Defs>{st?.defs}</Defs>{st?.overlay}</AbsoluteFill>;
};

/** Between two shots of one section. `at` = LOCAL frame of the hit. Both nodes keep reading the section's local clock. */
export const ShotTransition = ({preset = 'chromeWipe', at, durationInFrames, intensity = 1, a, b, props, seed = `${preset}${at}`, opaque = true}) => {
  const frame = useCurrentFrame(), {fps, width: W, height: H} = useVideoConfig(), uid = useUid();
  const win = windowOf(at, durationInFrames ?? transitionPresets[preset].seconds * fps);
  const st = evaluate({preset, frame, win, intensity, props, seed, uid, W, H});
  const items = [];
  if (frame < win.end) items.push({key: 'a', side: 'a', node: a});
  if (frame > win.start) items.push({key: 'b', side: 'b', node: b});
  return <Mixer items={items} st={st} opaque={opaque} />;
};
