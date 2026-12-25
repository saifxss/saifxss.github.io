import * as THREE from '../../vendor/three.module.min.js';
import { SKINS, ORDER, HOME } from './skins.js';
import { livery } from './art.js';
import { machineFactory } from './machine.js';
import { buildHall, GAP } from './hall.js';
import * as crt from './screen.js';
import { play, wake, isMuted, setMuted } from './sound.js';
import { createWall } from './games/wall.js';
import { createTikto } from './games/tikto.js';
import germs from './games/germs.js';
import wizards from './games/wizards.js';
import ark from './games/ark.js';
import kick from './games/kick.js';
import road from './games/road.js';
import night from './games/night.js';

const $ = id => document.getElementById(id), body = document.body, calm = matchMedia('(prefers-reduced-motion: reduce)');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), clamp = THREE.MathUtils.clamp;
const setURL = u => { try { history.replaceState(null, '', u); } catch {} };
const data = await (await fetch('data/portfolio.json')).json();

// What you do on each machine, in a few words, and the game behind it.
const PLAY = {
  [HOME]: ['Break the bricks', () => createWall(data.experience, data.profile.email)], 'the-amazing-saniboy': ['Spray the germs', germs], maleficus: ['Burn the wizards', wizards], 'tikto-king': ['Beat the AI', createTikto],
  'alberts-ark-idle': ['Sail to land', ark], 'draft-fever-bowl': ['Kick field goals', kick], 'the-plooshies': ['Cross the road', road], 'shells-and-tails': ['Run, then freeze', night],
};
const REPEATS = new Set(['tikto-king', 'the-plooshies']);
const items = ORDER.map(slug => {
  const [verb, make] = PLAY[slug]; if (slug === HOME) return { slug, verb, make, title: 'My career', line: 'Four studios, 9+ shipped titles. Break a row to see what I did there.' };
  const p = data.projects.find(q => q.slug === slug);
  const line = slug === 'the-amazing-saniboy' ? 'Out on Google Play, 100,000+ downloads. I built the UI, gameplay and store.' : { maleficus: 'Multiplayer spell arena for PC. I rebuilt its code and its player setup.', 'tikto-king': 'Mobile board game. I wrote the AI you play against and the turn system.', 'alberts-ark-idle': 'Out on Steam. I built the levels, coins and progress.', 'draft-fever-bowl': 'Football manager for Steam. I built all of its UI.', 'the-plooshies': 'Party game in the browser. I added the online multiplayer.', 'shells-and-tails': 'Four players on one screen. I built the four mini games.' }[slug];
  return { ...p, verb, make, line };
});
const N = items.length, mod = i => ((i % N) + N) % N;

let goalPos = 0, index = 0, mode = 'hall', game = null, clock = 0, blink = 0;
const held = { left: false, right: false, up: false, down: false, a: false }; let repeatDir = null, repeatIn = 0;
const three = start3D();

// ---------- words ----------
$('mail').href = `mailto:${data.profile.email}`; $('cv').href = data.profile.resume;
$('dots').innerHTML = items.map((p, i) => `<li><button type="button" data-go="${i}" aria-label="${esc(p.title)}" title="${esc(p.title)}" style="--c:${SKINS[p.slug].body}"></button></li>`).join('');
const lower = s => s.replace(/ · (.)/, (_, c) => ', ' + (s.includes('· UI') ? c : c.toLowerCase()));
function words() {
  const p = items[index], list = a => `<ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`, s = SKINS[p.slug];
  for (const e of [$('panel'), $('card')]) { e.style.setProperty('--tone', s.dark); e.style.setProperty('--trim', s.trim); }
  $('title').textContent = p.title; $('line').textContent = p.line; $('play-verb').textContent = p.verb; $('card-title').textContent = p.title;
  if (p.slug === HOME) $('card-body').innerHTML = `<p class="lead">${data.profile.shippedTitles}+ shipped titles. Building games since ${data.profile.buildingSince}, in studios since ${data.profile.professionalSince}.</p>` + data.experience.map(e => `<h3>${esc(e.studio)}</h3><p class="when">${esc(e.role)}, ${esc(e.dates.replace(' – ', ' to ').replace('Present', 'now'))}</p>${list(e.bullets)}`).join('') + `<h3>Tools I use</h3><p>${esc([...new Set(data.skills.slice(0, 7).flatMap(q => q.items))].join(', '))}</p><p><a href="mailto:${esc(data.profile.email)}">${esc(data.profile.email)}</a></p>`;
  else $('card-body').innerHTML = `<p class="lead">${esc(p.summary)}</p><p class="when">${esc(lower(p.role))}${p.studio ? `, ${esc(p.studio)}` : ''}</p><p class="when">${esc(lower(p.statusLabel))}</p>${three ? '' : `<img src="cabinet/art/${p.slug}-screen.webp" alt="${esc(p.title)}">`}<h3>The problem</h3><p>${esc(p.challenge)}</p><h3>What I did</h3>${list(p.approach)}<h3>The result</h3><p>${esc(p.outcome)}</p>${p.link ? `<p><a href="${esc(p.link)}" target="_blank" rel="noopener">${esc(p.linkLabel)}</a></p>` : ''}${three ? '<p class="when">The small game on this machine was made for this page. It is not the original game.</p>' : ''}`;
  $('card-body').scrollTop = 0; document.querySelectorAll('[data-go]').forEach((b, i) => b.toggleAttribute('aria-current', i === index));
}
function openCard(on) { body.classList.toggle('open', on); $('more').setAttribute('aria-expanded', String(on)); three?.frame(); }
function setGoal(pos, quiet) {
  goalPos = pos; const i = mod(pos); if (i === index && !quiet) return; index = i; words(); clock = 0; crt.onlyPlay(items[index].vid && mode === 'hall' ? items[index].media : null); if (!quiet) setURL('#' + items[index].slug);
}
const walk = d => { body.classList.add('moved'); play('step'); setGoal(goalPos + d); };
const goTo = i => { let d = mod(i - index); if (d > N / 2) d -= N; if (d) walk(d); };
function start() {
  if (mode === 'game' || !three) return; wake(); play('coin'); document.activeElement?.blur?.(); openCard(false); body.classList.add('moved');
  for (const k in held) held[k] = false; game = items[index].make(); mode = 'game'; body.dataset.mode = 'game'; clock = 0; blink = .16; crt.onlyPlay(null); three.frame();
}
function leave() { if (mode !== 'game') return; play('back'); game = null; mode = 'hall'; body.dataset.mode = 'hall'; clock = 0; blink = .16; if (items[index].vid) crt.onlyPlay(items[index].media); three.frame(); }

// ---------- one set of actions for keys, mouse and touch ----------
function press(b) { wake(); three?.push(b); play('button'); if (b === 'b') return mode === 'game' ? leave() : openCard(!body.classList.contains('open')); if (mode === 'game') { held.a = true; game.hold(held); game.a(); } else start(); }
function letGo() { held.a = false; game?.hold(held); }
function step(d) { if (mode === 'game') { game.dir(d); return; } if (d === 'left') walk(-1); if (d === 'right') walk(1); }
function hold(d, on) { if (held[d] === on) return; held[d] = on; if (on) { repeatDir = d; repeatIn = .26; } else if (repeatDir === d) repeatDir = null; game?.hold(held); three?.lean(held); }
const release = () => { for (const d of ['left', 'right', 'up', 'down']) hold(d, false); letGo(); };

const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyA: 'left', KeyQ: 'left', KeyD: 'right', KeyW: 'up', KeyZ: 'up', KeyS: 'down' }, OK = ['Space', 'Enter', 'KeyJ'];
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const d = KEYS[e.code], on = document.activeElement, typing = on && on !== body && on.matches('button,a');
  if (d) { if (on?.id === 'card-body' && (d === 'up' || d === 'down')) return; e.preventDefault(); if (!e.repeat) { wake(); hold(d, true); if (three) step(d); else if (d === 'left' || d === 'right') walk(d === 'left' ? -1 : 1); } }
  else if (OK.includes(e.code) && !typing) { e.preventDefault(); if (!e.repeat) press('a'); }
  else if (['Escape', 'KeyB', 'Backspace'].includes(e.code) && !e.repeat) { if (mode === 'game') { e.preventDefault(); press('b'); } else openCard(false); }
  else if (e.code === 'KeyM' && !e.repeat) sound();
});
addEventListener('keyup', e => { const d = KEYS[e.code]; if (d) hold(d, false); else if (OK.includes(e.code)) letGo(); });
addEventListener('blur', release);
const label = () => { $('sound').textContent = isMuted() ? 'Sound off' : 'Sound on'; $('sound').setAttribute('aria-pressed', String(!isMuted())); };
function sound() { wake(); setMuted(!isMuted()); label(); } label();
$('sound').onclick = sound; $('play').onclick = start; $('leave').onclick = () => press('b'); $('more').onclick = () => openCard(!body.classList.contains('open')); $('close').onclick = () => { openCard(false); $('more').focus(); };
$('prev').onclick = () => { wake(); walk(-1); }; $('next').onclick = () => { wake(); walk(1); }; $('dots').onclick = e => { const b = e.target.closest('[data-go]'); if (b) { wake(); goTo(+b.dataset.go); } };
addEventListener('click', e => { if (e.detail) e.target.closest('button')?.blur(); }); // Space stays the A button after a mouse click
const fromHash = () => { const i = items.findIndex(p => '#' + p.slug === location.hash); if (i >= 0 && i !== index) { if (mode === 'game') leave(); setGoal(goalPos + mod(i - index)); } return i; };
addEventListener('hashchange', fromHash);
if (!three) { body.classList.add('flat'); fromHash(); }
words();

// ---------- the hall ----------
function start3D() {
  if (new URLSearchParams(location.search).has('no3d')) return null;
  const canvas = $('stage'), touchy = matchMedia('(pointer: coarse)').matches; let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch { return null; }
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.04; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .1, 30), hall = buildHall(scene, renderer), machines = [], ray = new THREE.Raycaster(), nd = new THREE.Vector2(), V = new THREE.Vector3();
  const cam = { yaw: -.12, pitch: .03, y: 1.12, z: 0, d: 9, cx: 0, cy: 0 }, goal = { ...cam }; let pos = 0, speed = 0, W = 0, H = 0, ppm = 200, ratio = Math.min(devicePixelRatio || 1, touchy ? 1.75 : 2), last = 0, slow = 0, dirty = true, raf = 0, drawn = 0, turn = 0, tick = 0;
  const tilt = { x: 0, y: 0 }, lean = { x: 0, y: 0 }, pushed = { a: 0, b: 0 }, fingers = new Map(); let dragging = null;

  function frame() {
    W = innerWidth; H = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); camera.aspect = W / H;
    const wide = W > H, thumbs = touchy && mode === 'game', box = e => e.getBoundingClientRect(); let l = 0, r = W, t = box(document.querySelector('header')).bottom, b = H - 8, fit;
    if (mode === 'hall') { b = box($('panel')).top - 6; if (body.classList.contains('open') && W > 860) r = box($('card')).left; fit = [Math.min(1.36, 1.1 + W / 4000), 2.0]; }
    else if (thumbs && wide) { l = 150; r = W - 150; t = 6; b = H - 4; fit = [.64, .72]; } else { b = H - (thumbs ? 196 : 14); t = wide ? 12 : t; fit = [.64, .72]; }
    const w = Math.max(120, r - l), h = Math.max(120, b - t), tan = 2 * Math.tan(camera.fov * Math.PI / 360), hallView = mode === 'hall';
    Object.assign(goal, hallView ? { yaw: -.13, pitch: .035, y: .98, z: .2 } : { yaw: 0, pitch: .3, y: 1.2, z: .2 }, { d: Math.max(fit[0] * H / (tan * w), fit[1] * H / (tan * h)) + (hallView ? .3 : .08), cx: (l + r) / 2 - W / 2, cy: (t + b) / 2 - H / 2 });
    ppm = H / (tan * goal.d); if (calm.matches) Object.assign(cam, goal);
  }
  const put = i => i + N * Math.round((pos - i) / N);

  // ---- pointers. Hall: drag the row, tap a machine. Game: touch the tube, or left thumb stick and right thumb A.
  const pick = e => { nd.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2); ray.setFromCamera(nd, camera); const h = ray.intersectObjects(machines.flatMap(m => m.hit), false)[0]; return h && { name: h.object.name, i: h.object.userData.i, uv: h.uv }; };
  const tube = h => [h.uv.x * crt.SW, (1 - h.uv.y) * crt.SH];
  function stickTo(f, dx, dy) {
    const m = Math.hypot(dx, dy), max = 44; if (m > max) { f.x += dx * (1 - max / m); f.y += dy * (1 - max / m); dx *= max / m; dy *= max / m; }
    const on = m > 13, ax = Math.abs(dx), ay = Math.abs(dy), d = !on ? null : ax > ay ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    if (d !== f.dir) { f.dir = d; if (d) step(d); }
    const both = on && mode === 'game' && Math.min(ax, ay) > .42 * Math.max(ax, ay); hold('left', on && dx < 0 && (d === 'left' || both)); hold('right', on && dx > 0 && (d === 'right' || both)); hold('up', on && dy < 0 && (d === 'up' || both)); hold('down', on && dy > 0 && (d === 'down' || both)); if (d) repeatDir = d;
    if (f.pad) $('knob').style.transform = `translate(${dx}px,${dy}px)`;
  }
  canvas.addEventListener('pointerdown', e => {
    wake(); const h = pick(e), mine = h && h.i === index, f = { x: e.clientX, y: e.clientY, x0: e.clientX, moved: 0, h, t: e.timeStamp }; try { canvas.setPointerCapture(e.pointerId); } catch {}
    if (mine && (h.name === 'a' || h.name === 'b')) { f.role = h.name; press(h.name); }
    else if (mine && h.name === 'stick') f.role = 'stick';
    else if (mode === 'game') {
      if (mine && h.name === 'screen' && game.tap) { f.role = 'tube'; game.tap(...tube(h)); }
      else if (e.pointerType !== 'mouse') { if (e.clientX < W / 2) { f.role = 'stick'; f.pad = true; } else { f.role = 'a'; $('thumb-a').classList.add('on'); press('a'); } }
      else if (mine && h.name === 'screen') { f.role = 'a'; press('a'); }
    } else { f.role = 'row'; f.from = pos; dragging = f; f.trail = [[e.timeStamp, e.clientX]]; }
    if (f.role === 'b') return; fingers.set(e.pointerId, f);
  });
  canvas.addEventListener('pointermove', e => {
    const f = fingers.get(e.pointerId); if (!f) { if (e.pointerType === 'mouse') { const h = pick(e); canvas.style.cursor = h && (mode === 'hall' || h.name !== 'body') ? 'pointer' : mode === 'hall' ? 'grab' : 'default'; } return; }
    f.moved = Math.max(f.moved, Math.abs(e.clientX - f.x0));
    if (f.role === 'stick') stickTo(f, e.clientX - f.x, e.clientY - f.y);
    else if (f.role === 'tube') { const h = pick(e); if (h?.name === 'screen') game?.drag?.(...tube(h)); }
    else if (f.role === 'row' && mode === 'hall') { f.trail.push([e.timeStamp, e.clientX]); if (f.trail.length > 6) f.trail.shift(); if (f.moved > 6) { pos = f.from - (e.clientX - f.x) / (ppm * GAP); speed = 0; const near = Math.round(pos); if (near !== goalPos) { body.classList.add('moved'); play('step'); setGoal(near); } } }
  });
  function up(e) {
    const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId); if (f.role === 'stick') { stickTo(f, 0, 0); $('knob').style.transform = ''; if (f.moved < 6 && !f.pad && mode === 'hall') walk(1); }
    if (f.role === 'a') { $('thumb-a').classList.remove('on'); letGo(); } if (f.role === 'tube') game?.drop?.();
    if (f.role === 'row') { dragging = null; if (mode !== 'hall') return; if (f.moved > 6) { const [t0, x0] = f.trail[0], v = (e.clientX - x0) / Math.max(16, e.timeStamp - t0) * 1000, side = -Math.sign(e.clientX - f.x), start = Math.round(f.from); let to = Math.round(pos - clamp(v * .16 / (ppm * GAP), -1, 1)); if (Math.abs(pos - f.from) < 1) to = Math.abs(e.clientX - f.x) > 30 ? start + side : start; /* a short swipe is always exactly one machine */ if (to !== goalPos) { body.classList.add('moved'); setGoal(to); } } else if (e.type === 'pointerup' && f.h) { if (f.h.i === index) begin(); else goTo(f.h.i); } }
  }
  const begin = () => start(); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  let wheel = 0; canvas.addEventListener('wheel', e => { e.preventDefault(); if (mode !== 'hall' || e.timeStamp - wheel < 190) return; const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (Math.abs(d) > 8) { wheel = e.timeStamp; walk(Math.sign(d)); } }, { passive: false });

  function screens(t, all) {
    const mine = machines[index]; if (mode === 'game') game.draw(mine.g, clock); else crt.poster(mine.g, t, items[index], Math.abs(pos - goalPos) < .4); if (blink > 0) crt.noise(mine.g, Math.min(1, blink * 6)); mine.map.needsUpdate = true;
    if (mode === 'hall' && (all || (!(++tick % 3) && Math.abs(speed) < 1.5))) { turn = turn % 6 + 1; for (const k of all ? [-3, -2, -1, 1, 2, 3] : [[-1, 1, -2, 2, -1, 1][turn - 1]]) { const i = mod(index + k), m = machines[i]; if (i !== index) { crt.poster(m.g, t + i * 1.3, items[i], false); m.map.needsUpdate = true; } } }
  }
  function advance(dt, t) {
    clock += dt; blink = Math.max(0, blink - dt); if (mode === 'game') { game.step(dt); if (repeatDir && held[repeatDir] && REPEATS.has(items[index].slug) && (repeatIn -= dt) <= 0) { repeatIn = .13; game.dir(repeatDir); } } else if (repeatDir && held[repeatDir] && (repeatIn -= dt) <= 0 && Math.abs(pos - goalPos) < .5) { repeatIn = .2; step(repeatDir); }
    // critically damped spring: starts on the same frame, settles in about a third of a second
    if (!(dragging && dragging.moved > 6)) { const w = 13, x = pos - goalPos, k = Math.exp(-w * dt), c = speed + w * x; if (calm.matches) { pos = goalPos; speed = 0; } else { pos = goalPos + (x + c * dt) * k; speed = (speed - w * c * dt) * k; } }
    const k = calm.matches ? 1 : 1 - Math.exp(-dt * 6.5); for (const q in cam) cam[q] += (goal[q] - cam[q]) * k;
    const x = pos * GAP, yaw = cam.yaw + clamp(speed * .012, -.1, .1) * (mode === 'hall' ? 1 : 0), cp = Math.cos(cam.pitch); camera.position.set(x + Math.sin(yaw) * cp * cam.d, cam.y + Math.sin(cam.pitch) * cam.d, cam.z + Math.cos(yaw) * cp * cam.d); camera.lookAt(x, cam.y, cam.z); camera.setViewOffset(W, H, -cam.cx, -cam.cy, W, H);
    machines.forEach((m, i) => { const slot = put(i); if (m.slot !== slot) { m.slot = slot; m.root.position.x = slot * GAP; dirty = true; } const f = clamp(1 - Math.abs(slot - pos) * 1.1, 0, 1); m.light(f); m.pool.material.opacity = .16 + f * .3; m.crt.uniforms.roll.value = 1 - (t * .13 + i * .3) % 1.2; });
    const now = Math.round(pos); if (now !== hall.at) { hall.at = now; dirty = true; } hall.follow(dirty ? x : (hall.x ?? x), machines[index].tint); if (dirty) hall.x = x; hall.light?.(x);
    const m = machines[index]; tilt.x += (lean.x - tilt.x) * (1 - Math.exp(-dt * 30)); tilt.y += (lean.y - tilt.y) * (1 - Math.exp(-dt * 30)); m.stick.rotation.set(-tilt.y * .34, tilt.x * .34, 0);
    for (const b of ['a', 'b']) { pushed[b] = b === 'a' && held.a ? 1 : Math.max(0, pushed[b] - dt * 7); m.buttons[b].position.z = .002 - .008 * Math.min(1, pushed[b]); }
  }
  function paint(t, all) { if (all || t - drawn > 1 / 50 || t < drawn) { screens(t, all); drawn = t; } if (dirty) { renderer.shadowMap.needsUpdate = true; dirty = false; } renderer.render(scene, camera); }
  function loop(ms) {
    raf = requestAnimationFrame(loop); const t = ms / 1000, raw = last ? t - last : .016; last = t; advance(Math.min(.05, raw), t); paint(t);
    slow = slow * .95 + (raw > .024 ? .05 : 0); if (slow > .55 && ratio > .8) { ratio = Math.max(.8, ratio - .3); slow = 0; frame(); }
  }
  addEventListener('resize', frame); document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); last = 0; release(); if (document.hidden) crt.onlyPlay(null); else { if (mode === 'hall' && items[index].vid) crt.onlyPlay(items[index].media); raf = requestAnimationFrame(loop); } });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); location.search = '?no3d'; });
  setTimeout(async () => {
    const late = new Promise(r => setTimeout(r, 5000)); await Promise.race([Promise.all(['20px Bowlby', '20px Jersey', '700 20px Figtree'].map(f => document.fonts.load(f))), late]);
    const [skins] = await Promise.all([Promise.all(items.map(p => livery(p.slug))), Promise.race([crt.loadStills(items.filter(i => i.slug !== HOME)), late])]), build = machineFactory();
    items.forEach((p, i) => { const c = document.createElement('canvas'); c.width = crt.SW; c.height = crt.SH; const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.minFilter = THREE.LinearMipmapLinearFilter; map.anisotropy = 4; const m = build(skins[i], map); m.map = map; m.g = c.getContext('2d', { alpha: false }); m.tint = new THREE.Color(SKINS[p.slug].trim); m.pool = hall.ground(m.root, SKINS[p.slug].trim); m.hit.forEach(h => { h.userData.i = i; }); scene.add(m.root); machines.push(m); });
    fromHash(); pos = goalPos; body.classList.add('ready'); frame(); Object.assign(cam, goal); if (!calm.matches) { cam.d *= 1.22; cam.yaw = -.34; } advance(0, 0); items.forEach((p, i) => { crt.poster(machines[i].g, i, p, false); machines[i].map.needsUpdate = true; }); crt.onlyPlay(items[index].vid ? items[index].media : null); paint(0, true); raf = requestAnimationFrame(loop);
  });
  const where = (name, k = 0) => { const m = machines[mod(index + k)]; (name === 'stick' ? m.stick : name === 'screen' ? m.hit[m.hit.length - 1] : m.buttons[name]).getWorldPosition(V).project(camera); return [(V.x + 1) / 2 * W, (1 - V.y) / 2 * H]; };
  // step(): lets the tests drive the picture without waiting for real time
  window.cabinet = { step(sec, dt = 1 / 30) { cancelAnimationFrame(raf); for (let i = 0; i < sec / dt; i++) { last += dt; advance(dt, last); } dirty = true; paint(last, true); }, state: () => ({ mode, index, pos, goalPos, held: { ...held }, game: game?.state() }), info: () => renderer.info.render, where, game: () => game };
  return { frame, push(b) { pushed[b] = 1.4; }, lean(h) { lean.x = (h.right ? 1 : 0) - (h.left ? 1 : 0); lean.y = (h.up ? 1 : 0) - (h.down ? 1 : 0); } };
}
