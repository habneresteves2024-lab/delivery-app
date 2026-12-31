import React from 'react';
import {config} from '../data/configuration.js';
import {ANTON, C, ChromeStops, HIDE, Svg, bell, ease, lerp, prog, rgba, rnd} from './kit.jsx';

/** Two frame-high words are driven into each other. They meet on the hit, deform, and recoil carrying the old scene away. */
const compute = ({p, q1, q2, W, H, k, seed, uid, props}) => {
  const {left = 'CHROME', right = 'NOIR', seam = 0.5} = props;
  const X = seam * W, far = W * 0.62;
  const gap = p < 0.5
    ? far * (1 - 0.13 * prog(q1, 0, 0.4, ease.outQuint) - 0.87 * Math.pow(q1, 4))
    : far * 1.35 * prog(q2, 0.1, 0.88, ease.inOut);
  const squash = 1 - 0.17 * k * bell(p, 0.5, 0.015, 0.14);
  const fs = (H * 1.1) / ANTON.cap, base = H * 1.05, bear = ANTON.bearing * fs;
  const hit = bell(p, 0.5, 0.02, 0.24);
  const kick = p >= 0.5 ? Math.pow(1 - q2, 4) * 16 * k * (Math.floor(q2 * 24) % 2 ? -1 : 1) : 0;
  const mass = (dir, txt, fill) => (
    <g transform={`translate(${X + dir * gap} 0) scale(${squash} ${2 - squash > 1 ? 1 + (1 - squash) * 0.35 : 1})`}>
      {[34, 22, 11].map((d, i) => <text key={d} x={dir > 0 ? -bear + d : bear + d} y={base + d * 0.5} textAnchor={dir > 0 ? 'start' : 'end'} fontSize={fs} fill={[C.black, C.black, C.graphite][i]} style={{fontFamily: config.fonts.massive}}>{txt}</text>)}
      <text x={dir > 0 ? -bear : bear} y={base} textAnchor={dir > 0 ? 'start' : 'end'} fontSize={fs} fill={fill} stroke={rgba(C.white, 0.55)} strokeWidth="2" style={{fontFamily: config.fonts.massive}}>{txt}</text>
    </g>
  );
  const l = X - gap, r = X + gap, done = l <= 0 && r >= W;
  return {
    a: {outer: p >= 0.5 && done ? HIDE : {}, inner: {transform: `scale(${1 + 0.07 * k * (p < 0.5 ? Math.pow(q1, 3) : 1)}) translate(${kick}px,${-kick * 0.6}px)`, filter: p >= 0.5 ? 'brightness(0.55)' : 'none'}},
    b: {outer: p < 0.5 || gap <= 0 ? HIDE : done ? {} : {clipPath: `inset(0 ${Math.max(0, W - r)}px 0 ${Math.max(0, l)}px)`}, inner: {transform: `scale(${1 + 0.2 * k * (1 - prog(q2, 0.15, 1, ease.outQuint))})`}},
    z: {a: 1, b: 2},
    overlay: (
      <Svg W={W} H={H}>
        <defs>
          <linearGradient id={`${uid}l`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="160" y2={H}><ChromeStops red={0} /></linearGradient>
          <linearGradient id={`${uid}r`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={H}><stop offset="0" stopColor={C.deepRed} /><stop offset="0.3" stopColor={C.red} /><stop offset="0.5" stopColor={C.deepRed} /><stop offset="0.51" stopColor={C.black} /><stop offset="0.8" stopColor={C.deepRed} /><stop offset="1" stopColor={C.black} /></linearGradient>
          <radialGradient id={`${uid}h`}><stop offset="0" stopColor={C.white} stopOpacity="0.95" /><stop offset="0.18" stopColor={C.chrome} stopOpacity="0.6" /><stop offset="0.45" stopColor={C.red} stopOpacity="0.28" /><stop offset="1" stopColor={C.red} stopOpacity="0" /></radialGradient>
        </defs>
        <g transform={`translate(${kick} ${kick * 0.5})`}>
          {mass(-1, left, `url(#${uid}l)`)}
          {mass(1, right, `url(#${uid}r)`)}
        </g>
        {hit > 0 && <ellipse cx={X} cy={H / 2} rx={lerp(60, 330, hit)} ry={H * 0.75} fill={`url(#${uid}h)`} opacity={hit * config.intensity.flash} />}
        {p >= 0.5 && q2 < 0.8 && Array.from({length: 26}, (_, i) => {
          const a = rnd(`${seed}a${i}`, -1.1, 1.1) + (i % 2 ? Math.PI : 0), v = rnd(`${seed}v${i}`, 260, 1150) * ease.outExpo(q2 / 0.8), z = rnd(`${seed}z${i}`, 8, 42) * (1 - q2 / 0.8), y = H * rnd(`${seed}y${i}`, 0.1, 0.9);
          return <polygon key={i} transform={`translate(${X + Math.cos(a) * v} ${y + Math.sin(a) * v * 0.5}) rotate(${i * 47 + v * 0.4})`} points={`${-z},0 0,${-z * 0.35} ${z},${z * 0.2} ${-z * 0.2},${z * 0.4}`} fill={i % 5 === 0 ? C.red : i % 2 ? C.white : C.chrome} />;
        })}
      </Svg>
    ),
  };
};
export const typoCollision = {compute, mounts: {a: 1, b: 1}, seconds: 0.8};
