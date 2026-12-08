// Harbor Lights FC: a best-soccer-game-20261207-1600 entry (Node 22, standard library only).
// The game is this directory's game/ folder — plain static files a desktop browser loads
// offline (game/index.html and its ES modules, no library and no network request) — and this
// program hands it in: it copies game/ and screenshots/ from beside this file to /output and
// writes /output/dossier.json, the summary the judge reads, with the vendored make.fun
// library. Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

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

// The caps the kit's gate.json names for this bounty: the dossier text cap from the
// starter (163840 — the 1.5 MiB figure in kit.json is the whole-dossier cap, not the text
// cap), at most 4 screenshots of 256 KiB each, and the game caps the scorer enforces.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Every refusal buildDossier would make, computed from the copied output alone. */
function listRefusals(): string[] {
  const found: string[] = [];
  const shotsDir = join(out, 'screenshots');
  const shots = existsSync(shotsDir)
    ? readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort()
    : [];
  if (shots.length > (caps.screenshots?.max ?? 4)) {
    found.push(`dossier cap: screenshots.max: ${shots.length} files, max ${caps.screenshots?.max}`);
  }
  for (const name of shots) {
    const size = statSync(join(shotsDir, name)).size;
    if (size > (caps.screenshots?.max_bytes ?? 262144)) {
      found.push(`dossier cap: screenshots.max_bytes: screenshots/${name} is ${size} bytes, max ${caps.screenshots?.max_bytes}`);
    }
  }
  let files = 0;
  let bytes = 0;
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) { files += 1; walk(path); }
      else if (entry.isFile()) {
        files += 1;
        bytes += statSync(path).size;
        const rel = path.slice(join(out, 'game').length + 1);
        if (new TextEncoder().encode(rel).length > (caps.game_path_max_bytes ?? 1000)) {
          found.push(`dossier cap: game_path_max_bytes: game/${rel} is over ${caps.game_path_max_bytes} bytes`);
        }
      }
    }
  };
  walk(join(out, 'game'));
  if (files > (caps.game_max_files ?? 993)) {
    found.push(`dossier cap: game_max_files: ${files} entries, max ${caps.game_max_files}`);
  }
  if (bytes > (caps.game_max_bytes ?? 50331648)) {
    found.push(`dossier cap: game_max_bytes: ${bytes} bytes, max ${caps.game_max_bytes}`);
  }
  return found;
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  const shotNames = existsSync(join(out, 'screenshots'))
    ? readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.')).sort()
    : [];
  const gameEntries = readdirSync(join(out, 'game'), { recursive: true }).length;
  console.log(`handed in: game/ (${gameEntries} entries), screenshots/ (${shotNames.join(', ')}), dossier.json`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; print every one, each with the cap it is
  // over, and exit 1. The grader keeps a run's output from you, so a local run (above)
  // is where you read this before you submit.
  const refusals = listRefusals();
  console.error(`dossier: ${err.message}`);
  for (const refusal of refusals) console.error(refusal);
  process.exitCode = 1;
}
