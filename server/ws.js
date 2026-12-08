// Minimal RFC 6455 WebSocket server (text frames, ping/pong, close). No dependencies.
const crypto = require('crypto');
const {EventEmitter} = require('events');
const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const MAX = 64 * 1024;

class Socket extends EventEmitter {
  constructor(sock) {
    super(); this.sock = sock; this.buf = Buffer.alloc(0); this.frag = null; this.open = true; this.alive = true;
    sock.on('data', d => { this.buf = Buffer.concat([this.buf, d]); try { this.parse(); } catch (e) { this.close(1002); } });
    sock.on('close', () => this.end()); sock.on('error', () => this.end());
  }
  parse() {
    for (;;) {
      const b = this.buf; if (b.length < 2) return;
      const fin = b[0] & 0x80, op = b[0] & 0x0f, masked = b[1] & 0x80; let len = b[1] & 0x7f, off = 2;
      if (len === 126) { if (b.length < 4) return; len = b.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (b.length < 10) return; len = Number(b.readBigUInt64BE(2)); off = 10; }
      if (len > MAX) { this.close(1009); return; }
      if (!masked) { this.close(1002); return; }
      if (b.length < off + 4 + len) return;
      const mask = b.subarray(off, off + 4), data = Buffer.from(b.subarray(off + 4, off + 4 + len));
      for (let i = 0; i < data.length; i++) data[i] ^= mask[i & 3];
      this.buf = b.subarray(off + 4 + len);
      if (op === 8) { this.close(1000); return; }
      if (op === 9) { this.frame(10, data); continue; }
      if (op === 10) { this.alive = true; continue; }
      if (op === 1 || op === 0) {
        this.frag = op === 1 ? data : Buffer.concat([this.frag || Buffer.alloc(0), data]);
        if (this.frag.length > MAX) { this.close(1009); return; }
        if (fin) { const msg = this.frag.toString('utf8'); this.frag = null; this.emit('message', msg); }
      }
    }
  }
  frame(op, data) {
    if (!this.open) return;
    const len = data.length; let head;
    if (len < 126) head = Buffer.from([0x80 | op, len]);
    else if (len < 65536) { head = Buffer.alloc(4); head[0] = 0x80 | op; head[1] = 126; head.writeUInt16BE(len, 2); }
    else { head = Buffer.alloc(10); head[0] = 0x80 | op; head[1] = 127; head.writeBigUInt64BE(BigInt(len), 2); }
    this.sock.write(Buffer.concat([head, data]));
  }
  send(text) { this.frame(1, Buffer.from(text, 'utf8')); }
  ping() { this.frame(9, Buffer.alloc(0)); }
  close(code = 1000) { if (!this.open) return; const d = Buffer.alloc(2); d.writeUInt16BE(code); this.frame(8, d); this.sock.end(); this.end(); }
  end() { if (!this.open) return; this.open = false; this.sock.destroy(); this.emit('close'); }
}

function attach(server, path, onConnection) {
  const all = new Set();
  server.on('upgrade', (req, sock) => {
    const key = req.headers['sec-websocket-key'];
    if (!req.url.startsWith(path) || !key || (req.headers.upgrade || '').toLowerCase() !== 'websocket') { sock.destroy(); return; }
    const accept = crypto.createHash('sha1').update(key + GUID).digest('base64');
    sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
    sock.setNoDelay(true);
    const ws = new Socket(sock); all.add(ws); ws.on('close', () => all.delete(ws));
    onConnection(ws, req);
  });
  // heartbeat: drop sockets that stop answering pings
  setInterval(() => { for (const ws of all) { if (!ws.alive) { ws.end(); continue; } ws.alive = false; ws.ping(); } }, 25000).unref();
}

module.exports = {attach};
