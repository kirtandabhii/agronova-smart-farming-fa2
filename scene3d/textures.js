// Every material is painted in code: cloth, straw, wood, plaster and leaves. No image files are downloaded.
import * as THREE from "three";

export function seeded(s) { s = Math.abs(Math.floor(s)) % 2147483647 || 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }

export function tex(c, { srgb = true, rx = 1, ry = 1, wrap = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (wrap) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); }
  t.anisotropy = 8; return t;
}

function grain(g, w, h, amt, r) {
  const d = g.getImageData(0, 0, w, h), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const n = (r() - 0.5) * amt; p[i] += n; p[i + 1] += n; p[i + 2] += n; }
  g.putImageData(d, 0, 0);
}
function blotch(g, w, h, n, r, colors, min, max, alpha) {
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, s = min + r() * (max - min), q = g.createRadialGradient(x, y, 0, x, y, s);
    q.addColorStop(0, colors[Math.floor(r() * colors.length)]); q.addColorStop(1, "rgba(0,0,0,0)");
    g.globalAlpha = alpha * (0.4 + r() * 0.6); g.fillStyle = q; g.fillRect(x - s, y - s, s * 2, s * 2);
  }
  g.globalAlpha = 1;
}

// ---------- cloth and craft
export function burlap(blush, photo) {
  const N = 1024, [c, g] = canvas(N, N), [b, k] = canvas(N, N), r = seeded(5), P = 9;
  g.fillStyle = "#8f6d40"; g.fillRect(0, 0, N, N); k.fillStyle = "#222"; k.fillRect(0, 0, N, N);
  for (let y = 0; y < N; y += P) for (let x = 0; x < N; x += P) {
    const over = ((x / P) + (y / P)) % 2 === 0, v = r(), L = 52 + v * 15, w = over ? P + 1 : P - 2.4, h = over ? P - 2.4 : P + 1;
    g.fillStyle = `hsl(${35 + r() * 5} ${36 + r() * 10}% ${L}%)`; g.fillRect(x + (P - w) / 2, y + (P - h) / 2, w, h);
    const q = 120 + v * 100; k.fillStyle = `rgb(${q},${q},${q})`; k.fillRect(x + (P - w) / 2, y + (P - h) / 2, w, h);
  }
  for (let i = 0; i < 260; i++) { const x = r() * N, y = r() * N, a = r() * 6.28, l = 10 + r() * 26; g.strokeStyle = `hsla(38 45% ${60 + r() * 20}% / .5)`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + r() * 12, y + r() * 12, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  blotch(g, N, N, 26, r, ["#4d3317", "#e2c48c"], 60, 190, 0.24);
  if (blush) for (const x of [0.172, 0.328]) { const q = g.createRadialGradient(x * N, 0.57 * N, 0, x * N, 0.57 * N, 58); q.addColorStop(0, "rgba(206,70,46,.75)"); q.addColorStop(1, "rgba(196,74,52,0)"); g.fillStyle = q; g.fillRect(x * N - 70, 0.57 * N - 70, 140, 140); }
  grain(g, N, N, 16, r);
  const out = { map: tex(c), bumpMap: tex(b, { srgb: false }) };
  if (photo) { // swap in photographed hessian once it arrives
    const im = new Image(); im.onload = () => {
      const s = N / 4; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) g.drawImage(im, x * s, y * s, s, s); k.drawImage(c, 0, 0);
      blotch(g, N, N, 30, r, ["#4d3317", "#e8d09c"], 60, 200, 0.26);
      if (blush) for (const x of [0.172, 0.328]) { const q = g.createRadialGradient(x * N, 0.57 * N, 0, x * N, 0.57 * N, 60); q.addColorStop(0, "rgba(206,66,42,.7)"); q.addColorStop(1, "rgba(206,66,42,0)"); g.fillStyle = q; g.fillRect(x * N - 70, 0.57 * N - 70, 140, 140); }
      out.map.needsUpdate = out.bumpMap.needsUpdate = true; }; im.src = photo;
  }
  return out;
}

export function plaid(base, a, b) {
  const N = 512, [c, g] = canvas(N, N), [bc, k] = canvas(N, N), r = seeded(9);
  g.fillStyle = base; g.fillRect(0, 0, N, N);
  const bars = [[0.06, 0.2, a, 0.62], [0.32, 0.045, b, 0.75], [0.42, 0.02, "#fff6e2", 0.5], [0.56, 0.2, a, 0.62], [0.84, 0.045, b, 0.75]];
  for (const [p, w, col, al] of bars) { g.globalAlpha = al * 0.62; g.fillStyle = col; g.fillRect(p * N, 0, w * N, N); g.fillRect(0, p * N, N, w * N); }
  g.globalAlpha = 1;
  for (let y = 0; y < N; y += 2) for (let x = 0; x < N; x += 4) { const o = (x / 2 + y) % 8 < 4; g.fillStyle = o ? "rgba(255,255,255,.055)" : "rgba(0,0,0,.085)"; g.fillRect(x, y, 4, 2); const q = o ? 170 : 110; k.fillStyle = `rgb(${q},${q},${q})`; k.fillRect(x, y, 4, 2); }
  blotch(g, N, N, 24, r, ["#2a1c12", "#e8dcc6"], 40, 130, 0.2); grain(g, N, N, 20, r);
  return { map: tex(c, { rx: 3, ry: 2 }), bumpMap: tex(bc, { srgb: false, rx: 3, ry: 2 }) };
}

export function knit(hex) {
  const N = 512, [c, g] = canvas(N, N), [b, k] = canvas(N, N), r = seeded(4), W = 20, H = 16;
  g.fillStyle = hex; g.fillRect(0, 0, N, N); g.globalAlpha = 0.55; g.fillStyle = "#000"; g.fillRect(0, 0, N, N); g.globalAlpha = 1; k.fillStyle = "#111"; k.fillRect(0, 0, N, N);
  for (let y = -H; y < N + H; y += H) for (let x = 0; x < N; x += W) for (const s of [-1, 1]) for (const [q, col] of [[g, hex], [k, "#ddd"]]) {
    q.save(); q.translate(x + W / 2 + s * W * 0.25, y); q.rotate(s * -0.5); q.globalAlpha = 0.82 + r() * 0.18; q.fillStyle = col; q.beginPath(); q.ellipse(0, 0, 4.6, 10.5, 0, 0, 7); q.fill(); q.restore();
  }
  grain(g, N, N, 24, r);
  return { map: tex(c, { rx: 5, ry: 3 }), bumpMap: tex(b, { srgb: false, rx: 5, ry: 3 }) };
}

export function strawWeave() {
  const N = 512, [c, g] = canvas(N, N), [b, k] = canvas(N, N), r = seeded(8), P = 22;
  g.fillStyle = "#7d5d24"; g.fillRect(0, 0, N, N); k.fillStyle = "#1a1a1a"; k.fillRect(0, 0, N, N);
  for (let y = 0; y < N; y += P) for (let x = 0; x < N; x += P) { const o = ((x + y) / P) % 2 === 0; for (let i = 0; i < 4; i++) { const L = 54 + r() * 24; g.fillStyle = `hsl(${40 + r() * 6} ${48 + r() * 18}% ${L}%)`; k.fillStyle = `hsl(0 0% ${45 + r() * 45}%)`; const j = i * 5.3 + 0.6; for (const q of [g, k]) o ? q.fillRect(x - 1, y + j, P + 2, 4.3) : q.fillRect(x + j, y - 1, 4.3, P + 2); } }
  blotch(g, N, N, 18, r, ["#4a3110", "#f0d79a"], 40, 120, 0.3); grain(g, N, N, 14, r);
  return { map: tex(c, { rx: 5, ry: 1.4 }), bumpMap: tex(b, { srgb: false, rx: 5, ry: 1.4 }) };
}

export function wood(light = 34) {
  const [c, g] = canvas(256, 512), r = seeded(12);
  g.fillStyle = `hsl(28 28% ${light}%)`; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 420; i++) { let x = r() * 256; g.strokeStyle = `hsla(${24 + r() * 12} ${20 + r() * 20}% ${light - 18 + r() * 30}% / .5)`; g.lineWidth = 0.6 + r() * 2; g.beginPath(); g.moveTo(x, -5); for (let y = 0; y < 530; y += 40) { x += (r() - 0.5) * 5; g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 14; i++) { const x = r() * 256, y = r() * 512; g.strokeStyle = "rgba(10,6,3,.75)"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 8, y + 30 + r() * 80); g.stroke(); }
  return { map: tex(c), bumpMap: tex(c, { srgb: false }) };
}

export function plaster(hex, dirt = "#5d4630") {
  const N = 512, [c, g] = canvas(N, N), r = seeded(21);
  g.fillStyle = hex; g.fillRect(0, 0, N, N);
  blotch(g, N, N, 50, r, [dirt, "#ffffff", "#8d7a5c"], 30, 130, 0.2);
  const q = g.createLinearGradient(0, N * 0.62, 0, N); q.addColorStop(0, "rgba(90,62,38,0)"); q.addColorStop(1, "rgba(90,62,38,.72)"); g.fillStyle = q; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 34; i++) { const x = r() * N, l = 60 + r() * 220; const s = g.createLinearGradient(0, 0, 0, l); s.addColorStop(0, "rgba(50,36,22,.26)"); s.addColorStop(1, "rgba(50,36,22,0)"); g.fillStyle = s; g.fillRect(x, 0, 2 + r() * 9, l); }
  for (let i = 0; i < 7; i++) { let x = r() * N, y = r() * N; g.strokeStyle = "rgba(40,28,18,.4)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 9; j++) { x += (r() - 0.5) * 26; y += r() * 22; g.lineTo(x, y); } g.stroke(); }
  grain(g, N, N, 18, r);
  return { map: tex(c), bumpMap: tex(c, { srgb: false }) };
}

export function roofTiles(h, s, l) {
  const N = 512, [c, g] = canvas(N, N), [b, k] = canvas(N, N), r = seeded(17), W = 32, H = 46;
  k.fillStyle = "#000"; k.fillRect(0, 0, N, N); g.fillStyle = "#1c0f08"; g.fillRect(0, 0, N, N);
  for (let y = 0; y < N; y += H) for (let x = 0; x < N; x += W) {
    const L = l + (r() - 0.5) * 15, q = g.createLinearGradient(x, 0, x + W, 0), hue = h + (r() - 0.5) * 9;
    q.addColorStop(0, `hsl(${hue} ${s}% ${L * 0.45}%)`); q.addColorStop(0.45, `hsl(${hue} ${s}% ${L}%)`); q.addColorStop(1, `hsl(${hue} ${s}% ${L * 0.4}%)`);
    g.fillStyle = q; g.fillRect(x, y, W, H - 4);
    const p = k.createLinearGradient(x, 0, x + W, 0); p.addColorStop(0, "#111"); p.addColorStop(0.5, "#eee"); p.addColorStop(1, "#111"); k.fillStyle = p; k.fillRect(x, y, W, H - 5);
  }
  blotch(g, N, N, 24, r, ["#1d2413", "#d8b48a"], 20, 90, 0.35); grain(g, N, N, 18, r);
  return { map: tex(c, { rx: 2, ry: 1.4 }), bumpMap: tex(b, { srgb: false, rx: 2, ry: 1.4 }) };
}

// ---------- leaves: colour on an opaque ground plus a separate cut-out mask, so edges never go dark
function cutout(w, h, ground, draw) {
  const [a, g] = canvas(w, h); draw(g);
  const [m, q] = canvas(w, h); q.fillStyle = ground; q.fillRect(0, 0, w, h);
  for (let i = 0; i < 8; i++) q.drawImage(a, Math.cos(i * 0.785) * 4, Math.sin(i * 0.785) * 4); q.drawImage(a, 0, 0);
  const [k, u] = canvas(w, h); u.drawImage(a, 0, 0); u.globalCompositeOperation = "source-in"; u.fillStyle = "#fff"; u.fillRect(0, 0, w, h); u.globalCompositeOperation = "destination-over"; u.fillStyle = "#000"; u.fillRect(0, 0, w, h);
  return { map: tex(m, { wrap: false }), alphaMap: tex(k, { srgb: false, wrap: false }) };
}
const G = (r, h, s, l, dl = 10) => `hsl(${h + (r() - 0.5) * 14} ${s + (r() - 0.5) * 14}% ${l + (r() - 0.5) * dl}%)`;

function leaflet(g, r, x, y, len, wid, ang, pal) { // one leaf with a midrib and veins
  const [h, s, l] = pal;
  g.save(); g.translate(x, y); g.rotate(ang);
  const q = g.createLinearGradient(-wid, 0, wid, 0); q.addColorStop(0, G(r, h, s, l * 0.82)); q.addColorStop(0.5, G(r, h, s, l)); q.addColorStop(0.52, G(r, h, s, l * 1.18)); q.addColorStop(1, G(r, h + 4, s, l * 1.04));
  g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-wid * 1.15, -len * 0.25, -wid * 0.9, -len * 0.75, 0, -len); g.bezierCurveTo(wid * 0.9, -len * 0.75, wid * 1.15, -len * 0.25, 0, 0); g.fill();
  g.strokeStyle = `hsla(${h + 12} ${s * 0.7}% ${l * 1.7}% / .55)`; g.lineWidth = Math.max(0.7, wid * 0.07); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -len * 0.95); g.stroke();
  g.lineWidth = Math.max(0.4, wid * 0.03); for (let i = 1; i < 6; i++) { const t = -len * (0.1 + i * 0.14); g.beginPath(); g.moveTo(0, t); g.lineTo(-wid * 0.62, t - len * 0.13); g.moveTo(0, t); g.lineTo(wid * 0.62, t - len * 0.13); g.stroke(); }
  g.restore();
}

export const LEAF = {
  // feathery chickpea / lentil spray
  sprig: (pal = [98, 42, 31]) => cutout(512, 512, "hsl(98 42% 24%)", (g) => {
    const r = seeded(31); g.lineCap = "round";
    for (const [a, L, ox] of [[-0.5, 400, 0], [0.42, 430, 6], [-0.06, 490, 2], [-0.95, 300, -4], [0.95, 290, 4]]) {
      g.save(); g.translate(256 + ox, 508); g.rotate(a); g.strokeStyle = "hsl(88 34% 27%)"; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(8, -L / 2, 0, -L); g.stroke();
      for (let i = 0; i < 12; i++) { const t = -L * (0.16 + i * 0.072), w = 12 + (1 - Math.abs(i - 5) / 8) * 9; for (const s of [-1, 1]) leaflet(g, r, 4, t, w * 3.5, w, s * (1.05 + r() * 0.25), [pal[0], pal[1], pal[2] + (r() - 0.35) * 12]); }
      leaflet(g, r, 0, -L * 0.97, 42, 15, 0, pal); g.restore();
    }
  }),
  blade: (pal = [102, 46, 33]) => cutout(128, 1024, `hsl(${pal[0]} ${pal[1]}% ${pal[2]}%)`, (g) => {
    const r = seeded(44), [h, s, l] = pal, q = g.createLinearGradient(0, 0, 128, 0);
    q.addColorStop(0, `hsl(${h} ${s}% ${l * 0.8}%)`); q.addColorStop(0.47, `hsl(${h} ${s}% ${l}%)`); q.addColorStop(0.5, `hsl(${h - 18} ${s * 0.8}% ${l * 1.75}%)`); q.addColorStop(0.53, `hsl(${h} ${s}% ${l * 1.08}%)`); q.addColorStop(1, `hsl(${h + 6} ${s}% ${l * 0.9}%)`);
    g.fillStyle = q; g.beginPath(); g.moveTo(46, 1024); for (let y = 1024; y >= 0; y -= 16) { const t = 1 - y / 1024, w = 58 * Math.min(1, 0.45 + t * 2.4) * Math.pow(1 - t, 0.55); g.lineTo(64 - w + Math.sin(y * 0.05) * 2, y); } for (let y = 0; y <= 1024; y += 16) { const t = 1 - y / 1024, w = 58 * Math.min(1, 0.45 + t * 2.4) * Math.pow(1 - t, 0.55); g.lineTo(64 + w + Math.sin(y * 0.043) * 2, y); } g.fill();
    g.globalCompositeOperation = "source-atop"; for (let i = 0; i < 30; i++) { const x = r() * 128; g.strokeStyle = `hsla(${h} ${s}% ${l + (r() - 0.5) * 34}% / .3)`; g.lineWidth = 1; g.beginPath(); g.moveTo(64 + (x - 64) * 0.5, 1024); g.lineTo(x, 0); g.stroke(); }
    blotch(g, 128, 1024, 12, r, ["#c7b45c", "#1b3312"], 14, 60, 0.35); const tip = g.createLinearGradient(0, 0, 0, 190); tip.addColorStop(0, "rgba(176,140,62,.85)"); tip.addColorStop(1, "rgba(176,140,62,0)"); g.fillStyle = tip; g.fillRect(0, 0, 128, 190);
  }),
  broad: (pal = [104, 40, 30], lobes = false) => cutout(512, 512, `hsl(${pal[0]} ${pal[1]}% ${pal[2]}%)`, (g) => {
    const r = seeded(51); g.strokeStyle = "hsl(88 32% 34%)"; g.lineWidth = 9; g.beginPath(); g.moveTo(256, 512); g.lineTo(256, 380); g.stroke();
    if (lobes) for (const [a, L, w] of [[-1.25, 220, 64], [1.25, 220, 64], [-0.6, 300, 84], [0.6, 300, 84], [0, 350, 98]]) leaflet(g, r, 256, 396, L, w, a, pal);
    else { leaflet(g, r, 256, 440, 420, 170, 0, pal); }
    g.globalCompositeOperation = "source-atop"; blotch(g, 512, 512, 16, r, ["#12270c", "#a9b95a"], 20, 80, 0.3);
  }),
  cluster: (pal = [100, 34, 25], n = 130) => cutout(512, 512, `hsl(${pal[0]} ${pal[1]}% ${pal[2] * 0.75}%)`, (g) => {
    const r = seeded(63); for (let i = 0; i < n; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 205, deep = 1 - i / n; leaflet(g, r, 256 + Math.cos(a) * d, 256 + Math.sin(a) * d + 20, 44 + r() * 34, 12 + r() * 9, a + 1.57 + (r() - 0.5) * 1.6, [pal[0], pal[1], pal[2] * (0.62 + (1 - deep) * 0.62)]); }
  }),
  frond: () => cutout(256, 1024, "hsl(92 34% 26%)", (g) => {
    const r = seeded(71); g.strokeStyle = "hsl(60 34% 38%)"; g.lineWidth = 8; g.beginPath(); g.moveTo(128, 1024); g.lineTo(128, 10); g.stroke();
    for (let i = 0; i < 64; i++) { const t = i / 64, y = 980 - t * 950, L = 128 * Math.sin(Math.min(1, t * 1.5 + 0.22) * 1.57) * (1 - t * 0.55); for (const s of [-1, 1]) { g.strokeStyle = G(r, 92, 36, 29, 14); g.lineWidth = 9; g.beginPath(); g.moveTo(128, y); g.quadraticCurveTo(128 + s * L * 0.6, y - 26, 128 + s * L, y + 12 + r() * 14); g.stroke(); } }
  }),
  needles: (snow) => cutout(512, 512, "hsl(140 22% 18%)", (g) => {
    const r = seeded(81); const spray = (x, y, a, L, d) => { g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = "hsl(28 26% 20%)"; g.lineWidth = 5 - d; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -L); g.stroke(); for (let i = 0; i < L / 3.2; i++) { const t = -i * 3.2; for (const s of [-1, 1]) { g.strokeStyle = G(r, 138, 24, 19, 12); g.lineWidth = 2.2; g.beginPath(); g.moveTo(0, t); g.lineTo(s * (17 + r() * 8), t - 12); g.stroke(); } } if (snow) { g.strokeStyle = "rgba(238,245,250,.92)"; g.lineWidth = 11; g.lineCap = "round"; g.beginPath(); g.moveTo(-3, -L * 0.12); g.lineTo(-3, -L * 0.95); g.stroke(); } if (d < 1) for (let i = 1; i < 7; i++) for (const s of [-1, 1]) spray(0, -L * (0.1 + i * 0.125), s * 0.95, L * (0.5 - i * 0.05), d + 1); g.restore(); };
    spray(256, 508, 0, 470, 0);
  }),
  grass: (pal = [78, 38, 36]) => cutout(512, 512, `hsl(${pal[0]} ${pal[1]}% ${pal[2] * 0.8}%)`, (g) => {
    const r = seeded(91); g.lineCap = "round"; for (let i = 0; i < 74; i++) { const x = 256 + (r() - 0.5) * 190, L = 160 + r() * 320, b = (x - 256) * 0.75 + (r() - 0.5) * 120; g.strokeStyle = G(r, pal[0], pal[1], pal[2], 24); g.lineWidth = 3 + r() * 5; g.beginPath(); g.moveTo(x, 512); g.quadraticCurveTo(x + b * 0.2, 512 - L * 0.7, x + b, 512 - L); g.stroke(); }
  }),
  ear: (ripe) => cutout(128, 512, ripe ? "hsl(42 55% 48%)" : "hsl(84 34% 42%)", (g) => {
    const r = seeded(95), h = ripe ? 41 : 82; g.strokeStyle = G(r, h, 42, 44); g.lineWidth = 6; g.beginPath(); g.moveTo(64, 512); g.lineTo(64, 190); g.stroke();
    for (let i = 0; i < 13; i++) for (const s of [-1, 1]) { const y = 300 - i * 17; leaflet(g, r, 64 + s * 8, y, 44, 12, s * 0.5, [h, ripe ? 58 : 36, ripe ? 52 : 40]); g.strokeStyle = G(r, h + 6, 50, ripe ? 66 : 54); g.lineWidth = 1.6; g.beginPath(); g.moveTo(64 + s * 20, y - 28); g.lineTo(64 + s * (26 + r() * 22), Math.max(2, y - 130 - r() * 60)); g.stroke(); }
  }),
  flower: (hex, core = "#e9c43c", petals = 5) => cutout(128, 128, hex, (g) => { for (let i = 0; i < petals; i++) { g.save(); g.translate(64, 64); g.rotate((i / petals) * 6.28); const q = g.createLinearGradient(0, 0, 0, -56); q.addColorStop(0, "#fff8ea"); q.addColorStop(0.45, hex); q.addColorStop(1, hex); g.fillStyle = q; g.beginPath(); g.ellipse(0, -31, petals < 5 ? 26 : 19, 30, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = core; g.beginPath(); g.arc(64, 64, 11, 0, 7); g.fill(); }),
};
