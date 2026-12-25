import { game, hud, hearts, disc, box, rnd, clamp, SW, SH } from './kit.js';
import { play } from '../sound.js';
// The Plooshies machine: get the red panda to the bus stop, three times.
const C = 48, TOP = 50, ROWS = 9, COLORS = ['#3fb6e8', '#f3b04a', '#ef6fa3', '#7bd16a', '#ffffff'];
const y = r => TOP + r * C - 2, ROAD = { 1: 1, 2: -1, 3: 1, 5: -1, 6: 1, 7: -1 };
const hop = (s, dx, dy) => { if (s.dead > 0) return; s.c = clamp(s.c + dx, 0, 12); s.r = clamp(s.r + dy, 0, ROWS - 1); s.jump = 1; if (dx) s.face = dx; play('move'); };
export default () => game({
  sound: play,
  start: () => ({ c: 6, r: 8, px: 6, py: 8, jump: 0, face: 1, home: 0, lives: 3, dead: 0, cars: Object.entries(ROAD).flatMap(([r, d], i) => { const v = rnd(62, 100) + i * 7, gap = rnd(215, 270); return [0, 1, 2].map(k => ({ r: +r, x: k * gap + rnd(0, 30), v: v * d, w: k % 3 === i % 3 ? 104 : 72, color: COLORS[(i + k) % 5] })); }) }),
  dir(s, d) { hop(s, d === 'left' ? -1 : d === 'right' ? 1 : 0, d === 'up' ? -1 : d === 'down' ? 1 : 0); }, a(s) { hop(s, 0, -1); },
  step(s, dt, { fx, end }) {
    s.px += (s.c - s.px) * Math.min(1, dt * 20); s.py += (s.r - s.py) * Math.min(1, dt * 20); s.jump = Math.max(0, s.jump - dt * 6);
    for (const q of s.cars) { q.x += q.v * (1 + s.home * .22) * dt; if (q.v > 0 && q.x > SW + 20) q.x = -q.w - rnd(10, 90); if (q.v < 0 && q.x < -q.w - 20) q.x = SW + rnd(10, 90); }
    if (s.dead > 0) { s.dead -= dt; if (s.dead <= 0) { if (s.lives <= 0) return end(false); s.c = s.px = 6; s.r = s.py = 8; } return; }
    const x = 8 + s.px * C + C / 2; for (const q of s.cars) if (Math.abs(q.r - s.py) < .5 && x + 14 > q.x && x - 14 < q.x + q.w) { s.dead = .7; s.lives--; fx.add(x, y(s.r) + 24, '#ff7a3a', 22); play('rival'); return; }
    if (s.r === 0) { s.home++; fx.add(x, y(0) + 24, '#ffd84a', 26, 240); play('take'); if (s.home >= 3) return end(true); s.r = 8; s.c = 6; s.px = 6; s.py = 8; }
  },
  draw(g, s, t) {
    box(g, 0, 0, SW, SH, '#8cc96f'); for (const r of [0, 4, 8]) { box(g, 0, y(r), SW, C, r ? '#e8b896' : '#a5d98a'); if (r) for (let i = 0; i < 9; i++) box(g, i * 74, y(r), 3, C, '#d39d7a'); }
    for (const r in ROAD) box(g, 0, y(+r), SW, C + 1, '#4b4658'); g.fillStyle = '#f3b04a'; for (const r of [2, 3, 6, 7]) for (let i = 0; i < 9; i++) g.fillRect(i * 76 + 14, y(r) - 2, 40, 5);
    box(g, 214, y(0) - 4, 212, 12, '#a8552f', 4); for (const x of [222, 408]) box(g, x, y(0), 10, C - 4, '#7d3d22'); box(g, 246, y(0) + 26, 148, 9, '#c9743f', 3); for (let i = 0; i < 3; i++) disc(g, 276 + i * 44, y(0) + 20, 10, i < s.home ? '#ff7a3a' : 'rgba(60,30,20,.25)');
    for (const q of s.cars) { const v = y(q.r) + 6; box(g, q.x, v, q.w, 36, q.color, 11); box(g, q.x + (q.v > 0 ? q.w - 34 : 12), v + 5, 20, 26, '#2c3550', 5); box(g, q.x + 14, v - 3, 14, 5, '#1d1a28', 2); box(g, q.x + q.w - 28, v - 3, 14, 5, '#1d1a28', 2); box(g, q.x + 14, v + 34, 14, 5, '#1d1a28', 2); box(g, q.x + q.w - 28, v + 34, 14, 5, '#1d1a28', 2); }
    if (s.dead <= 0) { const h = Math.sin(s.jump * 3.14) * 15; g.save(); g.translate(8 + s.px * C + 24, y(s.py) + 27 - h); g.scale(s.face, 1); g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(0, 15 + h, 17, 6, 0, 0, 7); g.fill(); g.strokeStyle = '#a63c18'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(-12, 8); g.quadraticCurveTo(-28, 6, -24, -12); g.stroke(); disc(g, -10, -16, 7, '#fff'); disc(g, 10, -16, 7, '#fff'); disc(g, 0, 5, 14, '#b8451d'); disc(g, 0, -5, 16, '#f0642c'); disc(g, -8, 1, 6, '#fff'); disc(g, 8, 1, 6, '#fff'); disc(g, -6, -6, 2.8, '#1d1016'); disc(g, 6, -6, 2.8, '#1d1016'); disc(g, 0, 0, 3, '#1d1016'); g.restore(); }
    hud(g, 'Hop to the bus stop with the stick.', `${s.home} of 3`); hearts(g, s.lives, 614, 464);
  },
  result: (s, won) => won ? 'The panda caught the bus.' : 'Mind the traffic.',
});
