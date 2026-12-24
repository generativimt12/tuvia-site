// המודל התלת־ממדי. יחידת מידה אחת = אמה אחת.
// ציר x = מזרח, ציר z = דרום, ציר y = גובה מעל קרקע שער המזרח של הר הבית.
// ראשית הצירים: הפינה הצפונית־מערבית הפנימית של העזרה (187 על 135).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// קומות (רמב"ם בית הבחירה ו)
export const L = { hb: 0, nashim: 6, israel: 13.5, kohanim: 16, heichal: 22 };
const AX = 67.5; // ציר ההיכל, השערים ובית קדש הקדשים

// ---------- מרקמים ----------
function canvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
function tex(c, srgb) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }
function normalFrom(c, k) {
  const w = c.width, h = c.height, s = c.getContext('2d').getImageData(0, 0, w, h).data, o = canvas(w, h, () => {}), g = o.getContext('2d'), d = g.createImageData(w, h);
  const H = (x, y) => s[(((y + h) % h) * w + (x + w) % w) * 4];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x - 1, y) - H(x + 1, y)) * k, dy = (H(x, y + 1) - H(x, y - 1)) * k, l = Math.hypot(dx, dy, 255), i = (y * w + x) * 4;
    d.data[i] = 127.5 + 127.5 * dx / l; d.data[i + 1] = 127.5 - 127.5 * dy / l; d.data[i + 2] = 127.5 + 127.5 * 255 / l; d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0); return o;
}
function grain(g, w, h, n, a) { for (let i = 0; i < n; i++) { const v = rnd() < .5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${a * rnd()})`; const r = 1 + rnd() * 3; g.fillRect(rnd() * w, rnd() * h, r, r); } }
// גזית עם שוליים מסותתים
function ashlar(rows, base, vary) {
  const S = 1024, stones = [], rh = S / rows;
  for (let r = 0; r < rows; r++) { let x = -rnd() * 120; const x0 = x; while (x < S + x0) { const w = Math.min(rh * (1.3 + rnd() * 1.6), S + x0 - x); const ww = S + x0 - x - w < rh * .8 ? S + x0 - x : w; stones.push([x, r * rh, ww, rh, rnd()]); x += ww; } }
  const each = f => stones.forEach(s => { f(s); if (s[0] < 0) f([s[0] + S, ...s.slice(1)]); });
  const col = canvas(S, S, (g, w, h) => {
    g.fillStyle = '#9b8d74'; g.fillRect(0, 0, w, h);
    each(([x, y, ww, hh, v]) => { const l = base[2] + (v - .5) * vary; g.fillStyle = `hsl(${base[0] + (v - .5) * 7},${base[1]}%,${l}%)`; g.fillRect(x + 1.5, y + 1.5, ww - 3, hh - 3); g.fillStyle = 'rgba(255,255,255,.10)'; g.fillRect(x + 8, y + 8, ww - 16, hh - 16); });
    grain(g, w, h, 26000, .07);
  });
  const hgt = canvas(S, S, (g, w, h) => {
    g.fillStyle = '#222'; g.fillRect(0, 0, w, h);
    each(([x, y, ww, hh]) => { g.fillStyle = '#8a8a8a'; g.fillRect(x + 2, y + 2, ww - 4, hh - 4); g.fillStyle = '#b4b4b4'; g.fillRect(x + 9, y + 9, ww - 18, hh - 18); });
    grain(g, w, h, 30000, .10);
  });
  return [tex(col, true), tex(normalFrom(hgt, 1.1))];
}
function paving(a, b, line, n) {
  const S = 1024, q = S / n;
  const col = canvas(S, S, (g, w, h) => {
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const t = rnd(); g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * q, j * q, q, q); g.fillStyle = `rgba(${t < .5 ? 0 : 255},${t < .5 ? 0 : 255},${t < .5 ? 0 : 230},${.09 * rnd()})`; g.fillRect(i * q, j * q, q, q);
      g.strokeStyle = 'rgba(120,120,130,.13)'; g.lineWidth = 1.5; g.beginPath(); let x = i * q + rnd() * q, y = j * q; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x = Math.min(Math.max(x + (rnd() - .5) * q * .5, i * q), i * q + q); y += q / 4; g.lineTo(x, y); } g.stroke(); }
    g.strokeStyle = line; g.lineWidth = 3; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * q, 0); g.lineTo(i * q, S); g.moveTo(0, i * q); g.lineTo(S, i * q); g.stroke(); }
    grain(g, w, h, 12000, .05);
  });
  return tex(col, true);
}
function goldWork() {
  const S = 512, f = (g, lo, hi, md) => { g.fillStyle = md; g.fillRect(0, 0, S, S); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * 128, y = j * 128; g.fillStyle = lo; g.fillRect(x + 5, y + 5, 118, 118); g.fillStyle = hi; g.fillRect(x + 12, y + 12, 104, 104); g.strokeStyle = lo; g.lineWidth = 4; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.moveTo(x + 64, y + 64); g.quadraticCurveTo(x + 64 + 30 * Math.cos(a + .5), y + 64 + 30 * Math.sin(a + .5), x + 64 + 42 * Math.cos(a), y + 64 + 42 * Math.sin(a)); } g.stroke(); g.beginPath(); g.arc(x + 64, y + 64, 45, 0, 7); g.stroke(); } };
  return [tex(canvas(S, S, g => f(g, '#e0aa48', '#ffdc86', '#efc263')), true), tex(normalFrom(canvas(S, S, g => f(g, '#555', '#bbb', '#888')), 1.3))];
}
function veil() { // תכלת, ארגמן, תולעת שני ושש
  const c = ['#23478f', '#6b2148', '#a51f2c', '#ece6d6'];
  return tex(canvas(512, 512, (g, w, h) => { for (let y = 0; y < h; y += 32) { g.fillStyle = c[(y / 32) % 4]; g.fillRect(0, y, w, 32); g.strokeStyle = c[(y / 32 + 3) % 4]; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + 16 + ((x / 16) % 2 ? 7 : -7)); g.stroke(); } for (let x = 0; x < w; x += 2) { g.fillStyle = `rgba(0,0,0,${.10 * rnd()})`; g.fillRect(x, 0, 1, h); } }), true);
}

function materials() {
  const [sc, sn] = ashlar(8, [42, 30, 80], 9), [rc, rn] = ashlar(6, [38, 26, 68], 13), [gc, gn] = goldWork();
  const std = o => new THREE.MeshStandardMaterial(o);
  const M = {
    stone: std({ map: sc, normalMap: sn, roughness: .82 }),
    rough: std({ map: rc, normalMap: rn, roughness: .95 }),
    white: std({ map: sc, normalMap: sn, roughness: .6, color: 0xffffff }),
    trim: std({ color: 0xf0e6cf, roughness: .55 }),
    marble: std({ color: 0xeceae4, roughness: .28 }),
    step: std({ color: 0xd8ccb2, roughness: .8 }),
    plaster: std({ color: 0xe9e4d6, roughness: .85 }),
    gold: std({ color: 0xffcb62, metalness: .92, roughness: .24, envMapIntensity: 2, emissive: 0x6b4208, emissiveIntensity: .22 }),
    goldwork: std({ map: gc, normalMap: gn, metalness: .82, roughness: .34, envMapIntensity: 2, emissive: 0x6b4208, emissiveIntensity: .28 }),
    bronze: std({ color: 0xd98d45, metalness: 1, roughness: .28, envMapIntensity: 1.4 }),
    silver: std({ color: 0xe6e8ea, metalness: 1, roughness: .25, envMapIntensity: 1.3 }),
    iron: std({ color: 0x55565a, metalness: .8, roughness: .5 }),
    cedar: std({ color: 0x7a4526, roughness: .7 }),
    wood: std({ color: 0x9a7448, roughness: .9 }),
    roof: std({ map: rc, color: 0xe9dcc0, roughness: .95 }),
    paveHB: std({ map: paving('#d8ccb2', '#cfc2a6', 'rgba(110,98,76,.5)', 8), roughness: .85 }),
    paveAz: std({ map: paving('#f1ebdc', '#ddd6c8', 'rgba(120,112,96,.5)', 8), roughness: .55 }),
    paveIn: std({ map: paving('#f0dba2', '#e6c67a', 'rgba(140,100,40,.6)', 8), metalness: .55, roughness: .3 }),
    red: std({ color: 0xb5202c, roughness: .8 }),
    ash: std({ color: 0x8f8b86, roughness: 1 }),
    ember: std({ color: 0x331008, emissive: 0xff4a10, emissiveIntensity: 1.6 }),
    water: std({ color: 0x3c7f9a, roughness: .08, metalness: .3 }),
    veil: std({ map: veil(), roughness: .9, side: THREE.DoubleSide }),
    bread: std({ color: 0xc68d4b, roughness: .85 }),
    dark: std({ color: 0x2b241c, roughness: 1 }),
    linen: std({ color: 0xfbf9f3, roughness: .95, side: THREE.DoubleSide }),
    clay: std({ color: 0xb7683e, roughness: .9 }),
    glow: new THREE.MeshBasicMaterial({ color: 0xffd48a, toneMapped: false }),
  };
  const cell = { stone: 16, white: 16, rough: 18, roof: 18, goldwork: 8, paveHB: 32, paveAz: 32, paveIn: 10, veil: 10 };
  for (const k in M) { M[k].name = k; M[k].userData.cell = cell[k] || 10; }
  return M;
}

export function createTemple(host, onPick, onView) {
  const mobile = matchMedia('(max-width:800px),(pointer:coarse)').matches, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.6 : 2)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
  R.toneMapping = THREE.ACESFilmicToneMapping; R.localClippingEnabled = true; host.appendChild(R.domElement);
  R.domElement.setAttribute('aria-hidden', 'true');
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, .5, 5000);
  const ctl = new OrbitControls(cam, R.domElement); ctl.enableDamping = !calm; ctl.dampingFactor = .07; ctl.maxPolarAngle = 1.53; ctl.minDistance = 3; ctl.maxDistance = 1150; ctl.zoomToCursor = true; ctl.screenSpacePanning = false;
  const M = materials();

  // ---------- בונה הגאומטריה ----------
  // כל חלק נאסף לפי (שכבה, מזהה פריט, חומר) ומתמזג לרשת אחת, כדי שלחיצה תזהה את הפריט.
  const parts = new Map(), layers = { base: new THREE.Group(), house: new THREE.Group(), roofs: new THREE.Group(), people: new THREE.Group(), sukkot: new THREE.Group() };
  for (const k in layers) scene.add(layers[k]);
  let layer = 'base', cur = 'harhabayit';
  const at = (id, l) => { cur = id; if (l) layer = l; };
  function add(mat, g, id = cur) { if (g.index) g = g.toNonIndexed(); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n); const k = layer + '|' + id + '|' + mat; (parts.get(k) || parts.set(k, []).get(k)).push(g); }
  function worldUV(g, c) { const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); if (ay > .7) u.setXY(i, p.getX(i) / c, p.getZ(i) / c); else if (ax > az) u.setXY(i, p.getZ(i) / c, p.getY(i) / c); else u.setXY(i, p.getX(i) / c, p.getY(i) / c); } return g; }
  const box = (mat, x0, x1, y0, y1, z0, z1) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).toNonIndexed(); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); add(mat, worldUV(g, M[mat].userData.cell)); };
  const cyl = (mat, x, y, z, r, h, r2 = r, s = 16) => { const g = new THREE.CylinderGeometry(r2, r, h, s); g.translate(x, y + h / 2, z); add(mat, g); };
  const ball = (mat, x, y, z, r, sy = 1) => { const g = new THREE.SphereGeometry(r, 14, 10); g.scale(1, sy, 1); g.translate(x, y, z); add(mat, g); };
  const rod = (mat, a, b, r, r2 = r, s = 8) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r2, r, d.length(), s); g.translate(0, d.length() / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z); add(mat, g); };
  const lathe = (mat, x, y, z, pts, s = 20) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), s); g.translate(x, y, z); add(mat, g); };
  const solid = (mat, pts, z0, z1) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), g = new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false }); g.translate(0, 0, z0); add(mat, worldUV(g, M[mat].userData.cell)); };
  // קיר עם פתחים. dir 'x' – הקיר נמשך לאורך ציר x
  function wall(mat, dir, a0, a1, b0, b1, y0, y1, open = []) {
    const b = (p, q, u, v) => q > p && v > u && (dir === 'x' ? box(mat, p, q, u, v, b0, b1) : box(mat, b0, b1, u, v, p, q));
    let p = a0; for (const o of [...open].sort((m, n) => m.c - n.c)) { const l = o.c - o.w / 2, r = o.c + o.w / 2, f = o.y ?? y0; b(p, l, y0, y1); b(l, r, y0, f); b(l, r, f + o.h, y1); p = r; } b(p, a1, y0, y1);
  }
  function merlons(mat, dir, a0, a1, b0, b1, y, s = 3, h = 2.4) { const n = Math.round((a1 - a0) / (s * 2)), q = (a1 - a0) / n; for (let i = 0; i < n; i++) { const p = a0 + i * q + q / 4; dir === 'x' ? box(mat, p, p + q / 2, y, y + h, b0, b1) : box(mat, b0, b1, y, y + h, p, p + q / 2); } }
  function cornice(mat, x0, x1, z0, z1, y, h = 1.2, o = .7) { box(mat, x0 - o, x1 + o, y, y + h, z0 - o, z0); box(mat, x0 - o, x1 + o, y, y + h, z1, z1 + o); box(mat, x0 - o, x0, y, y + h, z0, z1); box(mat, x1, x1 + o, y, y + h, z0, z1); }
  function column(mat, cap, x, y, z, r, h) { lathe(mat, x, y, z, [[0, 0], [r * 1.45, 0], [r * 1.45, r * .5], [r * 1.15, r * .8], [r, r * 1.1], [r * .88, h - r * 2.4]], 18); lathe(cap, x, y + h - r * 2.4, z, [[r * .88, 0], [r * 1.05, r * .3], [r * .95, r * .6], [r * 1.5, r * 1.7], [r * 1.35, r * 1.9]], 18); box(cap, x - r * 1.5, x + r * 1.5, y + h - r * .55, y + h, z - r * 1.5, z + r * 1.5); }
  // שער: מסגרת, משקוף, דלתות פתוחות פנימה. side = כיוון הפנים (+1/-1)
  function gate(id, dir, c, b0, b1, y, w, h, leaf, side, frame = 'trim') {
    at(id); const J = (p, q, u, v, m = frame, e = .6) => dir === 'x' ? box(m, p, q, u, v, b0 - e, b1 + e) : box(m, b0 - e, b1 + e, u, v, p, q);
    J(c - w / 2 - 1.6, c - w / 2, y, y + h); J(c + w / 2, c + w / 2 + 1.6, y, y + h); J(c - w / 2 - 2.4, c + w / 2 + 2.4, y + h, y + h + 2.2); J(c - w / 2 - 3, c + w / 2 + 3, y + h + 2.2, y + h + 3, frame, 1.1);
    if (!leaf) return; const f = side > 0 ? b1 : b0, l = w / 2 - .2;
    for (const s of [-1, 1]) { const e = c + s * w / 2, p0 = Math.min(e, e - s * .5), p1 = Math.max(e, e - s * .5), q0 = Math.min(f, f + side * l), q1 = Math.max(f, f + side * l); dir === 'x' ? box(leaf, p0, p1, y, y + h - .3, q0, q1) : box(leaf, q0, q1, y, y + h - .3, p0, p1); }
  }
  // מעלות לאורך כיוון: מתחילות ב-(a) ועולות לעבר (a + dir*n*d)
  function stairs(mt, dir, a, sgn, b0, b1, y0, n, d, h = .5) { for (let i = 0; i < n; i++) { const s = a + sgn * i * d, e = a + sgn * n * d, p = Math.min(s, e), q = Math.max(s, e), mat = i % 2 && mt === 'trim' ? 'step' : mt; dir === 'x' ? box(mat, p, q, y0 + i * h, y0 + (i + 1) * h, b0, b1) : box(mat, b0, b1, y0 + i * h, y0 + (i + 1) * h, p, q); } }
  function dome(mat, x, y, z, r, sy = .62) { const g = new THREE.SphereGeometry(r, 40, 16, 0, 6.2832, 0, 1.5708); g.scale(1, sy, 1); g.translate(x, y, z); add(mat, g); }

  // ================= הר הבית: 500 על 500 =================
  const HB = { x0: -63, x1: 437, z0: -105, z1: 395 };
  at('harhabayit'); box('paveHB', HB.x0, HB.x1, -2, 0, HB.z0, HB.z1);
  at('choma'); const gE = [{ c: AX, w: 10, h: 20 }], gW = [{ c: AX, w: 10, h: 20 }], gN = [{ c: 128, w: 10, h: 20 }], gS = [{ c: 175, w: 10, h: 20 }, { c: 215, w: 10, h: 20 }];
  wall('rough', 'z', HB.z0 - 8, HB.z1 + 8, HB.x1, HB.x1 + 8, -55, 24, [{ ...gE[0], y: 0 }]);
  wall('rough', 'z', HB.z0 - 8, HB.z1 + 8, HB.x0 - 8, HB.x0, -55, 36, [{ ...gW[0], y: 0 }]);
  wall('rough', 'x', HB.x0, HB.x1, HB.z0 - 8, HB.z0, -55, 36, [{ ...gN[0], y: 0 }]);
  wall('rough', 'x', HB.x0, HB.x1, HB.z1, HB.z1 + 8, -55, 36, gS.map(g => ({ ...g, y: 0 })));
  merlons('stone', 'z', HB.z0 - 8, HB.z1 + 8, HB.x1 + 5, HB.x1 + 8, 24, 4, 3); merlons('stone', 'z', HB.z0 - 8, HB.z1 + 8, HB.x0 - 8, HB.x0 - 5, 36, 4, 3); merlons('stone', 'x', HB.x0, HB.x1, HB.z0 - 8, HB.z0 - 5, 36, 4, 3); merlons('stone', 'x', HB.x0, HB.x1, HB.z1 + 5, HB.z1 + 8, 36, 4, 3);
  for (let p = HB.z0; p < HB.z1; p += 20) { box('rough', HB.x1 + 8, HB.x1 + 9.4, -55, 14, p, p + 8); box('rough', HB.x0 - 9.4, HB.x0 - 8, -55, 20, p, p + 8); } for (let p = HB.x0; p < HB.x1; p += 20) { box('rough', p, p + 8, -55, 20, HB.z1 + 8, HB.z1 + 9.4); box('rough', p, p + 8, -55, 20, HB.z0 - 9.4, HB.z0 - 8); }
  for (const [x, z] of [[HB.x0 - 8, HB.z0 - 8], [HB.x1 - 12, HB.z0 - 8], [HB.x0 - 8, HB.z1 - 12], [HB.x1 - 12, HB.z1 - 12]]) { box('rough', x, x + 20, -55, 46, z, z + 20); cornice('trim', x, x + 20, z, z + 20, 44, 1.5, 1); merlons('stone', 'x', x, x + 20, z, z + 2, 46, 2.5, 3); merlons('stone', 'x', x, x + 20, z + 18, z + 20, 46, 2.5, 3); merlons('stone', 'z', z, z + 20, x, x + 2, 46, 2.5, 3); merlons('stone', 'z', z, z + 20, x + 18, x + 20, 46, 2.5, 3); }
  gate('shushan', 'z', AX, HB.x1, HB.x1 + 8, 0, 10, 20, 'cedar', -1); at('shushan'); box('marble', HB.x1 + 8.6, HB.x1 + 9, 25 - 1, 32, AX - 9, AX + 9);
  { const x = HB.x1 + 9; box('trim', x, x + .5, 24, 26.6, AX - 8, AX + 8); for (const [z, h] of [[-7, 3], [-4.6, 4.4], [-2.2, 3.6], [.6, 5.2], [3.4, 3.4], [6, 4.2]]) box('trim', x, x + .5, 26, 26 + h, AX + z - 1, AX + z + 1); }
  gate('kiponos', 'z', AX, HB.x0 - 8, HB.x0, 0, 10, 20, 'cedar', 1); gate('chulda', 'x', 175, HB.z1, HB.z1 + 8, 0, 10, 20, 'cedar', -1); gate('chulda', 'x', 215, HB.z1, HB.z1 + 8, 0, 10, 20, 'cedar', -1);
  gate('tadi', 'x', 128, HB.z0 - 8, HB.z0, 0, 10, 20, 'cedar', 1); at('tadi'); for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(11, 2.4, 8.6); g.rotateZ(-s * .75); g.translate(128 + s * 3.7, 26.5, HB.z0 - 4.9); add('trim', g); }
  // מעלות מחוץ לשערים, אל פני השטח הנמוכים
  at('chulda'); for (let i = 0; i < 44; i++) box(i % 2 ? 'step' : 'trim', 160, 230, -60, -i * .8, HB.z1 + 8 + i * 1.1, HB.z1 + 9.1 + i * 1.1);
  at('kiponos'); for (let i = 0; i < 70; i++) box(i % 2 ? 'step' : 'trim', HB.x0 - 9.1 - i * 1.1, HB.x0 - 8 - i * 1.1, -90, -i * .8, AX - 14, AX + 14);
  at('tadi'); for (let i = 0; i < 40; i++) box(i % 2 ? 'step' : 'trim', 112, 144, -60, -i * .8, HB.z0 - 9.1 - i * 1.1, HB.z0 - 8 - i * 1.1);
  // סטיו לפנים מסטיו
  at('stav'); const colI = []; const H0 = 21;
  { const D = [13, 26]; for (const d of D) { for (let p = HB.x0 + d; p <= HB.x1 - d + .1; p += (HB.x1 - HB.x0 - 2 * d) / 36) { if (gN.every(g => Math.abs(p - g.c) > 6)) colI.push([p, HB.z0 + d]); if (gS.every(g => Math.abs(p - g.c) > 6)) colI.push([p, HB.z1 - d]); } for (let p = HB.z0 + d; p <= HB.z1 - d + .1; p += (HB.z1 - HB.z0 - 2 * d) / 36) if (Math.abs(p - AX) > 7) colI.push([HB.x0 + d, p], [HB.x1 - d, p]); }
    for (const d of D) { box('trim', HB.x0 + d - 1.4, HB.x1 - d + 1.4, H0 - 2, H0, HB.z0 + d - 1.4, HB.z0 + d + 1.4); box('trim', HB.x0 + d - 1.4, HB.x1 - d + 1.4, H0 - 2, H0, HB.z1 - d - 1.4, HB.z1 - d + 1.4); box('trim', HB.x0 + d - 1.4, HB.x0 + d + 1.4, H0 - 2, H0, HB.z0 + d, HB.z1 - d); box('trim', HB.x1 - d - 1.4, HB.x1 - d + 1.4, H0 - 2, H0, HB.z0 + d, HB.z1 - d); }
    at('stav', 'base'); const e = 28; box('roof', HB.x0, HB.x1, H0, H0 + 1.6, HB.z0, HB.z0 + e); box('roof', HB.x0, HB.x1, H0, H0 + 1.6, HB.z1 - e, HB.z1); box('roof', HB.x0, HB.x0 + e, H0, H0 + 1.6, HB.z0 + e, HB.z1 - e); box('roof', HB.x1 - e, HB.x1, H0, H0 + 1.6, HB.z0 + e, HB.z1 - e);
    merlons('trim', 'x', HB.x0 + e, HB.x1 - e, HB.z0 + e - 1, HB.z0 + e, H0 + 1.6, 2, 1.6); merlons('trim', 'x', HB.x0 + e, HB.x1 - e, HB.z1 - e, HB.z1 - e + 1, H0 + 1.6, 2, 1.6); merlons('trim', 'z', HB.z0 + e, HB.z1 - e, HB.x0 + e - 1, HB.x0 + e, H0 + 1.6, 2, 1.6); merlons('trim', 'z', HB.z0 + e, HB.z1 - e, HB.x1 - e, HB.x1 - e + 1, H0 + 1.6, 2, 1.6); }
  function inst(id, l, geo, mat, list, f) { const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(); list.forEach((p, i) => { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); f(o, p, i, m); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = m.receiveShadow = true; m.userData.id = id; layers[l].add(m); return m; }
  inst('stav', 'base', new THREE.LatheGeometry([[0, 0], [1.7, 0], [1.7, .7], [1.25, 1.2], [1.15, 1.6], [1, 16.6], [1.2, 16.9], [1.05, 17.2], [1.8, 18.6], [1.8, 19], [0, 19]].map(p => new THREE.Vector2(...p)), 14), M.marble, colI, (o, p) => o.position.set(p[0], 0, p[1]));

  // ================= סורג וחיל =================
  const SO = { x0: -34, x1: 356, z0: -62, z1: 174 };
  at('soreg'); { const pts = []; const run = (dir, a0, a1, b, gaps) => { let p = a0; const seg = (u, v) => { if (v - u < 1) return; const B = (m, y0, y1, e) => dir === 'x' ? box(m, u, v, y0, y1, b - e, b + e) : box(m, b - e, b + e, y0, y1, u, v); B('trim', 0, .3, .5); B('trim', 1.35, 1.67, .4); for (let q = u + .5; q < v; q += 1.6) pts.push(dir === 'x' ? [q, b, 0] : [b, q, 1]); }; for (const g of gaps) { seg(p, g - 5); p = g + 5; } seg(p, a1); };
    run('x', SO.x0, SO.x1, SO.z0, [10, 104, 128, 260]); run('x', SO.x0, SO.x1, SO.z1, [20, 100, 128, 260]); run('z', SO.z0, SO.z1, SO.x0, [30, 105]); run('z', SO.z0, SO.z1, SO.x1, [20, AX, 115]);
    inst('soreg', 'base', new THREE.BoxGeometry(1.5, .16, .16), M.trim, pts.flatMap(p => [[...p, 1], [...p, -1]]), (o, p) => { o.position.set(p[0], .83, p[1]); o.rotation.y = p[2] ? Math.PI / 2 : 0; o.rotateZ(p[3] * .7); }); }
  at('chel'); box('paveAz', -16, 342, 0, .12, -16, 151);

  // ================= העזרה: 187 על 135 =================
  // מסד העזרה והמעלות שסביבו (פני השטח מצפון, מדרום וממערב – שחזור)
  at('azara'); box('stone', -5, 192, 0, L.israel - .1, -5, 140); box('paveAz', 0, 176, L.israel - .1, L.kohanim, 0, 135); box('paveAz', 176, 187, L.israel - .1, L.israel, 0, 135);
  at('chel'); for (let i = 0; i < 27; i++) { const e = 13.5 - i * .5, y = i * .5, sm = i % 2 ? 'step' : 'trim'; box(sm, -5 - e, 192, y, y + .5, 140, 140 + e); box(sm, -5 - e, 192, y, y + .5, -5 - e, -5); box(sm, -5 - e, -5, y, y + .5, -5, 140); }
  const nG = [['nitzotz', 10], ['korban', 104], ['mokedgate', 128]], sG = [['delek', 20], ['bechorot', 100], ['mayim', 128]], WY = L.israel + 32;
  at('chomaazara'); const G = l => l.map(g => ({ c: g[1], w: 10, h: 20, y: L.israel }));
  wall('stone', 'x', -5, 192, -5, 0, L.israel, WY, [...G(nG), { c: 79.5, w: 35, h: 32 }]); at('chomaazara', 'roofs'); box('stone', 62, 97, L.israel, WY, -5, 0); merlons('stone', 'x', 62, 97, -5, -3, WY); at('chomaazara', 'base'); wall('stone', 'x', -5, 192, 135, 140, L.israel, WY, G(sG)); wall('stone', 'z', 0, 135, -5, 0, L.israel, WY, [{ c: 30, w: 6, h: 12, y: L.israel }, { c: 105, w: 6, h: 12, y: L.israel }]);
  wall('stone', 'z', 0, 135, 187, 192, L.nashim, WY, [{ c: AX, w: 10, h: 20, y: L.israel }, { c: AX - 11, w: 3.4, h: 8, y: L.israel }, { c: AX + 11, w: 3.4, h: 8, y: L.israel }]);
  cornice('trim', -5, 192, -5, 140, WY - 1.4, 1.4, .8); merlons('stone', 'x', -5, 62, -5, -3, WY); merlons('stone', 'x', 97, 192, -5, -3, WY); merlons('stone', 'x', -5, 192, 138, 140, WY); merlons('stone', 'z', -5, 140, -5, -3, WY); merlons('stone', 'z', -5, 140, 190, 192, WY);
  for (const [id, c] of nG) gate(id, 'x', c, -5, 0, L.israel, 10, 20, 'goldwork', 1); for (const [id, c] of sG) gate(id, 'x', c, 135, 140, L.israel, 10, 20, 'goldwork', -1);
  for (const c of [30, 105]) gate('maaraviim', 'z', c, -5, 0, L.israel, 6, 12, 'goldwork', 1);
  for (const [id, c] of [...nG, ...sG]) { at(id); const s = sG.some(g => g[0] === id), z0 = s ? 131 : 0, z1 = s ? 135 : 4; for (let i = 0; i < 5; i++) box('trim', c - 5, c + 5, L.israel, L.israel + 2.5 - i * .5, s ? 135 - (i + 1) * .8 : i * .8, s ? 135 - i * .8 : (i + 1) * .8); }
  // עליות השמירה שעל השערים
  const loft = (id, c, z0, z1) => { at(id); box('white', c - 11, c + 11, WY, WY + 1, z0, z1); wall('white', 'x', c - 11, c + 11, z0, z0 + 1.5, WY + 1, WY + 13, [-6, 0, 6].map(d => ({ c: c + d, w: 2.4, h: 6, y: WY + 4 }))); wall('white', 'x', c - 11, c + 11, z1 - 1.5, z1, WY + 1, WY + 13, [-6, 0, 6].map(d => ({ c: c + d, w: 2.4, h: 6, y: WY + 4 }))); box('white', c - 11, c - 9.5, WY + 1, WY + 13, z0, z1); box('white', c + 9.5, c + 11, WY + 1, WY + 13, z0, z1); cornice('trim', c - 11, c + 11, z0, z1, WY + 12, 1.2); at(id, 'roofs'); box('roof', c - 11, c + 11, WY + 13, WY + 13.6, z0, z1); layer = 'base'; };
  loft('beitnitzotz', 10, -9, 4); loft('avtinas', 128, 131, 144);
  at('avtinas'); for (let i = 0; i < 5; i++) cyl('bronze', 121 + i * 3, WY + 1, 137, .8, 1.6, 1.1);
  // שער ניקנור
  gate('nikanor', 'z', AX, 187, 192, L.israel, 10, 20, 'bronze', -1); at('nikanor'); for (const s of [-1, 1]) { box('white', 185.6, 193.4, L.nashim, WY + 12, AX + s * 17 - 4, AX + s * 17 + 4); box('trim', 193.4, 193.9, WY + 6, WY + 7, AX + s * 17 - 4, AX + s * 17 + 4); box('bronze', 189, 189.5, L.israel, L.israel + 7.8, AX + s * 11 - 1.6, AX + s * 11 + 1.6); }
  box('white', 185.6, 193.4, WY, WY + 12, AX - 13, AX + 13); box('goldwork', 193.4, 193.7, WY + 2, WY + 10, AX - 12, AX + 12); cornice('trim', 185.6, 193.4, AX - 21, AX + 21, WY + 12, 1.6, 1); merlons('white', 'z', AX - 21, AX + 21, 192, 193.4, WY + 13.6, 2); merlons('white', 'z', AX - 21, AX + 21, 185.6, 187, WY + 13.6, 2);

  // עזרת ישראל, הדוכן ועזרת כהנים
  at('ezratisrael'); box('paveAz', 176.2, 186.9, L.israel, L.israel + .06, .1, 134.9);
  at('duchan'); { const y = L.israel; box('marble', 175.5, 176.2, y, y + 1, 12, 123); for (let i = 0; i < 3; i++) box('marble', 173 + i * .1, 175.5 - i * .5 + .5, y + 1 + i * .5, y + 1.5 + i * .5, 30, 105); }
  at('ezratkohanim'); box('paveAz', 165, 173, L.kohanim, L.kohanim + .05, .1, 134.9); at('beinulam'); box('paveAz', 111, 133, L.kohanim, L.kohanim + .05, 17, 118);

  // ================= המזבח =================
  { const Y = L.kohanim, t = 1 / 6, x0 = 133, z0 = 60.5, i1 = 5 * t, i2 = 10 * t, h1 = 5 * t, h2 = 35 * t, h3 = 53 * t;
    at('yesod'); box('plaster', x0, x0 + 32 - i1 - 1, Y, Y + h1, z0, z0 + i1); box('plaster', x0, x0 + i1, Y, Y + h1, z0, z0 + 32 - i1 - 1); box('plaster', x0 + 32 - i1, x0 + 32, Y, Y + h1, z0, z0 + 1); box('plaster', x0 + 32 - i1 - 1, x0 + 32, Y, Y + h1, z0, z0 + i1); box('plaster', x0, x0 + 1, Y, Y + h1, z0 + 32 - i1, z0 + 32); box('plaster', x0, x0 + i1, Y, Y + h1, z0 + 30, z0 + 32);
    at('mizbeach'); box('plaster', x0 + i1, x0 + 32 - i1, Y, Y + h2, z0 + i1, z0 + 32 - i1);
    at('sovev'); box('plaster', x0 + i1 - .05, x0 + 32 - i1 + .05, Y + h2 - .3, Y + h2 + .02, z0 + i1 - .05, z0 + 32 - i1 + .05);
    at('chutsikra'); const m = Y + 29 * t; { const a = x0 + i1 - .06, b = x0 + 32 - i1 + .06, c = z0 + i1 - .06, d = z0 + 32 - i1 + .06; box('red', a, b, m, m + .28, c, c + .05); box('red', a, b, m, m + .28, d - .05, d); box('red', a, a + .05, m, m + .28, c, d); box('red', b - .05, b, m, m + .28, c, d); }
    at('mizbeach'); box('plaster', x0 + i2, x0 + 32 - i2, Y + h2, Y + h3, z0 + i2, z0 + 32 - i2);
    at('karnot'); for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const x = a ? x0 + 32 - i2 - 1 : x0 + i2, z = b ? z0 + 32 - i2 - 1 : z0 + i2; box('plaster', x, x + 1, Y + h3, Y + h3 + i1, z, z + 1); }
    const T = Y + h3; at('maarachot'); const pile = (cx, cz, w, n) => { for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) { const o = -w / 2 + j * w / 4; i % 2 ? rod('wood', V(cx - w / 2, T + .3 + i * .5, cz + o), V(cx + w / 2, T + .3 + i * .5, cz + o), .27) : rod('wood', V(cx + o, T + .3 + i * .5, cz - w / 2), V(cx + o, T + .3 + i * .5, cz + w / 2), .27); } box('ember', cx - w / 2.6, cx + w / 2.6, T, T + .5, cz - w / 2.6, cz + w / 2.6); };
    pile(156.5, 75, 7, 6); pile(138.5, 84, 3.4, 3); pile(144, 66.5, 2.8, 3);
    at('tapuach'); { const g = new THREE.ConeGeometry(3.4, 1.8, 24); g.translate(148, T + .9, 76.5); add('ash', g); }
    at('kvesh'); solid('plaster', [[0, 0], [30, 0], [31.6, h3 - .15], [30, h3 - .15]].map(p => [p[0], p[1]]), 0, 0.01); parts.get('base|kvesh|plaster').pop();
    { const s = new THREE.Shape([[122.5, 0], [92.5, 0], [92.5, h2 + .1], [90.7, h2 + .1], [90.7, h3 - .1]].map(p => new THREE.Vector2(-p[0], p[1]))), g = new THREE.ExtrudeGeometry(s, { depth: 16, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(141, Y, 0); add('plaster', worldUV(g, 10)); }
    at('kvashimk'); for (const [xa, h, z] of [[157, h1, 96], [138.4, h2, 100]]) { const s = new THREE.Shape([[0, 0], [z - 92.5 + 12, 0], [0, h]].map(p => new THREE.Vector2(-p[0], p[1]))), g = new THREE.ExtrudeGeometry(s, { depth: 2.5, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(xa, Y, 92.3); add('plaster', g); }
    at('sefalim'); for (const [x, z] of [[x0 + 2.4, z0 + 28.6], [x0 + 4.4, z0 + 28.6]]) lathe('silver', x, T, z, [[0, 0], [.5, 0], [.25, .4], [.7, 1], [.8, 1.4], [.65, 1.4], [.5, 1]], 20);
    at('shitin'); box('marble', x0 - 1.6, x0 - .4, Y + .04, Y + .16, z0 + 30.5, z0 + 31.7); { const g = new THREE.TorusGeometry(.28, .05, 8, 24); g.rotateX(Math.PI / 2); g.translate(x0 - 1, Y + .2, z0 + 31.1); add('iron', g); }
    at('shulchanotkvesh'); const tab = (m, x, z, w, d) => { box(m, x - w / 2, x + w / 2, Y + 1.4, Y + 1.7, z - d / 2, z + d / 2); for (const a of [-1, 1]) for (const b of [-1, 1]) box(m, x + a * (w / 2 - .3) - .15, x + a * (w / 2 - .3) + .15, Y, Y + 1.4, z + b * (d / 2 - .3) - .15, z + b * (d / 2 - .3) + .15); }; tab('marble', 136.5, 115, 3, 5); tab('silver', 136.5, 107, 3, 5); for (let i = 0; i < 4; i++) lathe('gold', 136.5, Y + 1.7, 105.6 + i * .95, [[0, 0], [.18, 0], [.36, .4], [.3, .4]], 16);
    // בית המטבחים: טבעות, שולחנות, ננסין
    at('tabaot'); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const x = 137 + i * 4.8, z = 31.5 + j * 6; box('marble', x - 1, x + 1, Y, Y + .12, z - 1, z + 1); const g = new THREE.TorusGeometry(.75, .11, 8, 24, Math.PI); g.translate(x, Y + .1, z); add('iron', g); }
    at('shulchanot'); for (let i = 0; i < 8; i++) tab('marble', 135.5 + i * 3.9, 24.5, 2.6, 4.4);
    at('nanasin'); for (let i = 0; i < 8; i++) { const x = 135.5 + i * 3.9; cyl('marble', x, Y, 14, .55, 3, .48); box('cedar', x - .7, x + .7, Y + 3, Y + 4.2, 13.3, 14.7); for (let k = 0; k < 3; k++) for (const s of [-1, 1]) rod('iron', V(x, Y + 3.3 + k * .33, 14 + s * .7), V(x, Y + 3.5 + k * .33, 14 + s * 1.15), .05); }
    // הכיור וכנו
    at('kiyor'); lathe('bronze', 124, Y, 101, [[0, 0], [1.9, 0], [1.9, .25], [1.1, .6], [.8, 1.3], [1.1, 1.7], [2.3, 2.1], [2.7, 2.9], [2.6, 3.9], [2.8, 4.1], [2.5, 4.1], [2.4, 3.7]], 32); cyl('water', 124, Y + 3.6, 101, 2.4, .08, 2.4, 32); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; rod('bronze', V(124 + 2.4 * Math.cos(a), Y + 2.4, 101 + 2.4 * Math.sin(a)), V(124 + 3.2 * Math.cos(a), Y + 2.3, 101 + 3.2 * Math.sin(a)), .1); }
    at('muchni'); for (const s of [-1, 1]) box('cedar', 119.4, 120, Y, Y + 6.5, 101 + s * 1.6 - .25, 101 + s * 1.6 + .25); { const g = new THREE.TorusGeometry(1.3, .14, 8, 28); g.rotateY(Math.PI / 2); g.translate(119.7, Y + 5.6, 101); add('cedar', g); rod('wood', V(119.7, Y + 5.6, 99), V(119.7, Y + 5.6, 103), .15); } }

  // ================= לשכות העזרה =================
  const Yk = L.kohanim;
  function lishka(id, x0, x1, z0, z1, h, door, mat = 'white', y = Yk) { at(id, 'base'); const t = 1.3, o = s => door[0] === s ? [{ c: door[1], w: 4, h: 8 }] : []; wall(mat, 'x', x0, x1, z0, z0 + t, y, y + h, o('n')); wall(mat, 'x', x0, x1, z1 - t, z1, y, y + h, o('s')); wall(mat, 'z', z0 + t, z1 - t, x0, x0 + t, y, y + h, o('w')); wall(mat, 'z', z0 + t, z1 - t, x1 - t, x1, y, y + h, o('e')); cornice('trim', x0, x1, z0, z1, y + h - 1, 1, .5); box('paveAz', x0 + t, x1 - t, y, y + .08, z0 + t, z1 - t); at(id, 'roofs'); box('roof', x0, x1, y + h, y + h + .7, z0, z1); at(id, 'base'); }
  const crate = (m, x, z, w, h, d, y = Yk) => box(m, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2);
  lishka('melach', 28, 44, 119, 135, 12, ['n', 36]); { const g = new THREE.ConeGeometry(3.6, 3.4, 24); g.translate(37, Yk + 1.7, 128); add('marble', g); }
  lishka('parva', 46, 64, 119, 135, 12, ['n', 55]); for (let i = 0; i < 4; i++) { rod('cedar', V(49 + i * 4, Yk + 6, 123), V(49 + i * 4, Yk + 6, 132), .14); box('wood', 48.2 + i * 4, 49.8 + i * 4, Yk + 2.5, Yk + 6, 126.9, 127.1); }
  at('mikvekg', 'roofs'); box('marble', 48, 62, Yk + 12.7, Yk + 15.7, 122, 133); box('water', 50, 60, Yk + 15.7, Yk + 15.8, 124, 131); for (let x = 48.4; x < 62; x += 4.5) rod('cedar', V(x, Yk + 15.7, 122.4), V(x, Yk + 23, 122.4), .16); box('linen', 48.4, 62, Yk + 16, Yk + 22.8, 122.35, 122.45);
  lishka('medichin', 66, 84, 119, 135, 12, ['n', 75]); for (let i = 0; i < 3; i++) { crate('marble', 70 + i * 5, 128, 3.4, 1.6, 3); box('water', 68.7 + i * 5, 71.3 + i * 5, Yk + 1.55, Yk + 1.66, 126.9, 129.1); }
  lishka('golah', 42, 60, 1, 17, 14, ['s', 51]); cyl('marble', 51, Yk, 8, 2.6, 1.6, 2.6, 24); cyl('water', 51, Yk + 1.5, 8, 2.1, .14, 2.1, 24); for (const s of [-1, 1]) box('cedar', 50.7, 51.3, Yk, Yk + 7, 8 + s * 3.2 - .25, 8 + s * 3.2 + .25); rod('cedar', V(51, Yk + 6.6, 4.8), V(51, Yk + 6.6, 11.2), .2); { const g = new THREE.TorusGeometry(1.5, .16, 8, 28); g.translate(51, Yk + 6.6, 8); add('wood', g); }
  lishka('parhedrin', 20, 40, 1, 17, 14, ['s', 30]); crate('cedar', 26, 6, 5, 1.6, 2.4); crate('linen', 26, 6, 4.8, 1.8, 2.2); crate('cedar', 33, 9, 3, 1.8, 2); crate('cedar', 36, 5, 1.4, 1.4, 1.4); crate('gold', 33, 9, .7, 2.4, .7);
  // לשכת הגזית – חציה בקדש וחציה בחול
  { at('gazit'); box('stone', 62, 97, 0, Yk, -20, -5); const x0 = 62, x1 = 97, z0 = -20, z1 = 18, h = 14, t = 1.5; wall('white', 'x', x0, x1, z0, z0 + t, Yk, Yk + h, [{ c: 79.5, w: 5, h: 9 }]); wall('white', 'x', x0, x1, z1 - t, z1, Yk, Yk + h, [{ c: 79.5, w: 5, h: 9 }]); wall('white', 'z', z0, z1, x0, x0 + t, Yk, Yk + h); wall('white', 'z', z0, z1, x1 - t, x1, Yk, Yk + h); box('paveAz', x0 + t, x1 - t, Yk, Yk + .1, z0 + t, z1 - t); box('red', x0 + t, x1 - t, Yk + .1, Yk + .14, -2.8, -2.5); cornice('trim', x0, x1, z0, z1, Yk + h - 1, 1, .6); for (const x of [69, 90]) for (let z = -15; z < 16; z += 7) column('marble', 'gold', x, Yk, z, .7, h - .2);
    for (let r = 0; r < 3; r++) for (let i = 0; i <= 22; i++) { const a = Math.PI * i / 22, q = 6 + r * 1.9; const g = new THREE.BoxGeometry(1.3, .9 + r * .5, 1); g.rotateY(Math.PI / 2 - a); g.translate(79.5 + q * Math.cos(a), Yk + .1 + (.9 + r * .5) / 2, -5.5 - q * Math.sin(a)); add('cedar', g); }
    at('gazit', 'roofs'); box('roof', x0, x1, Yk + h, Yk + h + .7, z0, z1); box('white', 70, 89, Yk + h, Yk + h + 5, z0 + 4, z1 - 4); box('roof', 69.5, 89.5, Yk + h + 5, Yk + h + 5.7, z0 + 3.5, z1 - 3.5); layer = 'base'; }
  lishka('pinchas', 177, 187, 88, 104, 13, ['w', 96], 'white', L.israel); for (let i = 0; i < 4; i++) crate('cedar', 185, 91 + i * 3.2, 1.6, 7, 2.4, L.israel); lishka('chavitin', 177, 187, 31, 47, 13, ['w', 39], 'white', L.israel); cyl('clay', 183, L.israel, 38, 1.8, 2.6, 1.3); cyl('ember', 183, L.israel + 2.5, 38, 1, .15, 1);
  // בית המוקד
  { at('moked'); const x0 = 111, x1 = 145, z0 = -41, z1 = -5, y = L.israel, h = 20, t = 2; box('stone', x0 - 3, x1 + 3, 0, y, z0 - 3, -5); stairs('trim', 'x', x1 + 16.5, -1, z0 + 6, z0 + 22, 0, 27, .5); wall('white', 'x', x0, x1, z0, z0 + t, y, y + h, [{ c: 128, w: 8, h: 14 }]); wall('white', 'z', z0, z1, x0, x0 + t, y, y + h); wall('white', 'z', z0, z1, x1 - t, x1, y, y + h, [{ c: z0 + 14, w: 6, h: 11 }]); box('paveAz', x0 + t, x1 - t, y, y + .1, z0 + t, z1); cornice('trim', x0, x1, z0, z1, y + h - 1.2, 1.2, .7); for (let i = 0; i < 3; i++) { box('marble', x0 + t, x0 + t + 3 - i, y, y + 1 + i, -29, -17); box('marble', x1 - t - 3 + i, x1 - t, y, y + 1 + i, -22, -17); }
    cyl('stone', 128, y, -23, 2.2, .7, 2.2, 24); cyl('ember', 128, y + .6, -23, 1.6, .3, 1.6, 24); at('moked', 'roofs'); box('roof', x0, x1, y + h, y + h + .7, z0, z1); cyl('white', 128, y + h + .7, -23, 13.4, 4, 13.4, 40); dome('roof', 128, y + h + 4.7, -23, 13.4); ball('gold', 128, y + h + 13.6, -23, .9); layer = 'base';
    const sub = (id, a, b, c, d) => { at(id); wall('stone', 'x', a, b, c < -30 ? d - .8 : c, c < -30 ? d : c + .8, y, y + 9, [{ c: (a + b) / 2, w: 3, h: 7 }]); wall('stone', 'z', c, d, a < 128 ? b - .8 : a, a < 128 ? b : a + .8, y, y + 9); }; sub('tlaim', 113, 122, -14, -5); sub('lechemhapanim', 134, 143, -14, -5); sub('chashmonaim', 134, 143, -39, -30); sub('tvila', 113, 122, -39, -30);
    at('tlaim'); for (let i = 0; i < 4; i++) box('wood', 114, 121, y + .4 + i * .6, y + .55 + i * .6, -9, -8.85); at('lechemhapanim'); crate('marble', 139.5, -8.5, 4, 1.6, 2, y); for (let i = 0; i < 3; i++) crate('bread', 138.4 + i * 1.1, -8.5, .8, 2, 1.6, y); at('chashmonaim'); for (let i = 0; i < 9; i++) crate('rough', 137 + (i % 3) * 1.7, -37 + (i % 4) * 1, 1.5, .9 + (i % 3) * .6, 1.2, y); at('tvila'); box('dark', 115, 120, y + .1, y + .16, -37.5, -32.5); }

  // ================= עזרת הנשים: 135 על 135 =================
  { const y = L.nashim, x0 = 192, x1 = 327, T = y + 26; at('ezratnashim'); box('stone', 192, 332, 0, y - .1, -5, 140); box('paveHB', x0, x1, y - .1, y, 0, 135);
    at('chomanashim'); wall('stone', 'x', x0, x1 + 5, -5, 0, y, T, [{ c: 260, w: 10, h: 20 }]); wall('stone', 'x', x0, x1 + 5, 135, 140, y, T, [{ c: 260, w: 10, h: 20 }]); wall('stone', 'z', 0, 135, x1, x1 + 5, y, T, [{ c: AX, w: 10, h: 20 }]); cornice('trim', x0, x1 + 5, -5, 140, T - 1.3, 1.3, .7); merlons('stone', 'x', x0, x1 + 5, -5, -3, T); merlons('stone', 'x', x0, x1 + 5, 138, 140, T); merlons('stone', 'z', -5, 140, x1 + 3, x1 + 5, T);
    gate('shaarnashim', 'z', AX, x1, x1 + 5, y, 10, 20, 'goldwork', -1); gate('shaarnashim', 'x', 260, -5, 0, y, 10, 20, 'goldwork', 1); gate('shaarnashim', 'x', 260, 135, 140, y, 10, 20, 'goldwork', -1); at('shaarnashim'); for (const s of [-1, 1]) box('white', 325.8, 333.4, y, T + 7, AX + s * 11 - 3.4, AX + s * 11 + 3.4); box('white', 325.8, 333.4, T, T + 7, AX - 8, AX + 8); cornice('trim', 325.8, 333.4, AX - 14.4, AX + 14.4, T + 7, 1.4, .8); merlons('white', 'z', AX - 14.4, AX + 14.4, 332, 333.4, T + 8.4, 2);
    at('maalotchel'); stairs('trim', 'x', 338, -1, 0, 135, 0, 12, .5); stairs('trim', 'z', -11, 1, 245, 275, 0, 12, .5); stairs('trim', 'z', 146, -1, 245, 275, 0, 12, .5);
    // חמש עשרה מעלות כחצי גורן עגולה
    at('maalot15'); for (let i = 0; i < 15; i++) { const r = 24 - i * 1.05, g = new THREE.CylinderGeometry(r, r, .5, 64, 1, false, 0, Math.PI); g.translate(192, y + i * .5 + .25, AX); add('marble', worldUV(g, 10)); const e = new THREE.TorusGeometry(r, .06, 5, 64, Math.PI); e.rotateX(-Math.PI / 2); e.rotateY(-Math.PI / 2); e.translate(192, y + (i + 1) * .5, AX); add('trim', e); }
    at('klishir'); for (const z of [36 + 6.5, 92 - 4]) { box('dark', 191.9, 192.1, y, y + 6, z - 1.8, z + 1.8); box('trim', 192, 192.5, y + 6, y + 6.8, z - 2.6, z + 2.6); box('trim', 192, 192.5, y, y + 6, z - 2.6, z - 1.8); box('trim', 192, 192.5, y, y + 6, z + 1.8, z + 2.6); }
    // ארבע לשכות שאינן מקורות
    const L4 = (id, a, c, dx, dz) => { at(id); const b = a + 40, d = c + 40, h = 13, t = 1.6, zi = c ? c : d, xi = a > 250 ? a : b; if (c) wall('white', 'x', a, b, c, c + t, y, y + h, [{ c: dx, w: 6, h: 9 }]); else wall('white', 'x', a, b, d - t, d, y, y + h, [{ c: dx, w: 6, h: 9 }]); if (a > 250) wall('white', 'z', c, d, a, a + t, y, y + h); else wall('white', 'z', c, d, b - t, b, y, y + h); cornice('trim', a, b, c, d, y + h, .8, .3);
      const e = 9; for (let i = 0; i <= 4; i++) { column('marble', 'trim', a + 5 + i * 7.5, y, c + e, .55, 8); column('marble', 'trim', a + 5 + i * 7.5, y, d - e, .55, 8); } };
    L4('nezirim', 287, 95, 303, 0); L4('etzim', 287, 0, 303, 0); L4('metzoraim', 192, 0, 216, 0); L4('shemanya', 192, 95, 216, 0);
    at('nezirim'); cyl('stone', 307, y, 115, 2.6, 1.2, 2.6); lathe('bronze', 307, y + 1.2, 115, [[0, 0], [1.6, .3], [2.2, 1.4], [2, 2.6], [2.2, 2.8], [1.9, 2.7]], 24); cyl('stone', 316, y, 118, 2, 1, 2); lathe('bronze', 316, y + 1, 118, [[0, 0], [1.3, .3], [1.7, 1.1], [1.6, 2]], 24);
    at('etzim'); for (let r = 0; r < 3; r++) for (let i = 0; i < 16; i++) for (let k = 0; k < 4 - r; k++) rod(k % 2 ? 'wood' : 'cedar', V(296 + r * 9, y + .4 + k * .75, 12 + i * .85), V(302 + r * 9, y + .4 + k * .75, 12 + i * .85), .36, .34, 7);
    at('metzoraim'); box('marble', 204, 220, y, y + 1, 12, 27); box('water', 206, 218, y + 1, y + 1.06, 14, 25); for (let i = 0; i < 3; i++) box('marble', 207 + i, 208 + i, y + 1, y + 1.5 - i * .15, 17, 22);
    at('shemanya'); for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) lathe('clay', 200 + i * 3.6, y, 108 + j * 4, [[0, 0], [.5, .1], [1.1, 1.4], [1, 2.4], [.45, 3], [.55, 3.3], [.4, 3.3]], 14);
    // גזוזטרא
    at('gezuztra'); const gz = (a, b, c, d, dir) => { box('cedar', a, b, y + 13, y + 13.7, c, d); }; gz(232, 287, 0, 9); gz(232, 287, 126, 135); gz(318, 327, 40, 95); for (let x = 235; x < 287; x += 6.5) if (Math.abs(x - 260) > 5) { column('marble', 'trim', x, y, 8.2, .6, 13); column('marble', 'trim', x, y, 126.8, .6, 13); } for (let z = 43; z < 95; z += 6) if (Math.abs(z - AX) > 6) column('marble', 'trim', 318.8, y, z, .6, 13); const rl = (dir, a, b, c) => { dir === 'x' ? box('cedar', a, b, y + 16, y + 16.3, c - .15, c + .15) : box('cedar', c - .15, c + .15, y + 16, y + 16.3, a, b); for (let p = a + .5; p < b; p += 1.1) dir === 'x' ? box('cedar', p, p + .22, y + 13.7, y + 16, c - .1, c + .1) : box('cedar', c - .1, c + .1, y + 13.7, y + 16, p, p + .22); }; rl('x', 232, 287, 8.8); rl('x', 232, 287, 126.2); rl('z', 40, 95, 318.2);
    at('shofarot'); for (let i = 0; i < 13; i++) { const z = 46 + i * 3.6; if (Math.abs(z - AX) < 6) continue; }
    for (let i = 0; i < 13; i++) lathe('bronze', 236 + i * 3.4 + (i > 6 ? 5 : 0), y, 13, [[0, 0], [1.1, 0], [1.15, .8], [.7, 1.8], [.3, 2.9], [.38, 3], [.25, 2.9]], 18);
    // מנורות שמחת בית השואבה – מוצגות בימי החג
    at('menorotshoeva', 'sukkot'); for (const [x, z] of [[243, 34], [277, 34], [243, 101], [277, 101]]) { cyl('gold', x, y, z, 2.6, 1.4, 2); cyl('gold', x, y + 1.4, z, .9, 44, .6); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .78, p = V(x + 4 * Math.cos(a), y + 49, z + 4 * Math.sin(a)); rod('gold', V(x, y + 43, z), p, .35, .3); lathe('gold', p.x, p.y - .5, p.z, [[0, 0], [1, .2], [1.9, 1.5], [1.7, 1.5]], 18); ball('glow', p.x, p.y + 1.6, p.z, .85, 1.7); } rod('cedar', V(x + 6, y, z), V(x + 3, y + 47, z), .2); rod('cedar', V(x + 6, y, z + 1.6), V(x + 3, y + 47, z + 1.6), .2); for (let k = 0; k < 24; k++) rod('cedar', V(x + 6 - k * .125, y + 1 + k * 1.95, z), V(x + 6 - k * .125, y + 1 + k * 1.95, z + 1.6), .1); } layer = 'base'; }

  // ================= ההיכל: מאה על מאה על רום מאה =================
  { layer = 'house'; const y = L.heichal, B = L.kohanim; at('otem'); box('white', 11, 111, B, y, 32.5, 102.5); box('white', 95, 111, B, y, 17.5, 117.5);
    at('maalotulam', 'base'); stairs('marble', 'x', 129, -1, 44, 91, B, 12, 1.5); layer = 'house';
    // כתלי ההיכל, התאים והמסיבה. חתך רוחב מדרום לצפון: כותל 5, רווח 3, כותל 5, תא 6, כותל 6, ובאמצע 20
    const h1 = y + 40, wing = y + 58; const win = [34, 47, 60, 73, 86];
    at('hakodesh'); wall('white', 'x', 22, 89, 51.5, 57.5, y, h1 + 5); wall('white', 'x', 22, 89, 77.5, 83.5, y, h1 + 5); wall('white', 'z', 57.5, 77.5, 22, 28, y, h1 + 5); wall('white', 'z', 32.5, 102.5, 89, 95, y, h1 + 5, [{ c: AX, w: 10, h: 20 }]);
    box('paveIn', 49, 95, y, y + .06, 57.5, 77.5); for (const [z0, z1] of [[57.5, 57.62], [77.38, 77.5]]) { at('hakodesh'); box('goldwork', 49, 89, y, h1, z0, z1); at('kodeshkodashim'); box('goldwork', 28, 48, y, h1, z0, z1); }
    at('kodeshkodashim'); box('goldwork', 28, 28.12, y, h1, 57.5, 77.5); box('paveIn', 28, 48, y, y + .06, 57.5, 77.5); at('hakodesh'); box('goldwork', 88.88, 89, y + 20, h1, 57.5, 77.5); box('goldwork', 88.88, 89, y, y + 20, 57.5, 62.5); box('goldwork', 88.88, 89, y, y + 20, 72.5, 77.5);
    at('tikra'); box('cedar', 28, 89, h1, h1 + 1, 57.5, 77.5); for (let x = 32; x < 89; x += 5) box('goldwork', x, x + 1, h1 - .5, h1, 57.6, 77.4); box('white', 22, 95, h1 + 3, h1 + 5, 51.5, 83.5);
    // התאים: חמישה חמישה בצפון ובדרום, שלושה במערב, שלוש דיוטאות
    at('taim'); for (const [w0, w1, c0, c1] of [[45.5, 51.5], [83.5, 89.5]].map(q => [...q])) for (let f = 0; f < 3; f++) { const fy = y + f * 14; box('cedar', 22, 89, fy + 13, fy + 14, w0, w1); for (let i = 1; i < 5; i++) box('white', 22 + i * 13.4 - .6, 22 + i * 13.4 + .6, fy, fy + 13, w0, w1); }
    for (let f = 0; f < 3; f++) { const fy = y + f * 14; box('cedar', 16, 22, fy + 13, fy + 14, 45.5, 89.5); if (f < 2) for (const z of [60, 75]) box('white', 16, 22, fy, fy + 13, z - .6, z + .6); else box('white', 16, 22, fy, fy + 13, 66.9, 68.1); }
    at('kotlei'); const ow = win.flatMap(c => [0, 1, 2].map(f => ({ c, f }))); const slit = f => win.map(c => ({ c, w: 2, h: 6, y: y + f * 14 + 5 }));
    for (const [a, b] of [[32.5, 37.5], [40.5, 45.5], [89.5, 94.5], [97.5, 102.5]]) for (let f = 0; f < 3; f++) wall('white', 'x', 11, 89, a, b, y + f * 14, f < 2 ? y + (f + 1) * 14 : wing, slit(f)); wall('white', 'z', 37.5, 97.5, 11, 16, y, wing, [52, AX, 83].map(c => ({ c, w: 2, h: 6, y: y + 8 })));
    at('mesiba'); for (let i = 0; i < 36; i++) box('cedar', 88 - i * 2, 90 - i * 2, y + i * .62, y + i * .62 + .4, 37.5, 40.5); at('horadat'); box('marble', 16, 89, y + .1, y + .6, 94.5, 97.5);
    at('gagheichal'); box('roof', 11, 95, wing, wing + 1.6, 32.5, 51.5); box('roof', 11, 95, wing, wing + 1.6, 83.5, 102.5); box('roof', 11, 22, wing, wing + 1.6, 51.5, 83.5); cornice('goldwork', 11, 95, 32.5, 102.5, wing - 1, 2.2, .9); merlons('white', 'x', 11, 95, 32.5, 34, wing + 1.6, 2.4); merlons('white', 'x', 11, 95, 101, 102.5, wing + 1.6, 2.4); merlons('white', 'z', 32.5, 102.5, 11, 12.5, wing + 1.6, 2.4);
    // העלייה
    const T = B + 100, a0 = h1 + 5, a1 = a0 + 40; at('aliya'); for (const [a, b] of [[51.5, 55.5], [79.5, 83.5]]) wall('white', 'x', 22, 95, a, b, a0, a1, win.concat(27).sort((p, q) => p - q).map(c => ({ c, w: 2.6, h: 9, y: wing + 8 }))); wall('white', 'z', 55.5, 79.5, 22, 26, a0, a1, [{ c: AX, w: 2.6, h: 9, y: wing + 8 }]); at('roshpispasin'); for (let i = 0; i < 24; i++) box(i % 2 ? 'marble' : 'cedar', 48, 49, a0, a0 + .5, 55.5 + i, 56.5 + i); at('lulin'); for (const [x, z] of [[33, 62], [42, 62], [33, 73], [42, 73]]) { box('dark', x - 1, x + 1, a0, a0 + .1, z - 1, z + 1); rod('iron', V(x, a0, z), V(x, a0 + 7, z), .08); box('cedar', x - 1.2, x + 1.2, a0 + 2.6, a0 + 5, z - 1.2, z + 1.2); }
    at('gagheichal'); box('roof', 22, 95, a1, a1 + 5, 51.5, 83.5); cornice('goldwork', 22, 95, 51.5, 83.5, a1 + 1.6, 1.8, .9); at('kalehorev'); for (const [a, b, c, d] of [[22, 95, 51.5, 52.5], [22, 95, 82.5, 83.5], [22, 23, 52.5, 82.5]]) box('white', a, b, a1 + 5, a1 + 8, c, d); const spikes = []; for (let x = 23; x < 95; x += 2) spikes.push([x, T - 1, 52], [x, T - 1, 83]); for (let z = 54; z < 83; z += 2) spikes.push([22.5, T - 1, z]); for (let z = 18; z < 118; z += 2) spikes.push([110, T - 1, z], [96, T - 1, z]); for (let x = 98; x < 110; x += 2) spikes.push([x, T - 1, 18], [x, T - 1, 117]);
    const sp = inst('kalehorev', 'house', new THREE.ConeGeometry(.35, 1.6, 6), M.gold, spikes, (o, p) => o.position.set(p[0], p[1] + .8, p[2]));
    // האולם
    at('ulam'); const O = { c: AX, w: 20, h: 40, y }; wall('white', 'z', 17.5, 117.5, 106, 111, y, T - 4, [O]); box('white', 95, 106, y, T - 4, 17.5, 22.5); box('white', 95, 106, y, T - 4, 112.5, 117.5); wall('white', 'z', 22.5, 112.5, 95, 96, h1 + 5, T - 4); for (const [a, b] of [[22.5, 32.5], [102.5, 112.5]]) box('white', 95, 96, y, h1 + 5, a, b); box('paveIn', 95, 111, y, y + .06, 22.5, 112.5); box('goldwork', 95.01, 95.2, y + 24, h1 + 4, 46, 89); box('roof', 95, 111, T - 4, T - 3, 17.5, 117.5); for (const [a, b, c, d] of [[95, 111, 17.5, 18.5], [95, 111, 116.5, 117.5], [110, 111, 18.5, 116.5], [95, 96, 18.5, 116.5]]) box('white', a, b, T - 4, T - 1, c, d);
    // חזית האולם
    at('chazit'); const X = 111; for (const z of [24, 43.5, 91.5, 111]) { box('trim', X, X + 3.4, B, y + 3, z - 4, z + 4); column('marble', 'gold', X + 1.6, y + 3, z, 2.5, 56); } box('goldwork', X, X + 3.6, y + 59, y + 63, 17, 118); box('trim', X, X + 4.6, y + 63, y + 64.4, 16.4, 118.6); for (let z = 19; z < 117; z += 4) box('trim', X + 3.6, X + 4.4, y + 61.8, y + 63, z, z + 2); for (const z of [24, 43.5, 91.5, 111]) { box('trim', X, X + 1.6, y + 64.4, T - 9, z - 2.2, z + 2.2); box('gold', X + 1.6, X + 1.9, T - 11, T - 9, z - 2.6, z + 2.6); } for (const [a, b] of [[28, 39.5], [95.5, 107]]) { box('goldwork', X, X + .4, y + 8, y + 34, a, b); box('trim', X, X + .9, y + 34, y + 35.4, a - 1, b + 1); box('trim', X, X + .9, y + 6.6, y + 8, a - 1, b + 1); box('goldwork', X, X + .4, y + 40, y + 55, a, b); } box('goldwork', X, X + .5, y + 67, T - 13, 47.5, 87.5); for (const [a, b] of [[27.5, 40], [95, 107.5]]) box('goldwork', X, X + .5, y + 67, T - 13, a, b); box('goldwork', X - 16.6, X + 2.4, T - 9, T - 5.6, 16.6, 118.4); box('trim', X - 17, X + 3.2, T - 5.6, T - 4, 16, 119);
    for (const s of [0, 1]) { const f = s ? 117.5 : 17.5, o = s ? 1 : -1; for (const x of [97, 109]) box('trim', x - 1.4, x + 1.4, B, T - 9, Math.min(f, f + o), Math.max(f, f + o)); box('goldwork', 99.5, 106.5, y + 10, y + 50, Math.min(f, f + o * .4), Math.max(f, f + o * .4)); }
    at('petachulam'); box('gold', X - 5, X + 1.2, y, y + 40, AX - 11.2, AX - 10); box('gold', X - 5, X + 1.2, y, y + 40, AX + 10, AX + 11.2); at('maltraot'); for (let i = 0; i < 5; i++) { box('cedar', X, X + 1.7, y + 40 + i * 2.2, y + 41.2 + i * 2.2, AX - 11 - i, AX + 11 + i); box('marble', X, X + 1.2, y + 41.2 + i * 2.2, y + 42.2 + i * 2.2, AX - 11 - i, AX + 11 + i); }
    // שער ההיכל, פשפשים, גפן הזהב
    at('shaarheichal'); for (const s of [-1, 1]) { box('goldwork', 89.2, 94.4, y, y + 19.8, Math.min(AX + s * 5, AX + s * 4.6), Math.max(AX + s * 5, AX + s * 4.6)); box('goldwork', 83.8, 88.9, y, y + 19.8, Math.min(AX + s * 5.5, AX + s * 5.1), Math.max(AX + s * 5.5, AX + s * 5.1)); } box('gold', 95, 95.7, y, y + 21.4, AX - 6.6, AX - 5); box('gold', 95, 95.7, y, y + 21.4, AX + 5, AX + 6.6); box('gold', 95, 95.9, y + 20, y + 22, AX - 7.4, AX + 7.4);
    at('pishpashim'); for (const s of [-1, 1]) { box('cedar', 95, 95.3, y, y + 7, AX + s * 16 - 1.5, AX + s * 16 + 1.5); box('gold', 95, 95.5, y + 7, y + 7.8, AX + s * 16 - 2.2, AX + s * 16 + 2.2); }
    at('gefen'); for (const s of [-1, 1]) { column('cedar', 'gold', 97.2, y, AX + s * 9.4, .7, 23); const c = []; for (let i = 0; i <= 70; i++) c.push(V(97.2 + 1.05 * Math.cos(i * .55), y + .5 + i * .32, AX + s * 9.4 + 1.05 * Math.sin(i * .55))); add('gold', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c), 160, .15, 6)); } { const c = []; for (let i = 0; i <= 40; i++) c.push(V(97.2 + .5 * Math.sin(i), y + 23.4 + 1.5 * Math.sin(i / 40 * Math.PI) + .4 * Math.sin(i * 1.3), AX - 9.4 + i * .47)); add('gold', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c), 160, .2, 6)); for (let i = 1; i < 14; i++) { const z = AX - 9.4 + i * 1.34, yy = y + 23 + 1.4 * Math.sin(i / 14 * Math.PI); for (let k = 0; k < 9; k++) ball('gold', 97.4 + (rnd() - .5) * .7, yy - .5 - k * .16, z + (rnd() - .5) * (.9 - k * .08), .2); const g = new THREE.CircleGeometry(.62, 5); g.rotateY(Math.PI / 2); g.translate(97.9, yy + .8, z + .5); add('gold', g); } }
    at('nivreshet'); { const Y = y + 21; rod('gold', V(99, Y + 4, AX), V(99, h1, AX), .06); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; rod('gold', V(99, Y + 4, AX), V(99 + 1.8 * Math.cos(a), Y + 1.4, AX + 1.8 * Math.sin(a)), .05); ball('gold', 99 + 1.8 * Math.cos(a), Y + 1.3, AX + 1.8 * Math.sin(a), .18); } const g = new THREE.TorusGeometry(1.8, .12, 8, 40); g.rotateX(Math.PI / 2); g.translate(99, Y + 1.4, AX); add('gold', g); }
    at('shulchanotulam'); for (const [m, z] of [['marble', AX + 7.2], ['gold', AX - 7.2]]) { box(m, 97.4, 99.4, y + 1.3, y + 1.55, z - .7, z + .7); for (const a of [97.6, 99.2]) for (const b of [-.5, .5]) box(m, a - .08, a + .08, y, y + 1.3, z + b - .08, z + b + .08); }
    // הפרוכות והטרקסין
    at('parochet'); const curtain = (x, z0, z1) => { const g = new THREE.PlaneGeometry(z1 - z0, 40, 90, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .22 * Math.sin(p.getX(i) * 4)); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2.4, u.getY(i) * 2); g.computeVertexNormals(); g.rotateY(Math.PI / 2); g.translate(x, y + 20, (z0 + z1) / 2); add('veil', g); }; curtain(48.95, 57.7, 75.6); curtain(48.05, 59.4, 77.3); rod('gold', V(49, y + 39.6, 57.5), V(49, y + 39.6, 77.5), .18); rod('gold', V(48, y + 39.6, 57.5), V(48, y + 39.6, 77.5), .18); at('traksin'); box('marble', 48.1, 48.9, y + .06, y + .1, 57.6, 77.4);
    at('hashtiya'); { const g = new THREE.CylinderGeometry(2.6, 2.9, .3, 9); g.translate(35, y + .16, AX); add('rough', g); }
    // מנורה: שמונה עשר טפח
    layer = 'base'; const t = 1 / 6; { at('menora'); const x = 56, z = 74.2, m = 'gold'; for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; rod(m, V(x, y + .5, z), V(x + .7 * Math.cos(a), y + .04, z + .7 * Math.sin(a)), .08, .06); ball(m, x + .72 * Math.cos(a), y + .06, z + .72 * Math.sin(a), .1); } cyl(m, x, y + .4, z, .13, 2.45, .09); const flower = (px, py, pz, s = 1) => { lathe(m, px, py, pz, [[.07 * s, 0], [.17 * s, .1], [.2 * s, .14], [.1 * s, .12]], 12); }, knob = (px, py, pz) => ball(m, px, py, pz, .15, .85), cup = (px, py, pz) => lathe(m, px, py, pz, [[.06, 0], [.09, .02], [.16, .16], [.12, .16]], 12); flower(x, y + .42, z); cup(x, y + .86, z); knob(x, y + 1.02, z); flower(x, y + 1.05, z);
      [9, 11, 13].forEach((k, i) => { const y0 = y + k * t - .1, w = 1.35 - i * .45, top = y + 17.4 * t; knob(x, y0, z); for (const s of [-1, 1]) { const a = V(x, y0, z), b = V(x, top, z + s * w); rod(m, a, b, .075, .065); for (const f of [.4, .55, .7]) { const p = a.clone().lerp(b, f); cup(p.x, p.y, p.z); } const q = a.clone().lerp(b, .86); knob(q.x, q.y, q.z); flower(b.x, b.y - .1, b.z); } }); for (const f of [14.4, 15.1, 15.8]) cup(x, y + f * t, z); knob(x, y + 16.7 * t, z); flower(x, y + 17 * t, z); at('nerot'); for (let i = -3; i <= 3; i++) { const p = z + i * .45; lathe(m, x, y + 17.4 * t, p, [[0, 0], [.1, 0], [.17, .1], [.14, .1]], 12); ball('glow', x, y + 17.4 * t + .22, p, .055, 2.1); }
      at('evenmenora'); for (let i = 0; i < 3; i++) box('marble', x + .9 + i * .42, x + 1.32 + i * .42, y, y + 1.05 - i * .35, z - .7, z + .7); box('gold', x + 1, x + 1.25, y + 1.05, y + 1.3, z - .3, z + .1); }
    { at('shulchan'); const x = 56, z = 60.8; box('gold', x - 1, x + 1, y + 1.36, y + 1.5, z - .5, z + .5); for (const [a, b, c, d] of [[-1.05, 1.05, -.55, -.48], [-1.05, 1.05, .48, .55], [-1.05, -.98, -.48, .48], [.98, 1.05, -.48, .48]]) box('gold', x + a, x + b, y + 1.4, y + 1.58, z + c, z + d); for (const a of [-1, 1]) for (const b of [-1, 1]) box('gold', x + a * .85 - .07, x + a * .85 + .07, y, y + 1.36, z + b * .38 - .07, z + b * .38 + .07); at('lechem'); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const c = x + s * .47, f = y + 1.52 + i * .33; box('bread', c - .4, c + .4, f, f + .07, z - .8, z + .8); box('bread', c - .4, c + .4, f, f + .28, z - .84, z - .77); box('bread', c - .4, c + .4, f, f + .28, z + .77, z + .84); if (i) for (let k = -1; k < 2; k++) rod('gold', V(c + k * .22, f - .025, z - .9), V(c + k * .22, f - .025, z + .9), .022); } for (const s of [-1, 1]) for (const b of [-1, 1]) rod('gold', V(x + s * .47, y, z + b * .95), V(x + s * .47, y + 3.6, z + b * .95), .045); at('bazichin'); for (const s of [-1, 1]) lathe('gold', x + s * .47, y + 3.5, z, [[0, 0], [.1, 0], [.2, .16], [.16, .16]], 14); }
    { at('mizbeachhazahav'); const x = 66, z = AX; box('gold', x - .5, x + .5, y, y + 1.95, z - .5, z + .5); box('goldwork', x - .56, x + .56, y + 1.75, y + 1.9, z - .56, z + .56); for (const a of [-1, 1]) for (const b of [-1, 1]) box('gold', x + a * .42 - .09, x + a * .42 + .09, y + 1.95, y + 2.16, z + b * .42 - .09, z + b * .42 + .09); box('ember', x - .25, x + .25, y + 1.95, y + 2, z - .25, z + .25); } }

  // ================= הר המשחה וכבש הפרה =================
  { layer = 'base'; at('kveshpara'); const x0 = HB.x1 + 8, x1 = 700, n = 13, w = (x1 - x0) / n; box('paveHB', x0, x1, -1.4, 0, AX - 7, AX + 7); for (const s of [-1, 1]) box('trim', x0, x1, 0, 2.2, AX + s * 7 - .4, AX + s * 7 + .4);
    const arch = (cx, wv, ybot, ytop, d) => { const s = new THREE.Shape(); s.moveTo(cx - wv / 2, ybot); s.lineTo(cx + wv / 2, ybot); s.lineTo(cx + wv / 2, ytop); s.lineTo(cx - wv / 2, ytop); s.closePath(); const r = wv * .33, h = new THREE.Path(); h.moveTo(cx - r, ybot + .01); h.lineTo(cx - r, ytop - r - 3); h.absarc(cx, ytop - r - 3, r, Math.PI, 0, true); h.lineTo(cx + r, ybot + .01); h.closePath(); s.holes.push(h); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, AX - d / 2); add('rough', worldUV(g, 18)); };
    for (let i = 0; i < n; i++) { const c = x0 + (i + .5) * w; arch(c, w, -40, -1.4, 13); } for (let i = 0; i < n; i++) arch(x0 + (i + 1) * w, w, -110, -40, 17); 
    at('harhamishcha'); const px = 716, py = 1; cyl('paveHB', px, py - 3, AX, 26, 3, 26, 40); at('maarechetpara'); for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) { const o = -4.4 + j * 1.76; i % 2 ? rod('cedar', V(px - 5, py + .5 + i, AX + o), V(px + 5, py + .5 + i, AX + o), .5) : rod('wood', V(px + o, py + .5 + i, AX - 5), V(px + o, py + .5 + i, AX + 5), .5); } at('beittvilahar'); lishka('beittvilahar', px - 9, px + 7, AX + 13, AX + 24, 9, ['n', px], 'white', py); }

  // ---------- מיזוג ----------
  const byId = {}, pick = [];
  const reg = (id, m) => { (byId[id] ||= []).push(m); pick.push(m); };
  for (const [k, l] of parts) { if (!l.length) continue; const [ly, id, mat] = k.split('|'), g = mergeGeometries(l), m = new THREE.Mesh(g, M[mat]); if (!g) { console.error('merge', k); continue; } m.userData.id = id; m.castShadow = !['glow', 'water', 'ember'].includes(mat) && !/^pave/.test(mat); m.receiveShadow = true; layers[ly].add(m); reg(id, m); }
  for (const k in layers) layers[k].children.forEach(m => m.isInstancedMesh && reg(m.userData.id, m));
  // מישורי חתך לבית
  const cutZ = new THREE.Plane(V(0, 0, -1), 77.34), houseMats = new Map();
  layers.house.children.forEach(m => { const o = m.material; if (!houseMats.has(o)) { const c = o.clone(); c.name = o.name; houseMats.set(o, c); } m.material = houseMats.get(o); });

  // ---------- סביבה: עמק קדרון, הר הזיתים והעיר ----------
  const noise = (x, z) => Math.sin(x * .013 + 1.3) * Math.cos(z * .011) * 9 + Math.sin(x * .031 + z * .027) * 4 + Math.sin(x * .07) * Math.cos(z * .083) * 1.4;
  const sm = (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
  const land = (x, z) => { let h = -26 + noise(x, z); h += -75 * sm(440, 545, x) + 112 * sm(575, 760, x) - 30 * sm(900, 1500, x); h -= 75 * sm(400, 900, z) * (1 - sm(560, 700, x)); h += 30 * sm(-110, -600, z) * (1 - sm(430, 600, x)); h -= 45 * sm(-80, -190, x) * (1 - sm(-210, -330, x)); h += 32 * sm(-300, -520, x); const f = Math.max(0, 1 - Math.hypot(x - 716, z - AX) / 60); h += (-2.5 - h) * sm(0, .55, f); if (x > HB.x0 - 6 && x < HB.x1 + 6 && z > HB.z0 - 6 && z < HB.z1 + 6) h = -60; return h; };
  { const g = new THREE.PlaneGeometry(3600, 3600, 220, 220); g.rotateX(-Math.PI / 2); g.translate(260, 0, 140); const p = g.attributes.position, c = new Float32Array(p.count * 3), a = new THREE.Color('#c9b283'), b = new THREE.Color('#8f9160'), q = new THREE.Color('#d8c7a0'), o = new THREE.Color(); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), h = land(x, z); p.setY(i, h); o.copy(a).lerp(b, .5 + .5 * Math.sin(x * .02 + z * .017) * Math.cos(z * .01)).lerp(q, rnd() * .5); c.set([o.r, o.g, o.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); m.receiveShadow = true; m.userData.id = 'sviva'; scene.add(m); pick.push(m); }
  { const H = []; const put = (x0, x1, z0, z1, n) => { for (let i = 0; i < n; i++) { const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0); if (x > HB.x0 - 30 && x < HB.x1 + 30 && z > HB.z0 - 26 && z < HB.z1 + 26) continue; H.push([x, z, 9 + rnd() * 13, 8 + rnd() * 13, 9 + rnd() * 13, rnd()]); } }; const N = mobile ? .55 : 1; put(-60, 420, 425, 860, 620 * N); put(-620, -95, -230, 760, 1050 * N); put(-420, 420, -420, -135, 480 * N);
    const cols = ['#f3e8cf', '#e8dabb', '#fff6e2', '#dccba8'].map(c => new THREE.Color(c)), hm = new THREE.MeshStandardMaterial({ map: M.stone.map, normalMap: M.stone.normalMap, roughness: .95 }); inst('ir', 'base', new THREE.BoxGeometry(1, 1, 1), hm, H, (o, h, i, m) => { const y = land(h[0], h[1]); o.position.set(h[0], y + h[3] / 2 - 4, h[1]); o.scale.set(h[2], h[3] + 8, h[4]); o.rotation.y = (h[5] - .5) * .3; m.setColorAt(i, cols[i % 4]); }); inst('ir', 'base', new THREE.BoxGeometry(1, 1, 1), hm, H.filter(h => h[5] > .45), (o, h, i, m) => { const y = land(h[0], h[1]); o.position.set(h[0] + h[2] * .2, y + h[3] + 1.5, h[1]); o.scale.set(h[2] * .45, 7, h[4] * .5); o.rotation.y = (h[5] - .5) * .3; m.setColorAt(i, cols[(i + 1) % 4]); }); inst('ir', 'base', new THREE.BoxGeometry(1, 2.4, .1), M.dark, H, (o, h) => { const y = land(h[0], h[1]); o.rotation.y = (h[5] - .5) * .3; o.position.set(h[0], y + h[3] - 3.5, h[1]); o.translateZ(h[4] / 2 + .02); o.scale.set(1.3, 1, 1); });
    const T = []; for (let i = 0; i < (mobile ? 420 : 1100); i++) { const x = 600 + rnd() * 620, z = -650 + rnd() * 1400; if (Math.hypot(x - 716, z - AX) < 36 || (x < 716 && Math.abs(z - AX) < 16)) continue; T.push([x, z, .7 + rnd() * .9, rnd()]); } const tg = new THREE.IcosahedronGeometry(4.2, 1); { const p = tg.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + .16 * Math.sin(p.getX(i) * 3 + p.getY(i) * 5); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .8, p.getZ(i) * k); } tg.computeVertexNormals(); } const tc = ['#6f7d4c', '#7f8a5b', '#5f6f42'].map(c => new THREE.Color(c)); inst('eitzim', 'base', tg, new THREE.MeshStandardMaterial({ roughness: 1 }), T, (o, t, i, m) => { o.position.set(t[0], land(t[0], t[1]) + 6 * t[2], t[1]); o.scale.setScalar(t[2]); o.rotation.y = t[3] * 6; m.setColorAt(i, tc[i % 3]); }); inst('eitzim', 'base', new THREE.CylinderGeometry(.4, .7, 5, 6), M.cedar, T, (o, t) => { o.position.set(t[0], land(t[0], t[1]) + 2, t[1]); o.scale.setScalar(t[2]); }); }

  // ---------- דמויות: כהנים, לוויים ועולי רגל ----------
  const robe = new THREE.LatheGeometry([[0, 0], [.72, 0], [.62, 1], [.48, 2], [.5, 2.75], [.2, 3.02], [0, 3.05]].map(p => new THREE.Vector2(...p)), 10), head = new THREE.SphereGeometry(.27, 10, 8), belt = new THREE.CylinderGeometry(.52, .52, .28, 10), hat = new THREE.SphereGeometry(.33, 10, 6, 0, 6.3, 0, 1.6);
  const cloth = new THREE.MeshStandardMaterial({ roughness: .95 }), skin = new THREE.MeshStandardMaterial({ color: 0xb98862, roughness: .9 }), sash = new THREE.MeshStandardMaterial({ color: 0x7b2246, roughness: .9 });
  function folk(id, list, colors, priest) { const s = 1.12, f = dy => (o, p) => { o.position.set(p[0], p[1] + dy * s, p[2]); o.rotation.y = p[3] || 0; o.scale.setScalar(s); }; const a = inst(id, 'people', robe, cloth, list, (o, p, i, m) => { f(0)(o, p); m.setColorAt(i, new THREE.Color(colors[i % colors.length])); }), b = inst(id, 'people', head, skin, list, f(3.36)), c = inst(id, 'people', hat, cloth, list, (o, p, i, m) => { f(3.47)(o, p); m.setColorAt(i, new THREE.Color(priest ? '#ffffff' : colors[(i + 2) % colors.length])); }); [a, b, c].forEach(m => reg(id, m)); const r = [a, b, c]; if (priest) { const d = inst(id, 'people', belt, sash, list, f(1.95)); reg(id, d); r.push(d); } return r; }
  { const K = L.kohanim, k = []; for (const [x, z, y = K] of [[146, 98, K + 7.2], [149, 104, K + 5.4], [152, 111, K + 3.4], [141, 34], [146, 40], [151, 38], [138, 21], [143, 28], [150, 28], [156, 21], [124, 96], [127, 103], [121, 105], [170, 50], [169, 58], [171, 82], [168, 90], [131, 112], [154, 71, K + 8.9], [139, 80, K + 8.9], [118, 58, K + 5], [118, 62, K + 5], [118, 66, K + 5], [118, 70, K + 5], [118, 74, K + 5], [118, 78, K + 5], [126, 48], [160, 44], [106, 118], [90, 110], [75, 114], [55, 112], [30, 25], [51, 22], [80, 26]]) k.push([x, y, z, rnd() * 6]); folk('kohanim', k, ['#fdfcf7', '#f6f3ea'], true);
    const v = []; for (let i = 0; i < 12; i++) v.push([174.2, L.israel + 2.5, 48 + i * 3.5 + (i > 5 ? 1 : 0), 1.57]); folk('leviim', v, ['#eef0ee', '#dfe6ea', '#f7f4ea'], false); at('klishir'); }
  { const c = ['#e9dfc8', '#7a5a3c', '#a9906b', '#d9cdb4', '#6d7a8c', '#8c4a3a', '#f3eee2'], s = []; for (let i = 0; i < 34; i++) s.push([178 + rnd() * 7.5, L.israel, i % 2 ? 52 + rnd() * 32 : (i % 4 ? 108 + rnd() * 22 : 5 + rnd() * 22), -1.57 + rnd() * .5]); for (let i = 0; i < 70; i++) s.push([222 + rnd() * 88, L.nashim, 46 + rnd() * 44, -1.57 + rnd()]); for (let i = 0; i < 90; i++) { const x = -20 + rnd() * 430, z = 195 + rnd() * 160; s.push([x, 0, z, rnd() * 6]); } for (let i = 0; i < 26; i++) s.push([365 + rnd() * 38, 0, rnd() * 135, -1.57]); folk('olim', s, c, false);
    // המקיפים: נכנסים דרך ימין ומקיפים (בית הבחירה ז, ג) – נגד כיוון השעון במבט מלמעלה
    const w = []; for (let i = 0; i < 64; i++) w.push([rnd() * 1, rnd(), .7 + rnd() * .5]); var walkers = { d: w, m: folk('olim', w.map(() => [0, 0, 0]), c, false) }; }
  const ringP = (t, o) => { const a = { x0: -46 + 12 - o, x1: 378 + o, z0: -78 - o * .3, z1: 200 + o }, W = a.x1 - a.x0, H = a.z1 - a.z0, P = 2 * (W + H); let d = ((t % 1) + 1) % 1 * P; if (d < W) return [a.x0 + d, a.z1, 1.57]; d -= W; if (d < H) return [a.x1, a.z1 - d, 3.14]; d -= H; if (d < W) return [a.x1 - d, a.z0, -1.57]; d -= W; return [a.x0, a.z0 + d, 0]; };
  const O3 = new THREE.Object3D(); function walk(t) { walkers.m.forEach((m, j) => { const dy = [0, 3.36, 3.47][j]; walkers.d.forEach((w, i) => { const [x, z, r] = ringP(w[0] + t * .0022 * w[2], w[1] * 14); O3.position.set(x, dy * 1.12 + Math.abs(Math.sin(t * 5 + i)) * .07, z); O3.rotation.set(0, r, 0); O3.scale.setScalar(1.12); O3.updateMatrix(); m.setMatrixAt(i, O3.matrix); }); m.instanceMatrix.needsUpdate = true; m.boundingSphere = new THREE.Sphere(V(170, 0, 60), 400); }); } walk(0);

  for (const k in layers) layers[k].children.forEach(m => m.isInstancedMesh && !pick.includes(m) && reg(m.userData.id, m)); byId.sviva = pick.filter(m => m.userData.id === 'sviva');
  // ---------- אש ועשן ----------
  const soft = tex(canvas(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.4, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }), true);
  const fx = [], fxG = new THREE.Group(); scene.add(fxG); function puff(x, y, z, n, kind, s, h) { for (let i = 0; i < n; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, transparent: true, depthWrite: false, blending: kind === 'fire' ? THREE.AdditiveBlending : THREE.NormalBlending, color: kind === 'fire' ? 0xff7a22 : 0xe9e6e2 })); m.raycast = () => {}; fxG.add(m); fx.push({ m, x, y, z, k: kind, s, h, p: i / n, r: rnd() }); } }
  { const T = L.kohanim + 9; puff(156.5, T + 2.5, 75, 26, 'fire', 4.4, 7); puff(138.5, T + 1, 84, 10, 'fire', 2.2, 3.4); puff(144, T + 1, 66.5, 9, 'fire', 1.9, 3); puff(156.5, T + 9, 75, 34, 'smoke', 6.5, 150); puff(66, L.heichal + 2.1, AX, 12, 'smoke', .5, 9); }
  function fire(t) { for (const f of fx) { const q = (f.p + t * (f.k === 'fire' ? .75 + f.r * .3 : f.h > 20 ? .035 : .1)) % 1, m = f.m; if (f.k === 'fire') { m.position.set(f.x + Math.sin(t * 3 + f.r * 20) * f.s * .22 * (1 - q) + (f.r - .5) * f.s * (1 - q), f.y + q * f.h, f.z + Math.cos(t * 2.6 + f.r * 30) * f.s * .25 * (1 - q)); m.scale.setScalar(f.s * (1.05 - q * .85)); m.material.opacity = (1 - q) * .75; m.material.color.setHSL(.11 - q * .085, 1, .55 - q * .12); } else { m.position.set(f.x + Math.sin(q * 9 + f.r * 6) * f.s * .12, f.y + q * f.h, f.z + Math.cos(q * 8 + f.r * 6) * f.s * .12); m.scale.setScalar(f.s * (.7 + q * 1.8)); m.material.opacity = Math.sin(Math.PI * Math.min(1, q * 1.02)) * (f.h > 20 ? .2 : .13); m.material.color.setScalar(.25 + .6 * day); } } }

  // ---------- אור, שמים ושעת היום ----------
  let day = 1; const sun = new THREE.DirectionalLight(0xffffff, 3), hemi = new THREE.HemisphereLight(0xbfd6ff, 0xb59f78, .7), fireL = new THREE.PointLight(0xff7a30, 0, 190, 1.6), menL = new THREE.PointLight(0xffc070, 60, 60, 1.6), inL = new THREE.PointLight(0xffd9a0, 0, 90, 1.3), shL = [];
  sun.castShadow = true; const SS = mobile ? 2048 : 4096; sun.shadow.mapSize.set(SS, SS); sun.shadow.bias = -.0004; sun.shadow.normalBias = .35; Object.assign(sun.shadow.camera, { near: 10, far: 1800 }); scene.add(sun, sun.target, hemi, fireL, menL, inL); fireL.position.set(156, 32, 75); menL.position.set(57, 26, 73); inL.position.set(62, 44, AX); for (const p of [[243, 101], [277, 34]]) { const l = new THREE.PointLight(0xffb050, 0, 260, 1.3); l.position.set(p[0], 58, p[1]); layers.sukkot.add(l); shL.push(l); }
  const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sd: { value: V(0, 1, 0) }, sc: { value: new THREE.Color() }, st: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2600, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: skyU, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform vec3 top,hor,sd,sc;uniform float st;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(hor,top,pow(y,.48));float g=max(dot(n,normalize(sd)),0.);c+=sc*(pow(g,900.)*6.+pow(g,60.)*.35+pow(g,7.)*.22);if(st>0.){vec3 q=floor(n*210.);float s=step(.9965,h(q));vec3 f=fract(n*210.)-.5;c+=st*s*smoothstep(.35,.0,length(f))*(.5+h(q+3.));}gl_FragColor=vec4(c,1.);}` })); sky.raycast = () => {}; sky.frustumCulled = false; scene.add(sky);
  scene.fog = new THREE.Fog(0xffffff, 500, 2700);
  const pm = new THREE.PMREMGenerator(R), envScene = new THREE.Scene(); let envT; const skyC = sky.clone(); envScene.add(skyC); { const g = new THREE.Mesh(new THREE.CircleGeometry(2000, 32), new THREE.MeshBasicMaterial({ color: 0xb8a481 })); g.rotation.x = -Math.PI / 2; g.position.y = -30; envScene.add(g); envScene.userData.g = g; }
  const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);
  function setSun(alt, az) { // רדיאנים; אזימוט מהצפון עם כיוון השעון
    const s = Math.sin(alt), D = sm(-.1, .22, s), low = 1 - sm(.05, .55, s); day = D; const dir = V(Math.sin(az) * Math.cos(alt), s, -Math.cos(az) * Math.cos(alt)); const moon = s < -.06, l = moon ? V(.45, .75, .5).normalize() : dir.clone().setY(Math.max(dir.y, .06)).normalize();
    skyU.sd.value.copy(moon ? V(0, -1, 0) : dir); skyU.top.value.copy(mix('#050b1f', mix('#2f6fbe', '#4a6aa6', low), D)); skyU.hor.value.copy(mix('#131c36', mix('#cfe0ee', '#f0b483', low), D)); if (s > -.2 && s < .02) skyU.hor.value.lerp(new THREE.Color('#c9663f'), .55 * (1 - Math.abs(s + .06) / .14)); skyU.sc.value.copy(mix('#fff3da', '#ffa35a', low)).multiplyScalar(moon ? 0 : 1); skyU.st.value = 1 - sm(-.2, .02, s);
    sun.color.copy(moon ? new THREE.Color('#8fa9dc') : mix('#fff4e2', '#ffb16b', low)); sun.intensity = moon ? .5 : .15 + 3.5 * sm(-.04, .3, s); sun.target.position.set(150, 0, 80); sun.position.copy(sun.target.position).addScaledVector(l, 800); hemi.intensity = .16 + .75 * D; hemi.color.copy(mix('#52699c', '#f1f1ee', D)); fireL.intensity = 60 + 620 * (1 - D); inL.intensity = 160; menL.intensity = 40; shL.forEach(k => k.intensity = 20 + 420 * (1 - D)); scene.fog.color.copy(skyU.hor.value); R.toneMappingExposure = .62 + .26 * (1 - D);
    const f = V(1, 0, 0), E = 330; Object.assign(sun.shadow.camera, { left: -E, right: E, top: E, bottom: -E }); sun.shadow.camera.updateProjectionMatrix(); R.shadowMap.needsUpdate = true; envScene.userData.g.material.color.copy(mix('#10131f', '#bda983', D)); const old = envT; envT = pm.fromScene(envScene, 0, 1, 4000); scene.environment = envT.texture; scene.environmentIntensity = .22 + .34 * D; old && old.dispose(); dirty = 3; }

  // ---------- פוסט־עיבוד ----------
  let comp = null, hq = !mobile; const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .28, .5, .92); let gtao;
  function makeComp() { const w = host.clientWidth, h = host.clientHeight, t = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }); comp = new EffectComposer(R, t); comp.addPass(new RenderPass(scene, cam)); gtao = new GTAOPass(scene, cam, w, h); gtao.updateGtaoMaterial({ radius: 5, distanceExponent: 1.4, thickness: 6, scale: 1.1, samples: 12 }); gtao.blendIntensity = .85; { const ov = gtao.overrideVisibility.bind(gtao), rs = gtao.restoreVisibility.bind(gtao); gtao.overrideVisibility = () => { ov(); fxG.visible = hl.visible = sky.visible = false; }; gtao.restoreVisibility = () => { rs(); fxG.visible = hl.visible = sky.visible = true; }; } comp.addPass(gtao); comp.addPass(bloom); comp.addPass(new OutputPass()); }

  // ---------- סימון ובחירה ----------
  const box3 = new THREE.Box3(); function bounds(id) { const l = byId[id]; if (!l) return null; const b = new THREE.Box3(); l.forEach(m => { if (m.isInstancedMesh) { m.computeBoundingBox(); b.union(m.boundingBox); } else { m.geometry.boundingBox || m.geometry.computeBoundingBox(); b.union(m.geometry.boundingBox); } }); return b; }
  const HL = new THREE.MeshBasicMaterial({ color: 0x3f7dff, transparent: true, opacity: .3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false }), hl = new THREE.Group(); scene.add(hl);
  let hlT = 0; function mark(id) { hl.clear(); hlT = performance.now(); (byId[id] || []).forEach(m => { if (m.isInstancedMesh) return; const h = new THREE.Mesh(m.geometry, HL); h.raycast = () => {}; h.renderOrder = 5; hl.add(h); }); dirty = 2; }
  const ray = new THREE.Raycaster(), P2 = new THREE.Vector2(); let cut = false;
  const vis = m => { for (let o = m; o; o = o.parent) if (!o.visible) return false; return true; };
  function hit(e) { const r = R.domElement.getBoundingClientRect(); P2.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(P2, cam); const h = ray.intersectObjects(pick.filter(vis), false).find(h => !(cut && h.object.parent === layers.house && h.point.z > 77.35)); return h && { id: h.object.userData.id, p: h.point }; }
  let dn = null; R.domElement.addEventListener('pointerdown', e => dn = [e.clientX, e.clientY]); R.domElement.addEventListener('pointerup', e => { if (!dn || Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) > 6) return; const h = hit(e); h && onPick(h.id); });
  let hov = 0; R.domElement.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons || performance.now() - hov < 90) return; hov = performance.now(); const h = hit(e); api.onhover && api.onhover(h && h.id, e.clientX, e.clientY); R.domElement.style.cursor = h ? 'pointer' : 'grab'; }); R.domElement.addEventListener('pointerleave', () => api.onhover && api.onhover(null));

  // ---------- תנועת מצלמה ----------
  let fly = null, dirty = 3; const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  function flyTo(p, t, ms = 1800) { if (calm) ms = 1; exitWalk(); fly = { p0: cam.position.clone(), t0: ctl.target.clone(), p1: V(...p), t1: V(...t), s: performance.now(), ms }; ctl.enabled = false; }
  function focus(id, view) { if (view) return flyTo(view[0], view[1]); const b = bounds(id); if (!b) return; const c = b.getCenter(V()), s = b.getSize(V()), d = Math.max(7, Math.min(420, s.length() * 1.25)) * (cam.aspect < 1 ? 1.5 : 1); flyTo([c.x + d * .62, c.y + d * .52, c.z + d * .6], [c.x, c.y, c.z]); }

  // ---------- סיור רגלי ----------
  let walkOn = false, yaw = -Math.PI / 2, pitch = 0; const keys = {}, pos = V(405, 0, AX), stick = { x: 0, y: 0 };
  // גובה הקרקע במקום שמותר לישראל להלך בו; null = חסום
  function ground(x, z) { const g = (c, w = 4.4) => Math.abs(z - c) < w; if (x < HB.x0 + 2 || x > HB.x1 - 2 || z < HB.z0 + 2 || z > HB.z1 - 2) return null;
    if (x > 176.6 && x < 192) { if (z < .8 || z > 134.2) return null; if (x > 186.4) return g(AX) ? L.israel : null; if (x > 176.8 && ((z > 87 && z < 105) || (z > 30 && z < 48))) return null; return L.israel; }
    if (x >= 192 && x < 326.4) { if (z > -5.5 && z < 140.5) { if (z < .8 || z > 134.2) return Math.abs(x - 260) < 4.4 ? L.nashim : null; const NW = x < 233 && z < 41, SW = x < 233 && z > 94, NE = x > 286 && z < 41, SE = x > 286 && z > 94; if (NW || SW || NE || SE) return null; const r = Math.hypot(x - 192, z - AX); if (r < 24) return L.nashim + Math.min(7.5, Math.floor((24 - r) / 1.05 + 1) * .5); return L.nashim; } }
    if (x >= 326.4 && x < 332.6) { if (z > -5.5 && z < 140.5) return g(AX) ? L.nashim : null; }
    if (x >= 332.6 && x < 338 && z > 0 && z < 135) return Math.min(6, (338 - x) / .5 * .5); if (Math.abs(x - 260) < 15 && ((z >= 140 && z < 146) || (z <= -5 && z > -11))) return Math.min(6, z > 0 ? 146 - z : z + 11);
    if (x > -19 && x < 192 && z > -19 && z < 154) return null; if (x > 107 && x < 163 && z > -45 && z < 0) return null; if (x > 60 && x < 99 && z > -21 && z < 0) return null; return 0; }
  function enterWalk() { walkOn = true; fly = null; ctl.enabled = false; pos.set(405, 0, AX); yaw = Math.PI / 2; pitch = .06; cam.fov = 62; cam.updateProjectionMatrix(); host.focus({ preventScroll: true }); api.onwalk && api.onwalk(true); }
  function exitWalk() { if (!walkOn) return; walkOn = false; cam.fov = 38; cam.updateProjectionMatrix(); ctl.enabled = true; for (const k in keys) keys[k] = 0; stick.x = stick.y = 0; api.onwalk && api.onwalk(false); }
  addEventListener('keydown', e => { if (!walkOn || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return; if (e.code === 'Escape') { exitWalk(); api.home(); return; } if (/^Arrow|^Key[WASD]$/.test(e.code)) { keys[e.code] = 1; e.preventDefault(); } }); addEventListener('keyup', e => keys[e.code] = 0); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
  let lk = null; R.domElement.addEventListener('pointerdown', e => { if (walkOn) lk = [e.pointerId, e.clientX, e.clientY]; }); addEventListener('pointermove', e => { if (!walkOn || !lk || lk[0] !== e.pointerId) return; yaw += (e.clientX - lk[1]) * .004; pitch = Math.max(-1, Math.min(1.1, pitch + (e.clientY - lk[2]) * .003)); lk = [e.pointerId, e.clientX, e.clientY]; }); addEventListener('pointerup', () => lk = null);
  function stepWalk(dt) { const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y, s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0); yaw += ((keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0) - stick.x) * dt * 1.5; const v = 17 * dt, fx = -Math.sin(yaw), fz = -Math.cos(yaw), nx = pos.x + (fx * f - fz * s) * v, nz = pos.z + (fz * f + fx * s) * v; const y0 = pos.y, ok = (x, z) => { const g = ground(x, z); return g !== null && Math.abs(g - y0) < 1.4; }; let x = pos.x, z = pos.z; if (ok(nx, nz)) { x = nx; z = nz; } else if (ok(nx, z)) x = nx; else if (ok(x, nz)) z = nz; pos.x = x; pos.z = z; pos.y += (ground(x, z) - pos.y) * Math.min(1, dt * 10); if (Math.abs(ground(x, z) - pos.y) < .01) pos.y = ground(x, z); cam.position.set(x, pos.y + 3.5, z); cam.rotation.set(pitch, yaw, 0, 'YXZ'); }

  // ---------- לולאה ----------
  const clock = new THREE.Clock(); let time = 0, last = 0, shown = true, slow = 0, frames = 0; new IntersectionObserver(e => shown = e[0].isIntersecting).observe(host);
  function size() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; cam.aspect = w / h; applyInset(); cam.updateProjectionMatrix(); R.setSize(w, h); comp && comp.setSize(w, h); dirty = 3; } const szo = new ResizeObserver(size); szo.observe(host);
  const label = V(); let ins = [0, 0]; function applyInset() { const w = host.clientWidth, h = host.clientHeight; if (ins[0] || ins[1]) cam.setViewOffset(w, h, ins[0] / 2, ins[1] / 2, w, h); else cam.clearViewOffset(); }
  const oc = new Map(), camK = V(); let still = 0; function occluded(k) { if (camK.distanceToSquared(cam.position) > .02) { camK.copy(cam.position); still = performance.now(); oc.stale = true; } if (oc.stale && performance.now() - still > 260 && !fly) { oc.clear(); oc.stale = false; oc.b = 0; } if (!oc.has(k) && !oc.stale && (oc.b = oc.f === frames ? oc.b : 0) < 2) { oc.f = frames; oc.b++; const p = anchors[k]; ray.set(cam.position, label.copy(p).sub(cam.position).normalize()); const d = cam.position.distanceTo(p); ray.far = d * .93; const h = ray.intersectObjects(pick.filter(vis), false).find(h => !(cut && h.object.parent === layers.house && h.point.z > 77.35)); ray.far = Infinity; oc.set(k, !!h && h.object.userData.id !== k && h.distance < d - 4); } return !!oc.get(k); }
  function tick(now) { requestAnimationFrame(tick); const dt = Math.min(.05, clock.getDelta()); if (!shown || document.hidden) return; const idle = !fly && !walkOn; if (idle && now - last < (mobile ? 40 : 28) && !moving) return; last = now; time += calm ? 0 : Math.min(.08, dt * 1.6);
    if (fly) { const t = Math.min(1, (now - fly.s) / fly.ms), e = ease(t); cam.position.lerpVectors(fly.p0, fly.p1, e); const arc = Math.sin(Math.PI * e) * Math.min(60, fly.p0.distanceTo(fly.p1) * .12); cam.position.y += arc; ctl.target.lerpVectors(fly.t0, fly.t1, e); cam.lookAt(ctl.target); if (t === 1) { fly = null; ctl.enabled = true; ctl.update(); } } else if (walkOn) stepWalk(dt); else moving = ctl.update(); if (!walkOn && cam.position.y < 2 && cam.position.x > HB.x0 && cam.position.x < HB.x1 && cam.position.z < HB.z1 && cam.position.z > HB.z0) cam.position.y = 2;
    fire(time); walk(time); if (hl.children.length) { const q = (now - hlT) / 1000; HL.opacity = q < 2 ? .3 : Math.max(0, .3 - (q - 2) * .15); if (q > 4) hl.clear(); } fireL.intensity *= 1; const inside = cam.position.x < 111 && cam.position.x > 11 && cam.position.z > 32 && cam.position.z < 130 && cam.position.y < 90; cam.near = inside || walkOn || cam.position.distanceTo(ctl.target) < 30 ? .25 : 2; cam.updateProjectionMatrix(); sky.position.copy(cam.position);
    if (hq) { if (!comp) makeComp(); comp.render(); } else R.render(scene, cam); onView && onView(); frames++; if (dt > .049) slow++; if (frames === 90) { if (hq && slow > 60) { hq = false; api.onquality && api.onquality(false); } frames = slow = 0; } }
  let moving = false;

  const api = { THREE, occluded, inset(x, y) { ins = [x, y]; applyInset(); }, blocked(p, t) { const a = V(...p), b = V(...t), r = new THREE.Raycaster(a, b.clone().sub(a).normalize(), .1, a.distanceTo(b)), h = r.intersectObjects(pick.filter(vis), false).find(h => !(cut && h.object.parent === layers.house && h.point.z > 77.35)); return h && [h.object.userData.id, +h.distance.toFixed(1), +a.distanceTo(b).toFixed(1)]; }, bounds, focus, flyTo, mark, setSun, ids: () => Object.keys(byId), stick,
    home() { cam.aspect < 1 ? flyTo([560, 250, 420], [170, 10, 90]) : flyTo([455, 178, 345], [168, 14, 88]); },
    setLayer(k, v) { layers[k].visible = v; R.shadowMap.needsUpdate = true; dirty = 3; },
    setCut(v) { cut = v; for (const m of houseMats.values()) { m.clippingPlanes = v ? [cutZ] : null; m.clipShadows = true; m.side = v || m.name === 'veil' ? THREE.DoubleSide : THREE.FrontSide; m.needsUpdate = true; } layers.roofs.visible = !v; R.shadowMap.needsUpdate = true; },
    get cut() { return cut; }, get hq() { return hq; }, setHQ(v) { hq = v; }, enterWalk, exitWalk, get walking() { return walkOn; }, stopFly() { if (fly) { fly = null; ctl.enabled = true; } },
    project(id, off) { const b = anchors[id] || (anchors[id] = (() => { const b = bounds(id); if (!b) return null; const c = b.getCenter(V()); c.y = b.max.y; return c; })()); if (!b) return null; label.copy(b).project(cam); return { x: (label.x + 1) / 2 * host.clientWidth, y: (1 - label.y) / 2 * host.clientHeight, v: label.z < 1 && Math.abs(label.x) < 1 && Math.abs(label.y) < 1, d: cam.position.distanceTo(b) }; },
    anchor(id, p) { anchors[id] = V(...p); }, start() { cam.position.set(...(cam.aspect < 1 ? [560, 250, 420] : [455, 178, 345])); ctl.target.set(168, 14, 88); size(); ctl.update(); requestAnimationFrame(tick); }, cam, R };
  const anchors = {}; api.setLayer('sukkot', false); size(); return api;
}
