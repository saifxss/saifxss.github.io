import * as THREE from '../../vendor/three.module.min.js';
import { SKINS, ORDER, HOME } from './skins.js';
import { livery } from './art.js';
import { machineFactory } from './machine.js';
import { buildHall, GAP } from './hall.js';
import { buildWorlds } from './worlds.js';
import * as crt from './screen.js';
import { play, wake, isMuted, setMuted } from './sound.js';

const $ = id => document.getElementById(id), body = document.body, calm = matchMedia('(prefers-reduced-motion: reduce)');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), clamp = THREE.MathUtils.clamp;
const setURL = u => { try { history.replaceState(null, '', u); } catch {} };
const data = await (await fetch('data/portfolio.json')).json();

const LINES = {
  'the-amazing-saniboy': 'Out on Google Play, 100,000+ downloads. I built the UI, gameplay and store.', maleficus: 'Multiplayer spell arena for PC. I rebuilt its code and its player setup.', 'tikto-king': 'Mobile board game. I wrote the AI you play against and the turn system.', 'alberts-ark-idle': 'Out on Steam. I built the levels, coins and progress.',
  'draft-fever-bowl': 'Football manager for Steam. I built all of its UI.', 'the-plooshies': 'Party game in the browser. I added the online multiplayer.', 'shells-and-tails': 'Four players on one screen. I built the four mini games.',
};
const SHOTS = { 'tikto-king': [1], 'draft-fever-bowl': [1, 2, 3, 4, 5, 6], 'the-plooshies': [1, 2], 'shells-and-tails': [1] };
// Games whose footage lives on YouTube play from there, on the machine's own screen.
const TAPES = Object.fromEntries(data.projects.map(p => [p.slug, p.vid ? null : p.link?.match(/youtube\.com\/watch\?v=([\w-]+)/)?.[1]]));
const items = ORDER.map(slug => slug === HOME ? { slug, title: 'My career', line: 'Four studios, 9+ shipped titles, building games since 2019.', open: 'See my career' }
  : { ...data.projects.find(p => p.slug === slug), line: LINES[slug], shots: SHOTS[slug], tape: TAPES[slug], open: 'See the game' });
const games = items.filter(p => p.slug !== HOME);
const N = items.length, mod = i => ((i % N) + N) % N;

let goalPos = 0, index = 0, mode = 'hall', clock = 0, blink = 0;
const held = { left: false, right: false, up: false, down: false }; let repeatDir = null, repeatIn = 0;
const three = start3D();

// ---------- words ----------
$('mail').href = `mailto:${data.profile.email}`; $('cv').href = data.profile.resume;
$('dots').innerHTML = items.map((p, i) => `<li><button type="button" data-go="${i}" aria-label="${esc(p.title)}" title="${esc(p.title)}" style="--c:${SKINS[p.slug].body}"></button></li>`).join('');
const lower = s => s.replace(/ · (.)/, (_, c) => ', ' + (s.includes('· UI') ? c : c.toLowerCase()));
function words() {
  const p = items[index], list = a => `<ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`, s = SKINS[p.slug];
  for (const e of [$('panel'), $('card')]) { e.style.setProperty('--tone', s.dark); e.style.setProperty('--trim', s.trim); }
  $('title').textContent = p.title; $('line').textContent = p.line; $('play').textContent = p.open; $('link').hidden = !p.link; if (p.link) { $('link').href = p.link; $('link').textContent = p.linkLabel; } $('card-title').textContent = p.title;
  if (p.slug === HOME) $('card-body').innerHTML = `<p class="lead">${data.profile.shippedTitles}+ shipped titles. Building games since ${data.profile.buildingSince}, in studios since ${data.profile.professionalSince}.</p>` + data.experience.map(e => `<h3>${esc(e.studio)}</h3><p class="when">${esc(e.role)}, ${esc(e.dates.replace(' – ', ' to ').replace('Present', 'now'))}</p>${list(e.bullets)}`).join('') + `<h3>Tools I use</h3><p>${esc([...new Set(data.skills.slice(0, 7).flatMap(q => q.items))].join(', '))}</p><p><a href="mailto:${esc(data.profile.email)}">${esc(data.profile.email)}</a></p>`;
  else $('card-body').innerHTML = `<p class="lead">${esc(p.summary)}</p>${p.link ? `<p><a class="go" href="${esc(p.link)}" target="_blank" rel="noopener">${esc(p.linkLabel)}</a></p>` : ''}<p class="when">${esc(lower(p.role))}${p.studio ? `, ${esc(p.studio)}` : ''}</p><p class="when">${esc(lower(p.statusLabel))}</p><p class="when">${esc(p.platform)}, ${esc(p.year)}. ${esc(p.tech.join(', '))}</p>${three ? '' : p.tape ? `<iframe src="${tapeURL(p.tape, false)}" title="${esc(p.title)}, video" allow="fullscreen; encrypted-media" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>` : p.vid ? `<video src="${esc(p.media)}" poster="${esc(p.poster)}" controls muted loop playsinline></video>` : p.shots.map(n => `<img src="cabinet/art/${p.slug}-view${n}.webp" alt="${esc(p.title)}">`).join('')}<h3>The problem</h3><p>${esc(p.challenge)}</p><h3>What I did</h3>${list(p.approach)}<h3>The result</h3><p>${esc(p.outcome)}</p>`;
  $('card-body').scrollTop = 0; document.querySelectorAll('[data-go]').forEach((b, i) => b.toggleAttribute('aria-current', i === index));
}
const tapeURL = (id, auto) => `https://www.youtube-nocookie.com/embed/${id}?${new URLSearchParams({ rel: 0, playsinline: 1, enablejsapi: 1, ...(auto && { autoplay: 1, mute: 1, loop: 1, playlist: id }) })}`;
// The YouTube player laid over the tube. If the page is not allowed to load it, the screenshots stay up instead.
let tape = null, tapeBlocked = false;
document.addEventListener('securitypolicyviolation', e => { if (/youtube/.test(e.blockedURI)) { tapeBlocked = true; dropTape(); } });
function dropTape() { tape?.el.remove(); tape = null; }
function layTape(p, [x, y, w, h]) {
  if (tapeBlocked) return;
  if (tape?.slug !== p.slug) {
    dropTape(); const el = document.createElement('iframe'); el.id = 'tape'; el.title = `${p.title}, video`; el.allow = 'autoplay; fullscreen; encrypted-media'; el.referrerPolicy = 'strict-origin-when-cross-origin'; el.src = tapeURL(p.tape, !matchMedia('(prefers-reduced-motion: reduce)').matches);
    tape = { el, slug: p.slug, on: true }; $('stage').after(el);
  }
  const at = [x, y, w, h].map(Math.round).join(); if (tape.at !== at) { tape.at = at; Object.assign(tape.el.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` }); }
}
const rolling = () => crt.onlyPlay(items[index].vid ? items[index].media : null);
function setGoal(pos, quiet) {
  goalPos = pos; const i = mod(pos); if (i === index && !quiet) return; index = i; words(); clock = 0; if (mode === 'view') begin(); else rolling(); if (!quiet) setURL('#' + items[index].slug);
}
const walk = d => { body.classList.add('moved'); play('step'); setGoal(goalPos + d); };
const goTo = i => { let d = mod(i - index); if (d > N / 2) d -= N; if (d) walk(d); };
// Up close the footage starts from its first frame, so every visitor sees it whole.
function begin() { crt.loadView(items[index]); const p = items[index]; if (p.vid) try { crt.clip(p.media).currentTime = 0; } catch {} rolling(); }
function enter() { if (mode === 'view' || !three) return; wake(); play('coin'); body.classList.add('moved'); mode = 'view'; body.dataset.mode = 'view'; clock = 0; blink = .16; begin(); three.frame(); }
function leave() { if (mode !== 'view') return; play('back'); mode = 'hall'; body.dataset.mode = 'hall'; blink = .16; rolling(); three.frame(); }
function pause() { const p = items[index]; if (tape) { tape.on = !tape.on; tape.el.contentWindow.postMessage(JSON.stringify({ event: 'command', func: tape.on ? 'playVideo' : 'pauseVideo', args: [] }), '*'); } if (!p.vid) return; const v = crt.clip(p.media); if (v.paused) v.play().catch(() => {}); else v.pause(); }

// ---------- one set of actions for keys, mouse and touch ----------
function press(b) { wake(); three?.push(b); play('button'); if (b === 'b') leave(); else if (mode === 'view') pause(); else enter(); }
function step(d) { if (d === 'left') walk(-1); if (d === 'right') walk(1); }
function hold(d, on) { if (held[d] === on) return; held[d] = on; if (on) { repeatDir = d; repeatIn = .3; } else if (repeatDir === d) repeatDir = null; three?.lean(held); }
const release = () => { for (const d in held) hold(d, false); };

const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyA: 'left', KeyQ: 'left', KeyD: 'right', KeyW: 'up', KeyZ: 'up', KeyS: 'down' }, OK = ['Space', 'Enter', 'KeyJ'];
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const d = KEYS[e.code], on = document.activeElement, typing = on && on !== body && on.matches('button,a');
  if (d) { if (on?.id === 'card-body' && (d === 'up' || d === 'down')) return; e.preventDefault(); if (!e.repeat) { wake(); hold(d, true); if (three) step(d); else if (d === 'left' || d === 'right') walk(d === 'left' ? -1 : 1); } }
  else if (OK.includes(e.code) && !typing) { e.preventDefault(); if (!e.repeat) press('a'); }
  else if (['Escape', 'KeyB', 'Backspace'].includes(e.code) && !e.repeat) { if (mode === 'view') { e.preventDefault(); press('b'); } }
  else if (e.code === 'KeyM' && !e.repeat) sound();
});
addEventListener('keyup', e => { const d = KEYS[e.code]; if (d) hold(d, false); });
addEventListener('blur', release);
const label = () => { $('sound').textContent = isMuted() ? 'Sound off' : 'Sound on'; $('sound').setAttribute('aria-pressed', String(!isMuted())); };
function sound() { wake(); setMuted(!isMuted()); label(); } label();
$('sound').onclick = sound; $('play').onclick = enter; $('leave').onclick = () => press('b');
// The arrows answer on press, not on release. Keyboards and screen readers send a click with no press (detail 0).
for (const [id, d] of [['prev', -1], ['next', 1]]) { const go = () => { wake(); walk(d); }; $(id).onpointerdown = e => { if (e.button === 0) go(); }; $(id).onclick = e => { if (e.detail === 0) go(); }; }
 $('dots').onclick = e => { const b = e.target.closest('[data-go]'); if (b) { wake(); goTo(+b.dataset.go); } };
addEventListener('click', e => { if (e.detail) e.target.closest('button')?.blur(); }); // Space stays the A button after a mouse click
const fromHash = () => { const i = items.findIndex(p => '#' + p.slug === location.hash); if (i >= 0 && i !== index) { setGoal(goalPos + mod(i - index)); } return i; };
addEventListener('hashchange', fromHash);
if (!three) { body.classList.add('flat'); fromHash(); }
words();

// ---------- the hall ----------
function start3D() {
  if (new URLSearchParams(location.search).has('no3d')) return null;
  const canvas = $('stage'), touchy = matchMedia('(pointer: coarse)').matches; let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch { return null; }
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.04; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .1, 30), hall = buildHall(scene, renderer), worlds = buildWorlds(scene, hall), machines = [], ray = new THREE.Raycaster(), nd = new THREE.Vector2(), V = new THREE.Vector3();
  const cam = { yaw: -.12, pitch: .03, y: 1.12, z: 0, d: 9, cx: 0, cy: 0 }, goal = { ...cam }; let pos = 0, speed = 0, W = 0, H = 0, ppm = 200, ratio = Math.min(devicePixelRatio || 1, touchy ? 1.75 : 2), last = 0, slow = 0, dirty = true, raf = 0, drawn = 0, turn = 0, tick = 0;
  const tilt = { x: 0, y: 0 }, lean = { x: 0, y: 0 }, pushed = { a: 0, b: 0 }, fingers = new Map(); let dragging = null;

  function frame() {
    W = innerWidth; H = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); camera.aspect = W / H;
    const wide = W > H, box = e => e.getBoundingClientRect(); let l = 0, r = W, t = box(document.querySelector('header')).bottom, b = H - 8, fit;
    if (mode === 'hall') { b = box($('panel')).top - 6; fit = [Math.min(1.36, 1.1 + W / 4000), 2.0]; }
    else { const c = box($('card')); fit = [.62, .7]; if (wide) { r = c.left; t = 8; } else { t = 0; b = c.top; fit = [.6, .47]; } }
    const w = Math.max(120, r - l), h = Math.max(120, b - t), tan = 2 * Math.tan(camera.fov * Math.PI / 360), hallView = mode === 'hall';
    Object.assign(goal, hallView ? { yaw: -.13, pitch: .035, y: .98, z: .2 } : { yaw: 0, pitch: wide ? .3 : .27, y: wide ? 1.2 : 1.265, z: .2 }, { d: Math.max(fit[0] * H / (tan * w), fit[1] * H / (tan * h)) + (hallView ? .3 : .08), cx: (l + r) / 2 - W / 2, cy: (t + b) / 2 - H / 2 });
    ppm = H / (tan * goal.d); if (calm.matches) Object.assign(cam, goal);
  }
  const put = i => i + N * Math.round((pos - i) / N);

  // ---- pointers: drag the row, tap a machine, tap the tube to pause, work the real stick and buttons.
  const pick = e => { nd.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2); ray.setFromCamera(nd, camera); const h = ray.intersectObjects(machines.flatMap(m => m.hit), false)[0]; return h && { name: h.object.name, i: h.object.userData.i, uv: h.uv }; };
  function stickTo(f, dx, dy) {
    const m = Math.hypot(dx, dy), max = 44; if (m > max) { f.x += dx * (1 - max / m); f.y += dy * (1 - max / m); dx *= max / m; dy *= max / m; }
    const on = m > 13, ax = Math.abs(dx), ay = Math.abs(dy), d = !on ? null : ax > ay ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    if (d !== f.dir) { f.dir = d; if (d) step(d); }
    for (const q in held) hold(q, q === d);
  }
  canvas.addEventListener('pointerdown', e => {
    wake(); const h = pick(e), mine = h && h.i === index, f = { x: e.clientX, y: e.clientY, x0: e.clientX, moved: 0, h, t: e.timeStamp }; try { canvas.setPointerCapture(e.pointerId); } catch {}
    if (mine && (h.name === 'a' || h.name === 'b')) { f.role = h.name; press(h.name); }
    else if (mine && h.name === 'stick') f.role = 'stick';
    else { f.role = 'row'; f.from = pos; dragging = f; f.trail = [[e.timeStamp, e.clientX]]; }
    if (f.role === 'b') return; fingers.set(e.pointerId, f);
  });
  canvas.addEventListener('pointermove', e => {
    const f = fingers.get(e.pointerId); if (!f) { if (e.pointerType === 'mouse') { const h = pick(e); canvas.style.cursor = h && (mode === 'hall' || h.name !== 'body') ? 'pointer' : 'grab'; } return; }
    f.moved = Math.max(f.moved, Math.abs(e.clientX - f.x0));
    if (f.role === 'stick') stickTo(f, e.clientX - f.x, e.clientY - f.y);
    else if (f.role === 'row') { f.trail.push([e.timeStamp, e.clientX]); if (f.trail.length > 6) f.trail.shift(); if (f.moved > 6) { pos = f.from - (e.clientX - f.x) / (ppm * GAP); speed = 0; const near = Math.round(pos); if (near !== goalPos) { body.classList.add('moved'); play('step'); setGoal(near); } } }
  });
  function up(e) {
    const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId); if (f.role === 'stick') { stickTo(f, 0, 0); if (f.moved < 6) walk(1); }
    if (f.role === 'row') { dragging = null; if (f.moved > 6) { const [t0, x0] = f.trail[0], v = (e.clientX - x0) / Math.max(16, e.timeStamp - t0) * 1000, side = -Math.sign(e.clientX - f.x), start = Math.round(f.from); let to = Math.round(pos - clamp(v * .16 / (ppm * GAP), -1, 1)); if (Math.abs(pos - f.from) < 1) to = Math.abs(e.clientX - f.x) > 30 ? start + side : start; /* a short swipe is always exactly one machine */ if (to !== goalPos) { body.classList.add('moved'); setGoal(to); } } else if (e.type === 'pointerup' && f.h) { if (f.h.i !== index) goTo(f.h.i); else if (mode === 'hall') enter(); else if (f.h.name === 'screen') pause(); } }
  }
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  let wheel = 0; canvas.addEventListener('wheel', e => { e.preventDefault(); if (e.timeStamp - wheel < 190) return; const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (Math.abs(d) > 8) { wheel = e.timeStamp; walk(Math.sign(d)); } }, { passive: false });

  function screens(t, all) {
    const mine = machines[index]; if (mode === 'view') crt.view(mine.g, clock, items[index], data.experience); else crt.poster(mine.g, t, items[index], Math.abs(pos - goalPos) < .4, games); if (blink > 0) crt.noise(mine.g, Math.min(1, blink * 6)); mine.map.needsUpdate = true;
    if ((mode === 'hall' || all) && (all || (!(++tick % 3) && Math.abs(speed) < 1.5))) { turn = turn % 6 + 1; for (const k of all ? [-3, -2, -1, 1, 2, 3] : [[-1, 1, -2, 2, -1, 1][turn - 1]]) { const i = mod(index + k), m = machines[i]; if (i !== index) { crt.poster(m.g, t + i * 1.3, items[i], false, games); m.map.needsUpdate = true; } } }
  }
  // where the glass of a machine is on the page, in pixels
  function tubeRect(m) {
    const glass = m.hit[m.hit.length - 1], b = glass.geometry.boundingBox || (glass.geometry.computeBoundingBox(), glass.geometry.boundingBox), xs = [], ys = []; camera.updateMatrixWorld(); glass.updateWorldMatrix(true, false);
    for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) { V.set(x, y, b.max.z).applyMatrix4(glass.matrixWorld).project(camera); xs.push((V.x + 1) / 2 * W); ys.push((1 - V.y) / 2 * H); }
    xs.sort((a, b) => a - b); ys.sort((a, b) => a - b); const x = xs[1], y = ys[1], w = xs[2] - x, h = ys[2] - y, k = .035; return [x + w * k, y + h * k, w * (1 - 2 * k), h * (1 - 2 * k)];
  }
  function advance(dt, t) {
    clock += dt; blink = Math.max(0, blink - dt); if (repeatDir && held[repeatDir] && (repeatIn -= dt) <= 0 && Math.abs(pos - goalPos) < .5) { repeatIn = .2; step(repeatDir); }
    // critically damped spring: starts on the same frame, settles in about a third of a second
    if (!(dragging && dragging.moved > 6)) { const w = 13, x = pos - goalPos, k = Math.exp(-w * dt), c = speed + w * x; if (calm.matches) { pos = goalPos; speed = 0; } else { pos = goalPos + (x + c * dt) * k; speed = (speed - w * c * dt) * k; } }
    const k = calm.matches ? 1 : 1 - Math.exp(-dt * 6.5); for (const q in cam) cam[q] += (goal[q] - cam[q]) * k;
    const x = pos * GAP, yaw = cam.yaw + clamp(speed * .012, -.1, .1) * (mode === 'hall' ? 1 : 0), cp = Math.cos(cam.pitch); camera.position.set(x + Math.sin(yaw) * cp * cam.d, cam.y + Math.sin(cam.pitch) * cam.d, cam.z + Math.cos(yaw) * cp * cam.d); camera.lookAt(x, cam.y, cam.z); camera.setViewOffset(W, H, -cam.cx, -cam.cy, W, H);
    machines.forEach((m, i) => { const slot = put(i); if (m.slot !== slot) { m.slot = slot; m.root.position.x = slot * GAP; dirty = true; } const f = clamp(1 - Math.abs(slot - pos) * 1.1, 0, 1); m.light(f); const u = m.crt.uniforms.near; u.value += ((mode === 'view' && i === index ? 1 : 0) - u.value) * k; m.pool.material.opacity = .16 + f * .3; m.crt.uniforms.roll.value = 1 - (t * .13 + i * .3) % 1.2; });
    const now = Math.round(pos); if (now !== hall.at) { hall.at = now; dirty = true; } hall.follow(dirty ? x : (hall.x ?? x), machines[index].tint); if (dirty) hall.x = x; hall.light?.(x);
    const still = mode === 'view' && items[index].tape && Math.abs(pos - goalPos) < .004 && Math.abs(cam.d - goal.d) < .01; if (still) layTape(items[index], tubeRect(machines[index])); else if (tape) dropTape();
    // The room follows the machine you stop at
    if (Math.abs(pos - goalPos) < .55 && !(dragging && dragging.moved > 6) && worlds.go(items[index].slug, Math.round(goalPos) * GAP, calm.matches)) play('world');
    if (worlds.step(dt, t, mode === 'view', H * ratio / 900 * 3.4)) dirty = true;
    const m = machines[index]; tilt.x += (lean.x - tilt.x) * (1 - Math.exp(-dt * 30)); tilt.y += (lean.y - tilt.y) * (1 - Math.exp(-dt * 30)); m.stick.rotation.set(-tilt.y * .34, tilt.x * .34, 0);
    for (const b of ['a', 'b']) { pushed[b] = Math.max(0, pushed[b] - dt * 7); m.buttons[b].position.z = .002 - .008 * Math.min(1, pushed[b]); }
  }
  function paint(t, all) { if (all || t - drawn > 1 / 50 || t < drawn) { screens(t, all); drawn = t; } if (dirty) { renderer.shadowMap.needsUpdate = true; dirty = false; } renderer.render(scene, camera); }
  // Attract mode, like a real cabinet: until somebody touches it, the row walks by itself and shows a new world each time
  let alone = !calm.matches && !location.hash, wait = 2.4; const awake = () => { alone = false; $('title').setAttribute('aria-live', 'polite'); };
  for (const e of ['pointerdown', 'keydown', 'wheel', 'touchstart', 'focusin']) addEventListener(e, awake, { capture: true, passive: true });
  function attract(dt) { if (!alone || mode !== 'hall' || (wait -= dt) > 0) return; wait = 5; const url = location.href; setGoal(goalPos + 1); history.replaceState(null, '', url); }
  function loop(ms) {
    raf = requestAnimationFrame(loop); const t = ms / 1000, raw = last ? t - last : .016; last = t; attract(Math.min(.05, raw)); advance(Math.min(.05, raw), t); paint(t);
    slow = slow * .95 + (raw > .024 ? .05 : 0); if (slow > .55 && ratio > .8) { ratio = Math.max(.8, ratio - .3); slow = 0; frame(); }
  }
  addEventListener('resize', frame); document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); last = 0; release(); if (document.hidden) crt.onlyPlay(null); else { rolling(); raf = requestAnimationFrame(loop); } });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); location.search = '?no3d'; });
  setTimeout(async () => {
    const late = new Promise(r => setTimeout(r, 5000)); await Promise.race([Promise.all(['20px Bowlby', '20px Jersey', '700 20px Figtree'].map(f => document.fonts.load(f))), late]);
    const [skins] = await Promise.all([Promise.all(items.map(p => livery(p.slug))), Promise.race([crt.loadStills(games), late])]), build = machineFactory();
    items.forEach((p, i) => { const c = document.createElement('canvas'); c.width = crt.SW; c.height = crt.SH; const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.minFilter = THREE.LinearMipmapLinearFilter; map.anisotropy = 4; const m = build(skins[i], map); m.map = map; m.g = c.getContext('2d', { alpha: false }); m.tint = new THREE.Color(SKINS[p.slug].trim); m.pool = hall.ground(m.root, SKINS[p.slug].trim); m.hit.forEach(h => { h.userData.i = i; }); scene.add(m.root); machines.push(m); });
    fromHash(); pos = goalPos; body.classList.add('ready'); frame(); Object.assign(cam, goal); if (!calm.matches) { cam.d *= 1.22; cam.yaw = -.34; } advance(0, 0); items.forEach((p, i) => { crt.poster(machines[i].g, i, p, false, games); machines[i].map.needsUpdate = true; }); rolling(); paint(0, true); raf = requestAnimationFrame(loop);
    // paint the other worlds while nothing else is happening, so the first walk never stutters
    const queue = [...worlds.all], later = window.requestIdleCallback || (f => setTimeout(f, 60)); (function next() { const slug = queue.shift(); if (!slug) return; worlds.make(slug); worlds.pictures(slug).forEach(p => renderer.initTexture(p)); if (queue.length === 6) renderer.compile(scene, camera); later(next); })();
  });
  const where = (name, k = 0) => { const m = machines[mod(index + k)]; (name === 'stick' ? m.stick : name === 'screen' ? m.hit[m.hit.length - 1] : m.buttons[name]).getWorldPosition(V).project(camera); return [(V.x + 1) / 2 * W, (1 - V.y) / 2 * H]; };
  // step(): lets the tests drive the picture without waiting for real time
  window.cabinet = { step(sec, dt = 1 / 30) { cancelAnimationFrame(raf); for (let i = 0; i < sec / dt; i++) { last += dt; advance(dt, last); } dirty = true; paint(last, true); }, state: () => ({ mode, index, pos, goalPos, video: items[index].vid ? [crt.clip(items[index].media).paused, crt.clip(items[index].media).readyState] : null }), world: () => worlds.now, info: () => renderer.info.render, where };
  return { frame, push(b) { pushed[b] = 1.4; }, lean(h) { lean.x = (h.right ? 1 : 0) - (h.left ? 1 : 0); lean.y = (h.up ? 1 : 0) - (h.down ? 1 : 0); } };
}
