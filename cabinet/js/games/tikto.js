import { text, wrap, button, SW, SH } from '../screen.js';
import { play } from '../sound.js';

// Ultimate tic-tac-toe against minimax with alpha-beta pruning,
// the same technique Saif used for Tikto King, rebuilt small for the browser.
const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]], WEIGHT = [3,2,3,2,4,2,3,2,3];
const X = 1, O = 2, DRAW = 3, YOU = '#d7327d', CPU = '#0d7d6c', INK = '#4a2340', PAPER = '#4a2340', TEXT = '#fff0cc';
export const winner = b => { for (const [a, c, d] of LINES) if (b[a] && b[a] !== DRAW && b[a] === b[c] && b[a] === b[d]) return b[a]; return 0; };
export const fresh = () => ({ mini: Array.from({ length: 9 }, () => Array(9).fill(0)), meta: Array(9).fill(0), active: -1, turn: X });
export function legal(s) {
  const out = []; for (let b = 0; b < 9; b++) if (!s.meta[b] && (s.active < 0 || s.active === b)) for (let c = 0; c < 9; c++) if (!s.mini[b][c]) out.push([b, c]); return out;
}
export function apply(s, [b, c]) {
  const mini = s.mini.slice(); mini[b] = mini[b].slice(); mini[b][c] = s.turn; const meta = s.meta.slice();
  meta[b] = winner(mini[b]) || (mini[b].every(Boolean) ? DRAW : 0);
  return { mini, meta, active: meta[c] ? -1 : c, turn: s.turn === X ? O : X };
}
const lineScore = (p, q, r) => { let f = 0, e = 0; for (const v of [p, q, r]) { if (v === O) f++; else if (v) e += v === X ? 1 : 9; } return e >= 9 ? 0 : f && !e ? (f === 2 ? 12 : 1) : e && !f ? (e === 2 ? -12 : -1) : 0; };
function score(s) {
  let n = 0; for (let i = 0; i < 9; i++) n += s.meta[i] === O ? WEIGHT[i] * 30 : s.meta[i] === X ? -WEIGHT[i] * 30 : 0;
  for (const [a, b, c] of LINES) n += lineScore(s.meta[a], s.meta[b], s.meta[c]) * 6;
  for (let b = 0; b < 9; b++) if (!s.meta[b]) { const m = s.mini[b]; n += m[4] === O ? 2 : m[4] === X ? -2 : 0; for (const [a, c, d] of LINES) n += lineScore(m[a], m[c], m[d]); }
  return n;
}
export function search(s, depth, alpha = -1e9, beta = 1e9, stats = { n: 0 }) {
  stats.n++; const w = winner(s.meta); if (w) return { v: w === O ? 1e5 + depth : -1e5 - depth, stats };
  const moves = legal(s); if (!moves.length || !depth) return { v: moves.length ? score(s) : 0, stats };
  moves.sort((a, b) => WEIGHT[b[1]] + WEIGHT[b[0]] - WEIGHT[a[1]] - WEIGHT[a[0]]);
  const max = s.turn === O; let best = max ? -1e9 : 1e9, move = moves[0];
  for (const m of moves) { const { v } = search(apply(s, m), depth - 1, alpha, beta, stats); if (max ? v > best : v < best) { best = v; move = m; } if (max) alpha = Math.max(alpha, v); else beta = Math.min(beta, v); if (beta <= alpha) break; }
  return { v: best, move, stats };
}

const BX = 22, BY = 22, MINI = 141, GAP = 7, CELL = 43;
const cellXY = (b, c) => [BX + (b % 3) * (MINI + GAP) + 6 + (c % 3) * CELL, BY + Math.floor(b / 3) * (MINI + GAP) + 6 + Math.floor(c / 3) * CELL];
export function createTikto() {
  let s = fresh(), cur = [4, 4], level = 1, wait = 0, over = 0, looked = 0, last = null, line = '';
  const reset = () => { s = fresh(); cur = [4, 4]; over = 0; wait = 0; last = null; looked = 0; line = 'You start. Take any square.'; }; reset();
  const finish = () => { const w = winner(s.meta); if (!w && legal(s).length) return false; over = w || DRAW; if (over === X) { play('win'); level = Math.min(3, level + 1); } else play('lose'); return true; };
  const put = m => { const before = s.meta[m[0]]; s = apply(s, m); last = m; if (s.meta[m[0]] !== before && s.meta[m[0]] !== DRAW) play('take'); };
  const snap = () => { const l = legal(s); if (l.length && !l.some(([b, c]) => b === cur[0] && c === cur[1])) { const [x, y] = cellXY(...cur); cur = l.reduce((p, q) => { const d = m => { const [u, v] = cellXY(...m); return Math.hypot(u - x, v - y); }; return d(q) < d(p) ? q : p; }); } };
  const you = m => {
    if (over || wait || !legal(s).some(([b, c]) => b === m[0] && c === m[1])) { play('no'); if (!over && !wait) line = s.active < 0 ? 'That square is taken.' : 'Play inside the lit board.'; return; }
    cur = m; play('mark'); put(m); line = ''; if (!finish()) wait = .55;
  };
  return {
    hold() {}, over: () => !!over, state: () => ({ s, over, level, looked }),
    dir(d) {
      if (over || wait) return; const [x, y] = cellXY(...cur), v = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[d]; let best = null, bd = 1e9;
      for (const m of legal(s)) { const [u, w] = cellXY(...m), along = (u - x) * v[0] + (w - y) * v[1], off = Math.abs((u - x) * v[1]) + Math.abs((w - y) * v[0]); if (along > 4 && along + off * 2.4 < bd) { bd = along + off * 2.4; best = m; } }
      if (best) { cur = best; play('move'); }
    },
    a() { if (over) reset(); else you(cur); },
    tap(x, y) { if (over) return reset(); let best = null, bd = 40; for (let b = 0; b < 9; b++) for (let c = 0; c < 9; c++) { const [u, v] = cellXY(b, c), d = Math.hypot(u + CELL / 2 - x, v + CELL / 2 - y); if (d < bd) { bd = d; best = [b, c]; } } if (best) you(best); },
    step(dt) {
      if (!wait) return; wait -= dt; if (wait > 0) return; wait = 0;
      const { move, stats } = search(s, [2, 3, 5][level - 1]); looked = stats.n; play('rival'); put(move);
      if (!finish()) { snap(); line = s.active < 0 ? 'Free move. Any open board.' : 'Play inside the lit board.'; }
    },
    draw(g, t) {
      g.fillStyle = PAPER; g.fillRect(0, 0, SW, SH);
      const mark = (v, x, y, r, w) => { g.lineWidth = w; g.lineCap = 'round'; g.strokeStyle = v === X ? YOU : CPU; g.beginPath(); if (v === X) { g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); } else g.arc(x, y, r * 1.1, 0, 7); g.stroke(); };
      for (let b = 0; b < 9; b++) {
        const x = BX + (b % 3) * (MINI + GAP), y = BY + Math.floor(b / 3) * (MINI + GAP), open = !over && s.turn === X && !s.meta[b] && (s.active < 0 || s.active === b), won = s.meta[b];
        g.fillStyle = won === X ? '#ffb9d6' : won === O ? '#a9e3d5' : won ? '#dccfae' : open ? '#ffb800' : '#8d6a83'; g.fillRect(x, y, MINI, MINI);
        for (let c = 0; c < 9; c++) { const [u, v] = cellXY(b, c); if (!won) { g.fillStyle = open ? '#fffaf0' : '#cbb5bd'; g.fillRect(u + 1.5, v + 1.5, CELL - 3, CELL - 3); } const m = s.mini[b][c]; if (m && !won) mark(m, u + CELL / 2, v + CELL / 2, 9, 6); if (last && last[0] === b && last[1] === c && !won) { g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(u + 4, v + 4, CELL - 8, CELL - 8); } }
        if (won === X || won === O) mark(won, x + MINI / 2, y + MINI / 2, 38, 17);
      }
      if (!over && !wait) { const [u, v] = cellXY(...cur), p = 2 + Math.sin(t * 7) * 1.5; g.strokeStyle = YOU; g.lineWidth = 5; g.strokeRect(u - p + 2, v - p + 2, CELL + p * 2 - 4, CELL + p * 2 - 4); }
      const x = 480; text(g, 'You', x, 56, 36, '#ff9cc8'); text(g, 'CPU', x, 94, 36, '#7fe6d0'); g.fillStyle = TEXT; g.fillRect(x + 104, 28, 34, 34); g.fillRect(x + 104, 66, 34, 34); mark(X, x + 121, 45, 9, 6); mark(O, x + 121, 83, 9, 6);
      text(g, `Level ${level} of 3`, x, 134, 28, TEXT);
      const say = over === X ? (level === 3 ? 'You beat it. The next one thinks deeper.' : 'You win. Next level is harder.') : over === O ? 'The CPU wins this one.' : over ? 'A draw.' : wait ? 'Thinking...' : line;
      let y = 178; for (const l of wrap(g, say, 28, 144)) { text(g, l, x, y, 28, TEXT); y += 27; }
      y = 316; if (looked) for (const l of wrap(g, `It checked ${looked.toLocaleString('en')} positions.`, 24, 144)) { text(g, l, x, y, 24, '#7fe6d0'); y += 23; }
      if (over) { button(g, x + 18, 425, 'A', 'Again', '#ffd257', INK); }
      else { y = 400; for (const l of wrap(g, 'Win three boards in a row.', 24, 144)) { text(g, l, x, y, 24, TEXT); y += 23; } }
    },
  };
}
