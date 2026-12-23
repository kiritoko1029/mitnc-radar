import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MonitorService, handleApiRequest } from './server/monitor.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(ROOT, 'dist');

function argValue(name) {
  const index = process.argv.indexOf(name);
  if (index !== -1 && process.argv[index + 1]) return process.argv[index + 1];
  const inline = process.argv.find((arg) => arg.startsWith(`${name}=`));
  return inline ? inline.slice(name.length + 1) : null;
}

const port = Number(argValue('--port') || process.env.PORT || 3000);
const host = argValue('--host') || process.env.HOST || '0.0.0.0';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

const service = new MonitorService();
await service.start();

const server = http.createServer(async (req, res) => {
  const handled = await handleApiRequest(service, req, res);
  if (handled) return;

  try {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    let pathname = decodeURIComponent(url.pathname);
    if (pathname === '/') pathname = '/index.html';
    const resolved = path.resolve(DIST, `.${pathname}`);
    if (!resolved.startsWith(DIST)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    let file = resolved;
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      if (path.extname(pathname)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      file = path.join(DIST, 'index.html');
    }
    if (!fs.existsSync(file)) {
      res.writeHead(404);
      res.end('请先运行 npm run build 生成 dist/');
      return;
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': path.basename(file) === 'index.html' ? 'no-cache' : 'public, max-age=3600',
    });
    fs.createReadStream(file).pipe(res);
  } catch (error) {
    res.writeHead(500);
    res.end(error.message || 'Internal error');
  }
});

server.listen(port, host, () => {
  console.log(`MITNC Radar 已启动：http://${host === '0.0.0.0' ? 'localhost' : host}:${port}`);
  console.log(`自动整点扫描：${service.settings.scheduleEnabled ? '开启' : '关闭'}，下次 ${service.schedule.nextRunAt}`);
});

function shutdown() {
  service.dispose();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 2000).unref();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
