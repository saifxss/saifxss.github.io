import * as THREE from '../../vendor/three.module.min.js';
import { canvasTexture, cover, loadImage } from '../../cabinet/js/art.js';
import { brush } from '../../cabinet/js/worlds.js';

// Paper: every cut-out in the book is a flat card with a cream edge, drawn here or cut from the real game art.
export const CREAM = '#fcf7ec';
export const picture = src => loadImage(src);
const { disc, rect, poly, line } = brush;
export const texture = (w, h, draw) => canvasTexture(w, h, draw);

// Draw something, then give it the cream edge of a scissor cut.
export function sticker(w, h, draw, edge = 9) {
  const art = document.createElement('canvas'); art.width = w; art.height = h; const a = art.getContext('2d'); draw(a, w, h);
  const flat = document.createElement('canvas'); flat.width = w; flat.height = h; const f = flat.getContext('2d'); f.drawImage(art, 0, 0); f.globalCompositeOperation = 'source-in'; f.fillStyle = CREAM; f.fillRect(0, 0, w, h);
  const map = canvasTexture(w, h, g => { for (let i = 0; i < 20; i++) { const t = i / 20 * Math.PI * 2; g.drawImage(flat, Math.cos(t) * edge, Math.sin(t) * edge); } g.drawImage(art, 0, 0); });
  map.userData = { w, h }; return map;
}
export async function cutout(name) {
  const image = await loadImage(`popup/art/${name}.webp`); if (!image) return null;
  const map = canvasTexture(image.width, image.height, g => g.drawImage(image, 0, 0)); map.userData = { w: image.width, h: image.height }; return map;
}
const text = (g, str, x, y, size, color, font = 'Caprasimo') => { g.font = `${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(str, x, y); };
export { text };

// Small things the games are full of. All drawn 0..1 wide, feet at the bottom.
const unit = (w, h, draw) => () => sticker(w, h, g => { g.translate(w * .06, h * .06); g.scale(w * .88, w * .88); draw(g, h / w); }, w * .035);
export const DRAWN = {
  flame: unit(260, 380, (g, k) => { for (const [c, s] of [['#e8401c', 1], ['#ff8a1f', .72], ['#ffe07a', .42]]) { g.save(); g.translate(.5, k - .06); g.scale(s, s); g.fillStyle = c; g.beginPath(); g.moveTo(0, -1.25); g.bezierCurveTo(.1, -.85, .5, -.7, .42, -.28); g.bezierCurveTo(.36, .02, -.36, .02, -.42, -.28); g.bezierCurveTo(-.48, -.55, -.24, -.6, -.22, -.86); g.bezierCurveTo(-.1, -.8, -.06, -1, 0, -1.25); g.fill(); g.restore(); } }),
  cross: unit(260, 260, g => { line(g, '#ef6fa3', .26, [[.17, .17], [.83, .83]]); line(g, '#ef6fa3', .26, [[.83, .17], [.17, .83]]); }),
  nought: unit(260, 260, g => { g.strokeStyle = '#f39a2f'; g.lineWidth = .24; g.beginPath(); g.arc(.5, .5, .35, 0, 7); g.stroke(); }),
  cloud: unit(420, 260, g => { for (const [x, y, r] of [[.2, .38, .16], [.42, .26, .22], [.66, .3, .2], [.83, .4, .14], [.5, .42, .15]]) disc(g, '#ffffff', x, y, r); rect(g, '#ffffff', .2, .4, .64, .14); }),
  palm: unit(300, 420, g => { line(g, '#8a5a30', .075, [[.42, 1.24], [.47, .8], [.55, .42]]); for (const [a, c] of [[-2.9, '#3f9a45'], [-2.2, '#58b552'], [-1.1, '#58b552'], [-.3, '#3f9a45'], [.35, '#58b552'], [2.75, '#3f9a45']]) { g.save(); g.translate(.55, .4); g.rotate(a); g.fillStyle = c; g.beginPath(); g.ellipse(.22, 0, .25, .085, 0, 0, 7); g.fill(); g.restore(); } disc(g, '#7a4a2b', .52, .45, .045); disc(g, '#7a4a2b', .6, .47, .045); disc(g, '#e9d39a', .45, 1.27, .36, .06); }),
  wave: () => sticker(900, 170, g => { for (const [c, y, p] of [['#0b6f93', 52, 0], ['#e4fbff', 92, 1.6]]) { g.fillStyle = c; g.beginPath(); g.moveTo(14, 170); for (let x = 14; x <= 886; x += 8) g.lineTo(x, y - Math.abs(Math.sin(x / 72 + p)) * 38); g.lineTo(886, 170); g.fill(); } }, 8),
  football: unit(320, 220, g => { g.save(); g.translate(.5, .3); g.rotate(-.3); disc(g, '#8a4320', 0, 0, .45, .26); rect(g, '#fff', -.16, -.02, .32, .035); for (const x of [-.11, 0, .11]) rect(g, '#fff', x - .015, -.08, .03, .15); for (const s of [-1, 1]) { g.strokeStyle = '#fff'; g.lineWidth = .035; g.beginPath(); g.arc(s * .52, 0, .24, s > 0 ? 2.45 : -.7, s > 0 ? 3.83 : .7); g.stroke(); } g.restore(); }),
  post: unit(300, 440, g => { line(g, '#ffc81f', .07, [[.5, 1.36], [.5, .85]]); line(g, '#ffc81f', .06, [[.12, .85], [.88, .85]]); line(g, '#ffc81f', .05, [[.12, .85], [.12, .08]]); line(g, '#ffc81f', .05, [[.88, .85], [.88, .08]]); }),
  sign: unit(220, 420, g => { rect(g, '#aab1c2', .46, .7, .08, 1.12); g.fillStyle = '#2b6fd6'; g.beginPath(); g.roundRect(.08, .06, .84, .78, .1); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(.24, .22, .52, .4, .06); g.fill(); rect(g, '#2b6fd6', .29, .28, .42, .16); disc(g, '#fff', .35, .65, .055); disc(g, '#fff', .65, .65, .055); }),
  hydrant: unit(220, 300, g => { rect(g, '#e2382f', .28, .34, .44, .8); disc(g, '#e2382f', .5, .34, .22); rect(g, '#b32a24', .2, .36, .6, .08); rect(g, '#b32a24', .16, 1.08, .68, .12); disc(g, '#ffb02e', .5, .68, .13); disc(g, '#ffb02e', .2, .62, .08); disc(g, '#ffb02e', .8, .62, .08); disc(g, '#ffb02e', .5, .11, .06); }),
  blossom: unit(320, 420, g => { rect(g, '#7a4a2b', .45, .72, .1, .5); disc(g, '#d9607a', .5, .45, .4); disc(g, '#f08aa0', .47, .4, .33); disc(g, '#ffb9c4', .38, .31, .17); }),
  oak: unit(320, 420, g => { rect(g, '#7a4a2b', .45, .72, .1, .5); disc(g, '#2f7a35', .5, .45, .4); disc(g, '#46a043', .47, .4, .33); disc(g, '#7cc85a', .38, .31, .17); }),
  mushroom: unit(260, 280, g => { rect(g, '#ecd3ae', .37, .5, .26, .5); g.fillStyle = '#e8402a'; g.beginPath(); g.ellipse(.5, .56, .46, .48, 0, Math.PI, 0); g.fill(); for (const [x, y, r] of [[.3, .4, .07], [.55, .24, .08], [.74, .43, .06]]) disc(g, '#ffe9b8', x, y, r); }),
  lantern: unit(200, 420, g => { line(g, '#4a2c26', .05, [[.5, 1.8], [.5, .5]]); poly(g, '#c9482a', [[.08, .4], [.92, .4], [.5, .06]]); rect(g, '#ffc25a', .24, .4, .52, .5); rect(g, '#4a2c26', .2, .88, .6, .07); rect(g, '#4a2c26', .48, .4, .04, .5); }),
  grass: () => sticker(900, 150, g => { for (let i = 0; i < 70; i++) { const x = 20 + i * 12.4, h = 60 + (i * 37 % 60); poly(g, ['#3f6a2a', '#5a8a34', '#7d9a3a'][i % 3], [[x - 12, 150], [x + 12, 150], [x + (i % 5 - 2) * 6, 145 - h]]); } }, 6),
  crystal: unit(220, 320, g => { poly(g, '#4fe08a', [[.5, .05], [.78, .5], [.62, 1.2], [.38, 1.2], [.22, .5]]); poly(g, '#a6ffc8', [[.5, .05], [.5, 1.2], [.38, 1.2], [.22, .5]]); }),
  carton: unit(320, 280, g => { rect(g, '#cf9450', .12, .28, .76, .52); poly(g, '#e2ad69', [[.12, .28], [.5, .28], [.36, .08], [0, .1]]); poly(g, '#b87b3b', [[.88, .28], [.5, .28], [.64, .08], [1, .1]]); rect(g, '#e8bd7c', .44, .28, .12, .52); }),
  bubble: unit(200, 200, g => { disc(g, '#bfe8ff', .5, .5, .46); disc(g, '#e6f7ff', .5, .5, .36); disc(g, '#ffffff', .34, .32, .11); }),
};
export function lettersArt(str, size, fill, line2, w) { return sticker(w, size * 1.35, (g, W, H) => { g.lineJoin = 'round'; g.font = `${size}px Caprasimo`; g.textAlign = 'center'; g.textBaseline = 'middle'; const k = Math.min(1, (W - 60) / g.measureText(str).width); g.translate(W / 2, H / 2); g.scale(k, k); g.fillStyle = line2; for (let i = 8; i > 0; i--) g.fillText(str, i, i); g.fillStyle = fill; g.fillText(str, 0, 0); }, 12); }
// One studio is one paper house: name on the sign, years on the door
export const houseArt = (name, dates, wall, roof, tall) => sticker(360, 300 + tall, (g, w, h) => {
  poly(g, roof, [[20, 118], [340, 118], [270, 26], [90, 26]]); rect(g, wall, 42, 118, 276, h - 132); for (let y = 238; y < h - 120; y += 78) for (const x of [70, 150, 230]) { rect(g, '#fff6dc', x, y, 60, 50); rect(g, roof, x + 27, y, 6, 50); }
  rect(g, CREAM, 22, 132, 316, 76); g.font = '40px Caprasimo'; const k = Math.min(40, 40 * 296 / g.measureText(name).width); text(g, name, 180, 172, k, '#2b1a2e'); rect(g, roof, 128, h - 108, 104, 94); rect(g, CREAM, 60, h - 62, 240, 44); text(g, dates, 180, h - 39, 22, '#2b1a2e', 'Figtree');
}, 9);
export { cover };
