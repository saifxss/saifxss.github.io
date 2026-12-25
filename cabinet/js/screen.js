import { cover, loadImage, lettering } from './art.js';
import { SKINS, HOME } from './skins.js';

// Everything the tube shows, drawn at 640 x 480.
export const SW = 640, SH = 480;
export const text = (g, str, x, y, size, color, align = 'left') => { g.font = `${size}px Jersey`; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillStyle = color; g.fillText(str, x, y); };
export function wrap(g, str, size, width) {
  g.font = `${size}px Jersey`; const lines = []; let line = '';
  for (const word of str.split(' ')) { const next = line ? line + ' ' + word : word; if (g.measureText(next).width > width && line) { lines.push(line); line = word; } else line = next; }
  if (line) lines.push(line); return lines;
}
export function button(g, x, y, letter, label, fill, ink) {
  g.fillStyle = fill; g.beginPath(); g.arc(x, y, 17, 0, 7); g.fill(); text(g, letter, x, y + 9, 30, ink, 'center'); text(g, label, x + 27, y + 10, 32, '#ffffff');
}

const clips = new Map();
export function clip(src) {
  if (!clips.has(src)) { const v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.preload = 'auto'; v.src = src; clips.set(src, v); }
  return clips.get(src);
}
export function onlyPlay(src) { for (const [key, v] of clips) if (key !== src) v.pause(); if (src) clip(src).play().catch(() => {}); }

const stills = {};
export async function loadStills(projects) { await Promise.all(projects.map(async p => { stills[p.slug] = await loadImage(`cabinet/art/${p.slug}-screen.webp`); })); }
function footage(g, p, still, t) {
  const v = p.vid && !still ? clip(p.media) : null;
  if (v && v.readyState >= 2) return cover(g, v, 0, 0, SW, SH);
  const image = stills[p.slug]; if (!image) return;
  const z = 1.04 + .04 * Math.sin(t * .35); g.save(); g.translate(SW / 2, SH / 2); g.scale(z, z); cover(g, image, -SW / 2, -SH / 2, SW, SH); g.restore();
}
const band = (g, y, color) => { g.fillStyle = color; g.fillRect(0, y, SW, SH - y); };

export function attract(g, t, projects) {
  const i = Math.floor(t / 2.4) % projects.length, k = (t / 2.4) % 1;
  footage(g, projects[i], true, t);
  if (k > .9) { const n = Math.ceil((k - .9) * 100); g.fillStyle = '#ee4b2b'; for (let r = 0; r < 12; r++) g.fillRect(r % 2 ? SW - SW * n / 10 : 0, r * 40, SW * n / 10, 40); }
  band(g, 268, '#ee4b2b'); g.fillStyle = '#ffc83d'; g.fillRect(0, 262, SW, 10);
  lettering(g, 'Saif', 34, 322, 74, '#fffaf0', '#5a0f14', 300, 'left'); lettering(g, 'Chamakhi', 34, 392, 74, '#fffaf0', '#5a0f14', 420, 'left');
  text(g, 'Unity developer', 36, 456, 36, '#ffe3a1');
  if (t % 1.1 < .72) { text(g, 'INSERT', 606, 404, 52, '#ffffff', 'right'); text(g, 'COIN', 606, 448, 52, '#ffffff', 'right'); }
}
export function select(g, t, item, index, count) {
  const s = SKINS[item.slug];
  if (item.slug === HOME) {
    g.fillStyle = '#16244a'; g.fillRect(0, 0, SW, SH);
    const rows = ['#ee4b2b', '#ffc83d', '#2fb59f', '#4aa3e8'];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) if ((r * 7 + c * 3) % 5) { g.fillStyle = rows[r]; g.fillRect(26 + c * 99, 34 + r * 42, 92, 34); }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(320 + Math.sin(t * 1.7) * 200, 262 - Math.abs(Math.cos(t * 2.3)) * 44, 10, 0, 7); g.fill(); g.fillRect(260 + Math.sin(t * 1.7) * 180, 286, 120, 14);
  } else footage(g, item, false, t);
  band(g, 330, s.dark); g.fillStyle = s.trim; g.fillRect(0, 324, SW, 8);
  text(g, item.title, 34, 388, item.title.length > 17 ? 52 : 60, '#ffffff');
  text(g, item.short, 34, 426, 30, s.ink);
  button(g, 52, 455, 'A', item.game ? 'Play' : 'What I did', s.pop, s.dark);
  for (let i = 0; i < count; i++) { g.fillStyle = i === index ? '#ffffff' : 'rgba(255,255,255,.32)'; g.fillRect(606 - (count - i) * 20, i === index ? 444 : 449, 14, i === index ? 20 : 10); }
}
export function story(g, t, item, page) {
  const s = SKINS[item.slug], pages = item.pages, p = pages[page];
  g.fillStyle = s.dark; g.fillRect(0, 0, SW, SH);
  g.fillStyle = s.trim; g.fillRect(0, 0, SW, 78); text(g, p.head, 34, 58, 56, s.dark);
  text(g, `${page + 1} of ${pages.length}`, 606, 54, 34, s.dark, 'right');
  let size = 40, lines; do { lines = p.body.flatMap(b => [...wrap(g, b, size, 572), '']); size -= 2; } while (lines.length * (size + 2) * 1.02 > 318 && size > 24); size += 2;
  let y = 84 + size * 1.1; const shown = Math.floor(t * 150); let n = 0; // text types itself in
  for (const l of lines) { if (!l) { y += size * .45; continue; } if (n < shown) text(g, l.slice(0, shown - n), 34, y, size, '#ffffff'); n += l.length; y += size * 1.02; }
  button(g, 52, 446, 'A', page + 1 < pages.length ? 'Next' : 'Back to the games', s.pop, s.dark); button(g, 470, 446, 'B', 'Close', s.ink, s.dark);
}
export function noise(g, k) { g.save(); g.globalAlpha = k; for (let i = 0; i < 40; i++) { const v = 90 + Math.random() * 165; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, Math.random() * SH, SW, 3 + Math.random() * 16); } g.restore(); }
