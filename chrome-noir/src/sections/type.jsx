/** Type that only makes sense inside a scene. Same API as the presets in components/. */
import React from 'react';
import {config} from '../data/configuration.js';
import {ease, lerp, prog} from '../lib/math.js';
import {fit} from '../components/typeStyles.js';
import {mix} from '../components/typeStyles.js';
import {Glyphs, Run, Stage} from '../components/TypeKit.jsx';
const VW = config.video.width, VH = config.video.height;

/** The spacing closes like two people walking toward each other, then stands still. from,to = width in % of the frame. */
const Closing = ({text, fill = 'light', from = 78, to = 40, rest = 53, height = 0.12, ...p}) => (
  <Stage {...p}>{({t, D}) => {
    const L = fit(text, {W: (VW * to) / 100, H: VH * height, rows: 1});
    const span = lerp((VW * from) / 100, (VW * to) / 100, prog(t, 0, Math.min(rest, D * 0.75), ease.inOut));
    const k = (span - L.w) / 2;
    return <Glyphs L={L} t={t} fill={fill} smear={0} motion={(g) => ({x: (g.u - 0.5) * 2 * k})} />;
  }}</Stage>
);
/** The word crosses the frame and runs out of power in the middle. */
const Drift = ({text, fill = 'light', stop = 50, width = 0.8, ...p}) => (
  <Stage {...p}>{({t}) => {
    const L = fit(text, {W: VW * width, H: VH * 0.5, minCap: 200});
    return <Run L={L} fill={fill} style={{transform: `translateX(${VW * 0.62 * (1 - prog(t, 0, stop, ease.outQuint))}px)`}} />;
  }}</Stage>
);
/**
 * The quiet voice: small engraved capitals on black. Light reaches the letters one after another; nothing slides.
 * at = local frame at which each word is sung.
 * warm 0..1 = tone at the end of the cue (0 chrome, 1 red), glow = halo strength, leave = the light goes out letter by letter.
 */
const Serif = ({text, width = 0.34, tracking = 0.14, warm = 0, warmFrom = 0.5, glow = 1, per = 3, rise = 16, leave = 0, drift = 0, stop = 50, rows = 1, at, ...p}) => (
  <Stage {...p}>{({t, D, k}) => {
    const L = fit(text, {font: config.fonts.serif, W: VW * width, H: VH * 0.5, tracking, rows, leading: 1.7});
    const w = warm * prog(t, D * warmFrom, D, ease.inOut);
    const C = config.colors, open = 1 + 0.045 * k * (t / D);
    const x = drift ? drift * VW * (1 - prog(t, 0, stop, ease.outQuint)) : 0;
    // sung text: a letter waits for its own word
    const wordOf = [...String(text).trim()].reduce((o, ch) => { if (/\s/.test(ch)) o.n++; else o.list.push(o.n); return o; }, {n: 0, list: []}).list;
    return L.lines.flatMap((l) => l.glyphs.map((g) => {
      const wi = wordOf[g.k] ?? 0, i = at ? (at[wi] ?? 0) - 2 + per * (g.k - wordOf.indexOf(wi)) : Math.min(per, 24 / Math.max(1, g.n - 1)) * g.k;
      const on = prog(t - i, 0, rise, ease.inOut) * (leave ? 1 - prog(t, D - leave - (g.n - g.k) * (at ? 0.15 : 2), D - (g.n - g.k) * (at ? 0.15 : 2), ease.inOut) : 1);
      const flare = Math.sin(Math.PI * prog(t - i, 2, rise * 2.2)); // each letter overshoots a little as the light finds it
      const halo = L.cap * (0.12 + 0.2 * flare);
      return <div key={g.k} style={{position: 'absolute', left: g.cx * open - g.w / 2 + x, top: g.cy - (L.asc - L.cap / 2), width: g.w, height: L.asc + L.desc, lineHeight: `${L.asc + L.desc}px`, fontFamily: L.font, fontSize: L.size, whiteSpace: 'pre', opacity: on,
        color: mix(w > 0.01 ? mixHex(C.chrome, C.red, w) : C.chrome, C.white, 0.35 * flare * (1 - w)),
        textShadow: glow ? `0 0 ${halo}px ${mix(C.chrome, C.red, w, 0.55 * glow)}, 0 0 ${halo * 3.2}px ${mix(C.chrome, C.red, w, 0.22 * glow)}` : undefined}}>{g.ch}</div>;
    }));
  }}</Stage>
);
const mixHex = (a, b, t) => `#${[1, 3, 5].map((i) => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), t)).toString(16).padStart(2, '0')).join('')}`;
export const scenePresets = {'scene.serif': {component: Serif, props: {}}, 'scene.closing': {component: Closing, props: {}}, 'scene.drift': {component: Drift, props: {}}};
