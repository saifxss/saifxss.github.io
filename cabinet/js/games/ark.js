import { game, hud, disc, box, text, SW, SH } from './kit.js';
import { play } from '../sound.js';
// Albert's Ark machine: a one minute idle game. Row, buy, arrive.
const GOAL = 1500;
const price = (s, k) => Math.round(k === 'crew' ? 12 * 1.5 ** s.crew : 16 * 1.6 ** s.sail);
const row = (s, { fx }) => { const n = 1 + s.sail * 2; s.coins += n; s.far += n; s.push = 1; fx.add(190, 330, '#ffffff', 5, 120); s.pops.push({ x: 210 + Math.random() * 60, y: 214, t: .7, n }); play('move'); };
const buy = (s, k) => { const p = price(s, k); if (s.coins < p) { play('no'); s.no = .3; return; } s.coins -= p; s[k]++; s[k + 'Pop'] = 1; play('take'); };
export default () => game({
  sound: play,
  start: () => ({ coins: 0, far: 0, crew: 0, sail: 0, push: 0, pops: [], no: 0, time: 0, crewPop: 0, sailPop: 0 }),
  a: row, dir(s, d) { if (d === 'left') buy(s, 'crew'); if (d === 'right') buy(s, 'sail'); },
  tap(s, x, y, api) { if (y > 372) buy(s, x < 320 ? 'crew' : 'sail'); else row(s, api); },
  step(s, dt, { end }) { s.time += dt; const n = s.crew * 2.4 * dt; s.coins += n; s.far += n; for (const k of ['push', 'crewPop', 'sailPop']) s[k] = Math.max(0, s[k] - dt * 4); s.no -= dt; s.pops = s.pops.filter(p => (p.t -= dt) > 0); if (s.far >= GOAL) end(true); },
  draw(g, s, t) {
    box(g, 0, 0, SW, SH, '#8fd6f2'); disc(g, 540, 110, 36, '#fff1a8'); for (const [x, y] of [[90, 104], [360, 84]]) for (const i of [0, 1, 2]) disc(g, x + i * 30, y - (i === 1 ? 10 : 0), 22, '#ffffff');
    const ix = 700 - s.far / GOAL * 210; disc(g, ix, 330, 78, '#5fb04a'); box(g, ix - 8, 208, 13, 70, '#8a5a33', 4); for (const a of [-1, 0, 1]) disc(g, ix + a * 26, 210 - (a ? 0 : 14), 20, '#2f8a3e');
    for (let r = 0; r < 4; r++) { g.fillStyle = ['#2aa5c9', '#1f8fb8', '#177aa3', '#0f658d'][r]; g.beginPath(); g.moveTo(0, SH); for (let x = 0; x <= SW; x += 16) g.lineTo(x, 296 + r * 26 + Math.sin(x * .022 + t * (1.4 + r * .3) + r + s.far * .05) * 7); g.lineTo(SW, SH); g.fill();
      if (r === 0) { const y = 270 + Math.sin(t * 2) * 5; g.save(); g.translate(230 + s.push * 14, y); g.rotate(Math.sin(t * 1.6) * .04 - s.push * .06);
        g.fillStyle = '#9b5a2c'; g.beginPath(); g.moveTo(-104, -6); g.lineTo(98, -6); g.quadraticCurveTo(84, 58, 40, 60); g.lineTo(-62, 60); g.quadraticCurveTo(-96, 50, -104, -6); g.fill(); box(g, -104, -14, 204, 14, '#c67c3d', 6);
        const m = 1 + s.sailPop * .15; for (let k = 0; k < Math.min(3, 1 + s.sail); k++) { const x = -46 + k * 48; box(g, x - 3, -122, 7, 112, '#6b3e1e'); g.fillStyle = '#ffdf9a'; g.beginPath(); g.moveTo(x + 4, -118); g.quadraticCurveTo(x + 50 * m, -74, x + 4, -32); g.fill(); }
        g.strokeStyle = '#ffffff'; g.lineWidth = 20; g.lineCap = 'round'; g.beginPath(); g.moveTo(74, -4); g.quadraticCurveTo(92, -14, 102, -40); g.stroke(); disc(g, 104, -42, 21, '#ffffff'); disc(g, 100, -52, 17, '#26364f'); disc(g, 105, -45, 4.5, '#111'); g.fillStyle = '#f07a2e'; g.beginPath(); g.moveTo(114, -52); g.quadraticCurveTo(152, -46, 140, -22); g.lineTo(114, -36); g.fill();
        for (let k = 0; k < Math.min(6, s.crew); k++) { disc(g, -84 + k * 26, -24 - (s.crewPop && k === s.crew - 1 ? s.crewPop * 16 : 0), 9, ['#ef6fa3', '#ffd233', '#6fd36a'][k % 3]); } g.restore(); } }
    for (const p of s.pops) text(g, `+${p.n}`, p.x, p.y - (.7 - p.t) * 70, 36, '#ffffff', 'center');
    const shop = (x, k, label, sub, arrow) => { const ok = s.coins >= price(s, k); box(g, x, 378, 290, 80, ok ? '#ffd24a' : '#0b4767', 10); const c = ok ? '#3a2406' : '#a9d3e6'; text(g, label, x + (arrow < 0 ? 52 : 20), 412, 32, c); text(g, sub, x + (arrow < 0 ? 52 : 20), 442, 26, c); text(g, String(price(s, k)), x + (arrow < 0 ? 272 : 238), 428, 38, c, 'right'); g.fillStyle = c; g.beginPath(); const ax = arrow < 0 ? x + 16 : x + 274; g.moveTo(ax, 418); g.lineTo(ax - arrow * 20, 402); g.lineTo(ax - arrow * 20, 434); g.fill(); };
    shop(22, 'crew', 'Crew', 'rows for you', -1); shop(328, 'sail', 'Sails', 'stronger strokes', 1);
    hud(g, 'Tap A to row. Stick buys help.', `${Math.floor(s.coins)} coins`); box(g, 22, 56, 596, 10, 'rgba(10,50,80,.35)', 5); box(g, 22, 56, 596 * Math.min(1, s.far / GOAL), 10, '#ffffff', 5);
  },
  result: s => `Land! It took you ${Math.round(s.time)} seconds.`,
});
