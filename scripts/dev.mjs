// `npm run dev`: compiles Tailwind whenever a file changes and serves the site.
// Pages must be opened through a server because browsers block JavaScript modules on file://.
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const port = Number(process.env.PORT ?? 3000);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

const server = createServer(async (request, response) => {
  const send = async (status, file) => {
    const body = await readFile(file);
    response.writeHead(status, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' });
    response.end(body);
  };
  try {
    const { pathname } = new URL(request.url, 'http://localhost');
    const file = join(root, decodeURIComponent(pathname === '/' ? '/index.html' : pathname));
    // Only serve site files: nothing outside the project, and no hidden files.
    if (!file.startsWith(root + sep) || pathname.includes('/.') || !(extname(file) in types)) throw new Error('Not allowed');
    await send(200, file);
  } catch {
    await send(404, join(root, '404.html'));
  }
});

server.on('error', (error) => {
  console.error(error.code === 'EADDRINUSE' ? `Port ${port} is busy. Try: PORT=3001 npm run dev` : error.message);
  process.exit(1);
});

// 127.0.0.1: only this computer can open the site.
server.listen(port, '127.0.0.1', () => {
  console.log(`\n  SpyCoders is running at http://localhost:${port}\n`);
  const cli = join(root, 'node_modules/@tailwindcss/cli/dist/index.mjs');
  spawn(process.execPath, [cli, '-i', 'css/input.css', '-o', 'css/styles.css', '--minify', '--watch=always'], { cwd: root, stdio: ['ignore', 'inherit', 'inherit'] });
});
