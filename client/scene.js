/* Ma Sói A1 — Làng Gốc Đa, 3D setting preview (three.js r128).
   Everything is built in code: geometry + procedural textures from textures.js.
   window.MSScene(stage, canvas, data, {low}) → { view(v), setPlayers(list), relabel(txt), onPick } */
window.MSScene = function (stage, cv, D, opt = {}) {
  const low = !!opt.low;
  const T = THREE, X = MSTex;
  const C = h => new T.Color(h).convertSRGBToLinear();
  let seed = 20261208; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new T.WebGLRenderer({canvas: cv, antialias: !low, powerPreference: 'high-performance'});
  renderer.setPixelRatio(low ? 1 : Math.min(devicePixelRatio, 1.75)); // adapt() lowers it if the device can't keep up
  renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !low; renderer.info.autoReset = false; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(40, 1, .1, 900); cam.position.set(10.5, 6.6, 12.8);
  const ctl = new T.OrbitControls(cam, cv);
  Object.assign(ctl, {enableDamping: true, minDistance: 6, maxDistance: 52, maxPolarAngle: 1.47, autoRotateSpeed: .3, enablePan: false});
  ctl.target.set(0, 1.3, -2.5);

  const std = o => new T.MeshStandardMaterial(o);
  const mesh = (g, m, x = 0, y = 0, z = 0, par = scene, shadow = true) => { const me = new T.Mesh(g, m); me.position.set(x, y, z); me.castShadow = me.receiveShadow = shadow; par.add(me); return me; };
  const grp = (x, y, z, par = scene) => { const g = new T.Group(); g.position.set(x, y, z); par.add(g); return g; };
  const tx = (n, rep, o = {}) => X.tex(n, Object.assign({rep}, o));

  /* ---------- materials ---------- */
  const M = {
    grass: std({map: tx('grass', [16, 16]), roughness: 1}),
    dirt: std({map: tx('dirt', [6, 6]), bumpMap: tx('dirt', [6, 6]), bumpScale: .05, roughness: 1}),
    path: std({map: tx('dirt', [6, 1.2]), bumpMap: tx('dirt', [6, 1.2]), bumpScale: .05, roughness: 1}),
    stone: std({map: tx('stone', [4, 2]), bumpMap: tx('stone', [4, 2]), bumpScale: .06, roughness: .95}),
    stoneS: std({map: tx('stone', [1, 1]), roughness: .95}),
    tiles: std({map: X.tex('tiles'), bumpMap: X.tex('tiles'), bumpScale: .08, roughness: .78, side: T.DoubleSide}),
    lacquer: std({map: tx('lacquer', [1, 2]), roughness: .42, metalness: .05}),
    lacq: std({map: tx('lacquer', [4, 1]), roughness: .45}),
    wood: std({map: tx('wood', [3, 1]), bumpMap: tx('wood', [3, 1]), bumpScale: .03, roughness: .85}),
    woodV: std({map: tx('wood', [1, 1]), roughness: .85}),
    plaster: std({map: tx('plaster', [2, 1]), bumpMap: tx('plaster', [2, 1]), bumpScale: .03, roughness: .97}),
    thatch: std({map: X.tex('thatch'), bumpMap: X.tex('thatch'), bumpScale: .12, roughness: 1, side: T.DoubleSide}),
    straw: std({map: tx('thatch', [3, 1]), bumpMap: tx('thatch', [3, 1]), bumpScale: .1, roughness: 1}),
    bark: std({map: tx('bark', [3, 2]), bumpMap: tx('bark', [3, 2]), bumpScale: .12, roughness: 1}),
    gold: std({color: C('#c9973a'), metalness: .85, roughness: .32}),
    glaze: std({color: C('#3d7a62'), metalness: .25, roughness: .35}),
    redCloth: std({color: C('#b3261e'), roughness: .8}),
    canopy: std({color: C('#1f3d1c'), roughness: 1}),
    mat: std({map: X.tex('mat'), roughness: .95}),
    jar: std({color: C('#3a2a1e'), roughness: .3, metalness: .1}),
    fabric: X.tex('fabric')
  };
  const glows = []; // {m, n: night intensity, d: day intensity}
  const glowMat = (col, n, d, extra = {}) => { const m = std(Object.assign({color: C(col), emissive: C(col), emissiveIntensity: n, roughness: .6}, extra)); glows.push({m, n, d}); return m; };

  /* ---------- sky ---------- */
  const SKY = {nt: C('#030817'), nb: C('#1a2a45'), nh: C('#2b3550'), dt: C('#2f6fb5'), db: C('#bcd5e0'), dh: C('#f1d7a8')};
  const skyU = {top: {value: SKY.nt.clone()}, bot: {value: SKY.nb.clone()}, hor: {value: SKY.nh.clone()}};
  const skyMat = u => new T.ShaderMaterial({side: T.BackSide, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 top;uniform vec3 bot;uniform vec3 hor;varying vec3 p;void main(){float h=clamp(p.y,0.,1.);vec3 c=mix(bot,top,pow(h*1.4,.7));c=mix(c,hor,exp(-abs(p.y)*9.)*.55);if(p.y<0.)c=bot;gl_FragColor=linearToOutputTexel(vec4(c,1.));}'});
  const sky = new T.Mesh(new T.SphereGeometry(500, 48, 24), skyMat(skyU)); sky.renderOrder = -1; scene.add(sky);
  scene.fog = new T.FogExp2(SKY.nb.clone(), .0085);

  /* image-based light: night & day environment maps rendered from the sky */
  const pmrem = new T.PMREMGenerator(renderer);
  const envFrom = (t, b, hz) => { const s = new T.Scene(); s.add(new T.Mesh(new T.SphereGeometry(50, 32, 16), skyMat({top: {value: t}, bot: {value: b}, hor: {value: hz}}))); return pmrem.fromScene(s, .04).texture; };
  const envN = envFrom(C('#0b1830'), C('#141c26'), C('#1d2a40')), envD = envFrom(C('#5d93cf'), C('#56603e'), C('#e8d9b8'));
  scene.environment = low ? null : envN;

  const starPos = []; for (let i = 0; i < 1400; i++) { const u = rnd() * 6.283, v = .05 + Math.pow(rnd(), .7) * 1.45, r = 420; starPos.push(Math.cos(u) * Math.cos(v) * r, Math.sin(v) * r, Math.sin(u) * Math.cos(v) * r); }
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(starPos, 3));
  const stars = new T.Points(sg, new T.PointsMaterial({color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false})); scene.add(stars);
  const soft = X.tex('soft');
  const orb = (pos, col, r, hs, map) => { const m = new T.Mesh(new T.SphereGeometry(r, 32, 20), new T.MeshBasicMaterial(Object.assign({color: C(col), fog: false, transparent: true}, map ? {map} : {}))); m.position.copy(pos); scene.add(m);
    const h = new T.Sprite(new T.SpriteMaterial({map: soft, color: C(col), fog: false, transparent: true, blending: T.AdditiveBlending, depthWrite: false})); h.scale.set(hs, hs, 1); h.position.copy(pos); scene.add(h); return [m, h]; };
  const moonP = new T.Vector3(-160, 150, -280), sunP = new T.Vector3(220, 170, -160);
  const moon = orb(moonP, '#f4f0dc', 11, 110, X.tex('moon')), sun = orb(sunP, '#fff0c0', 13, 190);
  const cloudT = X.tex('cloud'), clouds = [];
  for (let i = 0; i < 9; i++) { const a = rnd() * 6.283, s = new T.Sprite(new T.SpriteMaterial({map: cloudT, transparent: true, fog: false, depthWrite: false, opacity: .4}));
    s.position.set(Math.cos(a) * 330, 70 + rnd() * 80, Math.sin(a) * 330); s.scale.set(170 + rnd() * 90, 70 + rnd() * 30, 1); scene.add(s); clouds.push(s); }

  /* ---------- lights ---------- */
  const hemi = new T.HemisphereLight(C('#3b5a8f'), C('#14191e'), .3); scene.add(hemi);
  const dir = new T.DirectionalLight(0xffffff, .6); dir.castShadow = true; dir.shadow.mapSize.set(2048, 2048);
  Object.assign(dir.shadow.camera, {left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 300}); dir.shadow.bias = -.0005; dir.shadow.normalBias = .03; dir.shadow.camera.updateProjectionMatrix(); scene.add(dir);
  const fire = new T.PointLight(C('#ff8a3a'), 2.6, 30, 2); fire.position.set(0, 1.4, 0); fire.castShadow = !low; fire.shadow.mapSize.set(512, 512); fire.shadow.bias = -.004; scene.add(fire);

  /* ---------- land, paddies, karst ---------- */
  const water = mesh(new T.CircleGeometry(320, 72), std({color: C('#2d4c52'), roughness: .06, metalness: .35, bumpMap: tx('water', [60, 60], {srgb: false}), bumpScale: .03, envMapIntensity: 1.3}), 0, -.06, 0, scene, false);
  water.rotation.x = -Math.PI / 2; water.receiveShadow = true;
  for (let r = 34; r < 104; r += 9) { const d = mesh(new T.TorusGeometry(r, .45, 4, 96), M.grass, 0, -.08, 0, scene, false); d.rotation.x = -Math.PI / 2; d.scale.z = .35; }
  for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, b = mesh(new T.BoxGeometry(76, .3, .8), M.grass, Math.cos(a) * 66, -.05, Math.sin(a) * 66, scene, false); b.rotation.y = -a; }
  mesh(new T.CylinderGeometry(27.5, 29, .6, 64), M.grass, 0, -.29, 0);
  const yard = mesh(new T.CircleGeometry(9.4, 64), M.dirt, 0, .015, 0); yard.rotation.x = -Math.PI / 2; yard.castShadow = false;
  mesh(new T.BoxGeometry(16, .03, 2.8), M.path, -17.2, .016, 0).castShadow = false;
  mesh(new T.BoxGeometry(3.2, .03, 2.6), M.path, 0, .016, -10.4).castShadow = false;

  /* blade geometry: n tapered blades in a tuft, vertex-coloured dark base → light tip */
  function bladeGeo(n, h, w, base, tip) {
    const pos = [], col = [], idx = []; const cb = C(base), ct = C(tip); let v0 = 0;
    for (let b = 0; b < n; b++) { const a = b / n * Math.PI + rnd() * .4, lean = (rnd() - .5) * .5, ox = (rnd() - .5) * w * 2, oz = (rnd() - .5) * w * 2;
      for (let s = 0; s <= 3; s++) { const t = s / 3, ww = w * (1 - t) * .5, lx = Math.sin(lean) * h * t * t;
        for (const sd of [-1, 1]) { pos.push(ox + Math.cos(a) * ww * sd + lx, h * t, oz + Math.sin(a) * ww * sd); const c = cb.clone().lerp(ct, t); col.push(c.r, c.g, c.b); } }
      for (let s = 0; s < 3; s++) { const a0 = v0 + s * 2; idx.push(a0, a0 + 1, a0 + 3, a0, a0 + 3, a0 + 2); } v0 += 8; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const windU = {value: 0};
  const windMat = () => { const m = std({vertexColors: true, side: T.DoubleSide, roughness: .9});
    m.onBeforeCompile = s => { s.uniforms.uTime = windU; s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph=instanceMatrix[3].x*.35+instanceMatrix[3].z*.27;\n#else\nfloat ph=0.;\n#endif\ntransformed.x+=sin(uTime*1.6+ph)*.06*position.y*position.y;transformed.z+=cos(uTime*1.2+ph)*.04*position.y*position.y;'); };
    return m; };
  const blocked = (x, z) => (x > -8.6 && x < 8.6 && z < -9.6 && z > -21) || (z > -1.8 && z < 1.8 && x < -8.8) || (Math.abs(x) < 2 && z < -8.6 && z > -12) || Math.hypot(x - 12.5, z + 6) < 2.6 || HOUSES.some(([a, r]) => Math.hypot(x - Math.cos(a) * r, z - Math.sin(a) * r) < 3.4);
  const HOUSES = [[.55, 17.2], [1.3, 17.6], [2.05, 16.6], [2.7, 17.6], [3.85, 17.2]];
  const o3 = new T.Object3D();
  { const N = low ? 1600 : 9000, g = new T.InstancedMesh(bladeGeo(3, .55, .07, '#1f3a16', '#8fae4c'), windMat(), N); let k = 0;
    while (k < N) { const a = rnd() * 6.283, r = 9.6 + Math.sqrt(rnd()) * 17.4, x = Math.cos(a) * r, z = Math.sin(a) * r; if (blocked(x, z)) continue;
      o3.position.set(x, 0, z); o3.rotation.set(0, rnd() * 6.283, 0); const s = .6 + rnd() * .9; o3.scale.set(s, s * (.7 + rnd() * .7), s); o3.updateMatrix(); g.setMatrixAt(k, o3.matrix);
      const v = .75 + rnd() * .4; g.setColorAt(k, new T.Color(v, v * (.95 + rnd() * .1), v * .85)); k++; }
    g.receiveShadow = true; scene.add(g); }
  if (!low) { const N = 5000, g = new T.InstancedMesh(bladeGeo(6, .75, .1, '#2d4a1c', '#a9c25a'), windMat(), N); let k = 0;
    while (k < N) { const x = (rnd() - .5) * 170, z = (rnd() - .5) * 170, r = Math.hypot(x, z); if (r < 31 || r > 84) continue;
      const gx = Math.round(x / 1.3) * 1.3 + (rnd() - .5) * .2, gz = Math.round(z / 1.3) * 1.3 + (rnd() - .5) * .2;
      o3.position.set(gx, -.08, gz); o3.rotation.set(0, rnd() * 6.283, 0); const s = .8 + rnd() * .5; o3.scale.set(s, s, s); o3.updateMatrix(); g.setMatrixAt(k, o3.matrix); k++; }
    scene.add(g); }

  const karstM = std({vertexColors: true, roughness: 1, flatShading: true});
  { const rock = C('#3a4644'), veg = C('#34502c'), dark = C('#1f2a29');
    for (let i = 0; i < 26; i++) { const g = new T.IcosahedronGeometry(1, 3), p = g.attributes.position, cols = [];
      for (let v = 0; v < p.count; v++) { let x = p.getX(v), y = p.getY(v), z = p.getZ(v); const n = X.fbm((x + 2) * 1.6 + i * 3, (y + 2) * 2.4 + z, 64, 3), r = .78 + n * .5;
        x *= r; z *= r; y = y < -.2 ? -.2 : y * (1 + (n - .5) * .3); p.setXYZ(v, x, y, z);
        const c = dark.clone().lerp(rock, Math.min(1, (y + .2) * 1.4)).lerp(veg, Math.max(0, Math.min(1, (y - .2) * 2.2 + (n - .5)))); cols.push(c.r, c.g, c.b); }
      g.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); g.computeVertexNormals();
      const a = i / 26 * 6.283 + rnd() * .2, r = 120 + rnd() * 90, h = 30 + rnd() * 45, w = 9 + rnd() * 12;
      const k = mesh(g, karstM, Math.cos(a) * r, h * .18, Math.sin(a) * r, scene, false); k.scale.set(w, h, w * (.7 + rnd() * .5)); k.rotation.y = rnd() * 6; } }

  /* ---------- helpers: roofs, lanterns, text plates ---------- */
  function hipRoof(W, Dp, H, lift, mat, tile = 4) {
    const Rx = Math.max(0, W - Dp * .9), ns = 18, nt = 9, slope = Math.hypot(Dp, H);
    const faces = [[s => [-W + 2 * W * s, 0, Dp], s => [-Rx + 2 * Rx * s, H, 0], 2 * W], [s => [W - 2 * W * s, 0, -Dp], s => [Rx - 2 * Rx * s, H, 0], 2 * W],
      [s => [W, 0, Dp - 2 * Dp * s], () => [Rx, H, 0], 2 * Dp], [s => [-W, 0, -Dp + 2 * Dp * s], () => [-Rx, H, 0], 2 * Dp]];
    const pos = [], uv = [], idx = []; let base = 0;
    for (const [E, R, len] of faces) {
      for (let j = 0; j <= nt; j++) { const t = j / nt; for (let i = 0; i <= ns; i++) { const s = i / ns, e = E(s), r = R(s);
        const y = H * Math.pow(t, 1.45) + lift * Math.pow(Math.abs(2 * s - 1), 7) * Math.pow(1 - t, 2.2);
        pos.push(e[0] + (r[0] - e[0]) * t, y, e[2] + (r[2] - e[2]) * t); uv.push(s * len / tile, t * slope / tile); } }
      for (let j = 0; j < nt; j++) for (let i = 0; i < ns; i++) { const a = base + j * (ns + 1) + i, c = a + ns + 1; idx.push(a, a + 1, c + 1, a, c + 1, c); }
      base += (nt + 1) * (ns + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
  }
  const curve = (pts, r, m, par, seg = 24) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), seg, r, 8), m, 0, 0, 0, par);
  const lanternGeo = new T.LatheGeometry([[0, -.3], [.13, -.29], [.25, -.19], [.3, 0], [.25, .19], [.13, .29], [0, .3]].map(p => new T.Vector2(p[0], p[1])), 16);
  const LR = glowMat('#ffffff', 2.4, .35, {map: X.tex('lantern', {color: '#c22a1c'}), emissiveMap: X.tex('lantern', {color: '#c22a1c'}), color: C('#ffffff')});
  const LG = glowMat('#ffffff', 2.4, .35, {map: X.tex('lantern', {color: '#e8a23a'}), emissiveMap: X.tex('lantern', {color: '#e8a23a'}), color: C('#ffffff')});
  const capM = std({color: C('#2a1a10'), roughness: .7});
  const lantern = (x, y, z, red = true, par = scene, s = 1) => { const g = grp(x, y, z, par); g.scale.setScalar(s);
    mesh(lanternGeo, red ? LR : LG, 0, 0, 0, g, false); mesh(new T.CylinderGeometry(.14, .14, .06, 12), capM, 0, .32, 0, g, false); mesh(new T.CylinderGeometry(.14, .14, .06, 12), capM, 0, -.32, 0, g, false);
    mesh(new T.CylinderGeometry(.015, .015, .35, 4), std({color: C(red ? '#e8b440' : '#b3261e')}), 0, -.52, 0, g, false); return g; };
  const plate = (txt, w, h, fs, bg, fg) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = fg; x.lineWidth = 6; x.strokeRect(10, 10, w - 20, h - 20);
    x.fillStyle = fg; x.font = `600 ${fs}px Lexend,"Be Vietnam Pro",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, w / 2, h / 2 + 3);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; };

  /* ---------- đình làng ---------- */
  const dinh = grp(0, 0, -15.2);
  mesh(new T.BoxGeometry(16, .8, 9.6), M.stone, 0, .4, 0, dinh);
  [[5, .27, 5.25], [4, .54, 5.0]].forEach(([w, y, z]) => mesh(new T.BoxGeometry(w, .27, .6), M.stoneS, 0, y - .13, z, dinh));
  const PX = [-6, -3, 0, 3, 6], PZ = [-3.4, 0, 3.4];
  for (const x of PX) for (const z of PZ) { mesh(new T.CylinderGeometry(.34, .4, .22, 12), M.stoneS, x, .91, z, dinh); mesh(new T.CylinderGeometry(.21, .24, 3.5, 16), M.lacquer, x, 2.77, z, dinh); }
  for (const z of PZ) mesh(new T.BoxGeometry(12.8, .32, .3), M.lacq, 0, 4.36, z, dinh);
  for (const x of PX) mesh(new T.BoxGeometry(.3, .32, 7.4), M.lacq, x, 4.36, 0, dinh);
  mesh(new T.BoxGeometry(12.6, 3.5, .18), M.wood, 0, 2.77, -3.4, dinh);
  for (const sx of [-1, 1]) mesh(new T.BoxGeometry(.18, 3.5, 6.8), M.wood, sx * 6, 2.77, 0, dinh);
  const inner = glowMat('#ffb05a', 1.1, .08, {color: C('#3a1a10')}); mesh(new T.PlaneGeometry(11.6, 3), inner, 0, 2.6, -3.28, dinh, false);
  mesh(new T.BoxGeometry(3.4, 1.3, 1.2), M.lacquer, 0, 1.45, -2.4, dinh);
  mesh(new T.CylinderGeometry(.35, .28, .5, 16), M.gold, 0, 2.35, -2.4, dinh);
  for (const x of [-1.2, 1.2]) { mesh(new T.CylinderGeometry(.06, .06, .5, 8), std({color: C('#efe6cf')}), x, 2.35, -2.3, dinh); mesh(new T.SphereGeometry(.05, 8, 6), glowMat('#ffb547', 4, 1.5), x, 2.66, -2.3, dinh, false); }
  const roof = hipRoof(8.8, 5.6, 3.1, 1.25, M.tiles); roof.position.y = 4.5; dinh.add(roof);
  mesh(new T.BoxGeometry(2 * (8.8 - 5.6 * .9) + .6, .42, .5), M.tiles, 0, 7.66, 0, dinh);
  for (const sx of [-1, 1]) {
    curve([[sx * 3.6, 7.8, 0], [sx * 2.8, 8.5, 0], [sx * 2, 8.1, 0], [sx * 1.2, 8.6, 0], [sx * .75, 8.35, 0]], .13, M.glaze, dinh);
    curve([[sx * 3.6, 7.85, 0], [sx * 4.1, 8.6, 0], [sx * 3.9, 9.1, 0], [sx * 3.5, 9, 0]], .15, M.glaze, dinh);
    for (const sz of [-1, 1]) curve([[sx * 8.5, 4.75, sz * 5.3], [sx * 9.2, 5.3, sz * 5.9], [sx * 9.1, 6.1, sz * 6]], .12, M.glaze, dinh);
  }
  mesh(new T.SphereGeometry(.32, 20, 14), M.gold, 0, 8.45, 0, dinh);
  mesh(new T.ConeGeometry(.22, .5, 12), M.gold, 0, 8.05, 0, dinh);
  const sign = mesh(new T.PlaneGeometry(3.6, .9), std({map: plate('ĐÌNH LÀNG', 512, 128, 64, '#2a0e08', '#e0b04a'), roughness: .4, metalness: .2}), 0, 3.82, 3.58, dinh, false);
  for (const x of [-4.5, -1.5, 1.5, 4.5]) lantern(x, 3.35, 3.4, true, dinh);
  if (!low) { const dl = new T.PointLight(C('#ff8a4a'), 1.3, 16, 2); dl.position.set(0, 2.8, 4.2); dinh.add(dl); }
  /* drum and incense burner */
  const drum = grp(-5.2, .8, 5.6, dinh);
  for (const sx of [-1, 1]) mesh(new T.BoxGeometry(.14, 2.1, .14), M.woodV, sx * .9, .25, 0, drum);
  mesh(new T.BoxGeometry(2, .14, .14), M.woodV, 0, 1.3, 0, drum);
  const dr = mesh(new T.CylinderGeometry(.72, .72, .9, 28), M.lacquer, 0, .55, 0, drum); dr.rotation.z = Math.PI / 2;
  for (const sx of [-1, 1]) { const f = mesh(new T.CircleGeometry(.7, 28), std({map: X.tex('drum'), roughness: .8}), sx * .46, .55, 0, drum); f.rotation.y = sx * Math.PI / 2; }
  const urn = grp(0, 0, 7.4, dinh);
  mesh(new T.LatheGeometry([[0, 0], [.5, 0], [.55, .1], [.5, .5], [.62, .62], [.58, .7], [0, .7]].map(p => new T.Vector2(p[0], p[1])), 20), std({color: C('#5a4a2e'), metalness: .7, roughness: .45}), 0, .25, 0, urn);
  for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283; mesh(new T.CylinderGeometry(.06, .04, .3, 6), M.gold, Math.cos(a) * .4, .12, Math.sin(a) * .4, urn); }
  mesh(new T.SphereGeometry(.05, 6, 4), glowMat('#ff6a2a', 4, 1.5), 0, 1.05, 0, urn, false);

  /* ---------- cây đa + miếu ---------- */
  const ban = grp(12.5, 0, -6);
  mesh(new T.CylinderGeometry(1, 1.9, 7, 14, 4), M.bark, 0, 3.5, 0, ban);
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + .4; const t = mesh(new T.CylinderGeometry(.45, .75, 6.5, 10), M.bark, Math.cos(a) * .9, 3.2, Math.sin(a) * .9, ban); t.rotation.set(Math.sin(a) * .12, 0, -Math.cos(a) * .12); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + rnd() * .3; const b = mesh(new T.ConeGeometry(.55, 3, 8), M.bark, Math.cos(a) * 2, .35, Math.sin(a) * 2, ban); b.rotation.set(Math.sin(a) * 1.35, 0, -Math.cos(a) * 1.35); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + rnd(); curve([[0, 5.5 + rnd(), 0], [Math.cos(a) * 2.2, 7 + rnd(), Math.sin(a) * 2.2], [Math.cos(a) * 4.6, 7.6 + rnd() * 1.6, Math.sin(a) * 4.6]], .32 - i * .015, M.bark, ban, 12); }
  for (let i = 0; i < 30; i++) { const a = rnd() * 6.283, r = 2.2 + rnd() * 3.6, x = Math.cos(a) * r, z = Math.sin(a) * r, y0 = 7 + rnd();
    curve([[x, y0, z], [x + (rnd() - .5) * .4, y0 * .55, z + (rnd() - .5) * .4], [x + (rnd() - .5) * .3, -.05, z + (rnd() - .5) * .3]], .035 + rnd() * .04, M.bark, ban, 8); }
  mesh(new T.TorusGeometry(1.42, .09, 8, 32), M.redCloth, 0, 1.7, 0, ban).rotation.x = Math.PI / 2;
  const clusters = []; for (let i = 0; i < 13; i++) { const a = rnd() * 6.283, r = 1 + rnd() * 4.6; clusters.push([Math.cos(a) * r, 8.2 + rnd() * 2.6 - r * .28, Math.sin(a) * r, 2 + rnd() * 1.4]); }
  clusters.forEach(([x, y, z, s]) => mesh(new T.IcosahedronGeometry(s * .78, 1), M.canopy, x, y, z, ban));
  const leafT = X.tex('leafBanyan');
  const leafMat = std({map: leafT, alphaTest: .5, side: T.DoubleSide, roughness: .85});
  const leafDepth = new T.MeshDepthMaterial({depthPacking: T.RGBADepthPacking, map: leafT, alphaTest: .5});
  const cards = (N, geo, mat, depth, place, par) => { const g = new T.InstancedMesh(geo, mat, N); g.customDepthMaterial = depth;
    for (let k = 0; k < N; k++) { place(o3, k); o3.updateMatrix(); g.setMatrixAt(k, o3.matrix); const v = .7 + rnd() * .45; g.setColorAt(k, new T.Color(v, v, v * .9)); }
    g.castShadow = g.receiveShadow = true; par.add(g); return g; };
  cards(low ? 900 : 2400, new T.PlaneGeometry(1.9, 1.9), leafMat, leafDepth, o => { const c = clusters[(rnd() * clusters.length) | 0], u = rnd() * 6.283, v = Math.acos(2 * rnd() - 1), r = c[3] * (.65 + rnd() * .45);
    o.position.set(c[0] + Math.sin(v) * Math.cos(u) * r, c[1] + Math.cos(v) * r * .7, c[2] + Math.sin(v) * Math.sin(u) * r); o.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); o.scale.setScalar(.7 + rnd() * .6); }, ban);
  const mieu = grp(-3, 0, 2.6, ban); mieu.lookAt(ban.localToWorld(new T.Vector3(-8, 0, 8))); mieu.rotation.y = .6;
  mesh(new T.BoxGeometry(1.5, .3, 1.2), M.stoneS, 0, .15, 0, mieu);
  mesh(new T.BoxGeometry(1.1, 1, .9), M.plaster, 0, .8, 0, mieu);
  mesh(new T.PlaneGeometry(.5, .6), M.lacquer, 0, .7, .46, mieu, false);
  const mr = hipRoof(.85, .7, .5, .25, M.tiles, 2); mr.position.y = 1.3; mieu.add(mr);
  mesh(new T.SphereGeometry(.05, 6, 4), glowMat('#ff6a2a', 4, 1.2), 0, .55, .62, mieu, false);
  lantern(-2.6, 4.5, 1.6, false, ban, .8); lantern(2, 4.9, -2.2, true, ban, .8);

  /* ---------- cổng làng ---------- */
  const gate = grp(-25.4, 0, 0); gate.lookAt(0, 0, 0);
  mesh(new T.BoxGeometry(7, .3, 1.8), M.stoneS, 0, .15, 0, gate);
  for (const x of [-2.5, 2.5]) { mesh(new T.BoxGeometry(1, 4.8, 1), M.plaster, x, 2.7, 0, gate); mesh(new T.BoxGeometry(1.25, .3, 1.25), M.plaster, x, 5.2, 0, gate); mesh(new T.SphereGeometry(.28, 12, 10), M.plaster, x, 5.6, 0, gate); }
  for (const x of [-4.2, 4.2]) mesh(new T.BoxGeometry(2.4, 2.2, .7), M.plaster, x, 1.4, 0, gate);
  mesh(new T.BoxGeometry(4.2, 1, 1), M.plaster, 0, 4.4, 0, gate);
  const gr = hipRoof(2.6, 1.1, .9, .5, M.tiles, 2); gr.position.y = 4.95; gate.add(gr);
  const plaqueM = std({map: plate('LÀNG GỐC ĐA', 512, 116, 56, '#7a1f14', '#f2c766'), roughness: .5});
  mesh(new T.PlaneGeometry(3.4, .78), plaqueM, 0, 4.4, .51, gate, false);
  lantern(-1.6, 3.5, .7, true, gate); lantern(1.6, 3.5, .7, true, gate);

  /* ---------- houses, jars, haystacks, areca palms ---------- */
  const winM = glowMat('#ffb35a', 1.5, .05, {color: C('#3a2a1a')});
  HOUSES.forEach(([a, r]) => { const g = grp(Math.cos(a) * r, 0, Math.sin(a) * r); g.lookAt(0, 0, 0);
    mesh(new T.BoxGeometry(4.6, .35, 3.6), M.stoneS, 0, .17, 0, g);
    mesh(new T.BoxGeometry(4.2, 2.2, 3.2), M.plaster, 0, 1.45, 0, g);
    const rf = hipRoof(2.8, 2.25, 1.9, 0, M.thatch, 2.5); rf.position.y = 2.45; g.add(rf);
    mesh(new T.CylinderGeometry(.18, .18, 2 * (2.8 - 2.25 * .9) + .5, 8), M.straw, 0, 4.35, 0, g).rotation.z = Math.PI / 2;
    mesh(new T.BoxGeometry(.95, 1.7, .08), M.woodV, 0, 1.2, 1.62, g);
    for (const x of [-1.35, 1.35]) { mesh(new T.PlaneGeometry(.7, .55), winM, x, 1.55, 1.62, g, false); for (let b = -2; b <= 2; b++) mesh(new T.BoxGeometry(.04, .55, .04), M.woodV, x + b * .14, 1.55, 1.64, g, false); }
    mesh(new T.LatheGeometry([[0, 0], [.22, 0], [.38, .25], [.4, .45], [.3, .68], [.22, .72], [.24, .76], [0, .76]].map(p => new T.Vector2(p[0], p[1])), 18), M.jar, 1.9, .35, 2.1, g);
  });
  [[1.6, 21], [2.35, 20.5], [3.45, 20], [.12, 20.5]].forEach(([a, r]) => { const x = Math.cos(a) * r, z = Math.sin(a) * r;
    mesh(new T.CylinderGeometry(1.05, 1.15, 1.5, 14), M.straw, x, .75, z); mesh(new T.ConeGeometry(1.25, 1.5, 14), M.straw, x, 2.2, z); mesh(new T.CylinderGeometry(.05, .05, 1, 5), M.woodV, x, 3.2, z); });
  const frondT = X.tex('leafBamboo'), frondM = std({map: frondT, alphaTest: .45, side: T.DoubleSide, roughness: .85});
  [[.2, 15.4], [1.75, 20], [2.4, 14.8], [4.3, 19], [5.6, 19.5], [-.35, 18.6]].forEach(([a, r]) => { const x = Math.cos(a) * r, z = Math.sin(a) * r, h = 9 + rnd() * 3, lean = (rnd() - .5) * .8;
    const p = grp(x, 0, z); curve([[0, 0, 0], [lean * .3, h * .5, 0], [lean, h, 0]], .14, M.bark, p, 10);
    for (let f = 0; f < 9; f++) { const fa = f / 9 * 6.283, fr = mesh(new T.PlaneGeometry(1.1, 3.6), frondM, lean + Math.cos(fa) * 1.2, h - .3, Math.sin(fa) * 1.2, p);
      fr.rotation.set(0, -fa + Math.PI / 2, 0); fr.rotateX(1.05 + rnd() * .3); fr.customDepthMaterial = leafDepth; } });

  /* ---------- bamboo hedge ---------- */
  { const N = 300, stalks = new T.InstancedMesh(new T.CylinderGeometry(.075, .1, 1, 7, 1), std({map: tx('bamboo', [1, 3]), roughness: .6}), N);
    const tops = []; let k = 0;
    while (k < N) { const a = rnd() * 6.283; if (Math.abs(a - Math.PI) < .19) continue;
      const r = 23 + rnd() * 3.2, h = 7 + rnd() * 6, x = Math.cos(a) * r, z = Math.sin(a) * r, lx = (rnd() - .5) * .3, lz = (rnd() - .5) * .3;
      o3.position.set(x, h / 2, z); o3.rotation.set(lx, 0, lz); o3.scale.set(1, h, 1); o3.updateMatrix(); stalks.setMatrixAt(k, o3.matrix); stalks.setColorAt(k, new T.Color().setScalar(.8 + rnd() * .3));
      tops.push([x - lz * h * .5, h, z + lx * h * .5]); k++; }
    stalks.castShadow = stalks.receiveShadow = true; scene.add(stalks);
    const bl = X.tex('leafBamboo');
    cards(low ? 1100 : 3000, new T.PlaneGeometry(2.4, 2.4), std({map: bl, alphaTest: .5, side: T.DoubleSide, roughness: .85}), new T.MeshDepthMaterial({depthPacking: T.RGBADepthPacking, map: bl, alphaTest: .5}),
      o => { const t = tops[(rnd() * tops.length) | 0], f = .45 + rnd() * .6; o.position.set(t[0] * (1 + (rnd() - .5) * .04), t[1] * f + 1, t[2] * (1 + (rnd() - .5) * .04)); o.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); o.scale.setScalar(.8 + rnd() * .7); }, scene); }

  /* ---------- lantern strings over the yard ---------- */
  const poleA = [0, 1, 2, 3, 4, 5].map(i => i / 6 * 6.283 + .26);
  poleA.forEach((a, i) => { mesh(new T.CylinderGeometry(.08, .1, 3.8, 8), M.woodV, Math.cos(a) * 10, 1.9, Math.sin(a) * 10);
    const b = poleA[(i + 1) % 6], A = new T.Vector3(Math.cos(a) * 10, 3.7, Math.sin(a) * 10), B = new T.Vector3(Math.cos(b) * 10, 3.7, Math.sin(b) * 10), Mid = A.clone().lerp(B, .5); Mid.y = 2.75;
    const c = new T.QuadraticBezierCurve3(A, Mid, B); mesh(new T.TubeGeometry(c, 20, .012, 4), capM, 0, 0, 0, scene, false);
    for (let j = 1; j < 6; j++) { const q = c.getPoint(j / 6); lantern(q.x, q.y - .3, q.z, j % 2 === 1, scene, .62); } });

  /* ---------- campfire ---------- */
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, s = mesh(new T.DodecahedronGeometry(.3, 1), M.stoneS, Math.cos(a) * 1.15, .14, Math.sin(a) * 1.15); s.scale.set(1, .7, 1); s.rotation.y = a; }
  const ember = glowMat('#ff5a1a', 1.4, .5, {map: tx('wood', [1, 1]), color: C('#3a2416')});
  for (let i = 0; i < 4; i++) { const l = mesh(new T.CylinderGeometry(.12, .14, 1.8, 9), ember, 0, .42, 0); l.rotation.set(Math.PI / 2 - .5, i * 1.57 + .3, 0, 'YXZ'); }
  const flameT = X.tex('flame'), flames = [];
  for (let i = 0; i < 9; i++) { const s = new T.Sprite(new T.SpriteMaterial({map: flameT, color: C(i < 3 ? '#fff0c0' : '#ffb060'), transparent: true, blending: T.AdditiveBlending, depthWrite: false}));
    s.userData = {x: (rnd() - .5) * .5, z: (rnd() - .5) * .5, s: .7 + rnd() * .6, p: rnd() * 6}; scene.add(s); flames.push(s); }
  const fireGlow = new T.Sprite(new T.SpriteMaterial({map: soft, color: C('#ff7a2a'), transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: .5})); fireGlow.scale.set(5, 5, 1); fireGlow.position.y = 1; scene.add(fireGlow);
  const smoke = []; for (let i = 0; i < 8; i++) { const s = new T.Sprite(new T.SpriteMaterial({map: soft, color: C('#5a5a5e'), transparent: true, depthWrite: false, opacity: .1})); s.userData = {p: i / 8}; scene.add(s); smoke.push(s); }
  const sN = 80, spk = new Float32Array(sN * 3), sv = []; for (let i = 0; i < sN; i++) { spk[i * 3 + 1] = .6 + rnd() * 4.5; sv.push(.7 + rnd() * 1.4); }
  const spG = new T.BufferGeometry(); spG.setAttribute('position', new T.BufferAttribute(spk, 3));
  const sparks = new T.Points(spG, new T.PointsMaterial({color: C('#ffc070'), size: .07, transparent: true, blending: T.AdditiveBlending, depthWrite: false})); scene.add(sparks);
  const fN = 80, ff = new Float32Array(fN * 3), fb = []; for (let i = 0; i < fN; i++) { const a = rnd() * 6.283, r = 11 + rnd() * 12; fb.push([Math.cos(a) * r, .5 + rnd() * 2.6, Math.sin(a) * r, rnd() * 6]); }
  const fG = new T.BufferGeometry(); fG.setAttribute('position', new T.BufferAttribute(ff, 3));
  const flies = new T.Points(fG, new T.PointsMaterial({color: C('#d8ff7a'), size: .12, transparent: true, blending: T.AdditiveBlending, depthWrite: false})); scene.add(flies);

  /* ---------- static batching: meshes that never move and share a material become one mesh = one draw call ---------- */
  // meshes are also grouped by a 14 m grid cell, so each merged chunk can still be culled (camera and shadow passes)
  function mergeStatic(root, skip, cell = 14) {
    if (opt.noMerge) return 0;
    root.updateMatrixWorld(true); const wp = new T.Vector3();
    const inv = new T.Matrix4().copy(root.matrixWorld).invert(), groups = new Map();
    root.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || o.userData.keep || o === root || (skip && skip(o))) return;
      if (Array.isArray(o.material) || o.material.isShaderMaterial) return;
      o.getWorldPosition(wp);
      const key = [Math.floor(wp.x / cell), Math.floor(wp.z / cell), o.material.uuid, o.castShadow, o.receiveShadow, o.customDepthMaterial ? o.customDepthMaterial.uuid : '', o.renderOrder].join('|');
      if (!groups.has(key)) groups.set(key, []); groups.get(key).push(o);
    });
    const m4 = new T.Matrix4(), n3 = new T.Matrix3(), v = new T.Vector3();
    let merged = 0;
    for (const list of groups.values()) {
      if (list.length < 2) continue;
      const col = !!list[0].material.vertexColors, pos = [], nor = [], uv = [], cl = [];
      for (const o of list) {
        const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, Cc = g.attributes.color;
        m4.multiplyMatrices(inv, o.matrixWorld); n3.getNormalMatrix(m4);
        for (let i = 0; i < P.count; i++) {
          v.fromBufferAttribute(P, i).applyMatrix4(m4); pos.push(v.x, v.y, v.z);
          if (N) { v.fromBufferAttribute(N, i).applyMatrix3(n3).normalize(); nor.push(v.x, v.y, v.z); } else nor.push(0, 1, 0);
          if (U) uv.push(U.getX(i), U.getY(i)); else uv.push(0, 0);
          if (col) { if (Cc) cl.push(Cc.getX(i), Cc.getY(i), Cc.getZ(i)); else cl.push(1, 1, 1); }
        }
        if (g !== o.geometry) g.dispose();
      }
      const mg = new T.BufferGeometry();
      mg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); mg.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); mg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      if (col) mg.setAttribute('color', new T.Float32BufferAttribute(cl, 3));
      mg.computeBoundingSphere();
      const a = list[0], mm = new T.Mesh(mg, a.material); mm.castShadow = a.castShadow; mm.receiveShadow = a.receiveShadow; mm.renderOrder = a.renderOrder;
      if (a.customDepthMaterial) mm.customDepthMaterial = a.customDepthMaterial;
      for (const o of list) o.parent.remove(o);
      root.add(mm); merged += list.length;
    }
    return merged;
  }
  mergeStatic(scene);

  /* ---------- villagers ---------- */
  const SHIRT = ['#2f3b55', '#6b4a32', '#e9e2d0', '#1f2326', '#4a5a3a', '#7a2f2a', '#3a5f6f', '#8a6a3a', '#d6cdb8', '#2b4a3a', '#5a3a4a', '#a0522d'];
  const PANTS = ['#1a1a1c', '#2a2622', '#3a3530'], SKIN = ['#d9a982', '#c69270', '#b5805e', '#e0b896'];
  const limb = (a, b, r, m, par) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), l = A.distanceTo(B);
    const me = mesh(new T.CylinderGeometry(r * .92, r, l, 12), m, 0, 0, 0, par); me.position.copy(A).lerp(B, .5); me.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    mesh(new T.SphereGeometry(r * .95, 12, 10), m, ...b, par); };
  const torsoGeo = new T.LatheGeometry([[0, 0], [.25, 0], [.27, .1], [.25, .28], [.28, .46], [.31, .58], [.2, .7], [0, .72]].map(p => new T.Vector2(p[0], p[1])), 24);
  const label = (txt, mayor) => { const c = document.createElement('canvas'); c.width = 320; c.height = 80; const x = c.getContext('2d'), r = 36;
    x.fillStyle = mayor ? 'rgba(120,80,10,.92)' : 'rgba(10,19,35,.82)'; x.beginPath(); x.moveTo(4 + r, 4); x.arcTo(316, 4, 316, 76, r); x.arcTo(316, 76, 4, 76, r); x.arcTo(4, 76, 4, 4, r); x.arcTo(4, 4, 316, 4, r); x.fill();
    if (mayor) { x.strokeStyle = '#ffd27a'; x.lineWidth = 4; x.stroke(); }
    x.fillStyle = mayor ? '#fff1c8' : '#f3ecdf'; x.font = '600 34px "Be Vietnam Pro",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 160, 42);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; };
  let seats = []; const seatRoot = grp(0, 0, 0), hits = [];
  const heartTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    x.shadowColor = '#ff6b9a'; x.shadowBlur = 18; x.fillStyle = '#ff5c8a'; x.beginPath(); x.moveTo(64, 104); x.bezierCurveTo(10, 70, 14, 26, 44, 26); x.bezierCurveTo(56, 26, 62, 34, 64, 42);
    x.bezierCurveTo(66, 34, 72, 26, 84, 26); x.bezierCurveTo(114, 26, 118, 70, 64, 104); x.fill(); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; })();
  const hitM = new T.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false});
  const buildSeat = (nm, i, N) => {
    const R = 4.2 + N * .12, a = i / N * 6.283 + .26, g = grp(Math.cos(a) * R, 0, Math.sin(a) * R, seatRoot); g.lookAt(0, 0, 0);
    const hit = mesh(new T.CylinderGeometry(.8, .8, 2.2, 8), hitM, 0, 1.1, 0, g, false); hit.userData.seat = i; hits.push(hit);
    mesh(new T.BoxGeometry(1.5, .03, 1.5), M.mat, 0, .02, 0, g);
    const b = grp(0, 0, 0, g);
    const shirt = std({color: C(SHIRT[i % SHIRT.length]), map: M.fabric, roughness: .95}), pants = std({color: C(PANTS[i % 3]), map: M.fabric, roughness: .95}), skin = std({color: C(SKIN[i % 4]), roughness: .55}), hair = std({color: C('#15100c'), roughness: .5});
    const pel = mesh(new T.SphereGeometry(.3, 16, 12), pants, 0, .26, 0, b); pel.scale.set(1.15, .6, .95);
    limb([-.15, .24, .05], [-.5, .17, .48], .12, pants, b); limb([-.5, .14, .48], [.18, .1, .66], .1, pants, b);
    limb([.15, .24, .05], [.5, .17, .48], .12, pants, b); limb([.5, .14, .48], [-.18, .1, .64], .1, pants, b);
    for (const sx of [-1, 1]) { const f = mesh(new T.SphereGeometry(.07, 10, 8), skin, sx * .24, .08, .67, b); f.scale.set(1, .7, 1.7); }
    const torso = mesh(torsoGeo, shirt, 0, .3, 0, b); torso.scale.z = .74;
    for (const sx of [-1, 1]) { limb([sx * .29, .92, 0], [sx * .36, .6, .16], .085, shirt, b); limb([sx * .36, .6, .16], [sx * .2, .44, .44], .075, shirt, b); mesh(new T.SphereGeometry(.075, 10, 8), skin, sx * .19, .43, .5, b); }
    mesh(new T.CylinderGeometry(.065, .075, .14, 10), skin, 0, 1.07, 0, b);
    const head = mesh(new T.SphereGeometry(.16, 24, 18), skin, 0, 1.27, .02, b); head.scale.set(.95, 1.12, 1.02);
    const eyeM = std({color: C('#1a1410'), roughness: .3}); for (const sx of [-1, 1]) mesh(new T.SphereGeometry(.021, 8, 6), eyeM, sx * .055, 1.3, .165, b, false);
    mesh(new T.SphereGeometry(.026, 8, 6), skin, 0, 1.25, .18, b, false);
    if (i % 4 === 0) { mesh(new T.ConeGeometry(.42, .27, 28, 1, true), std({map: X.tex('hat'), side: T.DoubleSide, roughness: .85}), 0, 1.49, .02, b); }
    else if (i % 4 === 2) { const s = mesh(new T.TorusGeometry(.15, .045, 8, 24), std({color: C('#1c1c1c'), map: M.fabric}), 0, 1.36, 0, b); s.rotation.x = Math.PI / 2 - .2; mesh(new T.SphereGeometry(.165, 16, 10, 0, 6.283, 0, 1.3), hair, 0, 1.29, -.01, b); }
    else { const hh = mesh(new T.SphereGeometry(.168, 18, 12, 0, 6.283, 0, 1.55), hair, 0, 1.285, -.015, b); hh.scale.set(1, 1.1, 1.05); if (i % 2) mesh(new T.SphereGeometry(.07, 10, 8), hair, 0, 1.3, -.17, b); }
    const em = new T.MeshBasicMaterial({color: C('#ff2a1a')}), eyes = [-1, 1].map(sx => { const e = mesh(new T.SphereGeometry(.028, 8, 6), em, sx * .055, 1.3, .172, b, false); e.visible = false; e.userData.keep = true; return e; });
    mergeStatic(b, null, 1e9);
    const ring = new T.Mesh(new T.RingGeometry(.9, 1.04, 48), new T.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: .9, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending}));
    ring.rotation.x = -Math.PI / 2; ring.position.y = .05; ring.visible = false; g.add(ring);
    const lab = new T.Sprite(new T.SpriteMaterial({map: label(nm), transparent: true, depthWrite: false})); lab.scale.set(1.2, .3, 1); lab.position.y = 1.95; g.add(lab);
    const heart = new T.Sprite(new T.SpriteMaterial({map: heartTex, transparent: true, depthWrite: false})); heart.scale.set(.45, .45, 1); heart.position.y = 2.45; heart.visible = false; g.add(heart);
    return {b, eyes, ring, lab, heart, nm, dead: 0, pulse: 0, mayor: false};
  };
  function setPlayers(list) {
    seatRoot.clear(); hits.length = 0;
    seats = list.map((p, i) => buildSeat(p.name, i, list.length));
  }

  /* ---------- post-processing (bloom) ---------- */
  let composer = null, bloom = null;
  if (!low && T.EffectComposer && T.UnrealBloomPass && T.GammaCorrectionShader) {
    const rt = renderer.capabilities.isWebGL2 && T.WebGLMultisampleRenderTarget ? new T.WebGLMultisampleRenderTarget(4, 4, {format: T.RGBAFormat, type: T.HalfFloatType}) : undefined;
    composer = new T.EffectComposer(renderer, rt); composer.addPass(new T.RenderPass(scene, cam));
    bloom = new T.UnrealBloomPass(new T.Vector2(256, 256), .6, .55, .78); composer.addPass(bloom);
    composer.addPass(new T.ShaderPass(T.GammaCorrectionShader));
  }

  const fit = () => { const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w / h < 1 ? 56 : 40; cam.updateProjectionMatrix();
    if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); } };
  const stageRO = new ResizeObserver(fit); stageRO.observe(stage); fit();

  /* ---------- view state from the UI ---------- */
  let k = 0, kT = 0;
  function view(v) {
    kT = v.night ? 0 : 1;
    seats.forEach((s, j) => { s.ring.visible = false; s.pulse = 0; s.eyes.forEach(e => e.visible = false); s.dead = v.dead.has(j) ? 1 : 0;
      const may = v.mayor === j; if (may !== s.mayor) { s.mayor = may; s.lab.material.map = label(s.nm, may); s.lab.material.needsUpdate = true; s.lab.scale.set(may ? 1.4 : 1.2, may ? .35 : .3, 1); }
      s.lab.material.opacity = s.dead ? .4 : 1; s.heart.visible = (v.hearts || []).includes(j); });
    const mark = (j, col, pulse) => { const s = seats[j]; if (!s) return; s.ring.visible = true; s.ring.material.color = C(col); s.pulse = pulse ? 1 : 0; };
    (v.actors || []).forEach(a => mark(a.seat, a.color));
    (v.eyes || []).forEach(j => seats[j] && seats[j].eyes.forEach(e => e.visible = true));
    (v.targets || []).forEach(j => mark(j, '#ff5a4a', 1));
    if (v.accused != null) mark(v.accused, '#ffb547', 1);
  }
  function relabel(txt) { plaqueM.map = plate(txt, 512, 116, 56, '#7a1f14', '#f2c766'); plaqueM.needsUpdate = true; }

  /* ---------- loop ---------- */
  const HN = C('#3b5a8f'), HD = C('#cfe6ff'), GN = C('#14191e'), GD = C('#5a6b3a'), MC = C('#a8bcff'), SC = C('#fff0d4'), CN = C('#3a4660'), CD = C('#ffffff');
  const tmp = new T.Vector3(); let t0 = performance.now(), envDay = false, frames = 0;
  /* frame pacing: skip all work while paused (night veil fully covers the scene), cap low mode at ~30 fps,
     and scale the render resolution to what the device actually sustains */
  let paused = false, lastDraw = 0, winStart = performance.now(), winFrames = 0, goodWins = 0;
  const dprMax = low ? 1 : Math.min(devicePixelRatio, 1.75), target = low ? 29 : 52;
  let dpr = dprMax;
  function adapt(now) {
    winFrames++; const el = now - winStart; if (el < 2000) return;
    const fps = winFrames / el * 1000; winStart = now; winFrames = 0;
    if (el > 4000) return; // the tab was hidden or paused: this window says nothing about speed
    let next = dpr;
    if (fps < target - 7 && dpr > .6) { next = Math.max(.6, dpr - .15); goodWins = 0; }
    else if (fps >= target - 1) { if (++goodWins >= 3 && dpr < dprMax) { next = Math.min(dprMax, dpr + .1); goodWins = 0; } }
    else goodWins = 0;
    if (next !== dpr) { dpr = next; renderer.setPixelRatio(dpr); fit(); }
  }
  function tick(now) {
    if (paused || (low && now - lastDraw < 31)) { requestAnimationFrame(tick); return; }
    lastDraw = now;
    const dt = Math.min(.05, (now - t0) / 1000), t = now / 1000; t0 = now;
    k += (kT - k) * Math.min(1, dt * 1.4);
    skyU.top.value.copy(SKY.nt).lerp(SKY.dt, k); skyU.bot.value.copy(SKY.nb).lerp(SKY.db, k); skyU.hor.value.copy(SKY.nh).lerp(SKY.dh, k);
    scene.fog.color.copy(skyU.bot.value); scene.fog.density = .0085 - .004 * k;
    if (!low && (k > .5) !== envDay) { envDay = k > .5; scene.environment = envDay ? envD : envN; }
    hemi.color.copy(HN).lerp(HD, k); hemi.groundColor.copy(GN).lerp(GD, k); hemi.intensity = (low ? .5 : .22) + (low ? .45 : .3) * k;
    tmp.copy(moonP).lerp(sunP, k).normalize().multiplyScalar(110); dir.position.copy(tmp); dir.color.copy(MC).lerp(SC, k); dir.intensity = .5 + 1.55 * k;
    stars.material.opacity = 1 - k; moon[0].material.opacity = 1 - k; moon[1].material.opacity = (1 - k) * .7; sun[0].material.opacity = k; sun[1].material.opacity = k * .8;
    clouds.forEach(c => { c.material.color.copy(CN).lerp(CD, k); c.material.opacity = .25 + .35 * k; });
    glows.forEach(g => g.m.emissiveIntensity = g.n + (g.d - g.n) * k);
    renderer.toneMappingExposure = 1.05 + .1 * k; if (bloom) bloom.strength = .75 - .5 * k;
    const fl = reduce ? 1 : 1 + Math.sin(t * 13) * .07 + Math.sin(t * 7.3 + 1) * .06 + Math.sin(t * 23) * .03;
    fire.intensity = (2.8 - 1.9 * k) * fl; fireGlow.material.opacity = (.55 - .35 * k) * fl;
    flames.forEach((f, i) => { const u = f.userData, ph = reduce ? .5 : (t * (1.4 + u.s * .5) + u.p) % 1;
      f.position.set(u.x * (1 - ph), .35 + ph * 1.3 * u.s, u.z * (1 - ph)); const sc = u.s * (1 - ph * .6); f.scale.set(.75 * sc, 1.25 * sc, 1); f.material.opacity = (1 - ph) * (.9 - .4 * k); });
    smoke.forEach(s => { const ph = reduce ? s.userData.p : (t * .12 + s.userData.p) % 1; s.position.set(Math.sin(ph * 5 + s.userData.p * 9) * .5, 1.6 + ph * 7, ph * 1.5); s.scale.setScalar(1 + ph * 4); s.material.opacity = Math.sin(ph * Math.PI) * (.1 + .1 * k); });
    if (!reduce) { for (let i = 0; i < sN; i++) { let y = spk[i * 3 + 1] + sv[i] * dt; if (y > 5.5) { y = .6; spk[i * 3] = (rnd() - .5) * .6; spk[i * 3 + 2] = (rnd() - .5) * .6; } spk[i * 3 + 1] = y; spk[i * 3] += Math.sin(t * 2 + i) * dt * .3; } spG.attributes.position.needsUpdate = true; }
    sparks.material.opacity = .95 - .6 * k;
    fb.forEach((f, i) => { ff[i * 3] = f[0] + Math.sin(t * .4 + f[3]) * .8; ff[i * 3 + 1] = f[1] + Math.sin(t * .9 + f[3] * 2) * .4; ff[i * 3 + 2] = f[2] + Math.cos(t * .5 + f[3]) * .8; }); fG.attributes.position.needsUpdate = true;
    flies.material.opacity = (1 - k) * (.5 + .5 * Math.sin(t * 3));
    if (!reduce) windU.value = t;
    seats.forEach((s, j) => { if (s.heart.visible) { s.heart.position.y = 2.45 + Math.sin(t * 2.4 + j) * .07; s.heart.scale.setScalar(.45 + Math.sin(t * 4.8 + j) * .03); }
      const tz = s.dead ? 1.45 : 0; s.b.rotation.z += (tz - s.b.rotation.z) * Math.min(1, dt * 3); s.b.position.x = -.35 * s.b.rotation.z / 1.45; s.b.position.y = .12 * s.b.rotation.z / 1.45;
      if (s.ring.visible) s.ring.material.opacity = s.pulse ? .5 + .45 * Math.sin(t * 5) : .85; });
    ctl.update();
    renderer.info.reset(); // counts the whole frame, bloom passes included
    if (composer) composer.render(); else renderer.render(scene, cam);
    frames++; adapt(now);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  /* click a villager to pick them as a target */
  const ray = new T.Raycaster(), ptr = new T.Vector2(); let down = null, pickCb = null;
  cv.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  cv.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6 || !pickCb) return;
    const r = cv.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, cam); const hit = ray.intersectObjects(hits)[0]; if (hit) pickCb(hit.object.userData.seat);
  });
  // stats(true): render one frame right now (works while the tab is hidden) and time it, GPU included via a 1-pixel read-back
  function stats(measure) {
    let ms = null;
    if (measure) { const gl = renderer.getContext(), px = new Uint8Array(4), t = performance.now(); for (let n = 0; n < 5; n++) { renderer.info.reset(); if (composer) composer.render(); else renderer.render(scene, cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } ms = +((performance.now() - t) / 5).toFixed(2); }
    const i = renderer.info; return {calls: i.render.calls, triangles: i.render.triangles, geometries: i.memory.geometries, textures: i.memory.textures, programs: (i.programs || []).length, dpr: renderer.getPixelRatio(), frames, msPerFrame: ms}; }
  return {view, relabel, setPlayers, stats, set paused(v) { if (paused && !v) { t0 = performance.now(); winStart = t0; winFrames = 0; } paused = !!v; }, get dpr() { return dpr; }, set onPick(f) { pickCb = f; }, set autoRotate(v) { ctl.autoRotate = v && !reduce; }};
};
