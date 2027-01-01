// Pre-render check: music, fonts, sections, cues, transitions, forbidden APIs.
import {existsSync, readdirSync, readFileSync, statSync} from 'node:fs';
import path from 'node:path';
import * as music from './lib/music.mjs';
import {config} from '../src/data/configuration.js';
const src = (p) => readFileSync(p, 'utf8');
let bad = 0;
const ok = (c, m, extra = '') => { if (!c) bad++; console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c ? '' : ' ' + extra}`); };
try { await music.assertMusic(); ok(true, `music: ${config.music.file}`); } catch (e) { ok(false, 'music', e.message); }
const {sections, totalFrames, transitions} = await import('../src/data/timeline.js');
const {lyrics} = await import('../src/data/lyrics.js');
const sum = config.sections.reduce((a, s) => a + s.seconds, 0);
ok(config.video.durationInSeconds <= 60, 'duration <= 60 s');
ok(Math.abs(sum - config.video.durationInSeconds) < 0.05, 'sections fill the film', `${sum}s vs ${config.video.durationInSeconds}s`);
for (const m of src('src/lib/fonts.js').matchAll(/'([a-z-]+-latin-\d+-normal)'/g)) ok(existsSync(`public/fonts/${m[1]}.woff2`), `font ${m[1]}`);
ok(existsSync(`public/${config.fonts.mesh}`), 'mesh font');
const ids = new Set();
for (const c of lyrics) {
  const n = `cue ${c.id ?? c.text}`;
  if (ids.has(c.id)) ok(false, n, 'duplicate id'); ids.add(c.id);
  if (!(c.end > c.start && c.start >= 0 && c.end <= totalFrames)) ok(false, n, `bad range ${c.start}-${c.end}`);
}
const {lines} = await import('../src/data/lyrics.js');
// the flight plan must hand the sung frames through untouched, or words would show before they are sung
const {flightPlan} = await import('../src/lib/flight.js');
const probe = [{id: 'a', text: 'ONE TWO', start: 10, end: 40, sung: [10, 25]}];
ok(flightPlan(probe).list[0].sung?.[1] === 25, 'flight plan keeps word times');
const {transcript} = await import('../src/data/transcript.js');
const norm = (x) => x.toUpperCase().replace(/[^A-Z' ]/g, '').trim();
for (const l of lines) {
  const want = transcript[l.text] ?? '', mine = lyrics.filter((c) => c.line === l.id).sort((a, b) => a.start - b.start);
  const n = want.split(/\s+/).filter(Boolean).length, shown = mine.map((c) => c.text).join(' ');
  ok(n === l.t.length, `line ${l.id}: one time per word`, `${n} words, ${l.t.length} times`);
  ok(norm(shown) === norm(want), `line ${l.id}: shown text equals transcript`, `"${shown}" vs "${want}"`);
  ok(l.t.every((v, i) => !i || v > l.t[i - 1]), `line ${l.id}: times ascend`);
  ok(mine.every((c) => c.at.every((v) => v >= c.start && v < c.end)), `line ${l.id}: every word enters while its image is up`);
}
ok(new Set(lines.map((l) => l.text)).size === transcript.length, 'every transcript line is used');
ok(lyrics.length > 0, `${lyrics.length} text cues`);
ok(transitions.every((t) => t.at > 0 && t.at * config.video.fps < totalFrames), `${transitions.length} transitions, ${new Set(transitions.map((t) => t.preset)).size} presets`);
const walk = (d) => readdirSync(d).flatMap((f) => { const p = path.join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
for (const f of walk('src').filter((f) => /\.jsx?$/.test(f))) {
  const t = src(f).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')
    .split('\n').filter((l) => !l.includes('continueRender(')).join('\n'); // waiting for paint under delayRender is fine
  const hit = t.match(/Math\.random|Date\.now|setTimeout|setInterval|requestAnimationFrame/);
  if (hit) ok(false, f, `non-deterministic: ${hit[0]}`);
}
console.log(bad ? `\n${bad} problem(s)` : `\nAll good. ${sections.length} sections, ${totalFrames} frames.`);
process.exit(bad ? 1 : 0);
