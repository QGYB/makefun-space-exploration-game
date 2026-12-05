
import { cpSync, lstatSync, mkdirSync, openSync, closeSync, readSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const project = fileURLToPath(new URL('.', import.meta.url));
const destination = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const limits = {
  text_max_bytes: 160 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
} satisfies DossierCaps;

function refusalReport(root: string, error: Error): string {
  const details: string[] = [];
  function listing(path: string) {
    try {
      return readdirSync(join(root, path), { withFileTypes: true });
    } catch {
      details.push(path + ' cannot be read');
      return [];
    }
  }

  let entries = 0;
  let bytes = 0;
  function inspect(path: string) {
    for (const entry of listing(path)) {
      const relative = path + '/' + entry.name;
      entries++;
      if (Buffer.byteLength(relative.slice(5)) > limits.game_path_max_bytes) details.push(relative + ' exceeds the path cap');
      if (entry.isDirectory()) inspect(relative);
      else if (entry.isFile()) bytes += lstatSync(join(root, relative)).size;
      else details.push(relative + ' is a link or special file');
    }
  }
  inspect('game');
  if (entries > limits.game_max_files) details.push('game/ contains ' + entries + ' entries, cap ' + limits.game_max_files);
  if (bytes > limits.game_max_bytes) details.push('game/ contains ' + bytes + ' bytes, cap ' + limits.game_max_bytes);
  try {
    const index = lstatSync(join(root, 'game/index.html'));
    if (!index.isFile() || index.size > 1024 * 1024) details.push('game/index.html must be a plain file at most 1 MiB');
  } catch {
    details.push('game/index.html is missing');
  }
  const shots = listing('screenshots').filter(entry => !entry.name.startsWith('.'));
  if (shots.length < 3 || shots.length > limits.screenshots.max) details.push('screenshots/ needs three or four images');
  for (const shot of shots) {
    const label = 'screenshots/' + shot.name;
    if (!shot.isFile() || !/^[a-z0-9_][a-z0-9_.-]{0,127}$/i.test(shot.name)) {
      details.push(label + ' must be a plain file with a valid screenshot name');
      continue;
    }
    const path = join(root, label);
    const size = lstatSync(path).size;
    if (size > limits.screenshots.max_bytes) details.push(label + ' is ' + size + ' bytes, cap ' + limits.screenshots.max_bytes);
    const header = Buffer.alloc(8);
    const image = openSync(path, 'r');
    try {
      readSync(image, header);
    } finally {
      closeSync(image);
    }
    if (header.readUIntBE(0, 3) !== 0xffd8ff && header.toString('hex') !== '89504e470d0a1a0a') {
      details.push(label + ' must be a PNG or JPEG');
    }
  }
  return ['Dossier refused — ' + error.message, ...details.map(detail => '  ' + detail)].join('\n');
}

try {
  mkdirSync(destination, { recursive: true });
  for (const folder of ['game', 'screenshots']) {
    cpSync(join(project, folder), join(destination, folder), { recursive: true, verbatimSymlinks: true });
  }
  const dossier = buildDossier(destination, limits);
  if (Buffer.byteLength(dossier) > 1.5 * 1024 * 1024) throw new Error('Dossier exceeds 1.5 MiB');
  writeFileSync(join(destination, 'dossier.json'), dossier);
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error(refusalReport(destination, error));
  process.exitCode = 1;
}
