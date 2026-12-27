import * as THREE from '../../vendor/three.module.min.js';
import { SKINS, HOME } from '../../cabinet/js/skins.js';
import { livery, cover, canvasTexture } from '../../cabinet/js/art.js';
import { machineFactory } from '../../cabinet/js/machine.js';
import { buildHall, GAP } from '../../cabinet/js/hall.js';
import { buildWorlds } from '../../cabinet/js/worlds.js';
import * as crt from '../../cabinet/js/screen.js';
import { buildDesk, buildRear } from './desk.js';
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
// The companies: what stands on the television when no game of theirs can be shown. The skills: where he used them.
const SCORES = { StolenPad: [['5+', 'prototypes built'], ['20+', 'old games updated']] };
const SKILLS = [
  { short: 'Gameplay', made: ['tikto-king', 'shells-and-tails', 'the-amazing-saniboy'] }, { short: 'Interface', made: ['draft-fever-bowl', 'the-plooshies', 'maleficus'] },
  { short: 'Speed', made: ['the-amazing-saniboy', 'alberts-ark-idle', 'the-plooshies'] }, { short: 'Workflow', made: [], score: [['Git', 'shared framework'], ['Docs', 'for the whole team']], at: ['BNJMO'] },
];
const $ = id => document.getElementById(id), clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), plain = s => s.replaceAll(' · ', ', ');

export async function start({ flat, load = () => {} }) {
  const root = document.documentElement, stage = $('stage'), show = $('show'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const data = await (await fetch('data/portfolio.json')).json(), games = ORDER.map(slug => { const p = data.projects.find(q => q.slug === slug); return { ...p, line: LINES[slug], shots: SHOTS[slug], tape: p.vid ? null : p.link?.match(/youtube\.com\/watch\?v=([\w-]+)/)?.[1] }; }), N = games.length, me = { slug: HOME }, mod = i => ((i % N) + N) % N;
  const canvas = $('scene'); let renderer; try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch { return flat(); }
  const bySlug = slug => games.find(p => p.slug === slug), tidy = d => d.replace(' – ', ' to ').replace('Present', 'now'), jobs = data.experience.map(j => ({ ...j, years: tidy(j.dates), made: games.filter(p => p.studio === j.studio), score: SCORES[j.studio] || [] })), skills = data.resume.skills.map((k, i) => ({ ...SKILLS[i], label: k.label.replace(' & ', ' and '), text: k.text, made: SKILLS[i].made.map(bySlug) })), J = jobs.length;
  // the stops, in screens of scroll: the opening, seven games, four companies, the skills, the contact
  const D = [0, ...games.map((_, i) => FIRST + EACH * i)], JOB = N + 1; D.push(D[N] + 1.05); for (let i = 1; i < J; i++) D.push(D[D.length - 1] + EACH); D.push(D[D.length - 1] + .9); const SKILL = D.length - 1; D.push(D[SKILL] + 1.1); const LAST = D.length - 1;
  [1, JOB, SKILL].forEach(i => { const b = document.createElement('b'); b.style.left = `${D[i] / D[LAST] * 100}%`; $('way').append(b); }); $('hint').onclick = () => { wake(); go(1); };
  show.style.setProperty('--screens', D[LAST] + 1); show.style.setProperty('--first', FIRST);
  let index = 0, reveal = 0, mode = 'page', clock = 0, blink = 0, pushed = false, chapter = 'hello', leaving = 0, toSkill = 0, toEnd = 0, job = 0, skill = 0; const playing = () => reveal > .9 && leaving < .1;

  // ---------- scroll ----------
  let H = stage.clientHeight, W = stage.clientWidth, SH = H; const depth = () => (scrollY - show.offsetTop) / SH, stopAt = i => Math.round(show.offsetTop + D[i] * SH), place = i => stopAt(i + 1);
  const jump = top => { glide = null; scrollTo({ top, behavior: 'instant' }); }, stops = () => D.map((_, i) => stopAt(i));
  let glide = null; // the one scroll animation: { to, stop }
  let heard = 0; // the stop the last sound belongs to
  function go(stop) {
    const all = stops(); stop = clamp(stop, 0, LAST); if (stop !== heard) { if (Math.max(stop, heard) <= N) play(Math.min(stop, heard) ? 'step' : 'turn'); heard = stop; } const to = all[stop], from = scrollY, slow = Math.min(from, to) < all[1] - 4 || Math.max(from, to) > all[N] + 4; if (Math.abs(to - from) < 1) { glide = null; return; } if (calm) { jump(to); return; }
    const me = glide = { to, stop }, t0 = performance.now(), far = Math.abs(to - from) / SH, ms = slow ? 750 + 620 * Math.min(1.2, far) : 680 + 90 * Math.min(4, far / EACH - 1);
    (function run(now) { if (glide !== me) return; const t = clamp((now - t0) / ms, 0, 1), k = slow ? t * t * (3 - 2 * t) : t < .3 ? t * t / .51 : 1 - (1 - t) ** 3 * .823 / .343; scrollTo({ top: from + (to - from) * (t >= 1 ? 1 : k), behavior: 'instant' }); if (t < 1) requestAnimationFrame(run); else glide = null; })(t0);
  }
  // far away goes with a short cut to black, so nobody has to watch everything in between
  let cutting = 0; function cut(stop) { const from = at(); if (stop === from && !glide) return; const near = Math.abs(stop - from) === 1 || (stop > 0 && from > 0 && stop <= N && from <= N) || (stop >= JOB && from >= JOB && stop < SKILL && from < SKILL); if (near || calm) { go(stop); return; } clearTimeout(cutting); stage.classList.add('cut'); cutting = setTimeout(() => { jump(stopAt(stop)); heard = stop; read(); pos = along; speed = 0; follow(1); dirty = true; stage.classList.remove('cut'); }, 210); }
  const at = () => { if (glide) return glide.stop; let best = 0; stops().forEach((y, i, a) => { if (Math.abs(y - scrollY) < Math.abs(a[best] - scrollY)) best = i; }); return best; };
  function toGame(i) { if (mode === 'view') { if (i < 0 || i >= N) return; index = i; words(); begin(); clock = 0; blink = .16; heard = i + 1; play('step'); return; } go(i + 1); }
  const step = d => { wake(); if (chapter === 'skills' && mode === 'page' && !glide && skill + d >= 0 && skill + d < skills.length) { setSkill(skill + d); return; } toGame((mode === 'view' ? index : at() - 1) + d); };
  // the wheel: one gesture, one stop. A trackpad keeps sending after the fingers left, so a fading tail never counts as a new gesture
  const w = { t: -1e4, avg: 0, sum: 0, from: -1e4, held: false };
  addEventListener('wheel', e => {
    if (e.ctrlKey || mode === 'view' || !ready || root.classList.contains('list')) return; const side = Math.abs(e.deltaX) > Math.abs(e.deltaY) && reveal > .9, d = (side ? e.deltaX : e.deltaY) * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? H : 1), now = e.timeStamp, gap = now - w.t, size = Math.abs(d); if (!d) return;
    const fresh = gap > 170, rolling = now - w.from > 950 && size > 40 && size >= w.avg * .97, harder = now - w.from > 520 && size > w.avg * 1.7 + 14; w.t = now; w.avg = fresh ? size : w.avg * .8 + size * .2; if (fresh || rolling || harder) { w.sum = 0; w.held = false; }
    e.preventDefault(); if (w.held) return;
    w.sum += d; if (Math.abs(w.sum) < 22) return; w.held = true; w.from = now; wake(); go(at() + Math.sign(d));
  }, { passive: false });
  // the finger: the page follows it, and letting go moves one stop.
  let finger = null; const loosePage = () => mode === 'view' || !ready || root.classList.contains('list');
  addEventListener('touchstart', e => { finger = null; if (loosePage() || e.touches.length > 1 || e.target.closest?.('#info.open #info-text')) return; const t = e.touches[0]; finger = { x: t.clientX, y: t.clientY, top: scrollY, stop: at(), t: e.timeStamp, way: 0 }; }, { passive: true });
  addEventListener('touchmove', e => {
    const f = finger; if (!f) return; if (e.touches.length > 1) { finger = null; return; } const t = e.touches[0], dy = f.y - t.clientY; if (!f.way) { if (!dy && t.clientX === f.x) return; f.way = Math.abs(dy) >= Math.abs(t.clientX - f.x) ? 1 : 2; if (f.way === 1 && f.stop === 0 && scrollY < 1 && dy < 0) f.way = 2; if (f.way === 1) { glide = null; f.top = scrollY; } }
    if (f.way !== 1 || !e.cancelable) return; e.preventDefault(); f.by = dy; if (!calm) scrollTo({ top: clamp(f.top + dy, 0, stopAt(LAST)), behavior: 'instant' });
  }, { passive: false });
  const letGo = () => { const f = finger; finger = null; if (f?.way !== 1) return; wake(); go(f.stop + (Math.abs(f.by || 0) > 26 ? Math.sign(f.by) : 0)); }; addEventListener('touchend', letGo); addEventListener('touchcancel', letGo);
  // the scroll bar can stop anywhere: finish the move to the nearest stop
  let rest = 0; const settle = () => { if (glide || finger || mode === 'view' || !ready || root.classList.contains('list')) return; if (!stops().some(y => Math.abs(y - scrollY) < 2)) go(at()); };
  if ('onscrollend' in window) addEventListener('scrollend', () => { clearTimeout(rest); rest = setTimeout(settle, 60); }); else addEventListener('scroll', () => { clearTimeout(rest); rest = setTimeout(settle, 220); }, { passive: true });
  let along = 0; // which machine the scroll is at, 2.5 is halfway between the third and the fourth
  const part = (s, i) => clamp((s - D[i]) / (D[i + 1] - D[i]), 0, 1);
  function read() {
    if (mode === 'view') return; const s = depth(), k = (s - FIRST) / EACH; reveal = clamp((s - .06) / (FIRST - .2), 0, 1); along = clamp(k, 0, N - 1); const i = Math.round(along);
    leaving = part(s, N); toSkill = part(s, SKILL - 1); toEnd = part(s, SKILL); const j = clamp(Math.round((s - D[JOB]) / EACH), 0, J - 1);
    const now = toEnd > .5 ? 'end' : toSkill > .5 ? 'skills' : leaving > .5 ? 'jobs' : reveal > .5 ? 'games' : 'hello';
    if (i !== index) { index = i; clock = 0; words(); } if (now !== chapter || j !== job) { const moved = now !== chapter; chapter = now; job = j; stage.dataset.at = now; if (now === 'jobs' || now === 'skills') tell(); bar(); if (moved && now !== 'jobs' && now !== 'games') play('move'); }
    root.style.setProperty('--way', clamp(s / D[LAST], 0, 1).toFixed(4)); const r = reveal, css = (n, v) => stage.style.setProperty(n, clamp(v, 0, 1).toFixed(3)), info = Math.min((leaving - .62) * 3.4, (.38 - toEnd) * 3.4, Math.abs(toSkill - .5) * 5 - .6); css('--hero', 1 - r * 3.2); css('--row', Math.min((r - .82) * 6, 1 - leaving * 3.6)); css('--info', info); css('--end', (toEnd - .62) * 3.2);
    stage.classList.toggle('row', r > .86 && leaving < .25); stage.classList.toggle('hello', r < .3); stage.classList.toggle('moving', r >= .3 && r <= .86); root.classList.toggle('away', r > .3);
  }
  // the bar on top: one coin, always at the part you are in
  function bar() { const all = [...document.querySelectorAll('#top nav a')], i = ['games', 'jobs', 'skills', 'end'].indexOf(chapter); all.forEach((a, k) => a.toggleAttribute('aria-current', k === i)); const a = all[Math.max(0, i)], x = a.offsetLeft + a.offsetWidth / 2 - 9; $('coin').style.opacity = i < 0 ? 0 : 1; $('coin').style.transform = `translateX(${i < 0 ? -40 : x}px) rotate(${i < 0 ? -180 : x * 6.4}deg)`; }
  const thumb = p => `<a href="#${p.slug}" data-to="${p.slug}"><img src="${p.vid ? p.poster.replace('.jpg', '.webp') : `cabinet/art/${p.slug}-screen.webp`}" alt="">${esc(p.title.replace('The Amazing ', ''))}</a>`;
  function tell() {
    const work = chapter === 'jobs', q = work ? jobs[job] : skills[skill], made = q.made; $('info').className = work ? 'jobs' : 'skills'; $('info-state').textContent = work ? `${q.role}, ${q.years}` : 'What I am good at'; $('info-title').textContent = work ? q.studio : q.label;
    $('info-body').innerHTML = work ? `<p class="lead">${esc(q.highlight)}</p>${list(q.bullets)}` : `<p class="lead">${esc(q.text)}.</p>`; $('more').setAttribute('aria-expanded', 'false'); $('more').textContent = 'What I did there';
    $('info-made').innerHTML = made.length ? `<p>${work ? 'Made there. Press one to see its machine.' : 'Used in these games. Press one to see its machine.'}</p>${made.map(thumb).join('')}` : q.at ? `<p>Behind the shared framework I built and documented at</p>${q.at.map(n => `<a class="btn" href="#experience" data-job="${jobs.findIndex(j => j.studio === n)}">${esc(n)}</a>`).join('')}` : '';
    $('tabs').innerHTML = (work ? jobs.map(j => j.studio) : skills.map(k => k.label)).map((n, i) => `<li><button type="button" data-tab="${i}"${i === (work ? job : skill) ? ' aria-current="true"' : ''}>${esc(n)}</button></li>`).join('');
  }
  function setSkill(i) { skill = i; desk.pickSkill(i); play('press'); tell(); }
  $('tabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (!b) return; wake(); if (chapter === 'skills') setSkill(+b.dataset.tab); else go(JOB + +b.dataset.tab); $('tabs').querySelector(`[data-tab="${b.dataset.tab}"]`)?.focus({ preventScroll: true }); };
  $('more').onclick = () => { const on = $('info').classList.toggle('open'); $('more').setAttribute('aria-expanded', String(on)); $('more').textContent = on ? 'Close' : 'What I did there'; };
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
  function enter() { if (mode === 'view' || !playing()) return; wake(); play('press'); mode = 'view'; stage.dataset.mode = 'view'; root.classList.add('reading'); jump(place(index)); along = index; clock = 0; blink = .16; words(); begin(); frame(); $('leave').focus({ preventScroll: true }); try { history.scrollRestoration = 'manual'; history.pushState({ view: 1 }, ''); pushed = true; } catch {} }
  function close() { if (mode !== 'view') return; play('back'); mode = 'page'; stage.dataset.mode = 'page'; root.classList.remove('reading'); blink = .16; dropTape(); jump(place(index)); read(); words(); frame(); $('open').focus({ preventScroll: true }); }
  const leave = () => { if (pushed) { pushed = false; try { history.back(); } catch {} } close(); }; addEventListener('popstate', () => { pushed = false; close(); setTimeout(() => { history.scrollRestoration = 'auto'; }, 300); });
  const pause = () => { const p = games[index]; if (!p.vid) return; const v = crt.clip(p.media); stopped = !v.paused; }; let stopped = false;

  // ---------- controls ----------
  $('open').onclick = enter; $('leave').onclick = leave; for (const [id, d] of [['prev', -1], ['next', 1]]) $(id).onclick = () => step(d);
  $('names').onclick = e => { const b = e.target.closest('[data-go]'); if (b) { wake(); toGame(+b.dataset.go); } };
  const WAYS = { '#home': 0, '#work': 1, '#experience': JOB, '#skills': SKILL, '#contact': LAST };
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a || root.classList.contains('list')) return; const stop = a.dataset.to ? ORDER.indexOf(a.dataset.to) + 1 : a.dataset.job ? JOB + +a.dataset.job : WAYS[a.getAttribute('href')]; if (stop === undefined) return; e.preventDefault(); wake(); play('press'); cut(stop); });
  addEventListener('keydown', e => {
    if (!ready || e.ctrlKey || e.metaKey || e.altKey || root.classList.contains('list')) return; const on = document.activeElement, free = !on || on === document.body || !on.matches('a,button,summary,input') || on.id === 'open';
    if (e.key === 'Escape' && mode === 'view') { e.preventDefault(); leave(); } else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); if (!e.repeat || Math.abs(pos - index) < .3) step(e.key === 'ArrowRight' ? 1 : -1); }
    else if (mode === 'page' && free && ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' '].includes(e.key) && !(e.key === ' ' && on?.id === 'open')) { e.preventDefault(); if (!e.repeat || !glide) go(at() + (e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey) ? -1 : 1)); }
    else if (e.key === 'Enter' && free && !e.repeat) { if (on?.id === 'open') return; e.preventDefault(); if (reveal < .5) toGame(0); else if (chapter === 'games') enter(); }
  });
  let loud = false; try { loud = localStorage.getItem('portfolio-sound') === '1'; } catch {} const label = () => { $('sound').textContent = loud ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', String(loud)); setLoud(loud); }; $('sound').hidden = false; label();
  $('sound').onclick = () => { wake(); loud = !loud; try { localStorage.setItem('portfolio-sound', loud ? '1' : '0'); } catch {} label(); play('on'); };

  // ---------- the room ----------
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.04; renderer.debug.checkShaderErrors = false; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .1, 30), hall = buildHall(scene, renderer, true), worlds = buildWorlds(scene, hall, true), row = [], ray = new THREE.Raycaster(), nd = new THREE.Vector2(), V = new THREE.Vector3(); let hello = null, rear = null, desk = null;
  const cam = { yaw: -.5, pitch: .02, y: 1, z: 0, d: 7, cx: 0, cy: 0 }, views = {}, goal = { ...cam }, look = { x: 0, y: 0 }, tilt = { x: 0, y: 0 }; let pos = 0, speed = 0, ppm = 200, ratio = Math.min(devicePixelRatio || 1, touchy ? 2.5 : 2), last = 0, slow = 0, dirty = true, raf = 0, turn = 0, tick = 0, drag = null, ready = false;

  // The black room: no wall, and a floor that only shows as a reflection of the machine
  hall.floor.material.envMapIntensity = .25; hall.wall.material.envMapIntensity = 0; hall.wall.material.roughness = 1; const rimA = new THREE.DirectionalLight('#dfe6f5', 0), rimB = new THREE.DirectionalLight('#ffc070', 0); rimA.position.set(-3.2, 2.6, -2.6); rimB.position.set(3, 1.6, -1.8); scene.add(rimA, rimB); let mirror = null;
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(16, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .8 })); veil.renderOrder = -1; veil.position.y = .0005; scene.add(veil);

  function frame() {
    W = stage.clientWidth; H = SH = stage.clientHeight; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); camera.aspect = W / H; const S = stage.getBoundingClientRect(), box = e => { const r = e.getBoundingClientRect(); return { l: r.left - S.left, r: r.right - S.left, t: r.top - S.top, b: r.bottom - S.top }; }, wide = !matchMedia('(max-width: 1100px) and (orientation: portrait)').matches, tan = 2 * Math.tan(camera.fov * Math.PI / 360);
    const fit = (l, r, t, b, w, h, o) => ({ ...o, d: Math.max(w * H / (tan * Math.max(120, r - l)), h * H / (tan * Math.max(120, b - t))), cx: (l + r) / 2 - W / 2, cy: (t + b) / 2 - H / 2 });
    const hero = box($('hero')), now = box($('now')), top = $('top').offsetHeight;
    views.hello = wide ? fit(Math.max(hero.r + 10, W * .5), W - W * .03, top, H - 64, 1.35, 1.98, { yaw: -.5, pitch: .02, y: .98, z: 0 }) : fit(0, W, hero.b + 4, H * 1.17, .8, 1.98, { yaw: -.42, pitch: .05, y: .98, z: 0 });
    views.row = fit(wide ? 60 : 0, wide ? W - 60 : W, top - 6, now.t + (wide ? 34 : 14), wide ? 1.3 : .84, 2.06, { yaw: -.12, pitch: .035, y: 1.0, z: .2 }); views.row.d += .25;
    const info = { ...box($('info-text')), ...(wide ? {} : { t: H * .53 }) }, text = box($('end')), low = box($('tabs')).t; // the console, its controller, the back of the machine
    views.job = wide ? fit(info.r + 20, W - 30, top + 6, low - 14, 1.5, 1.72, { yaw: -.16, pitch: .2, y: .53, z: .2 }) : fit(4, W - 4, top + 6, info.t - 8, 1.5, 1.62, { yaw: -.06, pitch: .26, y: .52, z: .2 });
    views.skill = wide ? fit(info.r + 20, W - 30, top + 6, low - 14, 1.5, 1.72, { yaw: -.12, pitch: .42, y: .4, z: .45 }) : fit(4, W - 4, top + 6, info.t - 8, 1.42, 1.6, { yaw: 0, pitch: .46, y: .42, z: .45 });
    views.end = wide ? fit(Math.max(text.r + 24, W * .52), W - 40, top + 14, H - 8, .84, 1.44, { yaw: -.26, pitch: .03, y: 1.22, z: .42 }) : fit(12, W - 12, text.b + 14, H - 6, .7, 1.36, { yaw: -.06, pitch: .02, y: 1.2, z: .42 });
    if (mode === 'view') { const c = box($('card')); views.near = wide ? fit(0, c.l, 58, H - 10, .62, .7, { yaw: 0, pitch: .3, y: 1.2, z: .2 }) : fit(0, W, 58, c.t, .6, .46, { yaw: 0, pitch: .27, y: 1.265, z: .2 }); }
    ppm = H / (tan * views.row.d); if (calm) follow(1);
  }
  function follow(k) { const e = ease(reveal), a = ease(leaving), b = ease(toSkill), c = ease(toEnd); for (const q in goal) goal[q] = mode === 'view' ? views.near[q] : lerp(lerp(lerp(lerp(views.hello[q], views.row[q], e), views.job[q], a), views.skill[q], b), views.end[q], c); if (mode === 'page') goal.d += Math.sin(reveal * Math.PI) * .9; for (const q in cam) cam[q] += (goal[q] - cam[q]) * k; }
  const slotOf = i => i + N * Math.round((pos - i) / N);

  // ---------- hands: tap a machine, swipe sideways; up and down always scrolls the page ----------
  const pick = e => { const r = canvas.getBoundingClientRect(); nd.set((e.clientX - r.left) / W * 2 - 1, 1 - (e.clientY - r.top) / H * 2); ray.setFromCamera(nd, camera); const h = ray.intersectObjects([...(hello.root.visible ? [...(chapter === 'end' ? rear.hits : []), ...hello.hit] : []), ...(desk.root.visible ? desk.hits.filter(o => o.name !== 'cap' || toSkill > .5) : []), ...row.filter(m => m.root.visible).flatMap(m => m.hit)], false)[0]; return h && { distance: h.distance, name: h.object.name, i: h.object.userData.i }; };
  // the things after the games: a cartridge, a button of the controller, the television, a plate on the back
  const plates = [['Email me', '#end .mail'], ['Download CV', '#ways a:nth-child(1)'], ['LinkedIn', '#ways a:nth-child(2)'], ['GitHub', '#ways a:nth-child(3)'], ['Call me', '#ways a:nth-child(4)']].map(([label, to]) => ({ label, to }));
  function press(h) { if (chapter !== 'jobs' && chapter !== 'skills' && chapter !== 'end') return false; if (!h) return true; if (h.name === 'cart' && chapter === 'jobs') go(JOB + h.i); else if (h.name === 'cap') setSkill(h.i); else if (h.name === 'tv') { const p = desk.running(); if (p) { play('press'); cut(ORDER.indexOf(p.slug) + 1); } } else if (h.name === 'plate') { play('press'); document.querySelector(plates[h.i].to).click(); } return true; }
  // a character or a prop, when it stands in front of the machines
  let over = null; const loose = e => { const h = pick(e), u = worlds.under(ray); return u && (!h || u.distance < h.distance) ? u.p : null; };
  canvas.addEventListener('pointerdown', e => { if (!ready || drag || e.button) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from: pos, moved: 0, h: pick(e), p: mode === 'page' && playing() ? loose(e) : null, t: e.timeStamp }; try { canvas.setPointerCapture(e.pointerId); } catch {} });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { look.x = e.clientX / innerWidth * 2 - 1; look.y = e.clientY / innerHeight * 2 - 1; } });
  canvas.addEventListener('pointermove', e => { const f = drag; if (!f) { if (ready && e.pointerType === 'mouse') { const p = mode === 'page' && playing() ? loose(e) : null; const h = pick(e); canvas.style.cursor = p || (h && !(chapter === 'end' && h.name !== 'plate')) ? 'pointer' : ''; rear.cards.forEach((k, i) => { k.on = h?.name === 'plate' && h.i === i; }); if (h?.name === 'cart') desk.carts[h.i].over = 1; if (p && p !== over) worlds.push(p, .5); over = p; } return; } if (f.id !== e.pointerId) return; f.moved = Math.max(f.moved, Math.hypot(e.clientX - f.x, e.clientY - f.y)); if (f.moved > 6 && (f.row || Math.abs(e.clientX - f.x) > Math.abs(e.clientY - f.y)) && playing() && mode === 'page') { pos = clamp(f.from - (e.clientX - f.x) / (ppm * GAP), -.4, N - .6); speed = 0; f.row = true; } });
  function up(e) { const f = drag; if (!f || f.id !== e.pointerId) return; drag = null; const dx = e.clientX - f.x, quick = Math.abs(dx) / Math.max(1, e.timeStamp - f.t) > .3; if (mode === 'page' && !f.row && f.moved > 30 && Math.abs(dx) > Math.abs(e.clientY - f.y) && e.type === 'pointerup') { if (chapter !== 'hello') step(-Math.sign(dx)); return; } if (f.row || (mode === 'view' && f.moved > 30)) { if (e.type === 'pointerup' && (Math.abs(dx) > ppm * GAP * .28 || (quick && Math.abs(dx) > 24))) { const i = f.row ? clamp(Math.abs(pos - f.from) > 1 ? Math.round(pos) : index - Math.sign(dx), 0, N - 1) : clamp(index - Math.sign(dx), 0, N - 1); if (i !== index) toGame(i); } return; } if (e.type !== 'pointerup' || f.moved > 9) return; wake(); if (press(f.h)) return; if (f.p && worlds.push(f.p)) { play('touch'); return; } if (reveal < .5) { toGame(0); return; } if (!f.h) return; if (f.h.i !== index) toGame(f.h.i); else if (mode === 'page') enter(); else if (f.h.name === 'screen') pause(); }
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  // ---------- what the tubes show ----------
  const reel = games.filter(p => p.vid), LONG = 4.2; let reelAt = 0;
  function showreel(g, t) { const k = t / LONG, i = Math.floor(k) % reel.length, p = reel[i]; reelAt = i; const v = crt.clip(p.media); g.fillStyle = '#050308'; g.fillRect(0, 0, crt.SW, crt.SH); if (v.readyState >= 2) cover(g, v, 0, 0, crt.SW, crt.SH); else crt.poster(g, t, p, false, games); if (k % 1 < .035) crt.noise(g, .9); g.fillStyle = 'rgba(0,0,0,.76)'; g.fillRect(0, 366, crt.SW, 114); crt.text(g, p.title.toUpperCase(), 320, 414, 46, '#ffffff', 'center'); if (t % 1.2 < .85) crt.text(g, 'SCROLL TO START', 320, 460, 46, '#ffd34d', 'center'); }
  function screens(t, all) {
    if (rear.root.visible && toEnd > .3) rear.draw(Math.min(.1, Math.max(0, t - drawn))); if (desk.root.visible) desk.draw(t); if (toEnd > .5 || (leaving > .5 && !all)) return; if (hello.root.visible || all) { showreel(hello.g, t); hello.map.needsUpdate = true; } if (reveal < .4 && !all) return;
    const mine = row[index]; if (mode === 'view') crt.view(mine.g, clock, games[index], data.experience); else crt.poster(mine.g, t, games[index], Math.abs(pos - index) < .4, games); if (blink > 0) crt.noise(mine.g, Math.min(1, blink * 6)); mine.map.needsUpdate = true;
    if (all || (mode === 'page' && !(++tick % 4) && Math.abs(speed) < 1.5)) { turn = (turn + 1) % 4; for (const k of all ? [-3, -2, -1, 1, 2, 3] : [[-1, 1, -2, 2][turn]]) { const i = mod(index + k), m = row[i]; crt.poster(m.g, t + i * 1.3, games[i], false, games); m.map.needsUpdate = true; } }
  }
  function rolling() { const p = games[index], on = leaving > .5 && toEnd < .5 ? desk.running() : null, src = document.hidden || toEnd > .5 ? null : leaving > .5 ? (on?.vid ? on.media : null) : reveal < .5 ? reel[reelAt].media : p.vid && !(mode === 'view' && stopped) ? p.media : null; if (rolling.src !== src) { rolling.src = src; crt.onlyPlay(src); } }
  function tubeRect(m) { const glass = m.hit[m.hit.length - 1], b = glass.geometry.boundingBox || (glass.geometry.computeBoundingBox(), glass.geometry.boundingBox), xs = [], ys = []; camera.updateMatrixWorld(); glass.updateWorldMatrix(true, false); for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) { V.set(x, y, b.max.z).applyMatrix4(glass.matrixWorld).project(camera); xs.push((V.x + 1) / 2 * W); ys.push((1 - V.y) / 2 * H); } xs.sort((a, b) => a - b); ys.sort((a, b) => a - b); const x = xs[1], y = ys[1], w = xs[2] - x, h = ys[2] - y, k = .035; return [x + w * k, y + h * k, w * (1 - 2 * k), h * (1 - 2 * k)]; }

  // ---------- every frame ----------
  let lastReveal = -1;
  function advance(dt, t) {
    const R = leaving > .5 ? 0 : reveal, gone = ease(leaving / .5), x0 = (N - 1) * GAP, back = toEnd > .5 || (toEnd > .02 && leaving === 1);
    clock += dt; blink = Math.max(0, blink - dt); const want = mode === 'view' ? index : calm ? index : along; if (!drag?.row) { const w = mode === 'view' ? 12 : 26, x = pos - want, k = Math.exp(-w * dt), c = speed + w * x; if (calm) { pos = want; speed = 0; } else { pos = want + (x + c * dt) * k; speed = (speed - w * c * dt) * k; } }
    const k = calm ? 1 : 1 - Math.exp(-dt * (mode === 'view' ? 6.5 : 9)); follow(k); tilt.x += (look.x - tilt.x) * (1 - Math.exp(-dt * 5)); tilt.y += (look.y - tilt.y) * (1 - Math.exp(-dt * 5));
    const free = mode === 'page' && !calm ? 1 : 0, yaw = cam.yaw + free * (tilt.x * (leaving > .5 ? .16 : .1) * (1 - R * .6) + clamp(speed * .012, -.1, .1)), pitch = cam.pitch + free * Math.max(-.012, tilt.y * .03), cp = Math.cos(pitch), x = pos * GAP; camera.position.set(x + Math.sin(yaw) * cp * cam.d, cam.y + Math.sin(pitch) * cam.d, cam.z + Math.cos(yaw) * cp * cam.d); camera.lookAt(x, cam.y, cam.z); camera.setViewOffset(W, H, -cam.cx, -cam.cy, W, H);
    // the turn: his machine shows its back, and comes round as the first game while the others rise out of the floor
    const angle = calm ? 0 : back ? Math.PI * (2 - ease(toEnd)) : ease((reveal - .05) / .8) * Math.PI * 2, swapped = R > (calm ? .5 : .45); if (Math.abs(angle - lastReveal) > .0005) { dirty = true; lastReveal = angle; } hello.root.visible = back || (!swapped && leaving <= .5); hello.root.rotation.y = -angle; hello.root.position.set(back ? x0 : 0, back ? (ease(toEnd / .8) - 1) * 2.05 : 0, 0); rear.root.visible = back; backs.visible = !back;
    row.forEach((m, i) => { const slot = slotOf(i), side = Math.abs(slot - pos), first = i === 0 && reveal < .999, up = first ? 1 : ease((reveal - .56 - Math.min(3, side) * .05) / .28); if (m.slot !== slot) { m.slot = slot; m.root.position.x = slot * GAP; dirty = true; } m.root.visible = reveal > (calm ? .5 : .45) && up > .002 && gone < .998; m.root.position.y = (up - 1 - gone) * 2.05; m.root.rotation.y = first ? -angle : 0; const f = clamp(1 - side * 1.1, 0, 1); m.light(f); const u = m.crt.uniforms.near; u.value += ((mode === 'view' && i === index ? 1 : 0) - u.value) * k; m.pool.material.opacity = (.16 + f * .3) * up; m.crt.uniforms.roll.value = 1 - (t * .13 + i * .3) % 1.2; }); hello.light(1); hello.pool.material.opacity = .5; hello.crt.uniforms.roll.value = 1 - (t * .13) % 1.2;
    const dark = clamp(1 - R * 3, 0, 1); rimA.intensity = 3.2 * (1 - ease(R * 1.3)); rimB.intensity = 2.4 * (1 - ease(R * 1.3)); mirror.visible = dark > 0 && leaving <= .5; mirror.visible = mirror.visible || (back && hello.root.position.y > -.02); mirror.position.set(hello.root.position.x, -hello.root.position.y, 0); veil.visible = dark > 0; veil.position.x = x; mirror.rotation.y = -angle; veil.material.opacity = 1 - .24 * dark; hall.floor.visible = dark <= 0; hello.stick.rotation.set(tilt.y * .3, tilt.x * .3, 0); const now = Math.round(pos); if (now !== hall.at) { hall.at = now; dirty = true; } hall.follow(dirty ? x : (hall.x ?? x), swapped && leaving <= .5 ? row[index].tint : hello.tint); if (dirty) hall.x = x; hall.light(x);
    if (leaving > .22) worlds.go(HOME, x0, calm); else if (reveal > .8) { if (Math.abs(pos - index) < .6 && !drag?.row && worlds.go(ORDER[index], index * GAP, calm)) dirty = true; } else if (reveal < .72) worlds.go(HOME, 0, calm);
    if (desk.job !== job) desk.pickJob(job); if (desk.step(dt, t, x0, ease((leaving - .5) / .5) * (1 - ease(toEnd / .5)), toSkill, calm)) dirty = true; if (desk.news.length) { desk.news.length = 0; if (chapter === 'jobs') play('press'); } rear.step(dt);
    if (worlds.step(dt, t, mode === 'view', H * ratio / 900 * 3.4, W < H * .8)) dirty = true;
    const p = games[index]; if (mode === 'view' && p.tape && Math.abs(pos - index) < .004 && Math.abs(cam.d - goal.d) < .01) layTape(p, tubeRect(row[index])); else if (tape) dropTape(); rolling();
  }
  const least = Math.min(devicePixelRatio || 1, touchy ? 2 : 1); // a slow device may draw a little softer, never blurry
  let drawn = 0; function paint(t, all) { if (all || t - drawn > 1 / 45 || t < drawn) { screens(t, all); drawn = t; } if (dirty) { renderer.shadowMap.needsUpdate = true; dirty = false; } renderer.render(scene, camera); }
  function loop(ms) { raf = requestAnimationFrame(loop); const t = ms / 1000, raw = last ? t - last : .016; last = t; advance(Math.min(.05, raw), t); paint(t); slow = stage.dataset.all ? slow * .95 + (raw > .024 ? .05 : 0) : 0; if (slow > .55 && ratio > least) { ratio = Math.max(least, ratio - .25); slow = 0; frame(); } }
  const watch = new ResizeObserver(() => { if (!ready) return; const i = index, stop = at(), was = SH; frame(); if (was !== SH) jump(mode === 'view' ? place(i) : stopAt(stop)); read(); bar(); }); watch.observe(stage);
  document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); last = 0; rolling(); if (!document.hidden) raf = requestAnimationFrame(loop); });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(raf); if (mode === 'view') close(); crt.onlyPlay(null); flat(); });

  // ---------- load: text first, then his machine, then the row, then the worlds ----------
  read(); words(); tell(); bar(); load(.34); const late = new Promise(r => setTimeout(r, 5000)); await Promise.race([Promise.all(['20px Bowlby', '20px Jersey', '700 20px Figtree'].map(f => document.fonts.load(f))), late]);
  // each part reports when it is really there: the pictures, then the machines, then the seven worlds
  const breathe = () => new Promise(r => { const t = setTimeout(r, 60); requestAnimationFrame(() => setTimeout(() => { clearTimeout(t); r(); })); }); let came = 0; const count = q => q.then(v => { load(.34 + .26 * ++came / (N + 1)); return v; });
  const pictures = Promise.all([Promise.all(games.map(p => count(livery(p.slug)))), count(Promise.race([crt.loadStills(games), late]))]), mine = await livery(HOME), build = machineFactory();
  const make = (l, slug, i) => { const c = document.createElement('canvas'); c.width = crt.SW; c.height = crt.SH; const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.minFilter = THREE.LinearMipmapLinearFilter; map.anisotropy = 4; const m = build(l, map); m.map = map; m.g = c.getContext('2d', { alpha: false }); m.tint = new THREE.Color(SKINS[slug].trim); m.pool = hall.ground(m.root, SKINS[slug].trim); m.hit.forEach(h => { h.userData.i = i; }); scene.add(m.root); return m; };
  let backs; hello = make(mine, HOME, -1); { const back = canvasTexture(512, 1400, (g, w, h) => { g.fillStyle = '#1a1a20'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { g.fillStyle = '#050507'; g.beginPath(); g.roundRect(96, 110 + i * 34, 320, 15, 7); g.fill(); } g.fillStyle = SKINS[HOME].trim; g.beginPath(); g.roundRect(56, 560, 400, 330, 26); g.fill(); g.fillStyle = '#2a0f1f'; g.textAlign = 'center'; g.font = '58px Bowlby'; g.fillText('KEEP', w / 2, 650); g.fillText('SCROLLING', w / 2, 716); g.beginPath(); g.moveTo(w / 2 - 62, 760); g.lineTo(w / 2 + 62, 760); g.lineTo(w / 2, 846); g.fill(); g.fillStyle = '#6d6f7c'; g.font = '600 34px Figtree'; g.fillText('Built in Tunis', w / 2, 1240); for (const x of [40, 472]) for (const y of [40, 700, 1360]) { g.fillStyle = '#8b8f9c'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); } }); const m = new THREE.Mesh(new THREE.PlaneGeometry(.66, 1.8), new THREE.MeshStandardMaterial({ map: back, roughness: .6, emissive: '#ffffff', emissiveMap: back, emissiveIntensity: .3 })); m.rotation.y = Math.PI; m.position.set(0, .95, -.4235); hello.root.add(m); backs = m; } mirror = hello.root.clone(); mirror.scale.y = -1; mirror.traverse(o => { o.castShadow = false; if (o.material?.blending === THREE.AdditiveBlending || o.material?.depthWrite === false) o.visible = false; }); mirror.renderOrder = -2; scene.add(mirror);
  // the graphics card starts on the first machine while the other pictures still arrive; the others use the same shape and the same programs
  const compile = (o = scene) => renderer.compileAsync ? Promise.race([renderer.compileAsync(o, camera, scene).catch(() => {}), new Promise(r => setTimeout(r, 4000))]) : null, first = compile(), [skins] = await pictures;
  for (const [i, p] of games.entries()) { row.push(make(skins[i], p.slug, i)); load(.6 + .1 * (i + 1) / N); await breathe(); } row[0].root.add(backs.clone()); rear = buildRear(hello.root, data, plates); rear.root.visible = false; desk = await buildDesk(scene, jobs, skills, games);
  load(.8); await breathe();
  await first; load(.98); await breathe();
  const asked = ORDER.indexOf(location.hash.slice(1)); if (asked >= 0) jump(place(asked)); else if (WAYS[location.hash]) jump(stopAt(WAYS[location.hash]));
  heard = at(); read(); pos = index; frame(); follow(1); if (!calm && reveal < .1) { cam.d *= 1.12; cam.yaw -= .5; } ready = true; advance(0, 0); games.forEach((p, i) => { crt.poster(row[i].g, i, p, false, games); row[i].map.needsUpdate = true; }); paint(0, true); stage.classList.add('ready'); raf = requestAnimationFrame(loop); await new Promise(r => { requestAnimationFrame(() => requestAnimationFrame(r)); setTimeout(r, 3000); }); load(1); behind();
  // The machines are complete now. What stands around them, and the first film, get ready behind the opening; a visitor who is faster gets his world made on the spot.
  async function behind() {
    crt.clip(games.find(p => p.vid).media); await compile();
    for (const slug of worlds.all) { await breathe(); while (glide) await breathe(); const { root } = worlds.make(slug); await compile(root); for (const p of worlds.pictures(slug)) { await breathe(); renderer.initTexture(p); } }
    stage.dataset.all = '1';
  }
  // For the tests: move time by hand instead of waiting
  window.show = { step(sec, dt = 1 / 30) { cancelAnimationFrame(raf); read(); for (let i = 0; i < sec / dt; i++) { last += dt; advance(dt, last); } dirty = true; paint(last, true); }, state: () => ({ mode, index, pos: +pos.toFixed(3), reveal: +reveal.toFixed(3), world: worlds.now, calls: renderer.info.render.calls }), depth: s => { jump(show.offsetTop + s * SH); }, game: i => jump(place(i)), get gliding() { return !!glide; }, get chapter() { return chapter; }, stop: i => jump(stopAt(i)), get job() { return job; }, get skill() { return skill; }, desk, get rear() { return rear; }, JOB, SKILL, LAST, worlds, screen: () => tubeRect(reveal < .45 ? hello : row[index]), cam, views, row, hello, scene, camera, renderer, hall };
}
