import * as THREE from "three";
import { Font } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { ImprovedNoise } from "three/examples/jsm/math/ImprovedNoise.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import song from "./song.json"; import src from "./src.json"; import logos from "./logos.json"; import tux from "./tux.json";
import antonJson from "./anton.json"; import anton from "./anton.ttf"; import mono from "./mono.ttf";

const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
const ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const outExp = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const inOut = (x) => { x = clamp(x); return x < 0.5 ? 8 * x ** 4 : 1 - Math.pow(-2 * x + 2, 4) / 2; };
const rnd = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const N = new ImprovedNoise(), noise = (x, y, z) => N.noise(x + 50.3, y + 50.7, z + 50.1);
const BEAT = 0.6305, A = (n) => 4.84 + n * BEAT, B = (n) => 19.67 + n * BEAT;
const samp = (arr, t, g) => { const f = clamp(t * 30, 0, arr.length - 1.001), a = Math.floor(f); return lerp(g(arr[a]), g(arr[a + 1]), f - a); };
const band = (t, i) => samp(song.bands, t, (v) => v[i]), rms = (t) => samp(song.rms, t, (v) => v);
const ORANGE = "#ff7a33", BONE = "#efe9df";
let W, H, renderer, composer, renderPass, bloom, finalPass, octx, overlayTex, font3d, envTex;
const cam = new THREE.PerspectiveCamera(35, 16 / 9, 0.01, 300);
const look = (p, t, fov = 35, roll = 0) => { cam.fov = fov; cam.position.copy(p); cam.up.set(0, 1, 0); cam.lookAt(t); cam.rotateZ(roll); cam.updateProjectionMatrix(); };
const canvasTex = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; };
const scenes = {};

// LCD look: up close each cell shows red/green/blue stripes; far away it is plain text
const lcdFrag = `
 vec3 lcd(sampler2D m, vec2 uv, vec2 res, float cell){ vec2 g=uv*res/cell, f=fract(g); vec2 c=(floor(g)+.5)*cell/res; vec2 fw=fwidth(g); float near=smoothstep(.42,.10,max(fw.x,fw.y));
  vec3 a=texture2D(m,uv).rgb, b=textureLod(m,c,1.).rgb; vec3 s=vec3(smoothstep(.0,.06,f.x)*smoothstep(.36,.30,f.x),smoothstep(.33,.39,f.x)*smoothstep(.69,.63,f.x),smoothstep(.66,.72,f.x)*smoothstep(1.,.96,f.x))*smoothstep(.0,.1,f.y)*smoothstep(1.,.88,f.y);
  return mix(a,b*s*2.6+b*.12,near);} `;

// ---------- 1. the message, 1991 ----------
const mail = [
  { s: "comp.os.minix  /  aug 25 1991, 20:57:08", y: 0, dim: 1 },
  { s: "Hello everybody out there using minix -", y: 1.7, a: 0.1, b: 1.15 },
  { s: "I'm doing a (free) operating system", y: 2.9, a: 1.36, b: 2.45 },
  { s: "(just a hobby, won't be big", y: 4.1, a: 2.57, b: 3.45 },
  { s: "and professional like gnu)", y: 5.3, a: 3.55, b: 4.15 },
];
function buildMail() {
  const s = new THREE.Scene(); s.background = new THREE.Color(0); const CW = 40, CH = 110, TW = 1920, TH = 960, U = 0.01;
  const tex = canvasTex(TW, TH, () => {}), x = tex.image.getContext("2d");
  const m = new THREE.Mesh(new THREE.PlaneGeometry(TW * U, TH * U), new THREE.ShaderMaterial({ uniforms: { m: { value: tex }, res: { value: new THREE.Vector2(TW, TH) }, g: { value: 1 } }, vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 v;uniform sampler2D m;uniform vec2 res;uniform float g;" + lcdFrag + "void main(){gl_FragColor=vec4(lcd(m,v,res,5.)*g,1.);}" })); s.add(m);
  const pos = (c, y) => [(130 + c * CW - TW / 2) * U, (TH / 2 - 110 - y * CH) * U];
  s.update = (t) => {
    x.fillStyle = "#000"; x.fillRect(0, 0, TW, TH); x.textBaseline = "middle"; let cur = [0, 1.7];
    for (const l of mail) {
      const Y = 110 + l.y * CH; x.font = "66px Mono"; if (l.dim) { x.fillStyle = "#33302c"; x.fillRect(100, Y - 50, 39 * CW + 60, 96); x.fillStyle = "#a59c90"; }
      const n = l.dim ? 99 : Math.floor(clamp((t - l.a) / (l.b - l.a)) * l.s.length + 0.001); if (!l.dim && t < l.a) continue;
      if (!l.dim) { x.fillStyle = "#a59c90"; x.fillText(">", 130 - CW * 0, Y); x.fillStyle = "#fff"; cur = [n + 2, l.y]; }
      [...l.s.slice(0, n)].forEach((ch, i) => { if (l.s.includes("hobby") && i >= 8 && i < 13) x.fillStyle = ORANGE; else if (!l.dim) x.fillStyle = "#fff"; x.fillText(ch, 130 + (i + (l.dim ? 0 : 2)) * CW, Y); });
    }
    const typing = mail.some((l) => t > l.a && t < l.b); if (typing || t > 4.15 || (t * 3.17) % 1 < 0.6) { x.fillStyle = "#fff"; x.fillRect(130 + cur[0] * CW + 3, 110 + cur[1] * CH - 44, 34, 82); }
    tex.needsUpdate = true;
    // camera: macro on the cursor > whole message > macro on "hobby" > into the cursor
    const f = (c, y, d, ox = 0, oy = 0, roll = 0) => { const p = pos(c, y); return [p[0], p[1], d, ox, oy, roll]; }, cx = cur[0] + 0.4;
    const K = [[0, f(1.5, 1.7, 1.7, -0.7, -0.5, 0.05)], [0.55, f(cx - 2.2, 1.7, 2.1, -0.5, -0.4, 0.03)], [1.2, f(cx - 5, 1.7, 4.2, -0.8, -0.6, 0.02)], [1.9, f(19, 2.65, 14.6, 1.2, -0.6, 0)], [2.75, f(19, 2.65, 13.4, -1, 0.5, -0.01)], [3.2, f(11.8, 4.1, 2.9, 0.9, -0.5, -0.05)], [3.75, f(12.6, 4.2, 3.3, 0.5, -0.4, -0.03)], [4.2, f(27.5, 5.3, 3.4, -0.4, 0.3, 0.03)], [4.84, f(28.42, 5.31, 0.16, 0, 0, 0.12)]];
    let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; let k = clamp((t - K[i][0]) / (K[i + 1][0] - K[i][0])); k = i === K.length - 2 ? k ** 3 : ss(0, 1, k); const q = K[i][1].map((v, j) => (j === 2 ? Math.exp(lerp(Math.log(v), Math.log(K[i + 1][1][2]), k)) : lerp(v, K[i + 1][1][j], k)));
    look(V(q[0] + q[3], q[1] + q[4], q[2]), V(q[0], q[1], 0), 35, q[5]);
  };
  scenes.mail = s;
}

// ---------- 2-4. the source code: field, then sphere, with streams of contributors ----------
const KW = /^(static|int|void|struct|if|else|return|for|while|const|unsigned|long|char|bool|goto|switch|case|break|extern|inline|do|sizeof|enum|union)$/;
function codeTexture(S = 4096) {
  const lines = [...src["init/main.c"].split("\n").slice(860, 1100), ...src["kernel/sched/core.c"].split("\n").slice(6570, 6900), ...src["kernel/fork.c"].split("\n").slice(2220, 2560)];
  return canvasTex(S, S, (x) => {
    x.fillStyle = "#000"; x.fillRect(0, 0, S, S); const cols = 5, cw = S / cols, rows = 150, rh = S / rows; x.font = `${rh * 0.82}px Mono`; x.textBaseline = "middle"; const adv = x.measureText("m").width;
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      const L = (lines[(c * rows + r) % lines.length] || "").replace(/\t/g, "    ").slice(0, Math.floor(cw / adv) - 3); const X = c * cw + adv, Y = (r + 0.5) * rh;
      if (/^\s*(\*|\/\*|\/\/)/.test(L)) { x.fillStyle = "#6d6258"; x.fillText(L, X, Y); continue; }
      let p = 0; for (const tk of L.match(/\s+|\w+|[^\s\w]+/g) || []) { x.fillStyle = tk[0] === "#" ? "#ff9d5c" : KW.test(tk) ? ORANGE : /^[A-Z_0-9]{3,}$/.test(tk) ? "#ffc08a" : /^\d/.test(tk) ? "#ffd9a8" : "#d9d2c7"; x.fillText(tk, X + p * adv, Y); p += tk.length; }
    }
  });
}
function buildKernel() {
  const s = new THREE.Scene(); s.background = new THREE.Color("#020203"); const tex = codeTexture(); tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const SIZE = 40, REP = 4, g = new THREE.PlaneGeometry(SIZE, SIZE, 300, 220), p = g.attributes.position, uv = g.attributes.uv, base = p.array.slice(), lift = new THREE.BufferAttribute(new Float32Array(p.count), 1); g.setAttribute("lift", lift);
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: true, uniforms: { m: { value: tex }, res: { value: new THREE.Vector2(4096, 4096) }, rep: { value: REP }, wave: { value: 0 }, org: { value: new THREE.Vector2(0.5, 0.5) }, gain: { value: 1 }, sph: { value: 0 }, fog: { value: 0.05 }, t: { value: 0 } },
    vertexShader: "attribute float lift;varying vec2 v;varying float l,d;varying vec3 n,e;void main(){v=uv;l=lift;vec4 q=modelViewMatrix*vec4(position,1.);d=-q.z;n=normalMatrix*normal;e=-normalize(q.xyz);gl_Position=projectionMatrix*q;}",
    fragmentShader: "varying vec2 v;varying float l,d;varying vec3 n,e;uniform sampler2D m;uniform vec2 res,org;uniform float rep,wave,gain,sph,fog,t;" + lcdFrag + `void main(){vec2 u=(v-.5)*rep*mix(1.,.3,sph)+.5; vec2 rp=u*res; vec3 c=mix(lcd(m,u,res*1.,5.),texture2D(m,u).rgb,.35); float r=length((v-org)*vec2(1.,1.)); float on=smoothstep(wave,wave-.012,r); float edge=exp(-pow((r-wave)*70.,2.));
      c=c*(1.05+2.2*l)+c*edge*3.+vec3(1.,.35,.08)*edge*.10; c+=vec3(1.,.34,.08)*l*l*.10; float fr=abs(dot(normalize(n),normalize(e))); vec3 back=gl_FrontFacing?vec3(1.):vec3(.35,.16,.08); c*=mix(vec3(1.),back*(.55+.9*fr),sph); c+=sph*vec3(1.,.42,.14)*pow(1.-fr,4.)*.55*(gl_FrontFacing?1.:0.);
      c*=1.+1.1*sph; gl_FragColor=vec4(c*on*gain*exp(-d*fog*(1.-sph)),1.); if(sph>.5&&max(c.r,c.g)<.06)discard;}` });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; s.add(m);
  const core = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.MeshBasicMaterial({ color: "#e0561a" })); s.add(core);
  const cube = new THREE.Mesh(new THREE.PlaneGeometry(0.034, 0.08), new THREE.MeshBasicMaterial({ color: "#fff" })); cube.rotation.x = -Math.PI / 2; s.add(cube);
  // big word behind the sphere
  const wg = new TextGeometry("KERNEL", { font: font3d, size: 4.7, depth: 0.7, curveSegments: 8, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.05, bevelSegments: 2 }); wg.center(); const word = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: "#cfc6b9", roughness: 0.7 })); s.add(word);
  const pl = new THREE.PointLight("#ff8a45", 0, 30, 1.4), kl = new THREE.DirectionalLight("#cfd8ff", 0); kl.position.set(-6, 7, 8); s.add(pl, kl);
  // streams
  const NS = 1500, SEG = 34, sp = new Float32Array(NS * SEG * 6), sc = new Float32Array(NS * SEG * 6), sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(sp, 3)); sg.setAttribute("color", new THREE.BufferAttribute(sc, 3));
  const streams = new THREE.LineSegments(sg, new THREE.LineBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); streams.frustumCulled = false; s.add(streams);
  const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: "#fff" }), NS); heads.frustumCulled = false; for (let i = 0; i < NS; i++) heads.setColorAt(i, new THREE.Color(rnd(i) < 0.4 ? "#ffb27a" : "#7fb4ff")); s.add(heads);
  const cols = ["#ff6a26", "#2f6bff", "#6a4bff", "#ffb27a", "#2f9dff"].map((c) => new THREE.Color(c)), M = new THREE.Matrix4(), q = V(0, 0, 0), q2 = V(0, 0, 0);
  const spath = (i, k, t, o) => { const a = rnd(i) * 6.283, inc = (rnd(i + 3000) - 0.5) * 2.2, R = 1.6 + 17 * Math.pow(k, 1.5), w = a + 2.6 * Math.pow(k, 0.6) * (1 + 0.3 * rnd(i + 99)) + t * 0.35; const y = Math.sin(inc) * R * (0.35 + 0.65 * k) + 0.5 * noise(i, k * 3, t * 0.3); return o.set(Math.cos(w) * R * Math.cos(inc * 0.6), y, Math.sin(w) * R * Math.cos(inc * 0.6)); };
  const T2 = A(8), T3 = A(11);
  s.update = (t) => {
    const u = t - A(0), k = t < T2 - 1e-4 ? 0 : lerp(0.86, 1, outExp((t - T2) / 0.8)), U = mat.uniforms, spin = (t - T2) * 0.55, R = lerp(1.9, 1.55, ss(T3, T3 + 0.6, t)) * (1 + 0.05 * band(t, 2) * k); U.t.value = t;
    U.wave.value = Math.min(1.2, 0.0016 + 0.02 * ss(0.05, 0.6, u) + 0.09 * inOut((u - BEAT * 0.9) / 1.1) + 1.1 * inOut((u - BEAT * 3) / 2.6)); U.sph.value = k; U.gain.value = lerp(1.15, 1, k);
    for (let i = 0; i < p.count; i++) {
      const x = base[i * 3], z = -base[i * 3 + 1], r = Math.hypot(x, z), bi = clamp(r * 1.5, 0, 22.9), b0 = Math.floor(bi), a = lerp(band(t - r * 0.02, b0), band(t - r * 0.02, b0 + 1), bi - b0), hgt = (0.5 + 0.5 * noise(x * 0.55, z * 0.55, t * 0.25)) * a, l = hgt * ss(1.2, 5, r) * ss(1.6, 3.2, u); lift.array[i] = l * (1 - k * 0.6);
      let X = x, Y = l * 1.7, Z = z; if (k > 0) { const lo = (x / SIZE) * Math.PI * 2 + spin, la = (-z / SIZE) * Math.PI * 0.985, rr = R * (1 + 0.1 * l); X = lerp(X, Math.sin(lo) * Math.cos(la) * rr, k); Y = lerp(Y, Math.sin(la) * rr, k); Z = lerp(Z, Math.cos(lo) * Math.cos(la) * rr, k); }
      p.setXYZ(i, X, Y, Z);
    }
    p.needsUpdate = lift.needsUpdate = true; g.computeVertexNormals();
    cube.visible = u < BEAT * 3 && k === 0; cube.position.set(0, 0.012, 0);
    const pulse = Math.exp(-(((t - A(0)) % BEAT) * 6)); core.visible = k > 0.4; core.scale.setScalar(R * (0.3 + 0.05 * pulse) * ss(0.4, 1, k)); pl.intensity = 3.2 * k * (0.6 + pulse); 
    word.visible = t > T2 + 0.3 && t < T3 + 0.3; word.position.set(lerp(0.2, -1.1, (t - T2) / 1.9), lerp(-7, 0, outExp((t - T2 - 0.3) / 0.6)) + 10 * ss(T3 - 0.12, T3 + 0.3, t) ** 2, -3.6); kl.intensity = 0.95 * k;
    const on = ss(T3 - 0.2, T3 + 0.7, t); streams.visible = heads.visible = on > 0;
    if (on > 0) for (let i = 0; i < NS; i++) {
      const c = cols[Math.floor(rnd(i + 7) * 5)], ph = rnd(i + 40), L = lerp(0.25, 1, rnd(i + 60)), hk = 1 - ((ph + t * 0.42) % 1); spath(i, 0, t, q);
      for (let j = 0; j < SEG; j++) { spath(i, ((j + 1) / SEG) * L, t, q2); const o = (i * SEG + j) * 6; sp[o] = q.x; sp[o + 1] = q.y; sp[o + 2] = q.z; sp[o + 3] = q2.x; sp[o + 4] = q2.y; sp[o + 5] = q2.z; const b = on * (0.06 + 0.62 * Math.exp(-((j / SEG - hk) ** 2) * 160)) * (1 - 0.5 * (j / SEG)) * (0.25 + 0.75 * ss(0, 0.25, j / SEG)); for (let e = 0; e < 2; e++) { sc[o + e * 3] = c.r * b; sc[o + e * 3 + 1] = c.g * b; sc[o + e * 3 + 2] = c.b * b; } q.copy(q2); }
      spath(i, hk * L, t, q); M.makeScale(0.014, 0.014, 0.014).scale(V(on, on, on)); M.setPosition(q); heads.setMatrixAt(i, M);
    }
    sg.attributes.position.needsUpdate = sg.attributes.color.needsUpdate = heads.instanceMatrix.needsUpdate = true;
    // camera
    if (t < T2) {
      const d = Math.exp(lerp(Math.log(0.14), Math.log(1.1), outExp(u / 0.9))) + 1.5 * inOut((u - BEAT * 1) / 1.2) + 5.4 * inOut((u - BEAT * 2.9) / 1.7), low = inOut((u - BEAT * 2.8) / 2), el = lerp(1.35, 0.33, low), az = 0.12 + 0.22 * u, c = d * Math.cos(el), k2 = inOut((t - T2 + 0.5) / 0.5);
      const fz = -2.2 * low * (u - BEAT * 3) * 0.6; look(V(Math.sin(az) * c, d * Math.sin(el) + 0.02 + k2 * 0.6, Math.cos(az) * c + fz), V(0, 0.5 * low, fz - 0.8 * low), lerp(35, 44, low), 0.1 * Math.sin(u * 0.8));
    } else {
      const v = t - T2, w = t - T3, z = outExp(v / 1.1), far = lerp(lerp(4.2, 8.6, z), 7.6 - 0.35 * w, ss(-0.1, 0.8, w)), az = 0.5 - 0.22 * v + 0.35 * ss(0, 3, w), dive = clamp((t - A(15.35)) / (BEAT * 0.65)) ** 3; const D = far * (1 - 0.0 * dive);
      look(V(Math.sin(az) * D, 0.5 + 1.7 * ss(-0.2, 2.4, w), Math.cos(az) * D), V(0, 0, 0), lerp(38, 46, ss(0, 1, w)), 0.07 * Math.sin(v) + 0.2 * ss(0.4, 3, w));
    }
  };
  scenes.kernel = s;
}

// ---------- Tux as particles (from the user's picture) ----------
const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
let tuxP, tuxC;
function tuxPoints() {
  const n = tux.n, g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), rim = new Float32Array(n), seed = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const [x, y, d, e] = [tuxP[i * 4], tuxP[i * 4 + 1], tuxP[i * 4 + 2], tuxP[i * 4 + 3]], back = rnd(i + 9) < 0.12 ? -1 : 1, dn = clamp(d / 0.112);
    pos.set([x * 5, y * 5, back * Math.sqrt(1 - (1 - dn) ** 2) * 0.95], i * 3); let c = [0, 1, 2].map((j) => tuxC[i * 3 + j] / 255); const lum = Math.max(...c);
    if (lum < 0.3) c = [0.045 + lum * 0.4, 0.075 + lum * 0.45, 0.16 + lum * 0.6]; else c = c.map((v) => v * v * 0.36); col.set(c, i * 3); rim[i] = Math.exp(-d * 75) + 0.35 * e; seed.set([rnd(i), rnd(i + 0.37), rnd(i + 0.71)], i * 3);
  }
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setAttribute("rim", new THREE.BufferAttribute(rim, 1)); g.setAttribute("seed", new THREE.BufferAttribute(seed, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 1 }, t: { value: 0 }, px: { value: 1 }, body: { value: 1 }, rimA: { value: 1 }, rimC: { value: new THREE.Color("#9cc4ff") }, burst: { value: 0 }, amp: { value: 0 }, sweep: { value: 9 } },
    vertexShader: `attribute vec3 color,seed;attribute float rim;uniform float k,t,px,body,rimA,burst,amp,sweep;uniform vec3 rimC;varying vec4 c;
     void main(){ float dl=seed.x*.55; float e=clamp((k-dl)/(1.-.55),0.,1.); e=1.-pow(1.-e,4.); float a=seed.y*6.283+ (1.-e)*(3.5+2.*seed.z)+t*.12*(1.-e), R=3.+15.*seed.z; vec3 far=vec3(cos(a)*R,(seed.x-.5)*9.,sin(a)*R*.8);
      vec3 q=mix(far,position,e); q+=.018*vec3(sin(t*2.1+seed.x*40.),cos(t*1.7+seed.y*40.),sin(t*1.3+seed.z*40.)); q+=normalize(position+vec3(0.,.0,.4))*amp*.09*rim; float b=burst*(.4+1.6*seed.x); q+=vec3(cos(seed.y*6.283)*b*5.,(seed.z-.35)*b*5.+b*b*.6,sin(seed.y*6.283)*b*4.);
      vec4 m=modelViewMatrix*vec4(q,1.); gl_Position=projectionMatrix*m; gl_PointSize=px*(1.1+1.5*seed.z*seed.z+rim*.9)/-m.z; float sw=exp(-pow((position.x-sweep)*1.1,2.)); c=vec4((color*body*(1.+1.2*sw)+rimC*rim*rimA*(1.+1.6*sw))*(1.-smoothstep(.3,1.3,b)),1.); c.rgb*=mix(.55,1.,e);}`,
    fragmentShader: "varying vec4 c;void main(){float r=length(gl_PointCoord-.5);float a=smoothstep(.5,.15,r);gl_FragColor=vec4(c.rgb*a,a);}" });
  const p = new THREE.Points(g, m); p.frustumCulled = false; return p;
}

// ---------- 5. silence ----------
function buildSilence() {
  const s = new THREE.Scene(); s.background = new THREE.Color("#010102"); const x = tuxPoints(), U = x.material.uniforms; s.add(x); U.body.value = 0; U.rimC.value.set("#5f93ff");
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.05, 24, 16), new THREE.MeshBasicMaterial({ color: "#ff8a3c" })), streak = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.012), new THREE.ShaderMaterial({ transparent: true, blending: THREE.AdditiveBlending, uniforms: { a: { value: 1 } }, vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 v;uniform float a;void main(){float x=abs(v.x-.5)*2.;gl_FragColor=vec4(vec3(1.,.42,.15)*pow(1.-x,2.5)*a,1.);}" })); s.add(dot, streak);
  s.update = (t) => {
    const u = t - A(16), p = Math.exp(-((u % (BEAT * 2)) * 3)), f = 1 - ss(16.7, 17.3, t); dot.scale.setScalar(Math.max(0.001, (lerp(2.6, 0.7, outExp(u / 0.8)) + 0.35 * p) * f)); streak.scale.x = lerp(14, 5, outExp(u / 1)) * f + 0.001; streak.material.uniforms.a.value = 0.5 + 0.5 * p; dot.visible = streak.visible = f > 0;
    U.t.value = t; const r = ss(16.4, 18.6, t); U.rimA.value = 0.2 * r * (1 - ss(19.35, 19.62, t)); U.sweep.value = lerp(-5, 5, (t - 16.6) / 2.6); U.body.value = 0.05 * r;
    const g = clamp((t - 19.2) / 0.47) ** 3; look(V(lerp(-1.4, 0.5, u / 4.7), 0.1, 8.6 - 0.45 * u - 5.5 * g), V(0, 0.15 + 0.9 * g, 0), 38, 0);
  };
  scenes.silence = s;
}

// ---------- 6. distributions ----------
const shapes = (list) => list.map((c) => { const sh = new THREE.Shape(c.o.map((p) => new THREE.Vector2(...p))); c.h.forEach((h) => sh.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(...p))))); return sh; });
const extrude = (list, S, depth, mat, bev = 0.008) => { const g = new THREE.ExtrudeGeometry(shapes(list), { depth: depth / S, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 3, curveSegments: 4 }); g.scale(S, S, S); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m; };
function buildDistro(name, word, bg, wordCol, start, side, logo, o = {}) {
  const s = new THREE.Scene(); s.background = new THREE.Color(bg); s.environment = envTex; s.environmentIntensity = o.env ?? 0.22;
  const key = new THREE.DirectionalLight("#fff3e2", o.key ?? 2.5); key.position.set(-5 * side, 7, 9); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 2; key.shadow.normalBias = 0.03; Object.assign(key.shadow.camera, { left: -11, right: 11, top: 8, bottom: -8, near: 1, far: 30 }); s.add(key, new THREE.HemisphereLight("#fff", bg, o.fill ?? 0.3));
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.MeshStandardMaterial({ color: bg, roughness: 0.85 })); wall.receiveShadow = true; wall.position.z = -1.2; s.add(wall);
  const wm = new THREE.MeshStandardMaterial({ color: wordCol, roughness: 0.6 }), letters = []; let X = 0; const SZ = o.size || 4.3;
  for (const ch of word) { const g = new TextGeometry(ch, { font: font3d, size: SZ, depth: 0.75, curveSegments: 10, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.03, bevelSegments: 2 }); const m = new THREE.Mesh(g, wm); m.position.x = X; X += (font3d.data.glyphs[ch].ha / font3d.data.resolution) * SZ + 0.12; m.castShadow = m.receiveShadow = true; s.add(m); letters.push(m); }
  letters.forEach((m) => { m.position.x -= X / 2; m.userData.x = m.position.x; });
  const L = new THREE.Group(); L.add(logo); s.add(L); if (o.extra) o.extra(s);
  s.update = (t) => {
    const u = t - start, hit2 = u - BEAT;
    letters.forEach((m, i) => { const e = u + 0.1 - i * 0.025, k = outExp(e / 0.35), b = band(t, 3 + i * 3) * 0.32 + 0.3 * Math.exp(-Math.max(0, hit2 - i * 0.02) * 7) * (hit2 > i * 0.02 ? 1 : 0); m.position.set(m.userData.x, -SZ * 0.5, lerp(-2.2, -1.15 + b, k)); });
    const f = u < 0.14 ? (1 - u / 0.14) ** 2 : 0, w = Math.exp(-u * 4.5) * Math.sin(u * 15), tw = inOut((hit2 + 0.12) / 0.5) * Math.PI * 2;
    L.position.set(0, 0.05 + 0.1 * Math.sin(u * 2.2), 1.5 + 6 * f); L.rotation.set(0.14 * w - 0.06, side * (0.42 - 0.3 * u) + tw * side + 0.25 * w, 0.12 * w * side + (o.tilt || 0)); const z = 1 + 0.07 * Math.exp(-(u % BEAT) * 8); L.scale.setScalar(z);
    const push = outExp(u / 0.6), d = lerp(8.2, 11.4, push) - 0.55 * u - 0.7 * outExp(hit2 / 0.4); look(V(side * lerp(-2.4, 1.6, u / 1.3), lerp(-0.9, 0.7, u / 1.3), d), V(0, 0, 0), 36, side * lerp(-0.09, 0.03, push)); if (o.tick) o.tick(t, u);
  };
  scenes[name] = s;
}
function buildDistros() {
  const M = (c, r = 0.35) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, clearcoat: 0.6, clearcoatRoughness: 0.25, envMapIntensity: 0.9 });
  buildDistro("debian", "DEBIAN", "#d3063f", "#e4114b", B(0), 1, extrude(logos.debian, 5.0, 0.5, M("#fff4ea"), 0.004));
  const f = new THREE.Group(), fb = extrude(logos.fedora_bg, 4.7, 0.35, M("#1f3a72")), fl = extrude(logos.fedora_loop, 4.7, 0.2, M("#4b9bf0"), 0.005), ff = extrude(logos.fedora_f, 4.7, 0.42, M("#ffffff"), 0.006); fl.position.z = 0.36; ff.position.z = 0.38; f.add(fb, fl, ff);
  buildDistro("fedora", "FEDORA", "#2f6fe4", "#3f80f2", B(2), -1, f);
  buildDistro("arch", "ARCH", "#ffd02b", "#ffdb55", B(4), 1, extrude(logos.arch, 4.7, 0.6, M("#1793d1")), { size: 5.4 });
  const km = new THREE.MeshPhysicalMaterial({ color: "#eaf1ff", emissive: "#5a86ff", emissiveIntensity: 0.55, roughness: 0.25, clearcoat: 1 }), k = extrude(logos.kali, 9.0, 0.3, km, 0.0022); k.position.set(1.0, 0.5, 0);
  let glow; buildDistro("kali", "KALI", "#0a0d16", "#141a2a", B(6), -1, k, { key: 2.2, fill: 0.25, env: 0.18, size: 5.6, extra: (s) => { glow = new THREE.PointLight("#3d74ff", 90, 16, 1.6); glow.position.set(0, 0, 0.7); s.add(glow); }, tick: (t, u) => { glow.intensity = 45 + 90 * Math.exp(-(u % BEAT) * 5); } });
}

// ---------- 7. ending ----------
function buildEnd() {
  const s = new THREE.Scene(); s.background = new THREE.Color("#020205"); const x = tuxPoints(), U = x.material.uniforms; s.add(x); U.rimC.value.set("#ffc48c");
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(60, 34), new THREE.ShaderMaterial({ depthWrite: false, uniforms: { t: { value: 0 }, a: { value: 0 } }, vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `varying vec2 v;uniform float t,a;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    float fb(vec2 p){float s=0.,w=.5;for(int i=0;i<5;i++){s+=w*n(p);p=p*2.03+7.;w*=.5;}return s;} void main(){vec2 p=(v-.5)*vec2(16.,9.);float f=fb(p*.55+vec2(t*.05,fb(p*.8-t*.04)*1.4));float r=length(p*vec2(.7,1.));vec3 c=mix(vec3(.02,.03,.12),vec3(.75,.2,.05),smoothstep(.35,.8,f))*f*exp(-r*.42)*a;gl_FragColor=vec4(c,1.);}` })); bg.position.z = -9; s.add(bg);
  const T = B(8);
  s.update = (t) => {
    const u = t - T, out = clamp((t - B(14.1)) / 1.1); U.t.value = t; U.k.value = clamp(u / 1.75 + 0.06); U.burst.value = out * out * 1.1; U.amp.value = band(t, 2) * (1 - out); U.rimA.value = 0.3; U.sweep.value = lerp(-6, 6, (t - B(11)) / 1.5); bg.material.uniforms.t.value = t; bg.material.uniforms.a.value = 0.75 * ss(0, 1.4, u) * (1 - out);
    const k = inOut((t - B(11.6)) / 1.0); x.rotation.y = lerp(-0.75, 0.22, outExp(u / 2.4)) + 0.12 * Math.sin(u * 0.9); x.position.x = lerp(0, -3.0, k);
    look(V(0.4 * Math.sin(u * 0.5), 0.1, lerp(4.4, 8.9, outExp(u / 1.5)) - 0.12 * u), V(0, 0, 0), 40, 0.02 * Math.sin(u));
  };
  scenes.end = s;
}

const shots = [[0, "mail"], [A(0), "kernel"], [A(16), "silence"], [B(0), "debian"], [B(2), "fedora"], [B(4), "arch"], [B(6), "kali"], [B(8), "end"]];
const looks = { mail: [0.24, 0, 0.35], kernel: [0.26, 0, 0.45], silence: [0.42, 0.1, 0.4], end: [0.16, 0.2, 0.4], kali: [0.45, 0.55, 0.35] };

// ---------- 2D layer ----------
const caps = [
  [A(1), A(2.9), "one file."], [A(3.2), A(5), "one kernel."], [A(5.2), A(7.6), "line by line."],
  [A(8.6), A(10.8), "the core of everything."], [A(11.4), A(15.7), "built by thousands of strangers."],
  [15.58, 16.75, "you use it every day."], [16.95, 18.3, "you just never see it."],
  [B(8.8), B(11), "“just a hobby.”"],
];
const status = [[A(0), A(8), "~/linux-6.8 $ find . -type f | xargs wc -l"], [A(8), A(11), "~ $ ls /boot/vmlinuz-6.8.0"], [A(11), A(16), "~/linux-6.8 $ git shortlog -sn --all"], [B(0), B(2), "~ $ sudo apt update && sudo apt upgrade"], [B(2), B(4), "~ $ sudo dnf upgrade --refresh"], [B(4), B(6), "~ $ sudo pacman -Syu"], [B(6), B(8), "~ $ sudo nmap -sV 127.0.0.1"]];
const tags = [[B(0), B(2), "debian", "since 1993", "#fff"], [B(2), B(4), "fedora", "since 2003", "#fff"], [B(4), B(6), "i use arch, btw.", "since 2002", "#221a00"], [B(6), B(8), "kali", "since 2013", "#dfe8ff"]];
const facts = [[A(12), "3 billion+", "android devices", 0.075, 0.24], [A(12.5), "500 / 500", "of the top supercomputers", 0.735, 0.2], [A(13), "ingenuity", "a helicopter on mars", 0.76, 0.66], [A(13.5), "most web servers", "including your favourite site", 0.06, 0.62]];
const boot = ["Linux version 6.8.0 (gcc 13.2.0) #1 SMP PREEMPT_DYNAMIC", "Command line: BOOT_IMAGE=/boot/vmlinuz-6.8.0 root=/dev/sda1 ro quiet", "x86/fpu: Supporting XSAVE feature 0x001: 'x87 floating point registers'", "BIOS-provided physical RAM map:", "NX (Execute Disable) protection: active", "tsc: Detected 2400.000 MHz processor", "Kernel/User page tables isolation: enabled", "SLUB: HWalign=64, Order=0-3, MinObjects=0, CPUs=8, Nodes=1", "rcu: Preemptible hierarchical RCU implementation.", "Console: colour dummy device 80x25", "Mount-cache hash table entries: 32768", "smp: Bringing up secondary CPUs ...", "smp: Brought up 1 node, 8 CPUs", "devtmpfs: initialized", "NET: Registered PF_NETLINK/PF_ROUTE protocol family", "PCI: Using configuration type 1 for base access", "SCSI subsystem initialized", "usbcore: registered new interface driver usbfs", "clocksource: Switched to clocksource tsc", "TCP: Hash tables configured", "io scheduler mq-deadline registered", "EXT4-fs (sda1): mounted filesystem", "Run /sbin/init as init process", "systemd[1]: Reached target multi-user.target"];
const fmt = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
function text2d(t) {
  const x = octx, S = W / 1920; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); x.scale(S, S); x.textBaseline = "middle"; x.shadowBlur = 0;
  const glow = (c, b) => { x.shadowColor = c; x.shadowBlur = b * S; };
  for (const [a, b, s] of caps) {
    if (t < a || t > b) continue; x.font = "46px Mono"; x.textAlign = "left"; const ws = s.split(" "), sp = x.measureText(" ").width, wd = ws.map((w) => x.measureText(w).width); let px = 960 - (wd.reduce((p, c) => p + c, 0) + sp * (ws.length - 1)) / 2; glow("rgba(0,0,0,.95)", 18);
    ws.forEach((w, i) => { const k = outExp((t - a - i * 0.11) / 0.3); x.globalAlpha = k * (1 - ss(b - 0.16, b, t)); x.fillStyle = "#fff"; for (let r = 0; r < 3; r++) x.fillText(w, px, 905 + 14 * (1 - k)); px += wd[i] + sp; }); x.globalAlpha = 1; x.shadowBlur = 0;
  }
  for (const [a, b, s] of status) { if (t < a || t >= b) continue; x.font = "24px Mono"; x.textAlign = "left"; const n = Math.floor((t - a) * 70); const dark = a === B(4); x.fillStyle = dark ? "rgba(40,30,0,.8)" : "rgba(255,255,255,.72)"; x.fillText(s.slice(0, n) + ((t * 3.17) % 1 < 0.5 ? "▌" : ""), 70, 1012); }
  // line counter
  if (t >= A(0.5) && t < A(7.8)) {
    const K = [[A(0.5), 1], [A(1), 1], [A(2), 10239], [A(3), 10239], [A(4), 176250], [A(4.8), 176250], [A(7), 38237493], [99, 38237493]]; let i = 0; while (t >= K[i + 1][0]) i++; const k = ss(0, 1, (t - K[i][0]) / (K[i + 1][0] - K[i][0])), n = Math.exp(lerp(Math.log(K[i][1]), Math.log(K[i + 1][1]), k)), lab = t < A(1.95) ? "line of code" : t < A(3) ? "lines  /  linux 0.01, 1991" : t >= A(3.95) && t < A(4.8) ? "lines  /  linux 1.0, 1994" : t >= A(6.95) ? "lines  /  linux 6.8, 2024" : "lines of code";
    x.globalAlpha = outExp((t - A(0.5)) / 0.4) * (1 - ss(A(7.55), A(7.8), t)); x.textAlign = "center"; { const g = x.createRadialGradient(960, 190, 20, 960, 190, 330); g.addColorStop(0, 'rgba(0,0,0,.82)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(300, -400, 1320, 1000); } glow("rgba(0,0,0,.9)", 30); x.font = "124px Mono"; x.fillStyle = "#fff6ec"; for (let r = 0; r < 2; r++) x.fillText(fmt(n), 960, 170); x.font = "30px Mono"; x.fillStyle = ORANGE; for (let r = 0; r < 2; r++) x.fillText(lab, 960, 262); x.globalAlpha = 1; x.shadowBlur = 0;
  }
  // boot log
  if (t >= A(8) && t < A(11.2)) { x.font = "19px Mono"; x.textAlign = "left"; const n = (t - A(8)) * 15; x.globalAlpha = 0.5 * (1 - ss(A(10.8), A(11.2), t)); for (let i = 0; i < Math.min(boot.length, n); i++) { const y = 70 + i * 27; if (y > 740) break; x.fillStyle = ORANGE; x.fillText(`[    ${(i * 0.0837 + rnd(i) * 0.03).toFixed(6)}]`, 70, y); x.fillStyle = "#e9e2d8"; x.fillText(boot[i].slice(0, Math.max(0, (n - i) * 60)), 250, y); } x.globalAlpha = 1; }
  // facts around the core
  for (const [a, h, d, fx, fy] of facts) { if (t < a || t > A(16)) continue; const k = outExp((t - a) / 0.35), X = fx * 1920, Y = fy * 1080; x.globalAlpha = k * (1 - ss(A(15.6), A(15.95), t)); x.textAlign = "left"; glow("rgba(0,0,0,.95)", 16); x.fillStyle = ORANGE; x.fillRect(X, Y - 26, 5, 84 * k); x.font = "42px Mono"; x.fillStyle = "#fff"; for (let r = 0; r < 2; r++) x.fillText(h, X + 24, Y); x.font = "25px Mono"; x.fillStyle = "#e6d9cb"; for (let r = 0; r < 2; r++) x.fillText(d, X + 24, Y + 44); x.globalAlpha = 1; x.shadowBlur = 0; }
  // command typed in the silence; Enter lands on the drop
  if (t >= 17.9 && t < B(0)) { const s = "$ ./install-freedom.sh", a = 18.05, n = Math.floor(clamp((t - a) / 1.25) * (s.length - 2) + 2.001); x.font = "58px Mono"; x.textAlign = "left"; const w = x.measureText(s).width, X = 960 - w / 2; glow("rgba(0,0,0,.95)", 24); x.fillStyle = "#fff"; for (let r = 0; r < 3; r++) x.fillText(s.slice(0, n), X, 905); x.shadowBlur = 0; const cx = X + x.measureText(s.slice(0, n)).width; if (n < s.length || (t * 3.2) % 1 < 0.6) { x.fillStyle = ORANGE; x.fillRect(cx + 6, 874, 30, 62); } }
  for (const [a, b, n, d, c] of tags) { if (t < a || t >= b) continue; x.textAlign = "right"; x.fillStyle = c; const k = outExp((t - a - 0.15) / 0.35), k2 = outExp((t - a - 0.3) / 0.35); x.globalAlpha = k; x.font = "44px Mono"; x.fillText(n, 1850 + 40 * (1 - k), 962); x.globalAlpha = k2 * 0.85; x.font = "26px Mono"; x.fillText(d, 1850 + 40 * (1 - k2), 1012); x.globalAlpha = 1; }
  // final title: typed, and it stays after the penguin is gone
  if (t >= B(12)) { const s = "linux", n = Math.floor(clamp((t - B(12)) / 0.45) * 5 + 0.001), slide = inOut((t - B(14.2)) / 0.8); x.font = "190px Mono"; x.textAlign = "left"; const w = x.measureText("linux_").width, X = lerp(960, 960 - w / 2, slide); glow("rgba(255,140,70,.55)", 40); x.fillStyle = "#fff4e6"; x.fillText(s.slice(0, n), X, 500); x.shadowBlur = 0; if ((t * 1.586) % 1 < 0.55 || n < 5) { x.fillStyle = ORANGE; x.fillRect(X + x.measureText(s.slice(0, n)).width + 12, 566, 96, 16); }
    ["free.", "open.", "yours."].forEach((w, i) => { const k = outExp((t - B(12.9) - i * BEAT / 2) / 0.35); x.font = "42px Mono"; x.fillStyle = "#e6d9cb"; x.globalAlpha = k; x.fillText(w, X + 8 + i * 172, 660 + 14 * (1 - k)); }); x.globalAlpha = 1; }
  overlayTex.needsUpdate = true;
}

const Final = {
  uniforms: { tDiffuse: { value: null }, tText: { value: null }, hit: { value: 0 }, seed: { value: 0 }, vig: { value: 0.3 }, fade: { value: 1 }, flash: { value: 0 }, dof: { value: 0 } },
  vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader: `varying vec2 v;uniform sampler2D tDiffuse,tText;uniform float hit,seed,vig,fade,flash,dof;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+seed)*43758.5453);}
  void main(){vec2 d=v-.5;float r=dot(d*vec2(1.,.8),d);vec3 c=vec3(0.);float j=h(v);float bl=dof*smoothstep(.03,.26,r);
   for(int i=0;i<10;i++){float k=(float(i)+j)/10.,a=float(i)*2.4+j*6.28;vec2 o=d*(-hit*.12*k)+vec2(cos(a),sin(a)*1.78)*sqrt(k)*bl*.011;vec2 ca=d*(.0016+.010*hit+.004*dof)*r*5.;c+=vec3(texture2D(tDiffuse,v+o+ca).r,texture2D(tDiffuse,v+o).g,texture2D(tDiffuse,v+o-ca).b);}c/=10.;
   c*=1.-vig*smoothstep(.08,.42,r);vec4 t=texture2D(tText,v);float tr=texture2D(tText,v+d*.0016).r,tb=texture2D(tText,v-d*.0016).b;c=mix(c,vec3(tr,t.g,tb)/max(t.a,.001),t.a);c=mix(c,vec3(1.,.95,.88),flash);c+=(h(v*1.7+.3)-.5)*.045;gl_FragColor=vec4(c*fade,1.);}`,
};
window.init = async (w, h) => {
  W = w; H = h; const buf = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  for (const [n, d] of [["Anton", anton], ["Mono", mono]]) { const f = new FontFace(n, buf(d)); await f.load(); document.fonts.add(f); }
  font3d = new Font(antonJson); tuxP = new Float32Array(b64(tux.p).buffer); tuxC = b64(tux.c);
  renderer = new THREE.WebGLRenderer({ preserveDrawingBuffer: true }); renderer.setSize(w, h, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NeutralToneMapping; document.body.appendChild(renderer.domElement);
  envTex = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  buildMail(); buildKernel(); buildSilence(); buildDistros(); buildEnd(); for (const s of [scenes.silence, scenes.end]) s.traverse((o) => { if (o.isPoints) o.material.uniforms.px.value = h / 60; });
  const o = document.createElement("canvas"); o.width = w; o.height = h; octx = o.getContext("2d"); overlayTex = new THREE.CanvasTexture(o); overlayTex.generateMipmaps = false; overlayTex.minFilter = THREE.LinearFilter; overlayTex.premultiplyAlpha = true;
  composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 })); renderPass = new RenderPass(scenes.mail, cam); bloom = new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), 0.3, 0.6, 0.8); finalPass = new ShaderPass(Final); finalPass.uniforms.tText.value = overlayTex; [renderPass, bloom, new OutputPass(), finalPass].forEach((p) => composer.addPass(p));
};
window.renderAt = (t) => {
  let i = 0; while (i + 1 < shots.length && t >= shots[i + 1][0] - 1e-4) i++; const [t0, name] = shots[i], s = scenes[name], U = finalPass.uniforms; s.update(t); renderPass.scene = s;
  const [bs, bt, vg] = looks[name] || [0.05, 1, 0.22]; bloom.strength = bs; bloom.threshold = bt; U.vig.value = vg; U.seed.value = (t * 60) % 17; let hit = i && name !== "silence" ? Math.exp(-(t - t0) * 10) : 0;
  if (i >= 3 && i <= 6) hit = Math.max(hit, t - t0 > BEAT ? 0.5 * Math.exp(-(t - t0 - BEAT) * 11) : 0); if (name === "mail") hit = clamp((t - 4.45) / 0.39) ** 2; for (const q of [A(8), A(11)]) if (t >= q - 1e-4) hit = Math.max(hit, 0.7 * Math.exp(-(t - q) * 9)); if (name === "silence") hit = clamp((t - 19.3) / 0.37) ** 2;
  U.hit.value = hit; U.flash.value = name === "mail" ? ss(4.7, 4.84, t) : t - A(0) >= 0 && t < A(1) ? Math.exp(-(t - A(0)) * 11) : 0; U.dof.value = { mail: 0.8, kernel: 0.75, silence: 0.3, end: 0.3 }[name] || 0.12;
  U.fade.value = ss(0, 0.12, t) * (1 - ss(29.35, 29.75, t)) * (name === "silence" ? ss(0, 0.12, t - t0) : 1) * (name === "kernel" ? 1 - ss(A(15.75), A(16), t) : 1); text2d(t); composer.render();
};
