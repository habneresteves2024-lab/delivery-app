import * as THREE from 'three';
/**
 * Procedural studio, painted analytically (no image files).
 * Channel encoding: R = white light, G = red light. The metal shader turns them into palette colours,
 * so key/red levels animate without rebuilding the PMREM.
 * az 0 = behind the camera (+z), 90 = right, 180 = behind the object. Degrees.
 */
const boxes = [
  // Above: big overhead softbox with a hard lower lip: the bright "sky" half of classic chrome
  {az: 0, el: 60, w: 150, h: 13, i: 3.2, soft: 3},
  {az: 0, el: 37, w: 120, h: 1.6, i: 5, soft: 0.8},
  // Slanted strips facing the metal: the ones you see travel over the letter fronts
  {az: -31, el: 6, w: 6.5, h: 62, tilt: 17, i: 8, soft: 1.4},
  {az: -20.5, el: 6, w: 0.9, h: 62, tilt: 17, i: 5, soft: 0.5},
  {az: 22, el: 9, w: 3, h: 50, tilt: 17, i: 5, soft: 1},
  {az: 58, el: 4, w: 11, h: 58, tilt: 12, i: 6, soft: 2},
  {az: -74, el: 4, w: 7, h: 60, tilt: 10, i: 5, soft: 2},
  // Sides and rim
  {az: 104, el: 8, w: 8, h: 80, i: 9, soft: 2},
  {az: -118, el: 5, w: 5, h: 80, i: 9, soft: 2},
  {az: 160, el: 24, w: 24, h: 5, i: 6, soft: 2},
  // Floor bounce, faint
  {az: 0, el: -52, w: 100, h: 4, i: 0.7, soft: 5},
  // Red: thin, low, off-axis
  {az: 31, el: -8, w: 0.8, h: 44, tilt: 17, i: 2.6, soft: 0.6, red: true},
  {az: -50, el: -14, w: 1.2, h: 40, tilt: 17, i: 2.6, soft: 0.8, red: true},
  {az: 82, el: -8, w: 4, h: 50, i: 2.4, soft: 2, red: true},
  {az: -96, el: -10, w: 4, h: 60, i: 2.4, soft: 2, red: true},
  {az: 0, el: -30, w: 70, h: 0.9, i: 1.6, soft: 0.9, red: true},
];
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const D = Math.PI / 180;
let data = null;
const W = 2048, H = 1024;
const paint = () => {
  if (data) return data;
  data = new Uint16Array(W * H * 4);
  const bx = boxes.map((b) => ({...b, c: Math.cos((b.tilt ?? 0) * D), s: Math.sin((b.tilt ?? 0) * D)}));
  const half = THREE.DataUtils.toHalfFloat, one = half(1);
  for (let j = 0; j < H; j++) {
    const el = ((j + 0.5) / H - 0.5) * 180;
    // graphite room: slightly lifted above the horizon, black below
    const room = 0.012 + 0.05 * smooth(-2, 26, el) * (1 - smooth(40, 88, el)) + 0.02 * smooth(-20, -70, el);
    for (let i = 0; i < W; i++) {
      const phi = ((i + 0.5) / W - 0.5) * 2 * Math.PI;
      const az = Math.atan2(Math.cos(phi), Math.sin(phi)) / D;
      let r = room, g = 0;
      for (const b of bx) {
        let u = az - b.az; if (u > 180) u -= 360; else if (u < -180) u += 360;
        const v = el - b.el;
        const x = Math.abs(u * b.c - v * b.s), y = Math.abs(u * b.s + v * b.c);
        const hx = b.w / 2, hy = b.h / 2;
        if (x > hx + b.soft || y > hy + 4) continue;
        const a = (1 - smooth(hx - b.soft * 0.5, hx + b.soft, x)) * (1 - smooth(hy - 6, hy + 4, y)) * b.i;
        if (b.red) g += a; else r += a;
      }
      const o = (j * W + i) * 4;
      data[o] = half(r); data[o + 1] = half(g); data[o + 2] = 0; data[o + 3] = one;
    }
  }
  return data;
};
/* The filtered studio is a cube with one custom mip per roughness step. Filtering it takes seconds on a software GPU,
   so its texels are read back once per tab and simply uploaded into every later WebGL context. */
let baked = null;
const filter = (renderer) => {
  const tex = new THREE.DataTexture(paint(), W, H, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.LinearSRGBColorSpace;
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromEquirectangular(tex);
  pm.dispose(); tex.dispose();
  const gl = renderer.getContext(), size = rt.width, levels = [];
  for (let l = 0; l < rt.texture.mipmaps.length; l++) {
    const n = Math.max(1, size >> l), faces = [];
    for (let f = 0; f < 6; f++) {
      const px = new Uint16Array(n * n * 4);
      renderer.setRenderTarget(rt, f, l); gl.readPixels(0, 0, n, n, gl.RGBA, gl.HALF_FLOAT, px); faces.push(px);
    }
    levels.push({n, faces});
  }
  renderer.setRenderTarget(null);
  const {minFilter, magFilter, mapping, mipmaps} = rt.texture;
  baked = {size, levels, tex: {minFilter, magFilter, mapping, mipmaps: [...mipmaps], isPMREMTexture: true}};
  data = null;
  return rt;
};
const upload = (renderer) => {
  const rt = new THREE.WebGLCubeRenderTarget(baked.size, {type: THREE.HalfFloatType, colorSpace: THREE.LinearSRGBColorSpace, generateMipmaps: false, depthBuffer: false});
  Object.assign(rt.texture, baked.tex, {mipmaps: [...baked.tex.mipmaps]});
  renderer.initRenderTarget(rt);
  const gl = renderer.getContext(), {state, properties} = renderer;
  state.bindTexture(gl.TEXTURE_CUBE_MAP, properties.get(rt.texture).__webglTexture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  baked.levels.forEach(({n, faces}, l) => faces.forEach((px, f) => gl.texSubImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, l, 0, 0, n, n, gl.RGBA, gl.HALF_FLOAT, px)));
  state.unbindTexture();
  return rt;
};
/** -> WebGLCubeRenderTarget: use .texture as scene.environment, .dispose() on unmount. */
export const buildEnv = (renderer) => (baked ? upload(renderer) : filter(renderer));
