import * as THREE from '../../vendor/three.module.min.js';
import { SKINS, HOME, LETTERED } from './skins.js';

const images = new Map();
export function loadImage(src) {
  if (!images.has(src)) images.set(src, new Promise(done => {
    const image = new Image();
    image.onload = () => done(image); image.onerror = () => done(null); image.src = src;
  }));
  return images.get(src);
}
export function canvasTexture(w, h, draw) {
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  return map;
}
export function cover(g, image, x, y, w, h) {
  const iw = image.videoWidth || image.width, ih = image.videoHeight || image.height;
  if (!iw) return;
  const s = Math.max(w / iw, h / ih), sw = w / s, sh = h / s;
  g.drawImage(image, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h);
}
// Chunky cabinet lettering: thick outline, hard drop, flat fill.
export function lettering(g, text, x, y, size, fill, line, maxWidth, align = 'center') {
  g.save(); g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.font = `${size}px Bowlby`;
  const fit = Math.min(1, maxWidth / g.measureText(text).width); size *= fit; g.font = `${size}px Bowlby`;
  g.strokeStyle = line; g.lineWidth = size * .26; g.strokeText(text, x, y + size * .1); g.strokeText(text, x, y);
  g.fillStyle = fill; g.fillText(text, x, y); g.restore();
}
function stripes(g, x, y, w, h, colors, lean) {
  const step = w / colors.length;
  colors.forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(x + i * step, y + h); g.lineTo(x + i * step + lean, y); g.lineTo(x + (i + 1) * step + lean + 1, y); g.lineTo(x + (i + 1) * step + 1, y + h); g.fill(); });
}
// his own machine stays quiet: black paint, two thin gold lines, his initials
function homeSide(g, w, h, skin) {
  g.fillStyle = skin.body; g.fillRect(0, 0, w, h); g.strokeStyle = skin.trim; for (const [x, t] of [[0, 16], [44, 5]]) { g.lineWidth = t; g.beginPath(); g.moveTo(-60, h * .98 + x); g.lineTo(w + 60, h * .72 + x); g.stroke(); }
  lettering(g, 'SC', w * .47, h * .56, 250, skin.ink, '#0a0a0d', w * .72);
}
function sideArt(g, w, h, skin, image) {
  if (!image && skin === SKINS[HOME]) return homeSide(g, w, h, skin);
  g.fillStyle = skin.body; g.fillRect(0, 0, w, h);
  // two racing stripes run the full height and frame the picture
  stripes(g, -330, 0, 150, h, [skin.trim, skin.ink, skin.pop], 700);
  stripes(g, 160, 0, 150, h, [skin.pop, skin.ink, skin.trim], 700);
  const top = h * .33, size = w * 1.02, lean = w * .16;
  g.save(); g.beginPath(); g.moveTo(-4, top + lean); g.lineTo(w + 4, top); g.lineTo(w + 4, top + size - lean); g.lineTo(-4, top + size); g.closePath();
  g.fillStyle = skin.dark; g.fill(); g.lineWidth = 34; g.strokeStyle = skin.ink; g.stroke(); g.clip();
  if (image) cover(g, image, 0, top, w, size);
  else { // home livery: a brick wall, one course per studio
    const rows = [skin.trim, skin.ink, skin.pop, skin.body];
    for (let r = 0; r < 9; r++) for (let c = -1; c < 5; c++) {
      g.fillStyle = r > 5 && (c + r) % 3 ? skin.dark : rows[r % 4]; g.fillRect(c * 130 + (r % 2) * 65 + 5, top + r * 62 + 5, 120, 52);
    }
  }
  g.restore();
}
function marqueeArt(g, w, h, skin, image, slug) {
  g.fillStyle = skin.dark; g.fillRect(0, 0, w, h);
  if (image) cover(g, image, 0, 0, w, h);
  else if (slug === HOME) { g.fillStyle = skin.trim; g.fillRect(0, h - 30, w, 12); }
  else stripes(g, -260, 0, w + 260, h, [skin.trim, skin.body, skin.pop, skin.ink, skin.body, skin.trim, skin.pop, skin.body], 260);
  if (slug === HOME) lettering(g, 'Saif Chamakhi', w / 2, h * .5, 122, '#fffaf0', '#0d0d11', w * .86);
  else if (LETTERED[slug]) {
    const right = slug === 'shells-and-tails', bottom = h * (right ? .3 : .8);
    lettering(g, LETTERED[slug], w / 2, bottom, 88, slug === 'tikto-king' ? '#ffffff' : '#ffd76a', slug === 'tikto-king' ? '#7a2f58' : '#24071f', w * .84);
  }
  const shade = g.createLinearGradient(0, 0, 0, h); shade.addColorStop(0, 'rgba(0,0,0,.22)'); shade.addColorStop(.2, 'rgba(0,0,0,0)'); shade.addColorStop(.85, 'rgba(0,0,0,0)'); shade.addColorStop(1, 'rgba(0,0,0,.25)');
  g.fillStyle = shade; g.fillRect(0, 0, w, h);
}
function deckArt(g, w, h, skin) {
  g.fillStyle = skin.dark; g.fillRect(0, 0, w, h);
  stripes(g, w * .30, 0, skin === SKINS[HOME] ? 60 : 130, h, skin === SKINS[HOME] ? [skin.trim, skin.dark, skin.trim] : [skin.trim, skin.ink, skin.pop], 170);
  const sx = w * (.5 - .19 / .67), sy = h * .5;
  g.strokeStyle = skin.trim; g.lineWidth = 9; g.beginPath(); g.arc(sx, sy, 118, 0, 7); g.stroke();
  g.fillStyle = skin.ink;
  for (const a of [0, 1, 2, 3]) { g.save(); g.translate(sx, sy); g.rotate(a * Math.PI / 2); g.beginPath(); g.moveTo(148, 0); g.lineTo(126, -17); g.lineTo(126, 17); g.fill(); g.restore(); }
  const ring = (x, y, r, letter) => {
    const px = w * (.5 + x / .67), py = h * (.5 - y / .249);
    g.lineWidth = 9; g.strokeStyle = skin.ink; g.beginPath(); g.arc(px, py, r, 0, 7); g.stroke();
    g.font = '52px Bowlby'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = skin.ink; g.fillText(letter, px, py + r + 32);
  };
  ring(.115, .018, 74, 'A'); ring(.235, .018, 62, 'B');
}
function kickArt(g, w, h, skin) {
  g.fillStyle = skin.dark; g.fillRect(0, 0, w, h); if (skin === SKINS[HOME]) { g.strokeStyle = skin.trim; for (const [y, t] of [[0, 14], [34, 4]]) { g.lineWidth = t; g.beginPath(); g.moveTo(-20, h * .93 + y); g.lineTo(w / 2, h * .66 + y); g.lineTo(w + 20, h * .93 + y); g.stroke(); } return; }
  [skin.trim, skin.ink, skin.pop].forEach((c, i) => {
    g.strokeStyle = c; g.lineWidth = 34; g.beginPath(); g.moveTo(-20, h * .98 - i * 48); g.lineTo(w / 2, h * .52 - i * 48); g.lineTo(w + 20, h * .98 - i * 48); g.stroke();
  });
}
const cache = new Map();
export function livery(slug) {
  if (!cache.has(slug)) cache.set(slug, (async () => {
    const skin = SKINS[slug], home = slug === HOME;
    const [side, top] = home ? [null, null] : await Promise.all([loadImage(`cabinet/art/${slug}-side.webp`), loadImage(`cabinet/art/${slug}-marquee.webp`)]);
    return {
      skin,
      side: canvasTexture(512, 1090, (g, w, h) => sideArt(g, w, h, skin, side)),
      marquee: canvasTexture(1000, 372, (g, w, h) => marqueeArt(g, w, h, skin, top, slug)),
      deck: canvasTexture(1024, 380, (g, w, h) => deckArt(g, w, h, skin)),
      kick: canvasTexture(512, 512, (g, w, h) => kickArt(g, w, h, skin)),
    };
  })());
  return cache.get(slug);
}
