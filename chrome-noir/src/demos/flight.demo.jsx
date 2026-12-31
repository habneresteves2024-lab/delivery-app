import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FlightWorld} from '../components/FlightWorld.jsx';
import {createTwoHalves} from '../lib/three/twoHalves.js';
import {prog} from '../lib/math.js';
import {config} from '../data/configuration.js';
const words = [
  {text: 'NOIR', start: 10, material: 'chrome', emphasis: 1, mood: 'love', burst: true},
  {text: 'AFTER', start: 53, mood: 'night'},
  {text: 'DARK', start: 82, mood: 'intensity'},
  {text: 'ORBIT', start: 110, letterIn: 'spin', material: 'chrome', mood: 'love'},
  {text: 'HALF', start: 139, via: 'counter', mood: 'intensity'},
  {text: 'HOLLOW', start: 168, material: 'outline', mood: 'sadness'},
  {text: 'VELVET', start: 197, letterIn: 'rise', mood: 'love'},
  {text: 'ONE', start: 225, letterIn: 'scatter', emphasis: 1, mood: 'intensity', end: 280},
];
const objects = [{id: 'heart', word: 6, offset: {x: 0, y: 0, z: -2.2}, size: 1.3, from: 180, state: (t) => ({gap: 0.5 * (1 - prog(t, 190, 215)), inner: 0.8, time: t})  , create: () => createTwoHalves({seed: 'flight'})}];
const Demo = () => <AbsoluteFill style={{background: config.colors.black}}><FlightWorld words={words} objects={objects} /></AbsoluteFill>;
export const demos = [{id: 'flight', component: Demo, durationInFrames: 280}];
