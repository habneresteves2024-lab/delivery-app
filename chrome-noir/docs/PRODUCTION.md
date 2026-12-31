# CHROME//NOIR — production contract

48 s kinetic-typography film, 1920x1080, 30 fps, Remotion 4 + React 19 + plain three.js. Darkwave, DARK LUXURY:
black dominant, chrome typography, red used selectively. Not neon, not cyberpunk, not a template. Editorial, heavy, precise.

## Hard rules
- Deterministic: only useCurrentFrame / interpolate / `random(seed)`. No Math.random, Date, timers, rAF, CSS animation/transition.
- Palette ONLY from `config.colors` (tints via alpha / mixing between them). Fonts ONLY from `config.fonts`.
- NO SONG LYRICS anywhere. Allowed copy: CHROME, NOIR, AFTER DARK, MR.KITTY, and art-direction words
  (SIGNAL, PULSE, STEEL, IMPACT, MIRROR, FRACTURE, RED ZONE, VOLTAGE, VELVET, BLACKOUT…) and technical microtext.
- Multiply effects by the matching `config.intensity.*`.
- Every component returns full-frame absolutely positioned layers, pointer-free, transparent unless it's a background.
- Performance budget (software GPU, 4 cores): a 1080p frame of the FINAL composite should be < 1.2 s. Avoid huge SVG blur
  filters (stdDeviation > 20 full-frame), >6 stacked filters, >400 DOM nodes per component. Prefer gradients to blur; canvas for particles.
- Sanitize SVG ids per instance (`React.useId().replace(/:/g,'')`).
- Only edit the files you own. Do not touch git, package.json, or other agents' files. No new dependencies.
- Red flashes: max 3 per second, never full-white strobe (photosensitivity).

## Shared
`src/lib/math.js` clamp lerp ease prog rnd · `src/audio/BeatTimeline.js` energyAt/bassAt/midAt/highAt(absFrame),
pulse(absFrame,type,decay), markersOf(type), snap · `src/data/*`. **REAL SONG SUPPLIED (public/audio/music.mp3, 44.5 s): two tempos.** Not a 120 BPM grid; always snap to markers.
0–12.3 s ≈135 BPM pulsing synth, no drums (fade-in 0–3 s; brighter from 6.2; low swell/riser 12.3–13.97) → **DROP 1 at ≈13.97 s (f419)** → 126 BPM, bar = 1.902 s =
57.1 f, beat = 0.476 s = 14.3 f, big hit each bar (≈15.88 17.79 19.69 21.59 23.50 25.40 27.31 29.2) → **29.2 s (f876) BREAK**: hit, 1 bar of texture, near-empty until riser 36.2 →
**DROP 2 ≈36.8 s (f1104)** → fades 43.4–44.4 → silence until 48.0 (f1440).
Sections: intro 0–186, movement 186–419, impact 419–647, experiment 647–1103 (dense until 876, then void), redzone 1103–1275, outro 1275–1440.
Envelopes need the ABSOLUTE frame; inside a <Sequence> pass `absFrame` as a prop.

## Working method
Put a demo in `src/demos/<name>.demo.jsx` exporting `demos=[{id,component,durationInFrames}]`, then
`DEMO=<name> node scripts/stills.mjs demo-<id> 0,10,20,40 [outDir] [scale]` (~5–10 s; 960x540 by default; makes sheet.jpg).
LOOK at the images with Read, critique as a severe art director, iterate. Keep each command below ~1 min; the CPU is shared
by 10 people: one render process at a time, few frames at scale 0.5. Never start Remotion Studio.
Log one line per milestone: `echo "$(date +%T) <role>: …" >> docs/log.txt`.

## Modules, owners, API  (cue components read the LOCAL frame from useCurrentFrame; they sit in a <Sequence>)
### MODELAGEM → src/components/Chrome3D.jsx, ChromeText.jsx, MetalStructures.jsx, src/lib/three/*
- `<Chrome3D text pose={{x,y,z,rx,ry,rz,scale}} letterPose={(i,n)=>({x,y,z,rx,ry,rz,scale})} camera={{x,y,z,fov,lookAt}} light={{red,key,sweep}} explode={0..1} seed depth bevel opacity bend />`
  real extruded + beveled Anton letters (TTF via opentype.js / public/fonts), MeshPhysical metal, procedural studio env map with
  softbox strips (black/chrome/red), so reflections TRAVEL when pose/`light.sweep` change. `explode` breaks letters into designed shards.
  World units: text cap height = 1 at scale 1, default camera z=5 fov 35.
- `<ChromeText text fontSize sweep={0..1} red={0..1} font extrude style />` cheap 2D SVG/CSS chrome: multi-stop horizon gradient, specular band, dark extrusion, edge highlight.
- `<MetalStructures variant='monolith'|'rings'|'blades'|'corridor' progress={0..1} red={0..1} absFrame />` three.js environments.
### DESENHO → src/components/Background.jsx, AbstractEnvironment.jsx, ParticleSystem.jsx, MicroTypography.jsx
- `<Background variant='void'|'floor'|'fog'|'haze'|'redglow' red={0..1} light={0..1} absFrame />`
- `<AbstractEnvironment variant=… progress={0..1} absFrame intensity />` SVG/CSS: 'lasers' 'frames' 'circles' 'grid' 'technical' 'beams' 'blades' 'crosshair' 'isometric' 'barcode'
- `<ParticleSystem variant='dust'|'sparks'|'embers'|'shards'|'rain' count seed burstFrame absFrame intensity origin={{x,y}} />` canvas
- `<MicroTypography variant='corners'|'timecode'|'column'|'ticker'|'spec'|'coordinates' absFrame opacity label />`
### MOTION → src/components/{MassiveTypography,KineticTypography,FragmentedTypography,MinimalTypography,LayeredTypography}.jsx, components/presets.js, components/CueRenderer.jsx
- All: `{text, durationInFrames, x, y (percent), scale, emphasis 0..1, exit:'cut'|'fade'|'slice'|'fragment'|'zoom', variant, seed, absFrame, ...props}`; text of ANY length must fit sensibly (auto-fit).
- Massive: 'slam' 'crop' 'perspective' 'scroll' 'stretch'. Kinetic: 'rush' 'drop' 'spin' 'stagger' 'tracking' 'orbit' 'typeOn' 'wave'.
  Fragmented: 'slices' 'shards' 'grid' 'reassemble'. Minimal: 'line' 'corner' 'vertical' 'whisper'. Layered: 'depth' 'echo' 'stack' 'outline'.
- `presets.js`: `presets = {'massive.slam': {component, props}, …, 'chrome3d.approach','chrome3d.slam','chrome3d.turn','chrome3d.explode','chrome3d.corridor'}` (chrome3d.* wrap Chrome3D).
- `<CueRenderer cues={lyrics} />` maps data/lyrics.js cues to Sequences.
### ARTES/VFX → src/effects/{Glitch,ChromaticAberration,ChromeReflection,LightFlash,MotionEffects,LensAndGrain}.jsx, effects/index.js
- wrappers `<Glitch amount seed>` `<RGBSplit amount angle>` `<ChromaticAberration amount>` `<HorizontalDisplacement amount bands seed>` `<DirectionalBlur amount angle>` `<Distort amount seed>`
  `<MotionTrail samples shutter>` `<CameraShake amount seed>` `<ScaleImpact amount>` `<Camera x y zoom rotate rx ry>`; overlays `<ChromeReflection progress>` `<LightFlash amount color x y>` `<LightStreaks progress count>` `<FilmGrain amount>` `<Vignette amount>` `<Letterbox amount>` `<Scanlines amount>`
- wrappers MUST return children untouched (no filter, no extra cost) when amount≈0; must keep the same React tree shape so children don't remount.
### SUBCHEFE → src/transitions/*.jsx, transitions/index.js
- `<TransitionLayer transitions={transitions} from data/timeline.js />` overlay type AND `useTransitionTransform`/wrapper type:
  `<TransitionStage transitions renderSection={(id)=>…} sections />` mounts outgoing + incoming section during overlap and mixes them.
- presets: chromeWipe glitchDisplacement typoCollision redFlash letterFragment directionalZoom maskReveal horizontalSlice geometric reflectionWipe — each {at, seconds, intensity, props}.
### ÁUDIO → scripts/synth-track.mjs, scripts/analyze-audio.mjs, src/audio/*, public/audio/*
### PRINCIPAL (then) → src/sections/*.jsx, src/compositions/ChromeNoir.jsx, src/data/lyrics.js, src/data/timeline.js (transitions)

## 13. SEMANTIC STORYTELLING (client's critical requirement; overrides anything above on conflict)
The film must be FELT without understanding English. One coherent narrative, one evolving symbol, no parade of icons.
**Symbol: THE TWO HALVES.** Two chrome crescents (each reads as a moon). Facing each other and joined they make a heart. They are the couple.
Arc: night, one crescent alone → a second light, two distant silhouettes approach (hope) → DROP 1: halves lock into a chrome heart (love as impact, heavy, not cute)
→ heart orbits, strains, cracks (relationship under tension) → BREAK 29.2 s: halves drift apart, one silhouette alone, city lights far off, a receding light (loneliness, longing)
→ DROP 2: fragments return violently, heart rebuilt from shards with red light inside (desire, intensity) → it opens again; one crescent stays as a moon, its reflection fading; CHROME//NOIR.
Rules: type must INTERACT with the symbol/environment (passes behind, is held inside the ring of the halves, reflected on the floor, seen through fog, breaks into particles that become the symbol).
Red = the presence of the other person: it grows when they are close, leaves when they leave. Quiet passages breathe; sadness is slow and desaturated.
No real or recognizable people: silhouettes are abstract, clothed, non-sexual, faceless figures.
**Interpretation basis:** song title, audio energy/arrangement, and the client's theme list. The lyrics were NOT supplied: never claim or imply a lyric's meaning, never quote one.
**Mood system:** every cue in lyrics.js has `mood`: 'night'|'love'|'loneliness'|'longing'|'intensity'|'sadness'|'hope'. src/data/moods.js maps mood → {red, light, saturation, speed, particles, environment, symbol state, camera}.
So when real lyrics are pasted with moods, the visuals follow the meaning. A cue/shot may override its mood's defaults.
### New modules
- MODELAGEM: `src/components/TwoHalves.jsx` `<TwoHalves gap={0..1} crack={0..1} explode={0..1} spin tilt pose camera light={{red,key,sweep,inner}} only={'left'|'right'|null} absFrame seed />` same metal/env as Chrome3D, crescents that join exactly into a heart at gap 0; `inner` = red light in the seam. Optional `text` prop: Chrome3D letters rendered in the SAME scene with `textPose`, so halves pass in front of and behind the word.
- DESENHO: `src/components/Narrative.jsx` `<Narrative variant='figures'|'figureAlone'|'moon'|'city'|'recedingLight'|'reflection'|'fogText' progress absFrame distance={0..1} red light text />`; ParticleSystem gains variant 'gather' (particles condense into / disperse from a `shape`: 'heart'|'crescent'|text) with progress.

## 14. CLIENT REFERENCE (look at docs/reference/{sheet,a,b,c}.jpg; a,b,c are 5 fps sequences). Learn its language, do NOT copy its words, logo or shots.
What makes it work, and what we adopt:
1. **One continuous camera** flying through a deep 3D world where the words already live at different positions/rotations. The camera whips from word to word
   (roll 30–90°, dolly, passes very close to letters), decelerates on the word, drifts, whips again. Almost no hard cuts inside a section. Words read one at a time, on the beat.
2. **Heavy real motion blur** (sub-frame accumulation) on whips + depth of field: near letters huge and soft, previous words stay blurred in frame.
3. **Letters arrive individually**: flip in on their own axis, going grey→white as they turn to the light.
4. **Red smoke/nebula** world: dark, out-of-focus red clouds with parallax, floating bokeh dust, small anamorphic flare. Black still ≥55% of the frame.
5. **Lines that connect**: thin luminous arcs/filaments run through space and link word to word; radial threads burst from behind a word.
6. **Meaning-objects made of graphics**: ours are the two crescents/heart, moon, figures, and a thread of light tying one half to the other (it stretches, frays, snaps, re-ties).
7. **Zoom through a letter counter** (inside the O) as a transition.
8. **Quiet intro**: small elegant serif (config.fonts.serif) on black, soft glow, film dust, tone warming to red right before the drop. Then the world explodes open.
9. Finish: soft white bloom on letters, slight red/chrome fringe, dust, vignette. Tasteful glow is now WANTED.
Ours must go beyond it: chrome material, real story, better typography. Fewer bare flat cards, less empty technical microtext (drop most of it).
### Consequences (override the storyboard where they conflict)
- movement (from f292), impact, experiment-dense and redzone each become ONE flight world (`FlightWorld`), with the storyboard's words, moods and symbol placed along the path; bar/beat = arrival of the camera on the word.
- Intro words and void words use the serif. Break (875–1085) stays nearly still: that contrast is ours.
- MOTION builds `src/components/FlightWorld.jsx`: `<FlightWorld words={[{id,text,start,end,pos,rot,size,material:'white'|'chrome'|'outline',letterIn:'flip'|'rise'|'spin'|'none',emphasis,mood}]} path={auto from words, overridable keyframes} absFrame samples={1..10 adaptive to camera speed} dof threads objects={(three scene hook)} />`
  three.js, sharing src/lib/three (env, letters, metal); motion blur by averaging N deterministic sub-frame renders; auto-layout if pos/rot are omitted, so changing lyrics still works. Transparent background.
- DESENHO builds `src/components/Nebula.jsx`: `<Nebula absFrame camera={{x,y,roll,zoom}} red light density seed />` pre-generated tiled/warped noise on canvas at low res + bokeh dust; and `<Threads …>` filaments if not in FlightWorld.
- ARTES builds `<Bloom amount>`, `<AnamorphicFlare x y amount>`, `<FilmDust amount>`.
- MODELAGEM makes TwoHalves usable as an `object` inside FlightWorld: export `createTwoHalves(three-context)` returning {group, update(state)}.
