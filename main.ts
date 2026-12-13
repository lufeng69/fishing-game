// Lantern Cove — the hand-in program (Node 22, standard library
// only). It stages the game for the grader: copies game/ and
// screenshots/ from beside this file to /output and writes
// /output/dossier.json with the make.fun library. Outside the
// grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// With --serve it stages first, then serves the staged game on
// http://127.0.0.1:8080 so a desktop browser can play it.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const args = process.argv.slice(2);
const serve = args.includes('--serve');
const port = Number(process.env.PORT ?? 8080);

function stage() {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
  const caps: DossierCaps = {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  };
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: dossier refused: ${err.message}`);
      console.error('main.ts: counts — ' + describeOutput(out));
      process.exitCode = 1;
      return false;
    }
    throw err;
  }
  console.log(`main.ts: staged ${describeOutput(out)}`);
  return true;
}

function describeOutput(dir: string): string {
  const countFiles = (d: string): number => {
    let n = 0;
    for (const e of readdirSync(d, { withFileTypes: true })) {
      n += e.isDirectory() ? countFiles(join(d, e.name)) : 1;
    }
    return n;
  };
  const gameFiles = existsSync(join(dir, 'game')) ? countFiles(join(dir, 'game')) : 0;
  const shots = existsSync(join(dir, 'screenshots'))
    ? readdirSync(join(dir, 'screenshots')).filter((f) => !f.startsWith('.')).length : 0;
  const dossier = existsSync(join(dir, 'dossier.json')) ? statSync(join(dir, 'dossier.json')).size : 0;
  return `${gameFiles} game files, ${shots} screenshots, dossier.json ${dossier} bytes`;
}

function serveStaged() {
  const root = resolve(out);
  const mime: Record<string, string> = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
  };
  const server = createServer((req, res) => {
    const raw = decodeURIComponent((req.url ?? '/').split('?')[0]);
    if (raw === '/') {
      res.writeHead(302, { location: '/game/' });
      res.end();
      return;
    }
    const target = resolve(root, '.' + normalize(raw).replace(/^(\.\.[/\\])+/, ''));
    if (!target.startsWith(root + sep) && target !== root) {
      res.writeHead(403);
      res.end('forbidden');
      return;
    }
    // A directory request serves its index.html (resolve() strips
    // the trailing slash, so endsWith(sep) cannot be trusted here).
    const file = existsSync(target) && statSync(target).isDirectory()
      ? join(target, 'index.html') : target;
    if (!existsSync(file) || !statSync(file).isFile()) {
      res.writeHead(404);
      res.end('not found');
      return;
    }
    res.writeHead(200, { 'content-type': mime[extname(file)] ?? 'application/octet-stream' });
    import('node:fs').then(({ createReadStream }) => createReadStream(file).pipe(res));
  });
  server.listen(port, '127.0.0.1', () => {
    console.log(`main.ts: serving staged game at http://127.0.0.1:${port}/`);
  });
}

if (!stage() && !serve) process.exit(1);
if (serve) serveStaged();
