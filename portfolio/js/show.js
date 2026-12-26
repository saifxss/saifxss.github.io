import * as THREE from '../../vendor/three.module.min.js';
import { SKINS, HOME } from '../../cabinet/js/skins.js';
import { livery, cover, canvasTexture } from '../../cabinet/js/art.js';
import { machineFactory } from '../../cabinet/js/machine.js';
import { buildHall, GAP } from '../../cabinet/js/hall.js';
import { buildWorlds } from '../../cabinet/js/worlds.js';
import * as crt from '../../cabinet/js/screen.js';
import { play, wake, setLoud } from './sound.js';

// One machine greets you. Scrolling turns it around, and it comes back as the first of seven games.
// The scroll position is the only truth: arrows, names, keys and swipes just move the scroll.
const ORDER = ['the-amazing-saniboy', 'maleficus', 'tikto-king', 'alberts-ark-idle', 'draft-fever-bowl', 'the-plooshies', 'shells-and-tails'];
const LINES = {
  'the-amazing-saniboy': '100,000+ downloads and 4.7 stars. I built the UI, the gameplay and the store.', maleficus: 'Multiplayer spell arena. I rebuilt its code and the way players join and pick spells.', 'tikto-king': 'Board games on mobile. I wrote the AI you play against and the turn system.', 'alberts-ark-idle': 'An idle clicker about a giant bird. I built the levels, the coins and the progress.',
  'draft-fever-bowl': 'A football manager made by 20+ people. I built all of its UI.', 'the-plooshies': 'A party game in the browser. I added the online multiplayer.', 'shells-and-tails': 'Four players on one screen. I built its four mini games.',
};
const SHOTS = { 'tikto-king': [1], 'draft-fever-bowl': [1, 2, 3, 4, 5, 6], 'the-plooshies': [1, 2], 'shells-and-tails': [1] };
const touchy = matchMedia('(pointer: coarse)').matches, FIRST = touchy ? .95 : 1.15, EACH = touchy ? .75 : .8; // in screens of scroll. One gesture always moves exactly one stop: the opening, each game, the rest of the page
const $ = id => document.getElementById(id), clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), plain = s => s.replaceAll(' · ', ', ');

export async function start({ flat }) {
  const root = document.documentElement, stage = $('stage'), show = $('show'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const data = await (await fetch('data/portfolio.json')).json(), games = ORDER.map(slug => { const p = data.projects.find(q => q.slug === slug); return { ...p, line: LINES[slug], shots: SHOTS[slug], tape: p.vid ? null : p.link?.match(/youtube\.com\/watch\?v=([\w-]+)/)?.[1] }; }), N = games.length, me = { slug: HOME }, mod = i => ((i % N) + N) % N;
  const canvas = $('scene'); let renderer; try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch { return flat(); }
  show.style.setProperty('--screens', FIRST + EACH * (N - 1) + 1); show.style.setProperty('--first', FIRST);
  let index = 0, reveal = 0, mode = 'page', clock = 0, blink = 0, seen = true, pushed = false, bow = false, host = stage;

  // ---------- scroll ----------
  let H = stage.clientHeight, W = stage.clientWidth, SH = H; const depth = () => (scrollY - show.offsetTop) / SH, place = i => Math.round(show.offsetTop + (FIRST + EACH * i) * SH);
  const jump = top => { glide = null; scrollTo({ top, behavior: 'instant' }); }, end = () => show.offsetTop + show.offsetHeight, stops = () => [0, ...games.map((_, i) => place(i)), end()];
  let glide = null; // the one scroll animation: { to, stop }
  function go(stop, exact) {
    const all = stops(); stop = clamp(stop, 0, N + 1); const to = Math.min(exact ?? all[stop], root.scrollHeight - innerHeight), from = scrollY, turnAround = Math.min(from, to) < all[1] - 4; if (Math.abs(to - from) < 1) { glide = null; return; } if (calm) { jump(to); return; }
    const me = glide = { to, stop }, t0 = performance.now(), ms = turnAround ? 1500 : stop > N || from > all[N] + 4 ? 850 : 680 + 90 * Math.min(4, Math.abs(to - from) / (EACH * SH) - 1);
    (function run(now) { if (glide !== me) return; const t = clamp((now - t0) / ms, 0, 1), k = turnAround ? t * t * (3 - 2 * t) : t < .3 ? t * t / .51 : 1 - (1 - t) ** 3 * .823 / .343; scrollTo({ top: from + (to - from) * (t >= 1 ? 1 : k), behavior: 'instant' }); if (t < 1) requestAnimationFrame(run); else glide = null; })(t0);
  }
  const at = () => { if (glide) return glide.stop; let best = 0; stops().forEach((y, i, a) => { if (Math.abs(y - scrollY) < Math.abs(a[best] - scrollY)) best = i; }); return best; };
  function toGame(i) { if (mode === 'view') { if (i < 0 || i >= N) return; index = i; words(); begin(); clock = 0; blink = .16; play('step'); return; } go(i + 1); }
  const step = d => { wake(); toGame((mode === 'view' ? index : at() - 1) + d); };
  // the wheel: one gesture, one stop. A trackpad keeps sending after the fingers left, so a fading tail never counts as a new gesture
  const w = { t: -1e4, avg: 0, sum: 0, from: -1e4, held: false };
  addEventListener('wheel', e => {
    if (e.ctrlKey || mode === 'view' || !ready || root.classList.contains('list')) return; const side = Math.abs(e.deltaX) > Math.abs(e.deltaY) && reveal > .9 && seen, d = (side ? e.deltaX : e.deltaY) * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? H : 1), now = e.timeStamp, gap = now - w.t, E = end(), size = Math.abs(d); if (!d) return;
    const fresh = gap > 170, rolling = now - w.from > 950 && size > 40 && size >= w.avg * .97, harder = now - w.from > 520 && size > w.avg * 1.7 + 14; w.t = now; w.avg = fresh ? size : w.avg * .8 + size * .2; if (fresh || rolling || harder) { w.sum = 0; w.held = false; }
    if (!glide && scrollY >= E - 1 && !w.held && !(d < 0 && scrollY + d < E)) return; e.preventDefault(); if (w.held) return;
    if (!glide && scrollY > E + 4) { go(N + 1); w.held = true; w.from = now; return; }
    w.sum += d; if (Math.abs(w.sum) < 22) return; w.held = true; w.from = now; wake(); go(at() + Math.sign(d));
  }, { passive: false });
  // the finger: the page follows it, and letting go moves one stop. Below the games the phone scrolls as usual
  let finger = null, below = false; const loosePage = () => mode === 'view' || !ready || root.classList.contains('list');
  addEventListener('touchstart', e => { finger = null; below = scrollY >= end() - 1 && !glide; if (loosePage() || below || e.touches.length > 1) return; const t = e.touches[0]; finger = { x: t.clientX, y: t.clientY, top: scrollY, stop: at(), t: e.timeStamp, way: 0 }; }, { passive: true });
  addEventListener('touchmove', e => {
    const f = finger; if (!f) return; if (e.touches.length > 1) { finger = null; return; } const t = e.touches[0], dy = f.y - t.clientY; if (!f.way) { if (!dy && t.clientX === f.x) return; f.way = Math.abs(dy) >= Math.abs(t.clientX - f.x) ? 1 : 2; if (f.way === 1 && f.stop === 0 && scrollY < 1 && dy < 0) f.way = 2; if (f.way === 1) { glide = null; f.top = scrollY; } }
    if (f.way !== 1 || !e.cancelable) return; e.preventDefault(); f.by = dy; if (!calm) scrollTo({ top: clamp(f.top + dy, 0, end()), behavior: 'instant' });
  }, { passive: false });
  const letGo = () => { const f = finger; finger = null; if (f?.way !== 1) return; wake(); go(f.stop + (Math.abs(f.by || 0) > 26 ? Math.sign(f.by) : 0)); }; addEventListener('touchend', letGo); addEventListener('touchcancel', letGo);
  // a hard swipe back up from the text ends at the last game, not somewhere in the middle
  addEventListener('scroll', () => { if (!below || glide || finger || loosePage() || scrollY >= end() - 2) return; below = false; root.style.overflow = 'hidden'; go(N); requestAnimationFrame(() => { root.style.overflow = ''; }); }, { passive: true });
  // the scroll bar can stop anywhere: finish the move to the nearest stop
  let rest = 0; const settle = () => { if (glide || finger || mode === 'view' || !ready || root.classList.contains('list') || scrollY >= end() - 1) return; if (!stops().some(y => Math.abs(y - scrollY) < 2)) go(at()); };
  if ('onscrollend' in window) addEventListener('scrollend', () => { clearTimeout(rest); rest = setTimeout(settle, 60); }); else addEventListener('scroll', () => { clearTimeout(rest); rest = setTimeout(settle, 220); }, { passive: true });
  let along = 0; // which machine the scroll is at, 2.5 is halfway between the third and the fourth
  function read() {
    if (mode === 'view') return; const s = depth(), k = (s - FIRST) / EACH; reveal = clamp((s - .06) / (FIRST - .2), 0, 1); const i = clamp(Math.round(k), 0, N - 1); along = clamp(k, 0, N - 1); seen = s < show.offsetHeight / SH - .002; root.classList.toggle('past', scrollY > end() - 70); closing();
    if (i !== index) { index = i; clock = 0; words(); play('step'); }
    const r = reveal; stage.style.setProperty('--hero', clamp(1 - r * 3.2, 0, 1).toFixed(3)); stage.style.setProperty('--row', clamp((r - .82) * 6, 0, 1).toFixed(3)); stage.classList.toggle('row', r > .86); stage.classList.toggle('hello', r < .3); stage.classList.toggle('moving', r >= .3 && r <= .86);
  }
  // at the end of the page his machine comes back, next to the contact lines
  let bowK = 0; const encore = $('encore');
  function closing() {
    if (!ready || mode === 'view') return; const r = encore.getBoundingClientRect(), near = !seen && r.height > 0 && r.top < innerHeight * 1.1; bowK = ease((innerHeight - r.top) / (Math.min(r.height, innerHeight) * .92)); if (near === bow || (!near && !seen)) return; bow = near; host = bow ? encore : stage; host.prepend(canvas); worlds.go(bow ? HOME : ORDER[index], bow ? 0 : index * GAP, true); hello.map.needsUpdate = true; dirty = true; frame(); Object.assign(cam, bow ? views.bow : views.row);
  }
  addEventListener('scroll', read, { passive: true });

  // ---------- words ----------
  const list = a => `<ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  function words() {
    const p = games[index]; $('title').textContent = p.title; $('line').textContent = p.line; $('state').textContent = `${plain(p.statusLabel)}, ${p.year}`; const l = $('link'); l.hidden = !p.link; if (p.link) { l.href = p.link; l.textContent = p.linkLabel; }
    $('names').querySelectorAll('button').forEach((b, i) => { b.toggleAttribute('aria-current', i === index); }); stage.style.setProperty('--tone', SKINS[p.slug].trim); $('prev').disabled = mode === 'view' && index === 0; $('next').disabled = mode === 'view' && index === N - 1;
    if (mode !== 'view') return; $('card-title').textContent = p.title;
    $('card-body').innerHTML = `<p class="lead">${esc(p.summary)}</p><p class="quiet">${esc(plain(p.role))}${p.studio ? `, ${esc(p.studio)}` : ''}</p><p class="quiet">${esc(plain(p.statusLabel))}. ${esc(p.platform)}, ${esc(p.year)}.</p>${p.link ? `<p><a class="btn full" href="${esc(p.link)}" target="_blank" rel="noopener">${esc(p.linkLabel)}</a></p>` : ''}<h3>The problem</h3><p>${esc(p.challenge)}</p><h3>What I did</h3>${list(p.approach)}<h3>The result</h3><p>${esc(p.outcome)}</p><h3>Made with</h3><p>${esc(p.tech.join(', '))}</p>`; $('card-body').scrollTop = 0;
  }
  // ---------- up close ----------
  const tapeURL = (id, auto) => `https://www.youtube-nocookie.com/embed/${id}?${new URLSearchParams({ rel: 0, playsinline: 1, enablejsapi: 1, ...(auto && { autoplay: 1, mute: 1, loop: 1, playlist: id }) })}`; let tape = null, blocked = false;
  document.addEventListener('securitypolicyviolation', e => { if (/youtube/.test(e.blockedURI)) { blocked = true; dropTape(); } });
  function dropTape() { tape?.el.remove(); tape = null; }
  function layTape(p, rect) { if (blocked) return; if (tape?.slug !== p.slug) { dropTape(); const el = document.createElement('iframe'); el.id = 'tape'; el.title = `${p.title}, video`; el.allow = 'autoplay; fullscreen; encrypted-media'; el.referrerPolicy = 'strict-origin-when-cross-origin'; el.src = tapeURL(p.tape, !calm); tape = { el, slug: p.slug }; canvas.after(el); } const at = rect.map(Math.round).join(); if (tape.at !== at) { tape.at = at; ['left', 'top', 'width', 'height'].forEach((k, i) => { tape.el.style[k] = `${rect[i]}px`; }); } }
  function begin() { const p = games[index]; crt.loadView(p); if (p.vid) try { crt.clip(p.media).currentTime = 0; } catch {} }
  function enter() { if (mode === 'view' || reveal < .9) return; wake(); play('press'); mode = 'view'; stage.dataset.mode = 'view'; root.classList.add('reading'); jump(place(index)); along = index; clock = 0; blink = .16; words(); begin(); frame(); $('leave').focus({ preventScroll: true }); try { history.scrollRestoration = 'manual'; history.pushState({ view: 1 }, ''); pushed = true; } catch {} }
  function close() { if (mode !== 'view') return; play('back'); mode = 'page'; stage.dataset.mode = 'page'; root.classList.remove('reading'); blink = .16; dropTape(); jump(place(index)); read(); words(); frame(); $('open').focus({ preventScroll: true }); }
  const leave = () => { if (pushed) { pushed = false; try { history.back(); } catch {} } close(); }; addEventListener('popstate', () => { pushed = false; close(); setTimeout(() => { history.scrollRestoration = 'auto'; }, 300); });
  const pause = () => { const p = games[index]; if (!p.vid) return; const v = crt.clip(p.media); stopped = !v.paused; }; let stopped = false;

  // ---------- controls ----------
  $('open').onclick = enter; $('leave').onclick = leave; for (const [id, d] of [['prev', -1], ['next', 1]]) $(id).onclick = () => step(d);
  $('names').onclick = e => { const b = e.target.closest('[data-go]'); if (b) { wake(); toGame(+b.dataset.go); } };
  document.addEventListener('click', e => { const s = e.target.closest('a[href="#experience"],a[href="#skills"],a[href="#contact"]'); if (s && !root.classList.contains('list')) { e.preventDefault(); go(N + 1, document.querySelector(s.getAttribute('href')).getBoundingClientRect().top + scrollY); } });
  document.addEventListener('click', e => { const a = e.target.closest('a[href="#work"],[data-to],a[href="#home"]'); if (!a || root.classList.contains('list')) return; e.preventDefault(); if (a.dataset.to) { index = ORDER.indexOf(a.dataset.to); words(); jump(place(index)); read(); } else go(a.getAttribute('href') === '#home' ? 0 : 1); });
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || !seen || root.classList.contains('list')) return; const on = document.activeElement, free = !on || on === document.body || !on.matches('a,button,summary,input') || on.id === 'open';
    if (e.key === 'Escape' && mode === 'view') { e.preventDefault(); leave(); } else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && depth() > -.1) { e.preventDefault(); if (!e.repeat || Math.abs(pos - index) < .3) step(e.key === 'ArrowRight' ? 1 : -1); }
    else if (mode === 'page' && free && ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' '].includes(e.key) && !(e.key === ' ' && on?.id === 'open') && scrollY < end() - 1) { e.preventDefault(); if (!e.repeat || !glide) go(at() + (e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey) ? -1 : 1)); }
    else if (e.key === 'Enter' && free && !e.repeat) { if (on?.id === 'open') return; e.preventDefault(); if (reveal < .5) toGame(0); else enter(); }
  });
  let loud = false; try { loud = localStorage.getItem('portfolio-sound') === '1'; } catch {} const label = () => { $('sound').textContent = loud ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', String(loud)); setLoud(loud); }; $('sound').hidden = false; label();
  $('sound').onclick = () => { wake(); loud = !loud; try { localStorage.setItem('portfolio-sound', loud ? '1' : '0'); } catch {} label(); play('on'); };

  // ---------- the room ----------
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.04; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .1, 30), hall = buildHall(scene, renderer, true), worlds = buildWorlds(scene, hall, true), row = [], ray = new THREE.Raycaster(), nd = new THREE.Vector2(), V = new THREE.Vector3(); let hello = null;
  const cam = { yaw: -.5, pitch: .02, y: 1, z: 0, d: 7, cx: 0, cy: 0 }, views = {}, goal = { ...cam }, look = { x: 0, y: 0 }, tilt = { x: 0, y: 0 }; let pos = 0, speed = 0, ppm = 200, ratio = Math.min(devicePixelRatio || 1, touchy ? 1.75 : 2), last = 0, slow = 0, dirty = true, raf = 0, turn = 0, tick = 0, drag = null, ready = false;

  // The black room: no wall, and a floor that only shows as a reflection of the machine
  hall.floor.material.envMapIntensity = .25; hall.wall.material.envMapIntensity = 0; hall.wall.material.roughness = 1; const rimA = new THREE.DirectionalLight('#6f9bff', 0), rimB = new THREE.DirectionalLight('#ff7a3c', 0); rimA.position.set(-3.2, 2.6, -2.6); rimB.position.set(3, 1.6, -1.8); scene.add(rimA, rimB); let mirror = null;
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(16, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .8 })); veil.renderOrder = -1; veil.position.y = .0005; scene.add(veil);

  function frame() {
    W = host.clientWidth; H = host.clientHeight; SH = stage.clientHeight; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); camera.aspect = W / H; const S = stage.getBoundingClientRect(), box = e => { const r = e.getBoundingClientRect(); return { l: r.left - S.left, r: r.right - S.left, t: r.top - S.top, b: r.bottom - S.top }; }, wide = W > H * 1.05, tan = 2 * Math.tan(camera.fov * Math.PI / 360);
    const fit = (l, r, t, b, w, h, o) => ({ ...o, d: Math.max(w * H / (tan * Math.max(120, r - l)), h * H / (tan * Math.max(120, b - t))), cx: (l + r) / 2 - W / 2, cy: (t + b) / 2 - H / 2 });
    if (bow) { views.bow = fit(0, W, H * .04, H * .93, 1.5, 1.98, { yaw: -.36, pitch: .03, y: .98, z: 0 }); if (calm) Object.assign(cam, views.bow); return; }
    const hero = box($('hero')), now = box($('now')), top = 64;
    views.hello = wide ? fit(Math.max(hero.r + 10, W * .5), W - W * .03, top, H - 64, 1.35, 1.98, { yaw: -.5, pitch: .02, y: .98, z: 0 }) : fit(0, W, hero.b + 4, H * 1.17, .8, 1.98, { yaw: -.42, pitch: .05, y: .98, z: 0 });
    views.row = fit(wide ? 60 : 0, wide ? W - 60 : W, top - 6, now.t + (wide ? 34 : 14), wide ? 1.3 : .84, 2.06, { yaw: -.12, pitch: .035, y: 1.0, z: .2 }); views.row.d += .25;
    if (mode === 'view') { const c = box($('card')); views.near = wide ? fit(0, c.l, 58, H - 10, .62, .7, { yaw: 0, pitch: .3, y: 1.2, z: .2 }) : fit(0, W, 58, c.t, .6, .46, { yaw: 0, pitch: .27, y: 1.265, z: .2 }); }
    ppm = H / (tan * views.row.d); if (calm) follow(1);
  }
  function follow(k) { const e = ease(reveal); for (const q in goal) goal[q] = bow ? views.bow[q] : mode === 'view' ? views.near[q] : lerp(views.hello[q], views.row[q], e); if (mode === 'page' && !bow) goal.d += Math.sin(reveal * Math.PI) * .9; for (const q in cam) cam[q] += (goal[q] - cam[q]) * k; }
  const slotOf = i => i + N * Math.round((pos - i) / N);

  // ---------- hands: tap a machine, swipe sideways; up and down always scrolls the page ----------
  const pick = e => { const r = canvas.getBoundingClientRect(); nd.set((e.clientX - r.left) / W * 2 - 1, 1 - (e.clientY - r.top) / H * 2); ray.setFromCamera(nd, camera); const h = ray.intersectObjects([...(hello.root.visible ? hello.hit : []), ...row.filter(m => m.root.visible).flatMap(m => m.hit)], false)[0]; return h && { distance: h.distance, name: h.object.name, i: h.object.userData.i }; };
  // a character or a prop, when it stands in front of the machines
  let over = null; const loose = e => { const h = pick(e), u = worlds.under(ray); return u && (!h || u.distance < h.distance) ? u.p : null; };
  canvas.addEventListener('pointerdown', e => { if (!ready || drag || e.button) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from: pos, moved: 0, h: pick(e), p: mode === 'page' && !bow && reveal > .9 ? loose(e) : null, t: e.timeStamp }; try { canvas.setPointerCapture(e.pointerId); } catch {} });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { look.x = e.clientX / innerWidth * 2 - 1; look.y = e.clientY / innerHeight * 2 - 1; } });
  canvas.addEventListener('pointermove', e => { const f = drag; if (!f) { if (ready && e.pointerType === 'mouse') { const p = mode === 'page' && !bow && reveal > .9 ? loose(e) : null; canvas.style.cursor = p || pick(e) ? 'pointer' : ''; if (p && p !== over) worlds.push(p, .5); over = p; } return; } if (f.id !== e.pointerId) return; f.moved = Math.max(f.moved, Math.hypot(e.clientX - f.x, e.clientY - f.y)); if (f.moved > 6 && (f.row || Math.abs(e.clientX - f.x) > Math.abs(e.clientY - f.y)) && reveal > .9 && mode === 'page' && !bow) { pos = clamp(f.from - (e.clientX - f.x) / (ppm * GAP), -.4, N - .6); speed = 0; f.row = true; } });
  function up(e) { const f = drag; if (!f || f.id !== e.pointerId) return; drag = null; const dx = e.clientX - f.x, quick = Math.abs(dx) / Math.max(1, e.timeStamp - f.t) > .3; if (f.row || (mode === 'view' && f.moved > 30)) { if (e.type === 'pointerup' && (Math.abs(dx) > ppm * GAP * .28 || (quick && Math.abs(dx) > 24))) { const i = f.row ? clamp(Math.abs(pos - f.from) > 1 ? Math.round(pos) : index - Math.sign(dx), 0, N - 1) : clamp(index - Math.sign(dx), 0, N - 1); if (i !== index) toGame(i); } return; } if (e.type !== 'pointerup' || f.moved > 9) return; wake(); if (bow) { if (f.h) document.querySelector('.mail').click(); return; } if (f.p && worlds.push(f.p)) { play('touch'); return; } if (reveal < .5) { toGame(0); return; } if (!f.h) return; if (f.h.i !== index) toGame(f.h.i); else if (mode === 'page') enter(); else if (f.h.name === 'screen') pause(); }
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  // ---------- what the tubes show ----------
  const reel = games.filter(p => p.vid), LONG = 4.2; let reelAt = 0;
  function showreel(g, t) { const k = t / LONG, i = Math.floor(k) % reel.length, p = reel[i]; reelAt = i; const v = crt.clip(p.media); g.fillStyle = '#050308'; g.fillRect(0, 0, crt.SW, crt.SH); if (v.readyState >= 2) cover(g, v, 0, 0, crt.SW, crt.SH); else crt.poster(g, t, p, false, games); if (k % 1 < .035) crt.noise(g, .9); g.fillStyle = 'rgba(0,0,0,.76)'; g.fillRect(0, 366, crt.SW, 114); crt.text(g, p.title.toUpperCase(), 320, 414, 46, '#ffffff', 'center'); if (t % 1.2 < .85) crt.text(g, 'SCROLL TO START', 320, 460, 46, '#ffd34d', 'center'); }
  const face = new Image(); face.src = 'popup/art/saif.webp';
  function bye(g, t) { const w = crt.SW, h = crt.SH; g.fillStyle = '#f2a51d'; g.fillRect(0, 0, w, h); g.save(); g.translate(w / 2, h * .62); g.fillStyle = '#e2571f'; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 620, i / 6 * Math.PI + t * .12, (i + .5) / 6 * Math.PI + t * .12); g.fill(); } g.restore(); if (face.naturalWidth) { const k = 1 + Math.sin(t * 1.6) * .008, fh = 388 * k, fw = fh * face.naturalWidth / face.naturalHeight; g.drawImage(face, (w - fw) / 2, h - fh - 40, fw, fh); } g.fillStyle = 'rgba(10,4,14,.86)'; g.fillRect(0, h - 104, w, 104); crt.text(g, 'THANKS FOR PLAYING', w / 2, h - 60, 44, '#ffffff', 'center'); if (t % 1.2 < .85) crt.text(g, 'PRESS TO EMAIL ME', w / 2, h - 18, 40, '#ffd34d', 'center'); }
  function screens(t, all) {
    if (bow) { bye(hello.g, t); hello.map.needsUpdate = true; return; } if (hello.root.visible || all) { showreel(hello.g, t); hello.map.needsUpdate = true; } if (reveal < .4 && !all) return;
    const mine = row[index]; if (mode === 'view') crt.view(mine.g, clock, games[index], data.experience); else crt.poster(mine.g, t, games[index], Math.abs(pos - index) < .4, games); if (blink > 0) crt.noise(mine.g, Math.min(1, blink * 6)); mine.map.needsUpdate = true;
    if (all || (mode === 'page' && !(++tick % 4) && Math.abs(speed) < 1.5)) { turn = (turn + 1) % 4; for (const k of all ? [-3, -2, -1, 1, 2, 3] : [[-1, 1, -2, 2][turn]]) { const i = mod(index + k), m = row[i]; crt.poster(m.g, t + i * 1.3, games[i], false, games); m.map.needsUpdate = true; } }
  }
  function rolling() { const p = games[index], src = !seen || document.hidden ? null : reveal < .5 ? reel[reelAt].media : p.vid && !(mode === 'view' && stopped) ? p.media : null; if (rolling.src !== src) { rolling.src = src; crt.onlyPlay(src); } }
  function tubeRect(m) { const glass = m.hit[m.hit.length - 1], b = glass.geometry.boundingBox || (glass.geometry.computeBoundingBox(), glass.geometry.boundingBox), xs = [], ys = []; camera.updateMatrixWorld(); glass.updateWorldMatrix(true, false); for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) { V.set(x, y, b.max.z).applyMatrix4(glass.matrixWorld).project(camera); xs.push((V.x + 1) / 2 * W); ys.push((1 - V.y) / 2 * H); } xs.sort((a, b) => a - b); ys.sort((a, b) => a - b); const x = xs[1], y = ys[1], w = xs[2] - x, h = ys[2] - y, k = .035; return [x + w * k, y + h * k, w * (1 - 2 * k), h * (1 - 2 * k)]; }

  // ---------- every frame ----------
  let lastReveal = -1;
  function advance(dt, t) {
    const R = bow ? 0 : reveal;
    clock += dt; blink = Math.max(0, blink - dt); const want = mode === 'view' ? index : calm ? index : along; if (!drag?.row) { const w = mode === 'view' ? 12 : 26, x = pos - want, k = Math.exp(-w * dt), c = speed + w * x; if (calm) { pos = want; speed = 0; } else { pos = want + (x + c * dt) * k; speed = (speed - w * c * dt) * k; } }
    const k = calm ? 1 : 1 - Math.exp(-dt * (mode === 'view' ? 6.5 : 9)); follow(k); tilt.x += (look.x - tilt.x) * (1 - Math.exp(-dt * 5)); tilt.y += (look.y - tilt.y) * (1 - Math.exp(-dt * 5));
    const free = mode === 'page' && !calm ? 1 : 0, yaw = cam.yaw + free * (tilt.x * (bow ? .25 : .1) * (1 - R * .6) + clamp(speed * .012, -.1, .1)), pitch = cam.pitch + free * Math.max(-.012, tilt.y * .03), cp = Math.cos(pitch), x = bow ? 0 : pos * GAP; camera.position.set(x + Math.sin(yaw) * cp * cam.d, cam.y + Math.sin(pitch) * cam.d, cam.z + Math.cos(yaw) * cp * cam.d); camera.lookAt(x, cam.y, cam.z); camera.setViewOffset(W, H, -cam.cx, -cam.cy, W, H);
    // the turn: his machine shows its back, and comes round as the first game while the others rise out of the floor
    const angle = calm ? 0 : bow ? (bowK - 1) * Math.PI * 1.1 : ease((reveal - .05) / .8) * Math.PI * 2, swapped = R > (calm ? .5 : .45); if (Math.abs(angle - lastReveal) > .0005) { dirty = true; lastReveal = angle; } hello.root.visible = !swapped; hello.root.rotation.y = -angle; hello.root.position.x = 0;
    row.forEach((m, i) => { const slot = slotOf(i), side = Math.abs(slot - pos), first = i === 0 && reveal < .999, up = first ? 1 : ease((reveal - .56 - Math.min(3, side) * .05) / .28); if (m.slot !== slot) { m.slot = slot; m.root.position.x = slot * GAP; dirty = true; } m.root.visible = swapped && up > .002; m.root.position.y = (up - 1) * 2.05; m.root.rotation.y = first ? -angle : 0; const f = clamp(1 - side * 1.1, 0, 1); m.light(f); const u = m.crt.uniforms.near; u.value += ((mode === 'view' && i === index ? 1 : 0) - u.value) * k; m.pool.material.opacity = (.16 + f * .3) * up; m.crt.uniforms.roll.value = 1 - (t * .13 + i * .3) % 1.2; }); hello.light(1); hello.pool.material.opacity = .5; hello.crt.uniforms.roll.value = 1 - (t * .13) % 1.2;
    const dark = clamp(1 - R * 3, 0, 1); rimA.intensity = 3.2 * (1 - ease(R * 1.3)); rimB.intensity = 2.4 * (1 - ease(R * 1.3)); mirror.visible = veil.visible = dark > 0; mirror.rotation.y = -angle; veil.material.opacity = 1 - .24 * dark; hall.floor.visible = dark <= 0; hello.stick.rotation.set(tilt.y * .3, tilt.x * .3, 0); const now = bow ? 0 : Math.round(pos); if (now !== hall.at) { hall.at = now; dirty = true; } hall.follow(dirty ? x : (hall.x ?? x), swapped ? row[index].tint : hello.tint); if (dirty) hall.x = x; hall.light(x);
    if (bow) {} else if (reveal > .8) { if (Math.abs(pos - index) < .6 && !drag?.row && worlds.go(ORDER[index], index * GAP, calm)) dirty = true; } else if (reveal < .72) worlds.go(HOME, 0, calm);
    if (worlds.step(dt, t, mode === 'view', H * ratio / 900 * 3.4, W < H * .8)) dirty = true;
    const p = games[index]; if (mode === 'view' && p.tape && Math.abs(pos - index) < .004 && Math.abs(cam.d - goal.d) < .01) layTape(p, tubeRect(row[index])); else if (tape) dropTape(); rolling();
  }
  let drawn = 0; function paint(t, all) { if (all || t - drawn > 1 / 45 || t < drawn) { screens(t, all); drawn = t; } if (dirty) { renderer.shadowMap.needsUpdate = true; dirty = false; } renderer.render(scene, camera); }
  function loop(ms) { raf = requestAnimationFrame(loop); const t = ms / 1000, raw = last ? t - last : .016; last = t; if (!seen && !bow) { rolling(); return; } advance(Math.min(.05, raw), t); paint(t); slow = slow * .95 + (raw > .024 ? .05 : 0); if (slow > .55 && ratio > .8) { ratio = Math.max(.8, ratio - .3); slow = 0; frame(); } }
  const watch = new ResizeObserver(() => { if (!ready) return; const i = index, inside = reveal > .9 && seen && depth() < FIRST + EACH * (N - 1) + .3, was = SH; frame(); if (inside && was !== SH) jump(place(i)); read(); }); watch.observe(stage); watch.observe(encore);
  document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); last = 0; rolling(); if (!document.hidden) raf = requestAnimationFrame(loop); });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(raf); if (mode === 'view') close(); crt.onlyPlay(null); flat(); });

  // ---------- load: text first, then his machine, then the row, then the worlds ----------
  read(); words(); const late = new Promise(r => setTimeout(r, 5000)); await Promise.race([Promise.all(['20px Bowlby', '20px Jersey', '700 20px Figtree'].map(f => document.fonts.load(f))), late]);
  const [skins, mine] = await Promise.all([Promise.all(games.map(p => livery(p.slug))), livery(HOME), Promise.race([crt.loadStills(games), late])]), build = machineFactory();
  const make = (l, slug, i) => { const c = document.createElement('canvas'); c.width = crt.SW; c.height = crt.SH; const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.minFilter = THREE.LinearMipmapLinearFilter; map.anisotropy = 4; const m = build(l, map); m.map = map; m.g = c.getContext('2d', { alpha: false }); m.tint = new THREE.Color(SKINS[slug].trim); m.pool = hall.ground(m.root, SKINS[slug].trim); m.hit.forEach(h => { h.userData.i = i; }); scene.add(m.root); return m; };
  let backs; hello = make(mine, HOME, -1); { const back = canvasTexture(512, 1400, (g, w, h) => { g.fillStyle = '#17171d'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { g.fillStyle = '#050507'; g.beginPath(); g.roundRect(96, 110 + i * 34, 320, 15, 7); g.fill(); } g.fillStyle = SKINS[HOME].trim; g.beginPath(); g.roundRect(56, 560, 400, 330, 26); g.fill(); g.fillStyle = '#2a0f1f'; g.textAlign = 'center'; g.font = '58px Bowlby'; g.fillText('KEEP', w / 2, 650); g.fillText('SCROLLING', w / 2, 716); g.beginPath(); g.moveTo(w / 2 - 62, 760); g.lineTo(w / 2 + 62, 760); g.lineTo(w / 2, 846); g.fill(); g.fillStyle = '#6d6f7c'; g.font = '600 34px Figtree'; g.fillText('Built in Tunis', w / 2, 1240); for (const x of [40, 472]) for (const y of [40, 700, 1360]) { g.fillStyle = '#8b8f9c'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); } }); const m = new THREE.Mesh(new THREE.PlaneGeometry(.66, 1.8), new THREE.MeshStandardMaterial({ map: back, roughness: .6, emissive: '#ffffff', emissiveMap: back, emissiveIntensity: .3 })); m.rotation.y = Math.PI; m.position.set(0, .95, -.4235); hello.root.add(m); backs = m; } mirror = hello.root.clone(); mirror.scale.y = -1; mirror.traverse(o => { o.castShadow = false; if (o.material?.blending === THREE.AdditiveBlending || o.material?.depthWrite === false) o.visible = false; }); mirror.renderOrder = -2; scene.add(mirror); games.forEach((p, i) => row.push(make(skins[i], p.slug, i))); row[0].root.add(backs.clone());
  const asked = ORDER.indexOf(location.hash.slice(1)); if (asked >= 0) jump(place(asked)); else if (location.hash === '#work') jump(place(0));
  read(); pos = index; frame(); follow(1); if (!calm && reveal < .1) { cam.d *= 1.12; cam.yaw -= .5; } ready = true; advance(0, 0); games.forEach((p, i) => { crt.poster(row[i].g, i, p, false, games); row[i].map.needsUpdate = true; }); paint(0, true); stage.classList.add('ready'); raf = requestAnimationFrame(loop);
  const idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 300 }) : f => setTimeout(f, 60), queue = [...worlds.all]; (function next() { const slug = queue.shift(); if (!slug) { stage.dataset.all = '1'; return; } worlds.make(slug); worlds.pictures(slug).forEach(p => renderer.initTexture(p)); idle(next); })();
  // For the tests: move time by hand instead of waiting
  window.show = { step(sec, dt = 1 / 30) { cancelAnimationFrame(raf); read(); for (let i = 0; i < sec / dt; i++) { last += dt; advance(dt, last); } dirty = true; paint(last, true); }, state: () => ({ mode, index, pos: +pos.toFixed(3), reveal: +reveal.toFixed(3), world: worlds.now, seen, calls: renderer.info.render.calls }), depth: s => { jump(show.offsetTop + s * SH); }, game: i => jump(place(i)), get gliding() { return !!glide; }, get bow() { return bow; }, worlds, screen: () => tubeRect(reveal < .45 ? hello : row[index]), cam, views, row, hello, scene, camera, renderer, hall };
}
