import React from 'react';
import {config} from '../data/configuration.js';
import {EPS, FilterBox, H, MapImage, W, makeMap, tint} from './core.jsx';

/**
 * Two-colour split: a red ghost one way, a dimmer chrome ghost the other way. Never cyan.
 * amount 1 = 30 px. angle in degrees (0 = horizontal).
 */
export const RGBSplit = ({amount = 0, angle = 0, children}) => {
  const a = amount * config.intensity.aberration;
  const d = 30 * a, t = (angle * Math.PI) / 180;
  const dx = Math.cos(t) * d, dy = Math.sin(t) * d;
  return (
    <FilterBox active={Math.abs(a) > EPS} primitives={() => (
      <>
        <feColorMatrix in="SourceGraphic" type="matrix" values={tint('red')} result="r" />
        <feOffset in="r" dx={dx} dy={dy} result="r1" />
        <feColorMatrix in="SourceGraphic" type="matrix" values={tint('chrome', 0.5)} result="c" />
        <feOffset in="c" dx={-dx * 0.62} dy={-dy * 0.62} result="c1" />
        <feComposite in="r1" in2="r" operator="out" result="r2" />
        <feBlend in="r2" in2="SourceGraphic" mode="lighten" result="m" />
        <feBlend in="c1" in2="m" mode="lighten" />
      </>
    )}>{children}</FilterBox>
  );
};

const lens = () => makeMap('lens', (u, v) => {
  const k = Math.min(1, (u * u * 0.76 + v * v * 0.24)) ;
  return [-u * k, -v * k * (H / W)];
});

/** Lens fringing: zero in the optical centre, grows with the square of the radius. amount 1 = ~32 px at the corners. */
export const ChromaticAberration = ({amount = 0, children}) => {
  const a = amount * config.intensity.aberration;
  return (
    <FilterBox active={Math.abs(a) > EPS} primitives={() => (
      <>
        <MapImage src={lens()} result="map" />
        <feColorMatrix in="SourceGraphic" type="matrix" values={tint('red')} result="r" />
        <feDisplacementMap in="r" in2="map" scale={64 * a} xChannelSelector="R" yChannelSelector="G" result="r1" />
        <feColorMatrix in="SourceGraphic" type="matrix" values={tint('chrome', 0.45)} result="c" />
        <feDisplacementMap in="c" in2="map" scale={-40 * a} xChannelSelector="R" yChannelSelector="G" result="c1" />
        <feComposite in="r1" in2="r" operator="out" result="r2" />
        <feBlend in="r2" in2="SourceGraphic" mode="lighten" result="m" />
        <feBlend in="c1" in2="m" mode="lighten" />
      </>
    )}>{children}</FilterBox>
  );
};
