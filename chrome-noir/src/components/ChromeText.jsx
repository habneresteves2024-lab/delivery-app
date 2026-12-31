import React, {useId, useLayoutEffect, useState} from 'react';
import {AbsoluteFill, delayRender, continueRender, useVideoConfig} from 'remotion';
import {config} from '../data/configuration.js';
import {clamp, lerp} from '../lib/math.js';

let ctx = null;
const measure = (text, font, size, spacing) => {
  ctx ??= document.createElement('canvas').getContext('2d');
  ctx.font = `400 200px ${font}`;
  const k = size / 200, m = ctx.measureText(text);
  return {width: m.width * k + spacing * Math.max(0, [...text].length - 1), cap: ctx.measureText('H').actualBoundingBoxAscent * k};
};
const {black, white, chrome, graphite, red: RED, deepRed} = config.colors;

/**
 * Cheap 2D chrome (SVG, no filters). Centred at x/y percent, shrinks to maxWidth px.
 * sweep 0..1 moves the horizon and the specular band; red 0..1 tints the lower reflection; extrude = px of dark depth.
 */
export const ChromeText = ({text = 'CHROME', fontSize = 320, sweep = 0.5, red = 0, font = config.fonts.massive, extrude = 14, angle = 60,
  x = 50, y = 50, maxWidth = 1760, letterSpacing = 0, light = {}, opacity = 1, style}) => {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const {width: W, height: H} = useVideoConfig();
  const [, ready] = useState(0);
  useLayoutEffect(() => {
    const h = delayRender('ChromeText font');
    document.fonts.load(`400 200px ${font}`, text).then(() => ready((n) => n + 1)).finally(() => continueRender(h));
    return () => continueRender(h);
  }, [font, text]);
  let size = fontSize, sp = letterSpacing, m = measure(text, font, size, sp);
  if (m.width > maxWidth) { const k = maxWidth / m.width; size *= k; sp *= k; m = measure(text, font, size, sp); }
  const cx = (x / 100) * W, base = (y / 100) * H + m.cap / 2, top = base - m.cap;
  const s = clamp(sweep), r = clamp(red);
  const fl = clamp(light.fill ?? 0); // lifts the dark bands so letters never sink into the background
  const hz = lerp(0.44, 0.62, s); // horizon line drifts with the sweep
  const tp = {x: cx + (letterSpacing ? sp / 2 : 0), y: base, textAnchor: 'middle', style: {fontFamily: font, fontSize: size, fontWeight: 400, letterSpacing: sp}};
  const steps = extrude > 0 ? Math.min(12, Math.max(3, Math.round(extrude / 2))) : 0;
  const dx = Math.cos((angle * Math.PI) / 180), dy = Math.sin((angle * Math.PI) / 180);
  const bw = m.width * 0.16, bx = cx - m.width / 2 + lerp(-0.35, 1.2, s) * m.width;
  const mix = (a, b, t) => `color-mix(in srgb, ${b} ${(t * 100).toFixed(2)}%, ${a})`;
  return (
    <AbsoluteFill style={{pointerEvents: 'none', opacity, ...style}}>
      <svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} style={{overflow: 'visible'}}>
        <defs>
          <linearGradient id={`f${id}`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={top} y2={base}>
            <stop offset="0" stopColor={chrome} />
            <stop offset={hz * 0.12} stopColor={mix(graphite, chrome, 0.25 + 0.2 * fl)} />
            <stop offset={hz * 0.5} stopColor={mix(mix(black, graphite, 0.9), chrome, 0.3 * fl)} />
            <stop offset={hz * 0.8} stopColor={mix(graphite, chrome, 0.75)} />
            <stop offset={hz * 0.95} stopColor={white} />
            <stop offset={hz} stopColor={white} />
            <stop offset={hz + 0.012} stopColor={mix(black, graphite, fl)} />
            <stop offset={lerp(hz, 1, 0.45)} stopColor={mix(mix(black, mix(graphite, chrome, 0.15), fl), deepRed, r * 0.7)} />
            <stop offset={lerp(hz, 1, 0.78)} stopColor={mix(graphite, RED, r)} />
            <stop offset={lerp(hz, 1, 0.94)} stopColor={mix(chrome, RED, r * 0.8)} />
            <stop offset="1" stopColor={mix(graphite, deepRed, r)} />
          </linearGradient>
          <linearGradient id={`b${id}`} gradientUnits="userSpaceOnUse" x1={bx - bw} x2={bx + bw} y1={top} y2={top + bw * 0.6}>
            <stop offset="0" stopColor={white} stopOpacity="0" />
            <stop offset="0.38" stopColor={white} stopOpacity="0.12" />
            <stop offset="0.42" stopColor={white} stopOpacity="0.95" />
            <stop offset="0.6" stopColor={white} stopOpacity="0.95" />
            <stop offset="0.63" stopColor={black} stopOpacity="0.55" />
            <stop offset="0.7" stopColor={white} stopOpacity="0.4" />
            <stop offset="0.73" stopColor={white} stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`e${id}`} gradientUnits="userSpaceOnUse" x1={cx - m.width / 2} x2={cx + m.width / 2} y1={top} y2={base}>
            <stop offset="0" stopColor={white} /><stop offset={clamp(s - 0.18)} stopColor={graphite} />
            <stop offset={clamp(s)} stopColor={white} /><stop offset={clamp(s + 0.18)} stopColor={graphite} />
            <stop offset="1" stopColor={chrome} />
          </linearGradient>
        </defs>
        {Array.from({length: steps}, (_, i) => {
          const t = 1 - i / steps, d = extrude * t;
          return <text key={i} {...tp} x={tp.x + dx * d} y={tp.y + dy * d} fill={mix(mix(graphite, deepRed, r * 0.7), black, i === 0 ? 0.2 : 0.35 + 0.6 * t)}>{text}</text>;
        })}
        <text {...tp} fill={`url(#f${id})`} stroke={`url(#e${id})`} strokeWidth={Math.max(1.2, size * 0.008)} strokeLinejoin="round">{text}</text>
        <text {...tp} fill={`url(#b${id})`}>{text}</text>
      </svg>
    </AbsoluteFill>
  );
};
