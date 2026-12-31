# CHROME//NOIR: storyboard (1440 f, 48 s, 30 fps, cut to the supplied song)

One story: **THE TWO HALVES.** One crescent alone at night; a second light; they close into a chrome heart; it strains, cracks, comes apart;
it returns violently; it opens again, and one crescent stays as a moon. Red is the other person: near = red, gone = no red.
Basis: song title, arrangement and the client's theme list. Lyrics were not supplied; nothing here claims to know what they say.

## Changes for the Principal (against the earlier 32-shot version; ids kept, 07 and 24 retired, 30 shots now)
Transitions, flash ledger, section frames and all cut frames are UNCHANGED, except that the cuts at 345 and 933 disappear.
1. **10, 09**: drop 1 is now the halves locking into the heart (TwoHalves, text "TWO"); 09 is the red seam just before, same pose.
2. **28**: drop 2 is the heart rebuilt from shards, locking on 1133, text "RETURN" in the same scene.
3. **31**: AFTER DARK is held between the halves (TwoHalves text), no MetalStructures rings.
4. **23 = old 23+24 (876-990)**: halves drift apart, "APART" passes behind; no text from 933. Crosshair deleted.
5. **32**: left crescent returns to the shot 01 position as a moon above the title; red reflection fades.
6. **25, 26, 27**: figure alone and city, "DISTANCE"; receding red light, "FADE" into dust; 27 is that light's last point.
7. **01, 02, 03**: left crescent replaces the monolith; two distant figures around "CHROME".
8. **06 = old 06+07 (292-372)**: figures approach while the tracking closes; VELVET deleted.
9. **18, 22, 30**: heart orbits and cracks ("ORBIT"), breaks on the fill ("BREAK"), debris gathers into the heart ("SHATTER").
10. **Copy only**: 08 GRAVITY, 11 ONE, 12 DESIRE, 13 DEEPER, 15 STRAIN, 16 HALF, 17 BETWEEN, 19 HOLLOW, 20 ECHO, 21 AGAIN, 29 COLLIDE.
    16 also moves to y 4. Unchanged: 04, 05, 14.
Every cue in `lyrics.js` gets the `mood` written in its shot header; numbers given here override the mood's defaults.
Until TwoHalves / Narrative land, build the typographic shots first and leave the [S] shots for last.

## 0. How to read this
- Frames are ABSOLUTE, end-exclusive. Section-local frame = absolute minus section start.
- `x,y` = text centre in % of frame. `s` scale, `e` emphasis, `out` exit. A shot may hold two cues.
- `fill` = target ink width as % of frame width at the hold. It wins over `s`: adjust `s` until fill is right.
- `a→b` animates over the shot, eased, unless frames are given. 3D: `p` = pose, `L` = light {red,key,sweep}.
- Tilt, zoom and drift of flat type come from the `<Camera>` wrapper, not from invented preset props.
- Env = Background + at most ONE of MetalStructures / AbstractEnvironment + optional particles. TwoHalves REPLACES Chrome3D (use its `text`), never both.
- `TwoHalves` gap: 0 = closed heart, 1 = the halves near opposite frame edges. The camera and pose at a hand-off (09→10, 22→23, 30→31) must match.
- FX = named effects, two at most, each with its reason. Global finish (not counted): FilmGrain 0.25, Vignette 0.5.
- The impact pose is SOLID on its start frame. Entries may lead the hit; they never trail it.
- Text by default `config.colors.chrome`; white only for specular and shot 11; no red type at all; words turn red only through light.

### Sync grid (checked against onsets measured in music.mp3; tolerance 2 f)
- 0-372, about 135 BPM: beat 13.3 f, bar 53.3 f. Cuts at 52, 105, 186, 238, 292, 372. No drums: accents are soft synth pulses.
- 419-1275, 126 BPM: beat 14.3 f, bar 57.1 f. Bars 419, 476, 533, 590, 647, 705, 762, 819, 876, 933, 990, 1047, 1104, 1161, 1218, 1275.
  Inside a bar the beats are +14, +29, +43. Strong backbeat on +29.
- 846-873 is a drum fill. 933-1085 is nearly empty, with faint events at about 960, 989, 1017, 1046, 1074. 1085 riser. After about 1332: silence.
- `analysis.json` now exists. Move an accent up to 3 f to its marker; do not move a cut.

## 1. Palette and red budget
| section | frames | black | chrome/white | red, max screen area (hold / peak) | where red is allowed |
|---|---|---|---|---|---|
| intro | 0-186 | 92% | 5% | 3% / 8% | from 132 only: it arrives with the second figure |
| movement | 186-419 | 80% | 17% | 2% / 6% | the space between the figures, hairline, two lines, the seam |
| impact | 419-647 | 60% | 35% | 5% / 20% | the seam (inner), rim light, burst at 619 |
| experiment, dense | 647-876 | 62% | 32% | 4% / 12% | inside the heart, weaker at every crack |
| experiment, void | 876-1104 | 95% | 3% | 1% / 3% | drains to 0 by 933; then only the receding light |
| redzone | 1104-1275 | 45% | 25% | 30% / 70% | lights, haze, flashes; letter cores stay chrome |
| outro | 1275-1440 | 90% | 8% | 6% → 0% | fading reflection of the missing half |

deepRed for areas, red for edges and lines. Outside redzone, red is never a gradient behind a centred word.

## 2. Shot list
Every shot: `mood`, then **Feel** (intention), **Type+world** (how they touch), staging, sync. `[S]` = carries the symbol, figures or night imagery (15 shots). The rest stay typographic.

### INTRO 0-186: one light, then a second. Night to hope.
**01 | 0-52 | no text | SILENCE A | [S] mood night**
- Feel: someone is awake while everything else is asleep.
- Env: void light 0→.05. TwoHalves only=left, gap 1, upper right (x 68, y 34), 30% of frame height, reads as a moon; L red 0, key 0→.35, sweep 0→.3.
- Camera: push 1.00→1.03. FX: none. Contrast: opening. Sync: the song's fade-in; rim visible by f18.

**02 | 52-105 | "MR.KITTY" | minimal.whisper | [S] mood night**
- Feel: a signature left under a moon.
- Type+world: the crescent's sweep is the only light on the name; its brightness follows the sweep. x 14, y 82, s .55, e .1, fill 9, out fade.
- Env: same crescent, same unbroken push 1.03→1.06, sweep .3→.7. Micro: timecode, opacity .3, top right. FX: none.
- Contrast: void → one human-scale line. Sync: pulse 52.

**03 | 105-186 | "CHROME" | chrome3d.approach | [S] mood hope**
- Feel: far away, there is somebody else.
- Type+world: the word stands on the horizon like a building between two tiny figures; both walk toward it. p z -14→-9, ry 10→3; fill 8→14; y 48. L red 0→.35, key .4, sweep 0→.8. e .3, out cut.
- Env: Narrative figures, distance 1→.75, under the word; city skyline very dim behind if the budget allows. The second figure brings the first red of the film, from f132. No MetalStructures.
- Camera: slow linear approach. f165-186: key drops .4→.08, red rim and silhouettes remain. FX: none.
- Contrast: name in a corner → deep landscape. Sync: pulse 105; second light 132; key drop 165.

### MOVEMENT 186-419: approach.
**04 | 186-238 | "AFTER" | kinetic.rush | mood night**
- Feel: a decision to go out. x 36, y 44, s 1.1, e .4, fill 52, out cut. From the left edge, settled by f202.
- Env: void light .05; 2 px red hairline at y 63 (the horizon of shot 03 continues). Camera static.
- FX: DirectionalBlur 1→0 over 12 f, weight on entry; RGBSplit .25→0 with it.
- Contrast: distance → fast, flat, near. Sync: synth brightens at 186.

**05 | 238-292 | "DARK" | kinetic.stagger | mood night**
- Feel: steps, one after another. x 66, y 60, s 1.1, e .4, fill 44, out slice. Letters 3 f apart, passing in front of the hairline.
- Env: same void and hairline. Micro: corners, opacity .3. Camera: x drift -1%. FX: MotionTrail samples 4, each letter is a body.
- Contrast: one mass from the left → four from below, opposite side. Sync: beats 238, 252, 265.

**06 | 292-372 | "AFTER DARK" | kinetic.tracking | [S] mood hope** (absorbs old 07)
- Feel: closing a distance and being afraid to finish it.
- Type+world: the two figures walk in from either side and the letter-spacing CLOSES with them, fill 78→40. If the preset only opens, drive it in reverse. The word hangs above their heads and lights them.
  x 50, y 38, s .5, e .2, out cut. The figures stop short of touching.
- Env: Narrative figures, distance .7→.22, red .05→.3 in the space between them; haze light .08. Micro: none.
- Camera: push 1→1.05. FX: none; a feeling this small does not survive an effect.
- Contrast: letters as bodies → actual bodies, slow. Sync: bar 292; steps end on 345; stillness 345-372 while the energy dips.

**08 | 372-405 | "GRAVITY" | kinetic.wave | mood intensity**
- Feel: it is no longer a choice. x 50, y 50, s 1.35, e .7, fill 88, out fragment. Letters are pulled toward the centre x.
- Env: AbstractEnvironment lasers, intensity .5, two red lines converging. Camera: zoom 1→1.14 accelerating, rotate 0→-2.
- FX: RGBSplit follows highAt, max .35: rides the riser. Contrast: stillness → full width. Sync: riser from 372.

**09 | 405-419 | no text | SILENCE B (14 f) | [S] mood hope**
- Feel: the instant before contact.
- Env: void. TwoHalves gap .12, facing, key .05, inner .5: we see almost only the vertical red seam between them. Same pose and camera as shot 10.
- Camera: static. FX: none. Contrast: fullest frame so far → a thread of red. Sync: last beat before drop 1.

### IMPACT 419-647: contact. Love as weight, not as decoration. DROP 1.
**10 | 419-462 | "TWO" | TwoHalves text | [S] mood love**
- Feel: two masses lock and the room shakes.
- Type+world: gap 0 ON 419 (closed, solid). Text "TWO" in the same scene, behind the seam plane; the heart's lobes cut in front of T and O. Heart 80% of frame height, word fill 86.
- pose rx -6, ry -14→-6; L red .4, key 1, sweep .1→.6, inner .5→1→.6. e 1, out cut.
- Env: floor light .15, red .15; sparks count 80, burst 419, origin on the seam. Camera: fov 28, z 5.4→5.1.
- FX: CameraShake .7→0 in 10 f (mass); LightFlash chrome .3 (contact).
- Contrast: thread → massive metal. Sync: DROP 419; sweep crosses the seam on 447.

**11 | 462-476 | "ONE" | massive.slam | mood love** (half a second)
- Feel: the answer to shot 10. x 50, y 56, s 1.7, e .9, fill 104, out cut. Flat white, no metal.
- Env: void, light 0. Camera: rotate 3. FX: none. Contrast: lit volume → pure graphic. Sync: beat 462.

**12 | 476-533 | "DESIRE" | chrome3d.turn | mood love**
- Feel: looking at something for too long. p rx 24→10, ry -42→-12, rz -4, scale 1.5, from below; fill 92 at end. L red .2→.6, key .9, sweep 0→1. e .8, out cut.
- Env: MetalStructures blades progress .2→.6, red .2. Micro: none. Camera: y -0.8→-0.3.
- FX: none; red light travelling along the word is the event. Contrast: flat → slow and heavy. Sync: bar 476; sweep centre 504.

**13 | 533-590 | "DEEPER" | chrome3d.corridor | mood intensity**
- Feel: falling in. p letters in depth, first one past the lens at f576; scale 1.6. L red .5 at the far end, key .7. e .9, out zoom.
- Env: only the preset's corridor. Camera: z accelerating from 561, fov 40→48. FX: LightStreaks count 10 from 561: speed cue.
- Contrast: object in place → we move through it. Sync: bar 533, backbeat 561.

**14 | 590-619 | "NOIR" | massive.perspective | mood intensity**
- Feel: hitting the bottom. x 58, y 54, s 1.5, e .9, fill 96, out fragment. Vanishing point left.
- Env: void light .04, graphite floor line. Camera: ry -18→-26, zoom 1→1.06. FX: DirectionalBlur .8→0 over 8 f, the fall's momentum.
- Contrast: tunnel → one hard plane. Sync: bar 590.

**15 | 619-647 | "STRAIN" | fragmented.slices | mood intensity**
- Feel: the first damage. x 50, y 50, s 1.45, e 1, fill 94, out slice. Offset max 9%. The main cut is vertical at x 50, exactly where the heart's seam was.
- Env: void; shards count 90, burst 619. Camera: rotate 0→-4.
- FX: HorizontalDisplacement .6→.15, bands 7 (cut material); LightFlash red .3 (heat of the break).
- Contrast: plane → plane destroyed. Sync: backbeat 619, beat 633.

### EXPERIMENT 647-1104: living inside it, then losing it. No preset here appears in another section.
Dense part, 647-876: a new layout logic every half bar; nothing fits together any more.
**16 | 647-676 | "HALF" | massive.crop | mood intensity**
- Feel: only half is here. x 50, y 4, s 2.6, e .8, fill 130: the top half of the word is outside the frame. Out cut.
- Env: AbstractEnvironment frames, intensity .4, tilted 12 degrees. Camera: rotate -8, static. FX: Distort .15, unstable ink edge.
- Contrast: broken full word → one oversized remainder. Sync: bar 647.

**17 | 676-705 | "BETWEEN" | minimal.vertical | mood longing**
- Feel: the space is the subject. x 95, y 50, s .8, e .15, out cut. Barcode, intensity .3, pinned to the left 9%; the empty centre separates them.
- Micro: column beside the text, opacity .3. Camera static. FX: none. Contrast: giant crop → edges only. Sync: backbeat 676.

**18 | 705-762 | "ORBIT" | kinetic.spin | [S] mood love**
- Feel: still circling each other, and it is starting to cost.
- Type+world: letters spin around the heart; the heart is drawn over them, so they vanish behind it and come out again. x 50, y 50, s 1.2, e .6, fill 74, out slice.
- TwoHalves gap 0→.05, crack 0→.3 (steps on 733, 748), spin half a turn, off-centre x 42, 45% of frame height. L red .3, key .8, inner .6→.35.
- Env: void light .05. Camera: rotate 6→2. FX: MotionTrail samples 4 on the letters: shows their arc.
- Contrast: still edge → rotating mass. Sync: bar 705, beats 719, 733, 748.

**19 | 762-791 | "HOLLOW" | massive.stretch, then layered.outline at 776 | mood sadness**
- Feel: the same word with nothing inside. A 762-776 solid, full height; B 776-791 outline only. x 50, y 50, s 1.8, e .9, out cut, same registration.
- Env: void, light 0. Camera static. FX: none, the emptying is the effect. Contrast: many angles → frontal, binary. Sync: 762, 776.

**20 | 791-819 | "ECHO" | kinetic.orbit | mood longing**
- Feel: repeating something nobody answers. x 66, y 40, s .7, e .4, fill 26, out cut. The ring has no centre: the heart is missing from it.
- Env: AbstractEnvironment circles, intensity .3. Camera: rotate 0→10. FX: none. Contrast: full height → small ring. Sync: backbeat 791.

**21 | 819-848 | "AGAIN" | layered.stack | mood intensity**
- Feel: the same argument, stacked. x 28, y 50, s 1.25, e .7, out cut. A vertical wall 70% wide, bleeding top and bottom.
- Env: AbstractEnvironment blades, intensity .5, crossing on 819 and 833. Camera: rotate -90→-84.
- FX: ChromaticAberration .3 only while a blade crosses. Contrast: small ring → densest frame yet. Sync: 819, 833.

**22 | 848-876 | "BREAK" | fragmented.grid | [S] mood intensity**
- Feel: it gives way in blows, not all at once.
- Type+world: the heart is behind the word, visible through the gaps the cells open. x 50, y 52, s 1.5, e 1, fill 96, mis-registration max 6%, out cut.
- TwoHalves centred, 85% of frame height, crack .3→1 stepping on 850, 854, 861, 868, 872; inner flickers down 1→.4 on the same steps.
- Env: void. Camera static. FX: HorizontalDisplacement .35 on those steps: the drum fill does the breaking.
- Contrast: wall of type → the thing it was about. Sync: fill 846-873.

Void part, 876-1104: absence. Slow, desaturated. No cuts inside a shot, no pulses, no shake. Red leaves with the other person.
**23 | 876-990 | "APART" until 933, then no text | massive.scroll | [S] mood sadness | SILENCE C from 933** (absorbs old 24)
- Feel: nobody slams a door; the distance simply grows.
- Type+world: the halves come apart on the 876 hit and the word crosses in the opening BEHIND them, slowing to a stop by 925 and fading by 940. x 50, y 50, s .9, e .3, 30% brightness, out fade.
- TwoHalves gap 0→.45 by 933, →1 by 990, linear, crack 1; inner .5→0 by 933. From 945 the right half dims out as it leaves; the left stays, small. L red .2→0, key .5→.2.
- Env: void light .04; dust count 30. Micro: none. Camera: one slow pull back 1.06→1. FX: none.
- Contrast: violence → slow physics. Sync: BREAK hit 876, texture bar to 933, then almost silence.

**25 | 990-1047 | "DISTANCE" | layered.depth | [S] mood loneliness**
- Feel: a whole city lit, and none of the windows is the right one.
- Type+world: one small figure stands in front of the word and hides part of one letter; the word is barely lit, like a building. x 50, y 44, s .9, e .1, fill 46, layers at 8-18% brightness, sliding 1%. Out fade.
- Env: Narrative figureAlone, right of centre x 63, 14% of frame height; Narrative city far behind, light .25. Red 0. Micro: none.
- Camera: push 1→1.02. FX: none. Contrast: metal → human scale. Sync: bar 990, no accent.

**26 | 1047-1085 | "FADE" | layered.echo | [S] mood longing**
- Feel: trying to keep a light in sight.
- Type+world: the word sits beside a receding red light and is lit by it; as the light goes, the word disperses into dust that drifts toward it. x 38, y 52, s .3, e .3, fill 10, crisp until 1064, then ParticleSystem gather, shape "FADE", progress 1→0. Out cut.
- Env: Narrative recedingLight at x 50, y 50, progress 0→1. Camera static. FX: none.
- Contrast: city → one lamp. Sync: bar 1047, faint event 1074.

**27 | 1085-1104 | no text | SILENCE D, the held breath (19 f) | mood longing**
- Feel: the last point of that light. 6 px, red, x 50, y 50, constant until 1099, then OFF. Frames 1099-1103 are black on purpose.
- Camera locked. FX: none. The riser is loud; the picture refuses to follow it. Contrast: dust → a point → nothing. Sync: riser 1085.

### REDZONE 1104-1275: it comes back all at once. DROP 2. Silhouettes survive a freeze-frame.
**28 | 1104-1161 | "RETURN" | TwoHalves text | [S] mood intensity**
- Feel: wanting someone back so hard it becomes physical.
- Type+world: at 1104 the frame is ALREADY full of red-lit chrome shards around a solid word (fill 90, in front). They are dragged past and behind the letters and shut into the heart exactly on 1133.
- TwoHalves explode .7→0 (1104-1133, accelerating), crack .5 stays as scars, gap 0; inner .3→1 on 1133. L red 1, key .9, sweep .2→.8. e 1, out cut.
- Env: redglow red .8, light .2; embers count 120. Camera: fov 26, push 1→1.04.
- FX: CameraShake .8→0 in 12 f on 1104, .4 on 1133: arrival and lock. The flash is the transition; add no other.
- Contrast: black → red metal everywhere. The largest jump of the film. Sync: DROP 1104, backbeat 1133.

**29 | 1161-1190 | "COLLIDE" | massive.slam | mood intensity**
- Feel: no distance left. x 50, y 50, s 1.5, e 1, fill 112, out cut. Black on deepRed at 1161, inverted to chrome on black at 1175.
- Env: flat deepRed, then void. Camera: rotate -3, then 3. FX: Glitch .4 for 4 f at 1175 hides the seam; LightFlash per ledger.
- Contrast: volume → two-colour poster. Sync: 1161, 1175.

**30 | 1190-1218 | "SHATTER" | chrome3d.explode | [S] mood intensity**
- Feel: breaking on purpose, to be remade.
- Type+world: the word bursts and its debris condenses into the heart: a word becomes the symbol.
- p scale 1.15, ry -8→6; explode 0 until 1204, →1 by 1214; fill 90 before breaking; L red .8, key 1, sweep 0→1. e 1, out fragment. ParticleSystem gather, shape heart, progress 0→1 from 1206 to 1218, matching the heart position in 31.
- Env: haze red .5. Camera: z 5→4.4. FX: CameraShake .5 on 1204. Intact and readable for 14 f.
- Contrast: poster → matter in depth. Sync: 1190, 1204.

**31 | 1218-1275 | "AFTER DARK" | TwoHalves text (climax, one unbroken take) | [S] mood love**
- Feel: for one bar, everything is held.
- Type+world: the whole title is held between the halves; one half passes in front of the first letters, the other behind the last ones. Never more than one letter hidden at a time.
- TwoHalves gap .3→.22→.3 breathing on 1232 and 1247, tilt 8→-6, inner 1; text pose ry -10→8, scale to fill 92. L red .9→.4 from 1257, key 1, sweep 0→2. e 1, out cut. From 1257 the gap starts to open, →.45.
- Env: redglow red .5; embers count 100. No MetalStructures. Camera: z 5.6→4.9, one continuous move.
- FX: RGBSplit .4 for 4 f on 1247 (controlled fault); LightStreaks count 8 behind.
- Contrast: debris → the title, solid, dominating. Sync: bar 1218, beats 1232, 1247.

### OUTRO 1275-1440: subtraction. The music dies; one light stays on.
**32 | 1275-1440 | "CHROME//NOIR" | TwoHalves only=left, text | [S] mood longing, one take in three phases**
- Feel: the first night again, but now we know what is missing.
- **Leave 1275-1332**: the right half has gone and red goes with it (L red .3→0, inner 0). The left crescent rises to the shot 01 position (x 68, y 34) and scale: it is a moon again. Embers 40→0 by 1310. Text key 0→.45 from 1293.
- **Hold in silence 1332-1395**: title x 50, y 56, fill 56→62, key .45→.75 by 1345, sweep .6→1 done by 1370. The moon is the title's light source. Legible 1330-1395.
- **Fade 1395-1430**: title first, crescent last (by 6 f), to #050505. Black 1430-1440 (intentional).
- Env: Narrative reflection under the title: the reflected crescent is still red for a moment and fades by 1385; a faint memory, .12→0. Micro from 1345: "AFTER DARK / MR.KITTY", x 50, y 82, opacity .45.
- e .4, out fade. Camera: linear creep only. FX: none. No accent after 1289. If one light source is not possible with `only`, use Chrome3D for the title and Narrative moon for the crescent.
- Contrast: everything → one crescent and a name. Sync: bar 1275, song fade 1302-1332.

## 3. Transitions (for `src/data/timeline.js`; `at` = midpoint)
| at (s) | mid f | window f | preset | seconds | intensity | scope | reason |
|---|---|---|---|---|---|---|---|
| 6.2 | 186 | 174-198 | maskReveal | 0.8 | 0.8 | intro → movement | the horizon opens as an aperture |
| 9.733 | 292 | 283-301 | chromeWipe | 0.6 | 0.6 | inside movement | the first metal glint reaches the couple |
| 13.967 | 419 | 413-425 | typoCollision | 0.4 | 1.0 | movement → impact | two masses meet; type collides with the halves |
| 19.667 | 590 | 584-596 | directionalZoom | 0.4 | 0.9 | inside impact | continues the corridor travel |
| 20.633 | 619 | 613-625 | letterFragment | 0.4 | 0.9 | inside impact | the plane breaks where the seam was |
| 21.567 | 647 | 641-653 | horizontalSlice | 0.4 | 1.0 | impact → experiment | cuts the layout grid itself |
| 27.3 | 819 | 813-825 | geometric | 0.4 | 0.8 | inside experiment | the orbit ring becomes the shutter |
| 36.8 | 1104 | 1100-1108 | redFlash | 0.267 | 0.9 | experiment → redzone | ignition out of black |
| 40.6 | 1218 | 1212-1224 | glitchDisplacement | 0.4 | 0.8 | inside redzone | the gathered heart snaps into solid metal |
| 42.5 | 1275 | 1257-1293 | reflectionWipe | 1.2 | 0.7 | redzone → outro | a slow reflection takes the other half away |

All other cuts are hard. No transition anywhere between 876 and 1100. Rules for the builder:
- Section transitions mount both sections. The outgoing one holds its last pose past its end; the incoming one clamps to its frame 0 before its start.
- "Inside" transitions have the same section on both sides: overlay plus transform only, never remount; the shot cut hides at the mid frame.
- Transitions must not eat a silence. typoCollision and redFlash keep their first half black: no visible type or red before 417 and 1102.
- At 419 and 1104 the incoming image is at full strength ON the mid frame.

## 4. Flash ledger (the only full-frame flashes allowed)
| f | colour, amount | decay | f | colour, amount | decay |
|---|---|---|---|---|---|
| 419 | chrome .30 | 4 f | 1175 | red .25 | 5 f |
| 619 | red .30 | 5 f | 1204 | red .45 | 6 f |
| 1104 | redFlash transition | 6 f | 1218 | red .50 | 7 f |
| 1161 | red .40 | 5 f | 1247 | red .30 | 6 f |

At most 2 onsets in any 30 f span, under the limit of 3. Shot 29's colour inversion happens on the 1175 flash and counts as the same event.
No pulse-driven or audio-driven flash on top. If glitchDisplacement brings its own flash, drop the 1218 entry.

## 5. Rhythm check
- Long holds: 32 (5.5 s), 23 (3.8 s), 03 and 06 (2.7 s), then 12, 13, 18, 25, 28, 31 (one bar each). Sub-second cuts: 11 and both cues of 19 (about 0.5 s), plus every half-bar shot.
- Breathing room: 06 (2.7 s), 23 (3.8 s), 25 (1.9 s), 26 (1.3 s). No text: 01, 09, 23 from 933, 27.
- The symbol's life: moon 01-02 | seam 09 | locked 10 | cracking 18 | broken 22 | drifting 23 | light only 26-27 | rebuilt 28 | gathered 30 | open embrace 31 | moon 32.
- Preset ownership: experiment uses only massive.crop, massive.stretch, massive.scroll, minimal.vertical, kinetic.spin, kinetic.orbit,
  layered.stack, layered.outline, layered.depth, layered.echo, fragmented.grid. They are banned in every other section.

## 6. Rejection checklist (any "yes" at final review sends the shot back)
1. Two consecutive shots with text centred at the same size, unless it is the deliberate 19 A/B swap.
2. Text that fades in with a small upward slide.
3. Chrome that is a grey gradient: no black horizon, no hard specular, or reflections that do not move when the object or light moves.
4. The heart looks like an emoji, a Valentine card or a logo: glossy red, floating, pulsing, or centred with nothing touching it. Or red used as a glow behind everything; red above its section budget; any purple, cyan or neon halo. (Aberration fringes stay thin.)
5. Glitch, shake or RGB split running continuously instead of answering a marker.
6. Every beat treated the same: a constant zoom pulse, or a silence or void shot filled "so it isn't empty".
7. Microtext that is bigger, brighter or busier than its opacity here, or looks like a fake sci-fi HUD.
8. An impact that arrives after its hit, or eases in softly where it should land solid. Check 419 and 1104 frame by frame.
9. Letters clipped by accident: bleed is allowed only in 11, 16, 19, 21, 29 and when the lens passes through type in 13 and 30.
10. With the sound off and the words covered, the story (alone, approach, union, crack, loss, return, one left) cannot be followed; or any symbol appears without a reason.
