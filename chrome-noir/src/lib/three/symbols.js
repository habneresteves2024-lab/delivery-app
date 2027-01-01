/** Small metal objects for the flight world. Same contract as createTwoHalves: {group, update(state), dispose}. World unit ~ 1 cap height. */
import * as THREE from 'three';
import {createMetal} from './metal.js';

const wrap = (group, update) => ({group, update, dispose: () => group.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); })});
const mesh = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; return m; };

/** Clock face, radius 1: 60 ticks, hour marks, two hands. state {hours: position of the hour hand in hours, red, key} */
export const createClock = () => {
  const group = new THREE.Group(), metal = createMetal(), u = metal.userData.u;
  for (let i = 0; i < 60; i++) {
    const big = i % 5 === 0, a = (i / 60) * Math.PI * 2, len = big ? 0.17 : 0.07;
    const m = mesh(new THREE.BoxGeometry(big ? 0.035 : 0.012, len, 0.04), metal), r = 1 - len / 2;
    m.position.set(Math.sin(a) * r, Math.cos(a) * r, 0); m.rotation.z = -a; group.add(m);
  }
  group.add(mesh(new THREE.TorusGeometry(1.06, 0.014, 10, 120), metal));
  const hand = (l, w, z) => { const p = new THREE.Group(), m = mesh(new THREE.BoxGeometry(w, l, 0.03), metal); m.position.set(0, l / 2 - 0.1, z); p.add(m); group.add(p); return p; };
  const hour = hand(0.62, 0.045, 0.03), minute = hand(0.98, 0.026, 0.07);
  return wrap(group, ({hours = 0, red = 0.4, key = 1} = {}) => {
    hour.rotation.z = -(hours / 12) * Math.PI * 2; minute.rotation.z = -hours * Math.PI * 2;
    u.uKey.value = key; u.uRed.value = red; u.uFill.value = 0.4;
  });
};
/** Concentric rings. state {phase: rings travel outwards from r0 to r1 as it grows, tilt: gyroscope amount, r0, r1, red, key} */
export const createRings = ({count = 7} = {}) => {
  const group = new THREE.Group(), metal = createMetal(), u = metal.userData.u;
  const rings = Array.from({length: count}, () => { const m = mesh(new THREE.TorusGeometry(1, 0.012, 10, 128), metal); group.add(m); return m; });
  return wrap(group, ({phase = 0, tilt = 0, r0 = 0.3, r1 = 3, red = 0.4, key = 1} = {}) => {
    rings.forEach((m, i) => {
      const v = (((i + phase) / count) % 1 + 1) % 1;
      m.scale.set(1, 1, 1).multiplyScalar(r0 + (r1 - r0) * v); m.visible = v > 0.02 && v < 0.98;
      m.rotation.set(tilt * Math.sin(i * 1.7 + phase * 0.6), tilt * Math.cos(i * 2.3 + phase * 0.5), 0);
    });
    u.uKey.value = key; u.uRed.value = red; u.uFill.value = 0.35;
  });
};
/** Chrome lips, 2 units wide. state {open 0..1, red, key} */
export const createLips = () => {
  const group = new THREE.Group(), metal = createMetal({extra: {side: THREE.DoubleSide}}), u = metal.userData.u, NU = 96, NV = 20;
  const bow = (x) => 0.43 * (1 - Math.abs(x) ** 1.45) - 0.11 * Math.exp(-((x / 0.15) ** 2)), low = (x) => -0.52 * (1 - Math.abs(x) ** 2.3);
  const inner = (x) => 0.035 * (1 - x * x) - 0.06 * Math.exp(-((x / 0.24) ** 2));
  const lip = (outer, fat, gape) => {
    const geo = new THREE.PlaneGeometry(2, 1, NU, NV), p = geo.attributes.position, m = mesh(geo, metal); group.add(m);
    return (open) => {
      for (let j = 0, k = 0; j <= NV; j++) for (let i = 0; i <= NU; i++, k++) {
        const x = (i / NU) * 2 - 1, v = j / NV, a = inner(x), b = outer(x), body = Math.sqrt(Math.max(0, 1 - x * x));
        p.setXYZ(k, x * (1 - 0.05 * open), a + (b - a) * v + gape * open * (1 - x * x), fat * body * Math.sqrt(Math.max(0, 1 - (2 * v - 1) ** 2)) - 0.16 * x * x);
      }
      p.needsUpdate = true; geo.computeVertexNormals();
    };
  };
  const upper = lip(bow, 0.24, 0.1), lower = lip(low, 0.32, -0.26);
  return wrap(group, ({open = 0, red = 0.8, key = 1} = {}) => { upper(open); lower(open); u.uKey.value = key; u.uRed.value = red; u.uFill.value = 0.45; });
};
