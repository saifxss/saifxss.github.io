import { text, wrap, button, SW, SH } from '../screen.js';
import { play } from '../sound.js';

// His career as a brick breaker: four studios, four rows, newest on top.
const COLS = 6, BW = 99, BH = 30, TOP = 46, COLORS = ['#ee4b2b', '#ffc83d', '#2fb59f', '#4aa3e8'], NIGHT = '#16244a';
export function createWall(experience, email) {
  let bricks, balls, bat, lives, combo, seen, ready, over, shake, bits, held = {}, aim = null;
  const reset = () => { bricks = experience.slice(0, 4).flatMap((_, r) => Array.from({ length: COLS }, (_, c) => ({ r, c, on: true }))); balls = [{ x: 320, y: 318, vx: 0, vy: 0 }]; bat = 320; lives = 3; combo = 0; seen = -1; ready = true; over = 0; shake = 0; bits = []; aim = null; }; reset();
  const launch = () => { ready = false; balls = [{ x: bat, y: 316, vx: 95 * (Math.random() < .5 ? -1 : 1), vy: -300 }]; play('bat'); };
  const left = r => bricks.filter(b => b.r === r && b.on).length;
  return {
    over: () => !!over, state: () => ({ left: bricks.filter(b => b.on).length, lives, over, balls, bat, ready }),
    hold(h) { held = h; if (h.left || h.right) aim = null; }, dir() {},
    a() { if (over) reset(); else if (ready) launch(); },
    tap(x) { if (over) return reset(); aim = x; if (ready) launch(); }, drag(x) { aim = x; },
    step(dt) {
      const was = bat; if (aim !== null) bat += (aim - bat) * Math.min(1, dt * 16); bat += ((held.right ? 1 : 0) - (held.left ? 1 : 0)) * 520 * dt; bat = Math.max(66, Math.min(574, bat)); const push = (bat - was) / Math.max(dt, .001);
      shake = Math.max(0, shake - dt * 4); bits = bits.filter(b => (b.t -= dt) > 0); for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 700 * dt; }
      if (ready) { balls[0].x = bat; balls[0].y = 316; return; } if (over) return;
      for (let k = 0; k < 4; k++) for (const b of balls) {
        const h = dt / 4; b.x += b.vx * h; b.y += b.vy * h;
        if (b.x < 24 && b.vx < 0 || b.x > 616 && b.vx > 0) { b.vx *= -1; play('wall'); } if (b.y < 40 && b.vy < 0) { b.vy *= -1; play('wall'); }
        if (b.vy > 0 && b.y > 317 && b.y < 338 && Math.abs(b.x - bat) < 70) { const sp = Math.min(470, Math.hypot(b.vx, b.vy) * 1.02), a = (b.x - bat) / 70 * 1.0 + push * .0002; b.vx = Math.sin(a) * sp; b.vy = -Math.max(.45, Math.cos(a)) * sp; combo = 0; play('bat'); }
        for (const q of bricks) if (q.on) {
          const x = 24 + q.c * BW, y = TOP + q.r * (BH + 6); if (b.x < x - 8 || b.x > x + 100 || b.y < y - 8 || b.y > y + BH + 8) continue;
          const dx = Math.min(Math.abs(b.x - x), Math.abs(b.x - x - 92)), dy = Math.min(Math.abs(b.y - y), Math.abs(b.y - y - BH)); if (dx < dy) b.vx = Math.abs(b.vx) * (b.x < x + 46 ? -1 : 1); else b.vy = Math.abs(b.vy) * (b.y < y + BH / 2 ? -1 : 1);
          q.on = false; seen = q.r; shake = 1; play('brick', combo++); for (let i = 0; i < 9; i++) bits.push({ x: x + Math.random() * 92, y: y + 15, vx: (Math.random() - .5) * 300, vy: -Math.random() * 200, t: .6, c: COLORS[q.r] });
          if (!left(q.r)) { play('take'); if (balls.length < 4) balls.push({ x: b.x, y: b.y, vx: -b.vx || 90, vy: b.vy }); } break;
        }
      }
      balls = balls.filter(b => b.y < 350);
      if (!bricks.some(b => b.on)) { over = 1; play('win'); } else if (!balls.length) { play('lose'); if (--lives) { ready = true; balls = [{ x: bat, y: 316, vx: 0, vy: 0 }]; } else over = 2; }
    },
    draw(g, t) {
      g.fillStyle = NIGHT; g.fillRect(0, 0, SW, SH); g.save(); g.translate((Math.random() - .5) * 5 * shake, (Math.random() - .5) * 5 * shake);
      experience.slice(0, 4).forEach((e, r) => { const y = TOP + r * (BH + 6); if (left(r) < COLS) text(g, e.studio, 320, y + 25, 32, COLORS[r], 'center'); });
      for (const b of bricks) if (b.on) { g.fillStyle = COLORS[b.r]; g.fillRect(24 + b.c * BW, TOP + b.r * (BH + 6), 93, BH); }
      for (const b of bits) { g.fillStyle = b.c; g.fillRect(b.x, b.y, 7, 7); }
      if (!over) { g.fillStyle = '#ffffff'; g.fillRect(bat - 60, 328, 120, 12); for (const b of balls) { g.beginPath(); g.arc(b.x, b.y, 9, 0, 7); g.fill(); } }
      for (let i = 0; i < lives; i++) { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(606 - i * 22, 28, 6, 0, 7); g.fill(); } text(g, 'Career', 26, 34, 30, '#ffffff'); g.restore();
      const color = seen < 0 ? '#ffffff' : COLORS[seen]; g.fillStyle = '#0c1530'; g.fillRect(0, 352, SW, SH - 352); g.fillStyle = color; g.fillRect(0, 352, SW, 6);
      if (over) { text(g, over === 1 ? 'That is the whole wall.' : 'Out of balls.', 30, 398, 42, '#ffffff'); text(g, over === 1 ? 'Want me on your team? ' + email : 'The full story is written next to the machine.', 30, 428, 27, '#ffe3a1'); button(g, 48, 453, 'A', 'Again', '#ffc83d', NIGHT); }
      else if (seen < 0) { text(g, 'Break a row to see what I did there.', 30, 398, 36, '#ffffff'); if (t % 1 < .7) button(g, 48, 436, 'A', 'Launch the ball', '#ffc83d', NIGHT); }
      else { const e = experience[seen]; text(g, e.studio, 30, 388, 34, color); text(g, e.dates.replace('–', 'to').replace('Present', 'now'), 610, 388, 28, '#ffffff', 'right'); let y = 417; for (const l of wrap(g, e.highlight, 28, 580).slice(0, 2)) { text(g, l, 30, y, 28, '#ffffff'); y += 27; } if (ready && t % 1 < .7) text(g, 'Press A to launch', 320, 300, 30, '#ffffff', 'center'); }
    },
  };
}
