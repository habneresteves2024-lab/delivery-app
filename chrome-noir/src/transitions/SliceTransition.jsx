import React from 'react';
import {C, Svg, ease, lerp, mix, pathOf, prog, rgba} from './kit.jsx';

/** Five steel slabs. Hairline cuts are scored first, slabs lean the wrong way, then leave in alternating directions. */
const compute = ({p, q1, q2, W, H, k, uid, props}) => {
  const {cuts = [0.17, 0.36, 0.61, 0.79], slope = 0.035} = props;
  const s = (slope * W) / 2, edges = [-s * 2 / H - 0.02, ...cuts, 1.02 + (s * 2) / H].map((c) => c * H);
  const slab = (i) => [[-2, edges[i] + s], [W + 2, edges[i] - s], [W + 2, edges[i + 1] - s], [-2, edges[i + 1] + s]];
  const lean = 16 * k * prog(q1, 0.3, 0.75, ease.inOut);
  const go = p < 0.5 ? 0.3 * prog(q1, 0.72, 1, ease.inQuint) : 0.3 + 0.7 * prog(q2, 0, 0.86, ease.outQuint);
  const d = (dir) => dir * (go * W * 1.06 - lean * (1 - Math.min(1, go * 6)));
  const shift = [d(-1), d(1)], dy = [-s * 2 / W * shift[0], -s * 2 / W * shift[1]];
  const grp = [[], []];
  for (let i = 0; i < edges.length - 1; i++) grp[i % 2].push(i);
  const layer = (g) => ({outer: {}, inner: {clipPath: pathOf(grp[g].map(slab)), transform: `translate(${shift[g]}px,${dy[g]}px)`}});
  const reveal = prog(q2, 0, 1, ease.outQuint);
  const rim = prog(q1, 0.7, 1);
  return {
    a: {...layer(0)},
    b: {outer: {visibility: q1 < 0.3 ? 'hidden' : 'visible'}, inner: {transform: `scale(${1 + 0.14 * k * (1 - reveal)})`, filter: q2 < 0.9 ? `brightness(${lerp(0.45, 1, prog(q2, 0, 0.9, ease.outQuint))})` : 'none'}},
    extra: [{of: 'a', key: 'odd', z: 3, ...layer(1)}],
    z: {a: 2, b: 1},
    overlay: (
      <Svg W={W} H={H}>
        <defs>
          <linearGradient id={`${uid}e`} x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor={mix(C.graphite, C.chrome, 0.4)} /><stop offset="0.4" stopColor={C.white} /><stop offset="0.75" stopColor={C.chrome} /><stop offset="1" stopColor={C.graphite} /></linearGradient>
          <linearGradient id={`${uid}s`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={C.black} stopOpacity="0.85" /><stop offset="1" stopColor={C.black} stopOpacity="0" /></linearGradient>
          <linearGradient id={`${uid}v`} x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor={C.white} stopOpacity="0" /><stop offset="0.5" stopColor={C.white} stopOpacity="0.22" /><stop offset="1" stopColor={C.white} stopOpacity="0" /></linearGradient>
        </defs>
        {[0, 1].map((g) => (
          <g key={g} transform={`translate(${shift[g]} ${dy[g]})`} opacity={rim}>
            {grp[g].map((i) => {
              const [a, b, c, e] = slab(i), end = g ? -2 : W + 2, inward = g ? -1 : 1;
              return (
                <g key={i}>
                  {/* thickness of the slab, travelling with it */}
                  <polygon points={[e, c, [c[0], c[1] + 11], [e[0], e[1] + 11]].join(' ')} fill={`url(#${uid}e)`} />
                  <polygon points={[[e[0], e[1] + 11], [c[0], c[1] + 11], [c[0], c[1] + 52], [e[0], e[1] + 52]].join(' ')} fill={`url(#${uid}s)`} opacity="0.8" />
                  <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={rgba(C.white, 0.75)} strokeWidth="2" />
                  <polygon points={[[end, g ? a[1] : b[1]], [end + inward * 26, (g ? a[1] : b[1]) + 14], [end + inward * 26, (g ? e[1] : c[1]) + 14], [end, g ? e[1] : c[1]]].join(' ')} fill={i === 2 ? C.red : mix(C.graphite, C.chrome, 0.55)} />
                </g>
              );
            })}
          </g>
        ))}
        {/* scoring */}
        {cuts.map((c, i) => {
          const t = prog(q1, i * 0.09, 0.42 + i * 0.09, ease.inOut), y = c * H, l = i % 2, X0 = l ? W : 0, X1 = l ? W * (1 - t) : W * t;
          const Y = (x) => y + s - (x / W) * 2 * s;
          return <g key={i} opacity={1 - prog(q1, 0.82, 1)}><line x1={X0} y1={Y(X0)} x2={X1} y2={Y(X1)} stroke={C.black} strokeWidth="5" /><line x1={X0} y1={Y(X0)} x2={X1} y2={Y(X1)} stroke={i === 1 ? C.red : C.white} strokeWidth="2" /><circle cx={X1} cy={Y(X1)} r={t > 0 && t < 1 ? 5 : 0} fill={C.white} /></g>;
        })}
      </Svg>
    ),
  };
};
export const horizontalSlice = {compute, mounts: {a: 2, b: 1}, seconds: 0.67};
