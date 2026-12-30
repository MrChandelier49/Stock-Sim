// The 3D restaurant: one chef station for each holding, sending tickets to the head chef at the pass.
// The same room, relit and restocked, is also the coin bar (bar: true).
import * as T from '../vendor/three.min.js';

export const GAIN = '#0fae9a', LOSS = '#e8573f', FLAT = '#e0a243';
export const tone = pct => pct > .005 ? GAIN : pct < -.005 ? LOSS : FLAT;
const TAU = Math.PI * 2;
const rand = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(41);
const pick = a => a[Math.floor(rand() * a.length)];
const between = (a, b) => a + rand() * (b - a);

// ---- What each station cooks ----
const DISHES = ['sinigang pot', 'adobo clay pots', 'inihaw grill', 'pancit wok', 'lechon spit', 'halo-halo counter', 'calamansi bar', 'lumpia fryer', 'kare-kare pots', 'bibingka oven'];
const FOR = { SPY: 0, 'S&P 500': 0, AAPL: 1, NVDA: 2, AMZN: 3, TSLA: 4, DIS: 5, KO: 6, NKE: 7, MSFT: 8, JPM: 9 };
const dishIndex = (id, look) => FOR[id] ?? look % DISHES.length;
export const dishName = (id, look = 0) => DISHES[dishIndex(id, look)];

// ---- What each bar station pours: [name, glass, drink, garnish] ----
const DRINKS = [
  ['barako coffee old fashioned', 'rocks', '#8a3f12', '#e59b2b'], ['ube martini', 'martini', '#8a5cc7', '#f1e4ff'], ['calamansi spritz', 'tall', '#f4c13d', '#79a834'], ['butterfly pea gin', 'tall', '#4a63e0', '#d9e4ff'], ['mango daiquiri', 'martini', '#f5a02a', '#ffd45e'],
  ['buko cooler', 'coconut', '#f3efdf', '#e4572e'], ['lambanog sour', 'rocks', '#f0d58a', '#b8321f'], ['pomelo gin', 'tall', '#f08a7a', '#ffd0c4'], ['dalandan negroni', 'rocks', '#d8471f', '#f29a35'], ['pandan highball', 'tall', '#7cc46a', '#2f6b45'],
];
const POURS = { BTC: 0, ETH: 1, SOL: 2, XRP: 3, DOGE: 4, ADA: 5, LINK: 6, LTC: 7, AVAX: 8, SUI: 9 };
const drinkIndex = (id, look) => POURS[id] ?? look % DRINKS.length;
export const drinkName = (id, look = 0) => DRINKS[drinkIndex(id, look)][0];

// ---- Painted textures ----
function paint(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
const tile = (t, x, y) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(x, y); return t; };

function veins(g, w, h, n, colors) {
  for (let i = 0; i < n; i++) {
    g.strokeStyle = pick(colors); g.globalAlpha = between(.12, .5); g.lineWidth = between(.6, 3.5); g.beginPath();
    let x = rand() * w, y = rand() * h, a = between(.4, 1.1); g.moveTo(x, y);
    for (let k = 0; k < 14; k++) { a += between(-.5, .5); x += Math.cos(a) * 26; y += Math.sin(a) * 26; g.lineTo(x, y); } g.stroke();
  }
  g.globalAlpha = 1;
}
const marble = () => paint(512, 256, (g, w, h) => { g.fillStyle = '#2c4a3e'; g.fillRect(0, 0, w, h); veins(g, w, h, 60, ['#16281f', '#0f1c17', '#7fa893', '#b9d2c3']); });
const patchFloor = () => paint(1024, 1024, (g, w) => {
  for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) {
    const s = w / 8; g.save(); g.beginPath(); g.rect(x * s, y * s, s, s); g.clip(); g.translate(x * s, y * s);
    g.fillStyle = pick(['#20352c', '#1b1512', '#5c3d1c', '#26201b', '#3a2016']); g.fillRect(0, 0, s, s); veins(g, s, s, 7, ['#0e0a08', '#80694a', '#4d6b5b']); g.restore();
  }
  g.strokeStyle = '#a57a35'; g.globalAlpha = .5; g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.strokeRect(i * 128, -2, 0, w + 4); g.strokeRect(-2, i * 128, w + 4, 0); }
});
// Riveted brass patchwork
const brass = () => paint(512, 512, (g, w) => {
  for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) {
    const a = 512 / 6, b = 512 / 5, k = g.createLinearGradient(x * a, y * b, x * a + a, y * b + b), c = pick([['#8d6328', '#5b3c17'], ['#a87a37', '#6e4a1f'], ['#6f4d22', '#3f2a12'], ['#b58a45', '#7d5828']]);
    k.addColorStop(0, c[0]); k.addColorStop(1, c[1]); g.fillStyle = k; g.fillRect(x * a, y * b, a, b); g.strokeStyle = '#2a1a0c'; g.lineWidth = 2; g.strokeRect(x * a, y * b, a, b);
    g.fillStyle = '#e0b873'; for (let i = 0; i < 6; i++) for (const [px, py] of [[x * a + 9 + i * 13.5, y * b + 8], [x * a + 8, y * b + 12 + i * 16]]) { g.beginPath(); g.arc(px, py, 1.8, 0, 7); g.fill(); }
  }
});
// Solihiya: the woven cane pattern of old Filipino chairs
const solihiya = () => paint(256, 256, (g, w) => {
  g.fillStyle = '#ffb04f'; g.fillRect(0, 0, w, w); g.lineCap = 'butt';
  const line = (c, lw, f) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); f(); g.stroke(); };
  for (let i = 0; i <= 256; i += 32) { line('#6b4319', 5, () => { g.moveTo(i - 4, 0); g.lineTo(i - 4, w); g.moveTo(i + 4, 0); g.lineTo(i + 4, w); }); line('#805223', 5, () => { g.moveTo(0, i - 4); g.lineTo(w, i - 4); g.moveTo(0, i + 4); g.lineTo(w, i + 4); }); }
  for (let i = -256; i <= 512; i += 32) line('#55330f', 6, () => { g.moveTo(i + 16, 0); g.lineTo(i + 16 + w, w); g.moveTo(i + 16, 0); g.lineTo(i + 16 - w, w); });
});
// Capiz: window panes of translucent shell in a dark wood grid
const capiz = () => paint(512, 512, (g, w) => {
  for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) {
    const k = g.createRadialGradient(x * 64 + 32, y * 64 + 32, 4, x * 64 + 32, y * 64 + 32, 46), v = rand();
    k.addColorStop(0, v < .3 ? '#ffe3ab' : v < .7 ? '#f6c983' : '#ffd9a8'); k.addColorStop(1, v < .5 ? '#b97a37' : '#c98f52'); g.fillStyle = k; g.fillRect(x * 64, y * 64, 64, 64);
    g.strokeStyle = 'rgba(255,246,222,.35)'; g.lineWidth = 1.5; for (let r = 8; r < 34; r += 7) { g.beginPath(); g.arc(x * 64 + 20 + v * 20, y * 64 + 24, r, v * 6, v * 6 + 2.4); g.stroke(); }
  }
  g.strokeStyle = '#2b1709'; g.lineWidth = 7; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, w); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); }
});
const plaster = (top = '#0d2426', mid = '#17494a', low = '#0e2a2b') => paint(512, 256, (g, w, h) => {
  const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, top); k.addColorStop(.55, mid); k.addColorStop(1, low); g.fillStyle = k; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) { g.fillStyle = pick(['rgba(60,130,125,.07)', 'rgba(4,16,18,.1)']); g.beginPath(); g.ellipse(rand() * w, rand() * h, between(10, 60), between(6, 26), rand() * 3, 0, 7); g.fill(); }
});
const curtain = () => paint(256, 64, (g, w, h) => { for (let x = 0; x < w; x++) { const v = .5 + .5 * Math.sin(x / w * TAU * 6 + Math.sin(x * .07)); g.fillStyle = `rgb(${50 + v * 128},${8 + v * 20},${10 + v * 16})`; g.fillRect(x, 0, 1, h); } });
const leather = () => paint(256, 64, (g, w, h) => { for (let x = 0; x < w; x++) { const v = Math.sin((x % 32) / 32 * Math.PI) ** .6; g.fillStyle = `rgb(${70 + v * 95},${22 + v * 36},${10 + v * 18})`; g.fillRect(x, 0, 1, h); } });
// Rows of hanging cloth strips, like fiesta banderitas in woven pineapple fibre
const cloth = (sets = [['#4a2208', '#c9741f', '#ffb84e'], ['#3e1c08', '#a9561a', '#e8953a'], ['#532a0b', '#d68a2b', '#ffcb69'], ['#3a1507', '#93421a', '#d47331']]) => paint(1024, 128, (g, w, h) => {
  for (let x = -10; x < w; x += 19) {
    const l = between(82, 122), k = g.createLinearGradient(0, 0, 0, h), c = pick(sets);
    k.addColorStop(0, c[0]); k.addColorStop(.6, c[1]); k.addColorStop(1, c[2]); g.fillStyle = k;
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 24, 0); g.lineTo(x + 24, l - 7); g.quadraticCurveTo(x + 12, l + 7, x, l - 3); g.fill();
    g.strokeStyle = 'rgba(30,10,2,.45)'; g.lineWidth = 1.5; g.stroke();
  }
});
const leaf = () => paint(128, 512, (g, w, h) => {
  const k = g.createLinearGradient(0, h, 0, 0); k.addColorStop(0, '#12351f'); k.addColorStop(.5, '#2b7038'); k.addColorStop(1, '#5c9a3c'); g.fillStyle = k;
  g.beginPath(); g.moveTo(64, h); g.bezierCurveTo(-26, h * .72, -8, h * .2, 64, 4); g.bezierCurveTo(136, h * .2, 154, h * .72, 64, h); g.fill();
  g.strokeStyle = 'rgba(8,34,18,.55)'; g.lineWidth = 2; for (let y = 40; y < h - 20; y += 15) { g.beginPath(); g.moveTo(64, y + 24); g.lineTo(0, y - 8); g.moveTo(64, y + 24); g.lineTo(128, y - 8); g.stroke(); }
  g.strokeStyle = '#a4c468'; g.lineWidth = 5; g.beginPath(); g.moveTo(64, h); g.lineTo(64, 14); g.stroke();
  g.globalCompositeOperation = 'destination-out'; g.lineWidth = 3; for (const [y, s] of [[150, 0], [230, 1], [320, 0], [370, 1]]) { g.beginPath(); g.moveTo(s ? 128 : 0, y); g.lineTo(s ? 84 : 44, y + 30); g.stroke(); }
});
// Sarimanok, the bright-tailed bird of Maranao art
const sarimanok = () => paint(768, 640, (g, w, h) => {
  g.fillStyle = '#e0a586'; g.fillRect(0, 0, w, h); veins(g, w, h, 26, ['#c98262', '#f3c9ac']);
  const C = ['#0f6d68', '#e0a243', '#b8321f', '#1f8f74', '#d86a24', '#5b3b86'];
  C.forEach((c, i) => { const d = i * 27; for (const [lw, col] of [[30, '#241208'], [22, c], [5, '#ffe2a4']]) { g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.moveTo(355, 330 + i * 7); g.bezierCurveTo(470, 90 + d, 650, 40 + d * 1.3, 690, 150 + d * 1.55); g.bezierCurveTo(712, 225 + d * 1.35, 640, 250 + d * 1.2, 622, 205 + d * 1.35); g.stroke(); } });
  const shape = (c, f) => { g.beginPath(); f(); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = '#241208'; g.lineWidth = 6; g.stroke(); };
  shape('#0f6d68', () => { g.moveTo(405, 345); g.bezierCurveTo(400, 500, 235, 500, 205, 385); g.bezierCurveTo(190, 320, 215, 270, 185, 215); g.bezierCurveTo(175, 165, 240, 140, 268, 190); g.bezierCurveTo(290, 250, 340, 290, 405, 345); });
  shape('#e0a243', () => { g.moveTo(375, 350); g.bezierCurveTo(350, 440, 260, 430, 250, 365); g.bezierCurveTo(290, 330, 330, 330, 375, 350); });
  shape('#b8321f', () => { g.moveTo(195, 178); g.bezierCurveTo(170, 120, 205, 110, 212, 140); g.bezierCurveTo(215, 95, 250, 100, 244, 145); g.bezierCurveTo(265, 115, 290, 140, 262, 172); });
  shape('#ffc35a', () => { g.moveTo(186, 198); g.lineTo(130, 214); g.lineTo(190, 228); });
  g.fillStyle = '#fff4dc'; g.beginPath(); g.arc(222, 188, 12, 0, 7); g.fill(); g.fillStyle = '#241208'; g.beginPath(); g.arc(220, 188, 6, 0, 7); g.fill();
  shape('#5b3b86', () => { g.moveTo(128, 212); g.bezierCurveTo(90, 235, 95, 290, 120, 315); g.lineTo(100, 340); g.lineTo(142, 336); g.bezierCurveTo(160, 290, 150, 240, 134, 214); });
  g.strokeStyle = '#241208'; g.lineWidth = 10; for (const x of [280, 325]) { g.beginPath(); g.moveTo(x, 470); g.lineTo(x - 6, 560); g.lineTo(x - 42, 575); g.moveTo(x - 6, 560); g.lineTo(x + 30, 575); g.stroke(); }
  for (let i = 0; i < 9; i++) for (const y of [24, h - 24]) { g.fillStyle = C[i % 6]; g.beginPath(); g.moveTo(40 + i * 86, y - 13); g.lineTo(62 + i * 86, y); g.lineTo(40 + i * 86, y + 13); g.lineTo(18 + i * 86, y); g.fill(); }
});
const glowDot = () => paint(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const flameTex = blue => paint(128, 256, (g, w, h) => {
  const tongue = (cx, bw, top, c) => { const k = g.createLinearGradient(0, h, 0, top); c.forEach((x, i) => k.addColorStop(i / (c.length - 1), x)); g.fillStyle = k; g.beginPath(); g.moveTo(cx - bw, h - 26); g.bezierCurveTo(cx - bw * 1.5, h * .62, cx - bw * .1, h * .5, cx + bw * .15, top); g.bezierCurveTo(cx + bw * .3, h * .45, cx + bw * 1.6, h * .62, cx + bw, h - 26); g.quadraticCurveTo(cx, h + 4, cx - bw, h - 26); g.fill(); };
  tongue(64, 44, 8, blue ? ['rgba(30,50,220,.9)', 'rgba(70,80,240,.75)', 'rgba(110,90,255,0)'] : ['rgba(190,40,8,.9)', 'rgba(226,78,14,.75)', 'rgba(240,96,20,0)']); tongue(56, 28, 74, blue ? ['#4f8dff', '#7aa6ff', 'rgba(150,140,255,0)'] : ['#ff9a2c', '#ffb545', 'rgba(255,190,80,0)']); tongue(68, 17, 128, blue ? ['#d9ecff', '#a9ccff', 'rgba(150,170,255,0)'] : ['#ffd98a', '#ffc65a', 'rgba(255,190,80,0)']);
});
// Banig: a woven palm-leaf mat
const banig = () => paint(1024, 1024, (g, w) => {
  const n = 64, c = w / n, dark = ['#2a1810', '#321d12', '#26160f'], hue = ['#6b2618', '#7a4a1c', '#1d473a', '#432a52'];
  for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) {
    const u = Math.abs((x % 16) - 7.5), q = Math.abs((y % 16) - 7.5), d = Math.floor(u + q); g.fillStyle = d === 7 || d === 3 ? hue[(Math.floor(x / 16) + Math.floor(y / 16)) % 4] : pick(dark); g.fillRect(x * c, y * c, c, c);
    g.fillStyle = (x + y) % 2 ? 'rgba(255,210,150,.07)' : 'rgba(0,0,0,.2)'; (x + y) % 2 ? g.fillRect(x * c, y * c, c, c * .3) : g.fillRect(x * c, y * c, c * .3, c);
  }
});
const starShape = (r, k = .46) => { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, q = i % 2 ? r * k : r; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * q, Math.cos(a) * q); } s.closePath(); return s; };

export function makeKitchen(canvas, { calm, onPick, bar = false }) {
  const swing = bar ? 10 : 1; // a day's move is small, so the bar shows it ten times stronger
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const small = Math.min(innerWidth, innerHeight) < 600;
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 2));
  const scene = new T.Scene(); scene.background = new T.Color(bar ? '#0c0814' : '#120b07'); scene.fog = new T.Fog(bar ? '#140c22' : '#1c100a', 48, 125);
  const camera = new T.PerspectiveCamera(42, 1, .3, 220);

  scene.add(new T.HemisphereLight(bar ? '#d9c4ff' : '#ffdcae', bar ? '#2a1638' : '#3b2216', bar ? 1.05 : 1.25));
  const key = new T.DirectionalLight('#ffe2bd', 1.15); key.position.set(-14, 22, 26); scene.add(key);
  for (const [x, y, z, c, p, d] of bar ? [[0, 9, -9, '#ffa45c', 200, 34], [-22, 8, 16, '#b04cff', 230, 36], [22, 8, 16, '#ff4c9a', 200, 36], [0, 8, 5, '#ffd2a0', 90, 24]] : [[0, 9, -9, '#ff9a48', 260, 34], [-22, 8, 16, '#ffab5c', 170, 34], [22, 8, 16, '#ffab5c', 170, 34], [0, 8, 5, '#ffd2a0', 90, 24]]) { const l = new T.PointLight(c, p, d, 1.6); l.position.set(x, y, z); scene.add(l); }

  // ---- Shared materials ----
  const mat = (color, roughness = .7, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness });
  const M = {
    black: mat('#1a1512', .45), wood: mat('#3a2013', .55), brass: mat('#c08a3e', .35, .55), steel: mat('#aeb1b0', .3, .5), copper: mat('#c26a34', .35, .5), clay: mat('#a34f2a', .85), clayDark: mat('#5b2b1a', .85),
    top: new T.MeshStandardMaterial({ map: marble(), roughness: .35 }), cane: new T.MeshBasicMaterial({ map: tile(solihiya(), 4, 1.3) }), plate: mat('#fbf3e4', .35), leafy: mat('#3d7a35', .8), red: mat('#a5301d', .5), orange: mat('#dd8a2e', .5), glow: new T.MeshBasicMaterial({ color: '#ffd08a' }),
  };
  if (bar) M.cane.color.set('#d6a2ff');
  const pile = bar ? mat('#f0b93a', .28, .45) : M.plate; // stacks: gold coins at the bar, plates in the dining room
  const mesh = (geo, m, x, y, z, parent) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
  const box = (w, h, d, m, x, y, z, p) => mesh(new T.BoxGeometry(w, h, d), m, x, y, z, p);
  const rod = (r, h, m, x, y, z, p, r2 = r, n = 16) => mesh(new T.CylinderGeometry(r, r2, h, n), m, x, y, z, p);
  const ball = (r, m, x, y, z, p) => mesh(new T.SphereGeometry(r, 18, 14), m, x, y, z, p);
  const dot = glowDot();
  const sprite = (tex, color, opacity, sx, sy, x, y, z, p) => { const s = new T.Sprite(new T.SpriteMaterial({ map: tex, color, opacity, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false })); s.scale.set(sx, sy, 1); s.position.set(x, y, z); p.add(s); return s; };

  // ---- The room ----
  const W = 38, BACK = -34, FRONT = 62, TALL = 18;
  {
    const floor = mesh(new T.PlaneGeometry(W * 2, FRONT - BACK), new T.MeshStandardMaterial({ map: tile(patchFloor(), 3, 4), roughness: .5 }), 0, 0, (FRONT + BACK) / 2, scene); floor.rotation.x = -Math.PI / 2;
    rod(18, .9, M.wood, 0, .45, -10, scene, 18, 72);
    const mat3 = mesh(new T.CircleGeometry(17.8, 72), new T.MeshStandardMaterial({ map: tile(banig(), 1.6, 1.6), roughness: .85 }), 0, .915, -10, scene); mat3.rotation.x = -Math.PI / 2;
    mesh(new T.TorusGeometry(18, .1, 6, 90), M.brass, 0, .9, -10, scene).rotation.x = Math.PI / 2;
    const wall = (w, h, m, x, y, z, ry) => { const o = mesh(new T.PlaneGeometry(w, h), m, x, y, z, scene); o.rotation.y = ry; return o; };
    const teal = bar ? plaster('#140a2a', '#3a1c5e', '#1c0e34') : plaster(), basic = map => new T.MeshBasicMaterial({ map });
    const depth = FRONT - BACK, mid = (FRONT + BACK) / 2;
    wall(W * 2, TALL, basic(teal), 0, TALL / 2, BACK, 0); wall(W * 2, TALL, basic(teal), 0, TALL / 2, FRONT, Math.PI);
    wall(depth, TALL, basic(teal), -W, TALL / 2, mid, Math.PI / 2); wall(depth, TALL, basic(teal), W, TALL / 2, mid, -Math.PI / 2);
    // Brass patchwork behind the kitchen, capiz screens beside it, red curtains at the ends
    wall(26, 15, basic(tile(brass(), 2.6, 1.5)), 0, 7.5, BACK + .2, 0);
    const shell = basic(tile(capiz(), 1, 1.4)), drape = basic(tile(curtain(), 1, 1));
    for (const s of [-1, 1]) {
      wall(9, 12, shell, s * 19, 7.4, BACK + .25, 0); wall(7, 16, drape, s * 28.5, 8, BACK + .4, 0);
      for (const z of [-20, -4, 12, 28, 44]) { wall(8, 9.5, shell, s * (W - .2), 8.2, z, -s * Math.PI / 2); wall(3.4, 16, drape, s * (W - .35), 8, z + 8, -s * Math.PI / 2); }
      box(.35, 13, .35, M.black, s * 14.2, 6.8, BACK + .4, scene); box(.35, 13, .35, M.black, s * 23.8, 6.8, BACK + .4, scene);
    }
    for (const x of [-24, -8, 8, 24]) wall(8, 9.5, shell, x, 8.2, FRONT - .2, Math.PI);
    for (const x of [-16, 0, 16]) wall(4, 16, drape, x, 8, FRONT - .3, Math.PI);
    const art = basic(sarimanok());
    for (const [x, z, ry] of [[-W + .5, -12, Math.PI / 2], [W - .5, 4, -Math.PI / 2]]) { wall(8.4, 7, art, x, 8.4, z, ry); }
    // At the bar: glowing shelves of bottles
    if (bar) for (const y of [4.4, 6.6, 8.8]) for (const s of [-1, 1]) {
      box(8.4, .14, 1, M.black, s * 8, y, BACK + .8, scene); box(8.4, .05, .06, new T.MeshBasicMaterial({ color: '#c06bff' }), s * 8, y - .06, BACK + 1.32, scene);
      for (let i = 0; i < 15; i++) { const c = pick(['#4a63e0', '#f0a030', '#7cc46a', '#d8471f', '#b04cff', '#f3d79a', '#1f8f74']), b = new T.MeshStandardMaterial({ color: c, roughness: .1, emissive: c, emissiveIntensity: .55 }), k = between(.9, 1.25), x = s * 8 - 3.9 + i * .557; rod(.17, k, b, x, y + .07 + k / 2, BACK + .8, scene, .17, 10); rod(.06, .4, b, x, y + .25 + k, BACK + .8, scene, .1, 8); }
    }
    // Shelves of burnay jars on the brass wall
    if (!bar) for (const y of [5.2, 8]) for (const s of [-1, 1]) { box(8, .16, 1, M.black, s * 8, y, BACK + .8, scene); for (let i = 0; i < 7; i++) { const r = between(.3, .5); rod(r * .6, r * 2.1, pick([M.clay, M.clayDark, M.top, M.copper]), s * 8 - 3.2 + i * 1.07, y + .1 + r * 1.05, BACK + .8, scene, r, 12); } }

    // Cloth ceiling
    const strip = new T.PlaneGeometry(W * 2 + 6, 3.4), rows = Math.round(depth / 1.7), tex = tile(bar ? cloth([['#160a2c', '#4b2a8a', '#8a5cd8'], ['#1a0b2e', '#6a2a7a', '#c25aa8'], ['#120a2a', '#33358f', '#6a78e0'], ['#1c0a26', '#5a2466', '#9a4c9a']]) : cloth(), 3, 1); tex.wrapT = T.ClampToEdgeWrapping;
    const cl = new T.InstancedMesh(strip, new T.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: .5, side: T.DoubleSide }), rows), o = new T.Object3D();
    for (let i = 0; i < rows; i++) { o.position.set((i % 5) * 1.13 - 2.2, 16.1 + Math.sin(i * .55) * .55, BACK + 1 + i * 1.7); o.updateMatrix(); cl.setMatrixAt(i, o.matrix); }
    cl.frustumCulled = false; scene.add(cl);
    const roof = wall(W * 2, depth, new T.MeshBasicMaterial({ color: '#180d07' }), 0, TALL, mid, 0); roof.rotation.x = Math.PI / 2;

    // Banana plants
    const lg = new T.PlaneGeometry(1.5, 6.4, 1, 6); lg.translate(0, 3.2, 0);
    const P = lg.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i); P.setZ(i, (y / 6.4) ** 2 * 2.6); } lg.computeVertexNormals();
    const pots = []; for (const s of [-1, 1]) { for (const z of [-30, -21, -12.5, 3.5, 20, 36, 52]) pots.push([s * between(33, 35), z]); pots.push([s * 14.8, BACK + 2], [s * 24, BACK + 2]); }
    const leaves = new T.InstancedMesh(lg, new T.MeshStandardMaterial({ map: leaf(), alphaTest: .4, side: T.DoubleSide, roughness: .7, emissive: '#15300f', emissiveIntensity: .8 }), pots.length * 10); let n = 0;
    for (const [x, z] of pots) { rod(1, 1.7, pick([M.clay, M.clayDark]), x, .85, z, scene, .7); for (let i = 0; i < 10; i++) { o.position.set(x, between(1.4, 3), z); o.rotation.set(0, i / 10 * TAU + rand(), 0); o.rotateX(between(.05, .55)); o.scale.setScalar(between(.75, 1.25)); o.updateMatrix(); leaves.setMatrixAt(n++, o.matrix); } }
    leaves.frustumCulled = false; scene.add(leaves);

    // Booths, tables and a few guests
    const hide = basic(tile(leather(), 2, 1)), gloss = [mat('#b23a1c', .15), mat('#cf7a24', .15), mat('#1f5a48', .15)];
    for (const s of [-1, 1]) for (const z of [11, 19.5, 28, 36.5, 45]) { box(1.1, 3.6, 7.4, M.wood, s * 31.2, 1.8, z, scene); const b = wall(7, 3, hide, s * 30.6, 2.1, z, -s * Math.PI / 2); b.material = hide; box(2.4, .9, 7, M.red, s * 29.4, .9, z, scene); }
    const glass = new T.MeshStandardMaterial({ color: '#f29a35', roughness: .1, transparent: true, opacity: .75, emissive: '#a34c08', emissiveIntensity: .6 });
    const shade = new T.MeshBasicMaterial({ map: dot, color: '#000', transparent: true, opacity: .5, depthWrite: false });
    const table = (x, z, k) => {
      rod(2.5, .34, M.black, x, 2.3, z, scene, 2.5, 40); rod(2.2, .06, gloss[k % 3], x, 2.5, z, scene, 2.2, 40); rod(.3, 2.2, M.black, x, 1.1, z, scene, .5);
      const sh = mesh(new T.PlaneGeometry(9, 9), shade, x, .04, z, scene); sh.rotation.x = -Math.PI / 2;
      for (let i = 0; i < 4; i++) { const a = i * 1.571 + k; rod(.5, .05, M.plate, x + Math.sin(a) * 1.5, 2.56, z + Math.cos(a) * 1.5, scene, .42, 20); rod(.16, .6, glass, x + Math.sin(a + .5) * 1.35, 2.82, z + Math.cos(a + .5) * 1.35, scene, .13, 12); }
      for (let i = 0; i < 3; i++) { const a = i * 2.094 + k * 1.3; rod(.95, .35, pick([M.red, M.orange]), x + Math.sin(a) * 3.7, 1.45, z + Math.cos(a) * 3.7, scene, .9, 24); rod(.14, 1.3, M.black, x + Math.sin(a) * 3.7, .65, z + Math.cos(a) * 3.7, scene, .5); }
    };
    [[-9.5, 25], [9.5, 25], [-21, 14], [21, 14], [-21, 27], [21, 27], [-12, 38], [12, 38], [-22, 43], [22, 43]].forEach(([x, z], i) => table(x, z, i));
  }

  // ---- Parols: Filipino star lanterns ----
  function parol(r, x, y, z, parent) {
    const g = new T.Group(); g.position.set(x, y, z); parent.add(g);
    const tex = paint(512, 512, (c, w) => {
      c.translate(256, 256); const C = ['#ffe5a8', '#ff9c3e', '#ffd27a', '#e4572e', '#ffc35a'];
      c.fillStyle = '#ffdf9e'; c.fillRect(-256, -256, w, w);
      for (let i = 0; i < 40; i++) { c.fillStyle = C[i % 5]; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 256, i / 40 * TAU, (i + 1) / 40 * TAU); c.fill(); }
      for (const [q, col] of [[150, '#b8321f'], [128, '#ffe9b8'], [92, '#1f8f74'], [70, '#ffd27a'], [34, '#e4572e']]) { c.fillStyle = col; c.beginPath(); c.arc(0, 0, q, 0, 7); c.fill(); }
      c.strokeStyle = '#4a240c'; c.lineWidth = 4; for (let i = 0; i < 20; i++) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(i / 20 * TAU) * 256, Math.sin(i / 20 * TAU) * 256); c.stroke(); } for (const q of [70, 150, 200]) { c.beginPath(); c.arc(0, 0, q, 0, 7); c.stroke(); }
    });
    const geo = new T.ExtrudeGeometry(starShape(r), { depth: r * .16, bevelEnabled: false }); geo.translate(0, 0, -r * .08);
    const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) { const p = geo.attributes.position; uv.setXY(i, p.getX(i) / r / 2 + .5, p.getY(i) / r / 2 + .5); }
    mesh(geo, new T.MeshBasicMaterial({ map: tex }), 0, 0, 0, g);
    const ring = mesh(new T.TorusGeometry(r * .82, r * .035, 8, 60), new T.MeshBasicMaterial({ color: '#e0a243' }), 0, 0, 0, g);
    const tassel = new T.MeshBasicMaterial({ color: '#d86a24' }); for (const s of [-1, 1]) { const t = mesh(new T.ConeGeometry(r * .13, r * .75, 10), tassel, s * r * .59, -r * 1.12, 0, g); t.rotation.z = Math.PI * 0; ball(r * .07, M.brass, s * r * .59, -r * .78, 0, g); }
    const halo = sprite(dot, '#ff9a3c', .42, r * 5, r * 5, 0, 0, -.2, g); rod(.03, 9, M.black, 0, r + 4.5, 0, g);
    return { g, ring, halo };
  }
  const star = parol(3.5, 0, 10.4, BACK + 2.2, scene);
  const lamps = [[-20, 11, 12, 1.5], [20, 11, 12, 1.5], [-20, 11.2, 30, 1.6], [20, 11.2, 30, 1.6], [-26, 10.6, -14, 1.4], [26, 10.6, -14, 1.4], [-10, 11.4, 46, 1.3], [10, 11.4, 46, 1.3]].map(([x, y, z, r]) => parol(r, x, y, z, scene));

  // ---- People ----
  const SKIN = ['#b97a4e', '#a5673f', '#c98d60', '#8f5735'];
  function person({ coat, apron, skin, hair = '#17100d', hat = 'cap', bun = false }) {
    const g = new T.Group(), c = mat(coat), a = mat(apron), s = mat(skin), h = mat(hair), dark = mat('#221a17');
    for (const x of [-.24, .24]) { const l = mesh(new T.CapsuleGeometry(.2, .95, 4, 10), dark, x, .75, 0, g); l.scale.z = .9; box(.3, .16, .56, M.black, x, .08, -.08, g); }
    const body = mesh(new T.CapsuleGeometry(.47, .85, 6, 16), c, 0, 2.05, 0, g); body.scale.z = .72;
    const ap = mesh(new T.CylinderGeometry(.49, .56, 1.5, 18, 1, true, Math.PI - 1.15, 2.3), a, 0, 1.65, 0, g); ap.scale.z = .8; a.side = T.DoubleSide;
    box(.95, .1, .06, a, 0, 1.92, .37, g); for (const x of [-1, 1]) { const r = box(.07, .62, .05, a, x * .08, 1.62, .4, g); r.rotation.z = x * .16; }
    rod(.16, .3, s, 0, 2.9, 0, g, .19, 12); const head = new T.Group(); head.position.y = 3.32; g.add(head);
    const sk = ball(.41, s, 0, 0, 0, head); sk.scale.set(.94, 1.06, .97);
    const hr = mesh(new T.SphereGeometry(.44, 20, 14, 0, TAU, 0, 1.7), h, 0, .04, .05, head); hr.rotation.x = .5;
    if (bun) ball(.2, h, 0, .08, .47, head);
    for (const x of [-1, 1]) { ball(.045, M.black, x * .15, .03, -.38, head); const b = box(.13, .03, .03, h, x * .15, .15, -.385, head); b.rotation.z = -x * .12; ball(.075, s, x * .4, -.02, .01, head); }
    ball(.055, s, 0, -.07, -.41, head); const smile = mesh(new T.TorusGeometry(.1, .017, 6, 14, Math.PI), mat('#6d2c20'), 0, -.15, -.375, head); smile.rotation.z = Math.PI;
    if (hat === 'toque') { rod(.42, .42, M.plate, 0, .46, .02, head, .42, 24); for (let i = 0; i < 7; i++) ball(.25, M.plate, Math.sin(i / 7 * TAU) * .28, .92, Math.cos(i / 7 * TAU) * .28 + .02, head); rod(.38, .5, M.plate, 0, .82, .02, head, .4, 24); }
    if (hat === 'cap') { rod(.44, .26, M.black, 0, .34, .02, head, .45, 24); }
    if (hat === 'band') { const b = rod(.46, .17, mat(apron), 0, .22, .03, head, .455, 24); b.rotation.x = .12; box(.26, .1, .05, mat(apron), .1, .15, .5, head).rotation.z = .5; }
    const hands = [-1, 1].map(x => {
      const arm = new T.Group(); arm.position.set(x * .56, 2.52, 0); g.add(arm);
      const up = mesh(new T.CapsuleGeometry(.15, .5, 4, 10), c, x * .05, -.32, -.1, arm); up.rotation.x = -.35;
      const fore = mesh(new T.CapsuleGeometry(.12, .5, 4, 10), s, 0, -.62, -.5, arm); fore.rotation.x = Math.PI / 2 - .15; ball(.13, s, -x * .04, -.58, -.88, arm); return arm;
    });
    return { g, head, hands };
  }

  // The chef's counter: guests with the best seats in the house
  {
    const shirts = ['#1f5a48', '#8f3018', '#d3a04a', '#e9dcc4', '#5b3b86', '#2c3e50', '#b5712a', '#efe3cf'];
    for (let i = 0; i < 9; i++) {
      const a = (i - 4) * .215, seat = new T.Group(); seat.position.set(Math.sin(a) * 18.6, 0, -10 + Math.cos(a) * 18.6); seat.rotation.y = a; scene.add(seat);
      box(4.35, 2.5, .8, M.black, 0, 1.25, 0, seat); box(4.5, .18, 1.6, M.top, 0, 2.58, .1, seat); mesh(new T.PlaneGeometry(4.2, 1.9), M.cane, 0, 1.25, .42, seat); box(4.5, .07, .07, M.brass, 0, 2.48, .9, seat);
      rod(.42, .05, M.plate, -.9, 2.7, .25, seat, .36, 20); rod(.14, .5, M.orange, .1, 2.92, .1, seat, .11, 12);
      for (const x of [-1, 1]) {
        rod(.62, .3, pick([M.red, M.orange]), x, 1.75, 1.75, seat, .58, 22); rod(.09, 1.7, M.black, x, .85, 1.75, seat, .34, 14);
        if ((i * 2 + (x > 0)) % 5 === 2 || i === 4) continue;
        const k = i * 2 + (x > 0), w = person({ coat: shirts[k % 8], apron: shirts[k % 8], skin: SKIN[k % 4], hat: 'none', bun: k % 3 === 1, hair: k % 6 === 5 ? '#77706a' : '#17100d' });
        w.g.children.filter(c => c.position.y < 1).forEach(c => { c.visible = false; }); w.g.position.set(x, .45, 1.75); w.g.rotation.y = between(-.35, .35); seat.add(w.g);
      }
    }
  }

  // ---- Food ----
  const steam = [];
  const pot = (g, x, y, z, r, m, soup) => { const pts = [[.62, 0], [.95, .22], [1, .5], [.82, .82], [.9, .95]].map(([a, b]) => new T.Vector2(a * r, b * r * 1.25)); mesh(new T.LatheGeometry(pts, 24), Object.assign(m.clone(), { side: T.DoubleSide }), x, y, z, g); rod(r * .84, .05, mat(soup, .25), x, y + r * 1.0, z, g, r * .84, 24); };
  const FOOD = [
    g => { rod(.85, 1.1, M.steel, .1, .55, 0, g, .85, 28); mesh(new T.TorusGeometry(.86, .05, 8, 32), M.steel, .1, 1.1, 0, g).rotation.x = Math.PI / 2; rod(.8, .04, mat('#c9b061', .2), .1, 1.03, 0, g, .8, 28); for (let i = 0; i < 9; i++) ball(.13, pick([M.leafy, M.red, M.plate, mat('#5b3b86')]), .1 + Math.sin(i * 2.4) * .5, 1.07, Math.cos(i * 2.4) * .5, g); },
    g => { pot(g, -.35, 0, 0, .52, M.clay, '#4a1f0d'); pot(g, .75, 0, .1, .44, M.clayDark, '#5c2a10'); for (let i = 0; i < 5; i++) ball(.13, mat('#7a3817', .3), -.35 + Math.sin(i * 1.26) * .24, .57, Math.cos(i * 1.26) * .24, g); },
    g => { box(2.2, .5, 1.1, M.black, 0, .25, 0, g); const e = box(2, .04, .9, new T.MeshBasicMaterial({ color: '#ff5a1c' }), 0, .51, 0, g); e.name = 'ember'; for (let i = 0; i < 9; i++) { const x = -.9 + i * .225, k = rod(.018, 1.3, M.brass, x, .64, .05, g, .018, 6); k.rotation.x = Math.PI / 2; for (let j = 0; j < 4; j++) { const f = ball(.085, i % 3 ? mat('#8c3b16', .3) : M.orange, x, .66, -.32 + j * .2, g); f.scale.set(1, .8, 1.1); } } },
    g => { const b = mesh(new T.SphereGeometry(.95, 28, 12, 0, TAU, Math.PI / 2, Math.PI / 2.6), Object.assign(M.black.clone(), { side: T.DoubleSide }), 0, .95, 0, g); b.scale.y = .85; for (let i = 0; i < 16; i++) { const t = mesh(new T.TorusGeometry(between(.24, .52), .032, 6, 24), mat(pick(['#e6b155', '#d99b3d', '#f0c470'])), between(-.2, .2), .72 + i * .018, between(-.2, .2), g); t.rotation.set(Math.PI / 2 + between(-.4, .4), between(-.3, .3), 0); } for (let i = 0; i < 10; i++) ball(.075, pick([M.leafy, M.red, M.orange]), between(-.5, .5), 1.02, between(-.4, .4), g); const h = rod(.05, 1.1, M.wood, 1.35, 1, 0, g); h.rotation.z = -1.25; },
    g => { const s = new T.Group(); s.name = 'spin'; s.position.y = 1.15; g.add(s); const skin = mat('#a8481a', .25), body = mesh(new T.CapsuleGeometry(.42, 1.1, 8, 20), skin, 0, 0, 0, s); body.rotation.z = Math.PI / 2; ball(.32, skin, -1.05, .03, 0, s); const n = rod(.14, .26, skin, -1.36, 0, 0, s); n.rotation.z = Math.PI / 2; for (const z of [-1, 1]) { const e = mesh(new T.ConeGeometry(.12, .28, 8), skin, -1, .3, z * .17, s); e.rotation.x = z * .4; for (const x of [-.55, .6]) { const l = mesh(new T.CapsuleGeometry(.09, .32, 4, 8), skin, x, -.4, z * .2, s); l.rotation.z = x > 0 ? .5 : -.5; } } const r = rod(.04, 3, M.steel, 0, 0, 0, s); r.rotation.z = Math.PI / 2; for (const x of [-1.5, 1.5]) box(.1, 1.25, .1, M.black, x, .62, 0, g); box(2.4, .16, .8, M.black, 0, .08, 0, g); mesh(new T.BoxGeometry(2.2, .05, .65), new T.MeshBasicMaterial({ color: '#f2541b' }), 0, .18, 0, g); },
    g => { for (const [x, z] of [[-.7, .1], [0, -.15], [.7, .1]]) { let y = 0; [['#7a2a1c', .16], ['#f3d79a', .16], ['#3f8d4c', .13], ['#fff6e8', .26], ['#e8a22e', .12]].forEach(([c, h], i) => { rod(.24 + i * .025, h, mat(c, .3), x, y + h / 2, z, g, .22 + i * .025, 18); y += h; }); ball(.24, mat('#7d55b3', .6), x, y + .1, z, g); const f = box(.2, .06, .13, mat('#f1c445'), x + .15, y + .3, z, g); f.rotation.z = .3; ball(.06, M.red, x - .1, y + .33, z, g); } },
    g => { for (let i = 0; i < 6; i++) { const x = -1 + i * .4, c = pick(['#2f6b45', '#8c4a16', '#c08a3e', '#6b1f18']); rod(.13, .7, mat(c, .15), x, .35, .25, g); rod(.05, .35, mat(c, .15), x, .87, .25, g, .1); } for (const x of [-.6, .1, .8]) { rod(.2, .55, new T.MeshStandardMaterial({ color: '#f4c13d', roughness: .1, transparent: true, opacity: .8 }), x, .28, -.3, g, .15); ball(.09, M.leafy, x + .08, .58, -.3, g); } for (let i = 0; i < 9; i++) ball(.1, mat(i % 3 ? '#79a834' : '#e59b2b', .4), 1.15 + (i % 3) * .19, .1 + (i > 5 ? .16 : 0), -.2 + (i % 2) * .2, g); },
    g => { box(1.9, .7, 1.1, M.steel, 0, .35, 0, g); box(1.7, .04, .9, mat('#c98b2c', .15), 0, .71, 0, g); for (let i = 0; i < 14; i++) { const l = mesh(new T.CapsuleGeometry(.085, .5, 4, 8), mat(pick(['#d8932f', '#c67a24', '#e3a743']), .5), -.6 + (i % 7) * .2, .8 + (i > 6 ? .15 : 0), i > 6 ? 0 : .05, g); l.rotation.set(Math.PI / 2, 0, between(-.25, .25)); } },
    g => { pot(g, -.45, 0, 0, .56, M.copper, '#d8841f'); pot(g, .75, 0, .05, .42, M.clay, '#7b2b13'); for (let i = 0; i < 6; i++) ball(.1, pick([M.leafy, mat('#5b3b86'), mat('#f0d9a8')]), -.45 + Math.sin(i) * .28, .62, Math.cos(i) * .28, g); },
    g => { mesh(new T.SphereGeometry(1, 26, 14, 0, TAU, 0, Math.PI / 2), M.clay, .1, 0, .1, g); const m = mesh(new T.CircleGeometry(.42, 22, 0, Math.PI), new T.MeshBasicMaterial({ color: '#ff8a2a' }), .1, .05, 1.02, g); m.rotation.x = -.35; for (const x of [-1.05, 1.25]) { rod(.36, .03, M.leafy, x, .03, -.35, g, .36, 8); rod(.3, .13, mat('#eab54d', .5), x, .1, -.35, g, .3, 22); box(.16, .04, .16, M.plate, x, .19, -.35, g); } },
  ];

  // ---- Drinks ----
  function pour(g, [, glass, color, garnish]) {
    const drink = new T.MeshStandardMaterial({ color, roughness: .12, emissive: color, emissiveIntensity: .45 }), clear = new T.MeshStandardMaterial({ color: '#dfe8ff', roughness: .05, transparent: true, opacity: .3, side: T.DoubleSide, depthWrite: false }), trimmed = mat(garnish, .5);
    [[-.55, .25], [.15, -.2], [.85, .25]].forEach(([x, z], i) => {
      const o = new T.Group(); o.position.set(x, 0, z); o.scale.setScalar(1.25); g.add(o);
      if (glass === 'martini') { rod(.24, .03, clear, 0, .02, 0, o); rod(.025, .45, clear, 0, .24, 0, o); mesh(new T.CylinderGeometry(.38, .03, .42, 24, 1, true), clear, 0, .66, 0, o); rod(.31, .3, drink, 0, .62, 0, o, .03, 24); ball(.07, trimmed, .12, .8, 0, o); }
      if (glass === 'rocks') { mesh(new T.CylinderGeometry(.27, .24, .5, 22, 1, true), clear, 0, .26, 0, o); rod(.24, .3, drink, 0, .17, 0, o, .22, 22); box(.19, .19, .19, clear, .02, .33, .02, o).rotation.set(.4, .5, .2); const p = mesh(new T.TorusGeometry(.1, .03, 6, 16, 4), trimmed, .2, .5, 0, o); p.rotation.y = i; }
      if (glass === 'tall') { mesh(new T.CylinderGeometry(.21, .18, .95, 20, 1, true), clear, 0, .48, 0, o); rod(.18, .78, drink, 0, .4, 0, o, .16, 20); const s = rod(.13, .03, trimmed, .2, .95, 0, o, .13, 18); s.rotation.z = Math.PI / 2; const w = rod(.018, 1, M.plate, -.05, .75, 0, o, .018, 6); w.rotation.z = .18; }
      if (glass === 'coconut') { const c = mesh(new T.SphereGeometry(.36, 20, 12, 0, TAU, .9, 2.2), mat('#7a9c3c', .7), 0, .34, 0, o); c.scale.y = .95; rod(.27, .04, drink, 0, .53, 0, o, .27, 20); const w = rod(.02, .8, trimmed, .06, .75, 0, o, .02, 6); w.rotation.z = -.3; ball(.08, trimmed, -.16, .6, .1, o); }
    });
    rod(.2, .6, M.steel, 1.35, .3, -.1, g, .16, 18); rod(.1, .22, M.steel, 1.35, .7, -.1, g, .18, 18); // shaker
  }

  // ---- The door between the rooms ----
  const door = new T.Group(); door.position.set(19, 0, BACK + .5); scene.add(door);
  {
    const glow = bar ? '#ffb45c' : '#b45cff', sign = paint(1024, 256, (g, w, h) => {
      g.fillStyle = '#0d0710'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '112px "Yeseva One", Georgia, serif'; g.shadowColor = glow; g.shadowBlur = 38;
      for (let i = 0; i < 3; i++) { g.fillStyle = bar ? '#ffe0ae' : '#efd6ff'; g.fillText(bar ? 'Dining room' : 'Coin bar', w / 2, h / 2); } g.strokeStyle = glow; g.lineWidth = 8; g.strokeRect(16, 16, w - 32, h - 32);
    });
    const inside = paint(256, 512, (g, w, h) => { const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, bar ? '#5e3312' : '#2a1250'); k.addColorStop(.6, bar ? '#d88a3a' : '#7a35c8'); k.addColorStop(1, bar ? '#3a1d0a' : '#1c0c36'); g.fillStyle = k; g.fillRect(0, 0, w, h); });
    mesh(new T.PlaneGeometry(6.6, 9.4), new T.MeshBasicMaterial({ map: inside, fog: false }), 0, 4.7, .1, door);
    for (const x of [-3.5, 3.5]) box(.5, 9.8, .5, M.brass, x, 4.9, .2, door); box(7.5, .5, .5, M.brass, 0, 9.7, .2, door);
    mesh(new T.PlaneGeometry(8.4, 2.1), new T.MeshBasicMaterial({ map: sign, fog: false }), 0, 11.4, .4, door); sprite(dot, glow, .4, 15, 15, 0, 6, .6, door);
    door.traverse(m => { m.userData.tower = 'door'; });
  }

  // ---- Stations ----
  const flame = flameTex(bar), smoke = dot, roots = new T.Group(); scene.add(roots);
  const towers = new Map(), plateGeo = new T.CylinderGeometry(.46, .34, .085, 22);
  const FLOOR = .9, R = 15.2, MID = -5; // the stations curve around the head chef, who stands at MID + a little

  function station(id, look, angle) {
    const g = new T.Group(); g.position.set(Math.sin(angle) * R, FLOOR, MID + Math.cos(angle) * R); g.rotation.y = angle; roots.add(g);
    const strip = new T.MeshBasicMaterial({ color: FLAT });
    box(5, 1.7, 1.7, M.black, 0, .85, -.6, g); box(5.2, .2, 2, M.top, 0, 1.8, -.6, g); const pn = mesh(new T.PlaneGeometry(4.7, 1.2), M.cane, 0, .85, -1.47, g); pn.rotation.y = Math.PI;
    box(5.24, .1, .1, strip, 0, 1.66, -1.6, g); box(5.24, .1, .1, strip, 0, .12, -1.5, g);
    const food = new T.Group(); food.position.set(-.15, 1.9, -.6); food.scale.setScalar(.92); g.add(food); bar ? pour(food, DRINKS[drinkIndex(id, look)]) : FOOD[dishIndex(id, look)](food);
    box(1.15, .22, 1.05, M.black, -1.95, 2, -.6, g); mesh(new T.TorusGeometry(.32, .05, 6, 20), M.steel, -1.95, 2.13, -.6, g).rotation.x = Math.PI / 2;
    const fire = [0, 1, 2].map(i => sprite(flame, '#fff', i === 1 ? .85 : .42, 1, 2, -1.95 + (i - 1) * .22, 2.1, -.6 + (i === 1 ? -.06 : .05), g)); fire.forEach(f => f.center.set(.5, .08));
    const heat = sprite(dot, bar ? '#5a6bff' : '#ff7a2a', .5, 4, 4, -1.95, 2.8, -.6, g);
    const plates = new T.InstancedMesh(plateGeo, pile, 40), o = new T.Object3D(); for (let i = 0; i < 40; i++) { o.position.set(1.95 + between(-.03, .03), 1.95 + i * .092, -.6 + between(-.03, .03)); o.updateMatrix(); plates.setMatrixAt(i, o.matrix); } plates.count = 0; plates.frustumCulled = false; g.add(plates);
    const puffs = [0, 1, 2, 3].map(i => { const s = new T.Sprite(new T.SpriteMaterial({ map: smoke, color: '#8d857d', transparent: true, opacity: 0, depthWrite: false })); s.userData.k = i / 4; g.add(s); return s; });
    const cone = mesh(new T.ConeGeometry(.75, .95, 24, 1, true), Object.assign(M.copper.clone(), { side: T.DoubleSide }), 0, 8.2, -.6, g); rod(.03, 8, M.black, 0, 12.6, -.6, g); ball(.2, M.glow, 0, 7.85, -.6, g); sprite(dot, '#ffb760', .45, 3, 3, 0, 7.8, -.6, g); cone.name = 'lamp';
    const k = look, who = person({ coat: ['#f4ecdf', '#23201e', '#efe3cf', '#3b2a22'][k % 4], apron: ['#8f3018', '#b5712a', '#1f5a48', '#5b3b86'][k % 4], skin: SKIN[k % 4], hat: ['band', 'cap', 'band', 'none'][k % 4], bun: k % 4 === 3 || k % 5 === 2, hair: k % 7 === 6 ? '#8f8a86' : '#17100d' });
    who.g.position.set(.1, 0, 1.15); g.add(who.g);
    g.traverse(m => { m.userData.tower = id; });
    return { id, g, strip, fire, heat, plates, puffs, who, food, angle, look, x: g.position.x, z: g.position.z, want: 1, f: .2, pct: 0, spin: food.getObjectByName('spin'), top: 6.1 };
  }

  // The pass, with the head chef
  const pass = (() => {
    const g = new T.Group(); g.position.set(0, FLOOR, MID + 1); scene.add(g); const strip = new T.MeshBasicMaterial({ color: FLAT });
    box(8.6, 1.7, 1.8, M.black, 0, .85, -.6, g); box(9, .22, 2.2, M.top, 0, 1.81, -.6, g); const front = mesh(new T.PlaneGeometry(8.2, 1.2), M.cane, 0, .85, .32, g), rear = mesh(new T.PlaneGeometry(8.2, 1.2), M.cane, 0, .85, -1.52, g); rear.rotation.y = Math.PI; front.name = 'panel';
    for (const z of [.44, -1.66]) box(9.04, .1, .1, strip, 0, 1.66, z, g);
    const stacks = [-3.7, -2.6, 2.6, 3.7].map(x => { const m = new T.InstancedMesh(plateGeo, pile, 30), o = new T.Object3D(); for (let i = 0; i < 30; i++) { o.position.set(x + between(-.03, .03), 1.97 + i * .092, -.6 + between(-.03, .03)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.count = 0; m.frustumCulled = false; g.add(m); return m; });
    // Dishes waiting to go out
    for (const [x, c] of [[-1.3, '#a8481a'], [0, '#e6b155'], [1.3, '#7d55b3']]) { rod(.58, .07, M.plate, x, 1.97, -.9, g, .46, 26); rod(.4, .03, M.leafy, x, 2.02, -.9, g, .4, 7); const d = ball(.27, mat(c, .4), x, 2.08, -.9, g); d.scale.y = .7; }
    const rail = new T.Group(); g.add(rail); box(8.6, .1, .1, M.brass, 0, 5.5, -1.1, rail); for (const x of [-4.25, 4.25]) box(.1, 3.7, .1, M.brass, x, 3.7, -1.1, rail);
    const cones = new T.Group(); g.add(cones); for (const x of [-3, -1, 1, 3]) { mesh(new T.ConeGeometry(.6, .8, 22, 1, true), Object.assign(M.copper.clone(), { side: T.DoubleSide }), x, 7.4, -.6, cones); rod(.03, 9, M.black, x, 12.3, -.6, cones); ball(.16, M.glow, x, 7.1, -.6, cones); sprite(dot, '#ffb760', .42, 2.6, 2.6, x, 7, -.6, cones); }
    const who = person(bar ? { coat: '#f4ecdf', apron: '#4a2070', skin: SKIN[2], hat: 'none', bun: true } : { coat: '#fffaf0', apron: '#1f1a17', skin: SKIN[0], hat: 'toque' }); who.g.position.set(0, 0, 1.25); who.g.scale.setScalar(1.1); g.add(who.g);
    g.traverse(m => { m.userData.tower = 'all'; });
    return { id: 'all', g, strip, stacks, rail, who, angle: 0, look: 0, x: 0, z: MID + 1, pct: 0, top: 6.9 };
  })();

  // Order tickets that slide from each station to the pass
  const ticketTex = paint(96, 128, (g, w, h) => { g.fillStyle = '#fff6e0'; g.fillRect(0, 0, w, h); g.fillStyle = '#5a4a3c'; [30, 48, 66].forEach((y, i) => g.fillRect(12, y, [66, 50, 60][i], 6)); g.fillStyle = '#fff'; g.fillRect(0, 88, w, 40); });
  const ticketGeo = new T.PlaneGeometry(.62, .82), fly = [], hung = [];
  const ticket = parent => { const m = new T.MeshBasicMaterial({ map: ticketTex, side: T.DoubleSide }), t = mesh(ticketGeo, m, 0, 0, 0, parent), band = mesh(new T.PlaneGeometry(.62, .24), new T.MeshBasicMaterial({ color: FLAT, side: T.DoubleSide }), 0, -.29, .006, t), b2 = mesh(band.geometry, band.material, 0, -.29, -.006, t); return { t, band, b2 }; };

  // ---- Kitchen screens, hung at whichever station is open ----
  const desk = new T.Group(); desk.visible = false; scene.add(desk); const screens = [], trim = new T.MeshBasicMaterial({ color: FLAT });
  for (const [x, y, z, w, h, ry] of [[-2.65, 4.05, -1.75, 2.5, 1.6, .34], [0, 4.05, -2.15, 2.75, 1.6, 0], [2.65, 4.05, -1.75, 2.5, 1.6, -.34], [-1.55, 5.8, -2.15, 2.9, 1.6, .1], [1.55, 5.8, -2.15, 2.9, 1.6, -.1]]) {
    const c = document.createElement('canvas'); c.width = 640; c.height = Math.round(640 * h / w); const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
    const back = box(w + .16, h + .16, .1, M.brass, x, y, z, desk); back.rotation.y = ry; mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, fog: false }), 0, 0, .056, back); screens.push({ c, g: c.getContext('2d'), tex });
  }
  box(8.4, .12, .12, trim, 0, 6.85, -2.1, desk); for (const x of [-4, 4]) rod(.05, 9, M.black, x, 11.2, -2.1, desk);
  const lamp = new T.PointLight('#ffd9ae', 40, 14, 1.6); lamp.position.set(1, 7, 4); desk.add(lamp);

  // ---- Camera ----
  const tallScreen = () => canvas.clientWidth < canvas.clientHeight;
  // Narrow screens step back and widen the lens until every station fits
  const narrow = () => T.MathUtils.clamp((1.2 - canvas.clientWidth / canvas.clientHeight) / .7, 0, 1), wideLens = () => 42 + 22 * narrow();
  const home = () => ({ yaw: 0, pitch: .3 - .14 * narrow(), dist: T.MathUtils.clamp(18.5 / Math.tan(wideLens() * Math.PI / 360) / (canvas.clientWidth / canvas.clientHeight), 33, 60) }), HOME_AT = new T.Vector3(0, 4.4, -5);
  const cam = { ...home(), at: HOME_AT.clone() }, goal = { ...home(), at: HOME_AT.clone() };
  if (!calm) { cam.dist += 18; cam.yaw = -.35; }
  let focus = null, pad = [0, 0]; const shift = [0, 0];
  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); if (!focus) Object.assign(goal, { dist: home().dist, pitch: home().pitch }); }
  const ro = new ResizeObserver(resize); ro.observe(canvas); resize();

  const down = new Map(); let moved = 0, pinch = 0, turned = 0;
  const clamp = T.MathUtils.clamp, zoom = f => { goal.dist = focus ? clamp(goal.dist * f, 6, 15) : clamp(goal.dist * f, 14, tallScreen() ? 64 : 52); };
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); down.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; });
  canvas.addEventListener('pointermove', e => {
    const p = down.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy); down.set(e.pointerId, [e.clientX, e.clientY]);
    if (down.size === 2) { const [a, b] = [...down.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; return; }
    const lim = focus ? .75 : .95; turned = clamp(turned - dx * .004, -lim, lim); goal.pitch = clamp(goal.pitch + dy * .003, focus ? 0 : .05, focus ? .6 : .55);
  });
  const up = e => {
    const was = down.delete(e.pointerId); pinch = 0; if (!was || moved > 8 || e.type !== 'pointerup') return;
    const b = canvas.getBoundingClientRect(), ray = new T.Raycaster(); ray.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), camera); ray.camera = camera;
    const hit = ray.intersectObjects([roots, pass.g, door], true).find(h => !h.object.isSprite); if (hit) onPick(hit.object.userData.tower);
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.08 : .93); }, { passive: false });

  const v = new T.Vector3(); let last = performance.now(), time = 0;
  function frame(nowMs) {
    const dt = Math.min(.05, (nowMs - last) / 1000); last = nowMs; time += dt; const ease = calm ? 1 : 1 - Math.exp(-dt * 4), now = calm ? 1 : time;
    const open = focus && towers.get(focus);
    for (const s of towers.values()) {
      if (s === pass) continue; s.f += (s.want - s.f) * ease; const dim = s === open ? .5 : 1;
      s.fire.forEach((f, i) => { const k = 1 + Math.sin(now * (9 + i * 3.1) + i * 2 + s.look) * .1 + Math.sin(now * 17 + i) * .05; f.scale.set((.55 + s.f * .5) * (i === 1 ? 1.15 : .8), s.f * 1.75 * k * dim * (i === 1 ? 1.15 : .8), 1); });
      s.heat.scale.setScalar(2.4 + s.f * 1.7); s.heat.material.opacity = (.2 + s.f * .16) * dim;
      const sad = clamp(-s.pct * 1.9, 0, .8); s.puffs.forEach(p => { const k = (now * .16 + p.userData.k) % 1; p.position.set(-1.95 + Math.sin(k * 5 + p.userData.k * 9) * .3, 2.5 + k * 4, -.6); p.scale.setScalar(.9 + k * 2.4); p.material.opacity = sad * Math.sin(k * Math.PI) * .75 * (s === open ? .3 : 1); });
      if (!calm) { s.who.hands.forEach((h, i) => { h.rotation.x = Math.sin(now * 5 + i * 2.4 + s.look) * .11; h.rotation.y = Math.sin(now * 2.7 + i + s.look) * .1; }); s.who.head.rotation.y = Math.sin(now * .7 + s.look * 2) * .18; s.who.head.rotation.x = -.12 + Math.sin(now * 1.1 + s.look) * .06; if (s.spin) s.spin.rotation.x = now * .7; }
    }
    if (!calm) { pass.who.head.rotation.y = Math.sin(now * .5) * .45; pass.who.hands.forEach((h, i) => { h.rotation.x = Math.sin(now * 2.6 + i * 2) * .12; }); [star, ...lamps].forEach((l, i) => { l.g.rotation.y = Math.sin(now * .35 + i) * (i ? .35 : .06); }); }
    fly.forEach(f => { if (!calm) f.k = (f.k + dt * .16) % 1; const s = f.s, k = f.k, a = Math.min(1, k * 1.25), o = f.t.t; o.visible = a < 1 && !focus; o.position.set(s.x * .9 * (1 - a), FLOOR + 3.3 + Math.sin(a * Math.PI) * 2.6 + a * 1.6, (s.z - MID) * .9 * (1 - a) + MID + a * .1); o.lookAt(camera.position); o.rotation.z += Math.sin(now * 3 + f.k * 9) * .12; });

    if (open) { goal.yaw = open.base + turned; goal.at.set(open.x, FLOOR + 4.1, open.z).addScaledVector(v.set(Math.sin(open.angle), 0, Math.cos(open.angle)), -.4); }
    else goal.yaw = turned + (calm || down.size ? 0 : Math.sin(time * .12) * .07);
    for (const k of ['yaw', 'pitch', 'dist']) cam[k] += (goal[k] - cam[k]) * ease;
    cam.at.lerp(goal.at, ease); shift[0] += (pad[0] - shift[0]) * ease; shift[1] += (pad[1] - shift[1]) * ease;
    camera.position.set(clamp(cam.at.x + Math.sin(cam.yaw) * Math.cos(cam.pitch) * cam.dist, 2 - W, W - 2), Math.min(13, cam.at.y + Math.sin(cam.pitch) * cam.dist), clamp(cam.at.z + Math.cos(cam.yaw) * Math.cos(cam.pitch) * cam.dist, BACK + 1.5, FRONT - 1.5));
    const fov = focus ? (tallScreen() ? 50 : 42) : wideLens(); camera.fov += (fov - camera.fov) * ease;
    camera.lookAt(cam.at); const w = canvas.clientWidth, h = canvas.clientHeight; camera.setViewOffset(w, h, shift[0] / 2, shift[1] / 2, w, h);
    renderer.render(scene, camera);
  }

  const api = {
    // items: [{id, look}], the first is the head chef
    setTowers(items) {
      for (const s of towers.values()) if (s !== pass) { roots.remove(s.g); s.g.traverse(o => { if (o.geometry && o.geometry !== plateGeo && !o.isSprite) o.geometry.dispose(); }); }
      towers.clear(); towers.set('all', pass); pass.base = .3;
      fly.splice(0).forEach(f => scene.remove(f.t.t)); hung.splice(0).forEach(h => pass.rail.remove(h.t));
      const list = items.slice(1), n = list.length, step = Math.min(.46, 3.5 / n);
      list.forEach(({ id, look }, i) => {
        const a = Math.PI - (i - (n - 1) / 2) * step * -1, s = station(id, look, a); s.base = a + .3; towers.set(id, s);
        for (const k of [0, .5]) fly.push({ s, k: (k + i / n * .5) % 1, t: ticket(scene) });
        const h = ticket(pass.rail); h.t.position.set((i - (n - 1) / 2) * Math.min(1.05, 7.6 / n), 5, -1.03); h.s = s; hung.push(h);
      });
    },
    // state: {id: {plates, pct}}
    update(state) {
      for (const [id, d] of Object.entries(state)) {
        const s = towers.get(id); if (!s) continue; const c = tone(d.pct * swing); s.pct = d.pct * swing; s.strip.color.set(c);
        if (s === pass) { let left = Math.round(d.plates); for (const m of s.stacks) { m.count = Math.min(30, Math.ceil(left / 4)); } star.ring.material.color.set(c); star.halo.material.color.set(c); }
        else { s.want = clamp(1 + s.pct * 1.2, .22, 2.7); s.plates.count = clamp(Math.round(d.plates), 1, 40); }
      }
      for (const f of [...fly, ...hung.map(h => ({ s: h.s, t: h }))]) f.t.band.material.color.set(tone(f.s.pct));
      if (focus && towers.has(focus)) trim.color.set(tone(towers.get(focus).pct));
    },
    focus(id) {
      const s = towers.get(id); if (!s) return api.home(); if (focus !== id) turned = 0; focus = id; desk.visible = true; pass.rail.visible = id !== 'all';
      desk.position.set(s.x, FLOOR, s.z); desk.rotation.y = s.angle; trim.color.set(tone(s.pct));
      Object.assign(goal, { pitch: .13, dist: tallScreen() ? 13 : 11.6 }); cam.yaw = s.base + Math.atan2(Math.sin(cam.yaw - s.base), Math.cos(cam.yaw - s.base));
    },
    home() { focus = null; turned = 0; desk.visible = false; pass.rail.visible = true; cam.yaw = Math.atan2(Math.sin(cam.yaw), Math.cos(cam.yaw)); Object.assign(goal, home()); goal.at.copy(HOME_AT); },
    setPad(right, bottom) { pad = [right, bottom]; },
    screens(draw) { screens.forEach((s, i) => { draw(i, s.g, s.c.width, s.c.height); s.tex.needsUpdate = true; }); },
    place(id) { const s = towers.get(id); if (!s) return null; s === pass ? v.set(0, 14.3, BACK + 2) : v.set(s.x, FLOOR + s.top - .9, s.z); const d = v.distanceTo(camera.position); v.project(camera); return v.z < 1 ? { x: (v.x + 1) / 2 * canvas.clientWidth, y: (1 - v.y) / 2 * canvas.clientHeight, d } : null; },
    frame,
  };
  return api;
}
