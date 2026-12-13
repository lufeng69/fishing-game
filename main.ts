// LANTERN COVE hand-in program.
//
// Run with Node 22 and nothing installed: every import below is a
// Node built-in, plus the make.fun dossier writer vendored beside
// this file. The job is staging, not playing: copy the playable
// game and its screenshots into the output directory the grader
// reads (/output, or MAKEFUN_OUTPUT_DIR when set for a local run),
// then let buildDossier describe what was staged.
//
//   node main.ts           stage once and exit
//   node main.ts --serve   stage, then serve the game locally
//
// Staging is deterministic: same repository in, same bytes out,
// run after run. Nothing here reads the clock or rolls dice.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DossierError, buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const wantServe = process.argv.slice(2).includes('--serve');
const servePort = Number(process.env.PORT ?? 8080);

// The caps the fishing bounty grades against. The dossier writer
// refuses anything larger, and a refusal here exits non-zero so a
// broken stage never looks like a good one.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function countFiles(dir: string): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    total += entry.isDirectory() ? countFiles(join(dir, entry.name)) : 1;
  }
  return total;
}

function summarise(dir: string): string {
  const gameDir = join(dir, 'game');
  const shotDir = join(dir, 'screenshots');
  const gameFiles = existsSync(gameDir) ? countFiles(gameDir) : 0;
  const shotCount = existsSync(shotDir)
    ? readdirSync(shotDir).filter((name) => !name.startsWith('.')).length
    : 0;
  const dossierPath = join(dir, 'dossier.json');
  const dossierBytes = existsSync(dossierPath) ? statSync(dossierPath).size : 0;
  return `${gameFiles} game files, ${shotCount} screenshots, dossier.json ${dossierBytes} bytes`;
}

function stage(): boolean {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  const shotsHere = join(repoRoot, 'screenshots');
  if (existsSync(shotsHere)) {
    cpSync(shotsHere, join(outputDir, 'screenshots'), { recursive: true });
  }
  try {
    writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, CAPS));
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: dossier refused: ${err.message}`);
      console.error(`main.ts: staged so far — ${summarise(outputDir)}`);
      process.exitCode = 1;
      return false;
    }
    throw err;
  }
  console.log(`main.ts: staged ${summarise(outputDir)}`);
  return true;
}

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};

function serveStaged(): void {
  const root = resolve(outputDir);
  const server = createServer((req, res) => {
    const rawPath = decodeURIComponent((req.url ?? '/').split('?')[0]);
    if (rawPath === '/') {
      res.writeHead(302, { location: '/game/' });
      res.end();
      return;
    }
    // Resolve inside the staged tree and refuse anything that
    // climbs out of it; a directory request means its index.html.
    const target = resolve(root, '.' + normalize(rawPath).replace(/^(\\.\\.[/\\\\])+/, ''));
    if (target !== root && !target.startsWith(root + sep)) {
      res.writeHead(403);
      res.end('forbidden');
      return;
    }
    const file = existsSync(target) && statSync(target).isDirectory()
      ? join(target, 'index.html')
      : target;
    if (!existsSync(file) || !statSync(file).isFile()) {
      res.writeHead(404);
      res.end('not found');
      return;
    }
    res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
    import('node:fs').then(({ createReadStream }) => createReadStream(file).pipe(res));
  });
  server.listen(servePort, '127.0.0.1', () => {
    console.log(`main.ts: serving staged game at http://127.0.0.1:${servePort}/`);
  });
}

const stagedOk = stage();
if (!stagedOk && !wantServe) process.exit(1);
if (wantServe) serveStaged();
