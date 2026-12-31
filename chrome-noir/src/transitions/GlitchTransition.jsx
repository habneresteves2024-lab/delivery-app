import React from 'react';
import {config} from '../data/configuration.js';
import {C, HIDE, Svg, bell, ease, mix, pathOf, prog, rnd} from './kit.jsx';

const rect = (y0, y1, W) => [[0, y0 - 0.5], [W, y0 - 0.5], [W, y1 + 0.5], [0, y1 + 0.5]];

/** Tape damage. Uneven bands lose sync, jump to the next scene one by one, most of them on the hit, then lock. Moves on twos. */
const compute = ({p, q1, q2, frame, half, W, H, k: k0, seed, uid, props}) => {
  const k = k0 * config.intensity.glitch;
  const {bands = 13, tear = 1} = props;
  const cuts = [0];
  for (let i = 0; i < bands; i++) cuts.push(cuts[i] + Math.pow(rnd(`${seed}h${i}`, 0.12, 1), 2.4));
  const total = cuts[bands];
  const hold = Math.floor((frame - half) / 2);
  const amp = (p < 0.5 ? 0.1 * prog(q1, 0.08, 0.2) + 0.9 * prog(q1, 0.55, 1, ease.inQuint) : Math.pow(1 - prog(q2, 0, 0.78), 1.8)) * k;
  const g = {a0: [], a1: [], b0: [], b1: []}, bars = [];
  for (let i = 0; i < bands; i++) {
    const y0 = (cuts[i] / total) * H, y1 = (cuts[i + 1] / total) * H, r = rnd(`${seed}t${i}`);
    const t = r < 0.24 ? 0.3 + r * 0.7 : r < 0.82 ? 0.5 : 0.5 + (r - 0.8) * 1.0;
    const side = p >= t ? 'b' : 'a';
    const moved = rnd(`${seed}m${i}-${hold}`) < 0.62 * Math.min(1, amp * 1.6);
    g[side + 0].push(rect(y0, y1, W));
    if (moved) g[side + 1].push(rect(y0, y1, W));
    if (rnd(`${seed}b${i}-${hold}`) < amp * 0.34) bars.push({y: rnd(`${seed}y${i}-${hold}`, y0, y1), h: rnd(`${seed}bh${i}`, 2, 20), x: rnd(`${seed}x${i}-${hold}`, -0.1, 0.8) * W, w: rnd(`${seed}w${i}-${hold}`, 0.12, 0.6) * W, red: rnd(`${seed}c${i}`) < 0.4});
  }
  const jump = (s) => rnd(`${seed}${s}${hold}`, 0.35, 1) * (rnd(`${seed}${s}s${hold}`) < 0.5 ? -1 : 1) * amp * tear * W * 0.24;
  const cp = (list, tx) => (list.length ? {outer: {}, inner: {clipPath: pathOf(list), transform: `translateX(${tx}px)`}} : {outer: HIDE});
  const split = Math.round(bell(p, 0.5, 0.35, 0.36) * 22 * k * config.intensity.aberration);
  return {
    a: cp(g.a0, 0), b: cp(g.b0, 0),
    extra: [{of: 'a', key: 'tear', z: 3, ...cp(g.a1, jump('a'))}, {of: 'b', key: 'tear', z: 4, ...cp(g.b1, jump('b'))}],
    z: {a: 1, b: 2},
    stage: split > 0 ? {filter: `url(#${uid}rgb)`} : {},
    defs: (
      <filter id={`${uid}rgb`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        {/* only the red channel leaves a ghost: a classic RGB split would put cyan in a black/chrome/red film */}
        <feColorMatrix in="SourceGraphic" values="0.9 0 0 0 0  0.1 0 0 0 0  0.18 0 0 0 0  0 0 0 1 0" result="r" />
        <feOffset in="r" dx={split} result="right" />
        <feOffset in="r" dx={-Math.round(split / 3)} result="left" />
        <feBlend in="right" in2="left" mode="lighten" result="ghost" />
        <feBlend in="ghost" in2="SourceGraphic" mode="lighten" />
      </filter>
    ),
    overlay: (
      <Svg W={W} H={H}>
        {bars.map((b, i) => <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} fill={b.red ? C.red : i % 3 ? C.chrome : mix(C.black, C.graphite, 0.5)} />)}
      </Svg>
    ),
  };
};
export const glitchDisplacement = {compute, mounts: {a: 2, b: 2}, seconds: 0.53};
