/* Ma Sói A1 — sound effects, synthesised live with the Web Audio API (no audio files to download).
   howl()   wolves wake: a pack of 3 voices, formant-filtered saws gliding up and falling, in a long reverb
   night()  dusk gong + crickets loop until dawn      dawn()   temple bell + bird chirps
   toll()   a death                                   love()   harp arpeggio for the lovers
   turn()   your turn to act                          tick()   last seconds of the countdown
   flip()   role card turns                           win()    end of game
   music(name)  background music, generated note by note: 'lobby' | 'day' | 'vote' | null (crossfades) */
// recorded sounds live next to this script (client/audio/); the URL is resolved from this file so it works from any page
const MS_SFX_BASE = (document.currentScript && document.currentScript.src) || location.href;
window.MSSfx = function () {
  // recorded clips: fetched right away, decoded once the AudioContext exists; until then (or if loading fails) the synth version plays
  // recorded music (made with ACE-Step 1.5, see .tools/masoi-music): loops seamlessly; the generated sequencer below is the fallback
  const MUSIC = ['lobby', 'day', 'vote', 'night', 'reveal', 'love', 'win_village', 'win_wolves', 'win_other'];
  const FILES = {howl: 'audio/wolf-howl.mp3'}, raw = {}, clips = {};
  for (const m of MUSIC) FILES['m_' + m] = 'audio/music/' + m + '.mp3';
  // one-shots play once (reveal sting, lovers' theme, endings); the rest loop. Night stays quieter under the crickets and howl
  const ONE_SHOT = new Set(['reveal', 'love', 'win_village', 'win_wolves', 'win_other']), REC_GAINS = {night: .5};
  const REC_GAIN = .7;
  for (const [k, p] of Object.entries(FILES)) fetch(new URL(p, MS_SFX_BASE)).then(r => r.ok ? r.arrayBuffer() : null).then(b => { if (b) { raw[k] = b; decodeClips(); } }).catch(() => {});
  function decodeClips() { if (!ctx) return; for (const k of Object.keys(raw)) { const b = raw[k]; delete raw[k]; ctx.decodeAudioData(b).then(buf => { clips[k] = buf; if (k === 'm_' + track) { track = null; startMusic(); } /* upgrade a track already playing from the sequencer */ }).catch(e => console.warn('sfx decode', k, e)); } }
  function clip(k, t, gain = 1, wet = .2) { const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = clips[k]; g.gain.value = gain; src.connect(g); out(g, wet); src.start(t); return src; }
  const HOWL_GAIN = 1;
  let ctx = null, master = null, verb = null, on = true, cricketT = null, noise = null;
  const vol = .8;
  function init() {
    if (ctx) return true;
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return false; }
    master = ctx.createGain(); master.gain.value = on ? vol : 0; master.connect(ctx.destination);
    // generated impulse response: a wide, dark village-at-night reverb
    const len = ctx.sampleRate * 3.2, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    verb = ctx.createConvolver(); verb.buffer = ir; const vg = ctx.createGain(); vg.gain.value = .5; verb.connect(vg); vg.connect(master);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    decodeClips();
    return true;
  }
  const ready = () => { if (!on || !init()) return false; if (ctx.state === 'suspended') ctx.resume(); return true; };

  /* ---------- background music: a small look-ahead sequencer (on its own bus, independent of the sfx switch) ---------- */
  let musicOn = true, musicOut = null, bus = null, track = null, want = null, seqT = null, nextT = 0, step = 0;
  const mf = m => 440 * Math.pow(2, (m - 69) / 12);
  function musicInit() {
    if (musicOut || !init()) return !!musicOut;
    musicOut = ctx.createGain(); musicOut.gain.value = musicOn ? .34 : 0; musicOut.connect(ctx.destination);
    // light stereo echo gives the dry synth voices some room
    const d = ctx.createDelay(1), fb = ctx.createGain(), lp = ctx.createBiquadFilter(), wet = ctx.createGain();
    d.delayTime.value = .33; fb.gain.value = .28; lp.type = 'lowpass'; lp.frequency.value = 2200; wet.gain.value = .22;
    musicOut.echo = d; d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(wet); wet.connect(ctx.destination);
    return true;
  }
  function note(dest, type, m, t, a, peak, rel, opt = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; const f = mf(m);
    if (opt.bend) { o.frequency.setValueAtTime(f * Math.pow(2, opt.bend / 12), t); o.frequency.exponentialRampToValueAtTime(f, t + .09); } else o.frequency.setValueAtTime(f, t);
    let last = g;
    if (opt.lp) { const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = opt.lp; l.Q.value = opt.q || .7; g.connect(l); last = l; }
    if (opt.trem) { const lfo = ctx.createOscillator(), lg = ctx.createGain(), tg = ctx.createGain(); lfo.frequency.value = opt.trem; lg.gain.value = .45; tg.gain.value = .55; lfo.connect(lg); lg.connect(tg.gain); last.connect(tg); last = tg; lfo.start(t); lfo.stop(t + a + rel + .1); }
    env(g, t, a, peak, opt.hold || 0, rel); o.connect(g);
    if (opt.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = opt.pan; last.connect(p); last = p; }
    last.connect(dest); if (opt.echo) last.connect(musicOut.echo);
    o.start(t); o.stop(t + a + (opt.hold || 0) + rel + .1);
  }
  function thump(dest, t, peak) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + .16); env(g, t, .004, peak, 0, .22); o.connect(g); g.connect(dest); o.start(t); o.stop(t + .3); }
  function block(dest, t, f, peak) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f; env(g, t, .002, peak, 0, .06); o.connect(g); g.connect(dest); o.start(t); o.stop(t + .1); }
  function shaker(dest, t, peak) { const n = ctx.createBufferSource(), h = ctx.createBiquadFilter(), g = ctx.createGain(); n.buffer = noise; h.type = 'highpass'; h.frequency.value = 6000; env(g, t, .002, peak, 0, .05); n.connect(h); h.connect(g); g.connect(dest); n.start(t, Math.random()); n.stop(t + .08); }
  // Vietnamese pentatonic (ngũ cung) on C: C D F G A
  const LOBBY_MEL = [72,0,69,0,67,69,0,0, 65,0,67,0,62,0,0,0, 67,0,69,72,0,74,72,0, 69,0,67,0,65,0,0,0, 60,0,62,65,0,67,0,0, 69,0,67,65,0,62,0,0, 65,0,67,0,69,0,72,0, 67,0,0,0,0,0,0,0];
  const TRACKS = {
    // entering the village: slow đàn bầu-like plucks (bent into each note) over a low drone
    lobby: {bpm: 66, gain: .8, play(i, t, d, b) {
      const m = LOBBY_MEL[i % LOBBY_MEL.length];
      if (m) { note(b, 'triangle', m, t, .006, .2, 1.6, {bend: i % 8 === 0 ? -2 : -.6, echo: true, pan: -.15}); note(b, 'sine', m + 12, t, .006, .05, .9, {pan: .2}); }
      if (i % 32 === 0) { note(b, 'sine', 48, t, 1.5, .12, 3, {hold: d * 26}); note(b, 'sine', 55, t, 1.8, .08, 3, {hold: d * 26}); }
      if (i % 64 === 40) note(b, 'sine', 84, t, .004, .05, 2.5, {echo: true});
    }},
    // daybreak in the village: bright pentatonic arpeggios, bass, wood block (mõ) and shaker
    day: {bpm: 100, gain: 1.6, play(i, t, d, b) {
      const bar = Math.floor(i / 8) % 4, k = i % 8, root = [48, 53, 55, 53][bar], arp = [0, 7, 12, 14, 12, 7, 9, 7][k];
      note(b, 'triangle', root + 12 + arp, t, .004, .11, .45, {echo: k === 3, pan: k % 2 ? .25 : -.25});
      if (k === 0 || k === 4) { note(b, 'sine', root - 12 + (k === 4 ? 7 : 0), t, .01, .28, .5); note(b, 'triangle', root - 12, t, .01, .06, .3, {lp: 400}); }
      if (k === 2 || k === 6) block(b, t, k === 2 ? 1320 : 990, .12);
      if (k % 2) shaker(b, t, .03);
      if (i % 32 === 28) note(b, 'sine', 79, t, .004, .07, 1.2, {echo: true});
    }},
    // the hanging vote: heartbeat, low minor ostinato, tremolo strings climbing, ticking hats
    vote: {bpm: 132, gain: 1.5, play(i, t, d, b) {
      const k = i % 8, bar = Math.floor(i / 8) % 4;
      if (k === 0) thump(b, t, .55); if (k === 1) thump(b, t, .32);
      note(b, 'sawtooth', [45, 45, 57, 45, 45, 57, 48, 46][k] - (bar === 3 ? 1 : 0), t, .004, .1, .16, {lp: 520 + bar * 120, q: 4});
      if (k === 0) [[57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59]][bar].forEach((m, j) => note(b, 'sawtooth', m + 12, t, .35, .035, .5, {hold: d * 6.5, lp: 1500, trem: 9, pan: (j - 1) * .4}));
      if (k % 2) shaker(b, t, .045);
      if (bar === 3 && k >= 4) note(b, 'square', 81 + k, t, .003, .03, .08, {lp: 3000});
    }}
  };
  function schedule() {
    if (!track || !bus) return;
    const T = TRACKS[track], d = 60 / T.bpm / 2, ahead = document.hidden ? 1.6 : .35;
    while (nextT < ctx.currentTime + ahead) { T.play(step, nextT, d, bus); nextT += d; step++; }
  }
  function startMusic() {
    if (!musicOn || !want || track === want || !musicInit()) return;
    if (ctx.state === 'suspended') { ctx.resume(); if (ctx.state !== 'running') return; }
    if (bus) { const old = bus; old.gain.setTargetAtTime(0, ctx.currentTime, .6); setTimeout(() => { old.disconnect(); if (old.src) old.src.stop(); }, 4000); }
    clearInterval(seqT); track = want; step = 0; nextT = ctx.currentTime + .2;
    const rec = clips['m_' + track];
    if (!rec && !TRACKS[track]) { bus = null; return; }   // no recording yet and no generated fallback for this moment: silence until it loads
    bus = ctx.createGain(); bus.gain.value = 0.0001; bus.gain.setTargetAtTime(rec ? REC_GAINS[track] || REC_GAIN : TRACKS[track].gain || 1, ctx.currentTime + .1, ONE_SHOT.has(track) ? .15 : .7); bus.connect(musicOut);
    if (rec) { const src = ctx.createBufferSource(); src.buffer = rec; src.loop = !ONE_SHOT.has(track); src.connect(bus); src.start(ctx.currentTime + .05); bus.src = src; return; }
    seqT = setInterval(schedule, 60); schedule();
  }
  function stopMusic() { clearInterval(seqT); seqT = null; if (bus) { const old = bus; old.gain.setTargetAtTime(0, ctx.currentTime, .5); setTimeout(() => { old.disconnect(); if (old.src) old.src.stop(); }, 3000); } bus = null; track = null; }
  function out(node, wet = .3, pan = 0) {
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(); if (p.pan) p.pan.value = pan;
    node.connect(p); p.connect(master); const w = ctx.createGain(); w.gain.value = wet; p.connect(w); w.connect(verb);
  }
  function env(g, t, a, peak, hold, rel) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.setValueAtTime(peak, t + a + hold); g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + rel); }
  function tone(type, f, t, a, peak, hold, rel, wet = .3, pan = 0) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); env(g, t, a, peak, hold, rel);
    o.connect(g); out(g, wet, pan); o.start(t); o.stop(t + a + hold + rel + .05); return o;
  }
  function bell(f, t, peak, len, wet = .45) { [[1, 1], [2.76, .45], [5.4, .25], [8.93, .12]].forEach(([m, a]) => tone('sine', f * m, t, .005, peak * a, 0, len / m ** .5, wet)); }
  function hiss(t, dur, from, to, peak, q = 1.2, wet = .2) {
    const s = ctx.createBufferSource(); s.buffer = noise; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q;
    bp.frequency.setValueAtTime(from, t); bp.frequency.exponentialRampToValueAtTime(to, t + dur); const g = ctx.createGain(); env(g, t, dur * .3, peak, 0, dur * .7);
    s.connect(bp); bp.connect(g); out(g, wet); s.start(t); s.stop(t + dur + .05);
  }
  function howlVoice(t, f0, dur, pan, peak) {
    const g = ctx.createGain(); env(g, t, dur * .22, peak, dur * .45, dur * .33);
    const vib = ctx.createOscillator(), vg = ctx.createGain(); vib.frequency.value = 5.2; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f0 * .03, t + dur * .6); vib.connect(vg);
    const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 750; f1.Q.value = 2.5;      // "oo" → "ah" formant
    f1.frequency.setValueAtTime(600, t); f1.frequency.linearRampToValueAtTime(950, t + dur * .5); f1.frequency.linearRampToValueAtTime(650, t + dur);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
    const saw = ctx.createOscillator(), sine = ctx.createOscillator(), sg = ctx.createGain(), pg = ctx.createGain(); saw.type = 'sawtooth'; sg.gain.value = .35; pg.gain.value = .7;
    for (const o of [saw, sine]) { const f = o.frequency; f.setValueAtTime(f0 * .6, t); f.exponentialRampToValueAtTime(f0, t + dur * .2); f.linearRampToValueAtTime(f0 * 1.07, t + dur * .62); f.exponentialRampToValueAtTime(f0 * .68, t + dur); vg.connect(f); o.start(t); o.stop(t + dur + .1); }
    saw.connect(f1); f1.connect(sg); sg.connect(lp); sine.connect(pg); pg.connect(lp); lp.connect(g); vib.start(t); vib.stop(t + dur + .1);
    out(g, .75, pan);
  }
  function crickets() {
    if (!ctx || !on) return; const t = ctx.currentTime + .02, f = 4200 + Math.random() * 600, pan = Math.random() * 1.6 - .8;
    for (let i = 0; i < 3; i++) tone('sine', f, t + i * .045, .004, .025, .012, .02, .15, pan);
    cricketT = setTimeout(crickets, 250 + Math.random() * 700);
  }
  return {
    get on() { return on; },
    set on(v) { on = !!v; if (master) master.gain.value = on ? vol : 0; if (!on) this.night(false); },
    unlock() { if (on) ready(); if (musicOn && want) { musicInit(); if (ctx && ctx.state === 'suspended') ctx.resume().then(startMusic); else startMusic(); } },
    music(name) { want = name || null; if (!want) { if (ctx) stopMusic(); return; } if (ctx && ctx.state === 'running') startMusic(); },
    get musicOn() { return musicOn; },
    /* lower the music while players talk, so voices stay clear */
    duck(on) { if (!musicOut || !musicOn) return; const v = on ? .1 : .34; if (musicOut.ducked !== v) { musicOut.ducked = v; musicOut.gain.setTargetAtTime(v, ctx.currentTime, on ? .08 : .6); } },
    usingRecorded(name) { return !!clips['m_' + name]; },
    clipInfo(k) { const b = clips[k]; return b ? {seconds: +b.duration.toFixed(2), channels: b.numberOfChannels, rate: b.sampleRate} : null; },
    // test hook: schedule `sec` seconds of a track at once (used to render it offline and measure levels)
    _render(name, sec) { if (!musicInit()) return; bus = ctx.createGain(); bus.gain.value = TRACKS[name].gain || 1; bus.connect(musicOut); track = name; step = 0; nextT = 0.05; const T = TRACKS[name], d = 60 / T.bpm / 2; while (nextT < sec) { T.play(step, nextT, d, bus); nextT += d; step++; } track = null; },
    set musicOn(v) { musicOn = !!v; if (!musicOn) { if (ctx) stopMusic(); } else this.unlock(); },
    // wolves wake: the recorded howl (client/audio/wolf-howl.mp3, 3.85 s); the synthesised pack below is the fallback
    howl() { if (!ready()) return; const t = ctx.currentTime + .05; if (clips.howl) { clip('howl', t, HOWL_GAIN, .18); return; } howlVoice(t, 430, 3.4, -.35, .5); howlVoice(t + .7, 540, 3, .4, .35); howlVoice(t + 1.5, 360, 3.2, 0, .3); },
    night(start = true) {
      clearTimeout(cricketT); cricketT = null; if (!start || !ready()) return;
      const t = ctx.currentTime + .05; bell(98, t, .35, 5, .6); hiss(t, 2.5, 300, 120, .05, .8, .5);
      setTimeout(crickets, 1800);
    },
    dawn() { if (!ready()) return; this.night(false); const t = ctx.currentTime + .05; bell(523, t, .25, 3.5); bell(784, t + .35, .15, 3);
      for (let i = 0; i < 3; i++) { const o = tone('sine', 2600, t + 1.2 + i * .22, .01, .05, .04, .06, .2, .5); o.frequency.exponentialRampToValueAtTime(4200, t + 1.32 + i * .22); } },
    toll() { if (!ready()) return; bell(147, ctx.currentTime + .05, .4, 6, .55); },
    love() { if (!ready()) return; const t = ctx.currentTime + .05; [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone('triangle', f, t + i * .13, .005, .16, 0, 1.6, .5, i % 2 ? .3 : -.3)); },
    turn() { if (!ready()) return; const t = ctx.currentTime + .02; tone('sine', 880, t, .01, .18, .05, .3, .2); tone('sine', 1320, t + .12, .01, .16, .05, .45, .25); },
    tick() { if (!ready()) return; const t = ctx.currentTime + .01; tone('square', 1800, t, .002, .04, 0, .03, 0); },
    flip() { if (!ready()) return; hiss(ctx.currentTime + .02, .45, 500, 3500, .12, 1.5, .15); },
    win() { if (!ready() || clips.m_win_village) return; /* the recorded endings replace the little jingle */ const t = ctx.currentTime + .05; [392, 493.88, 587.33, 783.99].forEach((f, i) => tone('triangle', f, t + i * .16, .01, .2, .2, 1.4, .4)); bell(1046.5, t + .7, .15, 3); }
  };
};
