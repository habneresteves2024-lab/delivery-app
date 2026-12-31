import React from 'react';
import {config} from '../data/configuration.js';
import {clamp} from '../lib/math.js';
import {EPS, FilterBox, H, W, overlay, rgba} from './core.jsx';

// Source colour kept, alpha = highlight ramp (55 → 90 %). Weighted to red so lit red blooms red; mid greys and blacks give nothing.
const hot = (k) => { const s = k / 0.35; return `1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  ${0.72 * s} ${0.2 * s} ${0.08 * s} ${s} ${-1.55 * s}`; };

/**
 * Lens glow on bright type: tight halo + wide veil, screened over an untouched, sharp picture. Children render once.
 * amount 1 = strong dreamy glow; radius scales both halos.
 */
export const Bloom = ({amount = 0.5, radius = 1, children}) => {
  const a = clamp(amount * config.intensity.flash, 0, 1.5);
  return (
    <FilterBox active={a > EPS} primitives={() => (
      <>
        <feColorMatrix in="SourceGraphic" type="matrix" values={hot(Math.min(1, 0.75 * a))} />
        <feGaussianBlur stdDeviation={9 * radius} result="near" />
        <feColorMatrix in="SourceGraphic" type="matrix" values={hot(Math.min(1, 0.6 * a))} />
        <feGaussianBlur stdDeviation={34 * radius} result="far" />
        <feBlend in="near" in2="SourceGraphic" mode="screen" result="m" />
        <feBlend in="far" in2="m" mode="screen" />
      </>
    )}>{children}</FilterBox>
  );
};

const soft = (color, a) => [[0, 1], [10, 0.74], [22, 0.46], [38, 0.23], [56, 0.09], [76, 0.022], [100, 0]].map(([s, v]) => `${rgba(color, a * v)} ${s}%`).join(',');
const Spot = ({x, y, w, h, bg}) => <div style={{position: 'absolute', left: x - w / 2, top: y - h / 2, width: w, height: h, background: bg}} />;

/** Point light in the lens: hot core, red halo, long horizontal streak, faint ghosts mirrored through the centre. x,y percent. */
export const AnamorphicFlare = ({x = 70, y = 40, amount = 0.6, color = 'red', ghosts = 1}) => {
  const a = clamp(amount * config.intensity.flash, 0, 1.3);
  if (a < EPS) return null;
  const px = (x / 100) * W, py = (y / 100) * H, s = 0.6 + 0.4 * a;
  const g = (k) => [px + (W / 2 - px) * k, py + (H / 2 - py) * k];
  const E = (c, v) => `radial-gradient(50% 50% at 50% 50%, ${soft(c, v)})`;
  const [g1, g2, g3] = [g(0.62), g(1.45), g(1.95)];
  const ring = (c, v) => `radial-gradient(50% 50% at 50% 50%, ${rgba(c, v * 0.35)} 0%, ${rgba(c, v * 0.5)} 78%, ${rgba(c, v)} 92%, ${rgba(c, 0)} 100%)`;
  return (
    <div style={{...overlay, mixBlendMode: 'screen'}}>
      <Spot x={px} y={py} w={820 * s} h={620 * s} bg={E(color, 0.5 * a)} />
      <Spot x={px} y={py} w={2300 * s} h={64} bg={E(color, 0.6 * a)} />
      <Spot x={px} y={py} w={1500 * s} h={9} bg={E('chrome', 0.85 * a)} />
      <Spot x={px} y={py} w={250 * s} h={190 * s} bg={E(color, 0.9 * a)} />
      <Spot x={px} y={py} w={130 * s} h={104 * s} bg={E('white', a)} />
      {ghosts > 0 ? <>
        <Spot x={g1[0]} y={g1[1]} w={70} h={92} bg={ring('red', 0.16 * a * ghosts)} />
        <Spot x={g2[0]} y={g2[1]} w={150} h={196} bg={ring('deepRed', 0.3 * a * ghosts)} />
        <Spot x={g3[0]} y={g3[1]} w={44} h={58} bg={ring('chrome', 0.1 * a * ghosts)} />
      </> : null}
    </div>
  );
};
