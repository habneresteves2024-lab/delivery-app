/**
 * FLIGHT PLAN — pure maths, no renderer: where every word lives in space and where the camera is at any (fractional) frame.
 * World unit = 1 cap height of a word with size 1. Angles in degrees at the API, camera looks down -z.
 */
import {Matrix4, Quaternion, Vector3, Euler, MathUtils} from 'three';
import {moodOf} from '../data/moods.js';
import {clamp, lerp, prog} from './math.js';

export const FOV = 35;
const TAN = Math.tan((FOV / 2) * MathUtils.DEG2RAD), ASPECT = 16 / 9;
export const TRACKING = 0.035;
// Anton advance widths / cap height, so that the plan does not have to wait for the font file
const ADV = {' ': 0.273, A: 0.565, B: 0.557, C: 0.552, D: 0.574, E: 0.479, F: 0.464, G: 0.564, H: 0.581, I: 0.264, J: 0.543, K: 0.549, L: 0.463, M: 0.868, N: 0.58, O: 0.566, P: 0.549, Q: 0.574, R: 0.555, S: 0.537, T: 0.46, U: 0.551, V: 0.546, W: 0.828, X: 0.563, Y: 0.519, Z: 0.477, "'": 0.249, '.': 0.266, '-': 0.362, 1: 0.385, '!': 0.266};
const adv = (c) => ADV[c] ?? ADV[c.normalize('NFD')[0]] ?? 0.57;
export const measure = (text) => { let x = 0; const at = []; [...text].forEach((c) => { const a = adv(c); at.push(x + a / 2); x += a + TRACKING; }); const w = Math.max(0.2, x - TRACKING); return {w, at: at.map((v) => v - w / 2)}; };

const q = (x = 0, y = 0, z = 0) => new Quaternion().setFromEuler(new Euler(x * MathUtils.DEG2RAD, y * MathUtils.DEG2RAD, z * MathUtils.DEG2RAD, 'YXZ'));
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);

/** Choreography of the automatic path. d = direction to the next word seen from the current one (right, up, away), r = its rotation. */
const STEPS = [
  {d: [0.7, -1.0, -0.55], r: [8, -14, -38]},
  {d: [1.0, 0.45, -0.9], r: [-10, 20, 24]},
  {d: [-0.35, 1.1, -0.5], r: [6, 12, 88]},
  {d: [-1.0, 0.3, -0.8], r: [12, -22, 14]},
  {d: [0.5, -1.05, -0.45], r: [-14, 10, -62]},
  {d: [1.0, -0.2, -1.0], r: [4, 24, -8]},
  {d: [0.15, 1.1, -0.7], r: [-8, -16, 46]},
  {d: [-1.0, -0.5, -0.6], r: [10, 14, -90]},
];
const COUNTERS = 'ODQPRAB0';

const plans = new WeakMap();
/** Words -> plan. Cached per array instance: keep `words` a stable constant. */
export const flightPlan = (words) => {
  if (plans.has(words)) return plans.get(words);
  const list = [];
  words.forEach((w, i) => {
    const text = String(w.text ?? '').toUpperCase(), m = measure(text || 'O');
    const size = w.size ?? 1, e = w.emphasis ?? 0.7, mood = moodOf(w.mood ?? 'night');
    const W = m.w * size, prev = list[i - 1];
    const s = STEPS[i % STEPS.length];
    let pos, quat;
    let hole = null;
    if (w.via === 'counter' && prev) { // straight through a letter: the next word waits behind it
      const k = [...prev.text].reduce((b, c, n) => { const r = COUNTERS.indexOf(c); return r >= 0 && (b < 0 || r < COUNTERS.indexOf(prev.text[b])) ? n : b; }, -1);
      if (k >= 0) hole = V(prev.at[k] * prev.size, (prev.text[k] === 'P' || prev.text[k] === 'R' ? 0.2 : prev.text[k] === 'A' ? -0.02 : 0) * prev.size, 0);
    }
    if (hole) { pos = hole.clone().add(V(0, 0, -7 * prev.size)).applyQuaternion(prev.quat).add(prev.pos); quat = prev.quat.clone().multiply(q(0, 0, 6)); }
    if (w.rot) quat = q(w.rot.x, w.rot.y, w.rot.z);
    quat ??= i === 0 ? q(0, 0, 0) : q(...s.r);
    if (w.pos) pos = V(w.pos.x, w.pos.y, w.pos.z);
    if (!pos) {
      if (!prev) pos = V();
      else {
        const reach = 0.5 * Math.max(prev.W, 1.6) + 0.5 * Math.max(W, 1.6);
        const [dx, dy, dz] = s.d;
        pos = V(dx * (Math.abs(dx) > 0.9 ? reach * 0.96 + 0.3 : 1.3), dy * (1.25 + 0.14 * reach) * (prev.size + size) / 2, dz * 2.4).applyQuaternion(prev.quat);
        pos.z = -Math.abs(pos.z) - 0.9; // the journey always leads deeper
        pos.add(prev.pos);
      }
    }
    // lens distance: word fills `fill` of the width, never more than 56% of the height
    const fill = w.fill ?? clamp(0.3 + 0.075 * m.w + 0.2 * (e - 0.5), 0.34, 0.8);
    const dist = Math.max(W / (2 * TAN * ASPECT * fill), size / (2 * TAN * 0.56));
    const sg = i % 2 ? 1 : -1;
    list.push({...w, i, text, at: m.at, w: m.w, W, size, e, red: mood.red * mood.saturation, speed: mood.speed ?? 1, pos, quat, hole, dist, sg, end: w.end ?? words[i + 1]?.start ?? w.start + 60});
  });
  list.forEach((w, i) => {
    const n = list[i + 1];
    if (!n) return;
    const gap = Math.max(4, n.start - w.start);
    w.whip = n.whipFrames ?? clamp(Math.round(gap * (n.hole ? 0.5 : 0.38)), 5, n.hole ? 22 : 18);
    w.dep = n.start - w.whip * 0.95; // the tail of the brake runs over the beat; the word is already sharp on it
    w.arr = w.dep + w.whip;
    n.lead = clamp(w.whip * 0.66, 3, 9); // its letters appear only once the camera has left the previous word
  });
  const plan = {list};
  plans.set(words, plan);
  return plan;
};

/** Slow orbit in front of word w; defined for any t so that whips blend between two moving poses. */
const hold = (w, next, t) => {
  const a = w.start, b = next ? w.dep : Math.max(w.end, w.start + 30);
  const u = clamp((t - a) / Math.max(20, b - a), -0.4, 1.6) - 0.5;
  const c = typeof w.cam === 'function' ? w.cam(t) : w.cam ?? {};
  const amp = clamp((b - a) / 45, 0.35, 1.2);
  const yaw = (c.yaw ?? 0) + w.sg * 15 * u * amp + w.sg * 3, pitch = (c.pitch ?? 0) + 5 * u * amp - 2;
  const d = w.dist * (c.dist ?? 1) * (1 - 0.13 * u * amp);
  const loc = q(pitch, yaw, 0);
  const pos = V(c.x ?? 0, c.y ?? 0, 0).add(V(0, 0, d).applyQuaternion(loc));
  const rot = loc.multiply(q(0, 0, (c.roll ?? 0) + w.sg * (-3 + 5 * u * amp)));
  return {pos: pos.applyQuaternion(w.quat).add(w.pos), quat: w.quat.clone().multiply(rot), focus: d};
};
const whipEase = (x) => (x < 0.55 ? 0.62 * Math.pow(x / 0.55, 3.1) : 1 - 0.38 * Math.pow((1 - x) / 0.45, 3.7));
const smooth = (v) => v * v * (3 - 2 * v);

/** Exact camera at any fractional frame. */
export const cameraAt = (plan, t) => {
  const {list} = plan;
  let i = 0;
  while (i < list.length - 1 && t >= list[i].dep) i++;
  // i = word being approached or held; whipping while inside list[i-1].dep..arr
  const w = list[i], p = list[i - 1];
  const B = hold(w, list[i + 1], t);
  if (!p || t >= p.arr) return {...B, i, p: 1};
  const A = hold(p, w, t);
  const x = clamp((t - p.dep) / p.whip), k = clamp(whipEase(x));
  const focus = lerp(A.focus, B.focus, prog(k, 0.35, 0.8));
  if (w.hole) { // line up with the counter first, then dive
    const inv = p.quat.clone().invert();
    const a = A.pos.clone().sub(p.pos).applyQuaternion(inv), b = B.pos.clone().sub(p.pos).applyQuaternion(inv);
    const z = lerp(a.z, b.z, smooth(Math.pow(x, 1.25)));
    const near = 1 - smooth(clamp((z - 0.55) / Math.max(0.1, a.z - 0.55))), past = 1 - clamp((z - b.z) / Math.max(0.1, -0.6 - b.z));
    const pos = V(lerp(lerp(a.x, w.hole.x, near), b.x, past), lerp(lerp(a.y, w.hole.y, near), b.y, past), z);
    const quat = A.quat.clone().slerp(p.quat, near).slerp(B.quat, past);
    return {pos: pos.applyQuaternion(p.quat).add(p.pos), quat, focus: Math.max(0.6, lerp(A.focus, B.focus, past)), i, p: k};
  }
  const pos = A.pos.clone().lerp(B.pos, k);
  // swing: dip towards the letters we leave, so they rush past the lens, and bank into the turn
  const arc = Math.sin(Math.PI * clamp(k)), dir = B.pos.clone().sub(A.pos), len = dir.length();
  const side = dir.clone().normalize().cross(V(0, 0, 1).applyQuaternion(A.quat)).normalize();
  const fwd = V(0, 0, -1).applyQuaternion(A.quat);
  pos.addScaledVector(side, w.sg * arc * Math.min(1.3, len * 0.16)).addScaledVector(fwd, Math.sin(Math.PI * Math.min(1, k * 1.5)) * Math.min(1.4, A.focus * 0.3));
  const quat = A.quat.clone().slerp(B.quat, prog(k, 0, 1, (v) => smooth(v) * 0.6 + v * 0.4)).multiply(q(0, 0, w.sg * 16 * arc));
  return {pos, quat, focus, i, p: k};
};
const E = new Euler(), M = new Matrix4();
/**
 * For 2D parallax layers (Nebula, dust, flares).
 * x, y   pan as a fraction of the frame (unbounded) · roll degrees · zoom 1..1.28 · yaw/pitch degrees · z world depth
 * speed  0 (hold) .. 1 (peak of a whip) · word = index of the word being approached/held · p = whip progress · pos = world position
 */
export const flightCameraAt = (words, frame) => {
  const plan = flightPlan(words), c = cameraAt(plan, frame), b = cameraAt(plan, frame - 0.5), a = cameraAt(plan, frame + 0.5);
  E.setFromRotationMatrix(M.makeRotationFromQuaternion(c.quat), 'YXZ');
  const [pitch, yaw, roll] = [E.x, E.y, E.z].map((v) => v * MathUtils.RAD2DEG);
  const move = a.pos.distanceTo(b.pos) / c.focus + a.quat.angleTo(b.quat);
  return {x: c.pos.x * 0.035 - yaw / 62, y: -c.pos.y * 0.05 + pitch / 35, z: c.pos.z, zoom: 1 + 0.28 * (0.5 - 0.5 * Math.cos(c.pos.z * 0.35)), roll, yaw, pitch, speed: clamp(move / 0.55), word: c.i, p: c.p, pos: c.pos.toArray()};
};
