import React from 'react';
import {Easing} from 'remotion';
import {config} from '../data/configuration.js';
import {ANTON, C, ChromeStops, HIDE, Svg, bell, ease, lerp, prog, rgba} from './kit.jsx';

const iris = (r, a, n) => Array.from({length: n}, (_, i) => { const t = a + (i / n) * Math.PI * 2; return [Math.cos(t) * r, Math.sin(t) * r]; });

/**
 * A chrome-edged letter turns to face the camera like a door, holds, and the camera goes through the stroke.
 * shape: 'letter' (any glyph) or 'iris' (seven steel blades).
 */
const compute = ({p, q1, q2, W, H, k, uid, props}) => {
  const {letter = 'N', shape = 'letter', blades = 7} = props;
  const base = (H * 0.66) / ANTON.cap;
  const turn = prog(q1, 0, 0.62, ease.inOut), dip = prog(q1, 0.62, 0.92, ease.inOut);
  const size = p < 0.5 ? base * (1 - 0.09 * dip) * (1 + 0.42 * prog(q1, 0.9, 1, ease.inExpo)) : base * 1.55 * Math.exp(3.2 * prog(q2, 0, 0.8, Easing.bezier(0.35, 0.45, 0.45, 1)));
  const s = size / 100, rot = p < 0.5 ? lerp(-9, 0, turn) * k : 5 * k * prog(q2, 0.1, 0.8, ease.inQuint);
  const cover = prog(q2, 0.28, 0.64, ease.inOut);
  const tf = `translate(${W / 2} ${H / 2}) rotate(${rot}) scale(${s * Math.max(0.012, turn)} ${s})`;
  const text = {x: 0, y: 100 * ANTON.cap / 2, fontSize: 100, textAnchor: 'middle', style: {fontFamily: config.fonts.massive}};
  const R = p < 0.5 ? lerp(0, 270, turn) * (1 - 0.12 * dip) * (1 + 0.5 * prog(q1, 0.9, 1, ease.inExpo)) : lerp(440, W * 0.7, prog(q2, 0, 0.8, ease.outQuint));
  const irisPts = iris(R, lerp(-1.1, 0.5, p < 0.5 ? turn * 0.6 : 0.6 + 0.4 * ease.outQuint(q2)), blades);
  const isIris = shape === 'iris', open = q2 >= 0.8;
  const line = p < 0.5 ? 1 : 1 - prog(q2, 0.45, 0.8);
  const push = prog(p, 0, 1, ease.inOut);
  return {
    a: {outer: open ? HIDE : {}, inner: {transform: `scale(${1 + 0.1 * k * push})`, filter: `brightness(${1 - 0.5 * prog(p, 0, 0.4, ease.inOut)})`}},
    b: {outer: open ? {} : {clipPath: `url(#${uid}m)`}, inner: {transform: `scale(${1 + 0.16 * k * (1 - prog(p, 0.2, 1, ease.outQuint))})`}},
    z: {a: 1, b: 2},
    defs: (
      <clipPath id={`${uid}m`} clipPathUnits="userSpaceOnUse">
        {isIris ? <polygon points={irisPts.map(([x, y]) => [x + W / 2, y + H / 2]).join(' ')} /> : <text {...text} transform={tf}>{letter}</text>}
        {cover > 0 && <polygon points={iris(W * 0.82 * cover, -0.5, 4).map(([x, y]) => [x + W / 2, y + H / 2]).join(' ')} />}
      </clipPath>
    ),
    overlay: line > 0 && (
      <Svg W={W} H={H} style={{opacity: line * prog(q1, 0, 0.15)}}>
        <defs><linearGradient id={`${uid}g`} x1="0" x2="0.35" y1="0" y2="1"><ChromeStops red={1} /></linearGradient></defs>
        {isIris ? irisPts.map(([x, y], i) => {
          const [nx, ny] = irisPts[(i + 1) % blades], ex = nx - x, ey = ny - y, L = Math.hypot(ex, ey) || 1, far = W * 1.3;
          return <g key={i} transform={`translate(${W / 2} ${H / 2})`}><line x1={x} y1={y} x2={x + (ex / L) * far} y2={y + (ey / L) * far} stroke={rgba(C.black, 0.8)} strokeWidth="16" /><line x1={x} y1={y} x2={x + (ex / L) * far} y2={y + (ey / L) * far} stroke={i === 2 ? C.red : C.chrome} strokeWidth="3" /></g>;
        }) : (
          <>
            <text {...text} transform={tf} fill="none" stroke={rgba(C.black, 0.9)} strokeWidth={3 / Math.sqrt(s / 8)} vectorEffect="none">{letter}</text>
            <text {...text} transform={tf} fill="none" stroke={`url(#${uid}g)`} strokeWidth={1.5 / Math.sqrt(s / 8)}>{letter}</text>
          </>
        )}
        <rect x="0" y={H / 2 - 1.5} width={W} height="3" fill={C.red} opacity={0.9 * bell(p, 0.5, 0.06, 0.2)} />
      </Svg>
    ),
  };
};
export const maskReveal = {compute, mounts: {a: 1, b: 1}, seconds: 0.87};
