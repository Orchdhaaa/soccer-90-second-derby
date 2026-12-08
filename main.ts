// main.ts — the entrypoint for best-soccer-game-20261207-1600 (Node 22, stdlib only).
//
// Copies game/ and screenshots/ from this repository into the output directory
// (MAKEFUN_OUTPUT_DIR, or /output as the grader runs it) and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts.
// Deterministic: both grader runs write the same bytes.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const gameSrc = join(repoRoot, 'game');
const shotsSrc = join(repoRoot, 'screenshots');
if (!existsSync(gameSrc)) throw new Error('main.ts: game/ not found in ' + repoRoot);
if (!existsSync(shotsSrc)) throw new Error('main.ts: screenshots/ not found in ' + repoRoot);

// Never remove outDir itself: on the grader /output is a mount point and
// rmSync on it throws EBUSY (exit 1). Clear its contents instead.
mkdirSync(outDir, { recursive: true });
for (const entry of readdirSync(outDir)) {
  rmSync(join(outDir, entry), { recursive: true, force: true });
}
cpSync(gameSrc, join(outDir, 'game'), { recursive: true });
cpSync(shotsSrc, join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
const shotCount = readdirSync(join(outDir, 'screenshots')).filter((f) => !f.startsWith('.')).length;
console.log('wrote ' + outDir + '/dossier.json (' + dossier.length + ' bytes, ' + shotCount + ' screenshots)');
