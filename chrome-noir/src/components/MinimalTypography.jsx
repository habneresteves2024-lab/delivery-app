import React from 'react';
import {config} from '../data/configuration.js';
import {clamp, prog, ease} from '../lib/math.js';
import {fit, snapIn, step} from './typeStyles.js';
import {Glyphs, Stage} from './TypeKit.jsx';

const VW = config.video.width, VH = config.video.height, C = config.colors;
const {text: sans, condensed} = config.fonts;
const Rule = ({x = 0, y = 0, w, h = 2, c = C.chrome, o = 1, t = 1, origin = 'left', v}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, height: h, background: c, opacity: o, transform: v ? `scaleY(${t})` : `scaleX(${t})`, transformOrigin: v ? 'top' : origin}} />
);

/** A hairline is ruled; the word stands up out of it. */
const Line = ({text, fill = 'white', accent = 'red', size = 92, ...p}) => (
  <Stage {...p}>{({t, D, k}) => {
    const L = fit(text, {font: sans, weight: 800, W: VW * 0.6, H: VH * 0.3, maxSize: size, tracking: 0.3, minCap: 40, leading: 1.6});
    const pad = L.cap * 0.55, W = L.w + L.size * 1.6;
    const y = L.h / 2 + pad;
    const go = prog(t, D - 9, D - 1, ease.inQuint);
    return (
      <>
        <Rule x={-W / 2} y={y} w={W} t={snapIn(t, 12, 0.02) * (1 + 0.05 * k * prog(t, 10, D))} o={0.8} />
        <Rule x={-W / 2} y={y - 1} w={W * 0.07} h={4} c={C[accent] ?? accent} t={snapIn(t - 5, 9)} />
        <div style={{position: 'absolute', left: -VW / 2, width: VW, top: -L.h / 2 - pad, height: L.h + 2 * pad, overflow: 'hidden'}}>
          <div style={{position: 'absolute', left: VW / 2, top: L.h / 2 + pad}}>
            <Glyphs L={L} t={t} fill={fill} smear={0} motion={(g, tt) => ({y: (1 - snapIn(tt - 4 - step(g.k, g.n, 0.9, 7), 9, 0.04)) * (L.h + pad * 1.4) + (p.exit === 'cut' || !p.exit ? 0 : go * 0), x: (g.u - 0.5) * 34 * k * prog(tt, 6, D)})} />
          </div>
        </div>
      </>
    );
  }}</Stage>
);

/** Small caption locked in a corner bracket. x/y are the bracket corner. */
const Corner = ({text, fill = 'light', x = 6.5, y = 90, size = 74, accent = 'red', ...p}) => {
  const h = x > 50 ? -1 : 1, v = y > 50 ? -1 : 1;
  return (
    <Stage {...p} x={x} y={y}>{({t, D, k}) => {
      const L = fit(text, {font: condensed, W: VW * 0.42, H: VH * 0.24, maxSize: size, tracking: 0.12, minCap: 34, leading: 1.35});
      const g0 = 30, a = snapIn(t, 10, 0.03), dr = 1 + 0.35 * k * prog(t, 8, D);
      const ox = h * (g0 + L.w / 2), oy = v * (g0 + L.h / 2);
      return (
        <>
          <Rule x={h > 0 ? 0 : -(L.w * 0.5)} w={L.w * 0.5} t={a * dr} origin={h > 0 ? 'left' : 'right'} o={0.7} />
          <div style={{position: 'absolute', left: h > 0 ? 0 : -2, top: v > 0 ? 0 : -(L.h + g0), width: 2, height: L.h + g0, background: C.chrome, opacity: 0.7, transform: `scaleY(${a})`, transformOrigin: v > 0 ? 'top' : 'bottom'}} />
          <div style={{position: 'absolute', left: -5, top: -5, width: 10, height: 10, background: C[accent] ?? accent, transform: `scale(${snapIn(t - 2, 7, 0.3)})`}} />
          <div style={{position: 'absolute', left: ox, top: oy}}>
            <Glyphs L={L} t={t} fill={fill} smear={0} motion={(g, tt) => { const s = snapIn(tt - 3 - step(g.k, g.n, 0.8, 7), 8, 0.02); return {x: -h * (1 - s) * 60 + h * 10 * prog(tt, 8, D), o: clamp(s * 1.6 - 0.5)}; }} />
          </div>
        </>
      );
    }}</Stage>
  );
};

/** Spine text: reads top to bottom beside a full-height rule. */
const Vertical = ({text, fill = 'white', x = 88, size = 118, accent = 'red', ...p}) => (
  <Stage {...p} x={x}>{({t, D, k}) => {
    const L = fit(text, {font: condensed, W: VH * 0.74, H: VW * 0.2, maxSize: size, tracking: 0.22, rows: 1});
    const a = prog(t, 0, 14, ease.outExpo), off = L.cap / 2 + 34;
    return (
      <>
        <Rule v x={-off} y={-VH * 0.6} w={2} h={VH * 1.2} t={a} o={0.55} />
        <div style={{position: 'absolute', left: -off - 2, top: -L.w / 2 + (L.w - 90) * prog(t, 4, D, ease.inOut), width: 6, height: 90, background: C[accent] ?? accent, transform: `scaleY(${snapIn(t - 4, 9)})`}} />
        <div style={{position: 'absolute', transform: 'rotate(90deg)'}}>
          <div style={{position: 'absolute', left: -VH, width: 2 * VH, top: -L.cap * 0.62, height: L.cap * 1.24, overflow: 'hidden'}}>
            <div style={{position: 'absolute', left: VH, top: L.cap * 0.62}}>
              <Glyphs L={L} t={t} fill={fill} smear={0} motion={(g, tt) => ({y: (1 - snapIn(tt - 3 - step(g.k, g.n, 1.1, 9), 9, 0.02)) * L.cap * 1.4, x: (g.u - 0.5) * 30 * k * prog(tt, 8, D)})} />
            </div>
          </div>
        </div>
      </>
    );
  }}</Stage>
);

/** Barely there. Thin letters surface from the middle outwards while the line slowly closes. */
const Whisper = ({text, fill = 'light', size = 58, tracking = 1.05, ...p}) => (
  <Stage {...p}>{({t, D, k}) => {
    const L = fit(text, {font: sans, weight: 300, W: VW * 0.72, H: VH * 0.3, maxSize: size, tracking, minCap: 26, leading: 2.4});
    return <Glyphs L={L} t={t} fill={fill} smear={0} motion={(g, tt) => {
      const s = prog(tt - Math.abs(g.u - 0.5) * 12, 0, 12, ease.outQuint);
      const close = 1.07 - 0.13 * k * prog(tt, 0, Math.max(D, 45), ease.outQuint) - 0.02 * prog(tt, 0, D);
      return {x: g.cx * (close - 1), y: (1 - s) * (g.k % 2 ? 26 : -26), sy: 1 + (1 - s) * 1.6, o: s * 0.92};
    }} />;
  }}</Stage>
);

const V = {line: Line, corner: Corner, vertical: Vertical, whisper: Whisper};
export const MinimalTypography = ({variant = 'line', ...p}) => { const X = V[variant] ?? Line; return <X {...p} />; };
