import {Easing, interpolate, random} from 'remotion';
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = {
  outExpo: Easing.out(Easing.exp),
  inExpo: Easing.in(Easing.exp),
  inOut: Easing.bezier(0.76, 0, 0.24, 1),
  outQuint: Easing.bezier(0.16, 1, 0.3, 1),
  inQuint: Easing.bezier(0.7, 0, 0.84, 0),
  slam: Easing.bezier(0.05, 0.9, 0.1, 1),
};
/** Clamped progress from frame a to b. */
export const prog = (frame, a, b, easing = (x) => x) =>
  interpolate(frame, [a, Math.max(a + 0.001, b)], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing});
/** Deterministic random in [min,max]. NEVER use Math.random. */
export const rnd = (seed, min = 0, max = 1) => min + random(seed) * (max - min);
