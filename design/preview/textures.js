/* Ma Sói A1 — procedural PBR-style textures (no image files, all generated at load).
   Each maker returns a canvas; MSTex.tex() wraps it as a THREE texture. */
window.MSTex = (() => {
  const perm = new Uint8Array(512);
  { let s = 1301; for (let i = 0; i < 256; i++) perm[i] = i;
    for (let i = 255; i > 0; i--) { s = s * 16807 % 2147483647; const j = s % (i + 1); const t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
    for (let i = 0; i < 256; i++) perm[i + 256] = perm[i]; }
  let seed = 99;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const fade = t => t * t * (3 - 2 * t);
  const md = (a, p) => ((a % p) + p) % p;
  const h = (x, y, p) => perm[(perm[md(x, p) & 255] + md(y, p)) & 511] / 255;
  function vn(x, y, p) {
    const xi = Math.floor(x), yi = Math.floor(y), u = fade(x - xi), v = fade(y - yi);
    return (h(xi, yi, p) * (1 - u) + h(xi + 1, yi, p) * u) * (1 - v) + (h(xi, yi + 1, p) * (1 - u) + h(xi + 1, yi + 1, p) * u) * v;
  }
  function fbm(x, y, p, oct = 4) {
    let a = 0, f = 1, amp = .5, n = 0;
    for (let o = 0; o < oct; o++) { a += vn(x * f, y * f, p * f) * amp; n += amp; f *= 2; amp *= .5; }
    return a / n;
  }
  const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const cl = v => Math.max(0, Math.min(1, v));
  function canvas(w, h2 = w) { const c = document.createElement('canvas'); c.width = w; c.height = h2; return c; }
  /* fill every pixel from fn(u,v) → [r,g,b] using tileable noise */
  function field(w, hh, fn) {
    const c = canvas(w, hh), x = c.getContext('2d'), im = x.createImageData(w, hh), d = im.data;
    for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) {
      const col = fn(i / w, j / hh), k = (j * w + i) * 4;
      d[k] = col[0]; d[k + 1] = col[1]; d[k + 2] = col[2]; d[k + 3] = 255;
    }
    x.putImageData(im, 0, 0); return c;
  }
  const M = {};
  M.grass = () => { const a = hex('#2b4a22'), b = hex('#5f7f36'), y = hex('#8a8a45');
    return field(256, 256, (u, v) => { const n = fbm(u * 8, v * 8, 8), m = fbm(u * 32, v * 32, 32, 2);
      return mix(mix(a, b, cl(n * 1.3 - .1)), y, cl((m - .62) * 3)); }); };
  M.dirt = () => { const a = hex('#5e4430'), b = hex('#a88358'), c2 = hex('#c4a379');
    const c = field(256, 256, (u, v) => { const n = fbm(u * 6, v * 6, 6), m = fbm(u * 40, v * 40, 40, 2);
      return mix(mix(a, b, cl(n * 1.4 - .15)), c2, cl((m - .6) * 2.5)); });
    const x = c.getContext('2d'); for (let i = 0; i < 260; i++) { const r = 1 + rnd() * 3; x.fillStyle = `rgba(${90 + rnd() * 80 | 0},${80 + rnd() * 60 | 0},${60 + rnd() * 50 | 0},.8)`; x.beginPath(); x.ellipse(rnd() * 256, rnd() * 256, r, r * .7, rnd() * 3, 0, 7); x.fill(); }
    return c; };
  M.stone = () => { const c = field(256, 256, (u, v) => { const n = fbm(u * 10, v * 10, 10); const g = 105 + n * 70; return [g + 6, g, g - 8]; });
    const x = c.getContext('2d'); x.strokeStyle = 'rgba(40,34,28,.85)'; x.lineWidth = 3;
    for (let r = 0; r < 4; r++) { const y = r * 64; x.beginPath(); x.moveTo(0, y); x.lineTo(256, y); x.stroke();
      for (let k = 0; k < 3; k++) { const xx = ((k * 96 + (r % 2) * 48) % 256); x.beginPath(); x.moveTo(xx, y); x.lineTo(xx, y + 64); x.stroke(); } }
    for (let i = 0; i < 14; i++) { x.fillStyle = `rgba(${rnd() < .5 ? '255,250,235' : '20,18,15'},${.05 + rnd() * .08})`; x.fillRect((rnd() * 4 | 0) * 64, (rnd() * 4 | 0) * 64, 64, 64); }
    return c; };
  M.tiles = () => { const W = 512, c = canvas(W), x = c.getContext('2d'); x.fillStyle = '#3b1a12'; x.fillRect(0, 0, W, W);
    const rows = 16, cols = 16, tw = W / cols, th = W / rows;
    for (let r = 0; r < rows; r++) for (let k = -1; k <= cols; k++) {
      const cx = k * tw + (r % 2) * tw / 2, y = r * th, base = hex(['#93412a', '#a24c2f', '#874026', '#9a5a36'][(rnd() * 4) | 0]);
      const g = x.createLinearGradient(0, y, 0, y + th * 1.25); g.addColorStop(0, `rgb(${base.map(v => v * 1.15 | 0)})`); g.addColorStop(.75, `rgb(${base})`); g.addColorStop(1, `rgb(${base.map(v => v * .45 | 0)})`);
      x.fillStyle = g; x.beginPath(); x.moveTo(cx + 2, y); x.lineTo(cx + tw - 2, y); x.lineTo(cx + tw - 2, y + th); x.quadraticCurveTo(cx + tw / 2, y + th * 1.35, cx + 2, y + th); x.closePath(); x.fill(); }
    const d = x.getImageData(0, 0, W, W), p = d.data;
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const m = fbm(i / W * 6, j / W * 6, 6), k = (j * W + i) * 4, t = cl((m - .55) * 3) * .7;
      p[k] = p[k] * (1 - t) + 52 * t; p[k + 1] = p[k + 1] * (1 - t) + 62 * t; p[k + 2] = p[k + 2] * (1 - t) + 36 * t; }
    x.putImageData(d, 0, 0); return c; };
  M.lacquer = () => { const a = hex('#5a170f'), b = hex('#8e2e1c');
    return field(128, 256, (u, v) => { const n = fbm(u * 2, v * 24, 2), s = fbm(u * 16, v * 2, 16, 2); return mix(a, b, cl(n * .9 + s * .3)); }); };
  M.wood = () => { const a = hex('#3e2a1a'), b = hex('#7a5636');
    return field(128, 256, (u, v) => { const n = fbm(u * 3, v * 30, 3), r = Math.sin((u * 18 + n * 6) * Math.PI) * .5 + .5; return mix(a, b, cl(n * .6 + r * .4)); }); };
  M.plaster = () => { const a = hex('#d9d0b9'), b = hex('#9b9275'), m2 = hex('#5d6a46');
    const c = field(256, 256, (u, v) => { const n = fbm(u * 5, v * 5, 5), s = fbm(u * 3, v * 12, 3);
      let col = mix(a, b, cl((n - .45) * 1.6)); col = mix(col, b, cl((s - .6) * 2) * .6); return mix(col, m2, cl((v - .82) * 5) * cl(n * 1.5) * .7); });
    const x = c.getContext('2d'); x.strokeStyle = 'rgba(70,60,45,.35)'; x.lineWidth = 1;
    for (let i = 0; i < 6; i++) { let px = rnd() * 256, py = rnd() * 256; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += (rnd() - .5) * 26; py += rnd() * 16; x.lineTo(px, py); } x.stroke(); }
    return c; };
  M.thatch = () => { const c = canvas(256), x = c.getContext('2d'); x.fillStyle = '#5c4320'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5200; i++) { const px = rnd() * 256, py = rnd() * 256, l = 10 + rnd() * 22, t = rnd();
      x.strokeStyle = `rgb(${120 + t * 90 | 0},${90 + t * 70 | 0},${40 + t * 40 | 0})`; x.lineWidth = .6 + rnd() * 1.2;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + (rnd() - .5) * 4, py + l); x.stroke(); }
    return c; };
  M.bark = () => { const a = hex('#2c2219'), b = hex('#6b5844');
    return field(128, 256, (u, v) => { const n = fbm(u * 10, v * 3, 10), r = fbm(u * 24, v * 1.5, 24, 2); return mix(a, b, cl(n * .7 + (r > .55 ? .35 : 0))); }); };
  M.bamboo = () => { const c = field(64, 256, (u, v) => { const n = fbm(u * 4, v * 8, 4, 2); return mix(hex('#6f8a32'), hex('#a9b552'), cl(n * 1.2 - .1)); });
    const x = c.getContext('2d'); for (let y = 0; y < 256; y += 64) { x.fillStyle = 'rgba(50,60,20,.75)'; x.fillRect(0, y, 64, 4); x.fillStyle = 'rgba(220,230,160,.5)'; x.fillRect(0, y + 4, 64, 2); }
    return c; };
  /* alpha leaf clusters for instanced cards */
  function leaves(kind) { const c = canvas(256), x = c.getContext('2d');
    const cols = kind === 'bamboo' ? ['#58823a', '#6f9a42', '#3f6a2c', '#86a84f'] : ['#2f5a26', '#3d6e2c', '#4f8236', '#27491f', '#6c9440'];
    const n = kind === 'bamboo' ? 34 : 46;
    for (let i = 0; i < n; i++) { const a = rnd() * 6.283, r = rnd() * 86, px = 128 + Math.cos(a) * r, py = 128 + Math.sin(a) * r;
      x.save(); x.translate(px, py); x.rotate(kind === 'bamboo' ? a * .3 + 1.3 : rnd() * 6.283);
      const L = kind === 'bamboo' ? 46 + rnd() * 26 : 20 + rnd() * 12, Wd = kind === 'bamboo' ? 5 + rnd() * 2 : 10 + rnd() * 5;
      x.fillStyle = cols[(rnd() * cols.length) | 0]; x.beginPath(); x.moveTo(-L / 2, 0); x.quadraticCurveTo(0, -Wd, L / 2, 0); x.quadraticCurveTo(0, Wd, -L / 2, 0); x.fill();
      x.strokeStyle = 'rgba(200,220,150,.25)'; x.lineWidth = 1; x.beginPath(); x.moveTo(-L / 2, 0); x.lineTo(L / 2, 0); x.stroke(); x.restore(); }
    return c; }
  M.leafBanyan = () => leaves('banyan');
  M.leafBamboo = () => leaves('bamboo');
  M.mat = () => { const c = canvas(128), x = c.getContext('2d'); x.fillStyle = '#c8ab6a'; x.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 2) { x.fillStyle = `rgba(${y % 4 ? '90,70,30' : '240,220,160'},.35)`; x.fillRect(0, y, 128, 1); }
    x.fillStyle = 'rgba(160,40,30,.85)'; for (const y of [8, 14, 110, 116]) x.fillRect(0, y, 128, 4);
    x.fillStyle = 'rgba(40,90,60,.8)'; for (const y of [20, 104]) x.fillRect(0, y, 128, 3);
    return c; };
  M.fabric = () => field(128, 128, (u, v) => { const n = fbm(u * 8, v * 8, 8, 3), w = ((u * 128 | 0) + (v * 128 | 0)) % 2 ? 10 : 0; const g = 200 + n * 45 + w; return [g, g, g]; });
  M.hat = () => { const c = canvas(64, 256), x = c.getContext('2d'); x.fillStyle = '#dcc78f'; x.fillRect(0, 0, 64, 256);
    for (let y = 0; y < 256; y += 14) { x.fillStyle = 'rgba(120,95,45,.45)'; x.fillRect(0, y, 64, 2); }
    for (let i = 0; i < 64; i += 4) { x.fillStyle = 'rgba(255,245,210,.25)'; x.fillRect(i, 0, 1, 256); }
    return c; };
  M.lantern = color => { const c = canvas(128), x = c.getContext('2d'); x.fillStyle = color; x.fillRect(0, 0, 128, 128);
    const g = x.createLinearGradient(0, 0, 128, 0); g.addColorStop(0, 'rgba(0,0,0,.25)'); g.addColorStop(.5, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(0,0,0,.25)');
    for (let i = 0; i < 8; i++) { x.fillStyle = g; x.fillRect(i * 16, 0, 16, 128); x.fillStyle = 'rgba(60,20,10,.6)'; x.fillRect(i * 16, 0, 1.5, 128); }
    x.fillStyle = 'rgba(250,210,90,.8)'; x.fillRect(0, 10, 128, 4); x.fillRect(0, 114, 128, 4);
    return c; };
  M.water = () => field(256, 256, (u, v) => { const n = fbm(u * 12, v * 12, 12, 3); const g = 128 + (n - .5) * 200; return [g, g, g]; });
  M.moon = () => field(128, 128, (u, v) => { const n = fbm(u * 4, v * 4, 4), m = fbm(u * 16, v * 16, 16, 2); const g = 200 + n * 40 - (m > .62 ? 40 : 0); return [g, g - 3, g - 15]; });
  M.flame = () => { const c = canvas(64, 128), x = c.getContext('2d'), g = x.createRadialGradient(32, 92, 2, 32, 80, 60);
    g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(.25, 'rgba(255,190,80,.9)'); g.addColorStop(.6, 'rgba(240,90,20,.45)'); g.addColorStop(1, 'rgba(180,30,0,0)');
    x.fillStyle = g; x.beginPath(); x.moveTo(32, 2); x.bezierCurveTo(56, 50, 62, 100, 32, 126); x.bezierCurveTo(2, 100, 8, 50, 32, 2); x.fill(); return c; };
  M.soft = () => { const c = canvas(128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return c; };
  M.cloud = () => { const c = canvas(256, 128), x = c.getContext('2d');
    for (let i = 0; i < 26; i++) { const px = 40 + rnd() * 176, py = 50 + rnd() * 40, r = 18 + rnd() * 30, g = x.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 128); }
    return c; };
  M.drum = () => field(128, 128, (u, v) => { const n = fbm(u * 6, v * 6, 6); const r = Math.hypot(u - .5, v - .5); const g = r > .46 ? 70 : 190 + n * 40; return [g, g * .85, g * .62]; });

  const cache = {};
  function tex(name, o = {}) {
    const key = name + (o.color || '') + (o.srgb === false ? 'L' : 'S');
    if (!cache[key]) { const c = o.color ? M[name](o.color) : M[name](); const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; if (o.srgb !== false) t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; cache[key] = t; }
    const t = cache[key]; if (o.rep) { const c = t.clone(); c.repeat.set(o.rep[0], o.rep[1]); c.needsUpdate = true; return c; }
    return t;
  }
  return {tex, fbm, vn};
})();
