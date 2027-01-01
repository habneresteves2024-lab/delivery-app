/**
 * SHOTS — the picture behind the words: environment, symbol, light, camera and effects of every cut.
 * Words live in lyrics.js. Frames are ABSOLUTE, end exclusive, contiguous. How values animate: sections/engine.jsx.
 *
 *  mood     the feeling the shot is lit for (see moods.js)
 *  layers   back to front. bg = background · halves = the symbol · metal | env | narrative = worlds · particles · bar · micro · streaks · sheen
 *           `front: true` draws a layer over the type. `text: true` on halves hosts the shot's 3D word in the same scene.
 *  three    3D word: pose (degrees), light, camera, `fill` = width in % of the frame at `ref` {dist, fov, ry}
 *  camera   2D camera over everything but the background · shake · fx around the flat type
 */
import {totalFrames} from './timeline.js';
/** Keyframes: [[absolute frame, value, ease?], …]. Eases: lib/math.js. The ease of a pair is the one of its END key. */
export const kf = (keys, ease = 'linear') => ({$kf: keys, ease});
/** Instant steps: value holds from each frame on. */
export const steps = (pairs) => (c) => pairs.reduce((v, [f, x]) => (c.f >= f ? x : v), pairs[0][1]);
/** Decaying hits at the given [frame, amount]s. Linear release over `len` frames. */
export const hits = (list, len = 10) => (c) => list.reduce((v, [f, a]) => Math.max(v, c.f >= f && c.f < f + len ? a * (1 - (c.f - f) / len) ** 1.5 : 0), 0);

const MOON = {x: 1.01, y: 0.5, z: 0, scale: 0.4, ry: 14, rz: -8}; // home of the left crescent: shots 01, 02 and 32

const CLOSED = {gap: 0, crack: 0};
const SUNG = {fill: 78, ref: {dist: 5.1}, rig: 'sung'};

export const shots = [
  /* ───────────── INTRO 0–224 ───────────── */
  {id: '01', section: 'intro', start: 0, end: 87, mood: 'night', // "question": two people, and the distance a question has to cross
    layers: [{c: 'narrative', variant: 'figures', distance: [0.95, 0.6], red: kf([[0, 0], [40, 0.1], [87, 0.5]]), light: kf([[0, 0.05], [20, 0.5], [87, 0.6]]), size: 330, rim: 2.4, cy: 70}],
    camera: {zoom: [1, 1.08]}},
  {id: '02', section: 'intro', start: 87, end: 224, mood: 'intensity', // "anxious": the inside of a head at night
    flight: {nebula: {seed: 1, red: kf([[87, 0.1], [150, 0.4], [224, 0.05]]), light: 0.15, density: kf([[87, 0.2], [160, 0.5], [224, 0.2]])}, threads: 1,
      objects: [{word: 'anxious.1', kind: 'halves', offset: {x: 0, y: 0, z: -2.2}, size: 1.9, from: 118, to: 224, state: {gap: 0.03, crack: kf([[136, 0], [205, 0.8]]), explode: kf([[204, 0], [224, 0.7]]), inner: 0.5, red: 0.5, key: 0.6, thread: 0}}]},
    shake: hits([[96, 0.25], [146, 0.3], [205, 0.5]], 14)},

  /* ───────────── MOVEMENT 224–419 ───────────── */
  {id: '03', section: 'movement', start: 224, end: 297, mood: 'longing', // "lips … winter": a cold mouth, and frost
    flight: {nebula: {seed: 10, red: 0.06, light: 0.14, density: 0.15}, threads: 0, anchor: {dist: [1.9, 1.6], y: -0.45, yaw: [-16, 10]},
      objects: [{word: 'anchor', kind: 'lips', size: 1.15, radius: 1.2, state: {open: kf([[224, 0.5], [240, 0.1], [262, 0.45], [297, 0.1]], 'inOut'), red: 0.12, key: 1}}]},
    layers: [{c: 'particles', variant: 'dust', count: 170, intensity: 1, front: true}]},
  {id: '04', section: 'movement', start: 297, end: 419, mood: 'love', // "passion … lost": red everywhere, then too much room
    flight: {nebula: {seed: 2, red: kf([[297, 0.5], [320, 1], [351, 0.7], [419, 0.25]]), light: kf([[297, 0.3], [320, 0.5], [419, 0.12]]), density: kf([[297, 0.5], [340, 0.75], [405, 0.3], [419, 0.1]])}, threads: 0.6,
      objects: [{word: 'lost.0', offset: {x: 0, y: 0, z: -1.6}, size: 1.9, from: 297, to: 362, state: {...CLOSED, inner: kf([[297, 0.4], [320, 1]]), red: 1, key: 0.7}},
        {word: 'lost.1', offset: {x: 1.9, y: 1.3, z: -3}, size: 1.4, from: 345, to: 419, state: {only: 'left', inner: 0, red: 0.3, key: 0.8}}]}},

  /* ───────────── IMPACT 419–647 · chorus, first time ───────────── */
  {id: '10', section: 'impact', start: 419, end: 534, mood: 'intensity', // "hours": falling through a clock · "know": a signal goes out
    flight: {nebula: {seed: 3},
      objects: [{word: 'hours.0', kind: 'clock', offset: {x: 0.6, y: 0, z: -1.5}, size: 2.6, radius: 1.2, from: 419, to: 480, state: {hours: kf([[419, 9], [473, 13.5]], 'outCubic'), red: 0.7}},
        {word: 'hours.1', kind: 'clock', offset: {x: 0, y: 0, z: -2.4}, rot: {x: 0, y: 24, z: 0}, size: 2.4, radius: 1.2, from: 440, to: 490, state: {hours: kf([[440, 2], [490, 8]]), red: 0.5}},
        {word: 'know.1', kind: 'rings', offset: {x: 0, y: 0, z: -1}, size: 1.5, radius: 3, from: 486, to: 545, state: {phase: kf([[490, 0], [545, 4]]), r0: 0.4, r1: 2.8, red: 0.5}}]},
    shake: hits([[419, 0.7], [459, 0.35]], 10)},
  {id: '12', section: 'impact', start: 534, end: 647, mood: 'longing', // "ask": held by one thread · "alone": one of them leaves
    flight: {nebula: {seed: 4},
      objects: [{word: 'ask.1', offset: {x: 0, y: 0, z: -1.5}, size: 1.8, from: 552, to: 600, state: {gap: kf([[555, 0.2], [590, 0.55]]), inner: 0.7, red: 0.5, key: 0.9, thread: 1}},
        {word: 'alone.1', offset: {x: 0, y: 0, z: -1.7}, size: 1.9, from: 600, to: 647, state: {gap: 0.35, inner: 0.1, red: 0.2, key: 0.9, thread: 0, rightPose: {x: kf([[609, 0], [647, 3.4]], 'inQuint'), z: kf([[609, 0], [647, -2]]), ry: kf([[609, 0], [647, 1.2]])}}}]},
    shake: hits([[588, 0.35]], 10)},

  /* ───────────── EXPERIMENT 647–875 ───────────── */
  {id: '14', section: 'experiment', start: 647, end: 758, mood: 'love', // "rest": the fall stops in a heart · "lips": the heart turns into a mouth
    flight: {nebula: {seed: 5},
      objects: [{word: 'rest.1', offset: {x: 0, y: 0, z: -1.7}, rot: {x: 0, y: 0, z: 80}, size: 1.9, from: 668, to: 712, state: {gap: kf([[668, 0.6], [682, 0, 'inQuint']]), inner: 1, red: 0.7, key: 0.8}},
        {word: 'lips.1', kind: 'lips', offset: {x: 0, y: 0, z: -1.3}, size: 2.6, radius: 1.2, from: 719, to: 758, state: {open: kf([[719, 0], [728, 0.8], [737, 0.1], [747, 0.9], [758, 0.3]], 'inOut'), red: 1, key: 0.9}}]},
    shake: hits([[647, 0.5], [736, 0.25]], 10)},
  {id: '16', section: 'experiment', start: 758, end: 875, mood: 'hope', // "eternal bliss": rings without end · "glad to know": whole, then the ground goes
    flight: {nebula: {seed: 6},
      objects: [{word: 'bliss.0', kind: 'rings', offset: {x: 0, y: 0, z: -1.2}, size: 1.4, radius: 3, from: 750, to: 800, state: {phase: kf([[750, 0], [800, 2.5]]), tilt: 0.5, r0: 0.8, r1: 2.6, red: 0.5}},
        {word: 'bliss.1', kind: 'rings', offset: {x: 0, y: 0, z: -0.8}, size: 1.4, radius: 3, from: 780, to: 832, state: {phase: kf([[780, 0], [832, 3]]), tilt: 0.9, r0: 0.9, r1: 2.6, red: 0.8}},
        {word: 'glad.1', offset: {x: 0, y: 0, z: -1.5}, size: 1.9, from: 826, to: 875, state: {gap: 0, crack: kf([[850, 0], [866, 0.6]]), explode: kf([[865, 0], [875, 0.4]]), inner: 1, red: 0.7, key: 0.8}}]},
    shake: hits([[788, 0.4], [866, 0.6]], 10)},

  /* ───────────── 875–1103 · chorus, second time, to an empty room ───────────── */
  {id: '23', section: 'experiment', start: 875, end: 929, mood: 'loneliness', // the clock, enormous and slow
    flight: {nebula: {seed: 7, red: 0.05, light: 0.12, density: 0.15}, threads: 0,
      objects: [{word: 'hours2.0', kind: 'clock', offset: {x: 0, y: 0, z: -1.6}, size: 3.1, radius: 1.2, from: 875, to: 929, state: {hours: [10.02, 10.14], red: 0.05, key: 0.75}}]}},
  {id: '26', section: 'experiment', start: 929, end: 990, mood: 'longing', // telling it to a light that is leaving
    layers: [
      {c: 'bg', variant: 'void', light: 0, red: 0},
      {c: 'narrative', variant: 'recedingLight', distance: kf([[929, 0.05], [990, 0.85]]), red: 1, light: kf([[929, 0.45], [990, 0.2]]), cx: 50, cy: 62},
    ],
    camera: {zoom: [1.04, 1]}},
  {id: '24', section: 'experiment', start: 990, end: 1044, mood: 'sadness', // asking, while the thread gives
    layers: [
      {c: 'bg', variant: 'void', light: 0.05, red: 0},
      {c: 'particles', variant: 'dust', count: 40},
      {c: 'halves', gap: kf([[990, 0.12], [1005, 0.62], [1044, 1]]), crack: 0.25, pose: {scale: 1.05}, camera: {z: 5, fov: 35},
        light: {red: kf([[990, 0.5], [1044, 0.1]]), key: [0.8, 0.6], sweep: [0.55, 0.3], inner: kf([[990, 0.6], [1044, 0]])}},
    ],
    camera: {zoom: [1.06, 1]}},
  {id: '25', section: 'experiment', start: 1044, end: 1103, mood: 'loneliness', // a whole city lit, and none of the windows is the right one
    layers: [
      {c: 'narrative', variant: 'city', distance: [0.45, 0.55], light: kf([[1044, 0.45], [1082, 0.45], [1095, 0.04]]), red: 0},
      {c: 'narrative', variant: 'figureAlone', distance: 0.8, light: kf([[1044, 0.9], [1088, 0.9], [1099, 0]]), red: 0, cx: 72, size: 440, rim: 2.2, backdrop: false, front: true},
    ],
    camera: {zoom: [1, 1.03]}},

  /* ───────────── RED ZONE 1103–1335 · it comes back all at once ───────────── */
  {id: '28', section: 'redzone', start: 1103, end: 1214, mood: 'intensity',
    flight: {nebula: {seed: 8, density: 0.65},
      objects: [{word: 'rest2.0', offset: {x: 0, y: 0.05, z: -1.4}, size: 2.1, from: 1103, to: 1146, state: {gap: 0, explode: kf([[1103, 0.7], [1132, 0, 'inQuint']]), crack: 0.4, inner: kf([[1103, 0.3], [1132, 1]]), red: 1, key: 0.9}},
        {word: 'lips2.1', kind: 'lips', offset: {x: 0, y: 0, z: -1.3}, size: 3, radius: 1.2, from: 1174, to: 1214, state: {open: kf([[1174, 0], [1184, 0.9], [1193, 0.1], [1204, 1], [1214, 0.4]], 'inOut'), red: 1.2, key: 1}}]},
    shake: hits([[1103, 0.8], [1132, 0.4], [1192, 0.35]], 12)},
  {id: '31', section: 'redzone', start: 1214, end: 1274, mood: 'love', // "eternal": for two bars everything is held
    layers: [
      {c: 'bg', variant: 'redglow', red: 0.5, light: 0.12},
      {c: 'streaks', progress: [0.05, 0.95], count: 8, amount: 0.5},
      {c: 'halves', text: true, gap: kf([[1214, 0.7], [1232, 0.55], [1246, 0.62], [1274, 0.75]], 'inOut'), tilt: [0.14, -0.1], pose: {scale: 1},
        leftPose: {x: -0.8, z: 0.2}, rightPose: {x: 0.5, z: -0.6}, camera: {z: [5.7, 5], fov: 35},
        light: {red: kf([[1214, 0.9], [1274, 0.7]]), key: 1.5, fill: 0.9, sweep: [0, 2], inner: 1},
        type: {...SUNG, pose: {ry: [-9, 7], rx: [4, -3]}}},
      {c: 'particles', variant: 'embers', count: 100, front: true},
    ],
    camera: {zoom: 1}, shake: hits([[1244, 0.4]], 10)},
  {id: '33', section: 'redzone', start: 1274, end: 1335, mood: 'hope', // "glad to know": two that rest as one
    flight: {nebula: {seed: 9, red: kf([[1274, 0.6], [1335, 0.05]]), light: kf([[1274, 0.35], [1335, 0.03]]), density: kf([[1274, 0.45], [1335, 0.05]])}, threads: 0.5,
      objects: [{word: 'glad2.1', offset: {x: 0, y: 0, z: -1.8}, size: 2, from: 1288, to: 1335, state: {gap: 0, inner: kf([[1288, 1], [1335, 0.2]]), red: kf([[1288, 0.7], [1335, 0.1]]), key: kf([[1288, 0.9], [1335, 0.3]])}}]}},

  /* ───────────── OUTRO 1335–end · silence, one light stays on ───────────── */
  {id: '32', section: 'outro', start: 1335, end: totalFrames, mood: 'longing',
    layers: [
      {c: 'bg', variant: 'floor', light: 0.1, red: kf([[1335, 0.1], [1385, 0]])},
      {c: 'halves', only: 'left', text: true, camera: {z: kf([[1335, 5.15], [1430, 5]]), fov: 35}, pose: MOON,
        light: {red: 0, key: kf([[1335, 0.3], [1358, 1.25]]), fill: kf([[1335, 0.1], [1358, 0.55]]), sweep: kf([[1335, 0.1], [1375, 0.45], [1420, 0.72]]), inner: 0},
        textDepth: 0.16, textBevel: 0.022,
        type: {fill: 74, ref: {dist: 5}, pose: {y: -0.5, z: kf([[1335, -0.4], [1430, 0]]), ry: kf([[1335, -8], [1400, 0]])}}},
    ],
    camera: {zoom: 1}},
];
shots[shots.length - 1].end = totalFrames;

/** The only full-frame flashes allowed. At most 2 onsets in any 30 frames. */
export const flashes = [
  {frame: 419, color: 'chrome', amount: 0.3, decay: 4}, {frame: 588, color: 'red', amount: 0.25, decay: 5}, {frame: 788, color: 'red', amount: 0.3, decay: 5},
  {frame: 1192, color: 'red', amount: 0.35, decay: 5}, {frame: 1244, color: 'red', amount: 0.35, decay: 6},
];
/** Global finish. `fade` = whole picture to black, `titleFade` = the title goes first, the moon last. */
export const finish = {bloom: 0.45, dust: kf([[0, 0.55], [186, 0.5], [292, 0.2], [860, 0.2], [900, 0.4], [1103, 0.2], [1335, 0.45]]), grain: 0.3, vignette: 0.55, titleFade: [1389, 1420], fade: [1395, 1430]};
