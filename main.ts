// Hand-in for TILT — Balance the Island, a make.fun "Make Minecraft (with a twist!)" entry.
//
// What gets submitted is the static game folder next to this file: game/index.html plus the ES
// modules in game/src, with three.js vendored under game/vendor. There is no build step and the
// page fetches nothing from the network. To play it locally, run `node serve.ts` and open
// http://localhost:8080; to take the four stills, run `node tools/shoot.mjs`.
//
// This program copies game/ and screenshots/ into the output directory and writes the dossier the
// judge reads, using make.fun's vendored buildDossier. Its caps mirror the grader's: four stills of
// at most 256 KiB each, under 1000 files and 48 MiB of game data, and no dossier path over 1000
// bytes. The first screenshot by filename is the cover, which is why the stills start at 1-play.jpg.
//
// Locally, MAKEFUN_OUTPUT_DIR replaces the grader's /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The dossier's limits, kept in one place so the numbers can be checked against the kit's gate.
const DOSSIER_LIMITS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outputDir, { recursive: true });

// game/ is copied whole: index.html, src/, vendor/ and nothing else.
const gameOut = join(outputDir, 'game');
mkdirSync(gameOut, { recursive: true });

function copyTree(from: string, to: string): number {
  let copied = 0;
  for (const entry of readdirSync(from, { withFileTypes: true })) {
    const source = join(from, entry.name);
    const target = join(to, entry.name);
    if (entry.isDirectory()) {
      mkdirSync(target, { recursive: true });
      copied += copyTree(source, target);
    } else if (entry.isFile()) {
      copyFileSync(source, target);
      copied += 1;
    }
  }
  return copied;
}

const gameFiles = copyTree(join(root, 'game'), gameOut);

// Screenshots are flat files beside this script; the first by name becomes the cover.
const shotsOut = join(outputDir, 'screenshots');
mkdirSync(shotsOut, { recursive: true });
let shotFiles = 0;
const shotsDir = join(root, 'screenshots');
if (existsSync(shotsDir)) {
  for (const entry of readdirSync(shotsDir, { withFileTypes: true })) {
    if (entry.isFile()) {
      copyFileSync(join(shotsDir, entry.name), join(shotsOut, entry.name));
      shotFiles += 1;
    }
  }
}

const dossier = buildDossier(outputDir, DOSSIER_LIMITS);
writeFileSync(join(outputDir, 'dossier.json'), dossier);

console.log(`TILT: ${gameFiles} game files and ${shotFiles} screenshot(s) copied to ${outputDir}`);
