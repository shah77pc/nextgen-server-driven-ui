import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
import { loadEffects, effectCount, sceneMessage, frame, next, handleTap } from './director.js';

const PORT = process.env.PORT ? Number(process.env.PORT) : 8080;
const HOST = process.env.HOST || '127.0.0.1';
const FRAME_MS = process.env.FRAME_MS ? Number(process.env.FRAME_MS) : 700;

const clients = new Set();

function allowedOrigin(origin) {
  if (!origin) return true; // Native clients do not send an Origin header.
  try {
    const url = new URL(origin);
    return (url.protocol === 'http:' || url.protocol === 'https:') &&
      ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  } catch {
    return false;
  }
}

function broadcast(msg) {
  if (!msg) return;
  const data = JSON.stringify(msg);
  for (const ws of clients) {
    if (ws.readyState === ws.OPEN) ws.send(data);
  }
}

// HTTP control plane. POST /push broadcasts a message live; POST /next advances.
const http = createServer((req, res) => {
  if (!allowedOrigin(req.headers.origin)) {
    res.writeHead(403);
    return res.end('forbidden origin');
  }
  if (req.method === 'POST' && req.url === '/next') {
    broadcast(next());
    res.writeHead(200, { 'content-type': 'application/json' });
    return res.end(JSON.stringify({ ok: true }));
  }
  if (req.method === 'POST' && req.url === '/push') {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      let msg;
      try { msg = JSON.parse(body || '{}'); } catch { res.writeHead(400); return res.end('bad json'); }
      if (!msg.t) msg = { t: 'patch', components: [msg] };
      broadcast(msg);
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ ok: true, clients: clients.size }));
    });
    return;
  }
  res.writeHead(200);
  res.end('nextgen control plane. POST /push, POST /next');
});

const wss = new WebSocketServer({ server: http, verifyClient: ({ origin }) => allowedOrigin(origin) });

wss.on('connection', (ws) => {
  clients.add(ws);
  ws.send(JSON.stringify(sceneMessage())); // pure receiver: gets current scene
  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch { return; }
    if (msg.t === 'tap' && typeof msg.id === 'string') broadcast(handleTap(msg.id));
  });
  ws.on('close', () => clients.delete(ws));
  ws.on('error', () => clients.delete(ws));
});

// Animation clock: the backend drives every frame.
setInterval(() => {
  if (clients.size > 0) broadcast(frame());
}, FRAME_MS);

const ids = await loadEffects();
http.listen(PORT, HOST, () => {
  console.log(`nextgen backend: ws://${HOST}:${http.address().port}  control: /push /next`);
  console.log(`loaded ${effectCount()} effect(s): ${ids.join(', ') || '(none)'}`);
});
