/**
 * MOODS — what a feeling does to the picture. Every cue in lyrics.js names one.
 *
 * How it is applied (see sections/engine.jsx):
 *  - each shot in shots.js is art-directed for its own `mood`. While the cue on screen has that same mood, the
 *    shot's hand-tuned values win and the numbers below only fill what the shot leaves open;
 *  - give the cue ANOTHER mood and the shot is re-lit and re-dressed from this table: red, light, particles,
 *    speed, camera and the state of the symbol (the two halves) all follow the new feeling.
 *
 *  red         0..1  presence of the other person (light, never a tint over everything)
 *  light       0..1  how much of the room can be seen
 *  saturation  0..1  multiplies every red in the shot
 *  speed       multiplies camera travel and particle time
 *  particles   layer for ParticleSystem, or null
 *  world       layers placed behind the type (same format as `layers` in shots.js)
 *  halves      state of the symbol: gap 0 = joined heart, 1 = far apart; only = a single crescent (moon)
 *  zoom        camera push over the shot
 */
export const moods = {
  night: {
    red: 0.1, light: 0.1, saturation: 0.8, speed: 0.6, zoom: [1, 1.03],
    particles: {variant: 'dust', count: 50, intensity: 0.5},
    world: [{c: 'narrative', variant: 'city', progress: [0, 0.4]}],
    halves: {only: 'left', gap: 1, crack: 0, inner: 0},
  },
  hope: {
    red: 0.25, light: 0.16, saturation: 1, speed: 0.8, zoom: [1, 1.05],
    particles: {variant: 'dust', count: 60, intensity: 0.7},
    world: [{c: 'narrative', variant: 'figures', distance: [0.8, 0.45], progress: [0, 1]}],
    halves: {gap: [0.9, 0.5], crack: 0, inner: 0.2},
  },
  love: {
    red: 0.5, light: 0.2, saturation: 1, speed: 0.8, zoom: [1, 1.05],
    particles: {variant: 'embers', count: 70, intensity: 0.6},
    world: [{c: 'halves', gap: [0.25, 0], inner: [0.3, 1], pose: {z: -1.6, scale: 1.5}}],
    halves: {gap: 0, crack: 0, inner: 1},
  },
  intensity: {
    red: 0.85, light: 0.2, saturation: 1, speed: 1.5, zoom: [1, 1.12],
    particles: {variant: 'sparks', count: 110, intensity: 1},
    world: [{c: 'halves', gap: 0.05, crack: [0.3, 1], inner: 1, pose: {z: -1.6, scale: 1.6}}],
    halves: {gap: 0.05, crack: 0.8, inner: 1},
  },
  longing: {
    red: 0.14, light: 0.08, saturation: 0.7, speed: 0.5, zoom: [1.05, 1],
    particles: {variant: 'dust', count: 40, intensity: 0.4},
    world: [{c: 'narrative', variant: 'recedingLight', progress: [0, 1]}],
    halves: {gap: [0.4, 1], crack: 0, inner: 0.1},
  },
  loneliness: {
    red: 0.03, light: 0.06, saturation: 0.4, speed: 0.4, zoom: [1, 0.98],
    particles: {variant: 'dust', count: 24, intensity: 0.35},
    world: [{c: 'narrative', variant: 'figureAlone', progress: [0, 1]}],
    halves: {only: 'left', gap: 1, crack: 0, inner: 0},
  },
  sadness: {
    red: 0.02, light: 0.07, saturation: 0.15, speed: 0.35, zoom: [1, 1.02],
    particles: {variant: 'rain', count: 60, intensity: 0.35},
    world: [{c: 'narrative', variant: 'reflection', progress: [0, 1]}],
    halves: {only: 'left', gap: 1, crack: 0.15, inner: 0},
  },
};
export const moodOf = (name) => moods[name] ?? moods.night;
