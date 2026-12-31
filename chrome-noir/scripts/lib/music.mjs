import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {config} from '../../src/data/configuration.js';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const ANALYSIS = path.join(ROOT, 'src/audio/analysis.json');

/** Non-throwing state of the configured music: {ok, errors[], warnings[], file}. */
export const inspectMusic = () => {
  const name = config.music.file;
  const errors = [], warnings = [];
  if (!name) return {ok: true, errors, warnings: ['config.music.file is empty: the film renders without sound.'], file: null};
  const file = path.join(ROOT, 'public', name);
  if (!fs.existsSync(file)) {
    errors.push(
      `Music file not found: public/${name}\n` +
      '  The song is never committed (copyright), so a fresh checkout does not have it.\n' +
      `  1. Copy your song to public/${name}, or set music.file in src/data/configuration.js\n` +
      '  2. Run: npm run analyze\n' +
      "  To render without sound on purpose, set music.file to ''.");
  } else {
    let a = null;
    try { a = JSON.parse(fs.readFileSync(ANALYSIS, 'utf8')); } catch { /* reported below */ }
    if (!a?.energy?.length) warnings.push('src/audio/analysis.json is empty: run `npm run analyze`.');
    else if (a.file !== name || a.bytes !== fs.statSync(file).size) warnings.push(`analysis.json was made from another file (${a.file}): run \`npm run analyze\`.`);
  }
  return {ok: !errors.length, errors, warnings, file};
};

/** Throws with instructions when the configured song is missing; prints warnings; returns its absolute path. */
export const assertMusic = () => {
  const r = inspectMusic();
  r.warnings.forEach((w) => console.warn(`[music] ${w}`));
  if (!r.ok) throw new Error(r.errors.join('\n'));
  return r.file;
};
