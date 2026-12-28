// A small WebSocket server (RFC 6455) on top of Node's http server: the handshake, masked text frames, ping and pong, close. Nothing else, no dependencies.
import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';

const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11', MAX = 1 << 16;

export class Sock extends EventEmitter {
  constructor(socket) {
    super(); this.s = socket; this.buf = Buffer.alloc(0); this.parts = []; this.open = true; this.sent = 0;
    socket.setNoDelay(true); socket.on('data', d => this.feed(d)); socket.on('close', () => { this.open = false; this.emit('close'); }); socket.on('error', () => socket.destroy());
  }
  feed(d) {
    this.buf = this.buf.length ? Buffer.concat([this.buf, d]) : d; if (this.buf.length > MAX * 2) return this.close(1009);
    for (;;) { const f = this.frame(); if (!f) break; this.take(f); if (!this.open) break; }
  }
  // one frame off the front of the buffer, or null when it is not all here yet
  frame() {
    const b = this.buf; if (b.length < 2) return null; const fin = (b[0] & 0x80) !== 0, op = b[0] & 0x0f, masked = (b[1] & 0x80) !== 0; let len = b[1] & 0x7f, off = 2;
    if (len === 126) { if (b.length < 4) return null; len = b.readUInt16BE(2); off = 4; } else if (len === 127) { if (b.length < 10) return null; const big = b.readBigUInt64BE(2); if (big > BigInt(MAX)) { this.close(1009); return null; } len = Number(big); off = 10; }
    if (len > MAX) { this.close(1009); return null; }
    let mask = null; if (masked) { if (b.length < off + 4) return null; mask = b.subarray(off, off + 4); off += 4; }
    if (b.length < off + len) return null; const payload = Buffer.from(b.subarray(off, off + len)); if (mask) for (let i = 0; i < len; i++) payload[i] ^= mask[i & 3];
    this.buf = b.subarray(off + len); return { fin, op, payload };
  }
  take({ fin, op, payload }) {
    if (op === 8) return this.close(1000);
    if (op === 9) return this.raw(10, payload);
    if (op === 10 || op === 2) return;
    if (op === 1 || op === 0) { this.parts.push(payload); if (!fin) { if (this.parts.reduce((n, p) => n + p.length, 0) > MAX) this.close(1009); return; } const text = Buffer.concat(this.parts).toString('utf8'); this.parts = []; this.emit('message', text); return; }
    this.close(1002);
  }
  raw(op, payload) {
    if (!this.open || this.s.destroyed) return; const n = payload.length, h = n < 126 ? Buffer.from([0x80 | op, n]) : n < 65536 ? Buffer.from([0x80 | op, 126, n >> 8, n & 255]) : Buffer.concat([Buffer.from([0x80 | op, 127]), (() => { const x = Buffer.alloc(8); x.writeBigUInt64BE(BigInt(n)); return x; })()]);
    this.s.write(Buffer.concat([h, payload])); this.sent += n;
  }
  send(text) { this.raw(1, Buffer.from(String(text), 'utf8')); }
  ping() { this.raw(9, Buffer.alloc(0)); }
  close(code = 1000) {
    if (!this.open) return; this.open = false; try { this.raw.call({ open: true, s: this.s, sent: 0 }, 8, Buffer.from([code >> 8, code & 255])); } catch {}
    this.s.end(); const t = setTimeout(() => this.s.destroy(), 500); t.unref(); this.emit('close');
  }
}

// upgrades requests on one path of an http server into Socks and hands each to onOpen(sock, req)
export function attach(server, route, onOpen) {
  server.on('upgrade', (req, socket, head) => {
    const key = req.headers['sec-websocket-key'], path = (req.url || '').split('?')[0];
    if (path !== route || String(req.headers.upgrade || '').toLowerCase() !== 'websocket' || !key) { socket.write('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n'); socket.destroy(); return; }
    const accept = crypto.createHash('sha1').update(key + GUID).digest('base64');
    socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
    const s = new Sock(socket); onOpen(s, req); if (head && head.length) s.feed(head);
  });
}
