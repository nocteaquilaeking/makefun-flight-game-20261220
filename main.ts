// EMBER CANYON POST — make.fun hand-in (Node 22, standard library only).
// The game is the static site under game/ (index.html + ES modules, no build step,
// no network): a dawn desert-canyon mail biplane with 14 contracts, 4 airframes,
// 21 refits, 4 dust fronts, thermal surfing, 7-part damage, a fuel + payload
// planner, graded mesa-strip landings and 24 feats. This program copies game/ and
// screenshots/ beside it to MAKEFUN_OUTPUT_DIR (or /output in the grader) and
// writes dossier.json there with the vendored make.fun library.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally: serve game/ with any static server and open index.html;
//               ?shot=cover|hangar|dustfront|debrief renders the screenshot scenes.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps for this competition: dossier text budget, at most 4
// screenshots of 256 KiB, and the game tree limits.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('EMBER CANYON POST: game/, screenshots/ and dossier.json written to', out);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(refusalHints(out, caps));
  process.exitCode = 1;
}

/**
 * When buildDossier refuses, name the likely culprits with their measured sizes
 * so a local run shows exactly what to trim: screenshot count/bytes and the
 * game tree's file count and total bytes, each against its cap.
 */
function refusalHints(dir: string, caps: DossierCaps): string {
  const lines: string[] = [];
  const shotsDir = join(dir, 'screenshots');
  if (existsSync(shotsDir)) {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    lines.push(`screenshots: ${shots.length} file(s), cap ${caps.screenshots?.max ?? 4}`);
    for (const name of shots) {
      const bytes = statSync(join(shotsDir, name)).size;
      const over = bytes > (caps.screenshots?.max_bytes ?? 262144) ? '  <-- over cap' : '';
      lines.push(`  screenshots/${name}: ${bytes} bytes${over}`);
    }
  } else {
    lines.push('screenshots/: missing (the first by name is the cover)');
  }
  let files = 0;
  let bytes = 0;
  const walk = (d: string): void => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (e.isDirectory()) walk(join(d, e.name));
      else if (e.isFile()) { files++; bytes += statSync(join(d, e.name)).size; }
    }
  };
  const gameDir = join(dir, 'game');
  if (existsSync(gameDir)) {
    walk(gameDir);
    lines.push(`game/: ${files} file(s) (cap ${caps.game_max_files}), ${bytes} bytes (cap ${caps.game_max_bytes})`);
    if (!existsSync(join(gameDir, 'index.html'))) lines.push('game/index.html: missing');
  } else {
    lines.push('game/: missing');
  }
  return lines.join('\n');
}
