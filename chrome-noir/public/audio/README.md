# Music

The song is **not** in the repository (copyright; git ignores everything here except this file).

1. Copy your file to `public/audio/music.mp3`. For another name or format (wav, m4a, flac), change `music.file` in `src/data/configuration.js`.
2. `music.startFrom` is the second of the song at which the film starts. Markers and envelopes shift with it, so no new analysis is needed when only this changes.
3. Run `npm run analyze` after replacing the file. It rewrites `src/audio/analysis.json`.
4. Match `config.sections` (and `video.durationInSeconds`) to the new song: the current lengths are cut to the supplied one.

If the file is missing, `npm run analyze` stops with instructions, and a render fails on a 404. For a silent render, set `music.file` to `''`.

## Checking and correcting the sync

`npm run analyze -- --plot=out/markers.png` draws the markers over the waveform (add `--from=13 --to=17` to zoom).
Tall lines: white = bar, red = impact, yellow = break. Ticks below: grey beat, blue bass, green percussion, magenta vocal.

- Wrong or missing accent: edit `manualMarkers` in `src/data/timeline.js` (**video** seconds). `add` creates one, `remove` deletes a detected marker of that type within 60 ms. These edits survive a new analysis.
- Tempo change found in the wrong place: `npm run analyze -- --split=13.957` (**song** seconds, comma separated for several).
- Bars start on the wrong beat: see `barConfidence` in the table. Below about 0.3 it is a guess.
- `vocal` markers only mean "the mid range rises here". They are not voice detection. Place vocal cues by ear.
- The grid assumes a steady tempo inside each segment. A live, drifting performance needs manual markers.
