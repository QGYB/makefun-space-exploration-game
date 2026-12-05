import { cpSync, lstatSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const home = fileURLToPath(new URL('.', import.meta.url));
const output = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function stat(path: string) {
  return lstatSync(join(home, path), { throwIfNoEntry: false });
}

function missingInputs() {
  const reasons: string[] = [];
  if (!stat('game')?.isDirectory()) reasons.push('game/ is missing or is not a directory');
  else if (!stat('game/index.html')?.isFile()) reasons.push('game/index.html is missing or is not a regular file');
  if (!stat('screenshots')?.isDirectory()) reasons.push('screenshots/ is missing or is not a directory');
  else {
    const images = readdirSync(join(home, 'screenshots'), { withFileTypes: true })
      .filter(entry => !entry.name.startsWith('.'));
    if (images.length < 3) reasons.push(`screenshots/ holds ${images.length} images (at least 3 required)`);
    for (const image of images) {
      if (!image.isFile()) reasons.push(`screenshots/${image.name} must be a regular image file`);
    }
  }
  return reasons;
}

function refuse(reasons: string[]) {
  console.error(`main.ts: no dossier.json written: buildDossier refuses this entry (${reasons.length} ${reasons.length === 1 ? 'reason' : 'reasons'}):\n${reasons.map(reason => '  - ' + reason).join('\n')}`);
  process.exitCode = 1;
}

function handIn() {
  const reasons = missingInputs();
  if (reasons.length) return refuse(reasons);
  for (const name of ['game', 'screenshots']) {
    const source = resolve(home, name);
    const destination = resolve(output, name);
    if (destination === source || output === source || output.startsWith(source + sep) || source.startsWith(destination + sep)) {
      return refuse(['MAKEFUN_OUTPUT_DIR overlaps an input directory']);
    }
  }
  try {
    const dossier = buildDossier(home, caps);
    if (Buffer.byteLength(dossier) > 1572864) return refuse(['dossier.json exceeds 1.5 MiB']);
    mkdirSync(output, { recursive: true });
    for (const name of ['game', 'screenshots']) {
      const destination = join(output, name);
      // Replace generated directories so removed source files cannot persist between builds.
      rmSync(destination, { recursive: true, force: true });
      cpSync(join(home, name), destination, { recursive: true, verbatimSymlinks: true });
    }
    writeFileSync(join(output, 'dossier.json'), dossier);
  } catch (error) {
    refuse([error instanceof Error ? error.message : String(error)]);
  }
}

handIn();
