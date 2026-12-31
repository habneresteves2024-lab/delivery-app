import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {config} from '../data/configuration.js';
import {Chrome3D} from '../components/Chrome3D.jsx';
import {ChromeText} from '../components/ChromeText.jsx';
import {MetalStructures} from '../components/MetalStructures.jsx';
import {TwoHalves} from '../components/TwoHalves.jsx';
const Bg = ({children}) => <AbsoluteFill style={{background: config.colors.black}}>{children}</AbsoluteFill>;
// one case per frame: a contact sheet of states
const cases = [
  {text: 'CHROME'},
  {text: 'CHROME', light: {sweep: 0.25}},
  {text: 'CHROME', light: {sweep: 0.8, red: 1}},
  {text: 'NOIR', pose: {ry: 0.6, rx: 0.12, scale: 1.3}},
  {text: 'NOIR', pose: {ry: -0.75, rx: -0.2, scale: 1.4}, light: {red: 1}},
  {text: 'R', pose: {scale: 2.4, ry: 0.35, rx: 0.1}},
  {text: 'AFTER DARK', bend: 0.9, pose: {ry: 0.2}},
  {text: 'IMPACT', pose: {rx: -0.5}, camera: {y: -1, z: 4}},
  {text: 'FRACTURE', explode: 0.001},
  {text: 'FRACTURE', explode: 0.12},
  {text: 'NOIR', explode: 0.4, pose: {scale: 1.4}, light: {red: 1}},
  {text: 'NOIR', explode: 0.9, pose: {scale: 1.4}},
];
const Cases = () => { const f = useCurrentFrame(); return <Bg><Chrome3D {...cases[f % cases.length]} /></Bg>; };
const Spin = () => { const f = useCurrentFrame(); return <Bg><Chrome3D text="CHROME" pose={{ry: f * 0.05, scale: 1.25}} light={{sweep: f / 40}} /></Bg>; };
const Blast = () => { const f = useCurrentFrame(); return <Bg><Chrome3D text="FRACTURE" explode={f / 30} /></Bg>; };
const Blank = () => <Bg />;
const V = ['monolith', 'rings', 'blades', 'corridor'];
const Structures = () => { const f = useCurrentFrame(); return <Bg><MetalStructures key={Math.floor(f / 10)} variant={V[Math.floor(f / 10) % 4]} progress={(f % 10) / 9} red={0.6} absFrame={f} /></Bg>; };
const tcases = [{}, {sweep: 0.15}, {sweep: 0.8, red: 1}, {text: 'AFTER DARK', sweep: 0.35, fontSize: 500, extrude: 30}, {text: 'VELVET', font: config.fonts.condensed, fontSize: 420, red: 0.5}, {text: 'A VERY LONG LINE OF CHROME', extrude: 6}];
const Text2D = () => <Bg><ChromeText {...tcases[useCurrentFrame() % tcases.length]} /></Bg>;
const hcases = [
  {}, {gap: 0.5}, {gap: 1}, {spin: 0.6, tilt: 0.08}, {crack: 0.4, light: {inner: 1}}, {crack: 1, spin: -0.4, light: {inner: 1}},
  {explode: 0.15, light: {inner: 1}}, {explode: 0.7, light: {inner: 1}}, {only: 'left', tilt: -0.35, light: {inner: 0, red: 0}},
  {text: 'NOIR', textPose: {z: 0}, spin: 0.9, pose: {scale: 1.25}}, {text: 'AFTER DARK', textPose: {z: -0.6}, gap: 0.12, light: {inner: 1}}, {spin: 1.2, light: {sweep: 0.8}},
];
// frame-to-frame continuity: intact vs barely broken must match; cracked halves drift apart
const qcases = [{spin: 0.3}, {spin: 0.3, crack: 1e-5}, {gap: 0.6}, {gap: 0.6, crack: 1e-5}, {gap: 0.35, crack: 0.8, light: {inner: 1}}, {gap: 1, crack: 0.8, light: {inner: 1}}];
const Qa = () => { const f = useCurrentFrame(); return <Bg>{f < 6 ? <TwoHalves {...qcases[f]} /> : <Chrome3D text="FRACTURE" explode={f === 6 ? 0 : 1e-6} />}</Bg>; };
const GAPS = [0.05, 0.2, 0.45, 0.68, 0.71, 0.74, 0.8, 0.9, 1];
const Thread = () => { const f = useCurrentFrame(); return <Bg><TwoHalves gap={GAPS[f]} light={{inner: 0.8}} /></Bg>; };
const Halves = () => <Bg><TwoHalves {...hcases[useCurrentFrame() % hcases.length]} /></Bg>;
const Orbit = () => { const f = useCurrentFrame(); return <Bg><TwoHalves spin={f * 0.08} crack={f / 30} text="NOIR" /></Bg>; };
const FILL = [0, 0.5, 1];
const Fill = () => { const f = useCurrentFrame(), light = {fill: FILL[f % 3]}; return <Bg>{f < 3 ? <Chrome3D text="CHROME" light={light} /> : f < 6 ? <TwoHalves text="NOIR" gap={0.5} light={light} /> : <ChromeText light={light} />}</Bg>; };
export const demos = [
  {id: 'fill', component: Fill, durationInFrames: 9},
  {id: 'thread', component: Thread, durationInFrames: 9},
  {id: 'qa', component: Qa, durationInFrames: 8},
  {id: 'halves', component: Halves, durationInFrames: hcases.length},
  {id: 'orbit', component: Orbit, durationInFrames: 30},
  {id: 'structures', component: Structures, durationInFrames: 40},
  {id: 'chrometext', component: Text2D, durationInFrames: tcases.length},
  {id: 'chrome3d', component: Cases, durationInFrames: cases.length},
  {id: 'spin', component: Spin, durationInFrames: 40},
  {id: 'blast', component: Blast, durationInFrames: 30},
  {id: 'blank', component: Blank, durationInFrames: 30},
];
