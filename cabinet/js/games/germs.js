import { game, hud, hearts, disc, box, rnd, clamp, SW, SH } from './kit.js';
import { play } from '../sound.js';
// SaniBoy machine: spray the germs before they land.
const NEED = 30, KINDS = ['#e2323c', '#7a49b8', '#3f9a4c'];
function germ(g, q, t) {
  g.save(); g.translate(q.x, q.y); g.rotate(Math.sin(t * 2 + q.k) * .25); g.strokeStyle = g.fillStyle = q.hurt > 0 ? '#fff' : q.color; g.lineWidth = q.r * .16;
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * q.r * 1.36, Math.sin(a) * q.r * 1.36); g.stroke(); g.beginPath(); g.arc(Math.cos(a) * q.r * 1.38, Math.sin(a) * q.r * 1.38, q.r * .15, 0, 7); g.fill(); }
  g.beginPath(); g.arc(0, 0, q.r, 0, 7); g.fill(); g.rotate(-Math.sin(t * 2 + q.k) * .25);
  for (const s of [-1, 1]) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(s * q.r * .36, -q.r * .08, q.r * .25, q.r * .28, 0, 0, 7); g.fill(); g.fillStyle = '#1b0b12'; g.beginPath(); g.arc(s * q.r * .3, -q.r * .02, q.r * .11, 0, 7); g.fill(); g.strokeStyle = '#1b0b12'; g.lineWidth = q.r * .13; g.beginPath(); g.moveTo(s * q.r * .68, -q.r * .54); g.lineTo(s * q.r * .12, -q.r * .3); g.stroke(); }
  g.beginPath(); g.arc(0, q.r * .62, q.r * .3, 3.5, 5.9); g.stroke(); g.restore();
}
export default () => game({
  sound: play,
  start: () => ({ x: 320, germs: [], drops: [], wait: .3, cool: 0, done: 0, lives: 3, aim: null, time: 0 }),
  drag(s, x) { s.aim = x; }, tap(s, x) { s.aim = x; }, drop(s) { s.aim = null; },
  step(s, dt, { held, fx, end }) {
    s.time += dt; if (held.left || held.right) s.aim = null; const auto = s.aim !== null;
    if (auto) s.x += (s.aim - s.x) * Math.min(1, dt * 18); s.x = clamp(s.x + ((held.right ? 1 : 0) - (held.left ? 1 : 0)) * 430 * dt, 40, 600);
    s.cool -= dt; if ((held.a || auto) && s.cool <= 0) { s.cool = .17; s.drops.push({ x: s.x + 6, y: 372 }); play('move'); }
    s.wait -= dt; if (s.wait <= 0) { const big = Math.random() < .25; s.wait = Math.max(.42, 1.15 - s.time * .016); s.germs.push({ x: rnd(60, 580), y: 20, r: big ? 32 : 21, hp: big ? 3 : 1, vy: rnd(48, 72) + s.time * 1.1, k: rnd(0, 6), sway: rnd(20, 70), color: KINDS[Math.floor(rnd(0, 3))], hurt: 0 }); }
    for (const d of s.drops) { d.y -= 620 * dt; for (const q of s.germs) if (d.y > 0 && q.hp > 0 && Math.hypot(d.x - q.x, d.y - q.y) < q.r + 13) { d.y = -99; q.hurt = .07; if (--q.hp <= 0) { s.done++; fx.add(q.x, q.y, q.color, 14); play('brick', s.done % 9); if (q.r > 30) for (const v of [-1, 1]) s.germs.push({ ...q, x: q.x + v * 24, r: 17, hp: 1, k: q.k + v, hurt: 0 }); } } }
    for (const q of s.germs) { q.hurt -= dt; q.y += q.vy * dt; q.x = clamp(q.x + Math.cos(s.time * 2 + q.k) * q.sway * dt, 30, 610); if (q.hp > 0 && q.y > 414) { q.hp = 0; s.lives--; fx.add(q.x, 410, '#ffffff', 16); play('rival'); } }
    s.germs = s.germs.filter(q => q.hp > 0); s.drops = s.drops.filter(d => d.y > 0); if (s.lives <= 0) end(false); else if (s.done >= NEED) end(true);
  },
  draw(g, s, t) {
    box(g, 0, 0, SW, SH, '#bfe6f7'); for (let i = 0; i < 4; i++) { box(g, 40 + i * 152, 76, 108, 120, '#eafaff', 6); box(g, 90 + i * 152, 76, 8, 120, '#9ed2ea'); }
    box(g, 0, 420, SW, 60, '#f6f4ea'); for (let i = 0; i < 12; i++) box(g, i * 56 + ((i % 2) ? 0 : 0), 420, 27, 60, '#d6e7ea');
    for (const q of s.germs) germ(g, q, t); for (const d of s.drops) { disc(g, d.x, d.y, 9, '#1b93e6'); disc(g, d.x - 3, d.y - 3, 3, '#fff'); }
    const x = s.x; box(g, x - 17, 384, 34, 38, '#1b63c4', 8); disc(g, x, 370, 18, '#f3c39a'); box(g, x - 19, 350, 38, 14, '#5a3420', 7); box(g, x - 15, 372, 30, 12, '#ffffff', 5); box(g, x + 10, 380, 14, 24, '#ffd233', 4); box(g, x - 15, 418, 12, 12, '#e3222b', 3); box(g, x + 3, 418, 12, 12, '#e3222b', 3);
    hud(g, 'Stick moves. Hold A to spray.', `${s.done} of ${NEED}`); hearts(g, s.lives);
  },
  result: (s, won) => won ? 'Not one germ left.' : `You cleaned ${s.done} germs.`,
});
