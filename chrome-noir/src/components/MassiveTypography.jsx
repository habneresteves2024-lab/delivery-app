import React from 'react';
import {config} from '../data/configuration.js';
import {lerp, prog, ease, clamp} from '../lib/math.js';
import {after, fit, snapIn, strike} from './typeStyles.js';
import {Glyphs, Run, Stage} from './TypeKit.jsx';

const VW = config.video.width, VH = config.video.height;
const font = config.fonts.massive;

/** Falls onto the frame from behind the camera; the centre letters land first. */
const Slam = ({text, width = 0.95, fill = 'chrome', rows, ...p}) => (
  <Stage {...p} hit={4}>{({t, p: q, e, k}) => {
    const L = fit(text, {font, W: VW * width, H: VH * 0.94, minCap: 270, rows, leading: 1.07});
    const from = 1 + (1.1 + 1.7 * e) * k;
    const push = 1 + 0.045 * k * prog(t, 4, 90, (x) => Math.sqrt(x));
    const slab = Math.min(1, prog(t, 4, 6)) * L.cap * (0.018 + 0.03 * e * after(t, 5, 5));
    return (
      <div style={{position: 'absolute', transform: `scale(${push})`}}>
        {t >= 4 && [1, 0.5].map((d) => <Run key={d} L={L} fill={d === 1 ? 'dark' : 'graphite'} style={{transform: `translate(${slab * d * 0.55}px, ${slab * d}px)`}} />)}
        <Glyphs L={L} t={t} fill={fill} sweep={lerp(-0.15, 1.1, snapIn(t - 3, 60, 0)) + 0.12 * q} motion={(g, tt) => {
          const s = 1 + (from - 1) * strike(tt - Math.abs(g.u - 0.5) * 2.4, 3.4, 0.035 + 0.03 * e, 1.9);
          return {s, x: g.cx * (s - 1), y: g.cy * (s - 1), o: clamp(0.12 + tt * 0.28)};
        }} />
      </div>
    );
  }}</Stage>
);

/** Bigger than the frame. Punches in from the right, then a slow tracking shot reads it left to right. */
const Crop = ({text, width = 1.24, fill = 'white', ...p}) => (
  <Stage {...p} hit={5} shake={0.6}>{({t, D, e}) => {
    const L = fit(text, {font, W: VW * width, H: VH * 1.24, minCap: 330, leading: 1.06});
    const over = Math.max(0, (L.w - VW * 0.985) / 2);
    const bleed = L.h > VH ? (L.h - VH) * 0.18 : 0; // top is cut deeper than the bottom
    const pan = prog(t, 5, D, (x) => lerp(x, ease.inOut(x), 0.55));
    return <Glyphs L={L} t={t} fill={fill} motion={(g, tt) => {
      const s = strike(tt - g.u * 1.6, 4.4, 0.012 + 0.016 * e);
      return {x: lerp(over, -over, pan) + (over * 2 + 40) * 0 + s * VW * 1.25, y: -bleed, skew: -Math.max(0, tt < 5.5 ? (1 - s) * s * 46 : 0)};
    }} />;
  }}</Stage>
);

/** A wall of metal swings past the lens and stays at an angle. */
const Perspective = ({text, width = 1.0, fill = 'chrome', side = 1, tilt = 34, ...p}) => (
  <Stage {...p} hit={6} perspective="1500px">{({t, p: q, e}) => {
    const L = fit(text, {font, W: VW * width, H: VH * 0.86, minCap: 250});
    const s = strike(t, 6, 0.09, 2.2);
    const ry = side * (tilt - 9 * q + 62 * s);
    const depth = L.cap * 0.11;
    return (
      <div style={{position: 'absolute', transformStyle: 'preserve-3d', transform: `translate3d(${side * (-VW * 0.5 * s + 95 + 70 * q)}px,0,${-160 + 700 * s + 90 * q}px) rotateY(${ry}deg) rotateX(${-3 + 5 * q}deg)`}}>
        {Array.from({length: 7}, (_, i) => <Run key={i} L={L} fill={i === 0 ? 'dark' : i > 4 ? 'graphite' : 'dark'} style={{transform: `translateZ(${-depth * (1 - i / 7)}px)`}} />)}
        <Run L={L} fill={fill} sweep={lerp(1.15, -0.1, prog(t, 2, 70, ease.outQuint)) + 0.1 * q} />
      </div>
    );
  }}</Stage>
);

/** Opposing conveyor rows; the middle one brakes until the word sits dead centre. */
const Scroll = ({text, rows = 3, fill = 'white', angle = -5, gap = 0.34, ...p}) => (
  <Stage {...p} hit={8} shake={0.35}>{({t, D, e, k}) => {
    const cap = (VH * 1.2) / (rows * 1.1);
    const L = fit(text, {font, W: VW * 1.05, H: cap, rows: 1});
    const unit = L.w + L.size * gap;
    const pitch = Math.min(L.cap * 1.12, VH * 1.2 / rows);
    const count = Math.max(rows, 2 * Math.ceil(VH * 0.62 / pitch - 0.5) + 1);
    const copies = Math.ceil((VW * 1.3) / unit / 2) + 1;
    const mid = (count - 1) / 2;
    return (
      <div style={{position: 'absolute', transform: `rotate(${angle * (1 - 0.35 * prog(t, 0, D))}deg)`}}>
        {Array.from({length: count}, (_, r) => {
          const d = r - mid, dir = d % 2 === 0 ? 1 : -1, main = d === 0;
          const at = (tt) => { const run = 1 - snapIn(tt - Math.abs(d) * 1.2, 13, 0.004); return dir * (run * 2600 * (0.6 + 0.4 * e) * k + (tt - 8) * (main ? -0.55 : -2.6)) + (main ? 0 : unit * 0.5 * dir); };
          const x = at(t), v = Math.abs(x - at(t - 1));
          const wrap = ((x % unit) + unit) % unit;
          const near = wrap > unit / 2 ? wrap - unit : wrap;
          return Array.from({length: copies * 2 + 1}, (_, c) => c - copies).flatMap((c) => {
            const px = near + c * unit;
            if (Math.abs(px) - L.w / 2 > VW * 0.62) return [];
            const solo = main && c === 0;
            const f2 = main ? (solo ? fill : 'graphite') : 'outlineDim';
            return [<Run key={`${r}.${c}`} L={L} fill={f2} style={{transform: `translate(${px}px,${d * pitch}px) scaleX(${1 + Math.min(0.5, v / 900)})`}} />,
              v > 40 ? <Run key={`${r}.${c}g`} L={L} fill={f2} style={{opacity: 0.35, transform: `translate(${px + dir * v * 0.5}px,${d * pitch}px)`}} /> : null];
          });
        })}
      </div>
    );
  }}</Stage>
);

/** A slit of light tears open to full height; letters keep pulling taller and shorter, hung from alternate edges. */
const Stretch = ({text, width = 0.98, height = 0.94, fill = 'white', amount = 0.3, ...p}) => (
  <Stage {...p} hit={5}>{({t, D, e, k}) => {
    const L = fit(text, {font, W: VW * width, H: VH * height, minCap: 170, leading: 1.08});
    const rows = L.lines.length;
    const full = (VH * height - (rows - 1) * L.cap * 0.08) / rows / L.cap;
    return <Glyphs L={L} t={t} fill={fill} smear={0} motion={(g, tt) => {
      const d = Math.abs(g.u - 0.5) * 3;
      const o = snapIn(tt - 2.5 - d, 7, 0.16 * (0.5 + e));
      const wave = 0.5 - 0.5 * Math.cos(prog(tt, 9 + g.u * 5, Math.max(30, D) + g.u * 5) * Math.PI * 2 * Math.max(1, Math.round(D / 60)));
      const sy = full * lerp(0.012, 1 - amount * k * wave, o);
      const up = g.k % 2 === 0;
      const y0 = (g.row - (rows - 1) / 2) * (full * L.cap + L.cap * 0.08) - g.cy;
      const slack = (full * L.cap - sy * L.cap) / 2 * clamp(o);
      return {sy, sx: lerp(1.25, 1, clamp(tt / 3)), y: y0 + (up ? -slack : slack), o: clamp(tt + 0.4)};
    }} />;
  }}</Stage>
);

const V = {slam: Slam, crop: Crop, perspective: Perspective, scroll: Scroll, stretch: Stretch};
export const MassiveTypography = ({variant = 'slam', ...p}) => { const X = V[variant] ?? Slam; return <X {...p} />; };
