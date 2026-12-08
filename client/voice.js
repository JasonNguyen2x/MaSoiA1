/* Ma Sói A1 — in-game voice: WebRTC audio mesh, signalled through the game WebSocket.
   Who hears whom comes from the server (you.hear / you.audience), so night rules are applied per peer:
   we only send our mic to peers in `audience` and only play peers in `hear`.
   The lower id always makes the offer, so there is never offer glare.
   ICE servers (STUN + TURN with short-lived credentials) come from GET {api}/api/turn, so voice also works
   on 4G and on networks that block UDP (TURN over TCP/TLS 443). Add ?relay=1 to the page URL to force TURN for testing. */
window.MSVoice = function (send, opt = {}) {
  const api = opt.api || '';
  const forceRelay = /[?&]relay=1(&|$)/.test(location.search);
  let ICE = {iceServers: [{urls: 'stun:stun.l.google.com:19302'}]}, iceUntil = 0, iceLoading = null, provider = 'stun-only';
  function loadIce() {
    if (Date.now() < iceUntil) return Promise.resolve();
    if (!iceLoading) iceLoading = fetch(api + '/api/turn', {cache: 'no-store'}).then(r => r.json()).then(j => {
      ICE = {iceServers: j.iceServers, iceTransportPolicy: forceRelay ? 'relay' : 'all'}; provider = j.provider || '?';
      iceUntil = Date.now() + Math.max(60, (j.ttl || 3600) - 600) * 1000;
    }).catch(e => { console.warn('turn', e); iceUntil = Date.now() + 30000; }).finally(() => { iceLoading = null; });
    return iceLoading;
  }
  loadIce();
  const peers = new Map(), retries = new Map();
  let want = new Set(), me = null, track = null, micOn = false, hear = new Set(), audience = new Set(), ctx = null, myMeter = null;
  const levels = new Map();
  // Voices are louder than an <audio> element allows (it stops at 100 %): each peer goes through a Web Audio gain
  // (VOICE_GAIN) into one shared limiter, so loud talkers do not clip. Chrome only feeds a remote WebRTC stream into
  // Web Audio while an element is also playing it, so the element keeps playing, muted. Until the AudioContext runs
  // (browsers start it on the first click) the element plays the voice directly as before.
  const VOICE_GAIN = 2.6;
  let bus = null;
  function voiceBus() {
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (!bus) {
        bus = ctx.createDynamicsCompressor();
        bus.threshold.value = -10; bus.knee.value = 6; bus.ratio.value = 12; bus.attack.value = .003; bus.release.value = .2;
        bus.connect(ctx.destination);
        ctx.addEventListener('statechange', () => { for (const id of peers.keys()) apply(id); });
      }
      return bus;
    } catch (e) { return null; }
  }

  function meter(stream, id) {
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      const src = ctx.createMediaStreamSource(stream), an = ctx.createAnalyser(); an.fftSize = 512; src.connect(an);
      const buf = new Uint8Array(an.fftSize);
      return () => { an.getByteTimeDomainData(buf); let s = 0; for (const v of buf) s += (v - 128) ** 2; levels.set(id, Math.sqrt(s / buf.length)); };
    } catch (e) { return () => {}; }
  }
  function peer(id) {
    if (peers.has(id)) return peers.get(id);
    const pc = new RTCPeerConnection(ICE), audio = new Audio(); audio.autoplay = true;
    const p = {pc, audio, sender: null, q: [], tick: null, gain: null, src: null};
    pc.onicecandidate = e => { if (e.candidate) send({t: 'rtc', to: id, data: {c: e.candidate}}); };
    pc.ontrack = e => {
      const st = e.streams[0] || new MediaStream([e.track]); audio.srcObject = st; audio.play().catch(() => {}); p.tick = meter(st, id);
      const b = voiceBus();
      if (b) try { p.src = ctx.createMediaStreamSource(st); p.gain = ctx.createGain(); p.gain.gain.value = 0; p.src.connect(p.gain); p.gain.connect(b); } catch (x) { p.gain = null; }
      apply(id);
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') retries.delete(id);
      if (pc.connectionState === 'failed') { // e.g. 4G NAT changed: rebuild the link, the offering side re-offers
        drop(id); const n = (retries.get(id) || 0) + 1; retries.set(id, n);
        if (me < id && n <= 4) setTimeout(() => { if (!peers.has(id) && want.has(id)) offer(id); }, 1000 * n);
      }
    };
    peers.set(id, p); return p;
  }
  async function offer(id) {
    await loadIce(); if (peers.has(id)) return;
    const p = peer(id), tr = p.pc.addTransceiver('audio', {direction: 'sendrecv'}); p.sender = tr.sender; apply(id);
    await p.pc.setLocalDescription(await p.pc.createOffer()); send({t: 'rtc', to: id, data: {d: p.pc.localDescription}});
  }
  async function signal(from, data) {
    try {
      if (data.d) {
        if (data.d.type === 'offer') { await loadIce(); if (peers.has(from)) drop(from); } // every offer starts a fresh link
        const p = peer(from), pc = p.pc;
        await pc.setRemoteDescription(data.d);
        for (const c of p.q.splice(0)) await pc.addIceCandidate(c).catch(() => {});
        if (data.d.type === 'offer') {
          const tr = pc.getTransceivers()[0]; if (tr) { tr.direction = 'sendrecv'; p.sender = tr.sender; apply(from); }
          await pc.setLocalDescription(await pc.createAnswer()); send({t: 'rtc', to: from, data: {d: pc.localDescription}});
        }
      } else if (data.c) {
        const p = peers.get(from); if (!p) return; if (p.pc.remoteDescription) await p.pc.addIceCandidate(data.c).catch(() => {}); else p.q.push(data.c);
      }
    } catch (e) { console.warn('voice', e); }
  }
  function drop(id) { const p = peers.get(id); if (!p) return; p.pc.close(); p.audio.srcObject = null; if (p.gain) { try { p.src.disconnect(); p.gain.disconnect(); } catch (e) {} } peers.delete(id); levels.delete(id); }
  function apply(id) {
    const p = peers.get(id); if (!p) return;
    if (p.sender) p.sender.replaceTrack(micOn && track && audience.has(id) ? track : null).catch(() => {});
    const on = hear.has(id), boosted = !!(p.gain && ctx && ctx.state === 'running');
    p.audio.muted = boosted || !on;                       // boosted: the element only keeps the stream flowing
    if (p.gain) p.gain.gain.setTargetAtTime(boosted && on ? VOICE_GAIN : 0, ctx.currentTime, .03);
  }
  return {
    /* call on every state: online humans other than me, plus the server's hearing rules */
    update(myId, others, hearIds, audienceIds) {
      me = myId; hear = new Set(hearIds); audience = new Set(audienceIds);
      want = new Set(others);
      for (const id of [...peers.keys()]) if (!want.has(id)) drop(id);
      for (const id of want) if (!peers.has(id) && me < id) offer(id);
      for (const id of peers.keys()) apply(id);
    },
    signal,
    async setMic(on) {
      if (on && !track) {
        const st = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: true, noiseSuppression: true, autoGainControl: true}});
        track = st.getAudioTracks()[0]; myMeter = meter(st, 'me');
      }
      micOn = on; if (track) track.enabled = on;
      for (const id of peers.keys()) apply(id);
      if (ctx && ctx.state === 'suspended') ctx.resume();
    },
    unlock() { try { voiceBus(); ctx.resume(); } catch (e) {} for (const p of peers.values()) p.audio.play().catch(() => {}); },
    get micOn() { return micOn; },
    /* ids currently talking (above a small level), 'me' included */
    speaking() {
      if (myMeter && micOn) myMeter(); for (const p of peers.values()) if (p.tick) p.tick();
      const out = new Set(); for (const [id, v] of levels) if (v > 6 && (id === 'me' ? micOn && audience.size : hear.has(id))) out.add(id); return out;
    },
    /* debug: how each voice is played right now (boosted through Web Audio, or the plain element fallback) */
    mix() { return [...peers.entries()].map(([id, p]) => ({id, ctx: ctx && ctx.state, elementMuted: p.audio.muted, gain: p.gain ? +p.gain.gain.value.toFixed(2) : null})); },
    stats() { return [...peers.entries()].map(([id, p]) => [id, p.pc.connectionState]); },
    get provider() { return provider + (forceRelay ? ' (relay only)' : ''); },
    /* how each link travels: 'host'/'srflx' = direct, 'relay' = through TURN */
    async routes() {
      const out = {};
      for (const [id, p] of peers) { try { const st = await p.pc.getStats(); let pair = null, cands = {};
        st.forEach(r => { if (r.type === 'candidate-pair' && r.state === 'succeeded' && (r.nominated || r.selected)) pair = r; if (r.type === 'local-candidate') cands[r.id] = r; });
        out[id] = pair && cands[pair.localCandidateId] ? cands[pair.localCandidateId].candidateType + '/' + (cands[pair.localCandidateId].relayProtocol || cands[pair.localCandidateId].protocol) : p.pc.connectionState; } catch (e) { out[id] = 'n/a'; } }
      return out;
    },
    leave() { for (const id of [...peers.keys()]) drop(id); if (track) track.stop(); track = null; micOn = false; }
  };
};
