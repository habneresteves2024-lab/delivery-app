import React from 'react';
import {C, Fill, clamp, ease, lerp, mix, poly, prog, rgba} from './kit.jsx';

const lines = (px, a, c) => `repeating-linear-gradient(90deg,${rgba(c, a)} 0 1px,transparent 1px ${px}px)`;

/** A blade of brushed steel shears the frame. The seam hides behind the metal; a thin razor follows it. */
const compute = ({p, q1, q2, W, H, k, props}) => {
  const {angle = 15, width = 0.27, direction = 1, red = 1} = props;
  const tan = Math.tan((angle * Math.PI) / 180);
  const reach = 0.5 * W + (tan * H) / 2 + W * width * 0.75;
  // peek, wait, shear through the centre at full speed, long exit
  const pre = 0.1 * prog(q1, 0, 0.45, ease.outQuint) + 0.9 * Math.pow(q1, 3.4);
  const u = p < 0.5 ? pre - 1 : ease.outQuint(q2);
  const cx = W / 2 + u * reach;
  const speed = clamp(p < 0.5 ? Math.pow(q1, 3) : Math.pow(1 - q2, 2.2));
  const bw = W * width * lerp(0.5, 1, speed);
  const top = cx + (tan * H) / 2, bot = cx - (tan * H) / 2;
  const flip = direction < 0 ? {transform: 'scaleX(-1)'} : undefined;
  const mx = (x) => (direction < 0 ? W - x : x);
  const shift = -u * 46;
  const razor = cx - bw * 0.5 - W * lerp(0.02, 0.13, prog(q2, 0, 0.6, ease.outQuint));
  const blade = {position: 'absolute', left: cx - bw / 2, width: bw, top: -4, height: H + 8, transform: `skewX(${-angle}deg)`};
  return {
    a: {outer: {clipPath: poly([[mx(top), -2], [mx(W + 2 + Math.max(0, top)), -2], [mx(W + 2 + Math.max(0, bot)), H + 2], [mx(bot), H + 2]])},
      inner: {transform: `scale(${1 + 0.05 * k * speed}) translateX(${direction * 26 * k * speed}px)`}},
    b: {outer: p < 0.12 && top < 0 ? {visibility: 'hidden'} : {}, inner: {transform: `scale(${1 + 0.1 * k * (1 - ease.outQuint(q2))})`, transformOrigin: `${direction > 0 ? 0 : 100}% 50%`}},
    z: {a: 2, b: 1},
    overlay: (
      <Fill style={flip}>
        {/* shadow thrown on both scenes */}
        <div style={{...blade, left: cx - bw * 1.35, width: bw * 2.7, background: `linear-gradient(90deg,transparent,${rgba(C.black, 0.9)} 34%,${rgba(C.black, 0.9)} 64%,transparent)`}} />
        <div style={{...blade, overflow: 'hidden', background: `linear-gradient(90deg,
          ${C.white} 0%,${C.chrome} 1.2%,${mix(C.graphite, C.chrome, 0.35)} 3%,${mix(C.black, C.graphite, 0.7)} 12%,
          ${mix(C.graphite, C.chrome, 0.5)} ${30 + shift * 0.3}%,${C.white} ${38 + shift * 0.3}%,${C.chrome} ${42 + shift * 0.3}%,${mix(C.graphite, C.chrome, 0.3)} ${49 + shift * 0.3}%,
          ${C.black} ${66 + shift * 0.2}%,${mix(C.black, C.deepRed, 0.75 * red)} ${76 + shift * 0.2}%,${mix(C.black, C.graphite, 0.8)} ${84 + shift * 0.1}%,
          ${mix(C.graphite, C.chrome, 0.8)} 95%,${C.black} 96%,${C.black} 97.4%,${C.white} 98%,${C.white} 100%)`}}>
          <Fill style={{backgroundImage: [lines(3, 0.16, C.black), lines(7, 0.13, C.white), lines(17, 0.3, C.black), lines(41, 0.22, C.white)].join(',')}} />
          <Fill style={{background: `linear-gradient(180deg,${rgba(C.black, 0.72)},transparent 32%,transparent 58%,${rgba(C.black, 0.82)})`}} />
          <Fill style={{background: `linear-gradient(${98}deg,transparent ${20 - shift}%,${rgba(C.white, 0.5)} ${30 - shift}%,transparent ${38 - shift}%)`}} />
        </div>
        {/* specular leading edge */}
        <div style={{...blade, left: cx + bw / 2 - 3, width: 5, background: `linear-gradient(180deg,${C.chrome},${C.white} 30%,${C.white} 62%,${red ? C.red : C.chrome})`}} />
        <div style={{...blade, left: cx + bw / 2, width: 70 + 160 * speed, background: `linear-gradient(90deg,${rgba(C.white, 0.34 * speed)},transparent)`}} />
        {/* the razor that follows */}
        <div style={{...blade, left: razor, width: 9, opacity: prog(q2, 0, 0.1) * (1 - prog(q2, 0.75, 1)), background: `linear-gradient(90deg,${C.graphite},${C.white} 50%,${C.black})`}} />
      </Fill>
    ),
  };
};
export const chromeWipe = {compute, mounts: {a: 1, b: 1}, seconds: 0.73};
