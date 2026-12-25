import { text, button, SW, SH } from '../screen.js';
import { lettering } from '../art.js';
export { text, button, SW, SH };
export const rnd = (a, b) => a + Math.random() * (b - a);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const disc = (g, x, y, r, color) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
export const box = (g, x, y, w, h, color, r = 0) => { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
// Top line of every small game: what to do on the left, the score on the right.
export function hud(g, how, score, back = 'rgba(0,0,0,.62)') { g.fillStyle = back; g.fillRect(0, 0, SW, 44); text(g, how, 26, 33, 30, '#ffffff'); text(g, score, 614, 33, 30, '#ffe08a', 'right'); }
export function hearts(g, n, x = 612, y = 66) { for (let i = 0; i < n; i++) disc(g, x - i * 24, y, 8, '#ff5a6e'); }
export function ending(g, won, line) {
  g.fillStyle = 'rgba(10,8,20,.74)'; g.fillRect(0, 0, SW, SH);
  lettering(g, won ? 'You win!' : 'Game over', 320, 186, 84, won ? '#ffd84a' : '#ffffff', '#1a0b22', 540);
  text(g, line, 320, 268, 36, '#ffffff', 'center'); button(g, 176, 346, 'A', 'Again', '#ffd84a', '#1a0b22'); button(g, 356, 346, 'B', 'Leave', '#ffffff', '#1a0b22');
}
// Small bursts shared by the games
export function sparks() {
  let list = [];
  return { add(x, y, color, n = 10, v = 190) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.3), s = rnd(.3, 1) * v; list.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: rnd(.25, .6), color }); } }, step(dt) { list = list.filter(p => (p.t -= dt) > 0); for (const p of list) { p.x += p.vx * dt; p.y += p.vy * dt; } }, draw(g) { for (const p of list) { g.fillStyle = p.color; g.fillRect(p.x - 4, p.y - 4, 8, 8); } } };
}
// Shared shell: restart on A after a short guard, so a held button never skips the result.
export function game(def) {
  let s, over = 0, since = 0; const held = {}; const fx = sparks();
  const api = { held, fx, end(won) { if (!over) { over = won ? 1 : 2; since = 0; api.sound(won ? 'win' : 'lose'); } }, sound: def.sound };
  const reset = () => { over = 0; s = def.start(api); }; reset();
  const again = () => { if (over) { if (since > .5) reset(); return true; } };
  const out = {
    over: () => !!over, state: () => ({ over, ...s }), hold(h) { Object.assign(held, h); },
    a() { if (!again()) def.a?.(s, api); }, dir(d) { if (!over) def.dir?.(s, d, api); },
    step(dt) { since += dt; fx.step(dt); if (!over) def.step(s, dt, api); },
    draw(g, t) { def.draw(g, s, t, api); if (!over) fx.draw(g); if (over) ending(g, over === 1, def.result(s, over === 1)); },
  };
  if (def.tap) out.tap = (x, y) => { if (!again()) def.tap(s, x, y, api); };
  if (def.drag) out.drag = (x, y) => { if (!over) def.drag(s, x, y, api); };
  if (def.drop) out.drop = () => def.drop(s, api);
  return out;
}
