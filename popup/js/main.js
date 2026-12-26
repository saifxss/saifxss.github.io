import * as THREE from '../../vendor/three.module.min.js';
import { cover, loadImage } from '../../cabinet/js/art.js';
import { play, wake, isMuted, setMuted } from '../../cabinet/js/sound.js';
import { buildBook, PW } from './book.js';
import { ORDER, SPREADS, HELLO, END } from './spreads.js';

const $ = id => document.getElementById(id), body = document.body, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), list = a => `<ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`, plainDates = d => d.replace(' – ', ' to ').replace('Present', 'now');
const data = await (await fetch('data/portfolio.json')).json(), { profile } = data;
const LINES = {
  'the-amazing-saniboy': 'Out on Google Play, 100,000+ downloads. I built the UI, gameplay and store.', maleficus: 'Multiplayer spell arena for PC. I rebuilt its code and its player setup.', 'tikto-king': 'Mobile board game. I wrote the AI you play against and the turn system.', 'alberts-ark-idle': 'Out on Steam. I built the levels, coins and progress.',
  'draft-fever-bowl': 'Football manager for Steam. I built all of its UI.', 'the-plooshies': 'Party game in the browser. I added the online multiplayer.', 'shells-and-tails': 'Four players on one screen. I built the four mini games.',
};
const SHOTS = { 'tikto-king': 1, 'draft-fever-bowl': 6, 'the-plooshies': 2, 'shells-and-tails': 1 };
const items = ORDER.map(slug => {
  const spec = SPREADS[slug];
  if (slug === HELLO) return { slug, spec, title: 'Hello, I\'m Saif', tab: 'Hello', line: `I make games in Unity. ${profile.shippedTitles}+ shipped titles. Every page is a game I worked on.`, open: 'Turn the page', link: profile.resume, linkLabel: 'My CV' };
  if (slug === END) return { slug, spec, title: 'My career', tab: 'My career', line: `Four studios since ${profile.professionalSince}. Open to full-time or contract work.`, open: 'See my career', link: `mailto:${profile.email}`, linkLabel: 'Email me' };
  const p = data.projects.find(q => q.slug === slug); return { ...p, spec, tab: p.title.replace('The Amazing ', '').replace(' Idle', ''), line: LINES[slug], open: 'See the game', screen: true, yt: p.vid ? null : p.link?.match(/youtube\.com\/watch\?v=([\w-]+)/)?.[1], shots: Array.from({ length: SHOTS[slug] || 0 }, (_, i) => `cabinet/art/${slug}-view${i + 1}.webp`) };
});
const jobs = [...data.experience].reverse(), WALLS = [['#f7b6c8', '#c2365f'], ['#ffd98a', '#d9742a'], ['#bcd9ff', '#2b5fc0'], ['#ffc2a6', '#c93420']];
SPREADS[END].things = [...jobs.map((j, i) => ['house*', [-1.08, -.4, .4, 1.08][i], [-.3, -.12, -.12, -.3][i], [.72, .7, .8, 1.0][i], { house: [j.studio, plainDates(j.dates).replace(/ to /, ' to '), ...WALLS[i], [60, 90, 150, 240][i]], pull: { s: 1.1 } }]), ['saif', 0, .34, .44, { pull: { y: .14 } }], ['oak', -1.3, .3, .36, { move: 'sway' }], ['oak', 1.32, .3, .36, { move: 'sway' }], ['cloud', -.6, -.52, .2, { y: 1.02, move: 'float' }], ['cloud', .3 + .4, -.5, .2, { y: 1.12, move: 'float' }]];

// ---------- details ----------
const youtube = p => `<iframe src="https://www.youtube-nocookie.com/embed/${p.yt}?rel=0&playsinline=1" title="${esc(p.title)}, video" allow="fullscreen; encrypted-media; autoplay" referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
let noTube = false; const stills = p => `<div class="shots">${p.shots.map((s, i) => `<img src="${s}" alt="${esc(p.title)}, picture ${i + 1}">`).join('')}</div>`;
document.addEventListener('securitypolicyviolation', e => { if (/youtube/.test(e.blockedURI)) { noTube = true; document.querySelectorAll('iframe').forEach(f => { const p = items.find(q => q.yt && f.src.includes(q.yt)); if (p) f.outerHTML = stills(p); }); } });
const media = p => p.vid ? `<video src="${esc(p.media)}" poster="${esc(p.poster)}" controls autoplay muted loop playsinline></video>` : p.yt && !noTube ? youtube(p) : stills(p);
const details = p => p.slug === END ? `<p class="lead">${profile.shippedTitles}+ shipped titles. Building games since ${profile.buildingSince}, in studios since ${profile.professionalSince}.</p><p><a class="go" href="${esc(profile.resume)}" target="_blank" rel="noopener">Open my CV</a> <a class="go" href="mailto:${esc(profile.email)}">Email me</a></p>${data.experience.map(j => `<h3>${esc(j.studio)}</h3><p class="facts">${esc(j.role)}, ${esc(plainDates(j.dates))}</p>${list(j.bullets)}`).join('')}<h3>What I work with</h3>${list(data.skills.map(s => `${s.title}: ${s.items.join(', ')}`))}`
  : `${media(p)}<p class="lead">${esc(p.summary)}</p>${p.link ? `<p><a class="go" href="${esc(p.link)}" target="_blank" rel="noopener">${esc(p.linkLabel)}</a></p>` : ''}<p class="facts">${esc(p.role.replaceAll(' · ', ', '))}${p.studio ? `, ${esc(p.studio)}` : ''}. ${esc(p.statusLabel.replaceAll(' · ', ', '))}. ${esc(p.platform)}, ${esc(p.year)}. ${esc(p.tech.join(', '))}.</p><h3>The problem</h3><p>${esc(p.challenge)}</p><h3>What I did</h3>${list(p.approach)}<h3>The result</h3><p>${esc(p.outcome)}</p>`;
const more = $('more');
function show(i) { const p = items[i]; if (p.slug === HELLO) return want(1); $('more-title').textContent = p.title; $('more-body').innerHTML = details(p); play('pop'); more.showModal(); $('more-body').scrollTop = 0; }
more.addEventListener('close', () => { $('more-body').innerHTML = ''; }); more.addEventListener('click', e => { if (e.target === more) more.close(); }); $('close').onclick = () => more.close();

// ---------- words around the book ----------
let index = 0, target = 0, three = null, touched = false;
const vars = i => { const s = items[i].spec, st = document.documentElement.style; st.setProperty('--back', s.back); st.setProperty('--ink', '#fff'); st.setProperty('--tab', s.tab); document.querySelector('meta[name=theme-color]').content = s.back; };
function wording() {
  const p = items[index]; $('title').textContent = p.title; $('line').textContent = p.line; $('play').textContent = p.open; const l = $('link'); l.hidden = !p.link; if (p.link) { l.href = p.link; l.textContent = p.linkLabel; l.target = p.link.startsWith('mailto') ? '' : '_blank'; }
  vars(index); $('prev').disabled = index === 0; $('next').disabled = index === items.length - 1; [...$('tabs').querySelectorAll('button')].forEach((b, i) => { if (i === index) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
}
$('tabs').innerHTML = items.map((p, i) => `<li><button type="button" data-go="${i}" aria-label="${esc(p.title)}" style="--c:${p.spec.back};--k:#fff">${esc(p.tab)}</button></li>`).join('');
$('cv').href = profile.resume; $('mail').href = `mailto:${profile.email}`; const soundText = () => { $('sound').textContent = isMuted() ? 'Sound off' : 'Sound on'; }; soundText(); $('sound').onclick = () => { wake(); setMuted(!isMuted()); soundText(); };
const want = i => { i = clamp(i, 0, items.length - 1); if (i === target) return; target = i; index = i; wording(); try { history.replaceState(null, '', '#' + items[i].slug); } catch {} };
const turn = d => { touched = true; wake(); want(target + d); };
for (const [id, d] of [['prev', -1], ['next', 1]]) { $(id).onpointerdown = e => { if (e.button === 0) turn(d); }; $(id).onclick = e => { if (e.detail === 0) turn(d); }; }
$('tabs').onclick = e => { const b = e.target.closest('[data-go]'); if (b) { touched = true; wake(); want(+b.dataset.go); } }; $('play').onclick = () => { touched = true; wake(); show(index); };
addEventListener('keydown', e => { if (more.open || e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'ArrowRight' || e.code === 'PageDown') { e.preventDefault(); if (!e.repeat) turn(1); } else if (e.code === 'ArrowLeft' || e.code === 'PageUp') { e.preventDefault(); if (!e.repeat) turn(-1); } else if ((e.code === 'Space' || e.code === 'Enter') && document.activeElement === body) { e.preventDefault(); touched = true; wake(); show(index); } });
const fromHash = () => { const i = items.findIndex(p => '#' + p.slug === location.hash); if (i >= 0) { target = index = i; wording(); } return i; }; addEventListener('hashchange', fromHash); const deep = fromHash() > 0; wording();

// ---------- footage drawn on the paper cinema ----------
const clips = new Map(), clip = src => { if (!clips.has(src)) { const v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.preload = 'auto'; v.src = src; clips.set(src, v); } return clips.get(src); };
function footage(p) {
  const c = document.createElement('canvas'); c.width = 960; c.height = 540; const g = c.getContext('2d', { alpha: false }), map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; const film = { map, images: [], t: 0 };
  Promise.all((p.vid ? [p.poster] : p.shots).map(loadImage)).then(a => { film.images = a.filter(Boolean); film.draw(0); });
  film.draw = dt => { film.t += dt; const v = p.vid && clip(p.media); g.fillStyle = '#0b0710'; g.fillRect(0, 0, 960, 540); if (v && v.readyState >= 2) cover(g, v, 0, 0, 960, 540); else if (film.images.length) { const n = film.images.length, k = film.t / 3.2, i = Math.floor(k) % n, f = k % 1, slide = n > 1 ? Math.max(0, (f - .86) / .14) ** 2 : 0; g.save(); g.translate(-960 * slide, 0); fit(film.images[i]); g.translate(960, 0); if (slide) fit(film.images[(i + 1) % n]); g.restore(); } map.needsUpdate = true; };
  const fit = im => { const k = Math.min(960 / im.width, 540 / im.height), big = Math.max(960 / im.width, 540 / im.height); g.save(); g.beginPath(); g.rect(0, 0, 960, 540); g.clip(); if (big / k < 1.35) cover(g, im, 0, 0, 960, 540); else { g.filter = 'blur(18px) brightness(.7)'; cover(g, im, -30, -30, 1020, 600); g.filter = 'none'; g.drawImage(im, (960 - im.width * k) / 2, (540 - im.height * k) / 2, im.width * k, im.height * k); } g.restore(); };
  return film;
}

// ---------- the table ----------
function start() {
  if (new URLSearchParams(location.search).has('no3d')) return null; const canvas = $('stage'), touchy = matchMedia('(pointer: coarse)').matches; let gl; try { gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { return null; }
  gl.toneMapping = THREE.NeutralToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.setClearColor(0, 0);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, .1, 40), ray = new THREE.Raycaster(), nd = new THREE.Vector2(), V = new THREE.Vector3();
  scene.add(new THREE.HemisphereLight('#ffffff', '#c9b6a8', 1.75)); const key = new THREE.DirectionalLight('#fff3dd', 2.3); key.position.set(-2.6, 4.6, 3.4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -2.4, right: 2.4, top: 2.2, bottom: -2.2, near: 1, far: 11 }); key.shadow.bias = -.0004; key.shadow.normalBias = .012; key.shadow.radius = 5; scene.add(key);
  const table = new THREE.Mesh(new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: .3 })); table.position.y = -.092; table.receiveShadow = true; scene.add(table);
  const book = buildBook(scene, { items, footage }), cam = { yaw: 0, pitch: .5, d: 9, x: 0, y: 0 }, goal = { ...cam }, look = { x: 0, y: 0 }; let W, H, ppm = 200, ratio = Math.min(devicePixelRatio || 1, touchy ? 1.75 : 2), last = 0, slow = 0, raf = 0, idle = 0, demo = 0, frameNo = 0;
  // a handful of paper scraps jumps out when a spread opens
  const N = 46, scraps = new THREE.InstancedMesh(new THREE.PlaneGeometry(.035, .05), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), N), bits = [], O = new THREE.Object3D(); scraps.frustumCulled = false; scraps.visible = false; scene.add(scraps); const C = new THREE.Color(); for (let i = 0; i < N; i++) scraps.setColorAt(i, C.set('#fff'));
  function burst(s) { if (calm) return; scraps.visible = true; bits.length = 0; for (let i = 0; i < N; i++) { const a = Math.random() * 6.28, v = .5 + Math.random() * 1.1; bits.push({ x: (Math.random() - .5) * 2.2, y: .15, z: -.35, vx: Math.cos(a) * v * .7, vy: 1.5 + Math.random() * 1.5, vz: Math.random() * .9, r: Math.random() * 6, s: 4 + Math.random() * 8, l: 0 }); scraps.setColorAt(i, C.set([s.tab, '#fcf7ec', '#ffc83d', s.paper][i % 4])); } scraps.instanceColor.needsUpdate = true; }
  function scatter(dt) { if (!scraps.visible) return; let on = false; bits.forEach((b, i) => { b.l += dt; b.vy -= 2.9 * dt; b.vx *= 1 - dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y > .01) on = true; else { b.y = .01; b.vx = b.vz = 0; b.s = 0; } O.position.set(b.x, b.y, b.z); O.rotation.set(b.y > .02 ? b.r + b.l * b.s : 1.57, b.r, b.l * b.s * .6); O.scale.setScalar(clamp(2.6 - b.l, 0, 1)); O.updateMatrix(); scraps.setMatrixAt(i, O.matrix); }); scraps.instanceMatrix.needsUpdate = true; if (!on && bits[0]?.l > 2.7) scraps.visible = false; }

  const CORNERS = [[-1.56, 0, .98], [1.56, 0, .98], [-1.56, 0, -.98], [1.56, 0, -.98], [-1.42, 1.42, -.66], [1.42, 1.42, -.66], [1.1, 0, 1.38]].map(p => new THREE.Vector3(...p));
  function aim(c) { const p = c.pitch; camera.position.set(Math.sin(c.yaw) * Math.cos(p) * c.d, .35 + Math.sin(p) * c.d, .1 + Math.cos(c.yaw) * Math.cos(p) * c.d); camera.lookAt(0, .35, .1); camera.setViewOffset(W, H, -c.x, -c.y, W, H); camera.updateMatrixWorld(); }
  function frame() {
    W = innerWidth; H = innerHeight; gl.setPixelRatio(ratio); gl.setSize(W, H, false); camera.aspect = W / H; const box = e => e.getBoundingClientRect(), P = box($('panel')), low = H <= 520 && W > H, tall = W < 860 && H > W; document.documentElement.style.setProperty('--panel', `${P.height}px`);
    const l = tall ? 6 : low ? 60 : 84, r = tall ? W - 6 : low ? P.left - 64 : W - 84, t = box(document.querySelector('header')).bottom - (tall ? 0 : low ? 24 : 34), b = low ? H - 26 : tall ? box($('next')).top - 6 : P.top - 10; goal.pitch = tall ? .8 : .47; goal.yaw = 0;
    let lo = 2, hi = 40, bb; for (let i = 0; i < 26; i++) { const d = (lo + hi) / 2; aim({ ...goal, d, x: 0, y: 0 }); bb = [1e9, -1e9, 1e9, -1e9]; for (const q of CORNERS) { V.copy(q).project(camera); const x = (V.x + 1) / 2 * W, y = (1 - V.y) / 2 * H; bb = [Math.min(bb[0], x), Math.max(bb[1], x), Math.min(bb[2], y), Math.max(bb[3], y)]; } if (bb[1] - bb[0] > r - l || bb[3] - bb[2] > b - t) lo = d; else hi = d; }
    goal.d = hi; goal.x = (l + r) / 2 - (bb[0] + bb[1]) / 2; goal.y = (t + b) / 2 - (bb[2] + bb[3]) / 2; ppm = (bb[1] - bb[0]) / 3.12; book.px(H * ratio / 900 * 5);
  }
  // ---- hands: drag a page, pull the tab, poke the paper, tap the screen
  const pick = e => { nd.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2); ray.setFromCamera(nd, camera); const s = book.current, set = [book.left, book.right]; if (s?.ready && !book.state.leaf) set.push(...s.sides); if (book.state.i < 0) set.push(book.leafF); for (const h of ray.intersectObjects(set, true)) { const o = h.object, p = o.userData.piece; if (o.userData.tab) return { tab: true }; if (p) { if (!p.hinge.visible) continue; const m = o.material, uv = h.uv; if (m.map && m.alphaTest) { const c = m.map.image, x = Math.floor(uv.x * c.width), y = Math.floor((1 - uv.y) * c.height); if (c.getContext && c.getContext('2d').getImageData(clamp(x, 0, c.width - 1), clamp(y, 0, c.height - 1), 1, 1).data[3] < 90) continue; } return { piece: p, name: p.name }; } return { page: h.point.x > 0 ? 1 : -1 }; } return null; };
  let hand = null;
  canvas.addEventListener('pointerdown', e => { if (hand) return; touched = true; wake(); try { canvas.setPointerCapture(e.pointerId); } catch {} const h = pick(e); hand = { id: e.pointerId, x: e.clientX, y: e.clientY, h, t: e.timeStamp, moved: 0, trail: [[e.timeStamp, e.clientX]], pull: book.current?.pullTo || 0 }; });
  canvas.addEventListener('pointermove', e => {
    look.x = e.clientX / W * 2 - 1; look.y = e.clientY / H * 2 - 1; const f = hand; if (!f || f.id !== e.pointerId) { if (e.pointerType === 'mouse') { const h = pick(e); canvas.style.cursor = !h ? 'grab' : h.tab ? 'ns-resize' : h.piece && h.name !== 'wall' ? 'pointer' : 'grab'; if (h?.piece && h.piece !== pick.last && h.name !== 'wall' && h.name !== 'screen' && !calm) nudge(h.piece, 1.1); pick.last = h?.piece; } return; }
    const dx = e.clientX - f.x, dy = e.clientY - f.y; f.moved = Math.max(f.moved, Math.hypot(dx, dy)); f.trail.push([e.timeStamp, e.clientX]); if (f.trail.length > 6) f.trail.shift();
    if (f.h?.tab) { const s = book.current; if (s) { s.pullTo = clamp(f.pull + dy / 70, 0, 1.15); if (!f.slid && f.moved > 8) { f.slid = true; play('slide'); } } return; }
    if (!f.dir && Math.abs(dx) > 8) { const d = dx < 0 ? 1 : -1; if (!book.state.leaf && target === book.state.i && book.open(d)) { f.dir = d; book.state.leaf.held = true; } }
    if (f.dir && book.state.leaf) book.state.leaf.p = clamp(-dx * f.dir / (ppm * PW * 1.55), 0, .97);
  });
  function up(e) {
    const f = hand; if (!f || f.id !== e.pointerId) return; hand = null; const L = book.state.leaf;
    if (f.h?.tab) { const s = book.current; if (s) { if (f.moved < 7) { s.pullTo = f.pull > .5 ? 0 : 1; play('slide'); } else s.pullTo = s.pullTo > .5 ? 1 : 0; } return; }
    if (f.dir && L) { const [t0, x0] = f.trail[0], v = -(e.clientX - x0) * f.dir / Math.max(16, e.timeStamp - t0); L.held = false; L.to = e.type !== 'pointercancel' && (L.p > .3 || v > .35) ? 1 : 0; if (L.to) { play('paper'); want(book.state.i + f.dir); } return; }
    if (f.moved > 10 || e.type === 'pointercancel') return; const h = f.h; if (!h) return; if (h.name === 'screen') show(index); else if (h.piece && h.name !== 'wall') { nudge(h.piece, 6); play('pop'); } else if (h.page) turn(h.page); else if (h.name === 'wall') show(index);
  }
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); const nudge = (p, v) => { for (const q of p.twin || [p]) q.hitV += v; };
  let wheel = 0; canvas.addEventListener('wheel', e => { e.preventDefault(); if (e.timeStamp - wheel < 420) return; const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (Math.abs(d) > 12) { wheel = e.timeStamp; turn(Math.sign(d)); } }, { passive: false });

  function advance(dt, t) {
    const S = book.state; if (!S.leaf && S.i !== target && (S.i >= 0 || idle > .75)) { const far = Math.abs(target - S.i); if (S.i < 0 && target > 0 && deep) { S.i = target - 1; book.dress(); } if (book.open(Math.sign(target - S.i))) { S.leaf.quick = far > 1 && S.i >= 0; play('paper'); } }
    idle += dt; const r = book.step(dt, t, S.leaf?.quick, calm); if (r.landed) { idle = 1; if (S.i === target) { burst(items[S.i].spec); play('pop'); } }
    // show once, without words, what the tab does
    const s = book.current; if (!touched && !calm && s && !S.leaf) { demo += dt; if (demo > 2.6 && demo < 4.2) s.pullTo = 1; else if (demo >= 4.2 && demo < 4.4) s.pullTo = 0; }
    if (s?.film && !S.leaf) s.film.draw(dt); const src = s && !document.hidden && !more.open && items[S.i].vid ? items[S.i].media : null; for (const [k, v] of clips) if (k !== src && !v.paused) v.pause(); if (src && clip(src).paused) clip(src).play().catch(() => {});
    scatter(dt); const k = calm ? 1 : 1 - Math.exp(-dt * 5); for (const q of ['pitch', 'd', 'x', 'y']) cam[q] += (goal[q] - cam[q]) * k; const sway = touchy || !touched ? Math.sin(t * .5) * .07 : look.x * .13; cam.yaw += ((calm ? 0 : sway) - cam.yaw) * (calm ? 1 : 1 - Math.exp(-dt * 3)); aim({ ...cam, pitch: cam.pitch + (calm || touchy ? 0 : -look.y * .04) }); return r.busy;
  }
  function loop(ms) { raf = requestAnimationFrame(loop); const t = ms / 1000, raw = last ? t - last : .016; last = t; const busy = advance(Math.min(.045, raw), t); gl.shadowMap.autoUpdate = false; gl.shadowMap.needsUpdate = ++frameNo < 4 || busy || frameNo % 3 === 0; gl.render(scene, camera); slow = slow * .95 + (raw > .024 ? .05 : 0); if (slow > .55 && ratio > .85) { ratio = Math.max(.85, ratio - .3); slow = 0; frame(); } }
  addEventListener('resize', frame); document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); last = 0; if (!document.hidden) raf = requestAnimationFrame(loop); else for (const v of clips.values()) v.pause(); });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); location.search = '?no3d'; });
  (async () => {
    const late = new Promise(r => setTimeout(r, 4000)); await Promise.race([Promise.all(['20px Caprasimo', '700 20px Figtree'].map(f => document.fonts.load(f))), late]); const first = Math.max(0, target); await book.make(first); if (first) await book.make(first - 1);
    frame(); Object.assign(cam, goal); book.dress(); body.classList.add('ready'); raf = requestAnimationFrame(loop); const rest = items.map((_, i) => i).sort((a, b) => Math.abs(a - first) - Math.abs(b - first)); for (const i of rest) { await new Promise(r => window.requestIdleCallback ? requestIdleCallback(r, { timeout: 120 }) : setTimeout(r, 30)); const s = await book.make(i); gl.initTexture(s.map); s.pieces.forEach(p => p.o.traverse(q => { if (q.material?.map) gl.initTexture(q.material.map); })); } body.dataset.all = '1';
  })();
  const spot = (x, y, z) => { V.set(x, y, z).project(camera); return [(V.x + 1) / 2 * W, (1 - V.y) / 2 * H]; };
  window.book = { step(sec, dt = 1 / 30) { cancelAnimationFrame(raf); for (let i = 0; i < sec / dt; i++) { last += dt; advance(dt, last); } gl.shadowMap.needsUpdate = true; gl.render(scene, camera); }, state: () => ({ i: book.state.i, target, leaf: book.state.leaf && +book.state.leaf.p.toFixed(2), pull: +(book.current?.pull || 0).toFixed(2), info: gl.info.render.calls }), spot, piece: n => { const p = book.current.pieces.find(q => q.name === n); return spot(p.x, p.y + .2, p.z); } };
  return { frame };
}
three = start();
if (!three) { body.classList.add('flat'); $('plain').hidden = false; $('plain').innerHTML = items.slice(1).map(p => `<section class="entry" id="${p.slug}"><h2>${esc(p.title)}</h2>${details(p).replace(' autoplay', '')}</section>`).join(''); }
