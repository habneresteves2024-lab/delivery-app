import * as THREE from 'three';
import {config} from '../../data/configuration.js';
import {clamp, rnd} from '../math.js';
import {createMetal} from './metal.js';
import {anchors, createGlow, createThread, halfGeometry, halfShards} from './halves.js';

const sides = [['left', -1], ['right', 1]];
export const place = (o, {x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, scale = 1} = {}) => {
  o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.setScalar(Math.max(1e-4, scale));
};
/**
 * The symbol as a scene object: `const h = createTwoHalves(); scene.add(h.group); h.update({...})`.
 * The host owns h.group's transform, the camera and scene.environment (buildEnv). update() is a pure function of its
 * state: call it once per frame, then render as many sub-frames as needed.
 * ctx (optional): {seed, cuts, spread}.
 */
export const createTwoHalves = ({seed = 'halves', cuts = 7, spread = 1} = {}) => {
  const V = new THREE.Vector3(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1);
  const metal = createMetal({mode: 'halves', roughness: 0.03}), tie = anchors();
  const group = new THREE.Group(), pair = new THREE.Group(), half = {};
  group.add(pair);
  for (const [side] of sides) {
    const h = new THREE.Group(); h.userData.whole = new THREE.Mesh(halfGeometry(side), metal); h.add(h.userData.whole);
    h.children[0].frustumCulled = false; pair.add(h); half[side] = h;
  }
  const glow = createGlow(config.colors.red), line = createThread(config.colors.white, config.colors.red);
  glow.position.set(0, -0.05, 0); pair.add(glow, line);

  const update = ({gap = 0, crack = 0, explode = 0, spin = 0, tilt = 0, inner = 0.6, only = null, moon = null, centered = true, thread = 1, snapAt = 0.72, time = 0,
    red = 0.6, key = 1, fog = 0, leftPose, rightPose} = {}) => {
    const g = Math.max(0, gap), cr = clamp(crack), ex = clamp(explode), broken = cr > 0 || ex > 0;
    const md = clamp((g - 0.12) / 0.88), mo = clamp(moon ?? (only ? 1 : md * md * (3 - 2 * md)));
    const u = metal.userData.u;
    u.uKey.value = key; u.uRed.value = red; u.uInner.value = inner * 1.5; u.uMoon.value = mo; u.uFog.value = fog;
    pair.rotation.set(0, spin, tilt, 'ZYX');
    for (const [side, s] of sides) {
      const h = half[side], single = only && centered;
      h.visible = !only || only === side;
      // apart: they slide, turn their faces away and fall out of plane
      const off = single ? {x: -s * (0.66 - 0.06 * mo), y: 0} : {x: s * 1.42 * g, y: s * 0.1 * g, z: s * -0.35 * g, ry: s * 0.5 * g, rz: s * -0.16 * g};
      const ov = (side === 'left' ? leftPose : rightPose) ?? {};
      const k = (n) => (off[n] ?? 0) + (ov[n] ?? 0);
      place(h, {x: k('x'), y: k('y'), z: k('z'), rx: k('rx'), ry: k('ry'), rz: k('rz'), scale: ov.scale ?? 1});
      h.userData.whole.visible = !broken;
      if (broken && !h.userData.shards) h.userData.shards = halfShards(side, seed, cuts).map((p, j) => {
        const m = new THREE.Mesh(p.geo, metal), kk = `${seed}${side}${j}`; m.matrixAutoUpdate = false;
        const out = new THREE.Vector3(p.center.x, p.center.y - 0.1, 0).normalize();
        m.userData = {
          c: p.center, out,
          dir: out.clone().multiplyScalar(rnd(kk + 'd', 1.0, 2.3)).add(new THREE.Vector3(rnd(kk + 'x', -0.4, 0.4), rnd(kk + 'y', -0.4, 0.4), rnd(kk + 'z', -1, 2))),
          axis: new THREE.Vector3(rnd(kk + 'u', -1, 1), rnd(kk + 'v', -1, 1), rnd(kk + 'w', -1, 1)).normalize(),
          spin: rnd(kk + 's', 0.8, 2.8), slip: rnd(kk + 'p', 0.35, 1), delay: rnd(kk + 'l', 0, 0.12),
        };
        m.frustumCulled = false; h.add(m); return m;
      });
      h.userData.shards?.forEach((m) => {
        m.visible = broken; if (!broken) return;
        const u = m.userData, e = clamp((ex - u.delay * Math.min(1, ex * 4)) / (1 - u.delay));
        V.copy(u.c).addScaledVector(u.out, 0.11 * cr * u.slip).addScaledVector(u.dir, e * spread);
        Q.setFromAxisAngle(u.axis, 0.075 * cr * u.slip + u.spin * e * spread);
        m.matrix.copy(M.compose(V, Q, ONE)).multiply(M2.makeTranslation(-u.c.x, -u.c.y, -u.c.z));
        m.matrixWorldNeedsUpdate = true;
      });
    }
    // the presence between them: strongest when they are close, leaves when they leave
    glow.scale.setScalar(2.7 + 0.5 * cr);
    glow.material.uniforms.uA.value = clamp(inner * (only ? 0 : 1) * Math.exp(-3.4 * g) * (1 - ex) ** 2 * 0.62);
    glow.visible = glow.material.uniforms.uA.value > 0.002;
    const L = line.material.uniforms, fade = clamp(g / 0.06) * (1 - clamp(ex * 4)) * thread;
    line.visible = !only && fade > 0.002;
    if (line.visible) {
      const ax = tie.heart.x + (tie.moon.x - tie.heart.x) * mo, ay = tie.heart.y + (tie.moon.y - tie.heart.y) * mo;
      half.left.updateMatrix(); half.right.updateMatrix();
      L.uAp.value.set(ax, ay, 0).applyMatrix4(half.left.matrix); L.uBp.value.set(-ax, ay, 0).applyMatrix4(half.right.matrix);
      L.uTension.value = clamp(g / snapAt); L.uSnap.value = clamp((g - snapAt) / Math.max(0.01, 1 - snapAt)); L.uTime.value = time; L.uA.value = fade;
    }
  };
  const dispose = () => { group.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); };
  update();
  return {group, update, dispose};
};
