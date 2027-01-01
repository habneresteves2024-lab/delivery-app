/**
 * LYRICS — word-level timing and art direction of every sung line. The words themselves are in transcript.js.
 *
 * line:  text     index of the line in transcript.js
 *        t        seconds at which each word is SUNG, one number per word (video time = song time)
 *        end      second at which the line leaves the screen (default: start of the next line)
 *        mood     feeling of the line: 'night' | 'hope' | 'love' | 'intensity' | 'longing' | 'loneliness' | 'sadness' (data/moods.js)
 *        concept  what the picture says about it (the picture itself: data/shots.js, by shot)
 *        cues     how the line is cut into images. Every word must belong to exactly one cue:
 *          words      [first, last] word of the line, inclusive
 *          preset     'flight' (word stands in the 3D space the camera flies through) | 'scene.serif' | 'chrome3d.*' | components/presets.js
 *          x, y       centre in % of the frame (not for 3D words) · fill = width in % · scale
 *          emphasis   0 whisper … 1 impact · transition 'cut' | 'fade' | 'slice' | 'fragment' | 'zoom'
 *          flight     look of a 3D word, see sections/flight.jsx · props = preset extras
 * A word is never visible before it is sung: letters of word n enter at t[n].
 */
import {sec} from './timeline.js';
import {transcript} from './transcript.js';

/** The second chorus is the same recording, this many seconds later (measured by cross-correlation of the file with itself). */
const REPEAT = 15.215;
const again = (t) => t.map((v) => v + REPEAT);
// sung times of the chorus, first pass
const T = {
  hours: [13.94, 14.2, 14.76, 15.31], know: [15.78, 16.14, 16.46, 16.88, 17.1], ask: [17.8, 18.16, 18.3, 18.69, 19.07], alone: [19.62, 20.3, 20.76],
  rest: [21.55, 21.94, 22.2, 22.56, 22.72], lips: [23.3, 23.45, 23.94, 24.55], bliss: [25.28, 25.86, 26.27], glad: [27.24, 27.58, 27.84, 28.15, 28.4],
};
const F = (words, fill, emphasis, flight, extra) => ({words, fill, emphasis, preset: 'flight', transition: 'cut', flight, ...extra});
const S = (words, x, y, fill, emphasis, props, extra) => ({words, x, y, fill, emphasis, preset: 'scene.serif', transition: 'cut', props: {per: 0.6, rise: 7, tracking: 0.1, ...props}, ...extra});

export const lines = [
  /* ── introduction: quiet, close, two people ── */
  {id: 'question', text: 0, t: [0.42, 0.6, 0.92, 1.05, 1.33, 1.45], mood: 'night', concept: 'two figures facing each other across the dark; the question is the distance between them',
    cues: [S([0, 5], 50, 21, 58, 0.4, {leave: 5, rows: 2})]},
  {id: 'anxious', text: 1, t: [2.92, 3.2, 4.55, 4.85], mood: 'intensity', concept: 'letters that cannot hold still; the thoughts end in pieces',
    cues: [F([0, 1], 74, 0.6, {letterIn: 'scatter', view: {roll: [[0, -9], [12, 5], [24, -4], [48, 3]], dist: [1.05, 0.9]}}),
      F([2, 3], 78, 0.8, {letterIn: 'spin', breakAt: 206, view: {roll: [8, -5], pitch: [14, -6], dist: [1.1, 0.8]}})]},
  {id: 'winter', text: 2, t: [7.5, 7.66, 7.97, 8.06, 8.45, 8.65], mood: 'longing', concept: 'a cold chrome mouth, frost falling around it',
    cues: [S([0, 5], 50, 79, 66, 0.4, {rows: 2})]},
  {id: 'lost', text: 3, t: [9.93, 10.12, 10.36, 11.7, 11.92, 12.13], mood: 'love', concept: 'red takes the whole room, then one small sentence drifts away in it',
    cues: [F([0, 2], 82, 0.9, {letterIn: 'rise', tint: 1, burst: true, view: {dist: [1.1, 0.78], pitch: [8, -4]}}),
      F([3, 5], 60, 0.4, {letterIn: 'none', view: {dist: [[0, 0.8], [20, 1.1], [66, 2.3]], roll: [0, 16], y: [0, -0.5]}})]},

  /* ── chorus, first time: contact ── */
  {id: 'hours', text: 4, t: T.hours, mood: 'intensity', concept: 'a clock face with running hands; the camera falls through its hours',
    cues: [F([0, 2], 82, 1, {material: 'chrome', letterIn: 'none', view: {yaw: [-14, 8], roll: [-5, 3]}}), F([3, 3], 74, 1, {letterIn: 'flip', view: {dist: 0.86, roll: 6}})]},
  {id: 'know', text: 5, t: T.know, mood: 'hope', concept: 'a signal: rings leave the words and travel',
    cues: [F([0, 1], 66, 0.8, {letterIn: 'rise', view: {pitch: [26, 10], roll: -8}}), F([2, 4], 86, 0.9, {material: 'chrome', letterIn: 'flip', view: {yaw: [18, -6]}})]},
  {id: 'ask', text: 6, t: T.ask, mood: 'longing', concept: 'the halves face each other, held by one thread: the question before the answer',
    cues: [F([0, 2], 82, 0.8, {letterIn: 'flip', steady: true, view: {roll: [16, 6], yaw: [-20, -4]}}), F([3, 4], 64, 1, {steady: true, letterIn: 'scatter', burst: true, view: {dist: [1, 0.8]}})]},
  {id: 'alone', text: 7, t: T.alone, mood: 'loneliness', concept: 'one half stays, the other leaves the frame',
    cues: [F([0, 0], 80, 0.9, {letterIn: 'spin', view: {roll: [-14, -4]}}), F([1, 2], 62, 0.6, {material: 'outline', letterIn: 'rise', view: {dist: [0.8, 1.35]}})]},
  {id: 'rest', text: 8, t: T.rest, mood: 'love', concept: 'the fall stops: the halves close into a heart behind the words',
    cues: [F([0, 2], 84, 0.9, {material: 'chrome', letterIn: 'flip', view: {pitch: [30, 8], roll: 5}}), F([3, 4], 66, 0.7, {letterIn: 'rise', view: {roll: [84, 78], dist: 1.5}})]},
  {id: 'lips', text: 9, t: T.lips, mood: 'love', concept: 'the mouth, close enough to touch',
    cues: [F([0, 1], 62, 0.7, {letterIn: 'flip', view: {yaw: [24, 6], roll: -7}}), F([2, 3], 84, 1, {letterIn: 'rise', tint: 1, view: {dist: [1.08, 0.9]}})]},
  {id: 'bliss', text: 10, t: T.bliss, mood: 'hope', concept: 'rings without beginning or end, opening like a halo',
    cues: [F([0, 1], 80, 0.8, {material: 'outline', letterIn: 'flip', view: {yaw: [-24, 0], dist: [1, 0.86]}}), F([2, 2], 72, 1, {material: 'chrome', via: 'counter', letterIn: 'none', burst: true, view: {dist: [1.1, 0.9]}})]},
  {id: 'glad', text: 11, t: T.glad, end: 29.17, mood: 'hope', concept: 'the heart is whole; then the ground gives way',
    cues: [F([0, 2], 84, 0.9, {letterIn: 'flip', steady: true, pos: {x: 0, y: -14, z: -30}, rot: {x: 0, y: 0, z: 0}, view: {roll: [-8, 4]}}), F([3, 4], 64, 1, {steady: true, letterIn: 'rise', view: {dist: [1.05, 0.95], roll: [6, -2]}})]},

  /* ── chorus, second time: the same words, now said to an empty room ── */
  {id: 'hours2', text: 4, t: again(T.hours), mood: 'loneliness', concept: 'the clock again, enormous and slow',
    cues: [F([0, 3], 70, 0.3, {letterIn: 'none', view: {dist: [1, 1.12]}})]},
  {id: 'know2', text: 5, t: again(T.know), mood: 'longing', concept: 'a light that gets further away while it is being spoken to',
    cues: [S([0, 4], 50, 27, 58, 0.3, {leave: 6, rows: 2})]},
  {id: 'ask2', text: 6, t: again(T.ask), mood: 'sadness', concept: 'the halves drift apart and the thread breaks',
    cues: [S([0, 4], 50, 50, 30, 0.3, {leave: 6, rows: 3})]},
  {id: 'alone2', text: 7, t: again(T.alone), mood: 'loneliness', concept: 'one figure, a lit city, no window that answers',
    cues: [S([0, 2], 34, 38, 50, 0.4, {leave: 5, rows: 2})]},
  {id: 'rest2', text: 8, t: again(T.rest), mood: 'intensity', concept: 'the shards fly back and become a heart',
    cues: [F([0, 2], 86, 1, {material: 'chrome', letterIn: 'scatter', burst: true, view: {yaw: [16, -8], roll: [6, -3], dist: [0.92, 0.82]}}), F([3, 4], 66, 1, {letterIn: 'flip', view: {roll: [-18, -8], dist: [1, 0.9]}})]},
  {id: 'lips2', text: 9, t: again(T.lips), mood: 'love', concept: 'the mouth, now filling the frame',
    cues: [F([0, 1], 70, 0.9, {letterIn: 'spin', view: {pitch: [-24, -8], roll: 10}}), F([2, 3], 88, 1, {letterIn: 'flip', view: {yaw: [-12, 10], dist: [1, 0.86]}})]},
  {id: 'bliss2', text: 10, t: again(T.bliss), mood: 'love', concept: 'the heart orbits the words: for two bars everything is held',
    cues: [{words: [0, 2], preset: 'chrome3d.turn', x: 50, y: 50, scale: 1, transition: 'cut', emphasis: 1}]},
  {id: 'glad2', text: 11, t: again(T.glad), end: 44.5, mood: 'hope', concept: 'red calms down; the two halves rest as one',
    cues: [F([0, 2], 84, 0.8, {letterIn: 'rise', steady: true, view: {dist: [1.05, 0.95]}}), F([3, 4], 64, 0.6, {steady: true, letterIn: 'flip', view: {dist: [[0, 0.9], [27, 1.8]]}})]},
];

const wordsOf = (s) => String(s ?? '').trim().split(/\s+/).filter(Boolean);
/** Flat list used by the engine: one cue per image, `at` = absolute frame of each of its words. */
const sung = lines.flatMap((l, n) => {
  const words = wordsOf(transcript[l.text]), stop = l.end ?? lines[n + 1]?.t[0] ?? l.t[l.t.length - 1] + 2;
  if (!words.length) return [];
  return l.cues.map(({words: [a, b], ...cue}, k) => {
    const at = l.t.slice(a, b + 1).map(sec), next = l.cues[k + 1];
    // trailing commas belong to the sentence, not to a poster
    return {id: `${l.id}.${k}`, line: l.id, mood: l.mood, concept: l.concept, ...cue, text: words.slice(a, b + 1).join(' ').replace(/,$/, '').toUpperCase(), at, start: at[0], end: next ? sec(l.t[next.words[0]]) : sec(stop)};
  });
});
/** Credits after the last note. Not lyrics. */
const credits = [
  {id: 'title', text: 'AFTER DARK', start: 1335, end: 1440, x: 50, y: 56, scale: 1, preset: 'chrome3d.approach', transition: 'cut', emphasis: 0.4, mood: 'longing'},
  {id: 'artist', text: 'MR.KITTY', start: 1350, end: 1440, x: 50, y: 83, fill: 15, opacity: 0.7, preset: 'scene.serif', transition: 'cut', emphasis: 0.1, mood: 'longing', props: {glow: 0.4, per: 1}},
];
export const lyrics = [...sung, ...credits];
