import * as THREE from '../../vendor/three.module.min.js';
import { SKINS, ORDER, HOME } from './skins.js';
import { livery, canvasTexture } from './art.js';
import { buildMachine } from './machine.js';
import { buildPatio } from './patio.js';
import * as crt from './screen.js';
import { createTikto } from './tikto.js';
import { createWall } from './wall.js';
import { play, wake, isMuted, setMuted } from './sound.js';

const $ = id => document.getElementById(id), body = document.body;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const data = await (await fetch('data/portfolio.json')).json();
const SHORT = { released: 'Out now', unreleased: 'Not released yet' };
const items = ORDER.map(slug => {
  if (slug === HOME) return { slug, title: 'Career wall', short: 'Four studios, one brick breaker', game: 'wall' };
  const p = data.projects.find(q => q.slug === slug);
  return { ...p, short: slug === 'the-amazing-saniboy' ? '100,000+ downloads on Google Play' : p.status === 'released' ? 'Released on Steam' : `${p.platform}, ${p.year}`, game: slug === 'tikto-king' ? 'tikto' : null,
    pages: [{ head: 'The problem', body: [p.challenge] }, { head: 'What I did', body: p.approach }, { head: 'The result', body: [p.outcome] }] };
});

let index = 0, mode = 'attract', page = 0, clock = 0, pageAt = 0, game = null, blink = 0;
const setURL = u => { try { history.replaceState(null, '', u); } catch {} };
const held = { left: false, right: false, up: false, down: false };
const three = start3D();

// ---------- the written side: always readable, works without 3D ----------
$('mail').href = `mailto:${data.profile.email}`; $('cv').href = data.profile.resume;
$('games').innerHTML = items.map((p, i) => `<li><button type="button" data-go="${i}">${esc(p.title)}</button></li>`).join('');
function card() {
  const p = items[index], list = a => `<ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  $('card').style.setProperty('--tone', SKINS[p.slug].dark); $('card').style.setProperty('--trim', SKINS[p.slug].trim);
  $('card-title').textContent = p.title; $('card-count').textContent = `${index + 1} of ${items.length}`;
  $('card-play').hidden = !p.game || !three; $('card-play').textContent = p.game === 'tikto' ? 'Play against the AI' : 'Play the brick breaker';
  if (p.slug === HOME) {
    $('card-lead').textContent = `${data.profile.shippedTitles}+ shipped titles. Building games since ${data.profile.buildingSince}, in studios since ${data.profile.professionalSince}.`;
    $('card-more').innerHTML = data.experience.map(e => `<h3>${esc(e.studio)}</h3><p class="when">${esc(e.role)}, ${esc(e.dates.replace(' – ', ' to ').replace('Present', 'now'))}</p>${list(e.bullets)}`).join('') + `<h3>Tools I use</h3><p>${esc([...new Set(data.skills.slice(0, 7).flatMap(s => s.items))].join(', '))}</p><p><a href="mailto:${esc(data.profile.email)}">${esc(data.profile.email)}</a></p>`;
  } else {
    $('card-lead').textContent = p.summary;
    $('card-more').innerHTML = `<p class="when">${esc(p.role.replace(/ · (.)/, (_, c) => p.role.includes('· UI') ? ', ' + c : ', ' + c.toLowerCase()))}${p.studio ? `, ${esc(p.studio)}` : ''}</p><p class="when">${esc(p.statusLabel.replace(/ · (.)/, (_, c) => ', ' + c.toLowerCase()))}</p>${three ? '' : `<img src="cabinet/art/${p.slug}-screen.webp" alt="${esc(p.title)}">`}<h3>The problem</h3><p>${esc(p.challenge)}</p><h3>What I did</h3>${list(p.approach)}<h3>The result</h3><p>${esc(p.outcome)}</p>${p.link ? `<p><a href="${esc(p.link)}" target="_blank" rel="noopener">${esc(p.linkLabel)}</a></p>` : ''}`;
  }
  $('card-scroll').scrollTop = 0;
  document.querySelectorAll('[data-go]').forEach((b, i) => b.toggleAttribute('aria-current', i === index));
}
function setMode(next) {
  mode = next; body.dataset.mode = next; clock = 0; blink = .18;
  const now = items[index]; crt.onlyPlay(next === 'select' && now.vid ? now.media : null);
  $('leave').textContent = next === 'game' ? 'Leave the game' : 'Step back'; three?.frame();
}
function go(i, dir = 1) {
  index = (i + items.length) % items.length; game = null; body.classList.remove('open'); $('card-toggle').setAttribute('aria-expanded', 'false');
  setMode('select'); card(); three?.wear(items[index].slug, dir); setURL('#' + items[index].slug);
}
function coin() { if (mode !== 'attract') return; wake(); if (!three) return go(0); if (three.coin(() => go(0))) play('coin'); }
function press(b) {
  wake(); three?.push(b); play('button');
  if (mode === 'attract') return b === 'a' ? coin() : undefined;
  if (b === 'b') { if (mode === 'select') { if (three) { setMode('attract'); three.wear(HOME, -1); setURL(location.pathname + location.search); } } else { game = null; play('back'); setMode('select'); } return; }
  const p = items[index];
  if (mode === 'game') return game.a();
  if (mode === 'select') { if (p.game) startGame(); else { page = 0; pageAt = 0; play('page'); setMode('story'); } return; }
  if (++page >= p.pages.length) setMode('select'); else { clock = 0; blink = .1; } play('page');
}
function startGame() { wake(); body.classList.remove('open'); game = items[index].game === 'tikto' ? createTikto() : createWall(data.experience, data.profile.email); setMode('game'); }
function move(d) {
  wake(); play('stick');
  if (mode === 'game') return game.dir(d);
  if (mode === 'story') { if (d === 'right' || d === 'down') press('a'); else if (page) { page--; clock = 0; play('page'); } return; }
  if (mode === 'attract') return;
  if (d === 'right' || d === 'down') { play('spin'); go(index + 1, 1); } else { play('spin'); go(index - 1, -1); }
}
const hold = (d, on) => { held[d] = on; game?.hold?.(held); three?.lean(held); };

const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down' };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const d = KEYS[e.code], focus = document.activeElement, typing = focus && focus !== body && focus.matches('button,a');
  if (d) { if (!three || (focus?.id === 'card-scroll' && (d === 'up' || d === 'down'))) return; e.preventDefault(); if (!e.repeat) { hold(d, true); move(d); } else if (mode === 'game' && items[index].game === 'tikto') move(d); }
  else if ((e.code === 'Space' || e.code === 'Enter') && !typing && !e.repeat) { e.preventDefault(); press('a'); }
  else if ((e.code === 'Escape' || e.code === 'KeyB' || e.code === 'Backspace') && !e.repeat) { if (mode !== 'attract') { e.preventDefault(); press('b'); } }
  else if (e.code === 'KeyM') toggleSound();
});
addEventListener('keyup', e => { const d = KEYS[e.code]; if (d) hold(d, false); });
addEventListener('blur', () => { for (const d in held) held[d] = false; hold('left', false); });
function toggleSound() { wake(); setMuted(!isMuted()); label(); }
function label() { $('sound').textContent = isMuted() ? 'Sound off' : 'Sound on'; $('sound').setAttribute('aria-pressed', String(!isMuted())); }
label(); $('sound').onclick = toggleSound; $('coin').onclick = coin; $('leave').onclick = () => press('b'); $('card-play').onclick = startGame;
$('next').onclick = () => { wake(); play('spin'); go(index + 1, 1); }; $('prev').onclick = () => { wake(); play('spin'); go(index - 1, -1); };
$('card-toggle').onclick = () => $('card-toggle').setAttribute('aria-expanded', String(body.classList.toggle('open')));
$('games').onclick = e => { const b = e.target.closest('[data-go]'); if (b) { wake(); play('spin'); const i = +b.dataset.go; go(i, i < index ? -1 : 1); } };
addEventListener('click', e => { if (e.detail) e.target.closest('button')?.blur(); }); // so Space stays the A button after a mouse click
const fromHash = () => { const i = items.findIndex(p => '#' + p.slug === location.hash); if (i >= 0 && (mode === 'attract' || i !== index)) go(i); return i >= 0; };
addEventListener('hashchange', fromHash);

if (!three) { body.classList.add('flat'); go(0); }
card();

// ---------- the machine ----------
function start3D() {
  if (new URLSearchParams(location.search).has('no3d')) return null;
  const canvas = $('stage'); let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch { return null; }
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.02; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .1, 40), patio = buildPatio(scene, renderer);
  const tube = document.createElement('canvas'); tube.width = crt.SW; tube.height = crt.SH; const g = tube.getContext('2d', { alpha: false });
  const map = new THREE.CanvasTexture(tube); map.colorSpace = THREE.SRGBColorSpace; map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter; map.anisotropy = 4;
  const machine = buildMachine(map); scene.add(machine.root);
  const coinMesh = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .005, 36).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#f2c14a', metalness: 1, roughness: .22, emissive: '#6a4300', emissiveIntensity: .5 })); coinMesh.visible = false; coinMesh.castShadow = true; scene.add(coinMesh);

  // yaw, pitch, what to look at, and how much of the world must fit in the free part of the page
  const POSES = {
    attract: { yaw: -.5, pitch: .1, at: [0, .97, 0], fit: [1.35, 2.12] },
    select: { yaw: -.3, pitch: .13, at: [0, 1.27, .08], fit: [1.06, 1.42] },
    story: { yaw: 0, pitch: .3, at: [0, 1.2, .2], fit: [.62, .72] },
    game: { yaw: 0, pitch: .3, at: [0, 1.2, .2], fit: [.62, .72] },
  };
  const cam = { yaw: -.75, pitch: .16, x: 0, y: 1, z: 0, d: 7, cx: 0, cy: 0 }, goal = { ...cam }, user = { yaw: 0, pitch: 0 };
  let W = 0, H = 0, dusk = 0, duskGoal = 0, spin = 0, spinGoal = 0, pending = null, wearing = HOME, tilt = { x: 0, y: 0 }, tiltGoal = { x: 0, y: 0 }, pushed = { a: 0, b: 0 }, ratio = Math.min(devicePixelRatio || 1, 2), last = 0, slow = 0, coinRun = null, dirty = true, raf = 0, first = true, screenAt = 0;
  function frame() {
    W = innerWidth; H = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); camera.aspect = W / H;
    const p = POSES[mode], wide = W > 860 || W > H, small = wide && (W <= 860 || H <= 520), left = small ? 14 : 236, right = small ? 296 : 392, top = 64; let l = 0, r = W, t = top, b = H - 12;
    if (wide) { if (mode === 'attract') { l = W * (small ? .42 : .36); r = W * (small ? .9 : .82); t = small ? 10 : 40; } else if (mode === 'select') { l = left; r = W - right; t = small ? 10 : 40; } else { l = left; r = W - right; if (small) t = 8; } }
    else { const sheet = mode === 'attract' ? 214 : mode === 'select' ? 172 : 74; b = H - sheet; }
    const w = Math.max(120, r - l), h = Math.max(120, b - t), tan = 2 * Math.tan(camera.fov * Math.PI / 360);
    Object.assign(goal, { yaw: p.yaw, pitch: p.pitch, x: p.at[0], y: p.at[1], z: p.at[2], d: Math.max(p.fit[0] * H / (tan * w), p.fit[1] * H / (tan * h)) + (mode === 'attract' || mode === 'select' ? .4 : .1), cx: (l + r) / 2 - W / 2, cy: (t + b) / 2 - H / 2 });
    user.yaw = user.pitch = 0; duskGoal = mode === 'attract' ? 0 : 1; dirty = true;
    if (first || calm.matches) { Object.assign(cam, goal); if (first && mode === 'attract' && !calm.matches) cam.yaw -= .5; }
  }
  const put = slug => livery(slug).then(l => { if (wearing === slug) { machine.wear(l); patio.tint(l.skin.trim); dirty = true; } });
  function wear(slug, dir) {
    if (slug === wearing) return; wearing = slug; livery(slug);
    if (calm.matches) return put(slug);
    spinGoal += Math.PI * 2 * dir; pending = { slug, at: spinGoal - Math.PI * dir, dir }; // repaint while its back is turned
  }

  // Pointer: drag the stick, press the buttons, touch the screen, or walk around the machine
  const ray = new THREE.Raycaster(), nd = new THREE.Vector2(); let grab = null;
  const pick = e => { nd.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2); ray.setFromCamera(nd, camera); return ray.intersectObjects(machine.hit, false)[0]; };
  const at = h => [h.uv.x * crt.SW, (1 - h.uv.y) * crt.SH];
  canvas.addEventListener('pointerdown', e => {
    const h = pick(e), name = h?.object.name; canvas.setPointerCapture(e.pointerId); wake(); grab = { name, x: e.clientX, y: e.clientY, yaw: user.yaw, pitch: user.pitch, dir: null, moved: 0 };
    if (name === 'screen' && mode === 'game') game.tap?.(...at(h)); else if (name === 'a' || name === 'b') { press(name); }
  });
  canvas.addEventListener('pointermove', e => {
    if (!grab) { const n = pick(e)?.object.name; canvas.style.cursor = n && !(n === 'coin' && mode !== 'attract') ? 'pointer' : 'grab'; return; }
    const dx = e.clientX - grab.x, dy = e.clientY - grab.y; grab.moved = Math.max(grab.moved, Math.hypot(dx, dy));
    if (grab.name === 'stick') {
      const m = Math.hypot(dx, dy), d = m < 14 ? null : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      if (d !== grab.dir) { if (grab.dir) hold(grab.dir, false); grab.dir = d; if (d) { hold(d, true); move(d); } }
    } else if (grab.name === 'screen' && mode === 'game') { const h = pick(e); if (h?.object.name === 'screen') game.drag?.(at(h)[0]); }
    else if (mode === 'attract' || mode === 'select') { user.yaw = THREE.MathUtils.clamp(grab.yaw - dx * .006, -1.0, 1.55); user.pitch = THREE.MathUtils.clamp(grab.pitch + dy * .003, -.14, .4); }
  });
  const release = e => {
    if (!grab) return; const { name, dir, moved } = grab; if (dir) hold(dir, false); grab = null;
    if (e.type === 'pointerup' && moved < 8) { if (mode === 'attract' && (name === 'coin' || name === 'screen')) coin(); else if (name === 'screen' && mode !== 'game') press('a'); else if (name === 'stick') { const r = canvas.getBoundingClientRect(); const v = new THREE.Vector3(); machine.stick.getWorldPosition(v).project(camera); move(e.clientX < (v.x + 1) / 2 * r.width ? 'left' : 'right'); } }
  };
  canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);

  function draw(t) {
    const p = items[index];
    if (mode === 'attract') crt.attract(g, clock, items.filter(i => i.slug !== HOME)); else if (mode === 'select') crt.select(g, clock, p, index, items.length); else if (mode === 'story') crt.story(g, clock, p, page); else game.draw(g, clock);
    if (blink > 0) crt.noise(g, Math.min(1, blink * 6)); map.needsUpdate = true;
  }
  function advance(dt, t) {
    clock += dt; blink = Math.max(0, blink - dt); if (mode === 'game') game.step(dt);
    const k = 1 - Math.exp(-dt * 3.6), snap = calm.matches ? 1 : k;
    for (const key in cam) cam[key] += (goal[key] + (key === 'yaw' ? user.yaw : key === 'pitch' ? user.pitch : 0) - cam[key]) * (grab && (key === 'yaw' || key === 'pitch') ? 1 - Math.exp(-dt * 16) : snap);
    const cp = Math.cos(cam.pitch); camera.position.set(cam.x + Math.sin(cam.yaw) * cp * cam.d, cam.y + Math.sin(cam.pitch) * cam.d, cam.z + Math.cos(cam.yaw) * cp * cam.d); camera.lookAt(cam.x, cam.y, cam.z); camera.setViewOffset(W, H, -cam.cx, -cam.cy, W, H);
    if (Math.abs(duskGoal - dusk) > .001) { dusk = calm.matches ? duskGoal : THREE.MathUtils.clamp(dusk + Math.sign(duskGoal - dusk) * dt / 1.9, 0, 1); if (Math.abs(duskGoal - dusk) < .01) dusk = duskGoal; dirty = true; const e = dusk * dusk * (3 - 2 * dusk); patio.setDusk(e); machine.glow(e); body.classList.toggle('dusk', dusk > .5); }
    if (spin !== spinGoal) { spin += (spinGoal - spin) * (1 - Math.exp(-dt * 8)); if (Math.abs(spinGoal - spin) < .004) { spin = spinGoal = 0; } machine.root.rotation.y = spin; const hop = Math.abs(Math.sin(Math.min(1, Math.abs(spinGoal - spin) / 6.283) * Math.PI)); machine.root.position.y = hop * .05; dirty = true; }
    if (pending && (spin === 0 || (spin - pending.at) * pending.dir >= 0)) { put(pending.slug); pending = null; }
    for (const a of ['x', 'y']) tilt[a] += (tiltGoal[a] - tilt[a]) * (1 - Math.exp(-dt * 26)); machine.stick.rotation.set(-tilt.y * .34, tilt.x * .34, 0);
    for (const b of ['a', 'b']) { pushed[b] = Math.max(0, pushed[b] - dt * 7); machine.buttons[b].position.z = .002 - .008 * Math.min(1, pushed[b]); }
    if (coinRun) {
      coinRun.t += dt / .95; const q = Math.min(1, coinRun.t), v = new THREE.Vector3(); machine.slot.getWorldPosition(v); const e = q * q * (3 - 2 * q);
      coinMesh.position.set(v.x + (1 - e) * .34, v.y + (1 - e) * .1 + Math.sin(q * Math.PI) * .42, v.z + (1 - e) * .75 - Math.max(0, q - .92) * .5); coinMesh.rotation.set((1 - e) * 16, (1 - e) * 5, 0); dirty = true;
      if (q >= 1) { coinMesh.visible = false; const done = coinRun.done; coinRun = null; done(); }
    }
    machine.reject.color.setScalar(mode === 'attract' ? .8 + .35 * Math.sin(t * 4.5) : .55); machine.crt.uniforms.roll.value = 1 - (t * .13) % 1.2; machine.crt.uniforms.power.value = .98 + .02 * Math.sin(t * 60);
  }
  function render(t) { if (t - screenAt > 1 / 31 || t < screenAt) { draw(t); screenAt = t; } if (dirty) { renderer.shadowMap.needsUpdate = true; dirty = false; } renderer.render(scene, camera); }
  function loop(ms) {
    raf = requestAnimationFrame(loop); const t = ms / 1000, raw = last ? t - last : .016; last = t; advance(Math.min(.05, raw), t); render(t);
    slow = slow * .95 + (raw > .03 ? .05 : 0); if (slow > .6 && ratio > 1) { ratio = Math.max(1, ratio - .35); slow = 0; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); }
  }
  renderer.shadowMap.autoUpdate = false; addEventListener('resize', () => { frame(); });
  document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); last = 0; if (document.hidden) crt.onlyPlay(null); else { if (mode === 'select' && items[index].vid) crt.onlyPlay(items[index].media); raf = requestAnimationFrame(loop); } });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); location.search = '?no3d'; });
  (async () => {
    const fonts = Promise.all(['20px Bowlby', '20px Jersey'].map(f => document.fonts.load(f)));
    const late = new Promise(r => setTimeout(r, 4000)); await Promise.race([fonts, late]);
    patio.setDusk(0); machine.glow(0); await put(HOME); frame(); await Promise.race([crt.loadStills(items.filter(i => i.slug !== HOME)), late]);
    first = false; if (!fromHash()) setMode('attract'); body.classList.add('ready'); raf = requestAnimationFrame(loop);
    for (const slug of ORDER) { await new Promise(r => setTimeout(r, 250)); await livery(slug); }
  })();
  // step(): lets the tests drive the picture without waiting for real time
  window.cabinet = { step(sec, dt = 1 / 30) { cancelAnimationFrame(raf); for (let i = 0; i < sec / dt; i++) { last += dt; advance(dt, last); } draw(last); dirty = true; render(last); }, state: () => ({ mode, index, page, wearing, dusk, game: game?.state() }), info: () => renderer.info.render, tiltAt(name) { const v = new THREE.Vector3(); (name === 'stick' ? machine.stick : name === 'coin' ? machine.slot : machine.buttons[name]).getWorldPosition(v).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; }, game: () => game };
  return { frame, wear, push(b) { pushed[b] = 1.4; }, lean(h) { tiltGoal.x = (h.right ? 1 : 0) - (h.left ? 1 : 0); tiltGoal.y = (h.up ? 1 : 0) - (h.down ? 1 : 0); }, coin(done) { if (coinRun) return false; if (calm.matches) { done(); return true; } coinMesh.visible = true; coinRun = { t: 0, done }; return true; } };
}
