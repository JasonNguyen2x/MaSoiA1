// ICE servers (STUN + TURN) for in-game voice. TURN relays audio when a direct path is impossible:
// 4G carrier NAT, school/office networks that block UDP (TURN over TCP/TLS on port 443 gets through).
// Secrets stay on the server; browsers only ever get short-lived credentials.
//
// Providers, picked by environment variables:
//   Cloudflare Realtime TURN:  CF_TURN_KEY_ID + CF_TURN_KEY_TOKEN   (1,000 GB/month free, shared with SFU)
//   Self-hosted coturn (use-auth-secret / static-auth-secret):  TURN_URLS (comma list) + TURN_SECRET
//   Neither: STUN only (works on most home Wi-Fi, often fails on 4G and UDP-blocked networks).
const crypto = require('crypto');
const STUN = [{urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302']}];
const TTL = 6 * 3600;

let cache = null; // Cloudflare credentials are shared for a while instead of minting one set per request
async function cloudflare(env) {
  if (cache && cache.until > Date.now()) return cache.ice;
  const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(env.CF_TURN_KEY_ID)}/credentials/generate-ice-servers`, {
    method: 'POST', headers: {Authorization: `Bearer ${env.CF_TURN_KEY_TOKEN}`, 'Content-Type': 'application/json'}, body: JSON.stringify({ttl: TTL})
  });
  if (!r.ok) throw new Error('cloudflare turn ' + r.status);
  const j = await r.json();
  // includes turn on 3478/udp+tcp, turns on 5349, and 443/80 fallbacks for networks that block the usual ports
  const ice = j.iceServers || [];
  cache = {ice, until: Date.now() + (TTL - 1800) * 1000};
  return ice;
}
function coturn(env, user) {
  const urls = String(env.TURN_URLS).split(',').map(s => s.trim()).filter(Boolean);
  const username = `${Math.floor(Date.now() / 1000) + TTL}:${String(user || 'p').replace(/[^\w-]/g, '').slice(0, 24) || 'p'}`;
  const credential = crypto.createHmac('sha1', env.TURN_SECRET).update(username).digest('base64');
  return [...STUN, {urls, username, credential}];
}
async function iceServers(env = process.env, user) {
  try {
    if (env.CF_TURN_KEY_ID && env.CF_TURN_KEY_TOKEN) return {iceServers: await cloudflare(env), ttl: TTL, provider: 'cloudflare'};
    if (env.TURN_URLS && env.TURN_SECRET) return {iceServers: coturn(env, user), ttl: TTL, provider: 'coturn'};
  } catch (e) { console.error('[turn]', e.message); }
  return {iceServers: STUN, ttl: TTL, provider: 'stun-only'};
}

// small per-IP limiter so strangers cannot drain the TURN allowance through the endpoint
const hits = new Map();
function allowed(ip) {
  const now = Date.now(), h = hits.get(ip) || {n: 0, t: now};
  if (now - h.t > 60000) { h.n = 0; h.t = now; }
  h.n++; hits.set(ip, h);
  if (hits.size > 5000) hits.clear();
  return h.n <= 20;
}
async function handle(req, res, env = process.env) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  const cors = {'Access-Control-Allow-Origin': env.ALLOW_ORIGIN || '*', 'Cache-Control': 'no-store', 'Content-Type': 'application/json'};
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
  if (!allowed(ip)) { res.writeHead(429, cors); return res.end('{"error":"slow down"}'); }
  const body = await iceServers(env, ip.replace(/[^\w]/g, '').slice(-12));
  res.writeHead(200, cors); res.end(JSON.stringify(body));
}

module.exports = {iceServers, handle};
