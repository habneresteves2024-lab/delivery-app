import React from 'react';
import {C, Fill, HIDE, bell, ease, lerp, mix, prog, rgba} from './kit.jsx';

/** The floor turns to polished chrome and reflects a scene that is not there yet; on the hit the reflection stands up. */
const compute = ({p, q1, q2, W, H, k, props}) => {
  const {level = 0.56} = props;
  const rise = 0.16 * prog(q1, 0, 0.5, ease.inOut) + 0.84 * Math.pow(prog(q1, 0.25, 1), 3);
  const h = p < 0.5 ? lerp(H, H * level, rise) : lerp(H * level, H, prog(q2, 0.1, 0.95, ease.inOut));
  const top = p < 0.5 ? h : lerp(H * level, 0, prog(q2, -0.05, 0.72, ease.outExpo));
  const lift = (1 - prog(q2, 0, 0.9, ease.outQuint));
  const glint = bell(p, 0.5, 0.3, 0.4);
  const gx = lerp(-0.2, 1.2, prog(p, 0.15, 0.85, ease.inOut)) * 100;
  const done = q2 >= 0.95;
  // Upright B is anchored to the horizon and slides down with it: b(y) sits at y + (h - H).
  const off = h - H;
  return {
    a: {outer: top < 0.5 ? HIDE : {clipPath: `inset(0 0 ${H - top}px 0)`}, inner: {transform: `translateY(${-(p < 0.5 ? (H - h) * 0.16 : H * (1 - level) * 0.16 + (H * level - top) * 0.55)}px) scale(${1 + 0.32 * (p < 0.5 ? rise : 1) * 1})`, transformOrigin: '50% 100%'}},
    b: {outer: p < 0.5 ? HIDE : {clipPath: `inset(${top}px 0 ${H - h}px 0)`}, inner: {transform: `translateY(${off * lift}px) scale(${1 + 0.9 * (1 - level) * lift})`, transformOrigin: '50% 100%'}},
    extra: [{of: 'b', key: 'mirror', z: 1, outer: done ? HIDE : {clipPath: `inset(${h}px 0 0 0)`}, inner: {transform: `translateY(${2 * h - H}px) scaleY(-1) scale(${1 + 0.04 * k})`, transformOrigin: '50% 50%', filter: `brightness(${0.62 + 0.3 * glint}) contrast(1.25)`}}],
    z: {a: 2, b: 3},
    overlay: (
      <>
        <Fill style={{clipPath: `inset(${h}px 0 0 0)`, background: `linear-gradient(180deg,${rgba(C.chrome, 0.26)} ${(h / H) * 100}%,${rgba(C.graphite, 0.12)} ${(h / H) * 100 + 9}%,${rgba(C.black, 0.78)} 100%)`}}>
          <Fill style={{backgroundImage: `repeating-linear-gradient(0deg,${rgba(C.white, 0.05)} 0 1px,transparent 1px 5px),repeating-linear-gradient(0deg,${rgba(C.black, 0.3)} 0 2px,transparent 2px 13px)`}} />
          <Fill style={{background: `linear-gradient(100deg,transparent ${gx - 16}%,${rgba(C.white, 0.22)} ${gx}%,transparent ${gx + 5}%)`}} />
        </Fill>
        <div style={{position: 'absolute', left: 0, width: W, top: top - 60, height: 60, opacity: p > 0.5 ? lift : 0, background: `linear-gradient(0deg,${rgba(C.red, 0.55)},transparent)`}} />
        <div style={{position: 'absolute', left: 0, width: W, top: h - 90, height: 90, opacity: 0.8 * glint, background: `linear-gradient(0deg,${rgba(C.white, 0.35)},transparent)`}} />
        <div style={{position: 'absolute', left: 0, width: W, top: h - 3, height: 6, opacity: Math.min(1, (H - h) / 24), background: `linear-gradient(90deg,${mix(C.graphite, C.chrome, 0.4)},${C.chrome} ${gx - 14}%,${C.white} ${gx - 3}%,${C.white} ${gx + 3}%,${C.chrome} ${gx + 12}%,${mix(C.graphite, C.chrome, 0.3)})`}} />
        <div style={{position: 'absolute', left: 0, width: W, top: h + 3, height: 14, background: `linear-gradient(180deg,${C.black},${rgba(C.black, 0)})`}} />
      </>
    ),
  };
};
export const reflectionWipe = {compute, mounts: {a: 1, b: 2}, seconds: 0.87};
