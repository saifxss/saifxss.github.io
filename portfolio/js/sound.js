// Quiet recorded sounds: a heavy machine pushed over the floor until its feet land, cloth, wood, a soft knock. Off until the visitor turns them on.
const SETS = { step: ['metal_0', 'metal_1', 'metal_2', 'metal_3'], turn: ['metal_turn'], move: ['cloth_0', 'cloth_1', 'cloth_2'], press: ['tap_0', 'tap_1'], back: ['close'], touch: ['soft_0', 'soft_1', 'soft_2', 'soft_3'], on: ['toggle_on'] }, LOUD = { step: .55, turn: .5, move: .4, press: .6, back: .5, touch: .55, on: .5 };
let ctx = null, out = null, loud = false, last = {}, bank = null, moving = null;
export function setLoud(v) { loud = v; if (v) wake(); if (out) out.gain.setTargetAtTime(v ? .7 : 0, ctx.currentTime, .05); }
export function wake() {
  if (!loud) return; try { if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = .7; out.connect(ctx.destination); } if (ctx.state === 'suspended') ctx.resume(); } catch { ctx = null; return; }
  bank ||= Promise.all(Object.values(SETS).flat().map(async n => [n, await ctx.decodeAudioData(await (await fetch(`portfolio/sounds/${n}.mp3`)).arrayBuffer())])).then(a => Object.fromEntries(a)).catch(() => ({}));
}
export async function play(name) {
  if (!loud || !ctx || !SETS[name]) return; const now = performance.now(); if (now - (last[name]?.t || -1e4) < 140) return; const set = SETS[name], i = set.length > 1 ? (((last[name]?.i ?? -1) + 1 + Math.floor(Math.random() * (set.length - 1))) % set.length) : 0; last[name] = { t: now, i };
  const b = (await bank)[set[i]]; if (!b || !loud) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = .95 + Math.random() * .08; g.gain.value = LOUD[name]; s.connect(g).connect(out); s.start();
  if (name === 'step' || name === 'turn') { moving?.gain.setTargetAtTime(0, ctx.currentTime, .04); moving = g; } // one machine moves at a time
}
