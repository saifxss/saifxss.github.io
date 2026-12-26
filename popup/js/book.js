import * as THREE from '../../vendor/three.module.min.js';
import { wallPaint, floorPaint, dust, wave } from '../../cabinet/js/worlds.js';
import { texture, cutout, DRAWN, lettersArt, houseArt, CREAM, text } from './paper.js';

// The book. Two pages, one leaf that turns, and paper that stands up when the pages lie flat.
export const PW = 1.5, PD = 1.9; const BACK = -.66, SEG = 26, HALF = Math.PI / 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const paperMat = o => new THREE.MeshStandardMaterial({ roughness: .92, side: THREE.DoubleSide, ...o });

// ---------- printed pages ----------
function printed(spec) {
  const world = spec.floor && floorPaint(spec.floor).image;
  return texture(1536, 973, (g, w, h) => {
    g.fillStyle = CREAM; g.fillRect(0, 0, w, h); const m = 26; g.save(); g.beginPath(); g.roundRect(m, m, w - m * 2, h - m * 2, 22); g.clip(); g.fillStyle = spec.paper; g.fillRect(0, 0, w, h);
    if (world) { g.globalAlpha = .92; g.drawImage(world, 50, 30, 924, 585, 0, 0, w, h); g.globalAlpha = 1; }
    else for (let i = 0; i < 24; i++) { g.fillStyle = spec.name === 'career' ? ['#bfe3a1', '#b2da92'][i % 2] : spec.rays[i % 2]; g.beginPath(); g.moveTo(w / 2, h * .3); g.arc(w / 2, h * .3, w, i / 24 * Math.PI * 2, (i + 1) / 24 * Math.PI * 2); g.fill(); }
    g.restore(); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${i % 2 ? '255,255,255' : '80,50,30'},.05)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    const s = g.createLinearGradient(w / 2 - 110, 0, w / 2 + 110, 0); s.addColorStop(0, 'rgba(50,25,30,0)'); s.addColorStop(.5, 'rgba(50,25,30,.42)'); s.addColorStop(1, 'rgba(50,25,30,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h);
  });
}
function backdrop(spec) {
  const art = spec.wall ? wallPaint(spec.wall).image : null;
  return texture(1400, 760, (g, w, h) => {
    const shape = inset => { g.beginPath(); g.moveTo(inset, h); g.lineTo(inset, 190); g.bezierCurveTo(inset, 60 + inset, 210, 40 + inset, 330, 74 + inset); g.bezierCurveTo(480, 0 + inset, 920, 0 + inset, w - 330, 74 + inset); g.bezierCurveTo(w - 210, 40 + inset, w - inset, 60 + inset, w - inset, 190); g.lineTo(w - inset, h); g.closePath(); };
    shape(4); g.fillStyle = CREAM; g.fill(); shape(22); g.save(); g.clip();
    if (art) g.drawImage(art, 130, 250, 764, 415, 0, 0, w, h); else for (let i = 0; i < 40; i++) { g.fillStyle = spec.name === 'career' ? spec.rays[i % 2] : ['#f0683a', '#e8552f'][i % 2]; g.beginPath(); g.moveTo(w / 2, h); g.arc(w / 2, h, w, Math.PI + i / 40 * Math.PI, Math.PI + (i + 1) / 40 * Math.PI); g.fill(); }
    g.restore();
  });
}
const coverArt = () => texture(900, 1140, (g, w, h) => {
  g.fillStyle = '#c93420'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffc83d'; g.lineWidth = 12; g.beginPath(); g.roundRect(46, 46, w - 92, h - 92, 30); g.stroke(); for (let i = 0; i < 18; i++) { g.fillStyle = i % 2 ? '#d9432a' : '#e2522f'; g.beginPath(); g.moveTo(w / 2, h * .62); g.arc(w / 2, h * .62, 380, i / 18 * 6.2832, (i + 1) / 18 * 6.2832); g.fill(); }
  text(g, 'Saif', w / 2, 210, 190, '#fff6e0'); text(g, 'Chamakhi', w / 2, 370, 130, '#fff6e0'); text(g, 'A pop-up book', w / 2, 1010, 62, '#ffc83d');
});

// ---------- cards ----------
const cardGeo = (w, h, u0 = 0, u1 = 1, x = 0) => { const g = new THREE.PlaneGeometry(w, h, 1, 1); g.translate(x, h / 2, 0); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, u0 + (u1 - u0) * uv.getX(i)); return g; };
function card(map, w, h, mat = {}) {
  const front = new THREE.Mesh(cardGeo(w, h), paperMat({ map, alphaTest: .5, ...mat })), g = new THREE.Group(); front.castShadow = true; front.receiveShadow = true;
  const thick = new THREE.Mesh(front.geometry, paperMat({ map, alphaTest: .5, color: '#8f8577', emissive: '#6d6257' })); thick.position.set(.004, -.002, -.011); g.add(thick, front); g.front = front; return g;
}

export function buildBook(scene, { items, footage, onNeed }) {
  const root = new THREE.Group(); scene.add(root); const spreads = [], motes = dust(root); motes.points.scale.set(.62, .5, .5);
  // boards, page blocks and the leaf
  const board = paperMat({ color: '#a82818', roughness: .7 }), block = paperMat({ color: '#efe6d2' }), solid = (w, h, d, m, x, y) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, 0); b.castShadow = b.receiveShadow = true; root.add(b); return b; };
  const boardL = solid(PW + .06, .03, PD + .09, board, -PW / 2 - .02, -.075), boardR = solid(PW + .06, .03, PD + .09, board, PW / 2 + .02, -.075), stackL = solid(PW - .02, .06, PD - .02, block, -PW / 2, -.034), stackR = solid(PW - .02, .06, PD - .02, block, PW / 2, -.034);
  const page = side => { const g = new THREE.PlaneGeometry(PW, PD).rotateX(-HALF); g.translate(side * PW / 2, 0, 0); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) / 2 + (side > 0 ? .5 : 0)); const m = new THREE.Mesh(g, paperMat({})); m.receiveShadow = true; root.add(m); return m; };
  const left = page(-1), right = page(1);
  const leafGeo = back => { const g = new THREE.PlaneGeometry(PW, PD, SEG, 1), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i); uv.setX(i, back ? .5 - u / 2 : .5 + u / 2); } return g; };
  const leafF = new THREE.Mesh(leafGeo(false), paperMat({ side: THREE.DoubleSide })), leafB = new THREE.Mesh(leafGeo(true), paperMat({ side: THREE.DoubleSide })); for (const m of [leafF, leafB]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.visible = false; root.add(m); }
  const cover = coverArt(), curve = new Float32Array((SEG + 1) * 4);
  function bend(p, stiff) {
    const th = p * Math.PI, c = stiff ? 0 : Math.sin(th) * .75; let x = 0, y = 0;
    for (let i = 0; i <= SEG; i++) { const a = clamp(th + c * (i / SEG - .42), 0, Math.PI); curve.set([x, y, a, 0], i * 4); x += Math.cos(a) * PW / SEG; y += Math.sin(a) * PW / SEG; }
    for (const [m, o] of [[leafF, .004], [leafB, -.004]]) { const q = m.geometry.attributes.position; for (let i = 0; i < q.count; i++) { const k = i % (SEG + 1), a = curve[k * 4 + 2]; q.setXYZ(i, curve[k * 4] - Math.sin(a) * o, curve[k * 4 + 1] + Math.cos(a) * o + .004, i > SEG ? PD / 2 : -PD / 2); } q.needsUpdate = true; m.geometry.computeVertexNormals(); }
  }
  // ---------- one spread ----------
  const maps = new Map(), art = name => { if (!maps.has(name)) maps.set(name, DRAWN[name] ? Promise.resolve(DRAWN[name]()) : cutout(name)); return maps.get(name); };
  async function make(i) {
    if (spreads[i]) return spreads[i]; const item = items[i], spec = { ...item.spec, name: item.slug }, s = spreads[i] = { i, item, spec, pieces: [], sides: [new THREE.Group(), new THREE.Group()], pull: 0, pullV: 0, pullTo: 0, ready: false }; for (const g of s.sides) { g.visible = false; root.add(g); }
    s.map = printed(spec);
    const add = (o, x, z, opt = {}, side = x < 0 ? 0 : 1) => { const hinge = new THREE.Group(); hinge.position.set(x, .002, z); hinge.add(o); s.sides[side].add(hinge); const p = { hinge, o, x, z, y: opt.y || 0, move: opt.move, pull: opt.pull || {}, name: opt.name, e: 0, v: 0, hit: 0, hitV: 0, ph: s.pieces.length * 1.7, wait: opt.wait ?? .05 * s.pieces.length }; o.traverse(q => { q.userData.piece = p; }); s.pieces.push(p); return p; };
    // two halves with the crease on the spine
    const folded = (map, w, h, z, name, y = 0, mat = {}, wait = 0) => { for (const side of [0, 1]) { const m = new THREE.Mesh(cardGeo(w / 2, h, side / 2, side / 2 + .5, (side ? 1 : -1) * w / 4), paperMat({ map, alphaTest: .5, ...mat })); m.castShadow = m.receiveShadow = true; m.position.y = y; const g = new THREE.Group(); g.add(m); add(g, 0, z, { name, wait }, side); } };
    folded(backdrop(spec), 2.86, 1.42, BACK, 'wall');
    if (item.screen) { // a paper cinema: cream frame, live footage inside
      const frame = texture(1024, 640, (g, w, h) => { g.fillStyle = CREAM; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 34); g.fill(); g.fillStyle = spec.tab; g.beginPath(); g.roundRect(18, 18, w - 36, h - 36, 26); g.fill(); g.fillStyle = CREAM; g.beginPath(); g.roundRect(34, 34, w - 68, h - 68, 16); g.fill(); });
      folded(frame, 1.5, .938, -.46, 'screen', .03, {}, .06); s.film = footage(item); const f = s.film.map; folded(f, 1.38, .776, -.452, 'screen', .111, { alphaTest: 0, emissive: '#ffffff', emissiveMap: f, emissiveIntensity: .55, color: '#8d8d8d', roughness: .6 }, .06);
    }
    for (const [name, x, z, h, o] of spec.things) {
      const map = name === 'letters' ? lettersArt(o.str, 240, o.fill || '#e8552f', o.line || '#8f2412', o.w) : name === 'house*' ? houseArt(...o.house) : await art(name); if (!map) continue; const w = h * map.userData.w / map.userData.h;
      if (Math.abs(x) < w / 2) { folded(map, w, h, z, name, o.y || 0, {}, .12); const a = s.pieces.slice(-2); a.forEach(p => { p.pull = o.pull || {}; p.x = 0; p.twin = a; p.lift = o.y || 0; }); continue; }
      const c = card(map, w, h); if (o.y) { const strip = new THREE.Mesh(cardGeo(.035, o.y + .05), paperMat({ color: CREAM })); strip.castShadow = true; strip.position.z = -.014; const g = new THREE.Group(); c.position.y = o.y; g.add(strip, c); g.card = c; add(g, x, z, { ...o, name }); s.pieces.at(-1).strip = strip; } else add(c, x, z, { ...o, name });
    }
    // the tab at the front of the right page
    const tab = texture(220, 300, (g, w, h) => { g.fillStyle = CREAM; g.beginPath(); g.roundRect(4, -40, w - 8, h + 32, 40); g.fill(); g.fillStyle = spec.tab; g.beginPath(); g.roundRect(18, -40, w - 36, h + 18, 30); g.fill(); text(g, 'Pull', w / 2, 148, 74, '#ffffff'); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(74, 204); g.lineTo(146, 204); g.lineTo(110, 252); g.fill(); });
    if (spec.things.some(t => t[4].pull)) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.31, .42).rotateX(-HALF), paperMat({ map: tab, alphaTest: .5 })); m.castShadow = true; m.position.set(1.02, -.004, PD / 2 + .15); m.userData.tab = true; s.sides[1].add(m); s.tab = m; }
    s.ready = true; if (state.i === i && !state.leaf) { left.material.map = right.material.map = s.map; left.material.needsUpdate = right.material.needsUpdate = true; } onNeed?.(s); return s;
  }
  // ---------- turning ----------
  // i: -1 is the closed book. leaf: {dir, p, to, held}
  const state = { i: -1, leaf: null, queue: 0 }; let shift = 1;
  const mapOf = i => spreads[i]?.map || null, wear = (mesh, map) => { if (mesh.material.map !== map) { mesh.material.map = map; mesh.material.needsUpdate = true; } };
  function dress() { // which picture lies where
    const { i, leaf } = state, a = leaf ? (leaf.dir > 0 ? i : i - 1) : i, b = leaf ? a + 1 : i; // leaf lies between spread a and b
    left.visible = stackL.visible = boardL.visible = a >= 0 && (leaf ? true : i >= 0); right.visible = true;
    if (left.visible) wear(left, mapOf(a)); wear(right, mapOf(leaf ? b : Math.max(0, i))); leafF.visible = leafB.visible = !!leaf || i < 0; 
    if (leafF.visible) { const first = a < 0; wear(leafF, first ? cover : mapOf(a)); wear(leafB, mapOf(Math.max(0, b))); if (first !== leafF.first) { leafF.first = first; const uv = leafF.geometry.attributes.uv; for (let k = 0; k < uv.count; k++) { const u = (k % (SEG + 1)) / SEG; uv.setX(k, first ? u : .5 + u / 2); } uv.needsUpdate = true; } }
  }
  function open(dir) { const n = state.i + dir; if (state.leaf || n < 0 || n >= items.length || !spreads[n]?.ready) return false; state.leaf = { dir, p: 0, v: 0, to: 1, held: false }; spreads[n].pull = spreads[n].pullTo = 0; dress(); return true; }
  return {
    root, state, spreads, make, open, bend, right, left, leafF,
    get current() { return spreads[state.i]; },
    step(dt, t, quick, calm) {
      let busy = false, landed = 0; const L = state.leaf;
      if (L) {
        busy = true; if (!L.held) { const rate = quick ? 5.2 : 1.55; if (L.to) L.p = Math.min(1, L.p + dt * rate * (.35 + 1.2 * Math.sin(clamp(L.p, .05, .95) * Math.PI))); else L.p = Math.max(0, L.p - dt * 2.6); if (calm && L.to) L.p = 1; }
        const p = L.dir > 0 ? smooth(L.p) : 1 - smooth(L.p); bend(p, state.i + Math.min(0, L.dir) < 0);
        if (!L.held && (L.p >= 1 || L.p <= 0)) { if (L.p >= 1) { state.i += L.dir; landed = L.dir; } state.leaf = null; dress(); }
      } else if (state.i < 0) bend(0, true);
      shift += ((state.i < 0 && !L ? 1 : 0) - shift) * (1 - Math.exp(-dt * 4)); root.position.x = -shift * PW / 2;
      const leaf = state.leaf, from = state.i, into = leaf ? from + leaf.dir : -9;
      spreads.forEach(s => {
        if (!s?.ready) return; const isFrom = s.i === from, isInto = s.i === into, want = isFrom ? (leaf ? 1 - smooth(leaf.p / .3) : 1) : isInto ? smooth((leaf.p - .5) / .4) : 0, shown = isFrom || isInto; s.sides[0].visible = s.sides[1].visible = shown; if (!shown) { s.pieces.forEach(p => { p.e = p.v = 0; }); s.age = 0; return; }
        // while a leaf is in the air, one half of each spread rides on it
        const th = leaf ? (leaf.dir > 0 ? smooth(leaf.p) : 1 - smooth(leaf.p)) * Math.PI : 0; s.sides[0].rotation.z = s.sides[1].rotation.z = 0;
        if (leaf) { const front = leaf.dir > 0 ? isFrom : isInto; if (front) s.sides[1].rotation.z = th; else s.sides[0].rotation.z = th - Math.PI; }
        s.age = want > .5 ? (s.age || 0) + dt : 0; s.pullV += ((s.pullTo - s.pull) * 120 - s.pullV * 13) * dt; s.pull += s.pullV * dt; if (Math.abs(s.pullV) > .01) busy = true; if (s.tab) { s.tab.position.z = PD / 2 + .15 + s.pull * .14; }
        for (const p of s.pieces) {
          const goal = s.age > p.wait || want < .5 ? want : 0, stiff = 190, n = 2; for (let k = 0; k < n; k++) { p.v += ((goal - p.e) * stiff - p.v * (goal < .5 ? 26 : 13)) * dt / n; p.e += p.v * dt / n; } if (calm) { p.e = goal; p.v = 0; } if (Math.abs(p.v) > .02) busy = true;
          p.hitV += (-p.hit * 160 - p.hitV * 7) * dt; p.hit += p.hitV * dt; const e = Math.max(0, p.e), k = s.pull, u = p.pull, a = t * (calm ? 0 : 1) + p.ph; p.hinge.visible = e > .03;
          let x = p.x + (u.x || 0) * k, y = (u.y || 0) * k, r = (u.r || 0) * k + p.hit * .32, sy = 1 + ((u.s || 1) - 1) * k, sx = sy;
          if (p.move === 'sway') r += Math.sin(a * 1.6) * .045; else if (p.move === 'hop') { const h = Math.max(0, Math.sin(a * 2.4)); y += h * .035; sy *= .98 + h * .05; } else if (p.move === 'float') { y += Math.sin(a * 1.2) * .03; r += Math.sin(a * .9) * .07; } else if (p.move === 'bob' || p.move === 'sail') { r += Math.sin(a * 1.5) * .05; y += Math.sin(a * 1.9) * .015; } else if (p.move === 'tide') x += Math.sin(a * 1.1) * .06; else if (p.move === 'fire') { sy *= 1 + .07 * Math.sin(a * 9) + .05 * Math.sin(a * 14); sx *= 1 + .04 * Math.sin(a * 11); }
          y += Math.abs(p.hit) * .12; p.hinge.position.x = x; p.hinge.rotation.x = -(1 - Math.min(1.25, e)) * HALF - .05 * Math.min(1, e); const flat = Math.min(1, e * 3);
          if (p.strip) { const c = p.o.card; c.position.y = p.y + y; c.rotation.z = r; c.scale.set(sx, sy, 1); p.strip.scale.y = (p.y + y + .05) / (p.y + .05); p.o.scale.y = flat; } else { p.o.position.y = y; p.o.rotation.z = r; p.o.scale.set(sx, sy * flat, 1); }
        }
      });
      // drifting bits: bubbles, embers, petals
      wave.time.value = t; const cur = !leaf && spreads[state.i], m = cur?.spec?.mote, q = motes.u; if (motes.of !== state.i || leaf) { q.show.value = Math.max(0, q.show.value - dt * 5); if (q.show.value <= 0 && !leaf) { motes.of = state.i; if (m) { q.mode.value = m.mode; q.fast.value = m.fast || 0; q.size.value = m.size * .8; q.look.value = m.ring ? 1 : m.square ? 2 : 0; q.add.value = m.add || 0; q.a.value.set(m.a); q.b.value.set(m.b); motes.points.geometry.setDrawRange(0, Math.min(60, m.n)); } } } else if (m) q.show.value = Math.min(1, q.show.value + dt); motes.points.visible = q.show.value > 0 && !calm;
      return { busy, landed };
    },
    dress, px(v) { motes.u.px.value = v; },
  };
}
