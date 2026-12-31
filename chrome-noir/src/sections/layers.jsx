/** Everything a shot may name in `layers`, keyed by its `c`. Adapters only: no art direction lives here. */
import React from 'react';
import {config} from '../data/configuration.js';
import {ChromeReflection, LightStreaks} from '../effects/index.js';
import {Background} from '../components/Background.jsx';
import {AbstractEnvironment} from '../components/AbstractEnvironment.jsx';
import {ParticleSystem} from '../components/ParticleSystem.jsx';
import {MicroTypography} from '../components/MicroTypography.jsx';
import {MetalStructures} from '../components/MetalStructures.jsx';
import {TwoHalves} from '../components/TwoHalves.jsx';
import {Narrative} from '../components/Narrative.jsx';

const C = config.colors, rad = Math.PI / 180;
const deg = (p = {}) => ({...p, rx: (p.rx ?? 0) * rad, ry: (p.ry ?? 0) * rad, rz: (p.rz ?? 0) * rad});
const Box = ({rotate = 0, scale = 1, x = 0, y = 0, opacity = 1, blend, children}) => (
  <div style={{position: 'absolute', inset: 0, opacity, mixBlendMode: blend, transform: rotate || scale !== 1 || x || y ? `translate(${x}%,${y}%) rotate(${rotate}deg) scale(${scale})` : undefined}}>{children}</div>
);
const box = (X) => ({rotate, scale, x, y, opacity, blend, typeProps, ctx, ...p}) => <Box {...{rotate, scale, x, y, opacity, blend}}><X absFrame={ctx.f} {...p} /></Box>;

/** Plain rectangle: hairlines, ticks, the red square, the single point. x,y = centre in %, w,h in px or '%'. */
const Bar = ({x = 50, y = 50, w = 100, h = 2, color = 'red', opacity = 1, rotate = 0}) => (
  <div style={{position: 'absolute', left: `${x}%`, top: `${y}%`, width: w, height: h, background: C[color] ?? color, opacity, transform: `translate(-50%,-50%) rotate(${rotate}deg)`}} />
);
const Bg = ({variant, color = 'black', ctx, typeProps, text, opacity = 1, ...p}) => (variant === 'flat'
  ? <div style={{position: 'absolute', inset: 0, background: C[color], opacity}} />
  : <Box opacity={opacity}><Background variant={variant} absFrame={ctx.f} {...p} /></Box>);
/** `type` = typographic settings of the word hosted in the same 3D scene (same keys as `three` in a shot). */
const Halves = ({ctx, typeProps, text, type, pose, opacity = 1, ...p}) => {
  const t = text ? typeProps(text, type ?? {}, ctx) : null;
  return <Box opacity={opacity}><TwoHalves absFrame={ctx.f} {...p} pose={deg(pose)} text={t ? text : undefined} textPose={t?.pose} textFit={1} letterPose={t?.letterPose} /></Box>;
};
export const layerTypes = {
  bg: Bg, bar: Bar, halves: Halves, metal: box(MetalStructures), env: box(AbstractEnvironment), narrative: box(Narrative),
  // burstFrame is absolute in shots.js, local in the component
  particles: ({burstFrame, ...p}) => box(ParticleSystem)({...p, burstFrame: burstFrame == null ? 0 : burstFrame - (p.ctx.f - p.ctx.t)}), micro: box(MicroTypography), streaks: box(LightStreaks), sheen: box(ChromeReflection),
};
