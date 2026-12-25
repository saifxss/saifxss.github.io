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
// What a machine shows while nobody plays it: his real footage, the title and a blinking prompt.
export function poster(g, t, item, live) {
  const s = SKINS[item.slug];
  if (item.slug === HOME) {
    g.fillStyle = '#16244a'; g.fillRect(0, 0, SW, SH); const rows = ['#ee4b2b', '#ffc83d', '#2fb59f', '#4aa3e8'], x = 320 + Math.sin(t * 1.7) * 210;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) if ((r * 7 + c * 3) % 5) { g.fillStyle = rows[r]; g.fillRect(26 + c * 99, 34 + r * 42, 92, 34); }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x, 282 - Math.abs(Math.sin(t * 3)) * 62, 11, 0, 7); g.fill(); g.fillRect(x - 60, 296, 120, 14);
  } else footage(g, item, !live, t);
  g.fillStyle = s.dark; g.fillRect(0, 340, SW, 140); g.fillStyle = s.trim; g.fillRect(0, 333, SW, 9);
  lettering(g, item.title, 30, 384, 54, '#ffffff', '#12060f', 580, 'left'); text(g, item.verb, 32, 450, 38, s.ink);
  if (t % 1 < .68) { g.fillStyle = s.pop; g.beginPath(); g.roundRect(482, 416, 128, 48, 8); g.fill(); text(g, 'PLAY', 546, 454, 46, s.dark, 'center'); }
}
export function noise(g, k) { g.save(); g.globalAlpha = k; for (let i = 0; i < 40; i++) { const v = 90 + Math.random() * 165; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, Math.random() * SH, SW, 3 + Math.random() * 16); } g.restore(); }
