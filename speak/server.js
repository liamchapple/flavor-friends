// Static server for Speak Papa, the Flavor Friends pronunciation game.
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const ROOT = path.join(__dirname, 'public'), PORT = process.env.PORT || 8080;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json',
  '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json'
};
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  let p = decodeURIComponent(u.pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.normalize(path.join(ROOT, p));
  if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (e, buf) => {
    if (e) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('Not found'); }
    const ext = path.extname(f), type = TYPES[ext] || 'application/octet-stream';
    const headers = { 'content-type': type, 'cache-control': /\.(html|js|json)$/.test(f) ? 'no-cache' : 'public, max-age=86400' };
    if (/\.(html|js|css|json|svg)$/.test(f) && /gzip/.test(req.headers['accept-encoding'] || '')) {
      headers['content-encoding'] = 'gzip'; res.writeHead(200, headers); return res.end(zlib.gzipSync(buf));
    }
    res.writeHead(200, headers); res.end(buf);
  });
}).listen(PORT, () => console.log('Speak Papa on ' + PORT));
