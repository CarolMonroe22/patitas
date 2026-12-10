import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';

const root = resolve(process.env.SERVE_DIST ? 'dist' : '.');
const port = Number(process.env.PORT || 5173);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json' };
createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const file = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    if (file.split('/').some(segment => segment.startsWith('.')) || !/^(index\.html|src\/|favicon\.svg$|hero-pets\.svg$)/.test(file)) {
      res.writeHead(404); res.end('No encontrado'); return;
    }
    let target = resolve(root, file);
    if (!target.startsWith(root + sep)) { res.writeHead(403); res.end(); return; }
    try { await stat(target); } catch { target = resolve(root, 'public', file); }
    const body = await readFile(target);
    res.writeHead(200, { 'Content-Type': types[extname(target)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    res.end(body);
  } catch { res.writeHead(404); res.end('No encontrado'); }
}).listen(port, '127.0.0.1', () => console.log(`Patitas lista en http://localhost:${port}`));
