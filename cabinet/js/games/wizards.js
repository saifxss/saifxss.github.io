import { game, hud, disc, box, rnd, SW, SH } from './kit.js';
import { play } from '../sound.js';
// Maleficus machine: knock the other wizards into the lava.
const CX = 320, CY = 262, HATS = ['#ffb52e', '#39c0a0', '#e0528c', '#6aa7ff'];
const wizard = (i) => { const a = Math.PI * .5 + i * Math.PI / 2; return { i, x: CX + Math.cos(a) * 125, y: CY + Math.sin(a) * 105, vx: 0, vy: 0, fx: 0, fy: -1, cool: rnd(1, 2), hurt: 0, hits: 0, alive: true, gx: CX, gy: CY, think: 0 }; };
const nearest = (s, w) => s.men.filter(m => m.alive && m !== w).sort((a, b) => Math.hypot(a.x - w.x, a.y - w.y) - Math.hypot(b.x - w.x, b.y - w.y))[0];
function shoot(s, w, spread) { const m = nearest(s, w); if (!m) return; const a = Math.atan2(m.y - w.y, m.x - w.x) + rnd(-spread, spread); w.fx = Math.cos(a); w.fy = Math.sin(a); s.balls.push({ x: w.x + w.fx * 24, y: w.y + w.fy * 24, vx: w.fx * 330, vy: w.fy * 330, by: w.i, t: 1.6 }); }
export default () => game({
  sound: play,
  start: () => ({ men: [0, 1, 2, 3].map(wizard), balls: [], r: 196, time: 0 }),
  a(s) { const w = s.men[0]; if (w.cool > 0) return; w.cool = .42; shoot(s, w, .03); play('button'); },
  step(s, dt, { held, fx, end }) {
    s.time += dt; s.r = Math.max(92, 196 - s.time * 2.6);
    for (const w of s.men) if (w.alive) {
      w.cool -= dt; w.hurt -= dt; let ax = 0, ay = 0;
      if (!w.i) { ax = (held.right ? 1 : 0) - (held.left ? 1 : 0); ay = (held.down ? 1 : 0) - (held.up ? 1 : 0); if (held.a && w.cool <= 0) { w.cool = .42; shoot(s, w, .03); play('button'); } }
      else { w.think -= dt; if (w.think <= 0) { w.think = rnd(.5, 1.3); const a = rnd(0, 6.3), r = rnd(0, s.r * .62); w.gx = CX + Math.cos(a) * r; w.gy = CY + Math.sin(a) * r * .84; } const dx = w.gx - w.x, dy = w.gy - w.y, d = Math.hypot(dx, dy); if (d > 8) { ax = dx / d * .62; ay = dy / d * .62; } if (w.cool <= 0 && s.time > 1.2) { w.cool = rnd(1.3, 2.5); shoot(s, w, .24); } }
      const l = Math.hypot(ax, ay); if (l > 1) { ax /= l; ay /= l; } if (l && !w.i) { w.fx = ax; w.fy = ay; }
      w.vx += (ax * 190 - w.vx) * Math.min(1, dt * (w.hurt > 0 ? 2.2 : 9)); w.vy += (ay * 190 - w.vy) * Math.min(1, dt * (w.hurt > 0 ? 2.2 : 9)); w.x += w.vx * dt; w.y += w.vy * dt;
      if (Math.hypot(w.x - CX, (w.y - CY) / .84) > s.r + 6) { w.alive = false; fx.add(w.x, w.y, '#ff8a1f', 26, 260); play(w.i ? 'take' : 'lose'); }
    }
    for (const b of s.balls) { b.t -= dt; b.x += b.vx * dt; b.y += b.vy * dt; for (const w of s.men) if (w.alive && w.i !== b.by && b.t > 0 && Math.hypot(w.x - b.x, w.y - b.y) < 27) { b.t = 0; w.hits++; w.hurt = .55; const k = (w.i ? .62 : .5) + w.hits * .2; w.vx = b.vx * k; w.vy = b.vy * k; fx.add(b.x, b.y, '#ffd24a', 12); play('brick', w.hits); } }
    s.balls = s.balls.filter(b => b.t > 0); const left = s.men.filter(w => w.alive); if (!s.men[0].alive) end(false); else if (left.length === 1) end(true);
  },
  draw(g, s, t) {
    box(g, 0, 0, SW, SH, '#8c1d0e'); for (let i = 0; i < 16; i++) disc(g, (i * 97 + 30) % SW, 60 + (i * 151) % 400, 10 + 9 * Math.sin(t * 1.6 + i), i % 2 ? '#ff7a1a' : '#d8440f');
    g.save(); g.translate(CX, CY); g.scale(1, .84); disc(g, 0, 14, s.r + 9, '#2a0d42'); disc(g, 0, 0, s.r + 8, '#a47bc4'); disc(g, 0, 0, s.r, '#6d4691'); g.strokeStyle = '#8b62ae'; g.lineWidth = 5; for (const k of [.72, .4]) { g.beginPath(); g.arc(0, 0, s.r * k, 0, 7); g.stroke(); } g.restore();
    for (const w of [...s.men].sort((a, b) => a.y - b.y)) if (w.alive) {
      g.save(); g.translate(w.x, w.y); g.fillStyle = 'rgba(20,5,30,.4)'; g.beginPath(); g.ellipse(0, 18, 21, 9, 0, 0, 7); g.fill(); if (w.hurt > .4) g.globalAlpha = .6;
      g.fillStyle = w.i ? '#3a2350' : '#5b2380'; g.beginPath(); g.moveTo(-18, 20); g.lineTo(18, 20); g.lineTo(9, -10); g.lineTo(-9, -10); g.fill(); disc(g, 0, -9, 13, '#f0b98a'); disc(g, 0, 0, 8, '#e9e2da'); disc(g, -5 + w.fx * 3, -10, 2.6, '#1b0b12'); disc(g, 5 + w.fx * 3, -10, 2.6, '#1b0b12');
      g.fillStyle = HATS[w.i]; g.beginPath(); g.ellipse(0, -18, 25, 7, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-14, -19); g.lineTo(14, -19); g.lineTo(5, -49); g.fill(); g.restore();
      if (!w.i) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(w.x - 9, w.y - 68 + Math.sin(t * 6) * 3); g.lineTo(w.x + 9, w.y - 68 + Math.sin(t * 6) * 3); g.lineTo(w.x, w.y - 56 + Math.sin(t * 6) * 3); g.fill(); }
    }
    for (const b of s.balls) { disc(g, b.x - b.vx * .03, b.y - b.vy * .03, 8, '#ff6a14'); disc(g, b.x, b.y, 11, '#ffb52e'); disc(g, b.x, b.y, 5, '#fff6d0'); }
    hud(g, 'Stick moves. A throws fire.', `${s.men.filter(w => w.alive && w.i).length} left`);
  },
  result: (s, won) => won ? 'Last wizard standing.' : 'You fell in the lava.',
});
