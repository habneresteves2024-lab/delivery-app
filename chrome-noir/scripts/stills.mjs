// node scripts/stills.mjs <composition> <frames: 0,30,60 | a-b:step> [outDir=out/stills/<comp>] [scale=0.5]
// Bundles once, renders many stills, writes a contact sheet sheet.jpg. DEMO=<name> bundles ONLY src/demos/<name>.demo.jsx (isolated from everything else).
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition, openBrowser} from '@remotion/renderer';
import {existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import os from 'node:os';
const [comp = 'ChromeNoir', spec = '0', dir = `out/stills/${comp}`, scale = '0.5'] = process.argv.slice(2);
const frames = spec.split(',').flatMap((s) => {
  const m = s.match(/^(\d+)-(\d+):(\d+)$/);
  if (!m) return [Number(s)];
  const r = []; for (let f = +m[1]; f <= +m[2]; f += +m[3]) r.push(f); return r;
});
const local = '/opt/pw-browsers/chromium_headless_shell';
const browserExecutable = process.env.REMOTION_BROWSER ?? (existsSync(local) ? local : null);
const chromiumOptions = {gl: process.env.REMOTION_GL ?? 'swangle'};
const outDir = mkdtempSync(path.join(os.tmpdir(), 'cn-bundle-'));
let code = 0;
let entry = 'src/index.js';
if (process.env.DEMO) {
  entry = `src/demos/.entry-${process.env.DEMO}.jsx`;
  writeFileSync(entry, `import React from 'react';
import {registerRoot, Composition} from 'remotion';
import '../styles/global.css';
import '../lib/fonts.js';
import {config} from '../data/configuration.js';
import {demos} from './${process.env.DEMO}.demo.jsx';
const v = {width: config.video.width, height: config.video.height, fps: config.video.fps};
registerRoot(() => <>{demos.map((d) => <Composition key={d.id} id={'demo-' + d.id} component={d.component} durationInFrames={d.durationInFrames} {...v} />)}</>);
`);
}
try {
  const serveUrl = await bundle({entryPoint: path.resolve(entry), outDir, enableCaching: false});
  const browser = await openBrowser('chrome', {logLevel: 'error', browserExecutable, chromiumOptions});
  const log = ({type, text}) => { if (type === 'error') console.log('[browser]', text); };
  const composition = await selectComposition({serveUrl, id: comp, puppeteerInstance: browser, browserExecutable, chromiumOptions, onBrowserLog: log});
  mkdirSync(dir, {recursive: true});
  const files = [];
  for (const f of frames) {
    const output = path.join(dir, `f${String(f).padStart(4, '0')}.jpg`);
    const t = Date.now();
    await renderStill({serveUrl, composition, frame: f, output, imageFormat: 'jpeg', jpegQuality: 88, scale: +scale, overwrite: true, puppeteerInstance: browser, browserExecutable, chromiumOptions, onBrowserLog: log, timeoutInMilliseconds: 120000});
    console.log(output, `${Date.now() - t}ms`); files.push(output);
  }
  await browser.close({silent: true});
  if (files.length > 1) {
    const cols = Math.min(4, Math.ceil(Math.sqrt(files.length))), rows = Math.ceil(files.length / cols);
    const args = files.flatMap((f) => ['-i', f]);
    const scaled = files.map((_, i) => `[${i}:v]scale=480:270[s${i}]`).join(';');
    const layout = files.map((_, i) => `${(i % cols) * 484}_${Math.floor(i / cols) * 274}`).join('|');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args, '-filter_complex', `${scaled};${files.map((_, i) => `[s${i}]`).join('')}xstack=inputs=${files.length}:layout=${layout}:fill=0x333333`, '-frames:v', '1', path.join(dir, 'sheet.jpg')]);
    console.log('sheet:', path.join(dir, 'sheet.jpg'), `${cols}x${rows}`);
  }
} catch (e) { console.error(e); code = 1; } finally { rmSync(outDir, {recursive: true, force: true}); }
process.exit(code);
