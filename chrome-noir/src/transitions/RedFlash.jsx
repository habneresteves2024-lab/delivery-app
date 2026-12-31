import React from 'react';
import {config} from '../data/configuration.js';
import {C, Fill, HIDE, ease, lerp, prog, rgba} from './kit.jsx';

/** One exposure: the film overheats from a point, burns to red with the image as a black silhouette, then cools. Single pulse, never white. */
const compute = ({p, q1, q2, k, props}) => {
  const {x = 50, y = 46} = props;
  const f = Math.min(1, k * config.intensity.flash);
  const heat = p < 0.5 ? 0.16 * prog(q1, 0, 0.6, ease.inOut) + 0.84 * prog(q1, 0.4, 1, ease.inQuint) : 1 - prog(q2, 0, 0.9, ease.outQuint);
  const e = heat * f;
  const r = lerp(12, 150, p < 0.5 ? heat : 1);
  const expo = {filter: `brightness(${1 + 1.9 * e}) contrast(${1 + 0.9 * e}) grayscale(${Math.min(1, e * 1.5)})`};
  return {
    a: {outer: p < 0.5 ? {} : HIDE, inner: {transform: `scale(${1 + 0.05 * k * heat})`, ...expo}},
    b: {outer: p < 0.5 ? HIDE : {}, inner: {transform: `scale(${1 + 0.11 * k * (1 - ease.outQuint(q2))})`, ...expo}},
    z: {a: 1, b: 2}, blend: true,
    overlay: (
      <>
        {/* highlights take the red, blacks survive as silhouette */}
        <Fill style={{zIndex: 9, mixBlendMode: 'multiply', opacity: Math.min(1, e * 9), background: `radial-gradient(120% 120% at ${x}% ${y}%,${C.red},${C.red} 40%,${C.deepRed} 100%)`}} />
        <Fill style={{zIndex: 9, mixBlendMode: 'lighten', opacity: 0.86 * e, background: `radial-gradient(${r}% ${r * 1.25}% at ${x}% ${y}%,${rgba(C.red, 0.96)},${rgba(C.red, 0.74)} 34%,${rgba(C.deepRed, 0.55)} 70%,${rgba(C.deepRed, p < 0.5 ? 0 : 0.35)} 100%)`}} />
        {/* anamorphic core */}
        <Fill style={{zIndex: 9, mixBlendMode: 'screen', opacity: Math.pow(e, 1.6), background: `radial-gradient(${40 + 60 * heat}% ${1.2 + 5 * heat}% at ${x}% ${y}%,${rgba(C.white, 0.75)},${rgba(C.red, 0.7)} 45%,transparent 100%)`}} />
      </>
    ),
  };
};
export const redFlash = {compute, mounts: {a: 1, b: 1}, seconds: 0.6};
