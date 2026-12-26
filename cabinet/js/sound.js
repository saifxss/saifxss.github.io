// Small synthesised cabinet sounds. Nothing plays before the first press.
let ctx = null, out = null, muted = false;
try { muted = localStorage.getItem('cabinet-muted') === '1'; } catch {}
export const isMuted = () => muted;
export function setMuted(v) { muted = v; if (out) out.gain.value = v ? 0 : .5; try { localStorage.setItem('cabinet-muted', v ? '1' : '0'); } catch {} }
export function wake() {
  try {
    if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = muted ? 0 : .5; out.connect(ctx.destination); }
    if (ctx.state === 'suspended') ctx.resume();
  } catch { ctx = null; }
}
function tone(freq, at, len, type = 'square', vol = .12, to = freq) {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0004, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len + .02);
}
function knock(at, len, freq, vol) {
  const n = Math.floor(ctx.sampleRate * len), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.4; g.gain.value = vol;
  s.connect(f).connect(g).connect(out); s.start(ctx.currentTime + at);
}
const sounds = {
  stick() { knock(0, .035, 1500, .5); knock(.05, .03, 900, .25); },
  button() { knock(0, .03, 2300, .55); tone(150, 0, .05, 'sine', .2, 80); },
  coin() { knock(0, .05, 5200, .5); tone(988, .02, .08, 'square', .09); tone(1319, .1, .4, 'square', .09); },
  step() { knock(0, .04, 1500, .45); tone(260, 0, .09, 'triangle', .1, 390); },
  spin() { tone(180, 0, .42, 'sawtooth', .035, 620); knock(.4, .06, 700, .6); },
  page() { tone(520, 0, .06, 'square', .06); tone(780, .05, .08, 'square', .06); },
  world() { knock(0, .5, 700, .5); tone(120, 0, .5, 'sine', .14, 420); },
  paper() { knock(0, .28, 2600, .34); knock(.09, .3, 1500, .3); knock(.36, .07, 500, .5); },
  pop() { knock(0, .05, 1900, .35); tone(300, 0, .12, 'sine', .16, 620); },
  slide() { knock(0, .16, 3200, .25); },
  back() { tone(520, 0, .06, 'square', .06); tone(340, .05, .1, 'square', .06); },
  move() { tone(430, 0, .035, 'square', .045); },
  no() { tone(140, 0, .12, 'square', .07, 110); },
  mark() { tone(660, 0, .07, 'square', .08); },
  rival() { tone(330, 0, .09, 'square', .08); },
  take() { [523, 659, 784].forEach((f, i) => tone(f, i * .07, .1, 'square', .08)); },
  bat() { tone(300, 0, .05, 'square', .07); },
  wall() { tone(220, 0, .03, 'square', .035); },
  brick(n = 0) { tone(440 * Math.pow(1.0595, n * 2), 0, .08, 'square', .08); knock(0, .05, 1800, .3); },
  lose() { tone(420, 0, .5, 'square', .08, 90); },
  win() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i * .1, .16, 'square', .08)); },
};
export function play(name, arg) { if (!ctx || muted) return; try { sounds[name](arg); } catch {} }
