// Turkey Run — the entry's hand-in program (Node 22, standard library only).
//
// What it does: copies this repository's game/ and screenshots/ into the
// output directory and writes output/dossier.json with buildDossier from
// the vendored make.fun library, so the scorer can check the entry exactly
// as it was handed in. It is deterministic: the same repository always
// produces the same output bytes, which is what the grader requires (it
// runs this program twice and compares the two runs byte for byte).
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts   (outside the grader)
//   node main.ts                          (inside the grader: /output)

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps are the gate's own numbers: the dossier text cap shapes the
// bytes, the rest make this program refuse exactly where the scorer would
// (too many screenshots, one over 256 KiB, game/ over its file/byte caps).
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });

const shotsDir = join(outDir, 'screenshots');
mkdirSync(shotsDir, { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), shotsDir, { recursive: true });
}

writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, DOSSIER_CAPS));
console.log(`turkey-run-game-01 entry written to ${outDir}`);
