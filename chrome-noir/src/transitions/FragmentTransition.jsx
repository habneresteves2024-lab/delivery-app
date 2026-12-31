import React from 'react';
import {config} from '../data/configuration.js';
import {ANTON, C, ChromeStops, HIDE, Svg, bell, clamp, ease, lerp, mix, pathOf, prog, rgba, rnd} from './kit.jsx';

const centroid = (pts) => pts.reduce((s, [x, y]) => [s[0] + x / pts.length, s[1] + y / pts.length], [0, 0]);
const points = (pts) => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

/**
 * Glass under a letterpress. Cracks creep out, chrome type strikes on the hit, picture and glyphs leave as shards.
 * Without `text` the glyphs are only debris, already flying on the hit: no foreign word may flash for a frame.
 */
const letterCompute = ({p, q1, q2, W, H, k, seed, uid, props}) => {
  const {text: word, x = 0.46, y = 0.52, rays = 11} = props;
  const O = [x * W, y * H], text = word || 'NOIR';
  const ang = Array.from({length: rays}, (_, i) => ((i + rnd(`${seed}a${i}`, -0.3, 0.3)) / rays) * Math.PI * 2);
  const R1 = ang.map((_, i) => rnd(`${seed}r${i}`, 210, 470));
  const at = (i, r) => { const j = ((i % rays) + rays) % rays; return [O[0] + Math.cos(ang[j]) * r, O[1] + Math.sin(ang[j]) * r]; };
  const cells = [];
  for (let i = 0; i < rays; i++) { cells.push([O, at(i, R1[i]), at(i + 1, R1[(i + 1) % rays])]); cells.push([at(i, R1[i]), at(i, 2600), at(i + 1, 2600), at(i + 1, R1[(i + 1) % rays])]); }
  const burst = prog(q2, 0.02, 0.9, ease.outQuint), shrink = 1 - 0.1 * prog(q2, 0, 0.12) - 0.9 * prog(q2, 0.12, 0.88, ease.inOut);
  const groups = [[], []];
  cells.forEach((c, i) => {
    const near = c.map(([px, py]) => [clamp(px, 0, W), clamp(py, 0, H)]), g = centroid(near);
    groups[(i + (i >> 1)) % 2].push(p < 0.5 ? c : c.map(([px, py]) => [lerp(g[0], px, shrink), lerp(g[1], py, shrink)]));
  });
  const jolt = 1 + 0.02 * k * prog(q1, 0.35, 0.5) + 0.02 * k * prog(q1, 0.7, 0.8);
  const layer = (g) => ({outer: q2 > 0.88 ? HIDE : {}, inner: p < 0.5
    ? {transform: `scale(${jolt})`, transformOrigin: `${O[0]}px ${O[1]}px`, ...(g ? {visibility: 'hidden'} : {})}
    : {clipPath: pathOf(groups[g]), transformOrigin: `${O[0]}px ${O[1]}px`, transform: g ? `rotate(${7 * burst * k}deg) scale(${jolt + 1.5 * burst})` : `rotate(${-5 * burst * k}deg) scale(${jolt + 0.62 * burst})`, filter: `brightness(${g ? 1.12 : 0.72})`}});
  // glyph debris
  const fs = Math.min((W * 0.86) / (text.length * 0.43), (H * 0.74) / ANTON.cap), x0 = W / 2, y0 = H / 2 + (fs * ANTON.cap) / 2;
  const tw = text.length * 0.43 * fs, cols = Math.max(6, Math.min(12, text.length * 2)), pieces = [];
  const jx = (c, r) => x0 - tw / 2 - fs * 0.15 + ((tw + fs * 0.3) * (c + (c > 0 && c < cols ? rnd(`${seed}jx${c}${r}`, -0.38, 0.38) : 0))) / cols;
  const jy = (c, r) => (r === 1 ? H / 2 + rnd(`${seed}jy${c}`, -0.22, 0.22) * fs : r === 0 ? y0 - fs * 1.05 : y0 + fs * 0.12);
  for (let c = 0; c < cols; c++) for (let r = 0; r < 2; r++) pieces.push([[jx(c, r), jy(c, r)], [jx(c + 1, r), jy(c + 1, r)], [jx(c + 1, r + 1), jy(c + 1, r + 1)], [jx(c, r + 1), jy(c, r + 1)]]);
  const fly = prog(q2, word ? 0.1 : -0.12, 1, ease.outQuint), gone = 1 - prog(q2, 0.5, 0.96, ease.inOut), strike = 1 + 0.5 * k * (1 - prog(p, 0.44, 0.5, ease.inQuint));
  return {
    a: layer(0), extra: [{of: 'a', key: 'shards', z: 3, ...layer(1)}],
    b: {outer: p < 0.5 ? HIDE : {}, inner: {transform: `scale(${1 + 0.18 * k * (1 - ease.outQuint(q2))})`}},
    z: {a: 2, b: 1},
    overlay: (
      <Svg W={W} H={H}>
        <defs>
          <linearGradient id={`${uid}g`} gradientUnits="userSpaceOnUse" x1={0} y1={y0 - fs * 0.9} x2={fs * 0.2} y2={y0}><ChromeStops red={0.6} /></linearGradient>
          {pieces.map((pc, i) => <clipPath key={i} id={`${uid}p${i}`}><polygon points={points(pc)} /></clipPath>)}
        </defs>
        {p < 0.5 && (
          <g fill="none">
            {ang.map((_, i) => {
              const t = prog(q1, 0.04 + 0.3 * rnd(`${seed}t${i}`), 0.95, ease.outQuint), m = at(i, R1[i] * Math.min(1, t * 2)), o = at(i, lerp(R1[i], 1500, clamp(t * 2 - 1)));
              return <g key={i} stroke={i % 5 === 2 ? C.red : C.chrome} strokeWidth="2.5"><polyline points={points([O, m, t > 0.5 ? o : m])} />{t > 0.6 && <line x1={at(i, R1[i])[0]} y1={at(i, R1[i])[1]} x2={at(i + 1, R1[(i + 1) % rays])[0]} y2={at(i + 1, R1[(i + 1) % rays])[1]} stroke={rgba(C.white, 0.6)} strokeWidth="1.5" />}</g>;
            })}
          </g>
        )}
        {p > (word ? 0.44 : 0.499) && q2 < 0.96 && pieces.map((pc, i) => {
          const g = centroid(pc), dx = g[0] - O[0], dy = g[1] - O[1], v = rnd(`${seed}v${i}`, 0.7, 2.1);
          const s = p < 0.5 ? strike : lerp(1, rnd(`${seed}s${i}`, 0.5, 2.1), fly) * gone;
          const T = p < 0.5 ? `translate(${x0} ${H / 2}) scale(${s}) translate(${-x0} ${-H / 2})` : `translate(${g[0] + dx * v * fly} ${g[1] + dy * v * 1.7 * fly + 90 * fly * fly}) rotate(${rnd(`${seed}q${i}`, -130, 130) * fly * k}) scale(${s}) translate(${-g[0]} ${-g[1]})`;
          return <g key={i} transform={T} opacity={p < 0.5 ? prog(p, 0.44, 0.48) : 1}><g clipPath={`url(#${uid}p${i})`}>
            <text x={x0 + 9} y={y0 + 9} fontSize={fs} textAnchor="middle" fill={C.black} style={{fontFamily: config.fonts.massive}}>{text}</text>
            <text x={x0} y={y0} fontSize={fs} textAnchor="middle" fill={`url(#${uid}g)`} style={{fontFamily: config.fonts.massive}}>{text}</text></g></g>;
        })}
      </Svg>
    ),
  };
};
export const letterFragment = {compute: letterCompute, mounts: {a: 2, b: 1}, seconds: 0.73};

/** Facets of a mechanical wall. Each triangle turns on its own axis; the wave starts in a corner and accelerates. */
const geoCompute = ({p, W, H, k, uid, props}) => {
  const {cols = 6, rows = 3, corner = 0} = props;
  const cw = W / cols, ch = H / rows, tiles = [];
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    const x = c * cw, y = r * ch, P = [[x, y], [x + cw, y], [x + cw, y + ch], [x, y + ch]];
    const pair = (c + r) % 2 ? [[P[0], P[1], P[2]], [P[0], P[2], P[3]]] : [[P[0], P[1], P[3]], [P[1], P[2], P[3]]];
    pair.forEach((t) => tiles.push({t, hyp: (c + r) % 2 ? [P[0], P[2]] : [P[1], P[3]]}));
  }
  const A = [], B = [], faces = [];
  tiles.forEach(({t, hyp}, i) => {
    const g = centroid(t), ox = corner % 2 ? W - g[0] : g[0], oy = corner > 1 ? H - g[1] : g[1];
    const o = clamp((ox / W) * 0.72 + (oy / H) * 0.28), mid = o < 0.5 ? 0.5 - 0.27 * Math.pow(1 - 2 * o, 0.8) : 0.5 + 0.24 * Math.pow(2 * o - 1, 1.25);
    const th = p < mid ? 0.1 * prog(p, mid - 0.2, mid - 0.09, ease.inOut) + 0.4 * prog(p, mid - 0.1, mid, ease.inQuint) : 0.5 + 0.5 * prog(p, mid, mid + 0.2, ease.outQuint);
    const cos = Math.cos(th * Math.PI), sin = Math.sin(th * Math.PI), w = Math.max(0.02, Math.abs(cos));
    const hx = hyp[1][0] - hyp[0][0], hy = hyp[1][1] - hyp[0][1], L = Math.hypot(hx, hy), nx = -hy / L, ny = hx / L;
    const still = th === 0 || th === 1;
    const map = ([px, py]) => {
      const dx = px - g[0], dy = py - g[1], n = dx * nx + dy * ny, a = (dx * hx + dy * hy) / L;
      const persp = 1 / (1 - ((n * sin * Math.sign(cos || 1)) / 900) * k), grow = still ? 1 + 1.2 / Math.max(1, Math.hypot(dx, dy)) : 1;
      return [g[0] + (nx * n * w + (hx / L) * a) * persp * grow, g[1] + (ny * n * w + (hy / L) * a) * persp * grow];
    };
    const q = t.map(map);
    (cos > 0 ? A : B).push(q);
    if (!still) faces.push({q, sin, cos, i, nx, ny});
  });
  return {
    a: A.length ? {outer: {}, inner: {clipPath: pathOf(A)}} : {outer: HIDE},
    b: B.length ? {outer: {}, inner: {clipPath: pathOf(B)}} : {outer: HIDE},
    z: {a: 2, b: 3},
    under: <div style={{position: 'absolute', inset: 0, background: `linear-gradient(115deg,${mix(C.black, C.deepRed, 0.55)},${C.black} 45%,${mix(C.black, C.graphite, 0.7)})`}} />,
    overlay: (
      <Svg W={W} H={H}>
        <defs>
          <linearGradient id={`${uid}t`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={C.white} /><stop offset="0.4" stopColor={mix(C.graphite, C.chrome, 0.6)} /><stop offset="0.62" stopColor={C.black} /><stop offset="1" stopColor={C.chrome} /></linearGradient>
        </defs>
        {faces.map(({q, sin, cos, i, nx, ny}) => {
          const d = 13 * sin;
          return (
            <g key={i}>
              {q.map((a, j) => { const b = q[(j + 1) % 3]; return <polygon key={j} points={points([a, b, [b[0] + nx * d, b[1] + ny * d], [a[0] + nx * d, a[1] + ny * d]])} fill={i % 9 === 4 ? C.red : `url(#${uid}t)`} opacity={sin} />; })}
              <polygon points={points(q)} fill={`url(#${uid}t)`} opacity={(cos > 0 ? 0.62 : 0.8) * Math.pow(sin, 1.5)} />
              <polygon points={points(q)} fill="none" stroke={rgba(C.white, 0.8 * sin)} strokeWidth="1.5" />
            </g>
          );
        })}
      </Svg>
    ),
  };
};
export const geometric = {compute: geoCompute, mounts: {a: 1, b: 1}, seconds: 0.87};
