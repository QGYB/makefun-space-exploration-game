import { cpSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const caps = {
  text_max_bytes: 160 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
} satisfies DossierCaps;

function refusalReport(dir: string, original: Error): string {
  const notes = new Set<string>();
  let entries = 0;
  let bytes = 0;
  const check = (label: string, actual: number, limit: number, unit = 'bytes') => {
    if (actual > limit) notes.add(`${label}: ${actual} ${unit} exceeds ${limit}`);
  };
  function list(path: string): string[] {
    try {
      if (lstatSync(join(dir, path)).isDirectory()) return readdirSync(join(dir, path)).sort();
    } catch {
      // Include unreadable directories in the report and keep checking other paths.
    }
    notes.add(`${path}/ must be a readable directory`);
    return [];
  }
  function inspectGame(relative: string) {
    for (const name of list(join('game', relative))) {
      const child = relative ? `${relative}/${name}` : name;
      const path = `game/${child}`;
      entries++;
      check(path + ' path', Buffer.byteLength(child), caps.game_path_max_bytes);
      const stat = lstatSync(join(dir, path));
      if (stat.isDirectory()) inspectGame(child);
      else if (stat.isFile()) bytes += stat.size;
      else notes.add(`${path} must be a plain file or directory`);
    }
  }
  try {
    inspectGame('');
    check('game/', entries, caps.game_max_files, 'entries');
    check('game/', bytes, caps.game_max_bytes);
    const index = list('game').includes('index.html') && lstatSync(join(dir, 'game', 'index.html'));
    if (!index || !index.isFile()) notes.add('game/index.html must be a plain file');
    else check('game/index.html', index.size, INDEX_HTML_MAX_BYTES);

    const images = list('screenshots').filter((name) => !name.startsWith('.'));
    if (images.length < 3) notes.add('screenshots/ must hold at least 3 images');
    check('screenshots/', images.length, caps.screenshots.max, 'entries');
    for (const name of images) {
      const path = `screenshots/${name}`;
      const stat = lstatSync(join(dir, path));
      if (!stat.isFile()) {
        notes.add(`${path} must be a plain file`);
        continue;
      }
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) notes.add(`${path} has an invalid name`);
      check(path, stat.size, caps.screenshots.max_bytes);
      if (stat.size <= caps.screenshots.max_bytes) {
        const header = readFileSync(join(dir, path)).subarray(0, 8).toString('hex');
        if (header !== '89504e470d0a1a0a' && !header.startsWith('ffd8ff')) notes.add(`${path} must be PNG or JPEG`);
      }
    }
  } catch (error) {
    notes.add(`Could not finish checking the copied files: ${String(error)}`);
  }
  return ['main.ts: dossier refused', ...notes, original.message].join('\n');
}

mkdirSync(output, { recursive: true });
for (const directory of ['game', 'screenshots']) {
  cpSync(join(root, directory), join(output, directory), { recursive: true });
}
try {
  const dossier = buildDossier(output, caps);
  if (dossier.byteLength > 1536 * 1024) throw new Error(`Dossier exceeds 1.5 MiB (${dossier.byteLength} bytes)`);
  writeFileSync(join(output, 'dossier.json'), dossier);
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error(refusalReport(output, error));
  process.exitCode = 1;
}
