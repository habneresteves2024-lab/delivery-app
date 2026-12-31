import * as THREE from 'three';
import opentype from 'opentype.js';
import {toCreasedNormals} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {staticFile} from 'remotion';
import {withCut} from './metal.js';

const fonts = new Map();
/** Parsed font if already loaded, else null. */
export const fontNow = (file) => fonts.get(file)?.font ?? null;
export const loadFont = (file) => {
  if (!fonts.has(file)) {
    const e = {font: null};
    e.promise = fetch(staticFile(file))
      .then((r) => { if (!r.ok) throw new Error(`3D font ${file}: HTTP ${r.status}`); return r.arrayBuffer(); })
      .then((b) => (e.font = opentype.parse(b)));
    fonts.set(file, e);
  }
  return fonts.get(file).promise;
};
const capCache = new WeakMap();
const capHeight = (font) => {
  if (!capCache.has(font)) capCache.set(font, font.charToGlyph('H').getBoundingBox().y2 || font.unitsPerEm * 0.7);
  return capCache.get(font);
};

const inside = (p, poly) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) c = !c;
  }
  return c;
};
/** opentype commands -> Shapes. Hole = contour nested at odd depth, independent of winding. */
const toShapes = (commands, k, cx) => {
  const paths = []; let p = null;
  const X = (v) => v * k - cx, Y = (v) => v * k - 0.5;
  for (const c of commands) {
    if (c.type === 'M') { p = new THREE.Path(); p.moveTo(X(c.x), Y(c.y)); paths.push(p); }
    else if (c.type === 'L') { if (Math.hypot(X(c.x) - p.currentPoint.x, Y(c.y) - p.currentPoint.y) > 1e-6) p.lineTo(X(c.x), Y(c.y)); }
    else if (c.type === 'Q') p.quadraticCurveTo(X(c.x1), Y(c.y1), X(c.x), Y(c.y));
    else if (c.type === 'C') p.bezierCurveTo(X(c.x1), Y(c.y1), X(c.x2), Y(c.y2), X(c.x), Y(c.y));
  }
  const cs = paths.filter((q) => q.curves.length > 1).map((path) => ({path, pts: path.getPoints(6)}));
  cs.forEach((c) => { c.parents = cs.filter((o) => o !== c && inside(c.pts[0], o.pts)); });
  const outs = cs.filter((c) => c.parents.length % 2 === 0);
  return outs.map((o) => {
    const s = new THREE.Shape(); s.curves = o.path.curves;
    s.holes = cs.filter((c) => c.parents.length === o.parents.length + 1 && c.parents.includes(o)).map((c) => c.path);
    return s;
  });
};

const glyphs = new Map();
const glyphGeometry = (font, file, ch, depth, bevel) => {
  const key = [file, ch, depth, bevel].join('|');
  if (glyphs.has(key)) return glyphs.get(key);
  const k = 1 / capHeight(font), g = font.charToGlyph(ch), bb = g.getBoundingBox();
  const cx = ((bb.x1 + bb.x2) / 2) * k;
  const shapes = toShapes(g.getPath(0, 0, font.unitsPerEm).commands.map((c) => ({...c, y: -c.y, y1: -c.y1, y2: -c.y2})), k, cx);
  let geo = null;
  if (shapes.length) {
    const body = Math.max(0.01, depth - 2 * bevel);
    geo = new THREE.ExtrudeGeometry(shapes, {depth: body, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 9});
    geo.translate(0, 0, -body / 2);
    geo.deleteAttribute('uv');
    geo = withCut(toCreasedNormals(geo, 0.38));
    geo.computeBoundingBox(); geo.computeBoundingSphere();
  }
  const out = {geo, cx, key};
  glyphs.set(key, out);
  return out;
};

/** Kerned, optically centred layout. Units: cap height = 1. -> {letters:[{ch,x,geo,key}], width} */
export const layoutText = (font, file, text, {depth, bevel, tracking = 0}) => {
  const k = 1 / capHeight(font), chars = [...text];
  let pen = 0, prev = null, min = Infinity, max = -Infinity;
  const letters = [];
  for (const ch of chars) {
    const g = font.charToGlyph(ch);
    if (prev) pen += font.getKerningValue(prev, g) * k + tracking;
    const {geo, cx, key} = glyphGeometry(font, file, ch, depth, bevel);
    if (geo) {
      const x = pen + cx; letters.push({ch, x, geo, key});
      min = Math.min(min, x + geo.boundingBox.min.x); max = Math.max(max, x + geo.boundingBox.max.x);
    }
    pen += g.advanceWidth * k; prev = g;
  }
  const mid = (min + max) / 2;
  letters.forEach((l) => { l.x -= mid; });
  return {letters, width: letters.length ? max - min : 0};
};
