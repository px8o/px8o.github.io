import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve, extname} from 'node:path';
import {pages} from './site.mjs';
const root = resolve('.');
const types = {
  '.html': 'text/html; charset=utf-8', '.avif': 'image/avif', '.svg': 'image/svg+xml',
  '.css': 'text/css', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8'
};
const files = new Set([...pages.map(page => page.path + 'index.html'),
  '/class-a/index.html', '/.well-known/security.txt', '/robots.txt', '/sitemap.xml']);
createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const path = pathname.endsWith('/') ? pathname + 'index.html' : pathname;
    const file = resolve(root, '.' + path);
    if (!files.has(path) && !file.startsWith(root + '/assets/')) throw Error('not public');
    const bytes = await readFile(file);
    res.writeHead(200, {'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store'});
    res.end(bytes);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
}).listen(4173, '127.0.0.1', () => console.log('Preview: http://127.0.0.1:4173'));
