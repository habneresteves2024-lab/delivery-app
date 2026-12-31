import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {config} from '../data/configuration.js';
import {clamp} from '../lib/math.js';
import {pulse} from '../audio/BeatTimeline.js';
import {createTwoHalves, place} from '../lib/three/twoHalves.js';
import {createMetal} from '../lib/three/metal.js';
import {layoutText} from '../lib/three/letters.js';
import {setCamera, sweepAngle, useMeshFont, useStage} from '../lib/three/stage.js';

export {createTwoHalves};

/**
 * THE TWO HALVES. gap 0 = locked heart (about 2.5 wide, 2.4 tall), 1 = apart and turned away.
 * crack opens lit fissures in place; explode throws the chunks. 0 on both = the untouched solids.
 * spin = rotation about y, tilt = lean about z (radians), pose adds a full transform on top.
 * moon 0..1 morphs each half between half-heart and true crescent moon; by default it follows gap (0 locked, 1 apart) and is 1 for `only`.
 * thread: filament of light tying them; it tightens with gap, frays, and snaps at gap = snapAt (>= 1 never snaps).
 * light.fill 0..1 lifts the word only, never the halves.
 * only: a single crescent, centred on the origin (centered={false} keeps its place in the pair).
 */
export const TwoHalves = ({
  gap = 0, crack = 0, explode = 0, spin = 0, tilt = 0, pose, camera, light = {}, only = null, moon = null, thread = 1, snapAt = 0.72, centered = true, absFrame = null, seed = 'halves',
  leftPose, rightPose, spread = 1, cuts = 7,
  text = '', textPose, letterPose, textFit = 5, textDepth = 0.4, textBevel = 0.035, tracking = 0.02, font: fontFile = config.fonts.mesh,
  opacity = 1, resolution = 1, style,
}) => {
  const frame = useCurrentFrame();
  const font = useMeshFont(fontFile);
  const ref = useStage((st) => {
    const hk = [seed, cuts, spread].join('|');
    if (st.hk !== hk) {
      if (st.halves) { st.scene.remove(st.halves.group); st.halves.dispose(); }
      st.hk = hk; st.halves = createTwoHalves({seed, cuts, spread}); st.scene.add(st.halves.group);
    }
    const tk = [text, textDepth, textBevel, tracking, fontFile].join('|');
    if (st.tk !== tk) {
      st.tk = tk; if (st.word) st.scene.remove(st.word);
      st.word = new THREE.Group(); st.scene.add(st.word); st.lay = null;
      if (text) {
        st.type ??= createMetal();
        st.lay = layoutText(font, fontFile, text, {depth: textDepth, bevel: textBevel, tracking});
        st.lay.letters.forEach((l) => { const g = new THREE.Group(); g.add(new THREE.Mesh(l.geo, st.type)); st.word.add(g); });
      }
    }
    const beat = absFrame == null ? 0 : clamp(pulse(absFrame, 'bass', 5));
    const red = light.red ?? 0.6, key = light.key ?? 1;
    if (st.type) { const u = st.type.userData.u; u.uKey.value = key; u.uRed.value = red; u.uFill.value = light.fill ?? 0; u.uHalfDepth.value = textDepth / 2; }
    st.scene.environmentRotation.set(0, sweepAngle(light.sweep), 0);
    setCamera(st.camera, camera);
    place(st.halves.group, pose);
    st.halves.update({gap, crack, explode, spin, tilt, inner: (light.inner ?? 0.6) * (0.85 + 0.3 * beat), red, key, only, moon, centered, thread, snapAt, time: absFrame ?? frame, leftPose, rightPose});
    if (st.lay) {
      place(st.word, textPose);
      if (textFit > 0 && st.lay.width > textFit) st.word.scale.multiplyScalar(textFit / st.lay.width);
      st.word.children.forEach((o, i) => { place(o, letterPose?.(i, st.lay.letters.length) ?? {}); o.position.x += st.lay.letters[i].x; });
    }
  }, {ready: !text || Boolean(font), resolution});
  return (
    <AbsoluteFill style={{pointerEvents: 'none', opacity, ...style}}>
      <canvas ref={ref} style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}} />
    </AbsoluteFill>
  );
};
