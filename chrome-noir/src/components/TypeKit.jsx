/** Building blocks shared by every *Typography component: Stage (placement, impact shake, exit), Glyphs, Run. */
import React from 'react';
import {AbsoluteFill, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {config} from '../data/configuration.js';
import {pulse} from '../audio/BeatTimeline.js';
import {clamp, prog} from '../lib/math.js';
import {after, fillStyle} from './typeStyles.js';

// Same files as lib/fonts.js. Loading them here as well gives a promise to wait on: text is measured, so nothing may be laid
// out before the fonts are in. If you change config.fonts, add the new face here and in lib/fonts.js.
const FACES = [['Anton', 'anton-latin-400-normal', '400'], ['Bebas Neue', 'bebas-neue-latin-400-normal', '400'], ['Inter', 'inter-latin-300-normal', '300'], ['Inter', 'inter-latin-800-normal', '800'], ['Space Mono', 'space-mono-latin-700-normal', '700']];
let fontsIn = false;
const fontsReady = Promise.all(FACES.map(([n, file, weight]) => new FontFace(n, `url(${staticFile(`fonts/${file}.woff2`)}) format('woff2')`, {weight}).load().then((x) => document.fonts.add(x)))).then(() => { fontsIn = true; });
export const useFonts = () => {
  const [ready, set] = React.useState(fontsIn);
  const [handle] = React.useState(() => (fontsIn ? null : delayRender('type: waiting for fonts')));
  React.useEffect(() => {
    if (handle == null) return;
    fontsReady.then(() => set(true)).catch(cancelRender);
  }, [handle]);
  React.useEffect(() => { if (ready && handle != null) continueRender(handle); }, [ready, handle]);
  React.useEffect(() => () => { if (handle != null) continueRender(handle); }, [handle]);
  return ready;
};

/* ---------------------------------------------------------------- exits */
const EXIT = {cut: 0, fade: 10, slice: 8, fragment: 9, zoom: 7};
const poly = (pts) => `polygon(${pts.map(([x, y]) => `${x}% ${y}%`).join(',')})`;
const HUB = [47, 53];
const RIM = [[-20, -20], [28, -20], [66, -20], [120, -20], [120, 38], [120, 120], [74, 120], [35, 120], [-20, 120], [-20, 61]];
const EXIT_SHARDS = RIM.map((p, i) => { const q = RIM[(i + 1) % RIM.length]; return {clip: poly([HUB, p, q]), dx: (p[0] + q[0]) / 2 - HUB[0], dy: (p[1] + q[1]) / 2 - HUB[1]}; });
const BANDS = [[0, 27], [27, 41], [41, 50], [50, 63], [63, 71], [71, 100]];

export const Exit = ({kind, f, D, cx, cy, children}) => {
  const len = Math.min(EXIT[kind] ?? 0, Math.max(3, Math.round(D * 0.28)));
  const t = f - (D - len) + 1;
  if (!len || t <= 0) return <AbsoluteFill>{children}</AbsoluteFill>;
  const q = clamp(t / len);
  if (kind === 'fade') return <AbsoluteFill style={{opacity: 1 - Math.pow(q, 1.4), transform: `scale(${1 + 0.035 * q * q}, ${1 - 0.1 * q * q})`, transformOrigin: `${cx}% ${cy}%`}}>{children}</AbsoluteFill>;
  if (kind === 'zoom') return <AbsoluteFill style={{opacity: 1 - prog(q, 0.72, 1), transform: `scale(${1 - 0.05 * Math.sin(Math.min(1, q * 2.4) * Math.PI) + 9 * Math.pow(q, 3.2)})`, transformOrigin: `${cx + 1.4}% ${cy}%`}}>{children}</AbsoluteFill>;
  if (kind === 'slice') return (
    <AbsoluteFill>{BANDS.map(([a, b], i) => {
      const p = clamp(q * 1.45 - [0.2, 0, 0.45, 0.1, 0.3, 0.05][i]);
      const dir = i % 2 ? 1 : -1;
      return <AbsoluteFill key={i} style={{clipPath: `inset(${a}% -200% ${100 - b}% -200%)`, transform: `translateX(${dir * (-1.2 * Math.sin(Math.min(1, p * 3) * Math.PI) + 125 * Math.pow(p, 3))}%)`}}>{children}</AbsoluteFill>;
    })}</AbsoluteFill>);
  return (
    <AbsoluteFill>{EXIT_SHARDS.map((s, i) => {
      const p = Math.pow(q, 1.7);
      const l = Math.hypot(s.dx, s.dy);
      return <AbsoluteFill key={i} style={{clipPath: s.clip, opacity: 1 - prog(q, 0.65, 1), transformOrigin: `${HUB[0] + s.dx * 0.5}% ${HUB[1] + s.dy * 0.5}%`, transform: `translate(${(s.dx / l) * (1.2 + 46 * p)}%, ${(s.dy / l) * (1.2 + 46 * p) + 18 * p * p}%) rotate(${(i % 2 ? 1 : -1) * 22 * p}deg) scale(${1 + (i % 3) * 0.16 * p})`}}>{children}</AbsoluteFill>;
    })}</AbsoluteFill>);
};

/* ---------------------------------------------------------------- stage */
/**
 * children: (ctx) => node, drawn around (0,0) = the x/y point. ctx = {t, D, p (0..1 through the cue), e, k (animation intensity)}.
 * `hit` = local frame of the impact; drives a short decaying jolt. The word also breathes with the bass if absFrame is given.
 */
export const Stage = ({durationInFrames, x = 50, y = 50, scale = 1, emphasis = 0.7, exit = 'cut', absFrame, hit = -1, shake = 1, perspective, children}) => {
  const f = useCurrentFrame();
  const vc = useVideoConfig();
  const ready = useFonts();
  const D = durationInFrames ?? vc.durationInFrames;
  if (!ready) return null;
  const e = clamp(emphasis);
  const k = config.intensity.animation;
  const a = hit >= 0 ? after(f, hit, 1.9) * 26 * e * shake * config.intensity.shake : 0;
  const u = Math.max(0, f - hit);
  const kick = absFrame == null ? 0 : pulse(absFrame, 'bass', 4) * 0.016 * e * k;
  return (
    <AbsoluteFill style={{overflow: 'hidden', pointerEvents: 'none'}}>
      <Exit kind={exit} f={f} D={D} cx={x} cy={y}>
        <div style={{position: 'absolute', left: `${x}%`, top: `${y}%`, width: 0, height: 0, perspective, transformStyle: perspective ? undefined : 'flat',
          transform: `translate(${(a * 0.45 * Math.sin(u * 2.9 + 1)).toFixed(2)}px, ${(a * Math.cos(u * 2.4)).toFixed(2)}px) scale(${(scale * (1 + kick)).toFixed(5)})`}}>
          {children({t: f, D, p: clamp(f / Math.max(1, D - 1)), e, k})}
        </div>
      </Exit>
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- glyphs */
export const tf = (m) => {
  const n = (v, d = 2) => Number((v ?? 0).toFixed(d));
  const three = m.rx || m.ry || m.z;
  return `${three ? `perspective(${m.persp ?? 1500}px) ` : ''}translate3d(${n(m.x)}px,${n(m.y)}px,${n(m.z)}px)${m.ry ? ` rotateY(${n(m.ry)}deg)` : ''}${m.rx ? ` rotateX(${n(m.rx)}deg)` : ''}${m.r ? ` rotate(${n(m.r)}deg)` : ''}${m.skew ? ` skewX(${n(m.skew)}deg)` : ''} scale(${n((m.s ?? 1) * (m.sx ?? 1), 4)},${n((m.s ?? 1) * (m.sy ?? 1), 4)})`;
};
const PAD = 0.12;
const Glyph = ({g, L, fill, sweep, m, o}) => {
  const pad = L.size * PAD;
  const oy = m.origin === 'top' ? L.asc - L.cap : m.origin === 'bottom' ? L.asc : L.asc - L.cap / 2;
  return (
    <div style={{position: 'absolute', left: g.cx - g.w / 2 - pad, top: g.cy - (L.asc - L.cap / 2), width: g.w + 2 * pad, height: L.asc + L.desc, paddingLeft: pad,
      fontFamily: L.font, fontWeight: L.weight, fontSize: L.size, lineHeight: `${L.asc + L.desc}px`, whiteSpace: 'pre', opacity: o,
      transformOrigin: `${pad + g.w / 2}px ${oy}px`, transform: tf(m), ...fillStyle(m.fill ?? fill, L, {W: L.w * 1.2, x: g.cx - g.w / 2 - pad + L.w * 0.6, sweep: m.sweep ?? sweep})}}>{g.ch}</div>
  );
};
/**
 * Per-letter renderer. motion(g, t) → {x,y,z,s,sx,sy,r,rx,ry,skew,o,origin,fill,hide}. The same function is sampled at earlier
 * sub-frames to draw a real shutter smear behind letters that move fast.
 */
export const Glyphs = ({L, motion, t, fill = 'white', sweep, smear = 1}) => (
  <>{L.lines.flatMap((l) => l.glyphs.map((g) => {
    const m = motion(g, t);
    if (m.hide) return null;
    const q = motion(g, t - 1);
    const half = Math.max(g.w, L.cap) / 2;
    const v = Math.hypot((m.x ?? 0) - (q.x ?? 0), (m.y ?? 0) - (q.y ?? 0), ((m.s ?? 1) - (q.s ?? 1)) * half);
    const n = smear && v > 16 ? Math.min(5, 1 + Math.floor(v / 55)) : 0;
    const o = m.o ?? 1;
    return (
      <React.Fragment key={g.k}>
        {Array.from({length: n}, (_, i) => { const b = ((n - i) / n) * 0.85; return <Glyph key={i} g={g} L={L} fill={fill} sweep={sweep} m={motion(g, t - b)} o={o * smear * 0.42 * (1 - b * 0.8)} />; })}
        <Glyph g={g} L={L} fill={fill} sweep={sweep} m={m} o={o} />
      </React.Fragment>
    );
  }))}</>
);
/** Whole block as one element per row (cheap; use for copies). Block origin = cap-centre of the block, like Glyphs. */
export const Run = ({L, fill = 'white', sweep, style, only}) => (
  <div style={{position: 'absolute', left: 0, top: 0, ...style}}>
    {L.lines.filter((l) => only == null || l.row === only).map((l) => {
      const pad = L.size * PAD;
      return (
        <div key={l.row} style={{position: 'absolute', left: l.x - pad, top: l.y - (L.asc - L.cap / 2), width: l.w + 2 * pad + L.size * Math.max(0, L.tracking), height: L.asc + L.desc, paddingLeft: pad,
          fontFamily: L.font, fontWeight: L.weight, fontSize: L.size, letterSpacing: L.tracking ? `${L.tracking}em` : undefined, lineHeight: `${L.asc + L.desc}px`, whiteSpace: 'pre',
          ...fillStyle(fill, L, {W: L.w * 1.2, x: l.x - pad + L.w * 0.6, sweep})}}>{l.text}</div>
      );
    })}
  </div>
);
