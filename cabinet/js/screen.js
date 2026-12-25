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
// What a machine shows from a distance: its real footage and its title.
export function poster(g, t, item, live, all) {
  const s = SKINS[item.slug];
  if (item.slug === HOME) return home(g, t, all);
  footage(g, item, !live, t); g.fillStyle = s.dark; g.fillRect(0, 384, SW, 96); g.fillStyle = s.trim; g.fillRect(0, 377, SW, 9);
  lettering(g, item.title, 30, 432, 56, '#ffffff', '#12060f', 580, 'left');
}
function home(g, t, all) {
  const i = Math.floor(t / 2.2) % all.length; footage(g, all[i], true, t); g.fillStyle = '#ee4b2b'; g.fillRect(0, 262, SW, 218); g.fillStyle = '#ffc83d'; g.fillRect(0, 254, SW, 10);
  lettering(g, 'Saif', 34, 318, 74, '#fffaf0', '#5a0f14', 300, 'left'); lettering(g, 'Chamakhi', 34, 388, 74, '#fffaf0', '#5a0f14', 420, 'left'); text(g, 'Unity developer', 36, 454, 40, '#ffe3a1');
}
// Up close: the whole picture, never cropped. Video where there is one, otherwise the real screenshots.
export function view(g, t, item, jobs) {
  if (item.slug === HOME) {
    g.fillStyle = '#16244a'; g.fillRect(0, 0, SW, SH); const c = ['#ff7a5c', '#ffc83d', '#4fd0ba', '#74bdf5']; text(g, 'My career', 34, 62, 60, '#ffffff');
    jobs.forEach((e, i) => { const y = 92 + i * 92; g.fillStyle = 'rgba(255,255,255,.09)'; g.fillRect(24, y, 592, 80); g.fillStyle = c[i % 4]; g.fillRect(24, y, 10, 80); text(g, e.studio, 52, y + 35, 40, c[i % 4]); text(g, `${e.role}, ${e.dates.replace(' – ', ' to ').replace('Present', 'now')}`, 52, y + 66, 28, '#ffffff'); }); return;
  }
  g.fillStyle = '#050308'; g.fillRect(0, 0, SW, SH);
  const fit = (image, w, h, a = 1) => { const k = Math.min(SW / w, SH / h); g.globalAlpha = a; g.drawImage(image, (SW - w * k) / 2, (SH - h * k) / 2, w * k, h * k); g.globalAlpha = 1; };
  if (item.vid) {
    const v = clip(item.media); if (v.readyState >= 2) fit(v, v.videoWidth, v.videoHeight); else if (stills[item.slug]) fit(stills[item.slug], SW, SH);
    if (v.duration) { g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(24, 456, 592, 6); g.fillStyle = '#ffffff'; g.fillRect(24, 456, 592 * v.currentTime / v.duration, 6); }
    if (v.paused && v.readyState >= 2) { g.fillStyle = 'rgba(0,0,0,.6)'; g.beginPath(); g.arc(320, 240, 52, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(304, 212); g.lineTo(304, 268); g.lineTo(350, 240); g.fill(); }
    return;
  }
  const list = views[item.slug] || [], n = list.length; if (!n) { if (stills[item.slug]) fit(stills[item.slug], SW, SH); return; } const k = t / 4.5, i = Math.floor(k) % n, image = list[i], f = k % 1; if (image) fit(image, image.width, image.height); const next = list[(i + 1) % n]; if (n > 1 && next && f > .92) { g.fillStyle = `rgba(5,3,8,${(f - .92) / .08})`; g.fillRect(0, 0, SW, SH); }
}
const views = {};
export async function loadView(item) { if (item.shots && !views[item.slug]) views[item.slug] = await Promise.all(item.shots.map(n => loadImage(`cabinet/art/${item.slug}-view${n}.webp`))); }
export function noise(g, k) { g.save(); g.globalAlpha = k; for (let i = 0; i < 40; i++) { const v = 90 + Math.random() * 165; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, Math.random() * SH, SW, 3 + Math.random() * 16); } g.restore(); }
