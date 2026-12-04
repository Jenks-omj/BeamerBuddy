// Local server for parity capture: serves the repo over http://localhost:8765 and accepts
// POST /parity-save/<dir>/<file>.json to write a snapshot under the repo (dir limited to known folders).
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize, dirname } from 'node:path';

const ROOT = process.cwd();
const ALLOWED = ['tests/parity/golden', 'tests/parity/fixtures/golden', 'build/parity', 'build/parity-fixtures'];
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.dae': 'model/vnd.collada+xml',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

createServer(async (req, res) => {
  try {
    const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (req.method === 'POST' && url.startsWith('/parity-save/')) {
      const rel = normalize(url.slice('/parity-save/'.length));
      if (!ALLOWED.includes(dirname(rel)) || !rel.endsWith('.json')) {
        res.writeHead(403).end('dir not allowed');
        return;
      }
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const body = Buffer.concat(chunks).toString('utf8'); // join bytes first: a chunk can end mid-character
      JSON.parse(body);
      await mkdir(join(ROOT, dirname(rel)), { recursive: true });
      await writeFile(join(ROOT, rel), body);
      res.writeHead(200).end('ok');
      return;
    }
    const p = normalize(join(ROOT, url === '/' ? 'index.html' : url));
    if (!p.startsWith(ROOT)) {
      res.writeHead(403).end();
      return;
    }
    const data = await readFile(p);
    res
      .writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' })
      .end(data);
  } catch (e) {
    res.writeHead(404).end(String(e.message));
  }
}).listen(8765, '127.0.0.1', () => console.log('parity server on http://localhost:8765'));
