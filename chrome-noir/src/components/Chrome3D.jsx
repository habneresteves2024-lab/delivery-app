import React from 'react';
import {AbsoluteFill} from 'remotion';
import * as THREE from 'three';
import {config} from '../data/configuration.js';
import {clamp, rnd} from '../lib/math.js';
import {createMetal} from '../lib/three/metal.js';
import {layoutText} from '../lib/three/letters.js';
import {shardLetter} from '../lib/three/shards.js';
import {setCamera, sweepAngle, useMeshFont, useStage} from '../lib/three/stage.js';

const Q = new THREE.Quaternion(), V = new THREE.Vector3(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4();
const place = (o, {x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, scale = 1} = {}) => {
  o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.setScalar(Math.max(1e-4, scale));
};
const mesh = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = true; return m; };

/**
 * Extruded, beveled chrome letters. Units: cap height = 1 at scale 1, camera z=5 fov 35, angles in radians.
 * fit: maximum word width in world units (shrinks only; 0 = never shrink). See docs/PRODUCTION.md for the rest.
 */
export const Chrome3D = ({
  text = 'CHROME', pose, letterPose, camera, light = {}, explode = 0, seed = 'noir', depth = 0.5, bevel = 0.04,
  opacity = 1, bend = 0, fit = 5, tracking = 0.02, spread = 1, cuts = 4, font: fontFile = config.fonts.mesh, resolution = 1, style,
}) => {
  const font = useMeshFont(fontFile);
  const ref = useStage((st) => {
    const key = [text, depth, bevel, tracking, seed, cuts, fontFile].join('|');
    if (st.key !== key) {
      if (st.root) st.scene.remove(st.root);
      st.key = key;
      st.metal ??= createMetal();
      st.root = new THREE.Group(); st.scene.add(st.root);
      st.lay = layoutText(font, fontFile, text, {depth, bevel, tracking});
      st.nodes = st.lay.letters.map((l) => {
        const g = new THREE.Group(); g.userData = {l, whole: mesh(l.geo, st.metal), shards: null};
        g.add(g.userData.whole); st.root.add(g); return g;
      });
    }
    const u = st.metal.userData.u;
    u.uKey.value = light.key ?? 1; u.uRed.value = light.red ?? 0.6; u.uFill.value = light.fill ?? 0; u.uHalfDepth.value = depth / 2;
    st.scene.environmentRotation.set(0, sweepAngle(light.sweep), 0);
    setCamera(st.camera, camera);
    place(st.root, pose);
    const {width} = st.lay;
    if (fit > 0 && width > fit) st.root.scale.multiplyScalar(fit / width);
    const ex = clamp(explode), n = st.nodes.length, R = bend ? width / bend : 0;
    st.nodes.forEach((g, i) => {
      const {l, whole} = g.userData;
      place(g, letterPose?.(i, n) ?? {});
      if (R) { const a = l.x / R; g.position.x += Math.sin(a) * R; g.position.z += (Math.cos(a) - 1) * R; g.rotation.y += a; }
      else g.position.x += l.x;
      const broken = ex > 0;
      whole.visible = !broken;
      if (broken && !g.userData.shards) {
        g.userData.shards = shardLetter(l, `${seed}-${i}`, cuts).map((s, j) => {
          const m = mesh(s.geo, st.metal), k = `${seed}-${i}-${j}`;
          m.matrixAutoUpdate = false;
          // blast outward from the word centre, biased by where the shard sits, with a few flying at the lens
          const dir = new THREE.Vector3(s.center.x * 2.2 + (l.x / Math.max(1, width)) * 2.6 + rnd(k + 'x', -0.35, 0.35), s.center.y * 2.6 + rnd(k + 'y', -0.3, 0.3), rnd(k + 'z', -0.7, 1.5));
          const axis = new THREE.Vector3(rnd(k + 'u', -1, 1), rnd(k + 'v', -1, 1), rnd(k + 'w', -0.6, 0.6)).normalize();
          m.userData = {c: s.center, dir: dir.multiplyScalar(rnd(k + 'd', 0.75, 1.35)), axis, spin: rnd(k + 's', 0.7, 2.6), delay: rnd(k + 'l', 0, 0.12)};
          g.add(m); return m;
        });
      }
      g.userData.shards?.forEach((m) => {
        m.visible = broken;
        if (!broken) return;
        const {c, dir, axis, spin, delay} = m.userData;
        const e = clamp((ex - delay * Math.min(1, ex * 4)) / (1 - delay));
        // T(c + move) * R * T(-c): rotation about the shard's own centre, identity at 0
        M.compose(V.copy(c).addScaledVector(dir, e * spread), Q.setFromAxisAngle(axis, spin * e * spread), new THREE.Vector3(1, 1, 1));
        m.matrix.copy(M.multiply(M2.makeTranslation(-c.x, -c.y, -c.z)));
        m.matrixWorldNeedsUpdate = true;
      });
    });
  }, {ready: Boolean(font), resolution});
  return (
    <AbsoluteFill style={{pointerEvents: 'none', opacity, ...style}}>
      <canvas ref={ref} style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}} />
    </AbsoluteFill>
  );
};
