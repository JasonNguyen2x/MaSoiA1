// Ma Sói A1 server: serves the web client and runs game rooms over WebSocket (/ws). No dependencies.
// Run: node server/index.js   (env PORT, default 8080; HOST, default 0.0.0.0 so classmates on the LAN can join)
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const {attach} = require('./ws');
const {Room} = require('./game');
const turn = require('./turn');

const PORT = +process.env.PORT || 8080, HOST = process.env.HOST || '0.0.0.0';
const ROOT = path.join(__dirname, '..');
const STATIC = {'/': 'client/index.html'};
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav'};

const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url === '/api/turn') return turn.handle(req, res);
  if (url === '/health') { res.writeHead(200, {'Content-Type': 'application/json'}); return res.end(JSON.stringify({ok: true, rooms: rooms.size})); }
  const rel = STATIC[url] || url.replace(/^\/+/, '');
  if (!/^(client|shared)\//.test(rel)) { res.writeHead(404); return res.end('not found'); }
  const file = path.join(ROOT, rel);
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, {'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache'});
    res.end(buf);
  });
});

const rooms = new Map();
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const newCode = () => { let c; do { c = Array.from({length: 4}, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join(''); } while (rooms.has(c)); return c; };

attach(server, '/ws', ws => {
  let room = null, me = null;
  const send = o => ws.send(JSON.stringify(o));
  let bucket = 30; const refill = setInterval(() => { bucket = Math.min(30, bucket + 10); }, 1000);
  ws.on('message', raw => {
    if (--bucket < 0) return;                       // simple flood guard
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m.t !== 'string') return;
    if (!me) {
      if (m.t === 'create') { room = new Room(newCode(), r => rooms.delete(r.code)); rooms.set(room.code, room); const r = room.join(m.name, ws); me = r.p; return; }
      if (m.t === 'join' || m.t === 'resume') {
        const r = rooms.get(String(m.code || '').toUpperCase());
        if (!r) return send({t: 'error', code: 'noroom'});
        if (m.t === 'resume' && m.token) { const p = r.resume(String(m.token), ws); if (p) { room = r; me = p; return; } if (!m.name) return send({t: 'error', code: 'expired'}); }
        const res = r.join(m.name, ws); if (res.err) return send({t: 'error', code: res.err});
        room = r; me = res.p; return;
      }
      return;
    }
    room.handle(me, m);
  });
  ws.on('close', () => { clearInterval(refill); if (room && me && me.ws === ws) room.leave(me, false); });
});

server.on('error', e => {
  if (e.code === 'EADDRINUSE') console.error(`Cổng ${PORT} đang bị chương trình khác dùng (có thể là một server Ma Sói A1 khác đang chạy).\nTắt chương trình đó, hoặc chạy cổng khác:  $env:PORT=3000; node server/index.js`);
  else console.error(e);
  process.exit(1);
});
server.listen(PORT, HOST, () => {
  console.log(`Ma Sói A1 server: http://localhost:${PORT}`);
  for (const list of Object.values(os.networkInterfaces())) for (const a of list || []) if (a.family === 'IPv4' && !a.internal) console.log(`  LAN: http://${a.address}:${PORT}`);
});
