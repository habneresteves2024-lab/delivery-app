import React, {useId, useLayoutEffect, useRef} from 'react';
import {useCurrentFrame} from 'remotion';
import {config} from '../data/configuration.js';
import {energyAt, pulse} from '../audio/BeatTimeline.js';
import {clamp, ease, lerp, prog, rnd} from '../lib/math.js';
import {C, COL, GUT, H, HOT, M, W, beatClock, beatFrame, colR, colX, layer, mix, pad, rowY, span, tempoAt, tint} from './drawing.js';

const f1 = (n) => Math.round(n * 10) / 10;
const ink = C.chrome;
const HAIR = 1.25;
/* ---------- drafting primitives ---------- */
const Line = ({x1, y1, x2, y2, s, o = 0.4, w = HAIR, c = ink, dash}) => {
  if (s.a - s.b < 0.002) return null;
  const at = (t) => [f1(lerp(x1, x2, t)), f1(lerp(y1, y2, t))], a = at(s.b), b = at(s.a);
  return <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={c} strokeOpacity={o} strokeWidth={w} strokeDasharray={dash} />;
};
const Path = ({d, s, o = 0.4, w = HAIR, c = ink}) => {
  const v = s.a - s.b, full = v > 0.999;
  return v < 0.002 ? null : <path d={d} fill="none" stroke={c} strokeOpacity={o} strokeWidth={w} pathLength={1} strokeDasharray={full ? undefined : `${v} 2`} strokeDashoffset={full ? undefined : -s.b} />;
};
const Txt = ({x, y, o = 0.6, a = 'start', c = ink, rot, size = 16, children}) => o < 0.01 ? null : (
  <text x={x} y={y} fill={c} fillOpacity={o} fontFamily={config.fonts.tech} fontSize={size} letterSpacing="0.06em" textAnchor={a} transform={rot ? `rotate(${rot} ${x} ${y})` : undefined}>{children}</text>
);
const Tick = ({x, y, r = 9, o = 0.6}) => o < 0.01 ? null : <path d={`M${x - r} ${y}H${x + r}M${x} ${y - r}V${y + r}`} stroke={ink} strokeOpacity={o} strokeWidth={HAIR} fill="none" />;
/* Laser: hot 1.8 px core, narrow red body, faint falloff made of gradients (no filter). */
const FALL = [[0, 0], [0.22, 0.02], [0.36, 0.07], [0.44, 0.2], [0.485, 0.55], [0.5, 0.8], [0.515, 0.55], [0.56, 0.2], [0.64, 0.07], [0.78, 0.02], [1, 0]];
const LaserDefs = ({id}) => (
  <>
    <linearGradient id={`${id}-l`} x1="0" y1="0" x2="0" y2="1">{FALL.map(([o, a]) => <stop key={o} offset={o} stopColor={C.red} stopOpacity={a} />)}</linearGradient>
    <radialGradient id={`${id}-h`}><stop offset="0" stopColor={C.white} stopOpacity=".95" /><stop offset=".12" stopColor={HOT} stopOpacity=".7" /><stop offset=".3" stopColor={C.red} stopOpacity=".28" /><stop offset="1" stopColor={C.red} stopOpacity="0" /></radialGradient>
  </>
);
const Laser = ({id, x1, y1, x2, y2, s, o = 1, halo = 44, core = 1.8}) => {
  if (s.a - s.b < 0.002 || o < 0.01) return null;
  const L = Math.hypot(x2 - x1, y2 - y1), x = L * s.b, w = L * (s.a - s.b);
  return (
    <g transform={`translate(${f1(x1)} ${f1(y1)}) rotate(${(Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI})`} opacity={o}>
      <rect x={x} y={-halo / 2} width={w} height={halo} fill={`url(#${id}-l)`} />
      <rect x={x} y={-core / 2} width={w} height={core} fill={HOT} />
    </g>
  );
};
const Hot = ({id, x, y, r = 34, o = 1}) => o < 0.01 ? null : <circle cx={x} cy={y} r={r} fill={`url(#${id}-h)`} opacity={o} />;
const poly = (pts) => `M${pts.join('L')}Z`;

/* ---------- variants ---------- */
const V = {};

/* Optical bench: one beam reflected between the page margins at the true angle. `legs` = visible red lines. */
V.lasers = ({p, id, hit, legs = 5}) => {
  const T = M, B = H - M, dx = (COL + GUT) * (legs < 4 ? 6 : 4), ang = Math.atan2(B - T, dx), R = 118, plate = span(p, 0.1);
  const pts = Array.from({length: legs + 1}, (_, i) => [colX(legs < 4 ? 6 : 1) + (i - 1) * dx, i % 2 ? T : B]);
  const A = prog(p, 0, 0.34, ease.inOut) * legs, Z = prog(p, 0.74, 1, ease.inOut) * legs, inner = pts.slice(1, -1);
  return (
    <>
      <defs><LaserDefs id={id} />
        <pattern id={`${id}-p`} width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V10" stroke={ink} strokeOpacity=".45" strokeWidth="1.2" /></pattern></defs>
      <Line x1={0} y1={T} x2={W} y2={T} s={plate} o={0.28} /><Line x1={W} y1={B} x2={0} y2={B} s={plate} o={0.28} />
      {inner.map(([x, y], i) => {
        const on = clamp((A - i - 1) * 6 + 0.4) * clamp((i + 1 - Z) * 4), top = y === T, q = top ? 1 : -1, ax = Math.cos(ang) * R, ay = Math.sin(ang) * R * q;
        return on < 0.01 ? null : (
          <g key={i} opacity={on}>
            <rect x={x - 73} y={top ? T - 18 : B} width={146} height={18} fill={`url(#${id}-p)`} />
            <Line x1={x} y1={y} x2={x} y2={y + q * 176} s={{a: on, b: 0}} o={0.4} dash="14 6 3 6" />
            <path d={`M${f1(x - ax)} ${f1(y + ay)}A${R} ${R} 0 0 ${top ? 0 : 1} ${f1(x + ax)} ${f1(y + ay)}`} fill="none" stroke={ink} strokeOpacity=".5" strokeWidth={HAIR} />
            <Txt x={x + 14} y={y + q * 160 + 5} o={0.7}>{(90 - (ang * 180) / Math.PI).toFixed(1)}°</Txt>
          </g>
        );
      })}
      {pts.slice(1).map((q, i) => <Laser key={i} id={id} x1={pts[i][0]} y1={pts[i][1]} x2={q[0]} y2={q[1]} s={{a: clamp(A - i), b: clamp(Z - i)}} o={0.86 + 0.14 * hit} />)}
      {inner.map(([x, y], i) => <Hot key={i} id={id} x={x} y={y} r={30 + 16 * hit} o={A > i + 0.98 && Z < i + 1.02 ? 1 : 0} />)}
    </>
  );
};

/* Receding picture frames converging on an off-axis vanishing point; one is red, stepping inward on the beat. */
V.frames = ({p, clock, hit, cx = 66.7, cy = 44}) => {
  const vx = (cx / 100) * W, vy = (cy / 100) * H, N = 9, red = (((clock.n % N) + N) % N);
  return Array.from({length: N}, (_, i) => {
    const k = 0.715 ** (i - 0.35 * p) * (1 + 0.012 * hit), s = span(p, i / N), hot = i === red, o = 0.62 * (1 - i / (N * 1.35));
    const x0 = f1(lerp(vx, M / 2, k)), x1 = f1(lerp(vx, W - M / 2, k)), y0 = f1(lerp(vy, M / 2, k)), y1 = f1(lerp(vy, H - M / 2, k)), L = Math.min(46, (x1 - x0) * 0.08);
    return (
      <g key={i}>
        <Path d={i % 2 ? `M${x0} ${y0}H${x1}V${y1}H${x0}Z` : `M${x1} ${y1}H${x0}V${y0}H${x1}Z`} s={s} o={hot ? 0.95 : o * 0.6} c={hot ? C.red : ink} w={hot ? 2 : HAIR} />
        <path d={`M${x0} ${y0 + L}V${y0}H${x0 + L}M${x1 - L} ${y0}H${x1}V${y0 + L}M${x1} ${y1 - L}V${y1}H${x1 - L}M${x0 + L} ${y1}H${x0}V${y1 - L}`} fill="none" stroke={hot ? C.red : C.white} strokeOpacity={s.on * o * 1.2} strokeWidth={hot ? 3 : 2.4} />
      </g>
    );
  });
};

/* Instrument dial around an eclipsed disc; it advances one notch per beat. */
V.circles = ({p, clock, id, hit, cx = 50, cy = 50}) => {
  const x = (cx / 100) * W, y = (cy / 100) * H, e = span(p, 0).on, step = clock.n + ease.outExpo(clamp(clock.since / 9)), rim = 300 * lerp(0.96, 1, e);
  const ring = (r, n, len, o, w, rot, s) => { const u = (2 * Math.PI * r) / n;
    return <circle cx={x} cy={y} r={r} fill="none" stroke={ink} strokeOpacity={o * s.on} strokeWidth={len} strokeDasharray={`${w} ${u - w}`} transform={`rotate(${rot} ${x} ${y})`} />; };
  const arc = (r, a0, a1) => { const q = (a) => [f1(x + r * Math.cos((a * Math.PI) / 180)), f1(y + r * Math.sin((a * Math.PI) / 180))].join(' '); return `M${q(a0)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${q(a1)}`; };
  return (
    <>
      <defs><radialGradient id={`${id}-d`}><stop offset=".60" stopColor={C.black} stopOpacity=".5" /><stop offset=".94" stopColor={C.black} stopOpacity=".9" /><stop offset=".985" stopColor={C.graphite} /><stop offset="1" stopColor={ink} stopOpacity=".5" /></radialGradient>
        <linearGradient id={`${id}-m`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={C.white} /><stop offset=".3" stopColor={C.white} stopOpacity=".35" /><stop offset=".55" stopColor={C.white} stopOpacity="0" /><stop offset="1" stopColor={C.red} stopOpacity=".7" /></linearGradient></defs>
      <circle cx={x} cy={y} r={rim} fill={`url(#${id}-d)`} opacity={e} />
      <circle cx={x} cy={y} r={rim} fill="none" stroke={`url(#${id}-m)`} strokeWidth={2.2 + hit} opacity={e} />
      {ring(372, 180, 10, 0.36, 1.3, step * 2, span(p, 0.2))}{ring(379, 36, 24, 0.75, 1.6, step * 2, span(p, 0.2))}
      <Path d={arc(430, -90 + step * 4, 180 + step * 4)} s={span(p, 0.4)} o={0.5} />
      <Path d={arc(448, 20 - step * 7.5, 92 - step * 7.5)} s={span(p, 0.6)} o={1} c={C.red} w={4} />
      <Path d={arc(560, 100, 439)} s={span(p, 0.7)} o={0.3} />{ring(560, 12, 18, 0.7, 2, 0, span(p, 0.8))}
      <Path d={arc(800, 150, 390)} s={span(p, 1)} o={0.2} />
      {[-1, 1].map((d) => <Line key={d} x1={x + d * 312} y1={y} x2={d < 0 ? 0 : W} y2={y} s={span(p, 0.3)} o={0.32} dash="26 7 4 7" />)}
    </>
  );
};

/* The page grid itself: 12 columns by 8 rows; modules light with the beat. */
V.grid = ({p, t, clock}) => {
  const rh = (H - 2 * M) / 8, y = M, h = H - 2 * M;
  const lit = [0, 1, 2, 3, 4].map((k) => { const b = clock.n - (k >> 1); return {k, c: Math.floor(rnd(`g${b}-${k}`) * 12), r: Math.floor(rnd(`h${b}-${k}`) * 8), age: Math.max(0, t - beatFrame(b)) / 32}; });
  return (
    <>
      {Array.from({length: 12}, (_, i) => {
        const s = span(p, i / 11);
        return (
          <g key={i}>
            <rect x={colX(i)} y={y + h * s.b} width={COL} height={h * Math.max(0, s.a - s.b)} fill={ink} fillOpacity={0.026} />
            <Line x1={colX(i)} y1={0} x2={colX(i)} y2={H} s={s} o={0.22} /><Line x1={colR(i)} y1={H} x2={colR(i)} y2={0} s={s} o={0.22} />
            <Txt x={colX(i) + 10} y={M - 16} o={0.55 * s.on}>{pad(i + 1)}</Txt>
          </g>
        );
      })}
      {Array.from({length: 9}, (_, i) => <Line key={i} x1={0} y1={rowY(i)} x2={W} y2={rowY(i)} s={span(p, i / 8)} o={i % 4 ? 0.12 : 0.36} />)}
      {lit.map((m) => { const q = clamp(1 - m.age) ** 2 * span(p, 0.5).on; return q < 0.01 ? null : <rect key={m.k} x={colX(m.c)} y={rowY(m.r)} width={COL} height={rh} fill={m.k === 0 ? C.red : ink} fillOpacity={(m.k === 0 ? 0.8 : 0.2) * q} />; })}
      {[0, 3, 6, 9].flatMap((c) => [0, 2, 4, 6, 8].map((r) => <Tick key={`${c}-${r}`} x={colX(c)} y={rowY(r)} o={0.85 * span(p, (c + r) / 17).on} />))}
    </>
  );
};

/* Drawing sheet of the slab the title is cut from: dimensions, section hatch, title block. */
V.technical = ({p, t, id, label = 'POLISHED EDGE'}) => {
  const x0 = colX(2), x1 = colR(9), y0 = rowY(2), y1 = rowY(6), cy = H / 2, cx = W / 2, d = 58, s = (k) => span(p, k), tempo = tempoAt(t);
  const arrow = (x, y, r) => <path d="M0 0L15 -3.6V3.6Z" transform={`translate(${x} ${y}) rotate(${r})`} fill={ink} fillOpacity={0.75 * s(0.6).on} />;
  const bw = 3 * COL + 2 * GUT, bx = colX(9), by = H - M - 72;
  return (
    <>
      <defs><pattern id={`${id}-h`} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V12" stroke={ink} strokeOpacity=".5" strokeWidth="1.2" /></pattern></defs>
      <Path d={`M${x0} ${y0}H${x1}V${y1}H${x0}Z`} s={s(0)} o={0.75} w={2.2} />
      <Path d={`M${x0} ${y0}l${d} ${-d}H${x1 + d}V${y1 - d}L${x1} ${y1}`} s={s(0.3)} o={0.45} /><Line x1={x1} y1={y0} x2={x1 + d} y2={y0 - d} s={s(0.4)} o={0.45} />
      <path d={`M${x1} ${y0}l${d} ${-d}V${y1 - d}L${x1} ${y1}Z`} fill={`url(#${id}-h)`} opacity={0.8 * s(0.7).on} />
      <Line x1={M} y1={cy} x2={W - M} y2={cy} s={s(0.2)} o={0.3} dash="34 8 5 8" /><Line x1={cx} y1={M - 40} x2={cx} y2={H - M} s={s(0.2)} o={0.3} dash="34 8 5 8" />
      <Line x1={x0} y1={y0 - 14} x2={x0} y2={M} s={s(0.4)} o={0.35} /><Line x1={x1} y1={y0 - 14} x2={x1} y2={M} s={s(0.4)} o={0.35} />
      <Line x1={x0} y1={M + 14} x2={x1} y2={M + 14} s={s(0.5)} o={0.55} />{arrow(x0, M + 14, 0)}{arrow(x1, M + 14, 180)}
      <Txt x={colX(3)} y={M + 3} o={0.75 * s(0.7).on}>{x1 - x0}</Txt>
      <Line x1={x0 - 14} y1={y0} x2={M} y2={y0} s={s(0.4)} o={0.35} /><Line x1={x0 - 14} y1={y1} x2={M} y2={y1} s={s(0.4)} o={0.35} />
      <Line x1={M + 14} y1={y0} x2={M + 14} y2={y1} s={s(0.5)} o={0.55} />{arrow(M + 14, y0, 90)}{arrow(M + 14, y1, -90)}
      <Txt x={M + 4} y={cy - 24} rot={-90} o={0.75 * s(0.7).on}>{y1 - y0}</Txt>
      <Path d={`M${colX(3)} ${y1}L${colX(3) + 74} ${y1 + 110}H${colX(5)}`} s={s(0.8)} o={0.9} c={C.red} w={1.8} /><circle cx={colX(3)} cy={y1} r={5} fill={C.red} opacity={s(0.8).on} />
      <Txt x={colX(3) + 88} y={y1 + 98} o={0.85 * s(0.9).on}>{label}</Txt>
      <Path d={`M${bx} ${by}H${bx + bw}V${by + 72}H${bx}Z`} s={s(0.8)} o={0.5} /><Line x1={bx} y1={by + 36} x2={bx + bw} y2={by + 36} s={s(0.9)} o={0.5} /><Line x1={colX(11) - 12} y1={by} x2={colX(11) - 12} y2={by + 72} s={s(0.9)} o={0.5} />
      <g opacity={s(1).on}><Txt x={bx + 14} y={by + 24} o={0.85}>CHROME//NOIR</Txt><Txt x={colX(11)} y={by + 24}>1:1</Txt><Txt x={bx + 14} y={by + 60}>{tempo ? `${Math.round(tempo)} BPM` : 'NO PULSE'}</Txt><Txt x={colX(11)} y={by + 60}>F{pad(t, 4)}</Txt></g>
    </>
  );
};

/* Sighting reticle. Steps to a new grid intersection every 4 beats, or follows keys=[[localFrame, x%, y%], …], or is pinned by x,y. */
V.crosshair = ({p, t, frame, clock, id, hit, x, y, keys, readout = true, marks = true}) => {
  const px = ([a, b]) => [(a / 100) * W, (b / 100) * H];
  let A, B, k;
  if (keys) {
    const i = Math.max(0, keys.filter((q) => q[0] <= frame).length - 1);
    B = px(keys[i].slice(1)); A = i ? px(keys[i - 1].slice(1)) : B; k = ease.outExpo(clamp((frame - keys[i][0]) / 9));
  } else {
    const n = Math.floor(clock.n / 4), at = (m) => [colX(2 + Math.floor(rnd(`cx${m}`) * 9)), rowY(2 + Math.floor(rnd(`cy${m}`) * 5))];
    A = at(n - 1); B = at(n); k = ease.outExpo(clamp((t - beatFrame(n * 4)) / 14));
  }
  const X = x != null ? (x / 100) * W : lerp(A[0], B[0], k), Y = y != null ? (y / 100) * H : lerp(A[1], B[1], k), s = span(p, 0), q = span(p, 0.6).on, g = 26, R = 92 + 90 * (1 - q) + 8 * hit;
  const flip = X > W - 330 ? -1 : 1, tx = X + flip * (R + 18), a = flip < 0 ? 'end' : 'start';
  return (
    <>
      <defs><LaserDefs id={id} /></defs>
      <Line x1={X - g} y1={Y} x2={0} y2={Y} s={s} o={0.5} /><Line x1={X + g} y1={Y} x2={W} y2={Y} s={s} o={0.5} /><Line x1={X} y1={Y - g} x2={X} y2={0} s={s} o={0.5} /><Line x1={X} y1={Y + g} x2={X} y2={H} s={s} o={0.5} />
      <g opacity={q}>
        {marks ? <><line x1={0} x2={W} y1={H - 10} y2={H - 10} stroke={ink} strokeOpacity=".4" strokeWidth="20" strokeDasharray="1.3 23.03" /><line x1={W - 10} x2={W - 10} y1={0} y2={H} stroke={ink} strokeOpacity=".4" strokeWidth="20" strokeDasharray="1.3 23.03" />
          <path d={`M${X} ${H - 34}l-8 12h16zM${W - 34} ${Y}l12 -8v16z`} fill={C.red} /></> : null}
        <path d={[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => `M${X + u * R} ${Y + v * (R - 26)}V${Y + v * R}H${X + u * (R - 26)}`).join('')} fill="none" stroke={C.white} strokeOpacity=".85" strokeWidth="2.4" />
        <Hot id={id} x={X} y={Y} r={15 + 12 * hit} />
        {readout ? <><Txt x={tx} y={Y - R + 14} a={a} o={0.8}>X {pad(X, 4)}</Txt><Txt x={tx} y={Y - R + 38} a={a} o={0.8}>Y {pad(Y, 4)}</Txt></> : null}
      </g>
    </>
  );
};

/* Isometric plan of slabs, heights read from the signal. */
V.isometric = ({p, t, hit, cx = 66, cy = 64}) => {
  const u = 66, N = 7, ox = (cx / 100) * W, oy = (cy / 100) * H, cos = 0.866 * u, sin = 0.5 * u, out = [], g = 0.1;
  const P = (i, j, z) => `${f1(ox + (i - j) * cos)} ${f1(oy + (i + j - N) * sin - z)}`;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const r = rnd(`iso${i}-${j}`), s = span(p, (i + j) / (2 * N - 2)).on;
    const red = i === 5 && j === 4;
    if ((r < 0.2 && !red) || s < 0.01) continue;
    const h = s * (24 + (red ? 150 : 270 * r ** 3) + 60 * energyAt(Math.max(0, t - (i + j) * 1.5)) * rnd(`e${i}-${j}`)), a = i + g, b = i + 1 - g, c = j + g, d = j + 1 - g;
    const face = (pts, fill, o) => <path d={poly(pts)} fill={fill} stroke={red ? C.red : ink} strokeOpacity={o} strokeWidth={HAIR} strokeLinejoin="round" />;
    out.push(
      <g key={`${i}-${j}`} opacity={clamp(s * 3)}>
        {face([P(a, d, 0), P(b, d, 0), P(b, d, h), P(a, d, h)], red ? mix(C.black, C.deepRed, 0.5) : mix(C.black, C.graphite, 0.85), 0.34)}
        {face([P(b, c, 0), P(b, d, 0), P(b, d, h), P(b, c, h)], red ? mix(C.black, C.deepRed, 0.22) : mix(C.black, C.graphite, 0.22), 0.26)}
        {face([P(a, c, h), P(b, c, h), P(b, d, h), P(a, d, h)], red ? mix(C.deepRed, C.red, 0.4 + 0.6 * hit) : mix(C.graphite, C.chrome, 0.1 + 0.3 * r), 0.8)}
      </g>
    );
  }
  return <><Path d={poly([P(-0.6, -0.6, 0), P(N + 0.6, -0.6, 0), P(N + 0.6, N + 0.6, 0), P(-0.6, N + 0.6, 0)])} s={span(p, 0)} o={0.45} />{[1, 3, 5].map((k) => <Path key={k} d={`M${P(k + 0.5, -3, 0)}L${P(k + 0.5, N + 3, 0)}`} s={span(p, k / 5)} o={0.16} />)}{out}</>;
};

/* Genuine Code 39 symbol of `label`, read by a laser. pin (percent of width) turns it into a ladder on the left edge. */
const C39 = {0: '000110100', 1: '100100001', 2: '001100001', 3: '101100000', 4: '000110001', 5: '100110000', 6: '001110000', 7: '000100101', 8: '100100100', 9: '001100100', A: '100001001', B: '001001001', C: '101001000', D: '000011001', E: '100011000', F: '001011000', G: '000001101', H: '100001100', I: '001001100', J: '000011100', K: '100000011', L: '001000011', M: '101000010', N: '000010011', O: '100010010', P: '001010010', Q: '000000111', R: '100000110', S: '001000110', T: '000010110', U: '110000001', V: '011000001', W: '111000000', X: '010010001', Y: '110010000', Z: '011010000', '-': '010000101', '.': '110000100', ' ': '011000100', '*': '010010100'};
V.barcode = ({p, id, hit, label = 'CHROMENOIR', pin}) => {
  const text = [...`*${label.toUpperCase().replace(/[^A-Z0-9. -]/g, '')}*`], bars = [], wide = 2.6;
  let c = 0;
  for (const ch of text) { [...C39[ch]].forEach((b, i) => { const w = b === '1' ? wide : 1; if (i % 2 === 0) bars.push([c, w]); c += w; }); c += 1; }
  // drawn along a horizontal axis; the pinned version is turned onto the left edge
  const from = pin ? 0 : M, len = pin ? H : W - 2 * M, y0 = pin ? 0 : M, y1 = pin ? (pin / 100) * W : H - M;
  const u = len / (c - 1), scan = lerp(from, from + len, prog(p, 0.06, 0.94, ease.inOut));
  return (
    <g transform={pin ? 'matrix(0 1 1 0 0 0)' : undefined}>
      <defs><LaserDefs id={id} />
        <linearGradient id={`${id}-b`} x1="0" y1={y0} x2="0" y2={y1} gradientUnits="userSpaceOnUse"><stop offset="0" stopColor={mix(C.graphite, C.chrome, pin ? 0.5 : 0.16)} /><stop offset=".46" stopColor={mix(C.black, C.graphite, pin ? 1 : 0.8)} /><stop offset=".5" stopColor={mix(C.black, C.graphite, 0.45)} /><stop offset="1" stopColor={mix(C.black, C.graphite, 0.95)} /></linearGradient>
        <radialGradient id={`${id}-s`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="430" gradientTransform={`translate(${scan} ${(y0 + y1) / 2}) scale(.42 1)`}><stop offset="0" stopColor={C.red} stopOpacity=".85" /><stop offset=".45" stopColor={C.deepRed} stopOpacity=".5" /><stop offset="1" stopColor={C.deepRed} stopOpacity="0" /></radialGradient></defs>
      {bars.map(([x, w], i) => {
        const s = span(p, i / bars.length), X = f1(from + x * u), q = {x: X, width: f1(w * u), y: i % 2 ? lerp(y0, y1, s.b) : lerp(y1, y0, s.a), height: (y1 - y0) * Math.max(0, s.a - s.b)};
        return q.height < 1 ? null : <g key={i}><rect {...q} fill={`url(#${id}-b)`} />{Math.abs(X - scan) < 220 ? <rect {...q} fill={`url(#${id}-s)`} /> : null}</g>;
      })}
      <Laser id={id} x1={scan} y1={0} x2={scan} y2={pin ? y1 + 24 : H} s={span(p, 0)} o={0.85 + 0.15 * hit} />
      {pin ? null : text.map((ch, i) => <Txt key={i} x={f1(M + (i * (7 + 3 * wide) + (6 + 3 * wide) / 2) * u)} y={H - M + 34} a="middle" o={0.6 * span(p, i / text.length).on}>{ch}</Txt>)}
    </g>
  );
};

/* ---------- canvas / css variants ---------- */
let brushed = null;
const brush = () => {
  if (brushed) return brushed;
  brushed = document.createElement('canvas'); brushed.width = 1024; brushed.height = 512;
  const c = brushed.getContext('2d');
  for (let i = 0; i < 1500; i++) {
    const y = Math.floor(rnd(`by${i}`) * 512), l = 120 + rnd(`bl${i}`) * 700, x = rnd(`bx${i}`) * 1024, a = rnd(`ba${i}`) ** 2 * 0.17, col = i % 2 ? C.white : C.black;
    for (const o of [0, -1024]) { const g = c.createLinearGradient(x + o, 0, x + o + l, 0); g.addColorStop(0, tint(col, 0)); g.addColorStop(0.5, tint(col, a)); g.addColorStop(1, tint(col, 0)); c.fillStyle = g; c.fillRect(x + o, y, l, 1); }
  }
  return brushed;
};
/* [offset across, width, start, end, tone, red] along the shared axis, px from the centre */
const PLANES = [[-455, 250, -1500, 760, 0.62, 0], [-150, 34, -1500, 1500, 0.95, 1], [-92, 300, 330, 1500, 0.4, 0], [286, 128, -1500, 380, 0.72, 0], [452, 300, -420, 1500, 0.5, 0]];
/* Brushed steel planes crossing the frame on one shared angle. */
const Blades = ({p, t, hit, k, angle = -24}) => {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const c = ref.current.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, W, H);
    c.translate(W / 2, H / 2); c.rotate((angle * Math.PI) / 180);
    PLANES.forEach(([y, w, a, b, tone, red], i) => {
      const s = span(p, i / 5), dir = i % 2 ? 1 : -1;
      if (s.a < 0.01 || s.b > 0.99) return;
      c.save(); c.translate(dir * ((1 - s.a) * 2700 - s.b * 2700 - 40 * p), 0);
      const across = c.createLinearGradient(0, y, 0, y + w), m = (v) => mix(C.black, C.chrome, clamp(v * tone * (1 + 0.15 * hit)));
      if (red) { across.addColorStop(0, C.red); across.addColorStop(0.12, C.deepRed); across.addColorStop(1, mix(C.black, C.deepRed, 0.45)); }
      else { across.addColorStop(0, m(0.5)); across.addColorStop(0.3, m(0.24)); across.addColorStop(0.55, m(0.1)); across.addColorStop(1, m(0.2)); }
      c.globalAlpha = k; c.beginPath(); c.rect(a, y, b - a, w); c.clip();
      const fill = (f) => { c.fillStyle = f; c.fillRect(a, y, b - a, w); };
      fill(across);
      const h = -900 + ((t * 5 + i * 620) % 2600), hl = c.createLinearGradient(h - 420, y, h + 420, y + w * 0.8); // travelling reflection
      hl.addColorStop(0, tint(C.white, 0)); hl.addColorStop(0.42, tint(C.white, 0.2 * tone)); hl.addColorStop(0.5, tint(C.white, 0.42 * tone)); hl.addColorStop(0.52, tint(C.white, 0.1 * tone)); hl.addColorStop(1, tint(C.white, 0));
      fill(hl); fill(c.createPattern(brush(), 'repeat'));
      c.fillStyle = tint(C.white, 0.75); c.fillRect(a, y, b - a, 1.6); c.fillStyle = tint(C.black, 0.9); c.fillRect(a, y + w - 3, b - a, 3);
      c.restore();
    });
  });
  return <canvas ref={ref} width={W} height={H} style={layer} />;
};

/* Light shafts from overhead slots, one of them red. [x, direction, spread, alpha, colour] */
const SHAFTS = [[colX(2), 172, 11, 0.34, C.chrome], [colX(5), 180, 5, 0.6, C.chrome], [colX(6) + COL / 2, 184, 15, 0.26, C.chrome], [colX(9), 191, 6, 0.95, C.red], [colX(11), 197, 9, 0.24, C.chrome]];
const Beams = ({p, t, hit, k}) => (
  <div style={{...layer, opacity: k}}>
    {SHAFTS.map(([x, dir, spread, a, col], i) => {
      const s = span(p, i / 5), sway = Math.sin(t * 0.012 + i * 1.7) * 1.4, reach = lerp(18, 104, s.a), al = a * (1 - s.b) * clamp(s.a * 2) * (1 + (col === C.red ? 0.35 : 0.15) * hit), w = spread * (1 - 0.6 * s.b);
      if (al < 0.004) return null;
      const g = (q, m) => `${tint(col, al * m)} ${(w * q).toFixed(2)}deg`, mask = `linear-gradient(180deg, #000 0%, rgba(0,0,0,.5) ${reach * 0.42}%, transparent ${reach}%)`;
      return <div key={i} style={{position: 'absolute', inset: 0, WebkitMaskImage: mask, maskImage: mask, background: `conic-gradient(from ${dir - w / 2 + sway}deg at ${x}px -260px, ${g(0, 0)}, ${g(0.16, 0.1)}, ${g(0.34, 0.42)}, ${g(0.5, 0.62)}, ${g(0.66, 0.42)}, ${g(0.84, 0.1)}, ${g(1, 0)})`}} />;
    })}
  </div>
);

/**
 * progress: 0 absent, 0→.34 draws on, .34→.72 holds, .72→1 draws off. rotate: degrees, whole drawing.
 * Extra props by variant: lasers legs · frames/circles/isometric cx,cy (percent) · crosshair x,y | keys, readout, marks · barcode label, pin · technical label · blades angle.
 */
export const AbstractEnvironment = ({variant = 'grid', progress = 0.5, absFrame, intensity = 1, rotate = 0, ...rest}) => {
  const frame = useCurrentFrame();
  const id = `ae${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const t = absFrame ?? frame, p = clamp(progress), k = clamp(intensity * config.intensity.environment), hit = clamp(pulse(t, 'beat', 4));
  if (p <= 0 || p >= 1 || k <= 0) return null;
  let body;
  if (variant === 'blades') body = <Blades {...{p, t, hit, k}} {...rest} />;
  else if (variant === 'beams') body = <Beams {...{p, t, hit, k}} />;
  else {
    const Body = V[variant] ?? V.grid;
    body = <svg viewBox={`0 0 ${W} ${H}`} style={{...layer, overflow: 'visible', opacity: k}}><Body {...{p, t, frame, id, hit, clock: beatClock(t)}} {...rest} /></svg>;
  }
  return <div style={layer}><div style={{...layer, overflow: 'visible', transform: rotate ? `rotate(${rotate}deg)` : undefined}}>{body}</div></div>;
};
