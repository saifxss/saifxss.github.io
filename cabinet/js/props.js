import * as THREE from '../../vendor/three.module.min.js';
import { canvasTexture, loadImage } from './art.js';

// Things that stand around the machines. Smooth shapes, real materials, and the games' own characters as lobby standees.
const TAU = Math.PI * 2, V2 = (x, y) => new THREE.Vector2(x, y), V3 = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const cache = new Map(), once = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
// ---------- materials ----------
export const mat = {
  gold: () => once('gold', () => new THREE.MeshPhysicalMaterial({ color: '#ffbe3d', metalness: 1, roughness: .2, clearcoat: .5, clearcoatRoughness: .15, envMapIntensity: 3.4 })),
  steel: () => once('steel', () => new THREE.MeshStandardMaterial({ color: '#d5dbe2', metalness: 1, roughness: .25, envMapIntensity: 2.6 })),
  gloss: c => once('gloss' + c, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: .24, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: 1.6 })),
  soft: c => once('soft' + c, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: .8, sheen: .8, sheenRoughness: .5, sheenColor: new THREE.Color(c).lerp(new THREE.Color('#fff'), .5) })),
  matte: c => once('matte' + c, () => new THREE.MeshStandardMaterial({ color: c, roughness: .7 })),
  gem: c => once('gem' + c, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: .04, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 4, emissive: c, emissiveIntensity: .35, flatShading: true })),
  lit: c => once('lit' + c, () => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.25, roughness: .5 })),
};
// ---------- building ----------
export const add = (g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
const smooth = (pts, n = 40) => new THREE.SplineCurve(pts.map(p => V2(...p))).getPoints(n); export const lathe = (pts, seg = 48, curve = true) => new THREE.LatheGeometry(curve ? smooth(pts) : pts.map(p => V2(...p)), seg);
export const ball = r => new THREE.SphereGeometry(r, 36, 26), pipe = (pts, r, n = 40) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V3(...p))), n, r, 14), pill = (r, l) => new THREE.CapsuleGeometry(r, l, 10, 22), donut = (r, t, arc = TAU) => new THREE.TorusGeometry(r, t, 22, 64, arc);
export function plate(w, h, d, r, bevel = .008) { const s = new THREE.Shape(), x = -w / 2 + bevel, y = -h / 2 + bevel, W = w - bevel * 2, H = h - bevel * 2; s.moveTo(x + r, y); s.lineTo(x + W - r, y); s.quadraticCurveTo(x + W, y, x + W, y + r); s.lineTo(x + W, y + H - r); s.quadraticCurveTo(x + W, y + H, x + W - r, y + H); s.lineTo(x + r, y + H); s.quadraticCurveTo(x, y + H, x, y + H - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); const g = new THREE.ExtrudeGeometry(s, { depth: d - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 14 }); g.translate(0, 0, -(d / 2 - bevel)); return g; }
// a surface from a function of (u, v), both 0..1
function sheet(nu, nv, at, closed) { const pos = [], uv = [], idx = [], p = V3(); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { at(i / nu, j / nv, p); pos.push(p.x, p.y, p.z); uv.push(i / nu, j / nv); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, c, b, d, c); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); if (closed) { const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; for (const k of [a, b]) n.setXYZ(k, x / l, y / l, z / l); } } return g; }

// ---------- the crown: one curved band of gold that rises into five points ----------
export function crown() {
  return once('crown', () => {
    const g = new THREE.Group(), P = 5, rise = u => { const k = Math.abs(((u * P) % 1) - .5) * 2; return .058 + .082 * (1 - k) ** 1.5; }, R = (y, t) => .1 + y * y * 2.1 + t;
    const wall = t => (u, v, p) => { const a = u * TAU, y = rise(u) * v, r = R(y, t); p.set(Math.sin(a) * r, y, Math.cos(a) * r); };
    add(g, sheet(200, 14, wall(.006), true), mat.gold()); const inner = add(g, sheet(200, 14, wall(-.004), true), mat.gold()); inner.material = once('goldIn', () => { const m = mat.gold().clone(); m.side = THREE.BackSide; return m; });
    add(g, sheet(200, 1, (u, v, p) => { const y = rise(u) + .0015, r = R(y, v ? .006 : -.004), a = u * TAU; p.set(Math.sin(a) * r, y, Math.cos(a) * r); }, true), once('goldTwo', () => { const m = mat.gold().clone(); m.side = THREE.DoubleSide; return m; }));
    add(g, donut(.106, .0085), mat.gold(), 0, .008, 0, Math.PI / 2); add(g, donut(.1095, .0055), mat.gold(), 0, .047, 0, Math.PI / 2);
    add(g, lathe([[0, .1], [.05, .094], [.085, .07], [.098, .035], [.097, .008]]), mat.soft('#b3202e'));
    for (let i = 0; i < P; i++) { const a = (i + .5) / P * TAU, y = .14, r = R(y, .001); add(g, ball(.0165), mat.gold(), Math.sin(a) * r, y + .012, Math.cos(a) * r); const q = i / P * TAU; for (const [b, c, s] of [[a, '#e2264a', .0135], [q, '#2f7bff', .0095]]) { const o = add(g, new THREE.OctahedronGeometry(s, 1), mat.gem(c), Math.sin(b) * .1135, .028, Math.cos(b) * .1135); o.scale.set(1, 1.15, 1); o.rotation.y = b; } }
    return g;
  }).clone();
}
export function letterX() { const g = new THREE.Group(), geo = once('xgeo', () => { const p = pill(.042, .235); p.scale(1, 1, 1.05); return p; }); for (const s of [-1, 1]) add(g, geo, mat.gloss('#f0669f'), 0, .125, 0, 0, 0, s * Math.PI / 4); return g; }
export function letterO() { const g = new THREE.Group(); add(g, once('ogeo', () => donut(.093, .04)), mat.gloss('#ff9d2e'), 0, .132); return g; }
export function king(body) { const g = new THREE.Group(), k = crown(); k.scale.setScalar(.8); k.position.y = .245; k.rotation.z = .1; g.add(body, k); return g; }

// ---------- a witch hat that has been worn ----------
export function hat() {
  const g = new THREE.Group(), felt = mat.soft('#7d2a72').clone(); felt.side = THREE.DoubleSide;
  add(g, sheet(96, 14, (u, v, p) => { const a = u * TAU, r = .125 + v * .15, w = v * v; p.set(Math.sin(a) * r * 1.06, .012 + w * (.022 * Math.sin(a * 3 + .6) + .02 * Math.cos(a * 2)), Math.cos(a) * r); }, true), felt); add(g, donut(.272, .006), mat.soft('#5d1c56'), 0, .012, 0, Math.PI / 2).visible = false;
  add(g, sheet(72, 44, (u, v, p) => { const a = u * TAU, r = .136 * (1 - v) ** .82 + .004, fold = 1 + .07 * Math.sin(v * 26) * Math.exp(-((v - .56) ** 2) * 26), bend = Math.max(0, v - .42) ** 1.7; p.set(Math.sin(a) * r * fold + bend * .33, .01 + v * .36 - bend * .19, Math.cos(a) * r * fold); }, true), felt);
  add(g, sheet(72, 4, (u, v, p) => { const a = u * TAU, r = .1385 - v * .014; p.set(Math.sin(a) * r, .014 + v * .046, Math.cos(a) * r); }, true), mat.gloss('#e07a16'));
  const buckle = new THREE.Shape(); buckle.absarc(0, 0, .042, 0, TAU); const b = new THREE.Group(); b.position.set(0, .04, .137); b.rotation.x = -.24; add(b, new THREE.TorusGeometry(.032, .0065, 12, 4), mat.gold(), 0, 0, 0, 0, 0, Math.PI / 4); add(b, pill(.0045, .03), mat.gold()); g.add(b); return g;
}
export function crystal(c) { const g = new THREE.Group(), geo = (r, h) => { const q = new THREE.LatheGeometry([V2(0, -h * .62), V2(r, -h * .32), V2(r * .92, h * .22), V2(0, h * .62)], 6); return q.toNonIndexed(); }; for (const [x, y, s, r] of [[0, 0, 1, .1], [.07, -.05, .62, -.4], [-.06, -.07, .5, .45]]) { const q = geo(.042 * s, .3 * s); q.computeVertexNormals(); add(g, q, mat.gem(c), x, y, 0, 0, s * 2, r); } return g; }

// ---------- a germ with a face ----------
export function germ(c, dark, mood) {
  const g = new THREE.Group(), skin = mat.gloss(c), dir = V3(), q = new THREE.Quaternion(), up = V3(0, 1, 0);
  add(g, once('germBody', () => sheet(64, 40, (u, v, p) => { const a = u * TAU, b = v * Math.PI, r = .098 + .004 * Math.sin(a * 5) * Math.sin(b * 6); p.set(Math.sin(a) * Math.sin(b) * r, -Math.cos(b) * r, Math.cos(a) * Math.sin(b) * r); }, true)), skin);
  const spikes = [], geo = once('spike', () => lathe([[.013, 0], [.008, .02], [.007, .036], [.02, .046], [.023, .058], [.014, .069], [0, .071]], 18)), list = new THREE.InstancedMesh(geo, mat.gloss(dark), 30), m = new THREE.Matrix4(); let n = 0;
  for (let i = 0; i < 34; i++) { const y = 1 - 2 * (i + .5) / 34, r = Math.sqrt(1 - y * y), a = i * 2.4; dir.set(Math.cos(a) * r, y, Math.sin(a) * r); if (dir.z > .56 || n >= 30) continue; m.compose(dir.clone().multiplyScalar(.092), q.setFromUnitVectors(up, dir), V3(1, 1, 1)); list.setMatrixAt(n++, m); } list.count = n; list.castShadow = true; g.add(list);
  for (const s of [-1, 1]) { add(g, ball(.031), mat.gloss('#ffffff'), s * .036, .024, .077); add(g, ball(.0145), mat.gloss('#140a10'), s * .031, .021, .1); add(g, ball(.0045), mat.lit('#ffffff'), s * .031 + .005, .027, .1135); add(g, pill(.0075, .042), mat.gloss(dark), s * .037, .061, .094, 0, 0, Math.PI / 2 + s * mood); }
  const smile = add(g, donut(.03, .0062, Math.PI), mat.gloss('#2a0a12'), 0, mood < 0 ? -.056 : -.03, .092, .12, 0, mood < 0 ? 0 : Math.PI); smile.scale.y = .62; return g;
}

// ---------- football ----------
const leather = () => once('leather', () => { const t = canvasTexture(256, 256, g => { g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 8) for (let x = (y / 8 % 2) * 4; x < 256; x += 8) { g.fillStyle = '#c4c4c4'; g.beginPath(); g.arc(x + 4, y + 4, 2.7, 0, 7); g.fill(); } }); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 6); return new THREE.MeshPhysicalMaterial({ color: '#8c3d1a', roughness: .5, bumpMap: t, bumpScale: .6, clearcoat: .35, clearcoatRoughness: .4, envMapIntensity: 1.5 }); });
export function football() {
  const g = new THREE.Group(), L = .165, R = .096, r = y => R * Math.pow(Math.max(0, 1 - (y / L) ** 2), .78), pts = Array.from({ length: 41 }, (_, i) => { const y = -L + i / 40 * L * 2; return V2(Math.max(.0005, r(y)), y); }), spin = new THREE.Group(); spin.rotation.z = Math.PI / 2; g.add(spin);
  add(spin, new THREE.LatheGeometry(pts, 56), leather()); for (const s of [-1, 1]) add(spin, new THREE.LatheGeometry(Array.from({ length: 7 }, (_, i) => { const y = s * .098 + (i / 6 - .5) * .017; return V2(r(y) + .0012, y); }), 56), mat.matte('#fbf7ee'));
  const lace = mat.matte('#fffaf0'); add(spin, pipe([-.052, -.026, 0, .026, .052].map(y => [0, y, r(y) + .003]), .0042), lace); for (let i = -2; i <= 2; i++) add(spin, pill(.0042, .032), lace, 0, i * .021, r(i * .021) + .004, 0, 0, Math.PI / 2); return g;
}
export function goalpost() { const g = new THREE.Group(), y = mat.gloss('#ffcb1f'); add(g, lathe([[0, .34], [.043, .335], [.046, .3], [.046, .03], [.05, 0]], 28, false), mat.gloss('#1c3fd6')); add(g, pipe([[0, .3, 0], [0, .5, 0], [0, .56, .05], [0, .58, .07]], .016), y); add(g, pill(.015, .42), y, 0, .58, .07, 0, 0, Math.PI / 2); for (const s of [-1, 1]) add(g, pill(.012, .56), y, s * .21, .86, .07); return g; }

// ---------- sea ----------
export function palm() {
  const g = new THREE.Group(), trunk = [[0, 0, 0], [.035, .16, 0], [.05, .33, 0], [.03, .5, 0]]; add(g, lathe([[0, .052], [.08, .047], [.15, .028], [.2, .006], [.215, -.03]]), mat.matte('#ecd6a0')).scale.z = .8;
  add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(trunk.map(p => V3(...p))), 30, .019, 14), mat.matte('#9a6a3c')); for (let i = 0; i < 9; i++) { const c = new THREE.CatmullRomCurve3(trunk.map(p => V3(...p))).getPoint(.08 + i * .1); add(g, donut(.0185, .0042), mat.matte('#7c5230'), c.x, c.y, c.z, Math.PI / 2); }
  const leaf = once('leaf', () => sheet(10, 26, (u, v, p) => { const w = Math.sin(Math.min(1, v * 1.12) * Math.PI) ** .65 * .042 * (1 - .16 * Math.abs(Math.sin(v * 34))), s = (u - .5) * 2, x = v * .235; p.set(x, .055 * Math.sin(v * 2.5) - v * v * .165 - Math.abs(s) * w * .55, s * w); })), green = ['#3f9f4a', '#5fbb4f', '#2f8a43'].map(c => once('leaf' + c, () => new THREE.MeshStandardMaterial({ color: c, roughness: .55, side: THREE.DoubleSide })));
  for (let i = 0; i < 9; i++) { const o = add(g, leaf, green[i % 3], .03, .5, 0, 0, i / 9 * TAU, 0); o.scale.setScalar(.92 + (i % 3) * .1); o.rotation.z = (i % 2) * .22; } for (const [x, z] of [[.05, .03], [.01, .034], [.032, -.03]]) add(g, ball(.021), mat.gloss('#6b3f22'), x, .478, z); return g;
}
export function buoy() { const g = new THREE.Group(); add(g, lathe([[0, .1], [.03, .098], [.066, .075], [.078, .035], [.066, -.01], [.03, -.034], [0, -.04]]), mat.gloss('#e6392f')); add(g, sheet(48, 6, (u, v, p) => { const a = u * TAU, y = .022 + v * .026, r = .0788 - (v - .4) ** 2 * .012; p.set(Math.sin(a) * r, y, Math.cos(a) * r); }, true), mat.gloss('#fff8ee')); add(g, pill(.0085, .12), mat.steel(), 0, .16); add(g, ball(.019), mat.lit('#ffd94a'), 0, .238); return g; }

// ---------- street ----------
export function busSign() { const g = new THREE.Group(); add(g, pill(.012, .6), mat.steel(), 0, .32); add(g, lathe([[0, .035], [.03, .034], [.058, .02], [.062, 0]]), mat.matte('#6e7284')); add(g, plate(.2, .22, .024, .035, .006), mat.gloss('#1f6be0'), 0, .67, .012); add(g, plate(.116, .098, .008, .022, .003), mat.gloss('#ffffff'), 0, .68, .0265); add(g, plate(.09, .036, .006, .008, .002), mat.gloss('#1f6be0'), 0, .692, .0305); for (const s of [-1, 1]) { add(g, ball(.0125), mat.gloss('#ffffff'), s * .032, .632, .025).scale.z = .4; add(g, ball(.0062), mat.gloss('#1f6be0'), s * .036, .654, .0305).scale.z = .4; } return g; }
export function hydrant() { const g = new THREE.Group(), red = mat.gloss('#e4372e'), brass = mat.gold(); add(g, lathe([[0, .252], [.018, .25], [.024, .238], [.05, .222], [.058, .196], [.069, .192], [.069, .178], [.054, .174], [.052, .05], [.066, .044], [.07, .012], [.07, 0]], 48, false), red); add(g, lathe([[0, .28], [.012, .279], [.015, .27], [.014, .25]], 6, false), brass); for (const s of [-1, 1]) { add(g, lathe([[0, .034], [.02, .032], [.024, .024], [.024, 0]], 28), brass, s * .049, .132, 0, 0, 0, -s * Math.PI / 2); } add(g, lathe([[0, .03], [.027, .028], [.032, .02], [.032, 0]], 28), brass, 0, .125, .05, Math.PI / 2); return g; }
export function trafficLight() { const g = new THREE.Group(); add(g, pill(.014, .5), mat.matte('#4d4862'), 0, .27); add(g, lathe([[0, .03], [.03, .029], [.052, .016], [.055, 0]]), mat.matte('#36314a')); add(g, plate(.115, .29, .075, .03, .01), mat.gloss('#2c273d'), 0, .62); [['#ff4a3d', .7], ['#ffb52e', .62], ['#3fd87a', .54]].forEach(([c, y]) => { add(g, ball(.031), mat.lit(c), 0, y, .034).scale.z = .5; add(g, new THREE.CylinderGeometry(.038, .038, .034, 32, 1, true, -Math.PI / 2, Math.PI), once('hood', () => new THREE.MeshStandardMaterial({ color: '#1d192b', side: THREE.DoubleSide, roughness: .5 })), 0, y, .052, Math.PI / 2, Math.PI, 0); }); return g; }
export function ears(c, inner) { const g = new THREE.Group(); for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * .185, -.012, 0); e.rotation.z = -s * .26; g.add(e); const shape = lathe([[0, .175], [.024, .162], [.066, .1], [.092, .035], [.096, 0]]); add(e, shape, mat.soft(c)).scale.z = .55; const q = add(e, shape, mat.soft(inner), 0, .012, .026); q.scale.set(.62, .74, .42); } return g; }
export function hareEars() { const g = new THREE.Group(), long = lathe([[0, .34], [.03, .32], [.052, .23], [.048, .1], [.03, 0]]); for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.x = s * .075; e.rotation.set(-.06, 0, -s * (s > 0 ? .3 : .1)); g.add(e); add(e, long, mat.soft('#c94f3f')).scale.z = .55; const q = add(e, long, mat.soft('#ffb7a4'), 0, .03, .018); q.scale.set(.56, .82, .35); } return g; }

// ---------- night garden ----------
export function mushroom(c, s = 1) { const g = new THREE.Group(), k = new THREE.Group(); g.add(k); k.scale.setScalar(s); add(k, lathe([[.03, 0], [.034, .02], [.024, .07], [.026, .12]]), mat.matte('#f2dfbd')); const cap = add(k, lathe([[0, .215], [.045, .208], [.088, .172], [.108, .125], [.1, .108]]), once('cap' + c, () => new THREE.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: .5, roughness: .28, clearcoat: 1, clearcoatRoughness: .1 }))); cap.name = 'cap'; add(k, lathe([[.1, .108], [.06, .118], [.024, .122]]), mat.lit('#ffdca6')); for (const [a, h, r] of [[.3, .19, .016], [1.3, .16, .013], [-.6, .155, .017], [2.6, .175, .014], [-1.9, .165, .013], [.1, .142, .011]]) { const t = clamp((.215 - h) / .1, 0, 1), rad = .108 * Math.sin(Math.acos(1 - t) || 0); add(k, ball(r), mat.lit('#fff0cf'), Math.sin(a) * rad, h, Math.cos(a) * rad).scale.set(1, .75, 1); } return g; }
export function lantern() { const g = new THREE.Group(), iron = mat.matte('#2b201f'); add(g, pipe([[0, 0, 0], [0, .3, 0], [0, .56, 0], [.03, .62, 0], [.085, .625, 0], [.11, .59, 0]], .0095), iron); add(g, lathe([[0, .022], [.03, .02], [.045, 0]]), iron); const l = new THREE.Group(); l.position.set(.11, .475, 0); g.add(l); add(l, lathe([[0, .1], [.008, .098], [.014, .084], [.055, .058], [.06, .05]], 6, false), mat.gloss('#8f2c1c')); add(l, lathe([[.036, .052], [.043, .02], [.041, -.02], [.032, -.045]], 24), mat.lit('#ffb347')); add(l, lathe([[.042, -.043], [.04, -.056], [0, -.06]], 6, false), iron); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; add(l, pill(.0032, .092), iron, Math.sin(a) * .044, .004, Math.cos(a) * .044); } add(l, donut(.01, .0025), iron, 0, .108); return g; }

// ---------- lobby standee: the game's own character, printed and cut out of thick card ----------
export function standee(name, height) {
  const g = new THREE.Group(); g.userData.standee = true;
  loadImage(`popup/art/${name}.webp`).then(image => {
    if (!image) return; const map = canvasTexture(image.width, image.height, c => c.drawImage(image, 0, 0)), h = height, w = h * image.width / image.height, geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2, 0); g.userData.w = w; map.anisotropy = 8;
    const front = new THREE.MeshStandardMaterial({ map, alphaTest: .5, roughness: .5, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .22 }), card = new THREE.MeshStandardMaterial({ alphaMap: null, map, alphaTest: .5, color: '#7d6a55', emissive: '#4a3d30', side: THREE.DoubleSide, roughness: .9 });
    for (let i = 1; i <= 4; i++) add(g, geo, card, 0, 0, -i * .0042).castShadow = i === 4; add(g, geo, front); add(g, plate(w * .5, .02, .12, .006, .004), mat.matte('#3a2f28'), 0, .01, -.05); g.userData.ready?.();
  });
  return g;
}
