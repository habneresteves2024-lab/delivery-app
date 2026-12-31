import React from 'react';
import {config} from '../data/configuration.js';
import {clamp, lerp, prog, ease, rnd} from '../lib/math.js';
import {fit, snapIn, strike} from './typeStyles.js';
import {Run, Stage} from './TypeKit.jsx';

const VW = config.video.width, VH = config.video.height;
const block = (text, width, H = 0.84) => fit(text, {font: config.fonts.massive, W: VW * width, H: VH * H, minCap: 240, leading: 1.07});

/** One clipped copy of the word. pts in block space (origin = block centre). Every piece at rest rebuilds the word exactly. */
const Piece = ({L, pts, fill, sweep, x = 0, y = 0, r = 0, s = 1, sx = 1, sy = 1, o = 1}) => {
  const M = L.size * 0.3, w = L.w + 2 * M, h = L.h + 2 * M;
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  return (
    <div style={{position: 'absolute', left: -w / 2, top: -h / 2, width: w, height: h, opacity: o, clipPath: `polygon(${pts.map(([a, b]) => `${(a + w / 2).toFixed(2)}px ${(b + h / 2).toFixed(2)}px`).join(',')})`,
      transformOrigin: `${cx + w / 2}px ${cy + h / 2}px`, transform: `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${r.toFixed(3)}deg) scale(${s * sx},${s * sy})`}}>
      <Run L={L} fill={fill} sweep={sweep} style={{left: w / 2, top: h / 2}} />
    </div>
  );
};
const rect = (a, b, c, d, o = 0.7) => [[a - o, b - o], [c + o, b - o], [c + o, d + o], [a - o, d + o]]; // o = hairline overlap, hides antialiasing seams

/** Horizontal blades of the word shoot in from alternating sides and lock; later one cut slowly slips. */
const CUTS = [0, 0.16, 0.27, 0.45, 0.53, 0.72, 0.86, 1];
const Slices = ({text, fill = 'white', width = 0.96, slip = 1, ...p}) => (
  <Stage {...p} hit={8} shake={0.5}>{({t, D, e, k}) => {
    const L = block(text, width);
    const M = L.size * 0.2, W = L.w / 2 + M;
    const order = [2, 5, 0, 4, 1, 6, 3];
    const pos = (i, tt) => { const dir = i % 2 ? 1 : -1; return dir * (1 - snapIn(tt - order[i] * 0.7, 7, 0.01 + 0.012 * e)) * (VW * 1.1); };
    const locked = t >= 15, sl = slip * k * prog(t, Math.max(16, D * 0.42), D, (x) => x * x) * L.cap * 0.12;
    if (locked && sl < 1) return <Run L={L} fill={fill} />;
    return CUTS.slice(1).map((b, i) => {
      const y0 = i === 0 ? -L.h / 2 - M : -L.h / 2 + CUTS[i] * L.h, y1 = i === 6 ? L.h / 2 + M : -L.h / 2 + b * L.h;
      const x = locked ? [0, 0, -0.35, 1, 1, 0, 0][i] * sl : pos(i, t);
      const v = locked ? 0 : Math.abs(x - pos(i, t - 1));
      return <React.Fragment key={i}>
        {v > 30 && [0.7, 0.35].map((b2) => <Piece key={b2} L={L} pts={rect(-W, y0, W, y1)} fill={fill} x={pos(i, t - b2)} o={0.25} />)}
        <Piece L={L} pts={rect(-W, y0, W, y1)} fill={fill} x={x} sx={1 + Math.min(0.25, v / 2600)} />
      </React.Fragment>;
    });
  }}</Stage>
);

/** Fracture map: rays from an off-centre hit point, broken by one uneven ring. Shared vertices, so no gaps. */
const fracture = (L, seed, rays = 9) => {
  const M = L.size * 0.25, X = L.w / 2 + M, Y = L.h / 2 + M;
  const hub = [(rnd(`${seed}hx`, -0.16, 0.1)) * L.w, rnd(`${seed}hy`, -0.1, 0.16) * L.h];
  const an = Array.from({length: rays}, (_, i) => ((i + rnd(`${seed}a${i}`, -0.26, 0.26)) / rays) * Math.PI * 2 + 0.2);
  const dir = an.map((a) => { const l = Math.hypot(Math.cos(a) * L.w, Math.sin(a) * L.h * 1.6); return [Math.cos(a) * L.w * L.w / l, Math.sin(a) * L.h * 1.6 * L.w / l]; });
  const edge = dir.map(([dx, dy]) => { const s = Math.min(dx > 0 ? (X - hub[0]) / dx : dx < 0 ? (-X - hub[0]) / dx : 1e9, dy > 0 ? (Y - hub[1]) / dy : dy < 0 ? (-Y - hub[1]) / dy : 1e9); return [hub[0] + dx * s, hub[1] + dy * s]; });
  const ring = edge.map((p, i) => { const s = 0.3 + 0.28 * ((i * 5) % 3) / 2 + rnd(`${seed}r${i}`, -0.04, 0.04); return [lerp(hub[0], p[0], s), lerp(hub[1], p[1], s)]; });
  const corners = [[X, Y], [-X, Y], [-X, -Y], [X, -Y]];
  const ang = (p) => (Math.atan2(p[1] - hub[1], p[0] - hub[0]) + Math.PI * 2) % (Math.PI * 2);
  const out = [];
  for (let i = 0; i < rays; i++) {
    const j = (i + 1) % rays;
    const a0 = ang(edge[i]); const span = (ang(edge[j]) - a0 + Math.PI * 2) % (Math.PI * 2);
    const cs = corners.map((c) => [c, (ang(c) - a0 + Math.PI * 2) % (Math.PI * 2)]).filter(([, d]) => d < span).sort((p, q) => p[1] - q[1]).map(([c]) => c);
    out.push({pts: [hub, ring[i], ring[j]], inner: 1, i}, {pts: [ring[i], edge[i], ...cs, edge[j], ring[j]], inner: 0, i});
  }
  return out.map((s) => {
    const cx = s.pts.reduce((a, q) => a + q[0], 0) / s.pts.length - hub[0], cy = s.pts.reduce((a, q) => a + q[1], 0) / s.pts.length - hub[1];
    const l = Math.hypot(cx, cy) || 1;
    return {...s, nx: cx / l, ny: cy / l, d: l / L.w};
  });
};

/** Broken metal implodes on the hit point: outer shards last. */
const Shards = ({text, fill = 'chrome', width = 0.94, seed = 'shards', ...p}) => (
  <Stage {...p} seed={seed} hit={7}>{({t, D, e, p: q}) => {
    const L = block(text, width);
    const sweep = lerp(-0.1, 1.1, prog(t, 6, Math.max(D, 50), ease.outQuint));
    const zoom = {transform: `scale(${1 + 0.035 * q})`, position: 'absolute'};
    if (t >= 17) return <div style={zoom}><Run L={L} fill={fill} sweep={sweep} /></div>;
    return <div style={zoom}>{fracture(L, seed).map((s, i) => {
      const u = strike(t - (s.inner ? 0 : 1.2) - (i % 3) * 0.6, 6, 0.018 + 0.02 * e, 2.1);
      return <Piece key={i} L={L} pts={s.pts} fill={i % 4 === 1 && t < 7 ? 'steel' : fill} sweep={sweep} x={s.nx * u * VW * (0.5 + 0.5 * s.d)} y={s.ny * u * VH * 0.8} r={(i % 2 ? 1 : -1) * u * (50 + 9 * (i % 5))} s={1 + u * (s.inner ? 1.1 : 0.45)} o={clamp(t * 0.35 + 0.15)} />;
    })}</div>;
  }}</Stage>
);

/** Sliding-tile mosaic: cells hold the wrong part of the word, jump twice on hard cuts, then click home on a diagonal. */
const Grid = ({text, fill = 'white', width = 0.92, cols = 8, rows = 3, ...p}) => (
  <Stage {...p} hit={11} shake={0.4}>{({t, D, k}) => {
    const L = block(text, width);
    if (t >= 20) { const z = 1 + 0.03 * k * prog(t, 20, Math.max(D, 60)); return <div style={{position: 'absolute', transform: `scale(${z})`}}><Run L={L} fill={fill} /></div>; }
    const M = L.size * 0.04, X = L.w / 2 + M, Y = L.h / 2 + M, cw = (2 * X) / cols, ch = (2 * Y) / rows;
    const z = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const T = 8 + ((c + r * 2) / (cols + rows * 2 - 3)) * 5;
      const s = Math.floor(clamp(t, 0, 7) / 2.6);
      const oc = [((c * 3 + r * 5 + 2) % cols) - c, ((c * 5 + r * 3 + 1) % cols) - c, (c + r) % 2 ? 1 : -1][s], or = [((r + c) % rows) - r, ((r + 2 * c + 1) % rows) - r, 0][s];
      const h = strike(t - (T - 3), 3, 0.05, 1.6);
      const dim = t < T && (c * 7 + r * 3) % 5 === 0;
      z.push(<Piece key={`${r}.${c}`} L={L} pts={rect(-X + c * cw, -Y + r * ch, -X + (c + 1) * cw, -Y + (r + 1) * ch)} fill={dim ? 'red' : fill} x={oc * cw * h} y={or * ch * h} o={t < 1.5 && (c + r) % 2 ? 0 : 1} />);
    }
    return z;
  }}</Stage>
);

/** Fragments hang in the air almost still, breathing, then the word snaps shut in three frames. */
const Reassemble = ({text, fill = 'chrome', width = 0.94, seed = 'float', at, ...p}) => {
  const D0 = p.durationInFrames ?? 60;
  const T = at ?? Math.round(Math.min(30, D0 * 0.36));
  return (
    <Stage {...p} hit={T}>{({t, D, e, p: q}) => {
      const L = block(text, width);
      const sweep = lerp(-0.2, 1.15, prog(t, T - 2, Math.max(D, T + 30), ease.outQuint));
      if (t >= T + 9) return <div style={{position: 'absolute', transform: `scale(${1 + 0.04 * prog(t, T, Math.max(D, T + 40))})`}}><Run L={L} fill={fill} sweep={sweep} /></div>;
      return fracture(L, seed, 8).map((s, i) => {
        const hang = 0.17 + 0.1 * snapIn(t, 12, 0) - 0.05 * prog(t, 0, T) + 0.07 * prog(t, T - 8, T - 3, ease.inOut);
        const u = hang * strike(t - (T - 3), 3, 0.05 + 0.05 * e, 1.8);
        const w = Math.sin(t * 0.09 + i * 1.7);
        return <Piece key={i} L={L} pts={s.pts} fill={i % 3 === 1 && t < T ? 'steel' : fill} sweep={(sweep + i * 0.13) % 1.1} x={(s.nx * VW * 0.58 + w * 60) * u} y={(s.ny * VH * 0.95 + w * 80) * u} r={((i % 2 ? 1 : -1) * (46 + 12 * (i % 4)) + w * 20) * u} s={1 + u * (s.inner ? 0.9 : -0.3)} o={clamp(t / 5)} />;
      });
    }}</Stage>
  );
};

const V = {slices: Slices, shards: Shards, grid: Grid, reassemble: Reassemble};
export const FragmentedTypography = ({variant = 'slices', ...p}) => { const X = V[variant] ?? Slices; return <X {...p} />; };
