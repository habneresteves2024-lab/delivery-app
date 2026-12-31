// node render.mjs still 1080 out.png t1 t2 ...   |   node render.mjs range W fps start end dir
import { createRequire } from "module"; import fs from "fs"; const require = createRequire("/"); 
let pw; for (const p of ["playwright", "/opt/node22/lib/node_modules/playwright", "/usr/local/lib/node_modules/playwright"]) { try { pw = require(p); break; } catch {} }
const [mode, w, ...a] = process.argv.slice(2), W = +w, H = Math.round(W * 9 / 16);
const b = await pw.chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const pg = await b.newPage(); pg.on("console", (m) => { if (m.type() === "error") console.log("ERR", m.text().slice(0, 600)); }); pg.on("pageerror", (e) => console.log("PAGE", e.stack.slice(0, 600)));
await pg.setContent("<body></body>"); await pg.addScriptTag({ path: new URL("bundle.js", import.meta.url).pathname }); await pg.evaluate(([w, h]) => init(w, h), [W, H]);
const shot = async (t, f) => { const d = await pg.evaluate((t) => { renderAt(t); return document.querySelector("canvas").toDataURL("image/jpeg", 0.96); }, t); fs.writeFileSync(f, Buffer.from(d.split(",")[1], "base64")); };
if (mode === "still") { const [dir, ...ts] = a; fs.mkdirSync(dir, { recursive: true }); for (const t of ts) { const s = Date.now(); await shot(+t, `${dir}/${(+t).toFixed(2).padStart(5, "0")}.jpg`); console.log(t, Date.now() - s, "ms"); } }
else { const [fps, s, e, dir] = [+a[0], +a[1], +a[2], a[3]]; fs.mkdirSync(dir, { recursive: true }); for (let i = s; i < e; i++) { const f = `${dir}/${String(i).padStart(5, "0")}.jpg`; if (!fs.existsSync(f)) await shot(i / fps, f); } }
await b.close();
