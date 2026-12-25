import { game, hud, disc, box, text, rnd, SW, SH } from './kit.js';
import { play } from '../sound.js';
// Shells And Tails machine: four racers, four lanes. Run while the house sleeps, freeze when it wakes.
const END = 100, WHO = [['You', '#ffffff'], ['Carrot', '#ff8b2b'], ['Shell', '#7fe0b0'], ['Tail', '#c79bff']];
export default () => game({
  sound: play,
  start: () => ({ men: WHO.map((_, i) => ({ i, x: 0, run: false, late: 0, nerve: rnd(.12, .5), out: 0 })), phase: 'sleep', left: 2.2, time: 0, place: 0 }),
  step(s, dt, { held, fx, end }) {
    s.time += dt; s.left -= dt;
    if (s.left <= 0) { if (s.phase === 'sleep') { s.phase = 'stir'; s.left = .6; play('wall'); } else if (s.phase === 'stir') { s.phase = 'awake'; s.left = rnd(.9, 1.5); play('no'); } else { s.phase = 'sleep'; s.left = rnd(1.1, 2.6); play('mark'); } for (const m of s.men) { m.late = s.phase === 'stir' ? .6 + (Math.random() < .13 ? .14 : -m.nerve) : s.phase === 'sleep' ? rnd(.1, .4) : m.late; } }
    for (const m of s.men) {
      m.out -= dt; m.late -= dt; m.run = m.out > 0 ? false : m.i ? (s.phase === 'sleep' ? m.late <= 0 : s.phase === 'stir' ? m.late > 0 : m.late > 0) : !!held.a;
      if (m.run) { if (s.phase === 'awake' ) { if (m.i || (m.warn = (m.warn || 0) + dt) > .09) { fx.add(130 + m.x * 4.4, 170 + m.i * 74, WHO[m.i][1], 16); m.x = Math.max(0, m.x - 28); m.out = 1; m.warn = 0; play(m.i ? 'wall' : 'rival'); } } else { m.warn = 0; m.x += dt * (m.i ? 8.6 + m.i * .45 : 10.4); } }
      if (m.x >= END) return end(!m.i);
    }
  },
  draw(g, s, t) {
    box(g, 0, 0, SW, SH, '#0e1b2c'); for (let i = 0; i < 30; i++) disc(g, (i * 83) % SW, 50 + (i * 29) % 80, 1.6, '#dfe9ff');
    const wake = s.phase === 'awake', stir = s.phase === 'stir', lamp = wake ? '#ff3b2f' : stir ? (t * 12 % 2 < 1 ? '#ffd84a' : '#54401a') : '#2a3b30';
    box(g, 282, 82, 76, 58, '#6b4a34', 10); g.fillStyle = '#2f6d74'; g.beginPath(); g.arc(320, 92, 66, Math.PI, 0); g.fill(); for (const [x, y] of [[286, 68], [322, 48], [352, 74]]) disc(g, x, y, 8, '#8fd0c4'); disc(g, 304, 112, 11, lamp); disc(g, 336, 112, 11, lamp); if (wake) { disc(g, 304, 112, 4, '#fff'); disc(g, 336, 112, 4, '#fff'); }
    text(g, wake ? 'Freeze!' : stir ? 'It is waking up' : 'Run!', wake ? 470 : 430, 116, wake || !stir ? 46 : 32, wake ? '#ff6a5e' : stir ? '#ffd84a' : '#8ff0a8');
    s.men.forEach((m, i) => { const y = 142 + i * 74 + 4; box(g, 0, y, SW, 70, wake ? ['#4a2730', '#43232b'][i % 2] : ['#25462f', '#1f3c2a'][i % 2]); for (let k = 0; k < 14; k++) box(g, (k * 51 + i * 17) % SW, y + 50 + k % 3 * 5, 4, 12, wake ? '#6a3a40' : '#3d6b45'); for (let k = 0; k < 6; k++) box(g, 588 + (k % 2) * 12, y + Math.floor(k / 2) * 24, 12, 24, '#ffffff'); 
      const x = 130 + m.x * 4.4, b = m.run ? Math.abs(Math.sin(t * 14 + i)) * 9 : 0, q = y + 42 - b, c = WHO[i][1]; g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x, y + 60, 18, 5, 0, 0, 7); g.fill(); if (i % 2 === 0) { box(g, x - 11, q - 38, 8, 26, c, 4); box(g, x + 3, q - 38, 8, 26, c, 4); } else { box(g, x - 3, q - 32, 6, 16, '#6fce5a', 3); box(g, x - 10, q - 28, 6, 13, '#6fce5a', 3); } disc(g, x, q, 17, c); disc(g, x + 4, q - 4, 2.8, '#111'); disc(g, x + 12, q - 4, 2.8, '#111'); box(g, x - 10 + (m.run ? Math.sin(t * 20) * 6 : 0), q + 13, 8, 9, c, 3); box(g, x + 4 - (m.run ? Math.sin(t * 20) * 6 : 0), q + 13, 8, 9, c, 3); text(g, WHO[i][0], 18, y + 44, 30, c); });
    hud(g, 'Hold A to run. Let go when it wakes.', '');
  },
  result: (s, won) => won ? 'First to the line.' : 'Someone else got there first.',
});
