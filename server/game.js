// Ma Sói A1 — authoritative game engine. One Room per lobby; roles stay secret on the server.
// Turn backbone follows Agrou's turn enum: Cupid → Seer → Wolves → (Hunter) → Guard → Villagers,
// with Witch, White Wolf and Raven slotted in. All night actions resolve together at dawn.
const crypto = require('crypto');
const DATA = require('../shared/roles.js');
const ROLE = Object.fromEntries(DATA.roles.map(r => [r.id, r]));
const PLAYABLE = DATA.roles.filter(r => r.ready && r.t !== 'x').map(r => r.id);
const PACK = new Set(['soi', 'trang', 'soiden', 'suong', 'gayme', 'soicon']);   // hunt together at night, share the den
const WOLF_TEAM = new Set(['soi', 'soiden', 'suong', 'gayme', 'soicon']);   // 'soiden' = the Cursed Wolf (Sói Nguyền)        // win with the wolves (the White Wolf plays alone)
const LONERS = new Set(['trang', 'sat', 'lua', 'ninja']);              // win only as the last one standing
const UNIQUE = PLAYABLE.filter(id => id !== 'dan' && id !== 'soi');    // at most one of each in a line-up
// night order. 'lovers': right after Cupid on night 1, the two lovers wake, see each other and may whisper.
// The Mist Wolf acts before the Seer (its shroud fools her), the Little Girl wakes with the pack to peek,
// the Cursed Wolf ('soiden') wakes alone right after the pack and sees its chosen victim.
// 'dong' → 'seance': the Medium picks a ghost, then the two talk privately (chat + voice) without learning the ghost's role
const NIGHT = ['cup', 'lovers', 'suong', 'tien', 'dong', 'seance', 'soi', 'soiden', 'trang', 'gayme', 'bao', 'thu', 'phu', 'sat', 'lua', 'ninja', 'goi', 'qua'];
const MAX_NIGHTS = 40;  // safety net: a stalled game ends in a draw
const MAXP = 12, MINP = 4;
// the wolves' turn never ends before the howl has finished: clients start the 3.85 s howl (client/audio/wolf-howl.mp3) 0.25 s into the turn
const WOLF_MIN_SEC = 5;
const rid = () => crypto.randomBytes(5).toString('hex');
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const BOT_NAMES = ['Bot Mít', 'Bot Ổi', 'Bot Na', 'Bot Me', 'Bot Sấu', 'Bot Xoài', 'Bot Bưởi', 'Bot Cóc', 'Bot Mận', 'Bot Đào', 'Bot Lựu'];

function suggest(n) {
  const r = {soi: Math.max(1, Math.round(n / 4)), tien: 1};
  if (n >= 6) r.phu = 1; if (n >= 7) r.tho = 1; if (n >= 8) r.bao = 1; if (n >= 9) r.cup = 1;
  if (n >= 10) r.qua = 1; if (n >= 11) { r.trang = 1; r.soi -= 1; } if (n >= 12) r.than = 1;
  const used = Object.values(r).reduce((a, b) => a + b, 0); if (n - used > 0) r.dan = n - used;
  return r;
}

class Room {
  constructor(code, onEmpty) {
    this.code = code; this.onEmpty = onEmpty; this.players = []; this.phase = 'lobby'; this.sub = null;
    this.setup = {roles: suggest(4), stepSec: 30, debateSec: 120, voteSec: 40, lastSec: 20};
    this.log = []; this.timer = null; this.deadline = 0; this.botTimers = new Set();
  }
  /* ---------- membership ---------- */
  get host() { return this.players.find(p => p.host); }
  find(id) { return this.players.find(p => p.id === id); }
  alive() { return this.players.filter(p => p.alive); }
  join(name, ws, bot = false) {
    if (this.phase !== 'lobby') return {err: 'started'};
    if (this.players.length >= MAXP) return {err: 'full'};
    const p = {id: rid(), token: rid() + rid(), name: clean(name) || 'Người chơi', ws, bot, host: false, alive: true, role: null, info: [], prompt: null};
    if (this.players.some(q => q.name === p.name)) p.name += ' ' + (this.players.length + 1);
    this.players.push(p); if (!this.host && !bot) p.host = true;
    this.fitSetup(); this.push(); return {p};
  }
  resume(token, ws) { const p = this.players.find(q => q.token === token); if (!p) return null; if (p.ws && p.ws !== ws) p.ws.close(4000); p.ws = ws; this.push(); return p; }
  leave(p, kicked) {
    if (kicked) { this.players = this.players.filter(q => q !== p); if (p.ws) p.ws.close(4001); this.fitSetup(); }
    else {
      p.ws = null; // keep the seat a while so a page reload can resume it
      if (this.phase === 'lobby') setTimeout(() => { if (!p.ws && this.phase === 'lobby' && this.players.includes(p)) { this.players = this.players.filter(q => q !== p); this.passHost(p); this.fitSetup(); this.push(); } }, 20000);
    }
    if (kicked) this.passHost(p);
    if (!this.players.some(q => !q.bot && q.ws)) {
      clearTimeout(this.emptyT);
      this.emptyT = setTimeout(() => { if (!this.players.some(q => !q.bot && q.ws)) { this.stopTimers(); this.onEmpty(this); } }, 60000);
    }
    this.push();
  }
  passHost(p) { if (!p.host) return; p.host = false; const h = this.players.find(q => !q.bot && q.ws) || this.players.find(q => !q.bot); if (h) h.host = true; }
  fitSetup() { if (this.phase === 'lobby') this.setup.roles = suggest(Math.max(MINP, this.players.length)); }

  /* ---------- messages ---------- */
  handle(p, m) {
    const isHost = p.host;
    switch (m.t) {
      case 'setup': if (isHost && this.phase === 'lobby') this.applySetup(m); break;
      case 'bot': if (isHost) { const used = new Set(this.players.map(q => q.name)); this.join(BOT_NAMES.find(n => !used.has(n)) || 'Bot', null, true); } break;
      case 'kick': if (isHost && this.phase === 'lobby') { const q = this.find(m.id); if (q && q !== p) this.leave(q, true); } break;
      case 'start': if (isHost && this.phase === 'lobby') this.start(p); break;
      case 'skip': if (isHost && this.phase !== 'lobby' && this.phase !== 'end') this.timeout(); break;
      case 'lobby': if (isHost && this.phase !== 'lobby') this.toLobby(); break;
      case 'act': this.act(p, m); break;
      case 'ready': if (this.sub === 'debate' && p.alive) { p.ready = !!m.on; if (this.alive().filter(q => !q.bot).every(q => q.ready)) this.timeout(); else this.push(); } break;
      case 'chat': this.chat(p, m.text); break;
      case 'leave': this.leave(p, this.phase === 'lobby'); break;
      case 'rtc': { const q = this.find(m.to); if (q && q.ws && typeof m.data === 'object') q.ws.send(JSON.stringify({t: 'rtc', from: p.id, data: m.data})); break; }
    }
  }
  applySetup(m) {
    const roles = {}; let total = 0;
    for (const id of PLAYABLE) { const c = Math.max(0, Math.min(MAXP, (m.roles && m.roles[id]) | 0)); if (c) { roles[id] = c; total += c; } }
    for (const id of UNIQUE) if (roles[id] > 1) roles[id] = 1;
    if (total <= MAXP) this.setup.roles = roles;
    const n = (v, lo, hi, d) => Math.max(lo, Math.min(hi, (v | 0) || d));
    this.setup.stepSec = n(m.stepSec, 10, 120, this.setup.stepSec); this.setup.debateSec = n(m.debateSec, 20, 600, this.setup.debateSec); this.setup.voteSec = n(m.voteSec, 10, 120, this.setup.voteSec); this.setup.lastSec = n(m.lastSec, 5, 120, this.setup.lastSec);
    this.push();
  }
  error(p, code) { if (p.ws) p.ws.send(JSON.stringify({t: 'error', code})); }

  /* ---------- game flow ---------- */
  start(p) {
    const pool = []; for (const [id, c] of Object.entries(this.setup.roles)) for (let i = 0; i < c; i++) pool.push(id);
    if (this.players.length < MINP) return this.error(p, 'min');
    if (pool.length !== this.players.length) return this.error(p, 'count');
    if (!pool.some(r => PACK.has(r))) return this.error(p, 'wolf');
    shuffle(pool);
    this.players.forEach((q, i) => Object.assign(q, {role: pool[i], alive: true, info: [], prompt: null, ready: false, vote: null}));
    Object.assign(this, {n: 0, lovers: [], mayor: null, heal: true, poison: true, lastGuard: null, firstDeath: null, angel: null, winner: null, queue: [], tally: null, log: [],
      infectUsed: false, cubDead: false, revengeNight: null, beast: true, doused: new Set(), ninjaMarks: [], sedated: null, sedatedNow: null, reviveUsed: false, coupUsed: false, mission: null, doubleVote: null});
    this.phase = 'reveal'; this.sub = null; this.wait(8, () => this.startNight());
  }
  toLobby() {
    this.stopTimers(); this.phase = 'lobby'; this.sub = null; this.winner = null; this.log = [];
    // forget the finished game: no Mayor, lovers, votes or timer carried into the lobby
    Object.assign(this, {n: 0, mayor: null, lovers: [], tally: null, deadline: 0, queue: [], raven: null, angel: null, firstDeath: null, accused: null});
    this.players.forEach(q => Object.assign(q, {role: null, alive: true, info: [], prompt: null, ready: false, vote: null}));
    this.players = this.players.filter(q => q.bot || q.ws); const h = this.players.find(q => !q.bot); if (!this.host && h) h.host = true;
    // someone left during the game: re-balance the line-up so "Start" works straight away
    if (Object.values(this.setup.roles).reduce((a, b) => a + b, 0) !== this.players.length) this.fitSetup();
    this.push();
  }
  has(role) { return (this.setup.roles[role] | 0) > 0; }
  // which side a player plays for right now (a Cursed Wolf curse changes it)
  teamOf(q) { return WOLF_TEAM.has(q.role) ? 'w' : ROLE[q.role] && ROLE[q.role].t === 's' ? 'solo-' + q.role : 'v'; }
  // lovers from two different sides (e.g. a wolf and a villager) leave their old sides and form a third team:
  // they win only as the last two alive, and neither old side can win while they live
  mixedLovers() { if (this.lovers.length !== 2) return false; const [a, b] = this.lovers.map(id => this.find(id)); return !!(a && b) && this.teamOf(a) !== this.teamOf(b); }
  tellThirdTeam() { if (!this.mixedLovers()) return; for (const id of this.lovers) { const q = this.find(id); if (!q.info.some(i => i.k === 'third')) q.info.push({k: 'third'}); } }
  startNight() {
    if (this.n >= MAX_NIGHTS) return this.finish('draw');
    this.n++; this.phase = 'night'; this.tally = null; this.ev(['night', this.n]);
    this.sedatedNow = this.sedated; this.sedated = null;  // the Anaesthetist's dart takes effect the night after
    // Wolf Cub's revenge: the night after the cub dies (once per game) the pack bites two victims
    this.night = {wolf: {}, target: null, targets: [], double: this.revengeNight === this.n, guard: null, save: false, saved: null, cursed: null, poison: null, white: null, raven: null,
      infect: false, shroud: null, beastOn: null, sat: null, ignite: false, revive: null, caught: null, seance: null};
    this.steps = NIGHT.filter(s => (s === 'lovers' ? this.has('cup') && this.n === 1 : s === 'seance' ? this.has('dong') : this.has(s)) && !(s === 'cup' && this.n > 1) && !(s === 'trang' && this.n % 2)
      && !(s === 'phu' && !this.heal && !this.poison && !this.players.some(q => q.role === 'phu' && q.alive)));
    this.nextStep();
  }
  actorsOf(step) {
    if (step === 'soi') return this.alive().filter(q => PACK.has(q.role) || q.role === 'be');   // the Little Girl may peek
    if (step === 'lovers') return this.alive().filter(q => this.lovers.includes(q.id));
    if (step === 'goi' && this.reviveUsed) return [];
    if (step === 'thu' && !this.beast) return [];
    if (step === 'dong' && !this.players.some(q => !q.alive)) return [];
    if (step === 'seance') { const m = this.alive().find(q => q.role === 'dong'), g = this.find(this.night.seance); return m && g && !g.alive ? [m, g] : []; }
    if (step === 'soiden' && this.infectUsed) return [];   // the curse is spent: fake turn from now on
    return this.alive().filter(q => q.role === step);
  }
  nextStep() {
    this.clearPrompts();
    if (!this.steps.length) return this.dawn();
    const s = this.sub = this.steps.shift(), actors = this.actorsOf(s); this.stepStart = Date.now();
    if (s === 'soi') this.night.wolf = {};
    // fake turn: hides who is dead (the wolves' fake turn still lasts as long as the howl everyone hears)
    if (!actors.length) return this.wait((s === 'soi' ? WOLF_MIN_SEC : 3) + Math.random() * 4, () => this.nextStep());
    const alive = this.alive().map(q => q.id), dead = this.players.filter(q => !q.alive).map(q => q.id), others = a => alive.filter(id => id !== a.id);
    for (const a of actors) {
      let pr;
      if (a.id === this.sedatedNow) pr = {kind: 'blocked', options: [], done: true};          // sedated: awake but powerless
      else if (s === 'soi' && a.role === 'be') pr = {kind: 'peek', options: []};
      else if (s === 'cup') pr = {kind: 'pick', min: 2, max: 2, options: alive};
      else if (s === 'tien') pr = {kind: 'pick', min: 1, max: 1, options: alive.filter(id => id !== a.id)};
      else if (s === 'soi') pr = {kind: 'pick', min: 0, max: 0, options: this.alive().filter(q => !PACK.has(q.role) && !(this.lovers.includes(a.id) && this.lovers.includes(q.id))).map(q => q.id), wolfVote: true};
      else if (s === 'trang') pr = {kind: 'pick', min: 1, max: 1, options: this.alive().filter(q => q.role === 'soi').map(q => q.id), skip: true};
      else if (s === 'bao') pr = {kind: 'pick', min: 1, max: 1, options: alive.filter(id => id !== this.lastGuard)};
      else if (s === 'phu') pr = {kind: 'witch', victim: this.night.target, victims: this.night.targets.slice(), canSave: this.heal && this.night.targets.length > 0, canPoison: this.poison, options: alive.filter(id => id !== a.id)};
      else if (s === 'lovers') pr = {kind: 'lovers', partner: this.lovers.find(id => id !== a.id), mixed: this.mixedLovers(), options: []};
      else if (s === 'qua') pr = {kind: 'pick', min: 1, max: 1, options: alive, skip: true};
      else if (s === 'soiden') pr = {kind: 'curse', victim: this.night.target, victims: this.night.targets.slice(), options: []};   // curse one of the pack's victims, or let them die
      else if (s === 'suong') pr = {kind: 'pick', min: 1, max: 1, options: alive, skip: true};
      else if (s === 'dong' || s === 'goi') pr = {kind: 'pick', min: 1, max: 1, options: dead, skip: true};   // the Medium may call the same ghost again
      else if (s === 'seance') pr = a.alive ? {kind: 'seance', with: this.night.seance, options: []} : {kind: 'seance', with: actors.find(q => q.alive).id, ghost: true, options: [], done: true};
      else if (s === 'gayme') pr = {kind: 'pick', min: 1, max: 1, options: this.alive().filter(q => !PACK.has(q.role)).map(q => q.id), skip: true};
      else if (s === 'thu') pr = {kind: 'pick', min: 1, max: 1, options: alive, skip: true};
      else if (s === 'sat') pr = {kind: 'pick', min: 1, max: 1, options: others(a), skip: true};
      else if (s === 'ninja') pr = {kind: 'pick', min: 1, max: 1, options: others(a), skip: true, marked: this.ninjaMarks.map(m => m.id)};
      else if (s === 'lua') { const doused = [...this.doused].filter(id => this.find(id).alive); pr = {kind: 'lua', options: others(a).filter(id => !this.doused.has(id)), doused, canIgnite: doused.length > 0}; }
      a.prompt = Object.assign({step: s, done: false}, pr);
      // wolves pick one victim, or two on the Wolf Cub's revenge night
      if (a.prompt.wolfVote) { const k = this.night.double && a.prompt.options.length >= 2 ? 2 : 1; a.prompt.min = a.prompt.max = k; a.prompt.double = k === 2; }
    }
    if (actors.every(a => a.prompt.done)) return this.wait(3 + Math.random() * 4, () => this.nextStep()); // everyone sedated: fake turn
    if (s === 'trang' && !actors[0].prompt.options.length) return this.wait(3, () => this.nextStep());
    this.wait(s === 'lovers' ? Math.min(20, this.setup.stepSec) : this.setup.stepSec, () => this.endStep());
    this.botsAct();
  }
  act(p, m) {
    const pr = p.prompt; if (!pr || pr.done) return;
    const ids = Array.isArray(m.targets) ? [...new Set(m.targets)].filter(id => pr.options.includes(id)) : [];
    const s = pr.step;
    if (pr.kind === 'vote') { if (!ids.length) return; p.vote = ids[0]; this.updateTally(); if (this.alive().every(q => q.vote)) this.timeout(); else this.push(); return; }
    if (pr.kind === 'coup') { if (ids[0]) this.coup(p, ids[0]); return; }
    if (pr.kind === 'lastwords') { pr.done = true; return this.timeout(); }
    if (pr.kind === 'seance') { pr.done = true; if (this.players.every(q => !q.prompt || q.prompt.done)) this.stepDone(); else this.push(); return; }
    if (pr.kind === 'lovers') { pr.done = true; if (this.players.every(q => !q.prompt || q.prompt.done)) this.stepDone(); else this.push(); return; }
    if (pr.kind === 'witch') {
      if (m.save && pr.canSave) { const v = pr.victims.includes(m.save) ? m.save : pr.victims[0]; this.night.saved = v; this.night.save = true; this.heal = false; }
      if (ids[0] && pr.canPoison) { this.night.poison = ids[0]; this.poison = false; }
      pr.done = true;
    } else if (pr.kind === 'curse') {
      if (m.curse && pr.victims.length && !this.infectUsed) { this.night.cursed = pr.victims.includes(m.curse) ? m.curse : pr.victims[0]; this.night.infect = true; }
      pr.done = true;
    } else if (pr.kind === 'peek') {
      pr.done = true;
      if (m.peek) {   // the Little Girl sees one wolf; 30 % of the time the pack catches her and she dies at dawn
        const w = pick(this.alive().filter(q => PACK.has(q.role))); if (w) p.info.push({k: 'peek', id: w.id});
        if (Math.random() < .3) { this.night.caught = p.id; for (const q of this.alive()) if (PACK.has(q.role)) q.info.push({k: 'caught', id: p.id}); }
      }
    } else if (pr.kind === 'lua') {
      if (m.ignite && pr.canIgnite) this.night.ignite = true; else if (ids[0]) this.doused.add(ids[0]); else if (!m.skip) return;
      pr.done = true;
    } else if (m.skip && pr.skip) pr.done = true;
    else {
      if (ids.length < pr.min || ids.length > pr.max) return;
      if (s === 'soi') { this.night.wolf[p.id] = ids.slice(0, pr.max); pr.choice = ids.slice(0, pr.max); pr.done = true; this.pushWolfVotes(); }
      else {
        pr.done = true; pr.choice = ids;
        if (s === 'cup') { this.lovers = ids; for (const id of ids) { const q = this.find(id), o = this.find(ids.find(x => x !== id) || id); q.info.push({k: 'lover', id: o.id}); } this.tellThirdTeam(); }
        if (s === 'tien') { const q = this.find(ids[0]); p.info.push({k: 'seer', id: q.id, role: this.night.shroud === q.id ? 'dan' : q.role}); } // the Mist Wolf's shroud reads as a Villager
        if (s === 'suong') this.night.shroud = ids[0];
        if (s === 'dong') this.night.seance = ids[0];   // no role reveal: whatever the ghost says may be true or a lie
        if (s === 'gayme') this.sedated = ids[0];
        if (s === 'thu') this.night.beastOn = ids[0];
        if (s === 'sat') this.night.sat = ids[0];
        if (s === 'ninja') this.ninjaMarks.push({id: ids[0], n: this.n});
        if (s === 'goi') { this.night.revive = ids[0]; this.reviveUsed = true; }
        if (s === 'trang') this.night.white = ids[0];
        if (s === 'bao') { this.night.guard = ids[0]; this.lastGuard = ids[0]; }
        if (s === 'qua') this.night.raven = ids[0];
        if (s === 'hunter') { const q = this.find(ids[0]); this.ev(['shot', p.id, q.id]); this.kill(q, 'hunt'); }
        if (s === 'successor') { this.mayor = ids[0]; this.ev(['mayor', ids[0]]); }
      }
    }
    if (this.players.every(q => !q.prompt || q.prompt.done)) this.stepDone(); else this.push();
  }
  // everyone acted: move on now, except that the wolves' turn waits for the howl to finish
  stepDone() {
    const left = this.sub === 'soi' && this.phase === 'night' ? WOLF_MIN_SEC - (Date.now() - this.stepStart) / 1000 : 0;
    if (left > .05) { const fn = this.onTime; this.wait(left, fn); } else this.timeout();
  }
  pushWolfVotes() { for (const q of this.players) if (q.prompt && q.prompt.step === 'soi') q.prompt.votes = {...this.night.wolf}; }
  endStep() {
    const s = this.sub;
    if (s === 'soi') {
      const count = {}; for (const v of Object.values(this.night.wolf)) for (const t of [].concat(v)) count[t] = (count[t] || 0) + 1;
      const want = this.night.double ? 2 : 1, ranked = shuffle(Object.keys(count)).sort((a, b) => count[b] - count[a]);   // most votes first, ties at random
      this.night.targets = ranked.slice(0, want); this.night.target = this.night.targets[0] || null;
      if (this.night.double) this.revengeNight = null;   // the revenge is spent once used
    }
    if (s === 'bao' && !this.night.guard) this.lastGuard = null;
    if (s === 'cup' && this.lovers.length !== 2) { const a = shuffle(this.alive().slice()).slice(0, 2); this.lovers = a.map(q => q.id); a.forEach((q, i) => q.info.push({k: 'lover', id: a[1 - i].id})); this.tellThirdTeam(); }
    if (s === 'hunter' || s === 'successor') return this.afterQueueItem();
    this.nextStep();
  }
  dawn() {
    this.phase = 'day'; this.sub = 'dawn'; const N = this.night, dead = [];
    this.ev(['day', this.n]);
    for (const id of N.targets) {
      const T = this.find(id); if (!T || !T.alive || N.guard === T.id || N.saved === T.id) continue;
      if (this.beast && N.beastOn === T.id && this.alive().some(q => q.role === 'thu')) { this.beast = false; this.ev(['beast']); }   // the spirit beast dies instead
      else if (N.infect && N.cursed === T.id && !this.infectUsed) { this.infectUsed = true; T.role = 'soi'; T.info.push({k: 'infected'}); this.tellThirdTeam(); }   // Cursed Wolf: turned, not killed
      else dead.push([T.id, 'kill']);
    }
    if (N.white) dead.push([N.white, 'white']);
    if (N.poison) dead.push([N.poison, 'poison']);
    if (N.sat) dead.push([N.sat, 'sat']);
    if (N.caught) dead.push([N.caught, 'caught']);
    if (N.ignite) { for (const id of this.doused) dead.push([id, 'fire']); this.doused.clear(); }
    for (const m of this.ninjaMarks.filter(m => m.n === this.n - 2)) dead.push([m.id, 'ninja']);   // the Ninja's poison works two nights later
    this.ninjaMarks = this.ninjaMarks.filter(m => m.n > this.n - 2);
    this.raven = N.raven;
    const before = this.alive().length;
    for (const [id, r] of dead) this.kill(this.find(id), r);
    if (this.alive().length === before) this.ev(['quiet']);
    const R = N.revive && this.find(N.revive);
    if (R && !R.alive) { R.alive = true; R.info.push({k: 'revived'}); this.ev(['revive', R.id]); }
    this.wait(7, () => this.runQueue(() => this.afterDawn()));
  }
  afterDawn() {
    if (this.checkWin()) return;
    const inf = this.alive().find(q => q.role === 'anh'), cand = inf ? this.alive().filter(q => q !== inf) : [];
    this.mission = inf && cand.length ? {by: inf.id, id: pick(cand).id} : null;   // the Influencer's secret goal for today
    if (this.mission) inf.info.push({k: 'mission', id: this.mission.id});
    if (this.n === 1 && !this.mayor) return this.voteStep('mayor', () => this.debate());
    this.debate();
  }
  debate() {
    this.clearPrompts(); this.sub = 'debate'; this.players.forEach(q => q.ready = false);
    const d = !this.coupUsed && this.alive().find(q => q.role === 'doc');   // the Dictator may seize the day once
    if (d) d.prompt = {kind: 'coup', step: 'debate', options: this.alive().filter(q => q !== d).map(q => q.id), done: false};
    this.wait(this.setup.debateSec, () => this.voteStep('hang', () => this.startNight()));
    this.botsAct();
  }
  coup(d, id) {
    const q = this.find(id); if (!q || !q.alive || this.sub !== 'debate') return;
    this.coupUsed = true; this.clearPrompts();
    const ok = PACK.has(q.role);
    this.ev(['coup', d.id, q.id, ok]); this.kill(q, 'coup');
    if (ok) { this.mayor = d.id; this.ev(['mayor', d.id]); } else this.kill(d, 'coup');
    this.sub = 'verdict'; this.push();
    this.wait(5, () => this.runQueue(() => { if (!this.checkWin()) this.startNight(); }));
  }
  voteStep(kind, then) {
    this.clearPrompts(); this.sub = kind === 'mayor' ? 'mayor' : 'vote';
    const alive = this.alive(); alive.forEach(q => { q.vote = null; q.prompt = {kind: 'vote', step: this.sub, options: alive.map(x => x.id).filter(id => kind === 'mayor' || id !== q.id), done: false}; });
    this.updateTally();
    this.wait(this.setup.voteSec, () => {
      const t = this.tally, max = Math.max(0, ...Object.values(t.count)), top = Object.keys(t.count).filter(k => t.count[k] === max);
      this.clearPrompts();
      if (kind === 'mayor') { const m = top.length ? pick(top) : pick(alive).id; this.mayor = m; this.ev(['mayor', m]); return then(); }
      let out = null;
      if (top.length === 1) out = top[0];
      else if (top.length > 1) { const mv = this.find(this.mayor); if (mv && mv.alive && top.includes(mv.vote)) out = mv.vote; }
      const verdict = () => {
        this.accused = null; this.clearPrompts();
        if (out) {
          this.ev(['hang', out]); this.kill(this.find(out), 'vote');
          const inf = this.mission && this.find(this.mission.by);
          if (inf && inf.alive && this.mission.id === out) { inf.info.push({k: 'missionOk'}); this.doubleVote = {id: inf.id, n: this.n + 1}; }
        } else this.ev(['nohang']);
        this.mission = null;
        this.sub = 'verdict'; this.push();
        this.wait(5, () => this.runQueue(() => { if (!this.checkWin()) then(); }));
      };
      if (!out) return verdict();
      // last words: before the hanging, only the condemned speaks; every other mic is locked, chat stays open
      this.accused = out; this.sub = 'lastwords'; this.ev(['accused', out]);
      this.find(out).prompt = {kind: 'lastwords', step: 'lastwords', options: [], done: false};
      this.wait(this.setup.lastSec, verdict);
      this.botsAct();
    });
    this.botsAct();
  }
  updateTally() {
    const count = {}, votes = {};
    const dv = this.doubleVote && this.doubleVote.n === this.n ? this.doubleVote.id : null;
    for (const q of this.alive()) if (q.vote) { votes[q.id] = q.vote; count[q.vote] = (count[q.vote] || 0) + 1 + (this.sub === 'vote' && q.id === this.mayor ? 1 : 0) + (this.sub === 'vote' && q.id === dv ? 1 : 0); }
    if (this.sub === 'vote' && this.raven && this.find(this.raven).alive) count[this.raven] = (count[this.raven] || 0) + 2;
    this.tally = {count, votes, raven: this.sub === 'vote' ? this.raven : null};
  }
  kill(q, reason) {
    if (!q || !q.alive) return;
    q.alive = false; q.prompt = null; this.ev(['death', q.id, reason, q.role, this.sub === 'dawn']); // last field: died in the night batch
    if (!this.firstDeath) { this.firstDeath = q.id; if (q.role === 'than') this.angel = q.id; }
    if (q.role === 'tho') this.queue.push(['hunter', q.id]);
    if (this.mayor === q.id) this.queue.push(['successor', q.id]);
    if (this.lovers.includes(q.id)) { const o = this.find(this.lovers.find(id => id !== q.id)); if (o && o.alive) this.kill(o, 'love'); }
    if (q.role === 'soicon' && !this.cubDead) {   // Wolf Cub: the next night the pack bites twice (once per game)
      this.cubDead = true; this.revengeNight = this.n + 1;
      for (const w of this.players) if (w.alive && PACK.has(w.role)) w.info.push({k: 'revenge'});
    }
    if (q.role === 'phao' && reason === 'vote') {   // the Blaster's fireworks take the nearest living neighbour on each side
      const ring = this.players, i = ring.indexOf(q), near = [];
      for (const dir of [-1, 1]) for (let k = 1; k < ring.length; k++) { const o = ring[(i + dir * k + ring.length * k) % ring.length]; if (o.alive && o !== q) { if (!near.includes(o)) near.push(o); break; } }
      this.ev(['boom', q.id]); for (const o of near) this.kill(o, 'boom');
    }
  }
  runQueue(then) {
    this.clearPrompts(); this.after = then;
    const item = this.queue.shift(); if (!item) return then();
    const [kind, id] = item, p = this.find(id), options = this.alive().map(q => q.id);
    if (!options.length) return this.runQueue(then);
    this.sub = kind; p.prompt = {kind: 'pick', step: kind, min: 1, max: 1, options, done: false};
    this.wait(this.setup.stepSec, () => this.endQueueItem(p));
    this.botsAct();
  }
  endQueueItem(p) { if (p.prompt && !p.prompt.done && p.prompt.step === 'successor') { const c = pick(this.alive()); if (c) { this.mayor = c.id; this.ev(['mayor', c.id]); } } this.afterQueueItem(); }
  afterQueueItem() { this.runQueue(this.after); }
  checkWin() {
    const a = this.alive(), couple = this.mixedLovers() ? a.filter(q => this.lovers.includes(q.id)) : [];
    const wolves = a.filter(q => WOLF_TEAM.has(q.role) && !couple.includes(q)), loners = a.filter(q => LONERS.has(q.role) && !couple.includes(q));
    let w = null;
    if (this.angel) w = 'than';
    else if (!a.length) w = 'draw';
    else if (this.lovers.length === 2 && a.length === 2 && a.every(q => this.lovers.includes(q.id))) w = 'lovers';
    else if (couple.length === 2 && a.length - 2 <= 1) w = 'lovers';   // third team: the cross-side couple plus at most one other player left → the couple wins
    else if (a.length === 1 && LONERS.has(a[0].role)) w = a[0].role;                     // White Wolf, Assassin, Pyromaniac or Ninja alone
    else if (!wolves.length && !loners.length && !couple.length) w = 'village';
    else if (wolves.length && !couple.length && !loners.some(q => q.role !== 'trang') && wolves.length >= a.length - wolves.length) w = 'wolves';
    if (!w) return false;
    return this.finish(w);
  }
  finish(w) {
    this.stopTimers(); this.clearPrompts(); this.phase = 'end'; this.sub = null; this.winner = w; this.ev(['win', w]); this.push(); return true;
  }

  /* ---------- timers, bots ---------- */
  wait(sec, fn) { clearTimeout(this.timer); this.deadline = Date.now() + sec * 1000; this.onTime = fn; this.timer = setTimeout(() => this.timeout(), sec * 1000); this.push(); }
  timeout() { clearTimeout(this.timer); for (const t of this.botTimers) clearTimeout(t); this.botTimers.clear(); const fn = this.onTime; this.onTime = null; if (fn) fn(); }
  stopTimers() { clearTimeout(this.timer); this.onTime = null; for (const t of this.botTimers) clearTimeout(t); this.botTimers.clear(); }
  clearPrompts() { this.players.forEach(q => { q.prompt = null; }); }
  botsAct() {
    for (const b of this.players.filter(q => q.bot && q.prompt && !q.prompt.done)) {
      const t = setTimeout(() => {
        this.botTimers.delete(t); const pr = b.prompt; if (!pr || pr.done) return;
        if (pr.kind === 'lovers' || pr.kind === 'lastwords' || pr.kind === 'seance') return this.act(b, {ok: true});
        if (pr.kind === 'coup') { if (Math.random() < .15) this.act(b, {targets: [pick(pr.options)]}); return; }
        if (pr.kind === 'peek') return this.act(b, {peek: Math.random() < .5});
        if (pr.kind === 'lua') return this.act(b, pr.canIgnite && (pr.doused.length >= 2 || Math.random() < .3) ? {ignite: true} : pr.options.length ? {targets: [pick(pr.options)]} : {skip: true});
        if (pr.kind === 'pick' && !pr.options.length) return this.act(b, {skip: true});
        if (pr.kind === 'curse') return this.act(b, {curse: pr.victims.length && Math.random() < .4 ? pick(pr.victims) : false});
        if (pr.kind === 'witch') return this.act(b, {save: pr.canSave && Math.random() < .5 ? pick(pr.victims) : false, targets: pr.canPoison && Math.random() < .2 ? [pick(pr.options)] : []});
        if (pr.skip && Math.random() < .3) return this.act(b, {skip: true});
        const opts = shuffle(pr.options.slice()); this.act(b, {targets: opts.slice(0, pr.min || 1)});
      }, 1500 + Math.random() * 3000);
      this.botTimers.add(t);
    }
  }

  /* ---------- chat & voice rules ---------- */
  // does listener l hear speaker s? voice=false asks about text chat, which the last-words lock does not touch
  hears(l, s, voice = true) {
    if (l === s) return false;
    // last words: the condemned is heard by everyone; the living are silenced; the dead keep talking among themselves (as always, the living never hear them)
    if (voice && this.phase === 'day' && this.sub === 'lastwords') return (s.id === this.accused && s.alive) || (!s.alive && !l.alive);
    if (this.phase === 'lobby' || this.phase === 'end' || this.phase === 'reveal') return true;
    if (this.phase === 'night') return (this.wolfTalk(l) && this.wolfTalk(s)) || (this.loveTalk(l) && this.loveTalk(s)) || (this.seanceTalk(l) && this.seanceTalk(s)); // night: the pack, the lovers, the séance, each on its own turn
    if (!l.alive) return true;                       // by day the dead hear everyone
    if (!s.alive) return false;                      // the living never hear the dead (the Medium speaks to one ghost at night instead)
    return true;
  }
  seanceTalk(p) { return this.phase === 'night' && this.sub === 'seance' && !!this.night && !!this.night.seance && ((p.alive && p.role === 'dong') || (!p.alive && p.id === this.night.seance)); }
  loveTalk(p) { return this.phase === 'night' && this.sub === 'lovers' && p.alive && this.lovers.includes(p.id); }
  wolfTalk(p) { return this.phase === 'night' && this.sub === 'soi' && p.alive && PACK.has(p.role); }
  chat(p, text) {
    text = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 300); if (!text) return;
    // night: the village sleeps and nobody may chat, except the living pack in its own den during the wolves' turn
    const ch = this.phase === 'night' ? (this.wolfTalk(p) ? 'wolf' : this.loveTalk(p) ? 'love' : this.seanceTalk(p) ? 'seance' : null) : this.phase === 'lobby' || this.phase === 'end' || this.phase === 'reveal' ? 'all' : p.alive ? 'all' : 'dead';
    if (!ch) return this.error(p, 'night');
    const msg = JSON.stringify({t: 'chat', from: p.id, name: p.name, text, ch, n: this.n || 0});
    // wolf den messages go to the living pack only: no other role, not even the dead, ever receives them
    const to = ch === 'wolf' ? this.players.filter(q => this.wolfTalk(q)) : ch === 'love' ? this.players.filter(q => this.loveTalk(q)) : ch === 'seance' ? this.players.filter(q => this.seanceTalk(q)) : this.players.filter(q => q === p || this.hears(q, p, false));
    for (const q of to) if (q.ws) q.ws.send(msg);
  }

  /* ---------- state per player ---------- */
  // what everyone may read in the story log: no roles of the dead, and night deaths only say "died in the night"
  // (the cause would leak roles: poison → a Witch, White Wolf → the victim was a wolf, heartbreak → lovers). Full truth at game end.
  publicLog(over) {
    if (over) return this.log;
    return this.log.map(e => e[0] === 'death' ? ['death', e[1], e[4] ? 'night' : e[2]] : e);
  }
  ev(e) { this.log.push(e); if (this.log.length > 60) this.log.shift(); }
  push() { for (const q of this.players) if (q.ws) q.ws.send(JSON.stringify(this.view(q))); }
  view(me) {
    const inGame = this.phase !== 'lobby', over = this.phase === 'end', pack = inGame && PACK.has(me.role);
    const night = this.phase === 'night', actor = !!(me.prompt && night);
    return {
      t: 'state', now: Date.now(), code: this.code, phase: this.phase, sub: this.sub, n: this.n || 0, deadline: this.deadline,
      setup: this.setup, playable: PLAYABLE, log: this.publicLog(over), winner: this.winner || null, tally: this.sub === 'vote' || this.sub === 'mayor' || this.sub === 'verdict' || this.sub === 'lastwords' ? this.tally : null, accused: this.sub === 'lastwords' ? this.accused : null,
      mayor: this.mayor || null, couple: over && this.lovers && this.lovers.length === 2 ? this.lovers : null,   // revealed to everyone when the game ends
      players: this.players.map(q => ({id: q.id, name: q.name, host: q.host, bot: q.bot, online: q.bot || !!q.ws, alive: q.alive, ready: !!q.ready,
        // roles stay secret until the game ends, even after death: you see your own, and the pack sees the pack (the White Wolf passes as a plain wolf)
        role: inGame && (over || q === me || (pack && PACK.has(q.role))) ? (pack && q.role === 'trang' && q !== me && !over ? 'soi' : q.role) : null})),
      you: {id: me.id, token: me.token, host: me.host, role: me.role, alive: me.alive, info: me.info.slice(-10),
        lovers: this.lovers && this.lovers.includes(me.id) ? this.lovers : null, pack: pack ? this.players.filter(q => PACK.has(q.role)).map(q => q.id) : null,
        prompt: me.prompt, sleeping: night && me.alive && !actor, den: this.wolfTalk(me) ? 'wolf' : this.loveTalk(me) ? 'love' : this.seanceTalk(me) ? 'seance' : null,
        hear: this.players.filter(q => q !== me && this.hears(me, q)).map(q => q.id), audience: this.players.filter(q => q !== me && this.hears(q, me)).map(q => q.id)}
    };
  }
}
function clean(s) { return String(s || '').replace(/[<>\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16); }

module.exports = {Room, suggest, PLAYABLE};
