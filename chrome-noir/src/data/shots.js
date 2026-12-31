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
const HEART = {rx: -6, ry: -14}; // pose shared by 09 and 10
const HEARTCAM = {z: 5.4, fov: 28};
const DRIFT = {z: 5, fov: 35}; // lens shared by 22 and 23
const horizon = {c: 'bar', x: 50, y: 63, w: '100%', h: 2, color: 'red', opacity: 0.85};

export const shots = [
  /* ───────────── INTRO 0–186 · one light, then a second ───────────── */
  {id: '01', section: 'intro', start: 0, end: 52, mood: 'night', // someone is awake while everything else sleeps
    layers: [
      {c: 'bg', variant: 'void', light: [0, 0.05], red: 0},
      {c: 'halves', only: 'left', gap: 0, inner: 0, pose: MOON, light: {red: 0, key: [0, 0.35], sweep: [0, 0.3], inner: 0}},
    ],
    camera: {zoom: [1, 1.03]}},
  {id: '02', section: 'intro', start: 52, end: 105, mood: 'night', // a signature left under a moon
    layers: [
      {c: 'bg', variant: 'void', light: 0.05, red: 0},
      {c: 'halves', only: 'left', gap: 0, inner: 0, pose: MOON, light: {red: 0, key: [0.35, 0.6], sweep: [0.3, 0.7], inner: 0}},
    ],
    camera: {zoom: [1.03, 1.06]}},
  {id: '03', section: 'intro', start: 105, end: 186, mood: 'hope', // far away, there is somebody else
    layers: [
      {c: 'narrative', variant: 'figures', distance: [1, 0.72], red: kf([[105, 0], [132, 0], [175, 0.5]]), light: kf([[105, 0.04], [130, 0.2], [186, 0.14]]), size: 190},
    ],
    camera: {zoom: [1, 1.04]}},

  /* ───────────── MOVEMENT 186–419 · approach ───────────── */
  {id: '04', section: 'movement', start: 186, end: 238, mood: 'night', // a decision to go out
    layers: [{c: 'bg', variant: 'void', light: 0.05, red: 0}, horizon],
    fx: {blur: {amount: kf([[186, 1], [198, 0]], 'outQuint')}, rgb: {amount: kf([[186, 0.25], [198, 0]])}},
    camera: {zoom: 1}},
  {id: '05', section: 'movement', start: 238, end: 292, mood: 'night', // steps, one after another
    layers: [{c: 'bg', variant: 'void', light: 0.05, red: 0}, horizon],
    fx: {trail: {samples: 4, shutter: 0.8}},
    camera: {zoom: 1, x: [0, -19]}},
  /* one continuous flight: closing a distance, then falling, then the instant before contact */
  {id: '06', section: 'movement', start: 292, end: 419, mood: 'hope',
    flight: {nebula: {seed: 2, density: kf([[292, 0.15], [405, 0.4], [418, 0.1]])},
      objects: [{word: 'gravity', offset: {x: 0, y: 0, z: -3.2}, size: 1.5, from: 372, to: 419, state: {gap: kf([[372, 0.7], [418, 0.1, 'inQuint']]), inner: 0.9, red: 0.3, key: 0.7, thread: 1}}]}},

  /* ───────────── IMPACT 419–647 · contact ───────────── */
  {id: '10', section: 'impact', start: 419, end: 590, mood: 'love', // two masses lock; from there the camera cannot stop
    flight: {nebula: {seed: 3},
      objects: [{word: 'two', offset: {x: 0, y: 0.05, z: -0.9}, size: 1.5, from: 419, to: 482, state: {gap: 0, inner: kf([[419, 0.5], [447, 1]]), red: 0.5, key: 1}}]},
    shake: hits([[419, 0.7]], 10)},
  {id: '14', section: 'impact', start: 590, end: 647, mood: 'intensity', // hitting the bottom, and the first damage
    flight: {nebula: {seed: 4}}, shake: hits([[590, 0.3], [619, 0.5]], 10)},

  /* ───────────── EXPERIMENT 647–875 · nothing fits together any more ───────────── */
  {id: '16', section: 'experiment', start: 647, end: 761, mood: 'intensity', // half a word, a gap, and two bodies still circling
    flight: {nebula: {seed: 5},
      objects: [{word: 'orbit', offset: {x: 0, y: 0, z: 0}, size: 1.1, from: 690, to: 770, state: {gap: kf([[704, 0], [761, 0.06]]), crack: steps([[704, 0], [733, 0.15], [747, 0.3]]), spin: kf([[690, -0.9], [761, 2.54]]), inner: 0.6, red: 0.4, key: 0.9, thread: 0}}]}},
  {id: '19', section: 'experiment', start: 761, end: 847, mood: 'sadness', // the same word with nothing inside, and nobody answers
    flight: {nebula: {seed: 6}}},
  {id: '22', section: 'experiment', start: 847, end: 875, mood: 'intensity', // it gives way in blows
    layers: [
      {c: 'bg', variant: 'void', light: 0, red: 0},
      {c: 'halves', gap: 0, crack: steps([[847, 0.3], [850, 0.45], [854, 0.6], [861, 0.75], [868, 0.88], [872, 1]]), pose: {scale: 1.1}, camera: DRIFT,
        light: {red: 0.2, key: 0.6, sweep: 0.55, inner: steps([[847, 1], [854, 0.85], [861, 0.7], [868, 0.55], [872, 0.4]])}},
    ],
    fx: {hslice: {amount: hits([[850, 0.35], [854, 0.35], [861, 0.35], [868, 0.35], [872, 0.35]], 5), bands: 6, seed: 'break'}}, camera: {zoom: 1}},

  /* ───────────── EXPERIMENT 875–1103 · absence ───────────── */
  {id: '23', section: 'experiment', start: 875, end: 989, mood: 'sadness', // nobody slams a door; the distance simply grows
    layers: [
      {c: 'bg', variant: 'void', light: 0.04, red: 0},
      {c: 'particles', variant: 'dust', count: 30},
      {c: 'halves', front: true, gap: kf([[875, 0], [932, 0.45], [989, 1]]), crack: 1, pose: {scale: 1.1}, camera: DRIFT,
        light: {red: kf([[875, 0.2], [932, 0]]), key: [0.5, 0.2], sweep: [0.55, 0.3], inner: kf([[875, 0.4], [932, 0]])}},
    ],
    camera: {zoom: [1.06, 1]}},
  {id: '25', section: 'experiment', start: 989, end: 1046, mood: 'loneliness', // a whole city lit, and none of the windows is the right one
    layers: [
      {c: 'narrative', variant: 'city', distance: [0.55, 0.62], light: 0.16, red: 0},
      {c: 'narrative', variant: 'figureAlone', distance: 0.8, light: 0.2, red: 0, cx: 63, size: 330, backdrop: false, front: true},
    ],
    camera: {zoom: [1, 1.02]}},
  {id: '26', section: 'experiment', start: 1046, end: 1085, mood: 'longing', // trying to keep a light in sight
    layers: [
      {c: 'bg', variant: 'void', light: 0, red: 0},
      {c: 'narrative', variant: 'recedingLight', distance: kf([[1046, 0.12], [1085, 1]]), red: 1, light: kf([[1046, 0.2], [1085, 0.12]]), cx: 50},
      {c: 'particles', variant: 'gather', shape: 'FADE', amount: kf([[1060, 0.9], [1085, 0.2]]), scale: 0.3, origin: {x: 34, y: 52}, front: true, opacity: kf([[1056, 0], [1064, 0.8], [1085, 0]])},
    ],
    camera: {zoom: 1}},
  {id: '27', section: 'experiment', start: 1085, end: 1103, mood: 'longing', // the last point of that light, then nothing
    layers: [{c: 'bg', variant: 'flat', color: 'black'}, {c: 'bar', x: 50, y: 49.4, w: 6, h: 6, color: 'red', opacity: steps([[1085, 1], [1099, 0]])}],
    camera: {zoom: 1}},

  /* ───────────── RED ZONE 1103–1275 · it comes back all at once ───────────── */
  {id: '28', section: 'redzone', start: 1103, end: 1218, mood: 'intensity', // wanting someone back until it becomes physical
    flight: {nebula: {seed: 7, density: 0.65},
      objects: [{word: 'return', offset: {x: 0, y: 0.05, z: -0.9}, size: 1.6, from: 1103, to: 1175, state: {gap: 0, explode: kf([[1103, 0.7], [1132, 0, 'inQuint']]), crack: 0.5, inner: kf([[1103, 0.3], [1131, 0.3], [1132, 1]]), red: 1, key: 0.9}}]},
    shake: hits([[1103, 0.8], [1132, 0.4], [1160, 0.5], [1203, 0.5]], 12)},
  {id: '31', section: 'redzone', start: 1218, end: 1275, mood: 'love', // for one bar, everything is held
    layers: [
      {c: 'bg', variant: 'redglow', red: 0.5, light: 0.12},
      {c: 'streaks', progress: [0.05, 0.95], count: 8, amount: 0.6},
      {c: 'halves', text: true, gap: kf([[1218, 0.62], [1232, 0.54], [1246, 0.62], [1257, 0.62], [1275, 0.8]], 'inOut'), tilt: [0.14, -0.1], pose: {scale: 1},
        leftPose: {z: 0.75}, rightPose: {z: -0.6}, camera: {z: [5.6, 4.9], fov: 35},
        light: {red: kf([[1218, 0.9], [1257, 0.9], [1275, 0.4]]), key: 1, sweep: [0, 2], inner: 1},
        type: {fill: 88, ref: {dist: 5.1}, pose: {ry: [-10, 8], rx: [4, -3]}}},
      {c: 'particles', variant: 'embers', count: 100, front: true},
    ],
    camera: {zoom: 1}, shake: hits([[1218, 0.4]], 10)},

  /* ───────────── OUTRO 1275–end · one light stays on ───────────── */
  {id: '32', section: 'outro', start: 1275, end: Math.max(1290, totalFrames), mood: 'longing', // the first night again, but now we know what is missing
    layers: [
      {c: 'bg', variant: 'floor', light: 0.1, red: kf([[1275, 0.2], [1332, 0.12], [1385, 0]])},
      {c: 'halves', only: 'left', text: true, camera: {z: kf([[1275, 5.15], [1430, 5]]), fov: 35},
        pose: {x: kf([[1275, -0.4], [1332, MOON.x]], 'inOut'), y: kf([[1275, 0], [1332, MOON.y]], 'inOut'), scale: kf([[1275, 0.9], [1332, MOON.scale]], 'inOut'), ry: 14, rz: -8},
        light: {red: kf([[1275, 0.3], [1332, 0]]), key: kf([[1275, 0.4], [1293, 0.35], [1332, 0.45], [1345, 0.75]]), sweep: kf([[1275, 0], [1332, 0.6], [1370, 1]]), inner: 0},
        textDepth: 0.16, textBevel: 0.022,
        type: {fill: 64, ref: {dist: 5}, pose: {y: -0.42, z: kf([[1275, -0.5], [1332, -0.1], [1430, 0]]), ry: kf([[1275, -8], [1332, -3], [1395, 0]])}}},
      {c: 'particles', variant: 'embers', count: 40, opacity: kf([[1275, 1], [1310, 0]])},
    ],
    camera: {zoom: 1}},
];
shots[shots.length - 1].end = totalFrames;

/** The only full-frame flashes allowed. At most 2 onsets in any 30 frames. */
export const flashes = [
  {frame: 419, color: 'chrome', amount: 0.3, decay: 4}, {frame: 619, color: 'red', amount: 0.3, decay: 5}, {frame: 1160, color: 'red', amount: 0.4, decay: 5},
  {frame: 1203, color: 'red', amount: 0.45, decay: 6}, {frame: 1246, color: 'red', amount: 0.3, decay: 6},
];
/** Global finish. `fade` = whole picture to black, `titleFade` = the title goes first, the moon last. */
export const finish = {bloom: 0.45, dust: kf([[0, 0.55], [186, 0.5], [292, 0.2], [860, 0.2], [900, 0.4], [1103, 0.2], [1290, 0.45]]), grain: 0.3, vignette: 0.55, titleFade: [1389, 1420], fade: [1395, 1430]};
