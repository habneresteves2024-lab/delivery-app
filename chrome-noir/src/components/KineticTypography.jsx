import React from 'react';
import {config} from '../data/configuration.js';
import {clamp, lerp, prog, ease} from '../lib/math.js';
import {after, fit, snapIn, step, strike, windup} from './typeStyles.js';
import {Glyphs, Run, Stage} from './TypeKit.jsx';

const VW = config.video.width, VH = config.video.height, C = config.colors;
const {massive, condensed, mono} = config.fonts;
const box = (text, o) => fit(text, {font: massive, W: VW * 0.72, H: VH * 0.56, minCap: 175, ...o});

/** Letters are fired in from the right, one per frame, and brake shoulder to shoulder. */
const Rush = ({text, fill = 'white', from = 1, width = 0.7, ...p}) => (
  <Stage {...p} hit={6} shake={0.5}>{({t, e}) => {
    const L = box(text, {W: VW * width});
    return <Glyphs L={L} t={t} fill={fill} motion={(g, tt) => {
      const d = step(from > 0 ? g.k : g.n - 1 - g.k, g.n, 1.1, 6);
      const s = 1 - snapIn(tt - d, 7, 0.012 + 0.018 * e);
      return {x: from * s * VW * 1.1 - from * tt * 0.45, skew: -from * clamp(s * 3, -0.5, 1) * 30, sx: 1 + clamp(s) * 0.9};
    }} />;
  }}</Stage>
);

/** Heavy letters fall on a hairline floor, squash, and shake their neighbours. */
const Drop = ({text, fill = 'chrome', floor = true, ...p}) => (
  <Stage {...p} hit={5} shake={0.8}>{({t, D, e}) => {
    const L = box(text);
    const T = 5, dl = (g) => step(g.k, g.n, 1.7, 8);
    const last = T + step(L.n - 1, L.n, 1.7, 8);
    const y = L.h / 2 + 5;
    return (
      <>
        {floor && <div style={{position: 'absolute', top: y + 5 * after(t, T, 1.5) * e, left: -VW, width: 2 * VW, height: 2, background: C.chrome, opacity: 0.75, transform: `scaleX(${prog(t, 0, 7, ease.outExpo) * 0.5 + 0.12 * prog(t, 7, D)})`}} />}
        <Glyphs L={L} t={t} fill={fill} sweep={-0.1 + 1.2 * prog(t, last, last + 45, ease.outQuint)} motion={(g, tt) => {
          const u = tt - dl(g);
          const fall = u < T ? Math.pow(clamp(u / T), 2.1) : 1;
          const sq = u >= T ? Math.exp(-(u - T) * 0.5) * Math.cos((u - T) * 1.25) : -0.12 * clamp(u / T);
          const hop = L.lines.length > 1 ? 0 : Math.max(0, Math.sin(clamp((tt - last) / 5) * Math.PI)) * 14 * e * (1 - g.u);
          return {origin: 'bottom', y: -(1 - fall) * (VH * 0.95 + L.h) - hop, sy: 1 - 0.3 * sq * (0.5 + 0.5 * e), sx: 1 + 0.12 * sq * e, r: u < T ? (g.k % 2 ? 7 : -7) * (1 - fall) : 0, hide: u < -0.9};
        }} />
      </>
    );
  }}</Stage>
);

/** Each letter is a revolving plate. They stop in reading order, clicking past the frontal position. */
const Spin = ({text, fill = 'chrome', turns = 1, ...p}) => (
  <Stage {...p} hit={10} shake={0.3}>{({t, D, e}) => {
    const L = box(text);
    return <Glyphs L={L} t={t} fill={fill} smear={0} motion={(g, tt) => {
      const s = snapIn(tt - step(g.k, g.n, 1.5, 8), 13, 0.05 + 0.05 * e);
      const ry = -(turns * 360 + 90) * (1 - s) + lerp(-9, 13, tt / D) * (0.4 + g.u);
      return {ry, persp: 1300, s: 0.86 + 0.14 * s, sweep: ((g.u * 0.6 + ry / 180 + 40) % 1) * 1.1, o: clamp((tt - step(g.k, g.n, 1.5, 8)) * 0.8)};
    }} />;
  }}</Stage>
);

/** Letters shoot through a cap-height slot, even ones up, odd ones down. */
const Stagger = ({text, fill = 'white', ...p}) => (
  <Stage {...p} hit={6} shake={0.25}>{({t, D, e}) => {
    const L = box(text, {W: VW * 0.72, leading: 1.16});
    const pad = L.cap * 0.035;
    return L.lines.map((l) => (
      <div key={l.row} style={{position: 'absolute', left: -VW, width: 2 * VW, top: l.y - L.cap / 2 - pad, height: L.cap + 2 * pad, overflow: 'hidden'}}>
        <div style={{position: 'absolute', left: VW, top: L.cap / 2 + pad - l.y}}>
          <Glyphs L={{...L, lines: [l]}} t={t} fill={fill} motion={(g, tt) => {
            const s = snapIn(tt - step(g.k, g.n, 1.15, 7), 7, 0.012 + 0.012 * e);
            const dir = g.k % 2 ? -1 : 1;
            return {y: dir * (1 - s) * L.cap * 1.35, x: (g.u - 0.5) * 26 * prog(tt, 6, D)};
          }} />
        </div>
      </div>
    ));
  }}</Stage>
);

/** All letters start stacked on one point and blow apart into wide tracking that never stops opening. */
const Tracking = ({text, fill = 'light', width = 0.8, spread = 0.34, ...p}) => (
  <Stage {...p} hit={5} shake={0.3}>{({t, D, e, k}) => {
    const L = fit(text, {font: condensed, W: VW * width, H: VH * 0.36, tracking: spread, minCap: 110, leading: 1.3});
    return <Glyphs L={L} t={t} fill={fill} motion={(g, tt) => {
      const w = 1 - 0.55 * windup(tt, 3) * 0.2;
      const o = 0.08 * w + 0.92 * snapIn(tt - 2, 10, 0.07 + 0.09 * e) + 0.055 * k * prog(tt, 8, Math.max(D, 40));
      return {x: g.cx * (o - 1), sx: 1 + 0.5 * (1 - clamp(o)), o: 0.35 + 0.65 * clamp(o)};
    }} />;
  }}</Stage>
);

/** The word travels on a ring around the viewer, then unrolls into a straight line. */
const Orbit = ({text, fill = 'chrome', turn = 300, land = 20, ...p}) => (
  <Stage {...p} hit={Math.round(Math.min(land, (p.durationInFrames ?? 60) * 0.45))} shake={0.4}>{({t, D, e}) => {
    const L = box(text, {W: VW * 0.8, H: VH * 0.46, rows: 1});
    const R = Math.max(L.w * 0.6, VW * 0.42);
    const T = Math.min(land, D * 0.45);
    return <Glyphs L={L} t={t} fill={fill} smear={0.8} motion={(g, tt) => {
      const b = snapIn(tt - (T - 9) - step(g.k, g.n, 0.6, 4), 9, 0.03 + 0.03 * e);
      const a = (g.cx / R) + ((1 - prog(tt, 0, T, (x) => 1 - Math.pow(1 - x, 1.6))) * turn * Math.PI) / 180;
      const z = Math.cos(a) * R - R;                       // 0 = nearest point
      const ps = 1500 / (1500 - z);
      const face = Math.cos(a);
      return {x: lerp(Math.sin(a) * R * ps - g.cx, 0, b), y: lerp((ps - 1) * -190, 0, b) + 5 * Math.sin(tt * 0.07 + g.k * 0.6),
        s: lerp(ps, 1, b), sx: lerp(face >= 0 ? Math.max(0.12, face) : Math.max(0.12, -face), 1, clamp(b)), skew: lerp(-Math.sin(a) * 10, 0, b), o: lerp(face > 0 ? 1 : 0.5, 1, clamp(b)) * clamp(tt * 0.5 + 0.2),
        sweep: (tt * 0.018 + g.u * 0.4) % 1.2};
    }} />;
  }}</Stage>
);

/** Teleprinter: a red block runs along the line and leaves hard letters behind. */
const TypeOn = ({text, fill = 'white', cursor = 'red', rate, ...p}) => (
  <Stage {...p}>{({t, D}) => {
    const L = fit(text, {font: mono, weight: 700, W: VW * 0.62, H: VH * 0.4, maxSize: 300, tracking: -0.02, minCap: 70, leading: 1.5});
    const r = rate ?? Math.min(2, (D * 0.36) / L.n);
    const i = Math.floor(t / r);
    const all = L.lines.flatMap((l) => l.glyphs);
    const g = all[Math.min(i, L.n - 1)];
    const done = i >= L.n;
    const adv = L.size * 0.58;
    const on = !done || Math.floor((t - L.n * r) / 8) % 2 === 0;
    const drift = -t * 0.18;
    return (
      <div style={{position: 'absolute', transform: `translateX(${drift}px)`}}>
        <Glyphs L={L} t={t} fill={fill} smear={0} motion={(q) => ({hide: q.k >= i, y: q.k === i - 1 ? L.cap * 0.05 : 0, fill: q.k === i - 1 && !done ? 'light' : fill})} />
        {on && <div style={{position: 'absolute', background: C[cursor] ?? cursor, left: g.cx + (done ? adv * 0.62 : -adv / 2), top: g.cy - L.cap * 0.62, width: done ? adv * 0.34 : adv, height: L.cap * 1.24}} />}
      </div>
    );
  }}</Stage>
);

/** A shock runs through the word like a cable; its outline follows a few frames late. */
const Wave = ({text, fill = 'white', ghost = 'outlineRed', ...p}) => (
  <Stage {...p} hit={3} shake={0.3}>{({t, D, e, k}) => {
    const L = box(text, {W: VW * 0.78, H: VH * 0.42});
    const m = (lag) => (g, t0) => {
      const tt = t0 - lag;
      const A = (L.cap * (0.62 * Math.exp(-Math.max(0, tt - 3) * 0.13) + 0.05 + 0.06 * e)) * k;
      const ph = g.u * 5.2 - tt * 0.3;
      const inn = snapIn(tt - step(g.k, g.n, 0.8, 5), 6, 0.05);
      return {y: Math.sin(ph) * A * clamp(inn), r: (Math.cos(ph) * A) / L.cap * 16, sy: 1 + Math.cos(ph) * 0.16 * (A / L.cap), s: lerp(0.4, 1, inn), o: clamp(inn * 1.5)};
    };
    return <>{ghost && <Glyphs L={L} t={t} fill={ghost} smear={0} motion={m(3.5)} />}<Glyphs L={L} t={t} fill={fill} smear={0.6} motion={m(0)} /></>;
  }}</Stage>
);

const V = {rush: Rush, drop: Drop, spin: Spin, stagger: Stagger, tracking: Tracking, orbit: Orbit, typeOn: TypeOn, wave: Wave};
export const KineticTypography = ({variant = 'rush', ...p}) => { const X = V[variant] ?? Rush; return <X {...p} />; };
