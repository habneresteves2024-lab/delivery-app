# CHROME//NOIR — AFTER DARK

Kinetic lyric film, 1920x1080, 30 fps, 48 s. Remotion + React + three.js. Every frame is a pure function of its number.

```bash
npm install
cp /path/to/your/song.mp3 public/audio/music.mp3   # not in git
cp src/data/transcript.example.js src/data/transcript.js   # then write the lyrics; not in git
npm run analyze     # beats and energy of the song -> src/audio/analysis.json
npm run check       # fonts, music, timings, and that every shown word equals the transcript
npm run studio      # preview in the browser
npm run preview     # out/preview.mp4, half size
npm run render      # out/chrome-noir-1080p.mp4, H.264
python3 scripts/flash.py out/chrome-noir-1080p.mp4   # photosensitivity check (needs ffmpeg and numpy)
```

The song and the lyrics are copyrighted: use only material you have the right to use.

## Change the lyrics
1. `src/data/transcript.js`: the words, one string per sung line.
2. `src/data/lyrics.js`, list `lines`: for each line, `t` holds the second at which **each word** is sung (one number per word). To shift a word, change its number.
3. In the same entry: `mood` (feeling), `concept` (what the picture means) and `cues` (how the line is cut into images: words, preset, position, `fill` = width in %, emphasis, transition).
4. `npm run check` fails if a word is missing, extra, out of order, or has no time.

The last chorus repeats the first one; `REPEAT` is the distance between them in seconds.

## Change the pictures
`src/data/shots.js`: one entry per shot: environment, objects (`halves`, `clock`, `rings`, `lips`), light, camera, shake. Shots meet at the frames where lines start. `src/data/moods.js`: what each feeling does to light, red and particles.

## Change the music
1. Replace `public/audio/music.mp3` and run `npm run analyze`.
2. `src/data/configuration.js`: `durationInSeconds` (max 60), `sections` (must add up to it), start and volume of the music, colours, fonts.
3. Set new word times in `lyrics.js`, move the cuts in `shots.js`, and the `transitions` and manual sync markers in `timeline.js`.

## Map
| Folder | Content |
|---|---|
| `src/data` | everything you edit |
| `src/audio` | audio track, analysis, beat helpers |
| `src/components` | typography systems, 3D type, the flight camera, environments, particles |
| `src/effects`, `src/transitions` | reusable effects and the 10 transitions |
| `src/lib/three` | letters, metal, and the objects |
| `src/sections` | the engine that turns data into pictures |
| `scripts/stills.mjs` | `npm run stills -- ChromeNoir 30,450 out/stills 0.5` renders single frames and a contact sheet |
