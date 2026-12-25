import { game, hud, disc, box, text, rnd, SW, SH } from './kit.js';
import { play } from '../sound.js';
// Draft Fever Bowl machine: five field goals, one button.
const next = s => { s.n++; s.fly = -1; s.wind = Math.round(rnd(-3, 3.99)) || 1; s.aim = 0; s.t = rnd(0, 6); };
export default () => game({
  sound: play,
  start: () => { const s = { n: 0, good: 0, marks: [], crowd: 0 }; next(s); return s; },
  a(s) { if (s.fly >= 0) return; s.fly = 0; s.lock = s.aim; s.to = 320 + s.aim * 215 + s.wind * 24; s.hit = Math.abs(s.to - 320) < 74; play('bat'); play('button'); },
  step(s, dt, { fx, end }) {
    s.crowd = Math.max(0, s.crowd - dt); if (s.fly < 0) { s.t += dt * (1.9 + s.n * .32); s.aim = Math.sin(s.t); return; }
    const was = s.fly; s.fly += dt / 1.05; if (was < 1 && s.fly >= 1) { s.marks.push(s.hit); if (s.hit) { s.good++; s.crowd = 1; fx.add(s.to, 130, '#ffd84a', 26, 260); play('take'); } else play('no'); }
    if (s.fly > 1.75) { if (s.n >= 5) end(s.good >= 3); else next(s); }
  },
  draw(g, s, t) {
    box(g, 0, 0, SW, SH, '#16206b'); for (let i = 0; i < 150; i++) disc(g, 8 + (i % 25) * 26 + (Math.floor(i / 25) % 2) * 13, 62 + Math.floor(i / 25) * 21 + (s.crowd > 0 ? Math.sin(t * 22 + i) * 5 : 0), 7, ['#e2521d', '#f4f6ff', '#1c3fd6', '#3b57e8', '#2a45d0'][(i * i * 7 + i) % 5]);
    box(g, 0, 182, SW, 300, '#2f8f46'); g.fillStyle = '#38a352'; for (let i = 0; i < 4; i++) { const y0 = 182 + i * i * 14 + i * 26, y1 = y0 + 16 + i * 14; g.fillRect(0, y0, SW, y1 - y0); } g.strokeStyle = '#e8f6e8'; g.lineWidth = 4; for (const y of [222, 290, 388]) { g.beginPath(); g.moveTo(0, y); g.lineTo(SW, y); g.stroke(); }
    g.strokeStyle = '#ffd233'; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(320, 214); g.lineTo(320, 172); g.moveTo(246, 74); g.lineTo(246, 172); g.lineTo(394, 172); g.lineTo(394, 74); g.stroke();
    if (s.fly < 0) { g.setLineDash([12, 12]); g.lineWidth = 7; g.strokeStyle = '#ffffff'; g.beginPath(); g.moveTo(320, 372); g.lineTo(320 + s.aim * 215, 206); g.stroke(); g.setLineDash([]); g.fillStyle = '#ffffff'; const x = 320 + s.aim * 215; g.beginPath(); g.moveTo(x, 178); g.lineTo(x - 15, 208); g.lineTo(x + 15, 208); g.fill(); }
    const k = Math.max(0, Math.min(1.4, s.fly)), e = Math.min(1, k), x = 320 + (s.to - 320 || 0) * (s.fly < 0 ? 0 : e * e), y = s.fly < 0 ? 398 : 398 - 280 * Math.sin(e * 1.5708) + (k > 1 ? (k - 1) * 260 : 0), r = s.fly < 0 ? 26 : 26 - 14 * e;
    g.save(); g.translate(x, y); g.rotate(s.fly < 0 ? 0 : s.fly * 16); g.fillStyle = '#8c4220'; g.beginPath(); g.ellipse(0, 0, r * .7, r, 0, 0, 7); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(2, r * .13); g.beginPath(); g.moveTo(0, -r * .5); g.lineTo(0, r * .5); for (const q of [-.25, 0, .25]) { g.moveTo(-r * .2, r * q); g.lineTo(r * .2, r * q); } g.stroke(); g.restore();
    const w = s.wind; text(g, 'Wind', 30, 440, 30, '#ffffff'); g.fillStyle = '#ffd233'; for (let i = 0; i < Math.abs(w); i++) { const q = 108 + i * 24, d = Math.sign(w); g.beginPath(); g.moveTo(q + d * 9, 430); g.lineTo(q - d * 9, 419); g.lineTo(q - d * 9, 441); g.fill(); }
    for (let i = 0; i < 5; i++) disc(g, 500 + i * 26, 430, 9, i < s.marks.length ? (s.marks[i] ? '#ffd233' : '#0d1c66') : 'rgba(255,255,255,.45)');
    if (s.fly >= 1) text(g, s.hit ? 'Good!' : 'Wide', 320, 330, 66, '#ffffff', 'center'); hud(g, 'Press A to kick between the posts.', `Kick ${s.n} of 5`);
  },
  result: s => `${s.good} of 5 kicks were good.`,
});
