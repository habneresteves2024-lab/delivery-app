---
name: cinematic-motion
description: Use when creating or reviewing a music-driven motion graphics video (kinetic titles, audio visualisation, 3D/particle scenes) in Remotion, Blender or canvas, or when the user asks for the style of their "Opus 5.6" reference video.
---

# Cinematic motion

Lessons from a 101 s reference edit. Measurements marked (m) were taken from the file; the rest is reading of its frames.

## What makes it beautiful, in order of impact

1. **One idea, told with real data.** Each picture is something the song really is: one sample, a millisecond, a note, the whole waveform. Decide the sentence the video says before drawing.
2. **Shots become each other.** Dot > line > waveform > ring > letter "O". Before each new scene ask: which shape already on screen turns into it? Hard cuts are kept for the fast section.
3. **Contrast in energy.** About 50 s of slow, mostly dark build; near silence for ~2 s at 0:50 (m); then the drop, with new colours and much faster cutting. The empty screen is what makes the drop feel big.
4. **Movement on the music.** 48% of detected cuts fall within 70 ms of a musical attack, against 21% for random times (m). Put events on beats read from the file, never by eye.
5. **Colour by chapter.** Black + one orange + bone white at first. At the drop, saturated single-colour sets (red, blue, yellow), then teal > purple > magenta, and back to orange at the end. One dominant hue per shot.
6. **A camera that never stops.** Slow drift on holds, fast push/pull on hits, a slight roll. Extreme close-up to wide in one move.
7. **It looks filmed.** Bloom, motion blur, depth of field, slight colour fringing, fine scanlines on text, grain, vignette. Each is subtle; fringing and bloom rise for a moment on hits.
8. **Two type voices.** Huge display letters as objects (one or two words), small bold monospace for the story, word by word, low centre. Never both competing.
9. **A quiet ending.** After the peak, one word, one colour, black.

## Workflow

1. Analyse the song: BPM, attacks, bass entry, energy every 2 s (librosa). Write a beat sheet: time, energy, picture, text, transition.
2. Export peaks and onsets to JSON; scenes read event times from it.
3. Make the shot list with the transition shape for every pair of scenes.
4. Build, render, then look at frames of every event and every transition midpoint.
5. Fix, and render the full version with the song.

## Recipes (working code in `example/src/Title.tsx`)

- **Hit:** scale `1 + 0.22*exp(-16u)`, white-hot overlay `exp(-6u)`, shake `sin(70u)*exp(-14u)*6px`, where u = seconds since the beat.
- **Motion blur:** average 6 sub-frames over half a frame.
- **Colour fringing:** split R/G/B by 1.5 px, up to 8 px on a hit.
- **Bloom:** add a 10 px and a 48 px blur of the frame in `lighter` mode. Too much turns the letters plain white: check that colours survive.
- **Strip to ring:** draw bars along an arc whose angle goes from 0 to 0.965 of a turn. Flatten the peaks as it closes, or the ring looks ragged and stops reading as an "O".
- **3D scenes** (terrain, clay objects, depth of field), not yet in the example: Three.js or Blender, with one strong key light and long shadows.

## Setup

From `example/`: `npm install`, then `sh setup.sh` (fonts and test soundtrack; needs Python with numpy and scipy), then
`npx remotion render src/index.tsx Title out/title.mp4`.
In the cloud container Remotion cannot download its browser; add
`--browser-executable=<path to chrome-headless-shell under /opt/pw-browsers>`.

## Rules

- Take the principles, not the reference's logo, starburst mark or exact shots.
- Do not commit the user's music.
