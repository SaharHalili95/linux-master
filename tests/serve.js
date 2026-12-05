// Static server for Lighthouse that gzips like GitHub Pages does, so scores match production.
const http = require('http');
const http2 = require('http2');
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const port = Number(process.argv[2] || 8790);
// GitHub Pages serves HTTP/2. Over HTTP/1.1, Lighthouse simulates six connections per host, so the first screen's
// files queue in waves and every wave adds the runner's noisy server time: scores swung 0.80-0.94 in CI while the
// live site scores 0.99. --h2 serves HTTP/2 over TLS with a throwaway certificate for localhost.
const h2 = process.argv.includes('--h2');
function throwawayCertificate() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'serve-tls-')), key = path.join(dir, 'key.pem'), cert = path.join(dir, 'cert.pem');
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', key, '-out', cert, '-days', '1', '-subj', '/CN=localhost', '-addext', 'subjectAltName=DNS:localhost,IP:127.0.0.1'], { stdio: 'ignore' });
  const pair = { key: fs.readFileSync(key), cert: fs.readFileSync(cert) };
  fs.rmSync(dir, { recursive: true });
  return pair;
}
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
// Like GitHub Pages, files are compressed once, not on every request: on a slow machine compressing per request
// shows up as server time, and Lighthouse counts it against the page.
const packed = new Map();
const compressible = type => /^text\/|javascript|json|svg|manifest/.test(type);
function load(file) {
  const at = fs.statSync(file).mtimeMs, hit = packed.get(file);
  if (hit && hit.at === at) return hit;
  const body = fs.readFileSync(file), type = types[path.extname(file)] || 'application/octet-stream';
  const entry = { at, type, body, gz: compressible(type) ? zlib.gzipSync(body, { level: 9 }) : null };
  packed.set(file, entry);
  return entry;
}
for (const name of fs.readdirSync(root)) { const f = path.join(root, name); if (fs.statSync(f).isFile() && compressible(types[path.extname(f)] || '')) load(f); }

function serve(req, res) {
  const name = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.join(root, path.normalize(name).replace(/^(\.\.[/\\])+/, ''), name.endsWith('/') ? 'index.html' : '');
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  const { type, body, gz } = load(file);
  const gzip = gz && /gzip/.test(req.headers['accept-encoding'] || '');
  res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'max-age=600', ...(gzip ? { 'Content-Encoding': 'gzip' } : {}) });
  res.end(gzip ? gz : body);
}
if (h2) http2.createSecureServer({ ...throwawayCertificate(), allowHTTP1: true }, serve).listen(port, () => console.log(`Serving HTTPS on ${port}`));
else http.createServer(serve).listen(port, () => console.log(`Serving HTTP on ${port}`));
