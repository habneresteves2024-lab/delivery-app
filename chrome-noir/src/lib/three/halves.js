import * as THREE from 'three';
import {rnd} from '../math.js';
import {shatter} from './shards.js';
/**
 * One crescent = half a heart, lofted: outer curve, inner curve and a razor ridge between them.
 * Both tips end in flat facets on the plane x = 0, so the mirrored twin docks exactly.
 */
const curve = (pts) => {
  const p = new THREE.CurvePath();
  const v = pts.map(([x, y]) => new THREE.Vector2(x, y + 0.1));
  for (let i = 0; i + 3 < v.length; i += 3) p.add(new THREE.CubicBezierCurve(v[i], v[i + 1], v[i + 2], v[i + 3]));
  p.arcLengthDivisions = 600; return p;
};
const outer = curve([[0, 0.6], [-0.1, 1.0], [-0.52, 1.2], [-0.82, 1.08], [-1.25, 0.908], [-1.42, 0.38], [-1.22, -0.05], [-1.02, -0.48], [-0.42, -0.86], [0, -1.34]]);
const inner = curve([[0, 0.37], [-0.05, 0.56], [-0.25, 0.68], [-0.4, 0.6], [-0.62, 0.483], [-0.66, 0.17], [-0.55, -0.1], [-0.445, -0.358], [-0.2, -0.66], [0, -1.0]]);
const NT = 110, RIDGE = 0.4, RIM = 0.24;
const lift = (q) => RIM + (1 - RIM) * (Math.sin(q * 1.2) / Math.sin(1.2));
const heartCurves = () => {
  const O = outer.getSpacedPoints(NT), I = inner.getSpacedPoints(NT);
  O[0].x = I[0].x = O[NT].x = I[NT].x = 0;
  return [O, I];
};
/** Same topology as a true crescent moon: two arcs meeting in needle tips. */
const moonCurves = () => {
  const cx = -0.45, R = 1.08, a = 1.02, tip = [cx + R * Math.cos(a), R * Math.sin(a)], left = cx - R + 0.62;
  const r = ((tip[0] - left) ** 2 + tip[1] ** 2) / (2 * (tip[0] - left)), ic = left + r, b = Math.atan2(tip[1], tip[0] - ic);
  const arc = (c, rad, from) => Array.from({length: NT + 1}, (_, i) => { const t = from + (2 * Math.PI - 2 * from) * (i / NT); return new THREE.Vector2(c + rad * Math.cos(t), rad * Math.sin(t)); });
  return [arc(cx, R, a), arc(ic, r, b)];
};
const loft = ([O, I], tipDepth) => {
  const point = (i, s, side) => {
    const o = O[i], n = I[i], w = o.distanceTo(n), H = 0.36 * w + tipDepth;
    const f = s <= RIDGE ? lift(s / RIDGE) : lift((1 - s) / (1 - RIDGE));
    return new THREE.Vector3(o.x + (n.x - o.x) * s, o.y + (n.y - o.y) * s, side * H * f);
  };
  const pos = [], nor = [], cut = [];
  const push = (a, b, c, na, nb, nc, k = 0) => { for (const [p, n] of [[a, na], [b, nb], [c, nc]]) { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); cut.push(k); } };
  // patch(i, j) over a parametric grid; `flip` keeps the winding outward
  const patch = (rows, P, flip) => {
    const G = [], N = [];
    for (let i = 0; i <= NT; i++) { G.push([]); for (let j = 0; j <= rows; j++) G[i].push(P(i, j)); }
    for (let i = 0; i <= NT; i++) {
      N.push([]);
      for (let j = 0; j <= rows; j++) {
        const du = G[Math.min(NT, i + 1)][j].clone().sub(G[Math.max(0, i - 1)][j]);
        const dv = G[i][Math.min(rows, j + 1)].clone().sub(G[i][Math.max(0, j - 1)]);
        N[i].push(du.cross(dv).multiplyScalar(flip ? -1 : 1).normalize());
      }
    }
    for (let i = 0; i < NT; i++) for (let j = 0; j < rows; j++) {
      const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [G[a][b], N[a][b]]);
      const t = (a, b, c) => (flip ? push(a[0], c[0], b[0], a[1], c[1], b[1]) : push(a[0], b[0], c[0], a[1], b[1], c[1]));
      t(q[0], q[1], q[2]); t(q[0], q[2], q[3]);
    }
  };
  const R = 7;
  for (const side of [1, -1]) {
    const f = side < 0;
    patch(R, (i, j) => point(i, RIDGE * (j / R), side), f);
    patch(R, (i, j) => point(i, j === R ? 1 : RIDGE + (1 - RIDGE) * (j / R), side), f);
  }
  patch(1, (i, j) => point(i, 0, j ? 1 : -1), false);
  patch(1, (i, j) => point(i, 1, j ? -1 : 1), false);
  // docking facets at both tips, facing +x
  const X = new THREE.Vector3(1, 0, 0);
  for (const i of [0, NT]) {
    const ss = [...Array.from({length: R + 1}, (_, j) => RIDGE * (j / R)), ...Array.from({length: R}, (_, j) => (j === R - 1 ? 1 : RIDGE + (1 - RIDGE) * ((j + 1) / R)))];
    const loop = [...ss.map((s) => point(i, s, 1)), ...[...ss].reverse().map((s) => point(i, s, -1))];
    const c = loop.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(loop.length);
    loop.forEach((p, k) => {
      const q = loop[(k + 1) % loop.length];
      const out = p.clone().sub(c).cross(q.clone().sub(c)).x > 0;
      if (out) push(c, p, q, X, X, X, 1); else push(c, q, p, X, X, X, 1);
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aCut', new THREE.Float32BufferAttribute(cut, 1));
  g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
};
let base = null;
/** The heart half, carrying the moon as morph attributes (aMoonP, aMoonN). */
const build = () => {
  if (base) return base;
  base = loft(heartCurves(), 0.035);
  const moon = loft(moonCurves(), 0.004);
  base.setAttribute('aMoonP', moon.getAttribute('position')); base.setAttribute('aMoonN', moon.getAttribute('normal'));
  return base;
};
const mirror = (g) => {
  const out = new THREE.BufferGeometry();
  for (const [name, size] of [['position', 3], ['normal', 3], ['aMoonP', 3], ['aMoonN', 3], ['aCut', 1]]) {
    const src = g.getAttribute(name).array, dst = new Float32Array(src.length);
    for (let t = 0; t < src.length; t += size * 3) [0, 2, 1].forEach((from, to) => { for (let k = 0; k < size; k++) dst[t + to * size + k] = src[t + from * size + k] * (size === 3 && k === 0 ? -1 : 1); });
    out.setAttribute(name, new THREE.BufferAttribute(dst, size));
  }
  out.computeBoundingBox(); out.computeBoundingSphere();
  return out;
};
let right = null;
export const halfGeometry = (side) => (side === 'left' ? build() : (right ??= mirror(build())));
/** Radial fracture, like a struck ring: chunks along the crescent, cuts leaning in z. */
export const halfShards = (side, seed, cuts = 7) => {
  const m = side === 'left' ? -1 : 1, c = new THREE.Vector2(0.42 * m, 0.12);
  const planes = Array.from({length: cuts}, (_, i) => {
    const k = `${seed}${side}${i}`, a = Math.PI * ((i + 0.5) / cuts) + rnd(`${k}a`, -0.14, 0.14);
    const n = new THREE.Vector3(Math.cos(a), Math.sin(a), rnd(`${k}z`, -0.45, 0.45)).normalize();
    return {n, d: n.x * (c.x + rnd(`${k}x`, -0.12, 0.12)) + n.y * (c.y + rnd(`${k}y`, -0.12, 0.12))};
  });
  return shatter(`half|${side}|${seed}|${cuts}`, halfGeometry(side), planes);
};
/** Where the thread is tied on the left half (heart shape / moon shape); mirror x for the right one. */
export const anchors = () => {
  const [, h] = heartCurves(), [, m] = moonCurves();
  return {heart: h[Math.round(NT * 0.5)], moon: m[NT / 2]};
};
const premul = {transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor};
/** Soft premultiplied glow that always faces the lens (billboarded in the shader, so any camera works). */
export const createGlow = (color) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    ...premul, uniforms: {uC: {value: new THREE.Color(color)}, uA: {value: 0}},
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0;
      gl_Position = projectionMatrix * (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0) + vec4(position.xy * length(modelMatrix[0].xyz), 0.0, 0.0)); }`,
    fragmentShader: `varying vec2 vUv; uniform vec3 uC; uniform float uA;
      void main(){ float f = max(0.0, 1.0 - length(vUv)); float g = uA * (0.4 * f * f * f + 0.6 * pow(f, 6.0));
        gl_FragColor = vec4(uC * g, g);
        #include <colorspace_fragment>
      }`,
  }));
  m.frustumCulled = false; return m;
};
/**
 * The thread: three twisted filaments between A and B. tension 0 slack .. 1 about to go; snap 0..1 after it breaks,
 * the two loose ends recoil towards their own half. The curve lives entirely in the vertex shader.
 */
export const createThread = (hot, halo) => {
  const N = 90, strands = 3, t = [], side = [], id = [], idx = [];
  for (let s = 0; s < strands; s++) for (let i = 0; i <= N; i++) {
    const k = t.length; t.push(i / N, i / N); side.push(-1, 1); id.push(s, s);
    if (i < N) idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(t.length * 3), 3));
  g.setAttribute('aT', new THREE.Float32BufferAttribute(t, 1)); g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1)); g.setAttribute('aId', new THREE.Float32BufferAttribute(id, 1));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    ...premul, side: THREE.DoubleSide,
    uniforms: {uAp: {value: new THREE.Vector3()}, uBp: {value: new THREE.Vector3()}, uTension: {value: 0}, uSnap: {value: 0}, uTime: {value: 0}, uA: {value: 1}, uHot: {value: new THREE.Color(hot)}, uHalo: {value: new THREE.Color(halo)}},
    vertexShader: `attribute float aT, aSide, aId; uniform vec3 uAp, uBp; uniform float uTension, uSnap, uTime;
      varying float vS, vT, vId;
      vec3 P(float t){
        float bow = 4.0 * t * (1.0 - t), slack = 1.0 - uTension, ph = aId * 2.094, fray = smoothstep(0.7, 1.0, uTension);
        vec3 p = mix(uAp, uBp, t);
        p.y -= bow * (0.2 * slack * slack);
        float r = (0.03 + 0.05 * slack + 0.045 * fray * aId) * bow, a = t * 12.0 * (0.4 + slack) + ph + uTime * 0.05;
        p.y += r * cos(a); p.z += r * sin(a);
        p.y += bow * 0.014 * pow(uTension, 5.0) * sin(t * 47.0 + uTime * 2.3 + ph);
        if (uSnap > 0.0) {
          float left = step(t, 0.5), u = left > 0.5 ? t * 2.0 : (1.0 - t) * 2.0;
          vec3 from = left > 0.5 ? uAp : uBp, to = (uAp + uBp) * 0.5;
          float e = 1.0 - pow(1.0 - uSnap, 3.0), s = left > 0.5 ? 1.0 : -1.0;
          vec3 q = from + (to - from) * u * (1.0 - (0.55 + 0.12 * aId) * e);
          float w = u * u * e;
          q.y += w * (-0.5 - 0.16 * aId) + 0.12 * u * e * sin(u * 7.0 + ph + uTime * 0.09);
          q.x += s * w * 0.12 * cos(u * 6.0 + ph); q.z += w * 0.3 * sin(u * 5.0 + ph + uTime * 0.06);
          p = mix(p, q, min(1.0, uSnap * 6.0));
        }
        return p;
      }
      void main(){
        vec4 a = modelViewMatrix * vec4(P(aT), 1.0), b = modelViewMatrix * vec4(P(aT + (aT < 0.5 ? 0.004 : -0.004)), 1.0);
        vec3 d = (b.xyz - a.xyz) * (aT < 0.5 ? 1.0 : -1.0); vec2 n = normalize(vec2(-d.y, d.x) + 1e-6);
        float w = 0.034 * length(modelMatrix[0].xyz) * (aId < 0.5 ? 1.0 : 0.6);
        a.xy += n * aSide * w; vS = aSide; vT = aT; vId = aId;
        gl_Position = projectionMatrix * a;
      }`,
    fragmentShader: `varying float vS, vT, vId; uniform float uA, uTension, uSnap; uniform vec3 uHot, uHalo;
      void main(){ if (uSnap > 0.0 && abs(vT - 0.5 - 0.5 / 90.0) < 0.5 / 90.0) discard;
        float d = abs(vS), core = exp(-d * d * 90.0), h = exp(-d * d * 7.0) * (1.0 - d);
        float k = uA * (vId < 0.5 ? 1.0 : 0.6) * (1.0 - uSnap * 0.75 * smoothstep(0.25, 0.0, abs(vT - 0.5)));
        float burn = uSnap * smoothstep(0.2, 0.0, abs(vT - 0.5));
        float c = core * (0.55 + 0.45 * uTension) * k * (1.0 - 0.35 * uSnap) + core * burn * k, g = h * (0.4 + 0.5 * burn) * k;
        gl_FragColor = vec4(uHot * c + uHalo * g, clamp(c + g * 0.6, 0.0, 1.0));
        #include <colorspace_fragment>
      }`,
  }));
  m.frustumCulled = false; m.renderOrder = 2; return m;
};
