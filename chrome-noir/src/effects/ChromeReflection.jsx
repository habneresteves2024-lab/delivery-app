import React from 'react';
import {config} from '../data/configuration.js';
import {clamp} from '../lib/math.js';
import {W, overlay, rgba} from './core.jsx';

/**
 * Softbox strips travelling over whatever is below. Dodge blend: black stays black, metal lights up.
 * progress 0..1 crosses the frame (off-screen at both ends). Must share a stacking context with its target.
 */
export const ChromeReflection = ({progress = 0, angle = 18, width = 1, red = 0.5, amount = 1}) => {
  const p = clamp(progress);
  const k = amount * config.intensity.environment;
  if (p <= 0 || p >= 1 || k < 0.004) return null;
  const w = 760 * width;
  const x = -w * 1.5 + p * (W + w * 2);
  const c = (a) => rgba('chrome', a * k), r = (a) => rgba('red', a * k * red);
  // hard leading edge, long tail, slim companion strip, red kicker behind
  const bg = `linear-gradient(90deg, ${r(0)} 0%, ${r(0.75)} 9%, ${r(0.5)} 12%, ${r(0)} 13.5%, ${c(0)} 22%, ${c(0.12)} 38%, ${c(0.36)} 58%, ${c(0.52)} 69%, ${c(0.1)} 70.5%, ${c(0.04)} 78%, ${c(0.6)} 79%, ${c(0.68)} 82%, ${c(0)} 83.2%, ${c(0)} 100%)`;
  return (
    <div style={{...overlay, mixBlendMode: 'color-dodge'}}>
      <div style={{position: 'absolute', left: x, top: '-30%', width: w, height: '160%', transform: `skewX(${-angle}deg)`, background: bg}} />
    </div>
  );
};
