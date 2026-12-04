// WORDLOOM — the hand-in program (Node 22, standard library only).
//
// The game is plain static files under game/ (game/index.html plus its ES
// modules, no libraries, no network requests), and this program hands it
// in: it copies game/ and screenshots/ from beside this file into the
// output directory and writes /output/dossier.json, the summary the judge
// reads, using the vendored make.fun dossier library.
//
// Run it locally the same way the grader runs it in its container:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

// The repository root is the directory holding this file — derived from
// the module URL, never from the working directory, so the program hands
// in this repository wherever it is launched from.
const repoRoot = fileURLToPath(new URL('./', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The dossier caps are the scorer's own: the text budget shapes the
// dossier bytes, and the rest refuse an entry the scorer would refuse
// (too many screenshots or one too large; a game/ tree too big or with a
// path too long).
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outDir, { recursive: true });

// Pre-flight: refuse early, in plain words, when the entry is missing its
// page or its pictures — before copying anything, so a local run fails
// fast instead of handing the grader a half-built output directory.
const indexPath = join(repoRoot, 'game', 'index.html');
if (!existsSync(indexPath) || !statSync(indexPath).isFile()) {
  console.error('wordloom: game/index.html is missing — the entry has no page to open.');
  process.exit(1);
}
const shotsDir = join(repoRoot, 'screenshots');
const shots = existsSync(shotsDir)
  ? readdirSync(shotsDir).filter((n) => !n.startsWith('.') && /\.(png|jpe?g)$/i.test(n)).sort()
  : [];
if (shots.length < 3 || shots.length > 4) {
  console.error(`wordloom: screenshots/ holds ${shots.length} images — the entry needs 3 or 4.`);
  process.exit(1);
}

cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(outDir, caps);
  const dossierPath = join(outDir, 'dossier.json');
  writeFileSync(dossierPath, dossier);
  const gameFiles = countFiles(join(outDir, 'game'));
  console.log(`wordloom: handed in ${gameFiles} game files, ${shots.length} screenshots (${shots.join(', ')}), dossier ${dossier.length} bytes -> ${dossierPath}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('wordloom: no dossier.json written: ' + err.message);
  process.exitCode = 1;
}

// How many plain files the handed-in game/ tree holds, for the summary.
function countFiles(dir) {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) total += countFiles(path);
    else if (entry.isFile()) total += 1;
  }
  return total;
}
