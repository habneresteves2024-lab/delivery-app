import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {config} from '../data/configuration.js';
import * as FX from '../effects/index.js';
const c = config.colors, f = config.fonts;

/** Test plate: chrome gradient word, thin type, hairlines, a red bar, a dark gradient. */
const Plate = ({moving}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: `radial-gradient(70% 60% at 50% 60%, ${c.graphite}, ${c.black})`}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: 250, textAlign: 'center', font: `520px/1 ${f.massive}`, transform: moving ? `translateX(${(frame % 40) * 46 - 700}px)` : undefined,
        background: `linear-gradient(180deg, ${c.white} 12%, ${c.chrome} 38%, ${c.graphite} 54%, ${c.chrome} 58%, ${c.white} 88%)`, WebkitBackgroundClip: 'text', color: 'transparent'}}>CHROME</div>
      <div style={{position: 'absolute', left: 120, top: 110, font: `500 34px/1 ${f.text}`, color: c.chrome, letterSpacing: 14}}>SIGNAL / STEEL / VOLTAGE</div>
      <div style={{position: 'absolute', left: 120, bottom: 110, font: `22px/1 ${f.mono}`, color: c.chrome}}>REF 00.17 — OPTICAL TEST PLATE</div>
      <div style={{position: 'absolute', right: 120, bottom: 110, width: 420, height: 26, background: c.red}} />
      <div style={{position: 'absolute', left: 120, right: 120, top: 190, height: 2, background: c.chrome, opacity: 0.5}} />
    </AbsoluteFill>
  );
};
const wrap = (E, props = {}) => (a) => <E amount={a} {...props}><Plate /></E>;
const over = (E, map = (a) => ({amount: a})) => (a) => <AbsoluteFill><Plate /><E {...map(a)} /></AbsoluteFill>;
export const effects = {
  none: () => <Plate />,
  split: wrap(FX.RGBSplit), split60: wrap(FX.RGBSplit, {angle: 60}), aberration: wrap(FX.ChromaticAberration),
  glitch: wrap(FX.Glitch, {seed: 'a'}), hdisp: wrap(FX.HorizontalDisplacement, {seed: 'b'}), distort: wrap(FX.Distort),
  blur: wrap(FX.DirectionalBlur), blur35: wrap(FX.DirectionalBlur, {angle: 35}),
  shake: wrap(FX.CameraShake), impact: wrap(FX.ScaleImpact),
  camera: (a) => <FX.Camera x={120 * a} zoom={1 + 0.2 * a} ry={-24 * a} rx={8 * a} rotate={3 * a}><Plate /></FX.Camera>,
  trail: (a) => <FX.MotionTrail samples={6} shutter={a}><Plate moving /></FX.MotionTrail>,
  echo: (a) => <FX.MotionTrail samples={5} shutter={a * 8}><Plate moving /></FX.MotionTrail>,
  reflection: over(FX.ChromeReflection, (a) => ({progress: a >= 1 ? 0.62 : a})),
  flash: over(FX.LightFlash), flashchrome: over(FX.LightFlash, (a) => ({amount: a, color: 'chrome', x: 70, y: 35})),
  streaks: over(FX.LightStreaks, (a) => ({progress: a >= 1 ? 0.6 : a, count: 6})),
  grain: over(FX.FilmGrain), vignette: over(FX.Vignette), letterbox: over(FX.Letterbox), scanlines: over(FX.Scanlines),
  bloom: wrap(FX.Bloom), flare: over(FX.AnamorphicFlare), dust: over(FX.FilmDust),
};
// Sheet: frames 0,1,2 of each effect id hold amount 0 / 0.3 / 1. demo-<id>
const AMOUNTS = [0, 0.3, 1];
const list = Object.entries(effects);
const All = () => { const n = useCurrentFrame(); return list[Math.floor(n / 3)][1](AMOUNTS[n % 3]); };
const Finish = () => {
  const n = useCurrentFrame();
  const k = Math.pow(0.5, (n % 30) / 5);
  return (
    <AbsoluteFill>
      <FX.CameraShake amount={k} seed="fin"><FX.Glitch amount={k * 0.7} seed="fin"><FX.ChromaticAberration amount={0.35}><Plate /></FX.ChromaticAberration></FX.Glitch></FX.CameraShake>
      <FX.LightFlash amount={k * 0.8} x={62} y={52} /><FX.LightStreaks progress={(n % 30) / 30} count={5} />
      <FX.Vignette amount={0.6} /><FX.FilmGrain amount={0.4} />
    </AbsoluteFill>
  );
};
const Intro = () => {
  const n = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: c.black}}>
      <FX.Bloom amount={0.8}><div style={{position: 'absolute', left: 0, right: 0, top: 470, textAlign: 'center', font: `120px/1 ${f.serif ?? f.text}`, letterSpacing: 10, color: n < 20 ? c.white : c.red}}>AFTER DARK</div></FX.Bloom>
      <FX.FilmDust amount={0.6} absFrame={n} /><FX.Vignette amount={0.6} /><FX.FilmGrain amount={0.35} />
    </AbsoluteFill>
  );
};
// Mount audit: every wrapper toggles 0 ↔ active; children must log exactly one mount.
const Child = () => { React.useEffect(() => { console.log('ARTES-MOUNT'); }, []); return <Plate />; };
const Mount = () => {
  const a = useCurrentFrame() % 2 ? 0.5 : 0;
  return ['RGBSplit', 'ChromaticAberration', 'Glitch', 'HorizontalDisplacement', 'Distort', 'DirectionalBlur', 'CameraShake', 'ScaleImpact', 'Bloom'].reduce((kids, k) => { const E = FX[k]; return <E amount={a}>{kids}</E>; }, <FX.Camera x={a}><Child /></FX.Camera>);
};
const bench = (id, render) => ({id: `bench-${id}`, component: () => render(0.6), durationInFrames: 60});
export const demos = [
  {id: 'artes', component: All, durationInFrames: list.length * 3},
  {id: 'artes-finish', component: Finish, durationInFrames: 60},
  {id: 'artes-intro', component: Intro, durationInFrames: 60},
  {id: 'artes-mount', component: Mount, durationInFrames: 6},
  ...list.map(([id, r]) => bench(id, r)),
];
