// TILT — Balance the Island: the make.fun hand-in program (Node 22+, standard library only).
//
// The game itself is the static folder beside this file: game/index.html, its ES modules under
// game/src/, the vendored three.js build in game/vendor/ and nothing else. It needs no build step
// and makes no network request; `node serve.ts` puts it on http://localhost:8080 to play.
//
// Handing it in copies game/ and screenshots/ into the output directory and writes the dossier the
// judge reads, using make.fun's vendored library. Four screenshots at most, a quarter of a megabyte
// each, and the first by name is the cover. Outside the grader's container, MAKEFUN_OUTPUT_DIR
// stands in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });

const shots = join(here, 'screenshots');
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(shots)) cpSync(shots, join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes, while the rest
// refuse an entry the scorer would refuse anyway — more than four screenshots, a screenshot over
// 256 KiB, over 993 files or 48 MiB of game files, or a game path over 1000 bytes.
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);
