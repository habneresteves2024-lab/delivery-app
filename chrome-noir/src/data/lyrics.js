/**
 * TEXT / LYRICS — the only file you need to edit to put the real lyrics in.
 *
 * NO LYRICS ARE INCLUDED. The words below are display copy (song title, artist, project name and
 * art-direction vocabulary), not lyrics of the song.
 *
 * Each cue:
 *  id         unique name
 *  text       what is shown (any length: type refits itself)
 *  start,end  FRAMES in the video (30 fps), end exclusive — or use sec(12.4)
 *  mood       'night' | 'hope' | 'love' | 'intensity' | 'longing' | 'loneliness' | 'sadness'
 *             what the line MEANS. Change it and the shot behind the words is re-lit and re-dressed (data/moods.js)
 *  preset     animation preset — list in components/presets.js, plus 'scene.serif', 'scene.closing', 'scene.drift' (sections/type.jsx)
 *             'flight' = the word stands in the 3D space the camera flies through; works in the flight passages 186-847 and 1103-1218
 *  flight     optional look of a flight word: {material: 'white'|'chrome'|'outline', letterIn: 'flip'|'rise'|'spin'|'scatter'|'none', via: 'counter', burst: true, breakAt: frame,
 *             view: how the camera frames it, see sections/flight.jsx}
 *  x,y        centre of the text, in % of the frame (50,50 = middle). 3D words are placed by the shot, not by x,y
 *  scale      1 = preset default size
 *  fill       optional: wanted word width in % of the frame (wins over the preset width)
 *  lead       optional: frames of the entrance already played at `start`, so the hit lands ON the frame
 *  transition how it leaves: 'cut' | 'fade' | 'slice' | 'fragment' | 'zoom'
 *  emphasis   0 (whisper) … 1 (full impact)
 *  opacity    optional brightness of the word, 0..1
 *  props      optional preset-specific extras (fill colour, side, tilt…)
 *
 * The picture behind the words is data/shots.js. A cue may start or end anywhere, also across a cut.
 */
import {sec} from './timeline.js';
export {sec};
const light = {fill: 'light'};
export const lyrics = [
  // INTRO: one light, then a second
  {id: 'signature', text: 'MR.KITTY', start: 52, end: 105, x: 31, y: 63, fill: 20, preset: 'scene.serif', transition: 'cut', emphasis: 0.1, mood: 'night', props: {leave: 10}},
  {id: 'chrome', text: 'CHROME', start: 105, end: 186, x: 50, y: 40, fill: 38, preset: 'scene.serif', transition: 'cut', emphasis: 0.3, mood: 'hope', props: {warm: 0.75, warmFrom: 0.45, per: 4}},
  // MOVEMENT: approach
  {id: 'after', text: 'AFTER', start: 186, end: 238, fill: 24, preset: 'flight', transition: 'cut', emphasis: 0.4, mood: 'night', flight: {letterIn: 'none', view: {x: [1.6, 0.9], y: -0.9}}},
  {id: 'dark', text: 'DARK', start: 238, end: 292, fill: 60, preset: 'flight', transition: 'cut', emphasis: 0.6, mood: 'night', flight: {letterIn: 'rise', view: {pitch: [[0, 34], [54, 12]], dist: [1.1, 0.85], roll: -6}}},
  {id: 'title-a', text: 'AFTER DARK', start: 292, end: 372, fill: 58, preset: 'flight', transition: 'cut', emphasis: 0.4, mood: 'hope', flight: {letterIn: 'flip'}},
  {id: 'gravity', text: 'GRAVITY', start: 372, end: 419, fill: 62, preset: 'flight', transition: 'cut', emphasis: 0.7, mood: 'intensity', flight: {letterIn: 'rise'}},
  // IMPACT: contact
  {id: 'two', text: 'TWO', start: 419, end: 462, fill: 56, preset: 'flight', transition: 'cut', emphasis: 1, mood: 'love', flight: {material: 'chrome', letterIn: 'none', view: {yaw: [-14, 9], roll: [-4, 3], dist: [1.08, 0.94]}}},
  {id: 'one', text: 'ONE', start: 462, end: 476, fill: 66, preset: 'flight', transition: 'cut', emphasis: 0.9, mood: 'love', flight: {letterIn: 'flip', view: {dist: 0.52, x: [-0.35, 0.25], roll: 5}}},
  {id: 'desire', text: 'DESIRE', start: 476, end: 533, fill: 68, preset: 'flight', transition: 'cut', emphasis: 0.8, mood: 'love', flight: {material: 'chrome', letterIn: 'flip', burst: true}},
  {id: 'deeper', text: 'DEEPER', start: 533, end: 590, fill: 74, preset: 'flight', transition: 'cut', emphasis: 0.9, mood: 'intensity', flight: {material: 'chrome', via: 'counter', letterIn: 'spin', view: {pitch: [42, 26], yaw: [-24, -10], roll: -10, dist: [1, 0.8]}}},
  {id: 'noir', text: 'NOIR', start: 590, end: 619, fill: 72, preset: 'flight', transition: 'cut', emphasis: 0.9, mood: 'intensity', flight: {material: 'chrome', letterIn: 'none'}},
  {id: 'strain', text: 'STRAIN', start: 619, end: 647, fill: 74, preset: 'flight', transition: 'cut', emphasis: 1, mood: 'intensity', flight: {material: 'chrome', letterIn: 'scatter', view: {roll: [[0, 48], [18, 24], [28, 21]], dist: 1.05}}},
  // EXPERIMENT, dense: nothing fits together any more
  {id: 'half', text: 'HALF', start: 647, end: 675, fill: 74, preset: 'flight', transition: 'cut', emphasis: 0.8, mood: 'intensity', flight: {letterIn: 'none', view: {y: 0.62, x: [-0.15, 0.15], dist: 0.8}}},
  {id: 'between', text: 'BETWEEN', start: 675, end: 704, fill: 50, preset: 'flight', transition: 'cut', emphasis: 0.3, mood: 'longing', flight: {letterIn: 'rise'}},
  {id: 'orbit', text: 'ORBIT', start: 704, end: 761, fill: 60, preset: 'flight', transition: 'cut', emphasis: 0.6, mood: 'love', flight: {letterIn: 'spin', view: {yaw: [-42, 34], pitch: [10, -8], dist: 1.25, y: 0.15}}},
  {id: 'hollow-a', text: 'HOLLOW', start: 761, end: 775, fill: 76, preset: 'flight', transition: 'cut', emphasis: 0.9, mood: 'sadness', flight: {letterIn: 'none'}},
  {id: 'hollow-b', text: 'HOLLOW', start: 775, end: 790, fill: 76, preset: 'flight', transition: 'cut', emphasis: 0.9, mood: 'sadness', flight: {material: 'outline', letterIn: 'flip'}},
  {id: 'echo', text: 'ECHO', start: 790, end: 818, fill: 44, preset: 'flight', transition: 'cut', emphasis: 0.4, mood: 'longing', flight: {letterIn: 'rise'}},
  {id: 'again', text: 'AGAIN', start: 818, end: 847, fill: 70, preset: 'flight', transition: 'cut', emphasis: 0.7, mood: 'intensity', flight: {letterIn: 'scatter', view: {roll: [96, 84], dist: 1.55, x: [-0.2, 0.2]}}},
  {id: 'break', text: 'BREAK', start: 847, end: 875, x: 50, y: 52, scale: 1, fill: 96, lead: 2, preset: 'fragmented.grid', transition: 'cut', emphasis: 1, mood: 'intensity', props: light},
  // EXPERIMENT, void: absence
  {id: 'apart', text: 'APART', start: 875, end: 945, x: 50, y: 39, fill: 26, opacity: 0.6, preset: 'scene.serif', transition: 'fade', emphasis: 0.3, mood: 'sadness', props: {drift: 0.5, stop: 50, tracking: 0.3, rise: 4, per: 0.5}},
  {id: 'distance', text: 'DISTANCE', start: 989, end: 1046, x: 50, y: 27, fill: 44, opacity: 0.8, preset: 'scene.serif', transition: 'fade', emphasis: 0.1, mood: 'loneliness', props: {tracking: 0.42, glow: 0.7, per: 2}},
  {id: 'fade', text: 'FADE', start: 1046, end: 1085, x: 24, y: 50, fill: 13, preset: 'scene.serif', transition: 'cut', emphasis: 0.3, mood: 'longing', props: {per: 1, rise: 8, leave: 16, warm: 0.6, warmFrom: 0}},
  // RED ZONE: it comes back all at once
  {id: 'return', text: 'RETURN', start: 1103, end: 1160, fill: 66, preset: 'flight', transition: 'cut', emphasis: 1, mood: 'intensity', flight: {material: 'chrome', letterIn: 'scatter', burst: true, view: {yaw: [16, -10], pitch: [-10, 4], roll: [5, -3], dist: [1.1, 0.9]}}},
  {id: 'collide', text: 'COLLIDE', start: 1160, end: 1189, fill: 78, preset: 'flight', transition: 'cut', emphasis: 1, mood: 'intensity', flight: {material: 'chrome', letterIn: 'flip', view: {roll: [[0, -30], [14, -26], [17, 12], [29, 9]], dist: [[0, 1.5], [14, 1.4], [17, 0.62], [29, 0.58]], x: [[0, 0], [14, 0], [17, -0.6], [29, 0.5]]}}},
  {id: 'shatter', text: 'SHATTER', start: 1189, end: 1218, fill: 74, preset: 'flight', transition: 'cut', emphasis: 1, mood: 'intensity', flight: {letterIn: 'flip', breakAt: 1203, view: {pitch: [-30, -18], yaw: 12, dist: [1, 0.8]}}},
  {id: 'title-b', text: 'AFTER DARK', start: 1218, end: 1275, x: 50, y: 50, scale: 1, preset: 'chrome3d.turn', transition: 'cut', emphasis: 1, mood: 'love'},
  // OUTRO: one light stays on
  {id: 'end', text: 'CHROME//NOIR', start: 1275, end: 1440, x: 50, y: 56, scale: 1, preset: 'chrome3d.approach', transition: 'cut', emphasis: 0.4, mood: 'longing'},
  {id: 'credit', text: 'AFTER DARK / MR.KITTY', start: 1345, end: 1440, x: 50, y: 83, fill: 21, opacity: 0.6, preset: 'scene.serif', transition: 'cut', emphasis: 0.1, mood: 'longing', props: {glow: 0.4, per: 1}},
];
