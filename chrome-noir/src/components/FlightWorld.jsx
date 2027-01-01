/**
 * FLIGHT WORLD — one continuous camera whipping through a 3D world in which the words already live.
 * See lib/flight.js for the path. Rendering: every visible word is its own layer, drawn N times across the shutter (real motion
 * blur), defocused by its distance to the focal plane, then composited far to near in linear light. Transparent background.
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {config} from '../data/configuration.js';
import {pulse} from '../audio/BeatTimeline.js';
import {clamp, lerp, prog, rnd} from '../lib/math.js';
import {cameraAt, flightCameraAt, flightPlan, FOV, TRACKING} from '../lib/flight.js';
import {layoutText} from '../lib/three/letters.js';
import {shardLetter} from '../lib/three/shards.js';
import {createMetal} from '../lib/three/metal.js';
import {sweepAngle, useMeshFont, useStage} from '../lib/three/stage.js';
import {snapIn, step} from './typeStyles.js';
export {flightCameraAt};

const C = config.colors, W = 1920, H = 1080, RAD = Math.PI / 180;
const premult = {transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor};
const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const quadMat = (fragmentShader, uniforms, extra) => new THREE.ShaderMaterial({vertexShader: vs, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending, ...extra});

/** Matte white letter: caps go grey to white as they turn to the lens; sides stay graphite or catch red. outline keeps only the bevel. */
const createPaint = () => new THREE.ShaderMaterial({
  uniforms: {uWhite: {value: new THREE.Color(C.white)}, uDark: {value: new THREE.Color(C.graphite)}, uRedC: {value: new THREE.Color(C.red)}, uRed: {value: 0}, uLum: {value: 1}, uOutline: {value: 0}, uTint: {value: 0}},
  vertexShader: 'varying vec3 vN, vO, vP; void main(){ vO = normal; vN = normalMatrix * normal; vec4 p = modelViewMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * p; }',
  fragmentShader: `varying vec3 vN, vO, vP; uniform vec3 uWhite, uDark, uRedC; uniform float uRed, uLum, uOutline, uTint;
    void main(){ vec3 n = normalize(vN), o = normalize(vO); float cap = abs(o.z);
      if (uOutline > 0.5 && (cap > 0.985 || cap < 0.2)) discard;
      float f = abs(dot(n, normalize(-vP)));
      float lit = mix(0.05, 1.0, smoothstep(0.25, 0.97, abs(n.z) * 0.75 + f * 0.25));
      if (uOutline > 0.5) lit = 0.8;
      vec3 front = mix(uWhite * 2.6, uRedC * 1.25, uTint) * lit;
      vec3 side = mix(uDark * 1.3, uRedC * 0.75, uRed) * (0.35 + 0.65 * f);
      vec3 c = mix(side, front, uOutline > 0.5 ? 1.0 : smoothstep(0.35, 0.85, cap));
      gl_FragColor = vec4(c * uLum, 1.0); }`,
});
const createGlowLine = () => new THREE.ShaderMaterial({
  uniforms: {uC: {value: new THREE.Color(C.white)}, uI: {value: 1.8}, uHead: {value: 1}, uTail: {value: 0}}, side: THREE.DoubleSide,
  vertexShader: 'varying float vT; void main(){ vT = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying float vT; uniform vec3 uC; uniform float uI, uHead, uTail;
    void main(){ if (vT > uHead || vT < uTail) discard; float h = exp(-pow((uHead - vT) * 9.0, 2.0)) * step(0.001, 1.0 - uHead); gl_FragColor = vec4(uC * uI * (1.0 + 2.5 * h), 1.0); }`,
});

// metal can emit NaN / huge values on grazing fragments; one bad texel would be smeared into a hole by the blurs
const TAP = 'vec4 tap(vec2 p){ vec4 c = texture2D(t, p); return (any(isnan(c)) || any(isinf(c))) ? vec4(0.0) : clamp(c, 0.0, 12.0); }';
const buildPipeline = (renderer) => {
  const px = renderer.getDrawingBufferSize(new THREE.Vector2());
  const pool = new Map();
  const get = (name, scale, samples = 0, depthBuffer = false) => {
    const w = Math.max(8, Math.round(px.x * scale)), h = Math.max(8, Math.round(px.y * scale)), k = `${name}|${w}|${samples}`;
    if (!pool.has(k)) pool.set(k, new THREE.WebGLRenderTarget(w, h, {type: THREE.HalfFloatType, samples, depthBuffer}));
    return pool.get(k);
  };
  const tex = () => ({value: null});
  const add = quadMat(`varying vec2 vUv; uniform sampler2D t; uniform float w; ${TAP} void main(){ gl_FragColor = tap(vUv) * w; }`, {t: tex(), w: {value: 1}}, {...premult, blendDst: THREE.OneFactor, blendDstAlpha: THREE.OneFactor});
  // fills the gaps between sub-frames along the layer's own screen motion: d = M * uv + b
  const fill = quadMat(`varying vec2 vUv; uniform sampler2D t; uniform vec4 m; uniform vec2 b; uniform float k;
    ${TAP} void main(){ vec2 d = clamp(vec2(dot(m.xy, vUv), dot(m.zw, vUv)) + b, -0.6, 0.6) * k; vec4 s = vec4(0.0); for (int i = 0; i < 9; i++) s += tap(vUv + d * (float(i) / 8.0 - 0.5)); gl_FragColor = s / 9.0; }`, {t: tex(), m: {value: new THREE.Vector4()}, b: {value: new THREE.Vector2()}, k: {value: 1}});
  // golden-spiral disc: a flat, lens-like bokeh instead of a gaussian haze
  const blur = quadMat(`varying vec2 vUv; uniform sampler2D t; uniform vec2 r;
    ${TAP} void main(){ vec4 s = vec4(0.0); for (int i = 0; i < 40; i++) { float f = float(i) + 0.5; float a = f * 2.3999632; s += tap(vUv + vec2(cos(a), sin(a)) * sqrt(f / 40.0) * r); } gl_FragColor = s / 40.0; }`, {t: tex(), r: {value: new THREE.Vector2()}});
  const over = quadMat(`varying vec2 vUv; uniform sampler2D t; uniform float o; ${TAP} uniform float dim; void main(){ vec4 c = tap(vUv) * o; gl_FragColor = vec4(c.rgb * dim, c.a); }`, {t: tex(), o: {value: 1}, dim: {value: 1}}, premult);
  const screen = quadMat(`varying vec2 vUv; uniform sampler2D t;
    ${TAP} void main(){ vec4 c = tap(vUv); float a = clamp(c.a, 0.0, 1.0); gl_FragColor = vec4(a > 0.0005 ? c.rgb / a : vec3(0.0), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor = vec4(gl_FragColor.rgb * a, a); }`, {t: tex()}, {toneMapped: true});
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), add);
  quad.frustumCulled = false; scene.add(quad);
  const pass = (mat, target, clear = true) => { quad.material = mat; renderer.setRenderTarget(target); renderer.autoClear = clear; renderer.render(scene, cam); };
  return {get, pass, add, fill, blur, over, screen, scene, cam, quad, dispose: () => { pool.forEach((t) => t.dispose()); [add, fill, blur, over, screen].forEach((m) => m.dispose()); }};
};

const buildWorld = (font, plan) => {
  const vec = (x, y, z) => new THREE.Vector3(x, y, z);
  const items = plan.list.map((w) => {
    const wordOf = [...w.text].reduce((o, ch) => { if (/\s/.test(ch)) o.n++; else o.list.push(o.n); return o; }, {n: 0, list: []}).list;
    const group = new THREE.Group(); group.position.copy(w.pos); group.quaternion.copy(w.quat); group.scale.setScalar(w.size);
    const chrome = w.material === 'chrome', line = w.material === 'outline';
    const mat = chrome ? createMetal() : createPaint();
    const depth = chrome ? 0.42 : line ? 0.08 : 0.2;
    const lay = w.text ? layoutText(font, config.fonts.mesh, w.text, {depth, bevel: line ? 0.035 : chrome ? 0.045 : 0.018, tracking: TRACKING}) : {letters: []};
    const letters = lay.letters.map((l) => { const g = new THREE.Group(), m = new THREE.Mesh(l.geo, mat); m.frustumCulled = false; g.add(m); group.add(g); return {g, l, whole: m}; });
    // breakAt: every letter is cut into shards that burst towards and past the lens
    if (w.breakAt != null) letters.forEach((it, i) => {
      const far = it.l.x / Math.max(1, w.w);
      it.shards = shardLetter(it.l, `break${w.i}.${i}`, 3).map((sh, j) => {
        const m = new THREE.Mesh(sh.geo, mat), k = `${w.i}.${i}.${j}`; m.frustumCulled = false; m.visible = false; it.g.add(m);
        return {m, c: sh.center, dir: vec(far * 5.5 + sh.center.x * 3 + rnd(`${k}x`, -0.6, 0.6), sh.center.y * 3.6 + rnd(`${k}y`, -0.9, 0.9), rnd(`${k}z`, 0.15, 1.25) * (w.dist / w.size)), axis: vec(rnd(`${k}a`, -1, 1), rnd(`${k}b`, -1, 1), rnd(`${k}c`, -0.7, 0.7)).normalize(), spin: rnd(`${k}s`, 2.5, 6.5) * (j % 2 ? 1 : -1)};
      });
    });
    if (chrome) mat.userData.u.uHalfDepth.value = depth / 2; else mat.uniforms.uOutline.value = line ? 1 : 0;
    // letters know the word they belong to: word n enters on w.sung[n], the moment it is sung
    letters.forEach((it, i) => { const k = wordOf[i] ?? 0, mates = wordOf.filter((x) => x === k).length, first = wordOf.indexOf(k); Object.assign(it, {i: i - first, n: mates, late: k && w.sung ? w.sung[k] - w.start : 0}); });
    return {w, group, letters, mat, last: Math.max(0, ...letters.map((x) => x.late))};
  });
  // one thread per flight leg: runs behind a word, leaves its end and is tied to the beginning of the next
  const threads = plan.list.slice(0, -1).map((w, i) => {
    const n = plan.list[i + 1];
    const at = (o, x, y, z) => vec(x, y, z).applyQuaternion(o.quat).add(o.pos);
    const from = at(w, w.W * 0.5 + 0.12, -0.18, -0.25), to = at(n, -n.W * 0.5 - 0.12, 0.16, -0.25), far = from.distanceTo(to) * 0.55;
    const path = new THREE.CurvePath();
    path.add(new THREE.QuadraticBezierCurve3(at(w, -w.W * 0.5 - 0.12, 0.16, -0.25), at(w, 0, -0.3 * w.sg, -0.55), from));
    path.add(new THREE.CubicBezierCurve3(from, at(w, w.W * 0.5 + far, -0.18 - far * 0.25 * w.sg, -0.65), at(n, -n.W * 0.5 - far, 0.16 + far * 0.35 * n.sg, -0.65), to));
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(path, 90, 0.014 * Math.max(0.7, (w.size + n.size) / 2), 5), createGlowLine());
    mesh.frustumCulled = false;
    return {w, n, group: mesh, len: w.W / path.getLength()};
  });
  const bursts = plan.list.filter((w) => w.burst).map((w) => {
    const g = new THREE.Group(); g.position.copy(w.pos); g.quaternion.copy(w.quat);
    const mat = createGlowLine(), n = 26, off = w.burstAt ?? [w.W * 0.16 * w.sg, -0.25 * w.size];
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + 0.05 * Math.sin(k * 7.1), R = w.dist * (0.95 + 0.35 * rnd(`burst${w.i}.${k}`)), tw = 0.75;
      const P = (r, t, z) => vec(off[0] + Math.cos(a + t) * r, off[1] + Math.sin(a + t) * r, -0.7 * w.size + z);
      const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(P(0.02, 0, 0), P(R * 0.35, 0.05, 0.05), P(R * 0.7, tw * 0.45, 0.3), P(R, tw, 1.1)), 26, 0.0085 * w.size, 4), mat);
      m.frustumCulled = false; g.add(m);
    }
    return {w, group: g, mat};
  });
  return {items, threads, bursts};
};

/** Local transform of letter k of n at time t (frames since the word's start). assembles inside the whip, so the word is whole on the beat */
const letterPose = (kind, k, n, t, w) => {
  const L = w.lead ?? 9, u = ((t + L) * 12.5) / L - step(k, n, 1, 5); // assembles inside the whip, so the word is whole on the beat
  const s = snapIn(u, 9, 0.035 + 0.05 * w.e), inv = 1 - s;
  if (kind === 'none') return {s: 1, on: true};
  const on = u > 0;
  if (kind === 'rise') return {on, s: 1, y: -1.25 * inv, z: -0.5 * inv, rx: -1.5 * inv};
  if (kind === 'spin') return {on, s: lerp(0.5, 1, clamp(s)), rz: (k % 2 ? 1 : -1) * 2.4 * inv, z: 1.6 * inv, ry: 1.2 * inv};
  if (kind === 'scatter') return {on, s: 1, x: (k - (n - 1) / 2) * 0.9 * inv, y: (k % 2 ? 1.3 : -1.3) * inv, z: (1.4 + (k % 3)) * inv, rz: (k % 2 ? 0.9 : -0.9) * inv, ry: 1.4 * inv};
  return {on, s: lerp(0.72, 1, clamp(s)), ry: -1.95 * inv, x: 0.22 * inv, z: -0.25 * inv, rx: 0.35 * inv};
};
/** Shards at u frames after breakAt: explosive start, tumbling, thinned out to nothing by frame 14. */
const burst = ({whole, shards}, u) => {
  whole.visible = u <= 0;
  const e = 1 - Math.pow(2, -0.2 * Math.max(0, u)), go = e + 0.016 * Math.max(0, u), s = 1 - prog(u, 8, 14, (x) => x * x);
  shards.forEach(({m, c, dir, axis, spin}) => {
    m.visible = u > 0 && s > 0.01; if (!m.visible) return;
    m.quaternion.setFromAxisAngle(axis, spin * (0.55 * e + 0.03 * u)); m.scale.setScalar(s);
    m.position.copy(c).multiplyScalar(-s).applyQuaternion(m.quaternion).add(c).addScaledVector(dir, go);
  });
};
const place = (g, x, p) => { g.visible = p.on; g.position.set(x + (p.x ?? 0), p.y ?? 0, p.z ?? 0); g.rotation.set(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0); g.scale.setScalar(p.s ?? 1); };

const v1 = new THREE.Vector3(), QI = new THREE.Quaternion(), QS = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3(0, 0, 1), red3 = new THREE.Color(C.red);
const PROJ = H / (2 * Math.tan((FOV / 2) * RAD));

/**
 * words    [{id, text, start, end, pos{x,y,z}, rot{x,y,z}, size, material 'white'|'chrome'|'outline', letterIn 'flip'|'rise'|'spin'|'scatter'|'none',
 *            emphasis, mood, fill, cam{yaw,pitch,roll,dist,x,y}, via:'counter', burst, whipFrames, sweep, tint, fillLight, thread:false,
 *            sung: [absolute frame of each word of the text] (words after the first enter on their own frame),
 *            breakAt (absolute frame: the letters shatter towards the lens, gone 14 frames later)}]  absolute frames; stable constant
 * absFrame absolute frame (defaults to useCurrentFrame) · samples max sub-frames per layer · shutter in frames · dof 0..2 · threads 0..1
 * objects  [{id, create({THREE, renderer, createMetal}) => {group, update(state, frame), dispose?}, state(frame) => any, word (id or index to sit at),
 *            pos{x,y,z} (relative to that word, else world), rot{x,y,z}, scale, radius, from, to, front}]
 * light    {red, key, sweep} or (absFrame) => same; overrides what the word's mood gives
 */
export const FlightWorld = ({words, absFrame, samples = 10, shutter = 0.9, dof = 1, threads = 1, objects = [], light, opacity = 1, resolution = 1, style}) => {
  const local = useCurrentFrame();
  const f = absFrame ?? local;
  const font = useMeshFont(config.fonts.mesh);
  const plan = flightPlan(words);
  const ref = useStage((st) => {
    const {renderer} = st;
    if (!st.world) {
      st.world = st.scene; st.pc = st.camera; st.pipe = buildPipeline(renderer); st.ctx = {THREE, renderer, createMetal}; st.objs = new Map();
      const free = st.dispose; st.dispose = () => { st.objs.forEach((o) => o.dispose?.()); st.pipe.dispose(); free(); };
    }
    if (st.plan !== plan) { st.plan = plan; st.built = buildWorld(font, plan); }
    const {pipe, pc, world, built} = st;
    const lit = (t) => (typeof light === 'function' ? light(t) : light) ?? {};
    pc.fov = FOV; pc.near = 0.03; pc.updateProjectionMatrix();
    const aim = (t) => { const c = cameraAt(plan, t); pc.position.copy(c.pos); pc.quaternion.copy(c.quat); pc.updateMatrixWorld(); return c; };
    const hit = pulse(f, 'bass', 4);
    const t0 = f - shutter / 2, t1 = f + shutter / 2;

    // what the camera leaves goes dark before it crosses the lens: no white-outs
    const leave = (w) => (w?.dep == null ? 1 : 1 - 0.85 * prog(f, w.dep - 1, w.dep + 0.55 * w.whip));
    /* what is on stage */
    const layers = [];
    const cNow = aim(f);
    const see = (pos, r) => { v1.copy(pos).applyMatrix4(pc.matrixWorldInverse); const d = -v1.z; if (d < -r) return null; const lim = Math.max(0.05, d) * (H / 2 / PROJ); return Math.abs(v1.x) > lim * (16 / 9) + r * 1.25 || Math.abs(v1.y) > lim + r * 1.25 ? null : Math.max(0.12, d); };
    const inShot = (pos, r) => { let d = null; for (const t of [t0, f, t1]) { aim(t); const x = see(pos, r); if (x != null) d = Math.min(d ?? x, x); } return d; };
    built.items.forEach((it) => {
      const {w} = it, t = f - w.start;
      if (!it.letters.length || t < -(w.lead ?? (w.letterIn === 'none' ? 90 : 9)) || f > w.end + 150 || f > w.breakAt + 14) return;
      const d = inShot(w.pos, 0.55 * Math.hypot(w.W, w.size) + 0.3);
      if (d == null) return;
      const gone = prog(f, w.end, w.end + 40), k = clamp(t / 6 + 1.2);
      const bu = f - (w.breakAt ?? 1e9);
      // letters move on their own even when the camera rests
      const min = bu >= 0 ? (bu < 7 ? 10 : 6) : (w.letterIn === 'none' && !it.last) || t > it.last + 2 ? 1 : w.letterIn === 'scatter' || w.letterIn === 'spin' ? 8 : 5;
      const g = (u) => 1 - Math.pow(2, -0.2 * Math.max(0, u)) + 0.016 * Math.max(0, u);
      const grow = bu < 0 ? 0 : Math.min(1.6, 1.5 * (g(bu + 0.45) - g(bu - 0.45)) / (g(bu) + 0.12));
      layers.push({group: it.group, d, w, o: 1, dim: leave(w), min, grow, set: (tt) => {
        const li = lit(tt);
        it.letters.forEach(({g, l, i, n, late}) => place(g, l.x, letterPose(late && w.letterIn === 'none' ? 'flip' : w.letterIn ?? 'flip', i, n, tt - w.start - late, late ? {...w, lead: 3} : w)));
        if (w.breakAt != null) it.letters.forEach((x) => burst(x, tt - w.breakAt));
        const lum = (1 - 0.62 * gone) * (0.55 + 0.45 * k) * (1 + 0.12 * hit * w.e) * (li.key ?? 1), rd = li.red ?? w.red;
        if (w.material !== 'chrome') { const u = it.mat.uniforms; u.uLum.value = lum; u.uRed.value = clamp(rd * 1.3); u.uTint.value = w.tint ?? 0; return; }
        const u = it.mat.userData.u; u.uKey.value = 1.35 * lum; if (u.uFill) u.uFill.value = w.fillLight ?? 0.45; u.uRed.value = 0.4 + 1.2 * rd;
        const sw = w.sweep ?? li.sweep ?? lerp(0.12, 0.88, clamp((tt - w.start + 6) / Math.max(40, w.end - w.start)));
        world.environmentRotation.setFromQuaternion(QI.copy(w.quat).multiply(QS.setFromAxisAngle(UP, sweepAngle(sw))));
      }});
    });
    if (threads > 0) built.threads.forEach((th) => {
      const {w, n} = th;
      if (f < w.start - 8 || f > n.end + 40 || n.thread === false || (n.hole && f > w.dep + 2)) return;
      const a = th.len * 0.98;
      const head = a * prog(f, w.start - 6, w.start + 8, (x) => 1 - (1 - x) ** 3) + (1 - a) * prog(f, w.dep - 3, w.arr - 1, (x) => x * x * (3 - 2 * x));
      layers.push({group: th.group, d: Math.max(cNow.focus * 1.12, 0.5), thread: true, w: plan.list[cNow.p < 0.5 ? w.i : cNow.i], o: threads * (1 - prog(f, n.end, n.end + 30)) * (n.hole ? 1 - prog(f, w.dep - 4, w.dep + 2) : 1), set: () => {
        const u = th.group.material.uniforms; u.uHead.value = head; u.uTail.value = prog(f, n.start + 2, n.start + 26) * 0.85;
        u.uC.value.set(C.white).lerp(red3, clamp((w.red + n.red) * 0.55)); u.uI.value = 1.5 + 0.9 * hit;
      }});
    });
    built.bursts.forEach(({w, group, mat}) => {
      if (f < w.start - 5 || f > w.end + 25) return;
      const d = inShot(w.pos, w.dist); if (d == null) return;
      layers.push({group, d: d + 0.4, w, o: 0.6 * (1 - prog(f, w.end - 6, w.end + 14)), set: (tt) => {
        const u = mat.uniforms; u.uHead.value = snapIn(tt - w.start + 4, 16, 0.02); u.uTail.value = 0.02; u.uC.value.set(C.chrome).lerp(red3, w.red * 0.8); u.uI.value = 0.9;
        group.quaternion.copy(w.quat).multiply(QS.setFromAxisAngle(FWD, (tt - w.start) * 0.004 * w.sg));
      }});
    });
    objects.forEach((o, i) => {
      if (f < (o.from ?? -1e9) || f >= (o.to ?? 1e9)) return;
      const key = o.id ?? `object${i}`;
      if (!st.objs.has(key)) { const made = o.create(st.ctx); const holder = new THREE.Group(); holder.add(made.group); st.objs.set(key, {holder, update: made.update?.bind(made), dispose: made.dispose?.bind(made)}); }
      const made = st.objs.get(key), w = o.word == null ? null : plan.list.find((x) => x.id === o.word) ?? plan.list[o.word];
      const g = made.holder, s = o.scale ?? o.size ?? 1, R = o.rot ?? {}, P = o.pos ?? o.offset ?? {};
      g.rotation.set((R.x ?? 0) * RAD, (R.y ?? 0) * RAD, (R.z ?? 0) * RAD); g.position.set(P.x ?? 0, P.y ?? 0, P.z ?? 0); g.scale.setScalar(s);
      if (w) { g.position.applyQuaternion(w.quat).add(w.pos); g.quaternion.premultiply(w.quat); }
      const d = inShot(g.position, (o.radius ?? 1.6) * s); if (d == null) return;
      layers.push({group: g, d: d - (o.front ? 100 : 0), z: d, w: {pos: g.position, quat: g.quaternion, W: 2 * s, size: 2 * s}, o: 1, dim: leave(w), set: (tt) => { made.update?.(o.state?.(tt) ?? {}, tt); world.environmentRotation.setFromQuaternion(QI.copy(g.quaternion)); }});
    });
    layers.sort((a, b) => b.d - a.d);

    /* draw */
    renderer.setClearColor(0x000000, 0);
    const out = pipe.get('out', 1);
    renderer.setRenderTarget(out); renderer.clear();
    const project = (t, p) => { aim(t); v1.copy(p).applyMatrix4(pc.matrixWorldInverse); const z = Math.max(0.15, -v1.z); return [0.5 + ((v1.x / z) * PROJ) / W, 0.5 + ((v1.y / z) * PROJ) / H]; };
    for (const L of layers) {
      // screen motion of the layer's plane during the shutter, as an affine field over the frame
      const {w} = L, pts = L.thread ? [[0, 0], [1, 0], [0, 1]].map(([x, y]) => new THREE.Vector3(x, y, -cNow.focus * 1.05).applyQuaternion(cNow.quat).add(cNow.pos)) : [new THREE.Vector3(), new THREE.Vector3(Math.max(0.5, w.W / 2), 0, 0), new THREE.Vector3(0, w.size / 2, 0)].map((p) => p.applyQuaternion(w.quat).add(w.pos));
      const a = pts.map((p) => project(t0, p)), b = pts.map((p) => project(t1, p));
      const m = a.map((p, i) => [(p[0] + b[i][0]) / 2, (p[1] + b[i][1]) / 2]), dv = a.map((p, i) => [b[i][0] - p[0], b[i][1] - p[1]]);
      const ux = m[1][0] - m[0][0], uy = m[1][1] - m[0][1], wx = m[2][0] - m[0][0], wy = m[2][1] - m[0][1];
      let det = ux * wy - uy * wx; if (Math.abs(det) < 1e-4) det = det < 0 ? -1e-4 : 1e-4;
      const lin = (k) => { const p = dv[1][k] - dv[0][k], q = dv[2][k] - dv[0][k]; return [(p * wy - q * uy) / det, (q * ux - p * wx) / det]; };
      const [mxx, mxy] = lin(0), [myx, myy] = lin(1), gr = L.grow ?? 0; // gr: radial flow of a bursting word
      const move = Math.max(...dv.map(([x, y]) => Math.hypot(x * W, y * H)));
      const off = Math.abs(1 - cNow.focus / Math.max(0.2, L.z ?? L.d));
      const coc = L.thread ? 0 : dof * Math.min(64, 30 * Math.max(0, off - 0.1));
      const scale = coc > 14 ? 0.25 : Math.max(coc, move * 0.35) > 9 ? 0.5 : 1;
      const n = Math.max(Math.min(L.min ?? 1, samples), move < 2 ? 1 : clamp(Math.ceil(move / (coc > 14 ? 44 : 26)), 2, samples));
      const msaa = n <= 3 ? 4 : 0;
      const sub = pipe.get('sub', scale, msaa, true), acc = pipe.get('acc', scale);
      world.add(L.group);
      for (let j = 0; j < n; j++) {
        const t = n === 1 ? f : t0 + ((j + 0.5) / n) * shutter;
        aim(t); L.set(t);
        if (msaa) pc.clearViewOffset(); else pc.setViewOffset(sub.width, sub.height, ((j * 0.7549) % 1) - 0.5, ((j * 0.5698) % 1) - 0.5, sub.width, sub.height);
        renderer.autoClear = true; renderer.setRenderTarget(sub); renderer.render(world, pc);
        if (n > 1) { pipe.add.uniforms.t.value = sub.texture; pipe.add.uniforms.w.value = 1 / n; pipe.pass(pipe.add, acc, j === 0); }
      }
      pc.clearViewOffset(); world.remove(L.group);
      let src = n > 1 ? acc : sub;
      if (n > 1 && (move > 5 || gr > 0.02)) {
        const u = pipe.fill.uniforms, dst = pipe.get('fill', scale);
        u.t.value = src.texture; u.m.value.set(mxx + gr, mxy, myx, myy + gr); u.b.value.set(dv[0][0] - gr * m[0][0] - mxx * m[0][0] - mxy * m[0][1], dv[0][1] - gr * m[0][1] - myx * m[0][0] - myy * m[0][1]); u.k.value = (L.thread ? 2.4 : 1.15) / n;
        pipe.pass(pipe.fill, dst); src = dst;
      }
      if (coc > 1) { const u = pipe.blur.uniforms, dst = pipe.get('blur', scale); u.t.value = src.texture; u.r.value.set(coc / W, coc / H); pipe.pass(pipe.blur, dst); src = dst; }
      pipe.over.uniforms.t.value = src.texture; pipe.over.uniforms.o.value = L.o; pipe.over.uniforms.dim.value = L.dim ?? 1; pipe.pass(pipe.over, out, false);
    }
    renderer.setRenderTarget(null); renderer.autoClear = true;
    pipe.screen.uniforms.t.value = out.texture; pipe.quad.material = pipe.screen;
    st.scene = pipe.scene; st.camera = pipe.cam; // useStage now draws the finished picture
  }, {ready: Boolean(font), resolution});
  return <AbsoluteFill style={{pointerEvents: 'none', opacity, ...style}}><canvas ref={ref} style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}} /></AbsoluteFill>;
};
