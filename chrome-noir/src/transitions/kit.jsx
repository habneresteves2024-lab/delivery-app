import React from 'react';
import {config} from '../data/configuration.js';
import {clamp, lerp, ease, prog, rnd} from '../lib/math.js';
export {clamp, lerp, ease, prog, rnd};
export const C = config.colors;
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/** Palette colour with alpha. */
export const rgba = (c, a = 1) => `rgba(${hex(c).join(',')},${clamp(a).toFixed(4)})`;
/** Mix of two palette colours. */
export const mix = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',')})`; };
export const n2 = (v) => Math.round(v * 100) / 100;
export const poly = (pts) => `polygon(${pts.map(([x, y]) => `${n2(x)}px ${n2(y)}px`).join(',')})`;
export const pathOf = (polys) => `path("${polys.map((pts) => `M${pts.map(([x, y]) => `${n2(x)} ${n2(y)}`).join('L')}Z`).join('')}")`;
export const HIDE = {visibility: 'hidden'};
/** Bell 0→1→0 peaking at `c`, with independent rise and fall widths. */
export const bell = (p, c, rise, fall) => (p < c ? prog(p, c - rise, c, ease.inQuint) : 1 - prog(p, c, c + fall, ease.outQuint));

/** Chrome stops for SVG gradients. `red` tints the lower reflection. */
export const ChromeStops = ({red = 0}) => (
  <>
    <stop offset="0" stopColor={mix(C.graphite, C.chrome, 0.5)} />
    <stop offset="0.16" stopColor={C.white} />
    <stop offset="0.34" stopColor={mix(C.graphite, C.chrome, 0.75)} />
    <stop offset="0.49" stopColor={mix(C.graphite, C.chrome, 0.28)} />
    <stop offset="0.505" stopColor={C.black} />
    <stop offset="0.62" stopColor={mix(C.graphite, C.deepRed, 0.75 * red)} />
    <stop offset="0.8" stopColor={mix(C.graphite, C.chrome, 0.65)} />
    <stop offset="0.9" stopColor={C.white} />
    <stop offset="1" stopColor={mix(C.black, C.graphite, 0.8)} />
  </>
);
/** Full-frame svg overlay. */
export const Svg = ({W, H, children, style}) => (
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute', inset: 0, overflow: 'visible', ...style}}>{children}</svg>
);
export const Fill = ({style, children}) => <div style={{position: 'absolute', inset: 0, ...style}}>{children}</div>;
export const ANTON = {cap: 1760 / 2048, bearing: 78 / 2048};
