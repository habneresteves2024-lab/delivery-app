import React from 'react';
import {config} from '../data/configuration.js';
import {clamp, lerp, prog, ease} from '../lib/math.js';
import {after, fit, mix, snapIn, strike} from './typeStyles.js';
import {Run, Stage} from './TypeKit.jsx';

const VW = config.video.width, VH = config.video.height, C = config.colors;
const font = config.fonts.massive;

/** Planes of the same word in real depth; the camera slides so they part and realign. */
const Depth = ({text, fill = 'chrome', back = 'outlineDim', planes = 6, spread = 210, width = 0.8, ...p}) => (
  <Stage {...p} hit={7} shake={0.5} perspective="1400px">{({t, D, e, p: q}) => {
    const L = fit(text, {font, W: VW * width, H: VH * 0.7, minCap: 230});
    const ry = lerp(24, -16, prog(t, 0, Math.max(D, 45), (x) => lerp(ease.outQuint(x), x, 0.45)));
    return (
      <div style={{position: 'absolute', transformStyle: 'preserve-3d', transform: `translateZ(${60 * q - 60}px) rotateY(${ry}deg) rotateX(${lerp(-9, 4, q)}deg)`}}>
        {Array.from({length: planes}, (_, i) => {
          const d = planes - 1 - i, front = d === 0;
          const s = strike(t - i * (5 / planes), 3, 0.05 + 0.06 * e, 1.8);
          const z = -d * spread * (0.8 + 0.2 * snapIn(t - 6, 26, 0)) + s * 1050;
          return <Run key={i} L={L} fill={front ? fill : d === planes - 1 ? 'deepRed' : back} sweep={lerp(-0.1, 1.1, prog(t, 6, Math.max(D, 60), ease.outQuint))}
            style={{opacity: clamp(t - i * (5 / planes)) * (front ? 1 : 1 - d * (0.55 / planes)), transform: `translateZ(${z}px)`}} />;
        })}
      </div>
    );
  }}</Stage>
);

/** Print-head echo: the hit throws copies up and down, they are sucked back behind the word. */
const Echo = ({text, fill = 'white', echo = 'red', count = 4, axis = 'y', width = 0.86, ...p}) => (
  <Stage {...p} hit={4} shake={0.6}>{({t, D, e, k}) => {
    const L = fit(text, {font, W: VW * width, H: VH * 0.52, minCap: 220});
    const s = strike(t, 4, 0.05, 2);
    const throwIt = t < 4 ? 0 : Math.sin(clamp((t - 4) / 2.5) * Math.PI / 2) * (0.26 + 0.74 * Math.exp(-Math.max(0, t - 6.5) * 0.2));
    const amp = L.cap * (0.2 + 0.26 * e) * k * (throwIt - 0.1 * prog(t, 20, Math.max(D, 60)));
    const at = (o) => (axis === 'x' ? `translate(${o}px,0)` : `translate(0,${o}px)`);
    return (
      <div style={{position: 'absolute', transform: `scale(${1 + 0.9 * s})`, opacity: clamp(0.2 + t * 0.4)}}>
        {t >= 4 && Array.from({length: count}, (_, i) => count - i).flatMap((i) => [-1, 1].map((dir) => (
          <Run key={`${i}${dir}`} L={L} fill={i === 1 && echo === 'red' ? 'red' : i === 2 && echo === 'red' ? 'deepRed' : echo === 'red' ? 'outlineRed' : echo} style={{opacity: 1 - (i - 1) * 0.2, transform: at(dir * amp * Math.pow(i, 0.85) * (dir > 0 ? 1 : 0.8))}} />
        )))}
        <Run L={L} fill={fill} />
      </div>
    );
  }}</Stage>
);

/** Poster wall: one line splits into a tight stack which keeps shearing. */
const Stack = ({text, fill = 'white', other = 'outline', rows = 5, width = 1.0, ...p}) => (
  <Stage {...p} hit={3} shake={0.4}>{({t, D, e, k}) => {
    const L = fit(text, {font, W: VW * width, H: VH * 0.3, rows: 1});
    const pitch = L.cap * 1.09;
    const n = Math.max(rows, 2 * Math.ceil((VH / 2 / pitch) - 0.5) + 1), mid = (n - 1) / 2;
    const xs = L.w < VW * 0.7 ? [-1, 0, 1] : [0];
    return Array.from({length: n}, (_, r) => {
      const d = r - mid, a = Math.abs(d);
      const o = snapIn(t - 2 - a * 0.8, 9, 0.05 + 0.05 * e);
      const x = d * k * 34 * Math.sin(prog(t, 4, Math.max(D, 50)) * Math.PI * 0.9 - 0.5) + (1 - clamp(o)) * (d % 2 ? 1 : -1) * 260;
      return xs.map((c) => { const main = d === 0 && c === 0; return <Run key={`${r}.${c}`} L={L} fill={main ? fill : d === 0 ? 'graphite' : other} style={{opacity: main ? 1 : clamp(o * 1.4) * (1 - 0.22 * (a - 1)) * 0.75, transform: `translate(${x + c * (L.w + L.size * 0.2) * (d === 0 ? snapIn(t - 2, 9, 0.02) : 1)}px,${d * pitch * o}px) scaleY(${main && t < 3 ? lerp(0.05, 1, t / 3) : 1})`}} />; });
    });
  }}</Stage>
);

/** Contour first, then slanted shutters pour the solid in, a few pixels out of register until it clicks. */
const Outline = ({text, fill = 'white', line = 'outline', width = 0.94, bars = 7, ...p}) => (
  <Stage {...p} hit={12} shake={0.35}>{({t, D, e, p: q}) => {
    const L = fit(text, {font, W: VW * width, H: VH * 0.8, minCap: 240, leading: 1.08});
    const M = L.size * 0.15, X = L.w / 2 + M, Y = L.h / 2 + M, sl = L.cap * 0.25, bw = (2 * X + sl) / bars;
    const w = 2 * X, h = 2 * Y;
    const reg = L.cap * 0.045 * strike(t - 9, 3, 0.2, 2);
    const run = prog(t, 0, 7, ease.outQuint);
    const pts = Array.from({length: bars}, (_, i) => { const a = -sl + i * bw, b = a + bw * prog(t, 3 + i * 0.9, 9 + i * 0.7, ease.outQuint); return `M${a + sl} 0L${b + sl} 0L${b} ${h}L${a} ${h}Z`; }).join('');
    const full = t >= 9 + bars * 0.7;
    const z = 1 + 0.035 * q;
    return (
      <div style={{position: 'absolute', transform: `scale(${z})`}}>
        <div style={{position: 'absolute', left: -X, top: -Y, width: w, height: h, clipPath: `inset(0 ${(1 - run) * 100}% 0 0)`}}>
          <Run L={L} fill={line} style={{left: X, top: Y, transform: `translate(${full ? L.cap * 0.035 * prog(t, 18, Math.max(D, 50)) * (0.5 + e) : 0}px,${full ? L.cap * 0.035 * prog(t, 18, Math.max(D, 50)) * (0.5 + e) : 0}px)`}} />
        </div>
        <div style={{position: 'absolute', left: -X, top: -Y, width: w, height: h, clipPath: full ? undefined : `path('${pts}')`}}>
          <Run L={L} fill={fill} style={{left: X, top: Y, transform: `translate(${-reg}px,${-reg}px)`}} />
        </div>
      </div>
    );
  }}</Stage>
);

const V = {depth: Depth, echo: Echo, stack: Stack, outline: Outline};
export const LayeredTypography = ({variant = 'depth', ...p}) => { const X = V[variant] ?? Depth; return <X {...p} />; };
