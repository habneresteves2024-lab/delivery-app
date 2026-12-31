/**
 * CENTRAL CONFIGURATION — edit this file (plus lyrics.js / timeline.js), then re-render.
 */
export const config = {
  video: {width: 1920, height: 1080, fps: 30, durationInSeconds: 48},

  music: {
    // File inside public/audio/. Replace with your own, then run `npm run analyze`.
    file: 'audio/music.mp3',
    // Second of the song at which the video starts.
    startFrom: 0,
    volume: 1,
    fadeInSeconds: 0.05,
    fadeOutSeconds: 0,
  },

  fonts: {
    massive: "'Druk Wide','Druk','Anton',sans-serif",
    condensed: "'Bebas Neue','Anton',sans-serif",
    text: "'Helvetica Neue','Inter',sans-serif",
    serif: "'Cinzel',serif",
    mono: "'Space Mono',monospace",
    tech: "'IBM Plex Mono',monospace",
    // TTF used for the extruded 3D letters
    mesh: 'fonts/anton-latin-400-normal.ttf',
  },

  colors: {
    black: '#050505',
    deepRed: '#A50016',
    red: '#E51B32',
    chrome: '#D5D5D5',
    graphite: '#252525',
    white: '#FFFFFF',
  },

  // 0 = off, 1 = as art-directed, up to ~1.5
  intensity: {
    animation: 1,
    shake: 1,
    glitch: 1,
    aberration: 1,
    grain: 1,
    flash: 1,
    particles: 1,
    environment: 1,
    transitions: 1,
    audioReactivity: 1,
  },

  // Section lengths in seconds, cut to the supplied song (44.5 s) + a silent title tail.
  // Must not exceed video.durationInSeconds in total.
  sections: [
    {id: 'intro', label: 'DARK INTRO', seconds: 6.2}, //         0.00 –  6.20 pulse fades in
    {id: 'movement', label: 'FIRST MOVEMENT', seconds: 7.767}, // 6.20 – 13.97 build + riser
    {id: 'impact', label: 'CHROME IMPACT', seconds: 7.6}, //     13.97 – 21.57 DROP 1 (4 bars)
    {id: 'experiment', label: 'EXPERIMENTAL', seconds: 15.2}, // 21.57 – 36.80 4 dense bars, then 29.2 breakdown (4 bars)
    {id: 'redzone', label: 'RED ZONE', seconds: 5.733}, //         36.80 – 42.50 DROP 2 (3 bars)
    {id: 'outro', label: 'OUTRO', seconds: 5.5}, //              42.50 – 48.00 fade (ends ~44.4) + silence
  ],
};
