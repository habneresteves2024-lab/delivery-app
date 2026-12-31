import React from 'react';
import {useCurrentFrame} from 'remotion';
import {config} from '../data/configuration.js';
import {rnd} from '../lib/math.js';
import {EPS, FilterBox, H, MapImage, W, col, makeMap, noise1, tint} from './core.jsx';

const FIB = [1, 1, 2, 3, 5, 8, 13];
/** Full-height partition into bands of contrasting heights; neighbours pull in opposite directions. */
const designBands = (seed, n, amp, calm = 1) => {
  const w = Array.from({length: n}, (_, i) => FIB[Math.floor(rnd(`${seed}w${i}`, 0, FIB.length - 0.001))]);
  w[Math.floor(rnd(`${seed}big`, 0, n - 0.001))] = 13; // always one dominant plane that stays legible
  const sum = w.reduce((a, b) => a + b, 0);
  let acc = 0, dir = rnd(`${seed}d`) > 0.5 ? 1 : -1;
  return w.map((v, i) => {
    const y = Math.round((acc / sum) * H / 4) * 4;
    acc += v;
    const h = Math.round((acc / sum) * H / 4) * 4 - y;
    const still = v >= 8 ? rnd(`${seed}s${i}`) < 0.75 * calm : rnd(`${seed}s${i}`) < 0.22 * calm;
    if (!still) dir = -dir;
    const step = [0.3, 0.55, 1][Math.floor(rnd(`${seed}q${i}`, 0, 2.999))] * (v >= 8 ? 0.35 : 1);
    return {y, h, v, dx: still ? 0 : Math.round(dir * step * amp)};
  }).filter((b) => b.h > 0);
};
/** Each band is a cropped offset (wraps around the frame edge) → cost does not scale with children. */
const bandPrimitives = (bands, out, extra = null) => (
  <>
    {bands.map((b, i) => <feOffset key={`o${i}`} in="SourceGraphic" dx={b.dx} dy="0" x="0" y={b.y} width={W} height={b.h} result={`b${i}`} />)}
    {bands.map((b, i) => (b.dx ? <feOffset key={`w${i}`} in="SourceGraphic" dx={b.dx - Math.sign(b.dx) * W} dy="0" x="0" y={b.y} width={W} height={b.h} result={`w${i}`} /> : null))}
    {extra}
    <feMerge result={out}>
      {bands.flatMap((b, i) => (b.dx ? [<feMergeNode key={`mw${i}`} in={`w${i}`} />, <feMergeNode key={`m${i}`} in={`b${i}`} />] : [<feMergeNode key={`m${i}`} in={`b${i}`} />]))}
      {extra ? <><feMergeNode in="smear" /><feMergeNode in="tear" /></> : null}
    </feMerge>
  </>
);

/** Static designed slicing: animate `amount`, the layout never flickers. amount 1 = up to 320 px. */
export const HorizontalDisplacement = ({amount = 0, bands = 9, seed = 'hd', children}) => {
  const a = amount * config.intensity.glitch;
  return (
    <FilterBox active={Math.abs(a) > EPS} primitives={() => bandPrimitives(designBands(seed, bands, 320 * a, 0.6), 'out')}>{children}</FilterBox>
  );
};

/**
 * Signal failure: band layout is HELD for `hold` frames, then re-cut. One band is a pixel-stretch smear,
 * one hairline red tear, plus a small red/chrome split. amount 1 = up to 260 px.
 */
export const Glitch = ({amount = 0, seed = 'g', hold = 3, bands = 8, children}) => {
  const frame = useCurrentFrame();
  const a = amount * config.intensity.glitch;
  const split = Math.max(2, 16 * a);
  // Two nested boxes: slicing first, then the red split of the sliced picture.
  return (
    <FilterBox active={a > EPS} primitives={() => (
      <>
        <feColorMatrix in="SourceGraphic" type="matrix" values={tint('red', 0.9)} result="r" />
        <feOffset in="r" dx={split} dy="0" result="r1" />
        <feComposite in="r1" in2="r" operator="out" result="r2" />
        <feBlend in="r2" in2="SourceGraphic" mode="lighten" />
      </>
    )}><FilterBox active={a > EPS} primitives={() => {
      const s = `${seed}-${Math.floor(frame / hold)}`;
      const list = designBands(s, bands, 260 * a * rnd(`${s}amp`, 0.6, 1));
      const cand = list.filter((b) => b.v <= 5);
      const sm = cand[Math.floor(rnd(`${s}sm`, 0, cand.length - 0.001))] ?? list[0];
      const smH = a > 0.25 ? Math.min(sm.h, 120) : 0;
      const tear = list[Math.floor(rnd(`${s}t`, 0, list.length - 0.001))];
      const tx = Math.round(rnd(`${s}tx`, 0, 0.6) * W), tw = Math.round(rnd(`${s}tw`, 0.12, 0.4) * W);
      const extra = (
        <>
          {/* pixel stretch: vertical-only blur keeps column edges razor sharp (feTile does the same at 8x the cost) */}
          {smH > 0 ? <feGaussianBlur in="SourceGraphic" stdDeviation="0 70" x="0" y={sm.y} width={W} height={smH} result="stretch" /> : null}
          {smH > 0 ? <feOffset in="stretch" dx={sm.dx} dy="0" x="0" y={sm.y} width={W} height={smH} result="smear" /> : <feFlood floodOpacity="0" x="0" y="0" width="4" height="4" result="smear" />}
          <feFlood floodColor={col('red')} floodOpacity={Math.min(1, a * 1.6)} x={tx} y={tear.y} width={tw} height="4" result="tear" />
        </>
      );
      return bandPrimitives(list, 'g', extra);
    }}>{children}</FilterBox></FilterBox>
  );
};

const liquid = (seed) => makeMap(`liquid${seed}`, (u, v) => {
  const n = (s, x, y) => { // 2D value field from sheared 1D noises: long horizontal folds, like bent foil
    return Math.tanh(0.95 * noise1(`${seed}${s}a`, y * 2.3 + x * 0.7 + 9) + 0.5 * noise1(`${seed}${s}b`, y * 4.1 - x * 1.3 + 19) + 0.25 * noise1(`${seed}${s}c`, x * 3.7 + y * 1.1 + 29));
  };
  const edge = Math.min(1, (1 - Math.abs(u)) * 6) * Math.min(1, (1 - Math.abs(v)) * 6); // pinned at the frame border
  return [n('x', u, v) * edge, n('y', u, v) * 0.5 * edge];
});
/** Bent-metal warp. Shape fixed per seed (maps are cached: do NOT change seed per frame); animate `amount`. amount 1 = up to ~75 px. */
export const Distort = ({amount = 0, seed = 'd', children}) => {
  const a = amount * config.intensity.glitch;
  return (
    <FilterBox active={Math.abs(a) > EPS} primitives={() => (
      <>
        <MapImage src={liquid(seed)} result="map" />
        <feDisplacementMap in="SourceGraphic" in2="map" scale={150 * a} xChannelSelector="R" yChannelSelector="G" result="d" />
        <feGaussianBlur in="d" stdDeviation={Math.min(0.65, a * 4)} />
      </>
    )}>{children}</FilterBox>
  );
};
