import React from 'react';
import {C, HIDE, Svg, bell, clamp, ease, lerp, mix, prog, rgba, rnd} from './kit.jsx';

/** A dive. The next scene is a lit doorway at the vanishing point; the camera falls through it, past chrome frames. */
const compute = ({p, q1, q2, W, H, k, seed, uid, props}) => {
  const {x = 0.64, y = 0.4, tilt = -7} = props;
  const sB = p < 0.5
    ? 0.09 * prog(q1, 0, 0.55, ease.inOut) + 0.47 * Math.pow(q1, 4.2)
    : 0.56 + 0.44 * prog(q2, 0, 0.62, ease.outExpo) + 0.035 * k * bell(q2, 0.4, 0.4, 0.55);
  const open = clamp(p < 0.5 ? sB : prog(q2, 0, 0.62, ease.outExpo));
  const vx = lerp(x, 0.5, p < 0.5 ? 0.35 * Math.pow(q1, 3) : lerp(0.35, 1, open)) * W, vy = lerp(y, 0.5, p < 0.5 ? 0.35 * Math.pow(q1, 3) : lerp(0.35, 1, open)) * H;
  const rot = tilt * k * (p < 0.5 ? Math.pow(q1, 2) : 1 - open);
  const sA = p < 0.5 ? 1 + 0.06 * prog(q1, 0, 0.5, ease.inOut) + 1.5 * Math.pow(q1, 4) : 2.56 + 5 * ease.outQuint(q2);
  const rush = bell(p, 0.5, 0.32, 0.3);
  const hold = sB >= 1 && rot === 0;
  const frames = [1.0, 1.22, 1.62, 2.4];
  const cx = W / 2, cy = H / 2;
  return {
    a: {outer: hold ? HIDE : {}, inner: {transform: `rotate(${rot * 0.6}deg) scale(${sA})`, transformOrigin: `${x * 100}% ${y * 100}%`, filter: rush > 0.02 ? `brightness(${1 - 0.55 * rush})${rush > 0.3 ? ` blur(${(5 * k * rush).toFixed(1)}px)` : ''}` : 'none'}},
    b: {outer: {}, inner: sB < 0.004 ? HIDE : {transform: `translate(${vx - cx}px,${vy - cy}px) rotate(${rot}deg) scale(${sB})`, filter: 'none'}},
    z: {a: 1, b: 2},
    overlay: (
      <Svg W={W} H={H}>
        <defs>
          <linearGradient id={`${uid}f`} x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor={C.white} /><stop offset="0.28" stopColor={mix(C.graphite, C.chrome, 0.6)} /><stop offset="0.5" stopColor={C.black} /><stop offset="0.72" stopColor={C.chrome} /><stop offset="1" stopColor={mix(C.black, C.deepRed, 0.8)} /></linearGradient>
        </defs>
        <g opacity={rush}>
          {Array.from({length: 46}, (_, i) => {
            const a = rnd(`${seed}a${i}`, 0, Math.PI * 2), r0 = rnd(`${seed}r${i}`, 260, 900) * (0.5 + sB), len = rnd(`${seed}l${i}`, 160, 760) * rush, w = rnd(`${seed}w${i}`, 1, 5);
            return <line key={i} x1={vx + Math.cos(a) * r0} y1={vy + Math.sin(a) * r0} x2={vx + Math.cos(a) * (r0 + len)} y2={vy + Math.sin(a) * (r0 + len)} stroke={i % 7 ? rgba(C.chrome, 0.55) : C.red} strokeWidth={w} />;
          })}
        </g>
        {sB > 0.004 && open < 0.999 && frames.map((m, i) => {
          const s = sB * (1 + (m - 1) * (1 + 1.6 * rush)), t = i ? 5 - i : 9;
          return (
            <g key={i} transform={`translate(${vx} ${vy}) rotate(${rot * (1 + i * 0.35)}) scale(${s})`} opacity={i ? 0.9 * prog(p, 0.12 + 0.07 * i, 0.4) : 1}>
              <rect x={-cx - t / s / 2} y={-cy - t / s / 2} width={W + t / s} height={H + t / s} fill="none" stroke={i === 2 ? C.red : `url(#${uid}f)`} strokeWidth={t / s + (i ? 0 : 7)} />
            </g>
          );
        })}
      </Svg>
    ),
  };
};
export const directionalZoom = {compute, mounts: {a: 1, b: 1}, seconds: 0.6};
