import {config} from './configuration.js';
const {fps} = config.video;
export const sec = (s) => Math.round(s * fps);
export const totalFrames = sec(config.video.durationInSeconds);

let cursor = 0;
/** Sections with absolute frames: {id,label,seconds,start,end,duration} */
export const sections = config.sections.map((s) => {
  const start = cursor;
  cursor += sec(s.seconds);
  return {...s, start, end: Math.min(cursor, totalFrames), duration: Math.min(cursor, totalFrames) - start};
});
export const section = (id) => sections.find((s) => s.id === id);

/**
 * MANUAL SYNC MARKERS (seconds, in video time). They are merged over the
 * automatic analysis: `add` creates accents, `remove` deletes any detected
 * accent within 60 ms.   type: 'beat' | 'bass' | 'perc' | 'impact' | 'vocal' | 'break'
 */
export const manualMarkers = {
  add: [
    // {time: 20, type: 'impact', strength: 1},
  ],
  remove: [
    // {time: 12.5, type: 'perc'},
  ],
};

/**
 * Transitions. `at` = seconds of the MIDPOINT (the hit), `seconds` = full length. A transition sits on the shot cut nearest to `at`.
 * presets: chromeWipe glitchDisplacement typoCollision redFlash letterFragment directionalZoom maskReveal horizontalSlice geometric reflectionWipe
 */
const f = (frame) => frame / fps;
export const transitions = [
  {at: f(186), preset: 'maskReveal', seconds: 0.8, intensity: 0.8, props: {letter: 'A'}}, //            the horizon opens as an aperture
  {at: f(292), preset: 'chromeWipe', seconds: 0.6, intensity: 0.6}, //            the first metal glint reaches the couple
  {at: f(419), preset: 'typoCollision', seconds: 0.4, intensity: 1, props: {left: 'III', right: 'III'}}, //           DROP 1: two masses meet
  {at: f(590), preset: 'directionalZoom', seconds: 0.4, intensity: 0.9}, //       continues the fall down the corridor
  {at: f(647), preset: 'horizontalSlice', seconds: 0.4, intensity: 1}, //         cuts the layout grid itself
  {at: f(761), preset: 'geometric', seconds: 0.4, intensity: 0.8}, //             the ring of the orbit becomes the shutter
  {at: f(847), preset: 'letterFragment', seconds: 0.4, intensity: 0.9}, //        the plane breaks, and so does the heart
  {at: f(1103), preset: 'redFlash', seconds: 0.267, intensity: 0.9}, //           DROP 2: ignition out of black
  {at: f(1218), preset: 'glitchDisplacement', seconds: 0.4, intensity: 0.8}, //   debris snaps into solid metal
  {at: f(1275), preset: 'reflectionWipe', seconds: 1.2, intensity: 0.7}, //       a slow reflection takes the other half away
];
