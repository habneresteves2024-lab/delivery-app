import * as THREE from 'three';
import {rnd} from '../math.js';
/**
 * Splits a closed letter into angular shards with a few seeded planes and closes every cut with a cap,
 * so a shard is a solid chunk. Rest pose = exactly the original surface.
 * Triangle soup layout per vertex: px py pz nx ny nz cut, plus moon position and normal when the source has a morph.
 */
const EPS = 1e-6;
const lerpV = (a, b, t) => { const o = new Array(a.length); for (let i = 0; i < a.length; i++) o[i] = a[i] + (b[i] - a[i]) * t; return o; };

const capLoops = (segs) => {
  const key = (p) => `${Math.round(p[0] * 2e4)},${Math.round(p[1] * 2e4)},${Math.round(p[2] * 2e4)}`;
  const next = new Map();
  for (const [a, b] of segs) {
    const ka = key(a), kb = key(b);
    if (ka === kb) continue;
    if (!next.has(ka)) next.set(ka, []);
    next.get(ka).push({b, kb});
  }
  const loops = [];
  for (const [start, list] of next) {
    while (list.length) {
      const loop = []; let k = start, ok = false;
      for (let guard = 0; guard < 5000; guard++) {
        const e = next.get(k)?.pop();
        if (!e) break;
        loop.push(e.b); k = e.kb;
        if (k === start) { ok = true; break; }
      }
      if (ok && loop.length > 2) loops.push(loop);
    }
  }
  return loops;
};
const inside = (p, poly) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) c = !c;
  }
  return c;
};
const split = (tris, n, d) => {
  const A = [], B = [], segs = [];
  const dist = (v) => { const q = v[0] * n.x + v[1] * n.y + v[2] * n.z - d; return Math.abs(q) < EPS ? EPS : q; };
  for (const t of tris) {
    const q = t.map(dist), pos = q.filter((x) => x > 0).length;
    if (pos === 3) { A.push(t); continue; }
    if (pos === 0) { B.push(t); continue; }
    // rotate so that t[0] is the lone vertex, winding preserved
    const lone = q.findIndex((x) => (x > 0) === (pos === 1));
    const [a, b, c] = [t[lone], t[(lone + 1) % 3], t[(lone + 2) % 3]];
    const [qa, qb, qc] = [q[lone], q[(lone + 1) % 3], q[(lone + 2) % 3]];
    const ab = lerpV(a, b, qa / (qa - qb)), ac = lerpV(a, c, qa / (qa - qc));
    const one = pos === 1 ? A : B, two = pos === 1 ? B : A;
    one.push([a, ab, ac]); two.push([ab, b, c], [ab, c, ac]);
    segs.push(pos === 1 ? [ac, ab] : [ab, ac]); // direction as seen from side A's cap
  }
  if (!A.length || !B.length) return null;
  const u = new THREE.Vector3(-n.y, n.x, 0).normalize(), w = new THREE.Vector3().crossVectors(n, u);
  const loops = capLoops(segs).map((l) => {
    const p2 = l.map((p) => new THREE.Vector2(p[0] * u.x + p[1] * u.y + p[2] * u.z, p[0] * w.x + p[1] * w.y + p[2] * w.z));
    return {l, p2, area: Math.abs(THREE.ShapeUtils.area(p2))};
  }).filter((l) => l.area > 1e-7);
  loops.forEach((o) => { o.parents = loops.filter((x) => x !== o && x.area > o.area && inside(o.p2[0], x.p2)); });
  for (const o of loops.filter((x) => x.parents.length % 2 === 0)) {
    const holes = loops.filter((x) => x.parents.length === o.parents.length + 1 && x.parents.includes(o));
    const all = [o, ...holes].flatMap((x) => x.l);
    for (const f of THREE.ShapeUtils.triangulateShape(o.p2, holes.map((h) => h.p2))) {
      const p = f.map((i) => all[i]);
      const e1 = new THREE.Vector3(p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]);
      const e2 = new THREE.Vector3(p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]);
      const facing = e1.cross(e2).dot(n) > 0; // true: winding faces +n = outward for side B
      const mk = (s) => (v) => [v[0], v[1], v[2], n.x * s, n.y * s, n.z * s, 1, ...(v.length > 7 ? [v[7], v[8], v[9], n.x * s, n.y * s, n.z * s] : [])];
      const fwd = p, rev = [p[0], p[2], p[1]];
      B.push((facing ? fwd : rev).map(mk(1)));
      A.push((facing ? rev : fwd).map(mk(-1)));
    }
  }
  return [A, B];
};

const cache = new Map();
/** Cut a non-indexed closed geometry with planes [{n:Vector3 (unit), d}] -> [{geo, center, size}]. */
export const shatter = (key, source, planes) => {
  if (cache.has(key)) return cache.get(key);
  const p = source.getAttribute('position'), nn = source.getAttribute('normal'), cc = source.getAttribute('aCut');
  const mp = source.getAttribute('aMoonP'), mn = source.getAttribute('aMoonN');
  const soup = [];
  for (let i = 0; i < p.count; i += 3) soup.push([0, 1, 2].map((j) => [p.getX(i + j), p.getY(i + j), p.getZ(i + j), nn.getX(i + j), nn.getY(i + j), nn.getZ(i + j), cc.getX(i + j),
    ...(mp ? [mp.getX(i + j), mp.getY(i + j), mp.getZ(i + j), mn.getX(i + j), mn.getY(i + j), mn.getZ(i + j)] : [])]));
  let pieces = [soup];
  for (const {n, d} of planes) pieces = pieces.flatMap((s) => split(s, n, d) ?? [s]);
  const out = pieces.filter((s) => s.length > 3).map((s) => {
    const n = s.length * 3, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), cut = new Float32Array(n);
    const moonP = mp && new Float32Array(n * 3), moonN = mp && new Float32Array(n * 3);
    let i = 0;
    for (const t of s) for (const v of t) { pos.set(v.slice(0, 3), i * 3); nor.set(v.slice(3, 6), i * 3); if (mp) { moonP.set(v.slice(7, 10), i * 3); moonN.set(v.slice(10, 13), i * 3); } cut[i++] = v[6]; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('aCut', new THREE.BufferAttribute(cut, 1));
    if (mp) { geo.setAttribute('aMoonP', new THREE.BufferAttribute(moonP, 3)); geo.setAttribute('aMoonN', new THREE.BufferAttribute(moonN, 3)); }
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    return {geo, center: geo.boundingBox.getCenter(new THREE.Vector3()), size: geo.boundingSphere.radius};
  });
  cache.set(key, out);
  return out;
};

/** Designed fracture for a letter: near-parallel diagonals crossed by counter-cuts. No random crumble. */
export const shardLetter = (letter, seed, cuts = 4) => {
  const hw = letter.geo.boundingBox.max.x, base = 0.42 + rnd(`${seed}b`, -0.12, 0.12);
  const planes = Array.from({length: cuts}, (_, c) => {
    const cross = c % 3 === 2;
    const a = Math.PI / 2 + base * (cross ? -1.7 : 1) + rnd(`${seed}a${c}`, -0.16, 0.16);
    const n = new THREE.Vector3(Math.cos(a), Math.sin(a), rnd(`${seed}t${c}`, -0.32, 0.32)).normalize();
    const oy = cross ? rnd(`${seed}y${c}`, -0.12, 0.12) : -0.36 + (0.72 * (c + 0.5)) / cuts + rnd(`${seed}y${c}`, -0.05, 0.05);
    return {n, d: n.x * rnd(`${seed}x${c}`, -0.2, 0.2) * hw + n.y * oy};
  });
  return shatter(`${letter.key}|${seed}|${cuts}`, letter.geo, planes);
};
