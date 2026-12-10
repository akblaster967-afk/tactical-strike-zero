const http = require('http');
const fs = require('fs');
const path = require('path');
const root = __dirname;
const rooms = new Map();
const port = Number(process.env.PORT || 8080);
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
const send = (res, status, body, type = 'application/json') => { res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' }); res.end(body); };
const body = (req) => new Promise((resolve) => { let data = ''; req.on('data', (chunk) => data += chunk); req.on('end', () => resolve(data)); });
const room = (id) => rooms.get(id);
const publicOrigin = (req) => {
  if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL.replace(/\/$/, '');
  const forwardedProtocol = req.headers['x-forwarded-proto'];
  const protocol = Array.isArray(forwardedProtocol) ? forwardedProtocol[0] : forwardedProtocol?.split(',')[0] || 'http';
  return `${protocol}://${req.headers.host}`;
};

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const match = url.pathname.match(/^\/api\/room\/([a-z0-9-]+)\/(frame|input)$/);
  if (url.pathname === '/healthz') return send(res, 200, JSON.stringify({ status: 'ok' }));
  if (url.pathname === '/api/new' && req.method === 'POST') {
    const id = Math.random().toString(36).slice(2, 8);
    rooms.set(id, { frame: '', inputs: [], updated: Date.now() });
    return send(res, 200, JSON.stringify({ id, remoteUrl: `${publicOrigin(req)}/remote.html?room=${id}` }));
  }
  if (match) {
    const [, id, action] = match; const state = room(id);
    if (!state) return send(res, 404, JSON.stringify({ error: 'Pairing session expired. Scan the current QR code again.' }));
    if (action === 'frame' && req.method === 'POST') { state.frame = await body(req); state.updated = Date.now(); return send(res, 204, ''); }
    if (action === 'frame') return send(res, 200, state.frame || '', 'text/plain; charset=utf-8');
    if (action === 'input' && req.method === 'POST') { state.inputs.push(JSON.parse(await body(req) || '{}')); return send(res, 204, ''); }
    if (action === 'input') { const inputs = state.inputs.splice(0); return send(res, 200, JSON.stringify(inputs)); }
  }
  const file = path.resolve(root, url.pathname === '/' ? 'index.html' : `.${url.pathname}`);
  if (!file.startsWith(root)) return send(res, 403, 'Forbidden', 'text/plain');
  fs.readFile(file, (error, data) => error ? send(res, 404, 'Not found', 'text/plain') : send(res, 200, data, mime[path.extname(file)] || 'application/octet-stream'));
}).listen(port, '0.0.0.0', () => console.log(`Operation Zero server listening on port ${port}`));
