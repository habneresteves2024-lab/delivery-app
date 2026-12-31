import React from 'react';
import {AbsoluteFill} from 'remotion';
import * as THREE from 'three';
import {toCreasedNormals} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {config} from '../data/configuration.js';
import {clamp, ease, lerp, rnd} from '../lib/math.js';
import {pulse} from '../audio/BeatTimeline.js';
import {createMetal, withCut} from '../lib/three/metal.js';
import {setCamera, useStage} from '../lib/three/stage.js';

const cache = new Map();
const memo = (key, make) => { if (!cache.has(key)) cache.set(key, withCut(make())); return cache.get(key); };
const extrude = (shape, depth, bevel, curveSegments = 24) => {
  const g = new THREE.ExtrudeGeometry(shape, {depth: depth - 2 * bevel, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments});
  g.translate(0, 0, -(depth - 2 * bevel) / 2); g.deleteAttribute('uv');
  return toCreasedNormals(g, 0.4);
};
const poly = (pts) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
const slab = (w, h, d, b = 0.03) => memo(`slab${w},${h},${d},${b}`, () => extrude(poly([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]), d, b));
/** Chamfered band swept around z with exact normals; `gap` (radians, half-angle) leaves it open with capped ends. */
const ring = (r, t, d, gap = 0) => memo(`ring${r},${t},${d},${gap}`, () => {
  const c = Math.min(t, d) * 0.24, a = r - t, h = d / 2, N = 160;
  const prof = [[r, -h + c], [r, h - c], [r - c, h], [a + c, h], [a, h - c], [a, -h + c], [a + c, -h], [r - c, -h]];
  const pos = [], nor = [], at = (i) => gap + (2 * Math.PI - 2 * gap) * (i / N);
  const P = ([q, z], u) => [q * Math.cos(u), q * Math.sin(u), z];
  prof.forEach((p, k) => {
    const q = prof[(k + 1) % 8], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
    for (let i = 0; i < N; i++) {
      const u = at(i), v = at(i + 1), A = P(p, u), B = P(p, v), C = P(q, v), D = P(q, u), nu = P(n, u), nv = P(n, v);
      pos.push(...A, ...B, ...C, ...A, ...C, ...D); nor.push(...nu, ...nv, ...nv, ...nu, ...nv, ...nu);
    }
  });
  if (gap) for (const [u, s] of [[at(0), -1], [at(N), 1]]) for (let k = 1; k < 7; k++) {
    const T = s > 0 ? [prof[0], prof[k + 1], prof[k]] : [prof[0], prof[k], prof[k + 1]];
    for (const q of T) { pos.push(...P(q, u)); nor.push(-Math.sin(u) * s, Math.cos(u) * s, 0); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
});
/** Diamond-section blade tapering to a point: two mirror planes meeting on a razor edge. */
const blade = () => memo('blade', () => {
  const L = 5.2, w = 0.36, t = 0.075, base = 0.0, p = [];
  const rows = [[base, 0.55], [0.5, 1], [L * 0.62, 0.82], [L, 0]].map(([y, k]) => [[-w * k, y, 0], [0, y, t * k], [w * k * 0.55, y, 0], [0, y, -t * k]]);
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < 4; i++) {
    const a = rows[r][i], b = rows[r][(i + 1) % 4], c = rows[r + 1][(i + 1) % 4], d = rows[r + 1][i];
    p.push(...a, ...b, ...c); if (r < rows.length - 2) p.push(...a, ...c, ...d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals();
  return g;
});
const portal = () => memo('portal', () => {
  const o = (w, h) => [[-w, -h], [w, -h], [w, h], [-w, h]];
  const s = poly(o(2.3, 1.45)); s.holes.push(new THREE.Path(o(2.02, 1.17).reverse().map(([x, y]) => new THREE.Vector2(x, y))));
  return extrude(s, 0.34, 0.05);
});

const add = (st, geo, mat = st.metal) => { const m = new THREE.Mesh(geo, mat); st.root.add(m); return m; };

/* Each variant: build(st) once -> nodes; pose(st, p, beat) is a pure function of its arguments. */
const variants = {
  // A split black slab standing on a wet floor. It opens by a hand's width and red light sits in the seam.
  monolith: {
    build: (st) => {
      st.floor = createMetal({mode: 'structure', roughness: 0.05});
      st.glow = new THREE.MeshBasicMaterial({color: config.colors.red, toneMapped: false});
      const parts = [[-0.62, 1.16], [0.62, 1.16]];
      const make = (mirror) => {
        const g = new THREE.Group(); g.scale.y = mirror ? -1 : 1; st.root.add(g);
        const mat = mirror ? st.floor : st.metal;
        const slabs = parts.map(([x, w]) => { const m = new THREE.Mesh(slab(w, 4.2, 0.55, 0.035), mat); m.position.set(x, 2.1, 0); g.add(m); return m; });
        const seam = new THREE.Mesh(memo('seam', () => new THREE.PlaneGeometry(1, 4.05)), mirror ? st.glow2 ??= st.glow.clone() : st.glow);
        seam.position.set(0, 2.1, -0.1); g.add(seam);
        const pillars = [-4.6, -3.1, 3.1, 4.6].map((x, i) => { const m = new THREE.Mesh(slab(0.34, 4.8, 0.34, 0.03), mat); m.position.set(x, 2.4, -2.2 - (i % 3 ? 0 : 1.4)); g.add(m); return m; });
        return {slabs, seam, pillars};
      };
      st.parts = [make(false), make(true)];
    },
    pose: (st, {p, red, beat}) => {
      const open = 0.012 + 0.16 * ease.inOut(clamp((p - 0.25) / 0.75));
      st.parts.forEach(({slabs, seam, pillars}) => {
        slabs[0].position.x = -0.58 - open / 2; slabs[1].position.x = 0.58 + open / 2;
        slabs[0].rotation.y = 0.1 * p; slabs[1].rotation.y = -0.1 * p;
        seam.scale.x = open + 0.1;
        pillars.forEach((m, i) => { m.rotation.y = (i < 2 ? 1 : -1) * (0.5 + p * 0.5); });
      });
      const k = red * (0.55 + 0.45 * beat);
      st.glow.color.set(config.colors.red).multiplyScalar(k); st.glow2.color.set(config.colors.deepRed).multiplyScalar(k * 0.35);
      st.floor.userData.u.uDim.value = 0.2; st.floor.userData.u.uFog.value = 0.05;
      st.metal.userData.u.uFog.value = 0.05;
      setCamera(st.camera, {x: lerp(-1.5, 0.5, p), y: lerp(0.55, 0.95, p), z: lerp(8.4, 6.2, p), fov: 38, lookAt: [0, lerp(1.75, 1.6, p), 0]});
      return lerp(-0.75, 0.55, p);
    },
  },
  // Nested gimbal, every ring on its own axis; near alignment at progress 0.5 for a clean beat.
  rings: {
    build: (st) => {
      st.rings = [0.62, 0.92, 1.26, 1.66, 2.14, 2.7].map((r, i) => add(st, ring(r, 0.1 + i * 0.022, 0.16 + i * 0.03, i % 2 ? 0.22 : 0)));
    },
    pose: (st, {p, beat}) => {
      const q = (p - 0.5) * 2;
      st.rings.forEach((m, i) => {
        const s = i % 2 ? -1 : 1, k = 1.5 - i * 0.16;
        m.rotation.set(s * q * k + 0.25, q * k * 0.9 + s * 0.12, s * (0.6 + i * 0.7) + q * 0.8);
        m.scale.setScalar(1 + beat * 0.025 * (i + 1) / 6);
      });
      st.metal.userData.u.uFog.value = 0.035;
      setCamera(st.camera, {x: 0.5 * q, y: 0.25, z: 6.4 - 0.7 * p, fov: 38});
      return q * 0.8;
    },
  },
  // Radial fan of razor blades: shut star -> open iris.
  blades: {
    build: (st) => {
      st.blades = Array.from({length: 22}, (_, i) => { const g = new THREE.Group(); st.root.add(g); const m = new THREE.Mesh(blade(), st.metal); g.add(m); g.userData = {m, i}; return g; });
    },
    pose: (st, {p, beat}) => {
      const o = ease.inOut(p), n = st.blades.length;
      st.blades.forEach((g) => {
        const {m, i} = g.userData, a = (i / n) * Math.PI * 2, j = rnd(`blade${i}`, -1, 1);
        g.rotation.z = a + o * 0.75; g.position.z = (i % 2) * -0.22;
        m.position.y = 0.16 + o * 0.7 + beat * 0.08; m.rotation.set(0.24 + 0.2 * o + j * 0.05, 0.5 + 0.45 * o + j * 0.16, 0.12 + o * 0.42);
        m.scale.y = 0.78 + 0.22 * Math.abs(j);
      });
      st.metal.userData.u.uFog.value = 0.04;
      setCamera(st.camera, {x: lerp(0.9, -0.5, p), y: lerp(-0.7, 0.3, p), z: lerp(6.6, 5.2, p), fov: 42, roll: lerp(-0.12, 0.1, p)});
      return lerp(-0.7, 0.35, p);
    },
  },
  // Portals receding to a red point. progress 0..1 travels a whole number of portals: loops cleanly.
  corridor: {
    build: (st) => {
      st.portals = Array.from({length: 16}, () => add(st, portal()));
      st.end = new THREE.MeshBasicMaterial({color: config.colors.red, toneMapped: false});
      st.door = add(st, memo('door', () => new THREE.PlaneGeometry(0.34, 0.02)), st.end);
    },
    pose: (st, {p, red, beat}) => {
      const gap = 1.7, travel = p * 6 * gap, first = Math.floor(travel / gap);
      st.portals.forEach((m, i) => {
        const id = first + i;
        m.position.set(0, 0, -(id * gap - travel) + 3.4);
        // twist depends on the distance to the lens only, so no portal pops when it is recycled
        const d = id * gap - travel;
        m.rotation.z = 0.0018 * d * d * (1 - 2 * Math.abs(p - 0.5)) * 1.2; m.rotation.y = (id % 2 ? 1 : -1) * 0.05;
      });
      st.door.position.set(0, 0, -15 * gap + 3.4); st.door.scale.y = 90 + 25 * beat;
      st.end.color.set(config.colors.red).multiplyScalar(red * (0.6 + 0.4 * beat));
      st.metal.userData.u.uFog.value = 0.085;
      setCamera(st.camera, {x: 0.35 * Math.sin(p * Math.PI * 2), y: 0.12 * Math.cos(p * Math.PI * 2), z: 5, fov: 52, lookAt: [0, 0, -20], roll: 0.05 * Math.sin(p * Math.PI * 2)});
      return travel * 0.16;
    },
  },
};

/** Chrome environments. progress 0..1 drives the whole move; absFrame (optional) adds a bass accent. */
export const MetalStructures = ({variant = 'monolith', progress = 0, red = 0.5, light = 1, absFrame = null, opacity = 1, resolution = 1, style}) => {
  const ref = useStage((st) => {
    const v = variants[variant] ?? variants.monolith;
    if (st.variant !== variant) {
      if (st.root) { st.scene.remove(st.root); }
      st.variant = variant; st.root = new THREE.Group(); st.scene.add(st.root);
      st.metal ??= createMetal({mode: 'structure', roughness: 0.05});
      v.build(st);
    }
    const k = config.intensity.environment;
    const beat = absFrame == null ? 0 : clamp(pulse(absFrame, 'bass', 4));
    for (const m of [st.metal, st.floor]) if (m) { m.userData.u.uKey.value = light * k; m.userData.u.uRed.value = red * 1.6 * k * (0.75 + 0.5 * beat); }
    st.scene.environmentRotation.set(0, v.pose(st, {p: clamp(progress), red: red * k, beat}), 0);
  }, {resolution});
  return (
    <AbsoluteFill style={{pointerEvents: 'none', opacity, ...style}}>
      <canvas ref={ref} style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}} />
    </AbsoluteFill>
  );
};
