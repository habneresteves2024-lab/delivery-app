import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {config} from '../data/configuration.js';
import {Background} from '../components/Background.jsx';
import {AbstractEnvironment} from '../components/AbstractEnvironment.jsx';
import {ParticleSystem} from '../components/ParticleSystem.jsx';
import {MicroTypography} from '../components/MicroTypography.jsx';
import {Narrative} from '../components/Narrative.jsx';
import {Nebula, Threads} from '../components/Nebula.jsx';

const SEG = 60; // frames per variant; n*60 + 30 is the hold
const ABS = 500; // offset into the dense part of the song
const Head = ({children, size = 380}) => (
  <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', fontFamily: config.fonts.massive, fontSize: size, lineHeight: 1, color: config.colors.chrome}}>{children}</AbsoluteFill>
);
const seq = (list, render) => () => {
  const f = useCurrentFrame(), i = Math.min(list.length - 1, Math.floor(f / SEG));
  return <AbsoluteFill style={{background: config.colors.black}}>{render(list[i], (f % SEG) / (SEG - 1), f + ABS, i)}</AbsoluteFill>;
};
const bgs = [['void', 0, 0.1], ['floor', 0, 0.2], ['floor', 0.6, 0.1], ['fog', 0, 0.16], ['fog', 0.6, 0.08], ['haze', 0, 0.16], ['haze', 0.5, 0.1], ['redglow', 0.8, 0.1]];
const envs = ['lasers', 'frames', 'circles', 'grid', 'technical', 'beams', 'blades', 'crosshair', 'isometric', 'barcode'];
const parts = ['dust', 'sparks', 'embers', 'shards', 'rain'];
const micros = ['corners', 'timecode', 'column', 'ticker', 'spec', 'coordinates', 'line'];
const story = [ // the storyboard's exact uses
  () => <AbstractEnvironment variant="lasers" legs={2} intensity={0.5} />,
  () => <AbstractEnvironment variant="barcode" pin={9} intensity={0.6} />,
  () => <AbstractEnvironment variant="frames" rotate={12} intensity={0.4} />,
  (p, f) => <AbstractEnvironment variant="crosshair" progress={0.5} absFrame={f} keys={[[180, 71, 36], [207, 28, 66]]} intensity={0.6} />,
  (p, f) => <><MicroTypography variant="spec" x={5} y={64} label="TWO TEMPI" absFrame={f} /><MicroTypography variant="coordinates" x={60} y={64} label="SIGNAL 01" absFrame={f} /><MicroTypography variant="timecode" x={50} y={94} absFrame={f} /></>,
];
const N = (props) => (p, f) => <Narrative progress={p} absFrame={f} {...props} />;
const scenes = [
  N({variant: 'figures'}), N({variant: 'figures', distance: 0.02}), N({variant: 'figureAlone'}), N({variant: 'moon'}),
  N({variant: 'city'}), N({variant: 'recedingLight'}), N({variant: 'reflection'}), N({variant: 'reflection', text: 'NOIR'}),
  N({variant: 'fogText', text: 'AFTER DARK'}), N({variant: 'figures', distance: 0.3, children: <Head size={420}>NOIR</Head>}),
];
const rims = [
  N({variant: 'figures', size: 250, distance: 0.6, rim: 2}), N({variant: 'figures', size: 300, distance: 0.05, rim: 2}),
  (p, f) => <><Narrative variant="city" progress={p} absFrame={f} /><Narrative variant="figureAlone" progress={p} absFrame={f} size={380} rim={2} backdrop={false} /></>,
  N({variant: 'figures', size: 300, distance: 0.6}),
];
const gathers = [{shape: 'heart', red: 0.5}, {shape: 'crescent', red: 0.05}, {shape: 'VELVET'}];
const flight = (f) => { const k = f / 60; return {x: 0.35 * Math.sin(k * 0.7), y: 0.2 * Math.cos(k * 0.9), z: k * 0.5, roll: 22 * Math.sin(k * 0.8), zoom: 1 + 0.15 * Math.sin(k)}; };
const whip = (f) => ({...flight(f), x: flight(f).x + 0.06 * f});
const nebulas = [
  (p, f) => <Nebula absFrame={f} camera={flight(f)} />, (p, f) => <Nebula absFrame={f} camera={flight(f)} density={0.9} red={1} />,
  (p, f) => <Nebula absFrame={f} camera={flight(f)} density={0.25} red={0.35} light={0.25} />, (p, f) => <Nebula absFrame={f} camera={flight(f)} red={0} light={0.3} />,
  (p, f) => <><Nebula absFrame={f} camera={whip(f)} prevCamera={whip(f - 1)} /><Threads variant="burst" progress={p * 2} absFrame={f} /><Head>STEEL</Head></>,
  (p, f) => <><Nebula absFrame={f} camera={flight(f)} /><Threads from={{x: 22, y: 45}} to={{x: 78, y: 55}} progress={p * 2.4} tension={p} fray={p} snap={Math.max(0, p * 3 - 2)} absFrame={f} /></>,
];
export const demos = [
  {id: 'desenho-rim', durationInFrames: rims.length * SEG, component: seq(rims, (r, p, f) => r(p, f))},
  {id: 'desenho-nebula', durationInFrames: nebulas.length * SEG, component: seq(nebulas, (r, p, f) => r(p, f))},
  {id: 'desenho-bg', durationInFrames: bgs.length * SEG, component: seq(bgs, ([v, r, l], p, f) => <Background variant={v} red={r} light={l} absFrame={f} />)},
  {id: 'desenho-env', durationInFrames: envs.length * SEG, component: seq(envs, (v, p, f) => <AbstractEnvironment variant={v} progress={p} absFrame={f} />)},
  {id: 'desenho-envtype', durationInFrames: envs.length * SEG, component: seq(envs, (v, p, f) => <><Background variant={v === 'beams' ? 'floor' : 'void'} absFrame={f} /><AbstractEnvironment variant={v} progress={p} absFrame={f} intensity={0.5} /><Head>STEEL</Head></>)},
  {id: 'desenho-particles', durationInFrames: parts.length * SEG, component: seq(parts, (v, p, f, i) => <><Background absFrame={f} /><ParticleSystem variant={v} absFrame={f} burstFrame={i * SEG + 15} /></>)},
  {id: 'desenho-gather', durationInFrames: gathers.length * SEG, component: seq(gathers, (g, p, f) => <><Background absFrame={f} light={0.05} /><ParticleSystem variant="gather" {...g} progress={p} absFrame={f} /></>)},
  {id: 'desenho-micro', durationInFrames: micros.length * SEG, component: seq(micros, (v, p, f) => <><Background variant="haze" absFrame={f} /><Head>NOIR</Head><MicroTypography variant={v} absFrame={f} /></>)},
  {id: 'desenho-story', durationInFrames: story.length * SEG, component: seq(story, (r, p, f) => <><Background absFrame={f} />{r(p, f)}</>)},
  {id: 'desenho-narrative', durationInFrames: scenes.length * SEG, component: seq(scenes, (r, p, f) => r(p, f))},
];
