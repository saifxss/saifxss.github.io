import * as THREE from '../../vendor/three.module.min.js';
import { canvasTexture } from './art.js';
import { SKINS, HOME, ORDER } from './skins.js';

// The twist: each game comes out of its machine and takes over the hall.
// A world is a painted floor, a painted wall, light, a few props and drifting particles. Scenery only, nothing to play.
const SIZE = 4.08, WALL_H = 3.2, FLOOR_BACK = -.8;
let seed = 5; const rnd = (a = 1, b = 0) => { seed = (seed * 16807) % 2147483647; return b + (a - b) * (seed / 2147483647); };
export const brush = { rect: (...a) => rect(...a), disc: (...a) => disc(...a), poly: (...a) => poly(...a), line: (...a) => line(...a), cloud: (...a) => cloud(...a), tree: (...a) => tree(...a) };
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), back = t => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;

// ---------- painting, in metres. x = 0 is the middle of the machine ----------
const PX = 251;
export function wallPaint(draw) {
  return canvasTexture(1024, 804, (g, w, h) => { g.scale(PX, -PX); g.translate(SIZE / 2, -WALL_H); draw(g); const v = g.createLinearGradient(0, 2.1, 0, 3.2); v.addColorStop(0, 'rgba(20,8,24,0)'); v.addColorStop(1, 'rgba(20,8,24,.55)'); g.fillStyle = v; g.fillRect(-SIZE / 2, 0, SIZE, WALL_H); });
}
// on the floor y is the distance towards the viewer
export const floorPaint = draw => canvasTexture(1024, 1024, g => { g.scale(PX, PX); g.translate(SIZE / 2, -FLOOR_BACK); draw(g); });
const rect = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const fillAll = (g, c) => rect(g, c, -SIZE, -1, SIZE * 2, 6);
const disc = (g, c, x, y, r, ry = r) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, TAU); g.fill(); };
const poly = (g, c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); g.fill(); };
const line = (g, c, w, pts) => { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.stroke(); };
const fade = (g, a, b, y0, y1) => { const s = g.createLinearGradient(0, y0, 0, y1); s.addColorStop(0, a); s.addColorStop(1, b); fillAll(g, s); };
const glow = (g, c, x, y, r) => { const s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, c); s.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); disc(g, s, x, y, r); };
const words = (g, str, x, y, size, color, stretch = 1, wall = false) => { g.save(); g.translate(x, y); g.scale(size / 100, size / 100 * stretch * (wall ? -1 : 1)); g.font = '100px Bowlby'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(str, 0, 0); g.restore(); };
// a soft bumpy ridge that meets itself at both ends, so the wall repeats without a seam
const ridge = (g, c, base, amp, phase, n = 2) => { const p = [[-SIZE / 2, 0]]; for (let i = 0; i <= 80; i++) { const x = -SIZE / 2 + SIZE * i / 80, a = i / 80 * TAU; p.push([x, base + amp * (.6 * Math.sin(a * n + phase) + .4 * Math.sin(a * (n * 2 + 1) + phase * 2))]); } p.push([SIZE / 2, 0]); poly(g, c, p); };
const cloud = (g, x, y, s, c = '#ffffff') => { for (const [a, b, r] of [[-.16, 0, .09], [0, .05, .13], [.16, .01, .1], [.05, -.02, .11]]) disc(g, c, x + a * s, y + b * s, r * s); };
const tree = (g, x, y, s, dark, mid, light, trunk = '#7a4a2b') => { rect(g, trunk, x - .025 * s, y, .05 * s, .2 * s); disc(g, dark, x, y + .29 * s, .17 * s); disc(g, mid, x - .01 * s, y + .32 * s, .14 * s); disc(g, light, x - .04 * s, y + .36 * s, .075 * s); };

// ---------- modelling: coloured pieces melted into one mesh ----------
const paintMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }), brightMat = new THREE.MeshBasicMaterial({ vertexColors: true });
const part = (geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => ({ geo, color: new THREE.Color(color), m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)) });
function melt(parts, mat = paintMat) {
  const pos = [], nor = [], col = [];
  for (const { geo, color, m } of parts) { const q = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(m), p = q.attributes.position; pos.push(...p.array); nor.push(...q.attributes.normal.array); for (let i = 0; i < p.count; i++) col.push(color.r, color.g, color.b); }
  const g = new THREE.BufferGeometry(); [['position', pos], ['normal', nor], ['color', col]].forEach(([k, a]) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)));
  const mesh = new THREE.Mesh(g, mat); mesh.castShadow = mat === paintMat; return mesh;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), ball = (r, a = 18, b = 14) => new THREE.SphereGeometry(r, a, b), tube = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n), ring = (r, t, arc = TAU) => new THREE.TorusGeometry(r, t, 8, 26, arc);
const both = (...lists) => { const g = new THREE.Group(); lists.forEach(([p, m]) => g.add(melt(p, m))); return g; };

const crown = c => { const p = [part(tube(.1, .1, .05, 20), c, 0, .025)]; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; p.push(part(new THREE.ConeGeometry(.036, .1, 8), c, Math.sin(a) * .08, .09, Math.cos(a) * .08), part(ball(.018, 8, 6), '#fff3c0', Math.sin(a) * .08, .148, Math.cos(a) * .08)); } return p; };
function germ(c, dark, mood) {
  const p = [part(ball(.1), c)]; const dir = new THREE.Vector3(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), e = new THREE.Euler();
  for (let i = 0; i < 26; i++) { const y = 1 - 2 * (i + .5) / 26, r = Math.sqrt(1 - y * y), a = i * 2.4; dir.set(Math.cos(a) * r, y, Math.sin(a) * r); if (dir.z > .62) continue; e.setFromQuaternion(q.setFromUnitVectors(up, dir)); p.push(part(tube(.009, .012, .05, 6), dark, dir.x * .12, dir.y * .12, dir.z * .12, e.x, e.y, e.z), part(ball(.02, 8, 6), dark, dir.x * .148, dir.y * .148, dir.z * .148)); }
  for (const s of [-1, 1]) p.push(part(ball(.034, 14, 10), '#ffffff', s * .036, .024, .08), part(ball(.015, 8, 6), '#1b1016', s * .032, .02, .111), part(box(.056, .014, .02), dark, s * .038, .058, .098, 0, 0, s * mood));
  p.push(part(box(.075, .022, .012), '#2a0d14', 0, -.042, .09), part(box(.06, .009, .014), '#ffffff', 0, -.037, .092)); return melt(p);
}
const flameArt = () => canvasTexture(64, 128, g => { for (const [c, s] of [['rgba(255,70,10,.55)', 1], ['rgba(255,140,20,.8)', .74], ['rgba(255,225,110,1)', .44]]) { g.save(); g.translate(32, 124); g.scale(s, s); g.fillStyle = c; g.filter = 'blur(2px)'; g.beginPath(); g.moveTo(0, -116); g.bezierCurveTo(8, -78, 30, -56, 26, -24); g.bezierCurveTo(22, 2, -22, 2, -26, -24); g.bezierCurveTo(-30, -52, -6, -70, 0, -116); g.fill(); g.restore(); } });
let flameMat; const flame = s => { flameMat ||= new THREE.SpriteMaterial({ map: flameArt(), blending: THREE.AdditiveBlending, depthWrite: false }); const o = new THREE.Sprite(flameMat); o.scale.set(s * .55, s, 1); o.center.set(.5, .04); const g = new THREE.Group(); g.add(o); g.userData.flame = o; g.userData.s = s; return g; };
const mushroom = (c, s) => both([[part(tube(.022, .035, .13, 12), '#ecd3ae', 0, .065)]], [[part(new THREE.SphereGeometry(.095, 20, 10, 0, TAU, 0, Math.PI / 2), c, 0, .115, 0, 0, 0, 0, s, s * .85, s), part(ball(.016, 8, 6), '#ffe9b8', .045 * s, .17 * s, .055 * s), part(ball(.013, 8, 6), '#ffe9b8', -.03 * s, .18 * s, .05 * s), part(ball(.012, 8, 6), '#ffe9b8', .0, .155 * s, .078 * s)], brightMat]);
const bigX = c => melt([part(box(.3, .075, .075), c, 0, .15, 0, 0, 0, .785), part(box(.3, .075, .075), c, 0, .15, 0, 0, 0, -.785)]), bigO = c => melt([part(ring(.1, .038), c, 0, .14)]);
const football = () => melt([part(ball(.1, 22, 16), '#8a4320', 0, 0, 0, 0, 0, 0, 1.5, .9, .9), part(box(.11, .012, .02), '#fff', 0, .006, .087), ...[-.035, 0, .035].map(x => part(box(.01, .04, .02), '#fff', x, .006, .087)), ...[-1, 1].map(s => part(ring(.068, .008), '#fff', s * .095, 0, 0, 0, Math.PI / 2))]);

// Props: at = where it stands, by the machine. air = floats. d = seconds after the wave starts.
const prop = (o, x, y, z, move = 'stand', k = 1) => ({ o, x, y, z, move, k, ph: rnd(6.28) });
const TOP = 1.84;
export const WORLDS = {
  'the-amazing-saniboy': {
    light: ['#eaf6ff', '#8fa3b4', .85, '#ffffff', 1.05], back: '#a9cfe6', mote: { mode: 1, n: 46, size: 26, a: '#ffffff', b: '#bfe8ff', ring: 1 },
    floor: g => { fillAll(g, '#9aa5a8'); for (let x = -8; x < 8; x++) for (let y = -4; y < 14; y++) { const v = rnd(8) | 0; rect(g, Math.abs(x + .5) < 1.2 ? `rgb(${120 + v * 2},${182 + v * 2},${214 + v * 2})` : `rgb(${226 - v * 2},${223 - v * 2},${210 - v * 2})`, x * .255 + .006, y * .255 + .006, .243, .243); } for (let i = 0; i < 34; i++) { const x = rnd(2, -2), y = rnd(3, .3), c = ['#9fbf4b', '#c66a3a', '#7fa644'][i % 3]; disc(g, c, x, y, rnd(.05, .02), .02); } },
    wall: g => {
      fillAll(g, '#dfe9ee'); for (const x of [-1.53, -.51, .51, 1.53]) { rect(g, '#ffffff', x - .42, 1.05, .84, 1.35); const s = g.createLinearGradient(0, 1.1, 0, 2.4); s.addColorStop(0, '#d8f1ff'); s.addColorStop(1, '#58b2ea'); rect(g, s, x - .37, 1.1, .74, 1.25); for (let i = 0; i < 6; i++) rect(g, ['#8fc4e4', '#a9d5ee', '#79b4da'][i % 3], x - .37 + i * .123, 1.1, .115, rnd(.7, .2)); cloud(g, x + .1, 2.05, .8); rect(g, '#ffffff', x - .015, 1.05, .03, 1.35); rect(g, '#ffffff', x - .4, 1.72, .8, .025); }
      rect(g, '#2f86c5', -SIZE, .92, SIZE * 2, .06); rect(g, '#c9d8df', -SIZE, 0, SIZE * 2, .92); for (const x of [-1.53, -.51, .51, 1.53]) { rect(g, '#f6fafc', x - .13, .1, .26, .7); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) rect(g, ['#e3222b', '#ffd233', '#1b93e6', '#4cae5a'][(i * 3 + j) % 4], x - .11 + j * .055, .14 + i * .165, .045, .1 + rnd(.03)); } rect(g, '#f7fafb', -SIZE, 2.62, SIZE * 2, 1);
    },
    props: () => [prop(germ('#d8232a', '#6d0f18', -.35), .52, .16, .62, 'hop'), prop(germ('#6f8d3a', '#35461a', -.3), -.55, .15, .5, 'hop', .85), prop(germ('#efe08a', '#b59b3a', .2), -.95, 1.98, .35, 'float'), prop(germ('#5b2c7d', '#2d123f', -.4), .98, 1.9, .3, 'float'), prop(germ('#ea6a34', '#8b2f14', .1), 0, TOP + .13, .02, 'hop', .9), prop(germ('#d8232a', '#6d0f18', -.35), 1.55, .16, .6, 'hop'), prop(germ('#efe08a', '#b59b3a', .2), -1.55, .15, .7, 'hop')],
  },
  maleficus: {
    light: ['#8a5bd0', '#5a1c10', .62, '#ffb27a', .85], back: '#160722', fx: 2, own: .75, mote: { mode: 1, n: 90, size: 9, a: '#ffd36a', b: '#ff5a1c', fast: 1, add: 1 },
    floor: g => { fillAll(g, '#ff8a1c'); for (let i = 0; i < 26; i++) glow(g, 'rgba(255,214,90,.8)', rnd(2, -2), rnd(3.2, -.8), .3); for (let r = 0; r < 17; r++) for (let x = -2.04 + (r % 2) * -.2; x < 2.04;) { const w = rnd(.85, .4), v = rnd(24) | 0, gap = rnd() > .72 ? .06 : .014; rect(g, `rgb(${66 + v},${46 + v},${72 + v})`, x + gap, -.8 + r * .24 + .016, w - gap * 1.4, .21); rect(g, 'rgba(180,140,190,.18)', x + gap, -.8 + r * .24 + .016, w - gap * 1.4, .018); x += w; } },
    wall: g => {
      fade(g, '#6a2050', '#1b0a33', .2, 2.6); for (let i = 0; i < 9; i++) glow(g, 'rgba(255,90,30,.35)', -2 + i * .51, .5, .6); ridge(g, '#3a1650', 1.7, .28, 1, 3); ridge(g, '#250c38', 1.15, .3, 3, 2); glow(g, 'rgba(255,120,40,.75)', 0, .8, 1.2); ridge(g, '#160724', .55, .16, 5, 3);
      for (let i = 0; i < 17; i++) { const x = -2.04 + i * .255 + rnd(.1), l = rnd(1.0, .3), w = rnd(.15, .07); poly(g, i % 2 ? '#2a1040' : '#1a0828', [[x - w, 3.2], [x + w, 3.2], [x + w * .2, 3.0 - l], [x, 2.85 - l]]); } for (const x of [-1.53, -.51, .51, 1.53]) { glow(g, 'rgba(255,170,60,.95)', x, 1.72, .34); rect(g, '#120618', x - .02, 1.3, .04, .36); poly(g, '#ffd36a', [[x - .05, 1.66], [x + .05, 1.66], [x, 1.86]]); }
    },
    props: () => { const hat = melt([part(tube(.25, .26, .02, 28), '#8a2f78', 0, .01), part(new THREE.ConeGeometry(.15, .3, 24), '#a33a8c', 0, .17), part(new THREE.ConeGeometry(.06, .15, 14), '#a33a8c', .035, .345, 0, 0, 0, -.7), part(tube(.147, .152, .05, 24), '#e88a1e', 0, .045), part(box(.085, .075, .02), '#ffd34d', 0, .05, .145), part(box(.045, .038, .024), '#8a2f78', 0, .05, .146)]); const crystal = (c, h) => melt([part(new THREE.OctahedronGeometry(.07), c, 0, h * .5, 0, 0, .4, .1, 1, h * 7, 1), part(new THREE.OctahedronGeometry(.045), c, .08, h * .3, .02, 0, .2, -.35, 1, h * 6, 1)], brightMat);
      return [prop(hat, 0, TOP, .1, 'sway', 1.2), prop(flame(.62), .52, 0, .5, 'fire'), prop(flame(.5), -.5, 0, .55, 'fire'), prop(flame(.42), .72, 0, .85, 'fire'), prop(flame(.42), -.75, 0, .9, 'fire'), prop(flame(.6), 1.53, 0, .5, 'fire'), prop(flame(.6), -1.53, 0, .5, 'fire'), prop(crystal('#4fe08a', .3), -.95, 1.95, .2, 'float'), prop(crystal('#b06bff', .3), .95, 1.95, .2, 'float')]; },
  },
  'tikto-king': {
    light: ['#fff6da', '#8fd0bd', 1.2, '#fff2d0', 1.3], back: '#f4dfa4', mote: { mode: 2, n: 60, size: 11, a: '#ef6fa3', b: '#f3a640', square: 1 },
    floor: g => { fillAll(g, '#a8e3d3'); const s = .68; for (let X = -3; X < 3; X++) for (let Y = -2; Y < 5; Y++) { const x = X * s, y = Y * s; rect(g, (X + Y) % 2 ? '#c4efe2' : '#b2e7d8', x + .02, y + .02, s - .04, s - .04); g.globalAlpha = .75; for (const k of [1, 2]) { rect(g, '#5fb9a4', x + k * s / 3 - .006, y + .06, .012, s - .12); rect(g, '#5fb9a4', x + .06, y + k * s / 3 - .006, s - .12, .012); } g.globalAlpha = 1; for (let i = 0; i < 4; i++) { const a = x + s / 6 + (rnd(3) | 0) * s / 3, b = y + s / 6 + (rnd(3) | 0) * s / 3; rect(g, (X + Y) % 2 ? '#c4efe2' : '#b2e7d8', a - .09, b - .09, .18, .18); if (i % 2) { line(g, '#ef6fa3', .036, [[a - .055, b - .055], [a + .055, b + .055]]); line(g, '#ef6fa3', .036, [[a + .055, b - .055], [a - .055, b + .055]]); } else { g.strokeStyle = '#f39a2f'; g.lineWidth = .036; g.beginPath(); g.arc(a, b, .058, 0, TAU); g.stroke(); } } } for (let X = -3; X <= 3; X++) rect(g, '#2f8f7c', X * s - .02, -1, .04, 5); for (let Y = -2; Y < 6; Y++) rect(g, '#2f8f7c', -3, Y * s - .02, 6, .04); },
    wall: g => { fillAll(g, '#fdf0be'); for (let i = 0; i < 16; i++) rect(g, 'rgba(255,214,110,.28)', -2.04 + i * .255, .7, .128, 3); for (const x of [-1.53, .51]) { rect(g, '#b9793e', x - .36, 1.2, .72, 1.05); rect(g, '#8fdcf5', x - .3, 1.26, .6, .93); cloud(g, x, 1.6, .9); rect(g, '#b9793e', x - .015, 1.2, .03, 1); for (const s of [-1, 1]) poly(g, '#ffd23f', [[x + s * .46, 2.34], [x + s * .12, 2.34], [x + s * .3, 1.75], [x + s * .42, 1.1], [x + s * .5, 1.1]]); rect(g, '#a4642f', x - .52, 2.32, 1.04, .05); }
      for (const x of [-.51, 1.53]) { line(g, '#a4642f', .014, [[x - .2, 1.98], [x, 2.2], [x + .2, 1.98]]); rect(g, '#a4642f', x - .3, 1.42, .6, .58); rect(g, '#ffdf9c', x - .27, 1.45, .54, .52); words(g, 'X O', x, 1.71, .2, '#a4642f', 1, true); } rect(g, '#5cc4b2', -SIZE, .62, SIZE * 2, .05); rect(g, '#8ad8c8', -SIZE, 0, SIZE * 2, .62); },
    props: () => { const carton = () => melt([part(box(.24, .2, .22), '#cf9450', 0, .1), part(box(.05, .202, .222), '#e8bd7c', 0, .1), part(box(.24, .01, .12), '#b87b3b', 0, .215, .15, .7), part(box(.24, .01, .12), '#b87b3b', 0, .215, -.15, -.7)]), king = (body, c) => { const g = new THREE.Group(), k = melt(crown(c)); k.position.y = .27; g.add(body, k); return g; };
      return [prop(melt(crown('#e39200')), 0, TOP, .1, 'sway', 1.9), prop(king(bigO('#f39a2f'), '#ffc531'), .53, 0, .6, 'hop'), prop(king(bigX('#ef6fa3'), '#ffc531'), -.53, 0, .6, 'hop'), prop(carton(), 1.5, 0, .55), prop(carton(), -1.53, 0, .55), prop(bigX('#ef6fa3'), .98, 1.86, .3, 'float'), prop(bigO('#f39a2f'), -.98, 1.86, .3, 'float')]; },
  },
  'alberts-ark-idle': {
    light: ['#e6fbff', '#2b9fb0', 1.1, '#fff4d8', 1.5], back: '#7fd3ee', fx: 1, mote: { mode: 1, n: 40, size: 9, a: '#ffffff', b: '#c8fbff' },
    floor: g => { fade(g, '#1fc3cf', '#0f93b4', -.8, 3); for (let i = 0; i < 70; i++) { const x = rnd(2, -2), y = rnd(3.2, -.7), w = rnd(.2, .07); line(g, `rgba(220,255,255,${rnd(.5, .15)})`, .012, [[x - w, y], [x - w * .3, y - .02], [x + w * .4, y + .01], [x + w, y - .008]]); } },
    wall: g => { fade(g, '#d9f7ff', '#4db7e8', .7, 2.6); for (const [x, y, s] of [[-1.5, 2.1, 1.5], [.55, 2.3, 1.7], [-.45, 1.95, 1], [1.6, 1.9, 1.1]]) cloud(g, x, y, s); ridge(g, '#8fc9a8', 1.28, .14, 0, 2); ridge(g, '#5fae5c', 1.02, .12, 2, 3);
      for (const [x, y, s] of [[-1.75, .98, 1], [-1.35, 1.0, 1.25], [-.62, 1.0, 1.3], [-.42, .95, 1], [.42, .98, 1.25], [.64, 1.02, 1], [1.4, .98, 1.3], [1.72, 1, 1]]) tree(g, x, y - .1, s, '#2f7a35', '#46a043', '#7cc85a'); rect(g, '#a89d8c', -SIZE, .58, SIZE * 2, .3); for (let i = 0; i < 26; i++) rect(g, i % 2 ? '#8d8374' : '#b9ae9b', -2.04 + i * .157, .6 + (i % 3) * .08, .14, .07); rect(g, '#0f93b4', -SIZE, 0, SIZE * 2, .58); rect(g, '#d9ffff', -SIZE, .56, SIZE * 2, .03);
      poly(g, '#e9e2d2', [[1.5, 1.5], [1.56, 2.1], [1.68, 2.1], [1.74, 1.5], [1.74, 1.1], [1.5, 1.1]]); rect(g, '#d94a3a', 1.52, 1.65, .2, .14); poly(g, '#d94a3a', [[1.54, 2.1], [1.7, 2.1], [1.62, 2.28]]); },
    props: () => { const ship = melt([part(new THREE.SphereGeometry(.17, 24, 12, 0, TAU, Math.PI / 2, Math.PI / 2), '#8a4f28', 0, .14, 0, 0, 0, 0, 1.5, .8, .75), part(tube(.17, .17, .025, 26), '#c98544', 0, .14, 0, 0, 0, 0, 1.5, 1, .75), part(tube(.01, .012, .42, 8), '#5b3419', .02, .34), part(box(.2, .17, .012), '#f6efdf', .02, .4, .01), part(box(.2, .035, .014), '#d8443a', .02, .4, .012), part(box(.13, .08, .012), '#f6efdf', .02, .53, .01), part(tube(.035, .05, .2, 12), '#f7f7f2', -.26, .22, 0, 0, 0, .25), part(ball(.055), '#f7f7f2', -.29, .33), part(new THREE.ConeGeometry(.028, .1, 10), '#f39a26', -.37, .32, 0, 0, 0, 1.57), part(ball(.01, 8, 6), '#1b1016', -.315, .345, .045), part(new THREE.ConeGeometry(.06, .14, 10), '#f7f7f2', .27, .2, 0, 0, 0, -.9)]);
      const buoy = melt([part(ball(.07), '#e2453a', 0, .05), part(tube(.012, .012, .16, 8), '#fff', 0, .17), part(tube(.071, .071, .025, 20), '#fff', 0, .05), part(ball(.02, 8, 6), '#ffd233', 0, .26)]), isle = melt([part(ball(.2, 20, 12), '#e9d39a', 0, 0, 0, 0, 0, 0, 1, .3, .8), part(tube(.016, .026, .36, 8), '#8a5a30', .02, .2, 0, 0, 0, -.15), ...[0, 1, 2, 3, 4, 5].map(i => part(ball(.09, 10, 6), i % 2 ? '#3f9a45' : '#58b552', .05 + Math.cos(i * 1.05) * .085, .385, Math.sin(i * 1.05) * .085, 0, -i * 1.05, -.35, 1.1, .16, .4))]);
      return [prop(ship, .62, .0, .95, 'sail'), prop(isle, -.55, 0, .58, 'stand'), prop(buoy, -.78, 0, 1.0, 'bob'), prop(isle.clone(), 1.5, 0, .5, 'stand'), prop(buoy.clone(), -1.52, 0, .6, 'bob')]; },
  },
  'draft-fever-bowl': {
    light: ['#e9f1ff', '#3f8a3a', .95, '#ffffff', 1.7], back: '#0b1230', own: .3, mote: { mode: 2, n: 90, size: 9, a: '#e2521d', b: '#ffffff', square: 1 },
    floor: g => { for (let i = 0; i < 8; i++) rect(g, i % 2 ? '#3f9b3a' : '#358a32', -2.04 + i * .51, -1, .51, 5); for (let i = 0; i < 2600; i++) rect(g, rnd() > .5 ? 'rgba(20,70,20,.35)' : 'rgba(150,220,110,.25)', rnd(2.04, -2.04), rnd(3.28, -.8), .008, .045); for (let i = 0; i < 4; i++) rect(g, '#f7fbf4', -1.555 + i * 1.02, -1, .05, 5); for (let i = 0; i < 20; i++) for (const y of [.62, 1.45]) rect(g, '#f7fbf4', -2.04 + i * .204, y, .024, .12); [['4', '0'], ['5', '0'], ['4', '0']].forEach(([a, b], i) => { const x = -.51 + (i - 0) * 1.02; words(g, a, x - .13, 1.05, .17, '#f7fbf4', 1.7); words(g, b, x + .13, 1.05, .17, '#f7fbf4', 1.7); }); },
    wall: g => { fade(g, '#1b2a63', '#070b22', .6, 2.8); for (let r = 0; r < 26; r++) for (let i = 0; i < 92; i++) { const y = .72 + r * .055, c = ['#e2521d', '#f4f6ff', '#1c3fd6', '#8fa3e8', '#28386f', '#1c2750', '#c43f33'][rnd(7) | 0]; g.globalAlpha = .95 - r * .022; disc(g, c, -2.04 + i * .0443 + (r % 2) * .02, y, .018, .022); } g.globalAlpha = 1; rect(g, '#1c3fd6', -SIZE, .42, SIZE * 2, .3); rect(g, '#f4f6ff', -SIZE, .7, SIZE * 2, .025); for (const x of [-1.02, 0, 1.02, 2.04, -2.04]) words(g, 'DRAFT FEVER BOWL', x + .51, .56, .068, '#ffffff', 1, true); rect(g, '#2c7a2b', -SIZE, 0, SIZE * 2, .42);
      for (const x of [-1.53, -.51, .51, 1.53]) { rect(g, '#1a2348', x - .22, 2.2, .44, .2); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { glow(g, 'rgba(220,235,255,.8)', x - .16 + i * .107, 2.25 + j * .1, .12); disc(g, '#ffffff', x - .16 + i * .107, 2.25 + j * .1, .038); } glow(g, 'rgba(200,220,255,.4)', x, 2.3, .8); } },
    props: () => { const post = melt([part(tube(.022, .022, .3, 10), '#ffd233', 0, .15), part(tube(.018, .018, .32, 10), '#ffd233', 0, .3, 0, 0, 0, 1.57), part(tube(.014, .014, .5, 8), '#ffd233', -.16, .55), part(tube(.014, .014, .5, 8), '#ffd233', .16, .55)]), pylon = () => melt([part(box(.07, .26, .07), '#ff6a1c', 0, .13), part(box(.072, .04, .072), '#fff', 0, .17)]);
      return [prop(football(), 0, TOP + .11, .02, 'spin', 1.25), prop(football(), 0, 1.95, .75, 'throw'), prop(post, .52, 0, .3), prop(post.clone(), -1.52, 0, .3), prop(pylon(), -.52, 0, .62), prop(pylon(), .72, 0, .9), prop(pylon(), 1.55, 0, .6)]; },
  },
  'the-plooshies': {
    light: ['#fff0e6', '#8a7aa0', 1.1, '#ffe2bd', 1.55], back: '#a9d9f0', mote: { mode: 2, n: 46, size: 11, a: '#ffb0c0', b: '#ff8d6a' },
    floor: g => { fillAll(g, '#5a5068'); for (let i = 0; i < 900; i++) rect(g, `rgba(${rnd() > .5 ? '255,255,255' : '20,10,30'},.06)`, rnd(2, -2), rnd(3.2, .4), .02, .02); rect(g, '#efc0a0', -3, -1, 6, 1.5); for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) rect(g, ['#f3cbb0', '#ebb898', '#f7d4bc'][(i + j * 2) % 3], -2.04 + i * .51 + (j % 2) * .2, -.8 + j * .32, .49, .3); rect(g, '#e27a4c', -3, .48, 6, .07); words(g, 'BUS STOP', 0, .98, .24, '#ffb02e', 1.7); for (let i = 0; i < 4; i++) rect(g, '#ffb02e', -1.85 + i * 1.02, 1.5, .62, .075); for (let i = 0; i < 6; i++) rect(g, '#ffb02e', 1.12, .68 + i * .15, .8, .07); },
    wall: g => { fade(g, '#e9f8ff', '#69bdea', .9, 2.7); for (const [x, y, s] of [[-1.4, 2.25, 1.6], [.4, 2.1, 1.4], [1.6, 2.35, 1.2]]) cloud(g, x, y, s); ridge(g, '#a88ac8', 1.45, .16, 2, 2); ridge(g, '#8fcf6a', 1.0, .1, 0, 2); ridge(g, '#6fb84f', .76, .05, 3, 3); for (const [x, s] of [[-1.7, 1.5], [-1.36, 1.8], [-.45, 1.9], [.45, 1.6], [1.38, 1.8], [1.72, 1.4]]) tree(g, x, .66, s, '#d9607a', '#f08aa0', '#ffb9c4'); for (let i = 0; i < 60; i++) disc(g, ['#ff8d6a', '#ffd6de', '#ffffff'][i % 3], rnd(2, -2), rnd(.72, .2), .018); rect(g, '#efc0a0', -SIZE, 0, SIZE * 2, .12); },
    props: () => { const sign = melt([part(tube(.013, .013, .62, 8), '#d8dce6', 0, .31), part(box(.2, .2, .02), '#2b6fd6', 0, .66), part(box(.12, .075, .012), '#ffffff', 0, .67, .01), part(box(.1, .03, .014), '#2b6fd6', 0, .68, .011), part(ball(.013, 8, 6), '#ffffff', -.035, .625, .012), part(ball(.013, 8, 6), '#ffffff', .035, .625, .012), part(tube(.05, .055, .02, 14), '#8b8fa0', 0, .01)]), hydrant = melt([part(tube(.05, .055, .16, 16), '#e2382f', 0, .1), part(ball(.052, 16, 10), '#e2382f', 0, .18), part(tube(.07, .07, .025, 16), '#b32a24', 0, .015), part(tube(.07, .07, .02, 16), '#b32a24', 0, .17), part(tube(.024, .024, .15, 12), '#ffb02e', 0, .12, 0, 0, 0, 1.57), part(ball(.018, 8, 6), '#ffb02e', 0, .235)]);
      const lights = melt([part(tube(.014, .014, .5, 8), '#4a4560', 0, .25), part(box(.1, .26, .07), '#2f2a40', 0, .6), part(ball(.032, 12, 8), '#ff4a3d', 0, .68, .035), part(ball(.032, 12, 8), '#ffb02e', 0, .6, .035), part(ball(.032, 12, 8), '#46d47a', 0, .52, .035)]); const cone = () => melt([part(box(.15, .015, .15), '#ff7a2e', 0, .008), part(new THREE.ConeGeometry(.055, .19, 18), '#ff7a2e', 0, .105), part(tube(.026, .038, .045, 18), '#fff', 0, .1)]);
      const ears = melt([-1, 1].flatMap(s => [part(new THREE.ConeGeometry(.095, .17, 18), '#c9482a', s * .17, .07, 0, 0, 0, -s * .25, 1, 1, .5), part(new THREE.ConeGeometry(.055, .11, 14), '#fff2e2', s * .17, .055, .034, 0, 0, -s * .25, 1, 1, .4)]));
      return [prop(ears, 0, TOP, .1, 'sway', 1.25), prop(sign, .53, 0, .42), prop(hydrant, -.53, 0, .42), prop(cone(), .74, 0, .9), prop(cone(), -.8, 0, .95), prop(lights, -1.53, 0, .4), prop(sign.clone(), 1.55, 0, .4)]; },
  },
  'shells-and-tails': {
    light: ['#5a7fb8', '#3a2412', .62, '#ffb77a', .55], back: '#060d18', own: .8, mote: { mode: 3, n: 80, size: 13, a: '#ffe07a', b: '#9dff8a', add: 1 },
    floor: g => { fade(g, '#16301f', '#21401f', -.8, 2); for (let i = 0; i < 9; i++) disc(g, '#5a2a1c', rnd(.4, -.4) + Math.sin(i) * .15, .5 + i * .32, rnd(.24, .15), .09); for (let i = 0; i < 4200; i++) { const x = rnd(2.04, -2.04), y = rnd(3.28, -.8); line(g, ['#3f6a2a', '#5a8a34', '#2b4f24', '#86802f'][i & 3], .008, [[x, y], [x + rnd(.03, -.03), y - rnd(.1, .04)]]); } for (const [x, y] of [[-.55, .6], [.55, .6], [-1.55, .7], [1.55, .7]]) glow(g, 'rgba(255,130,40,.5)', x, y, .55); },
    wall: g => { fade(g, '#1b3550', '#070d1c', .5, 2.4); for (let i = 0; i < 90; i++) disc(g, `rgba(200,225,255,${rnd(.9, .2)})`, rnd(2, -2), rnd(3.1, 1.5), rnd(.009, .003)); disc(g, '#f7ecc8', 1.55, 2.25, .15); glow(g, 'rgba(247,236,200,.35)', 1.55, 2.25, .5); ridge(g, '#10253a', 1.35, .25, 1, 2); ridge(g, '#0b1a28', .95, .16, 4, 3);
      for (const [x, s] of [[-.52, 1], [1.53, 1.1]]) { glow(g, 'rgba(255,150,50,.5)', x, .95, .55); rect(g, '#2b1c22', x - .15 * s, .4, .3 * s, .62 * s); g.fillStyle = '#23506a'; g.beginPath(); g.ellipse(x, .98 * s, .34 * s, .34 * s, 0, 0, Math.PI); g.fill(); for (const [a, b] of [[-.18, .1], [.02, .2], [.17, .08]]) disc(g, '#3f7f9a', x + a * s, .98 * s + b * s, .04 * s); rect(g, '#ffb02e', x - .06 * s, .62, .12 * s, .2); disc(g, '#ffb02e', x, .82, .06 * s); rect(g, '#2b1c22', x - .006, .62, .012, .26); }
      for (const x of [-1.53, .51]) { line(g, '#1a0f14', .03, [[x, .3], [x, 1.7], [x + .16, 1.76]]); glow(g, 'rgba(255,140,40,.8)', x + .16, 1.56, .34); poly(g, '#c9482a', [[x + .04, 1.62], [x + .28, 1.62], [x + .16, 1.75]]); rect(g, '#ffc25a', x + .08, 1.46, .16, .16); } ridge(g, '#0a1710', .42, .05, 0, 5); },
    props: () => { const lantern = () => both([[part(tube(.008, .008, .5, 6), '#2a1a18', 0, .25), part(new THREE.ConeGeometry(.085, .08, 6), '#7a2c1c', 0, .56), part(box(.1, .012, .1), '#2a1a18', 0, .4)]], [[part(box(.07, .1, .07), '#ffb648', 0, .46)], brightMat]);
      const hare = melt([-1, 1].flatMap(s => [part(ball(.05, 14, 10), '#f6b9b0', s * .075, .15, 0, 0, 0, -s * .14, 1, 3.1, .6), part(ball(.03, 12, 8), '#e8776f', s * .075, .155, .024, 0, 0, -s * .14, .9, 3.6, .4)]));
      return [prop(hare, 0, TOP, .05, 'sway'), prop(mushroom('#e8402a', 1.15), .52, 0, .58, 'sway'), prop(mushroom('#ff7a3a', .8), .7, 0, .78, 'sway'), prop(lantern(), -.52, 0, .5, 'sway'), prop(mushroom('#e8402a', .9), -.72, 0, .85, 'sway'), prop(lantern(), 1.53, 0, .5, 'sway'), prop(mushroom('#ff7a3a', 1.3), -1.53, 0, .6, 'sway')]; },
  },
};
// colours of the hall itself, the state every world returns to
const HALL = { light: ['#ffe2bd', '#5a2c40', .72, '#ffe9cc', 1.45], back: '#2a0f1f', mote: null };

// ---------- the wave: both surfaces mix two pictures along a growing circle ----------
function surface(mat, isWall, home, homeSize, homeShift) {
  const u = { mapA: { value: home }, mapB: { value: home }, boxA: { value: new THREE.Vector4(...homeSize, homeShift, 0) }, boxB: { value: new THREE.Vector4(...homeSize, homeShift, 0) }, fxA: { value: 0 }, fxB: { value: 0 }, ownA: { value: .12 }, ownB: { value: .12 } }; mat.map = home; mat.customProgramCacheKey = () => isWall ? 'wall' : 'floor'; // same source text, two programs
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, wave);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vAt; uniform sampler2D mapA,mapB; uniform vec4 boxA,boxB; uniform float fxA,fxB,ownA,ownB,reach,time; uniform vec2 heart; uniform vec3 rim;
      vec3 look(sampler2D m,vec4 b,float fx){
        vec2 p=${isWall ? 'vAt.xy' : 'vec2(vAt.x,vAt.z)'}; vec2 q=p;
        if(fx>.5&&fx<1.5&&${isWall ? 'p.y<.57' : 'true'}) q+=vec2(sin(p.y*9.+time*1.6),cos(p.x*7.+time*1.3))*.018;
        vec2 uv=vec2((q.x-b.z)/b.x+.5,${isWall ? 'q.y/b.y' : '1.-(q.y+.8)/b.y'}); vec3 c=texture2D(m,uv).rgb;
        ${isWall ? '' : `if(fx>.5&&fx<1.5){ vec2 w=p*5.; float k=0.; for(int i=0;i<3;i++){ w+=vec2(sin(w.y*1.3+time*.9),cos(w.x*1.4-time*.7)); k+=abs(sin(w.x+w.y)); } c+=vec3(.55,.75,.7)*pow(1.-k/3.,5.)*1.6; }
        if(fx>1.5){ float hot=smoothstep(.35,.8,c.r)*step(c.b,.25); c*=1.+hot*(.55+.35*sin(time*2.+p.x*4.+p.y*3.)); }`}
        return c; }`)
      .replace('#include <map_fragment>', `vec2 away=${isWall ? 'vec2(vAt.x-heart.x,(vAt.y-1.)*.8)' : 'vec2(vAt.x-heart.x,vAt.z-heart.y)'}; float far=length(away)${isWall ? '+.7' : ''}+.07*sin(atan(away.y,away.x)*9.+time*3.);
        float told=smoothstep(reach-.05,reach+.05,far); vec3 mixed=told<=0.?look(mapB,boxB,fxB):told>=1.?look(mapA,boxA,fxA):mix(look(mapB,boxB,fxB),look(mapA,boxA,fxA),told); diffuseColor.rgb*=mixed; float edge=exp(-abs(far-reach)*9.)*step(.02,reach)*step(reach,7.);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=rim*edge*1.5+mixed*mix(ownB,ownA,told);');
  };
  return { u, set(k, map, size, shift, fx, own = .12) { u['own' + k].value = own; u['map' + k].value = map; u['box' + k].value.set(...size, shift, 0); u['fx' + k].value = fx; }, home: [home, homeSize, homeShift, 0] };
}
export const wave = { reach: { value: 9 }, time: { value: 0 }, heart: { value: new THREE.Vector2(0, .3) }, rim: { value: new THREE.Color('#fff') } };

export function dust(scene) {
  const n = 90, geo = new THREE.BufferGeometry(), s = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) s[i] = rnd(); geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute('seed', new THREE.BufferAttribute(s, 4));
  const u = { time: wave.time, mode: { value: 1 }, fast: { value: 0 }, size: { value: 10 }, look: { value: 0 }, add: { value: 0 }, show: { value: 0 }, near: { value: 1 }, px: { value: 1 }, a: { value: new THREE.Color() }, b: { value: new THREE.Color() } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec4 seed; uniform float time,mode,fast,size,px,near; varying vec4 s; varying float a;
      void main(){ s=seed; float sp=(.09+.1*seed.w)*(1.+fast*1.6), l=fract(seed.y+time*sp*(mode>2.5?.35:1.)); vec3 p=vec3((seed.x-.5)*4.6,0.,mix(-.55,1.7,seed.z));
      p.y=mode<1.5?l*2.6:mode<2.5?2.7-l*2.7:.25+seed.y*1.9; p.x+=sin(time*(.6+seed.w)+seed.x*40.)*(mode>2.5?.28:.09); if(mode>2.5)p.y+=sin(time*.7+seed.z*30.)*.16;
      a=mode>2.5?.35+.65*pow(.5+.5*sin(time*(1.4+seed.w*2.)+seed.x*50.),2.):smoothstep(0.,.12,l)*smoothstep(1.,.8,l); if(near<.5)a*=smoothstep(1.,.5,p.z);
      vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=size*(.5+seed.w)*px/-v.z; }`,
    fragmentShader: `uniform vec3 a_,b_; uniform float look,add,show,time; varying vec4 s; varying float a;
      void main(){ vec2 p=gl_PointCoord*2.-1.; float r=length(p),m; if(look>1.5){ float c=cos(time*2.+s.x*30.),q=sin(time*2.+s.x*30.); p=mat2(c,-q,q,c)*p; m=step(abs(p.x),.62)*step(abs(p.y),.32+.3*abs(sin(time*3.+s.z*20.))); } else if(look>.5) m=smoothstep(1.,.93,r)*(.12+.75*smoothstep(.72,.95,r)+smoothstep(.24,.12,length(p-vec2(-.38,-.4)))); else m=add>.5?pow(max(0.,1.-r),1.6)*1.7:smoothstep(1.,.75,r);
      m=clamp(m,0.,1.)*a*show; vec3 c=mix(a_,b_,s.w); gl_FragColor=vec4(c*m,m*(1.-add)); #include <colorspace_fragment>
 }` });
  mat.fragmentShader = mat.fragmentShader.replace(' #include', '\n#include'); mat.uniforms.a_ = u.a; mat.uniforms.b_ = u.b;
  const points = new THREE.Points(geo, mat); points.frustumCulled = false; points.renderOrder = 5; points.visible = false; scene.add(points); return { points, u, n };
}

export function buildWorlds(scene, hall) {
  const floor = surface(hall.floor.material, false, hall.floor.material.map, [hall.tile, hall.tile], 0), wall = surface(hall.wall.material, true, hall.wall.material.map, [hall.gap, WALL_H], 0), motes = dust(scene);
  for (const m of [hall.floor.material.map, hall.wall.material.map]) { m.repeat.set(1, 1); m.offset.set(0, 0); }
  const made = {}, col = new THREE.Color(), live = new Set(); let now = HOME, nowX = 0, want = null, age = 9, soft = 0;
  const light = { sky: new THREE.Color(HALL.light[0]), ground: new THREE.Color(HALL.light[1]), hemi: HALL.light[2], sun: new THREE.Color(HALL.light[3]), key: HALL.light[4], back: new THREE.Color(HALL.back) };
  function make(slug) {
    if (slug === HOME || made[slug]) return made[slug]; const w = WORLDS[slug], root = new THREE.Group(); root.visible = false; scene.add(root);
    const f = floorPaint(w.floor), a = wallPaint(w.wall); f.wrapS = f.wrapT = a.wrapS = THREE.RepeatWrapping;
    const props = w.props(); for (const p of props) { root.add(p.o); p.o.visible = false; p.s = 0; }
    return made[slug] = { slug, w, root, props, floor: f, wall: a, out: true, t: 0 };
  }
  const face = (k, slug, x) => { const m = made[slug]; if (slug === HOME) { floor.set(k, ...floor.home); wall.set(k, ...wall.home); } else { floor.set(k, m.floor, [SIZE, SIZE], x, m.w.fx || 0, m.w.own && .3); wall.set(k, m.wall, [SIZE, WALL_H], x, m.w.fx === 1 ? 1 : 0, m.w.own); } };
  function turn(slug, x, instant) {
    make(slug); face('A', now, nowX); face('B', slug, x); if (made[now] && now !== slug) made[now].out = true;
    now = slug; nowX = x; age = instant ? 9 : 0; wave.heart.value.x = x; wave.rim.value.set(SKINS[slug].trim); wave.reach.value = instant ? 9 : 0;
    const m = made[slug]; if (m) { m.out = false; m.t = instant ? 9 : 0; m.root.position.x = x; m.root.visible = true; live.add(m); if (instant) m.props.forEach(p => { p.s = 1; }); }
  }
  return {
    make, all: ORDER.filter(s => s !== HOME), pictures: slug => [made[slug].floor, made[slug].wall], get now() { return now; },
    // ask for a world. While a wave is running the newest wish waits for it.
    go(slug, x, instant) { if (slug === now && Math.abs(x - nowX) < .01) { want = null; return false; } if (age < .55 && !instant) { want = [slug, x]; return false; } want = null; turn(slug, x, instant); return true; },
    step(dt, t, near, px) {
      wave.time.value = t; age += dt; if (want && age >= .55) { const w = want; want = null; turn(...w); } if (age < 3) wave.reach.value = age * 1.1 + age * age * 3.6; else wave.reach.value = 9;
      const w = WORLDS[now] || HALL, k = 1 - Math.exp(-dt * 4.5), L = w.light; light.sky.lerp(col.set(L[0]), k); light.ground.lerp(col.set(L[1]), k); light.hemi += (L[2] - light.hemi) * k; light.sun.lerp(col.set(L[3]), k); light.key += (L[4] - light.key) * k; light.back.lerp(col.set(w.back), k);
      hall.warm.color.copy(light.sky); hall.warm.groundColor.copy(light.ground); hall.warm.intensity = light.hemi; hall.key.color.copy(light.sun); hall.key.intensity = light.key; scene.background.copy(light.back);
      const own = now === HOME ? 0 : 1; soft += (own - soft) * k; hall.lamps.position.y = soft * 1.1; hall.skirting.position.y = .05 - soft * .12;
      // particles belong to one world at a time: fade out, change, fade in
      const m = w.mote, u = motes.u; u.px.value = px; u.near.value += ((near ? 0 : 1) - u.near.value) * k;
      if (motes.of !== now) { u.show.value -= dt * 4; if (u.show.value <= 0) { motes.of = now; u.show.value = 0; if (m) { u.mode.value = m.mode; u.fast.value = m.fast || 0; u.size.value = m.size; u.look.value = m.ring ? 1 : m.square ? 2 : 0; u.add.value = m.add || 0; u.a.value.set(m.a); u.b.value.set(m.b); motes.points.geometry.setDrawRange(0, m.n); } } } else if (m) u.show.value = Math.min(1, u.show.value + dt * 1.6); motes.points.visible = u.show.value > 0 && !!motes.of; motes.points.position.x = nowX;
      let moving = age < 1.6;
      for (const m of live) {
        m.t += dt; let any = false;
        m.props.forEach((p, i) => {
          const o = p.o, wait = .12 + i * .07; if (m.out) p.s = Math.max(0, p.s - dt * 4); else if (m.t > wait) p.s = Math.min(1, p.s + dt * 1.7);
          const hide = near && p.z > .3 ? 0 : 1; p.h = (p.h ?? 1) + (hide - (p.h ?? 1)) * Math.min(1, dt * 9); o.visible = p.s > .001 && p.h > .02; if (!o.visible) return; any = true;
          // out of the glass and over to its place
          const e = 1 - (1 - p.s) ** 3, arc = m.out ? 0 : Math.sin(e * Math.PI) * .32, q = m.out ? 1 : e, size = (m.out ? p.s : back(p.s)) * p.k * p.h, a = t + p.ph; let x = p.x * q, y = 1.22 + (p.y - 1.22) * q + arc, z = .3 + (p.z - .3) * q + arc * .5, sx = 1, sy = 1;
          o.rotation.set(0, 0, 0);
          if (p.move === 'hop') { const h = Math.abs(Math.sin(a * 2.6)); y += h * .09; sy = .9 + h * .16; sx = 1.06 - h * .09; o.rotation.y = Math.sin(a * .8) * .35; o.rotation.z = Math.sin(a * 2.6) * .07; }
          else if (p.move === 'float') { y += Math.sin(a * 1.3) * .06; o.rotation.set(Math.sin(a * .9) * .2, Math.sin(a * .7) * .5, Math.sin(a) * .15); }
          else if (p.move === 'sway') { o.rotation.z = Math.sin(a * 1.7) * .05; }
          else if (p.move === 'bob') { y += Math.sin(a * 1.9) * .02; o.rotation.set(Math.sin(a * 1.5) * .14, 0, Math.cos(a * 1.8) * .16); }
          else if (p.move === 'sail') { x += Math.sin(a * .35) * .22; z += Math.cos(a * .35) * .06; y += Math.sin(a * 1.7) * .02 - .02; o.rotation.set(Math.sin(a * 1.4) * .07, Math.cos(a * .35) > 0 ? .25 : .25, Math.cos(a * 1.7) * .08); }
          else if (p.move === 'spin') { o.rotation.set(.15, a * 1.1, .2); }
          else if (p.move === 'throw') { const r = (a * .32) % 1; x = -2.6 + r * 5.2; y = 1.7 + Math.sin(r * Math.PI) * .42; o.rotation.set(a * 9, 0, .5 - r); }
          else if (p.move === 'fire') { const f = o.userData.flame, s = o.userData.s; f.scale.set(s * (.55 + .06 * Math.sin(a * 9)), s * (1 + .16 * Math.sin(a * 11) + .1 * Math.sin(a * 17)), 1); }
          o.position.set(x, y, z); o.scale.set(size * sx, size * sy, size * sx); if (p.move === 'stand' && p.s < 1) moving = true;
        });
        if (m.out && !any) { m.root.visible = false; live.delete(m); }
      }
      return moving;
    },
  };
}
