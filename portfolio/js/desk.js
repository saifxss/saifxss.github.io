import * as THREE from '../../vendor/three.module.min.js';
import { canvasTexture, cover, loadImage, lettering } from '../../cabinet/js/art.js';
import { SKINS, HOME } from '../../cabinet/js/skins.js';
import { add, lathe as turned, ball, pipe, pill, plate, mat } from '../../cabinet/js/props.js';
import * as crt from '../../cabinet/js/screen.js';

// After the games: every company is a cartridge for one console, the skills are the buttons of its controller,
// and the back of the arcade machine carries the credits.
const INK = '#efe8da', GOLD = SKINS[HOME].trim, clamp = THREE.MathUtils.clamp, ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k;
const shell = new THREE.MeshPhysicalMaterial({ color: '#1d1d24', roughness: .42, clearcoat: .5, clearcoatRoughness: .3 }), dark = new THREE.MeshStandardMaterial({ color: '#0b0b0f', roughness: .6 }), grey = new THREE.MeshPhysicalMaterial({ color: '#33343e', roughness: .5, clearcoat: .25 });
const lathe = (pts, n) => turned([...pts].reverse(), n); // written from the top down
const print = (w, h, map, lit = .45) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: .55, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: lit }));
const short = s => s.replace(' Studios', '');

function stickerArt(job, picture) {
  return canvasTexture(560, 420, (g, w, h) => {
    g.fillStyle = '#15151b'; g.fillRect(0, 0, w, h);
    if (picture) cover(g, picture, 0, 0, w, h * .62); else { g.save(); g.beginPath(); g.rect(0, 0, w, h * .62); g.clip(); for (let i = -4; i < 12; i++) { g.fillStyle = i % 2 ? GOLD : '#26262f'; g.beginPath(); g.moveTo(i * 80, h * .62); g.lineTo(i * 80 + 150, 0); g.lineTo(i * 80 + 230, 0); g.lineTo(i * 80 + 80, h * .62); g.fill(); } g.restore(); }
    g.fillStyle = INK; g.fillRect(0, h * .62, w, h * .38); g.fillStyle = GOLD; g.fillRect(0, h * .62, w, 9);
    g.fillStyle = '#15151b'; g.textBaseline = 'middle'; let size = 74; g.font = `${size}px Bowlby`; while (g.measureText(short(job.studio)).width > w - 50) g.font = `${--size}px Bowlby`; g.fillText(short(job.studio), 26, h * .765); g.font = '46px Jersey'; g.fillText(job.years, 27, h * .91);
  });
}

export async function buildDesk(scene, jobs, skills, games) {
  const root = new THREE.Group(), hits = []; root.visible = false; scene.add(root); const aim = (o, name, i = 0) => { o.name = name; o.userData.i = i; hits.push(o); return o; };
  // ---------- television ----------
  const tv = new THREE.Group(); tv.position.set(0, .2, -.28); root.add(tv); add(tv, plate(.62, .2, .34, .03, .012), dark, 0, -.1, 0);
  add(tv, plate(.96, .8, .5, .07, .035), shell, 0, .4, 0); add(tv, plate(.8, .63, .05, .06, .02), dark, 0, .45, .245);
  const c = document.createElement('canvas'); c.width = crt.SW; c.height = crt.SH; const g = c.getContext('2d', { alpha: false }), map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.minFilter = THREE.LinearMipmapLinearFilter; map.anisotropy = 4;
  const tube = new THREE.PlaneGeometry(.712, .534, 24, 18), tp = tube.attributes.position; for (let i = 0; i < tp.count; i++) { const x = tp.getX(i) / .356, y = tp.getY(i) / .267; tp.setZ(i, -.014 * (x * x * .6 + y * y * .55)); }
  const glass = new THREE.ShaderMaterial({ uniforms: { map: { value: map }, on: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform sampler2D map; uniform float on; varying vec2 u; void main(){ vec2 c=u-.5; vec3 k=texture2D(map,u).rgb; float px=max(fwidth(u.y)*240.,.0001); k*=1.-.2*(.5+.5*cos(u.y*240.*6.28318))*(1.-smoothstep(.25,.6,px)); vec2 q=smoothstep(vec2(.5),vec2(.478),abs(c)); k*=q.x*q.y*(1.-smoothstep(.45,.9,length(c))*.5); gl_FragColor=vec4(k*on+.012,1.);\n#include <colorspace_fragment>\n}` });
  const screen = new THREE.Mesh(tube, glass); screen.position.set(0, .45, .286); tv.add(aim(screen, 'tv'));
  for (const [x, m] of [[.3, grey], [.375, grey]]) add(tv, lathe([[0, .022], [.02, .021], [.024, .012], [.026, 0]]).rotateX(Math.PI / 2), m, x, .075, .25); add(tv, ball(.007), mat.lit(GOLD), -.4, .075, .252); for (let i = 0; i < 7; i++) add(tv, pill(.004, .05), dark, -.32 + i * .02, .075, .25);
  for (const s of [-1, 1]) { add(tv, pipe([[s * .03, .8, -.06], [s * .24, 1.02, -.12]], .005), mat.steel()); add(tv, ball(.013), mat.steel(), s * .24, 1.02, -.12); } add(tv, lathe([[0, .04], [.05, .034], [.075, 0]]), dark, 0, .795, -.06);
  // ---------- console ----------
  const box = new THREE.Group(); box.position.set(0, 0, .34); root.add(box); add(box, plate(.8, .44, .1, .05, .02), shell, 0, .06, 0, -Math.PI / 2); add(box, plate(.66, .22, .035, .03, .01), grey, 0, .118, -.07, -Math.PI / 2); add(box, plate(.3, .06, .012, .01, .003), dark, 0, .133, -.05, -Math.PI / 2);
  add(box, pill(.0035, .7), mat.lit(GOLD), 0, .05, .222, 0, 0, Math.PI / 2); for (const x of [-.27, .27]) { add(box, plate(.09, .034, .02, .012, .004), grey, x, .117, .12, -Math.PI / 2); } for (const x of [-.13, .13]) add(box, plate(.11, .035, .012, .01, .003), dark, x, .078, .218);
  // ---------- cartridges ----------
  const pictures = await Promise.all(jobs.map(j => j.made.length ? loadImage(`cabinet/art/${j.made[0].slug}-marquee.webp`) : null));
  const carts = jobs.map((job, i) => {
    const o = new THREE.Group(); root.add(o); add(o, plate(.29, .27, .045, .02, .008), grey); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) add(o, plate(.018, .008, .05, .002, .001), dark, s * .131, .115 - k * .017, 0); add(o, plate(.2, .03, .03, .003, .002), dark, 0, -.145, 0); add(o, plate(.18, .018, .032, .002, .001), mat.gold(), 0, -.15, 0);
    const art = print(.236, .177, stickerArt(job, pictures[i])); art.position.set(0, .008, .0235); o.add(art); const hit = new THREE.Mesh(new THREE.BoxGeometry(.3, .29, .07), new THREE.MeshBasicMaterial({ visible: false })); o.add(aim(hit, 'cart', i)); return { o, q: 0, over: 0 };
  });
  // ---------- controller ----------
  const pad = new THREE.Group(); root.add(pad); const deck = new THREE.Group(); deck.rotation.x = .16; pad.add(deck); add(deck, plate(1.16, .54, .1, .06, .02), shell, 0, .06, 0, -Math.PI / 2);
  const top = canvasTexture(1400, 640, (p, w, h) => { p.fillStyle = '#141419'; p.fillRect(0, 0, w, h); p.strokeStyle = GOLD; p.lineWidth = 7; p.beginPath(); p.arc(262, 300, 150, 0, 7); p.stroke(); p.fillStyle = INK; p.textAlign = 'center'; p.font = '650 41px Figtree'; skills.forEach((s, i) => { const x = w / 2 + spot(i)[0] / 1.1 * w, y = h / 2 - spot(i)[1] / .5 * h + 122; s.short.split(' ').forEach((q, k) => p.fillText(q, x, y + k * 44)); }); });
  const face = print(1.1, .5, top, .3); face.rotation.x = -Math.PI / 2; face.position.y = .1115; deck.add(face);
  function spot(i) { return [-.02 + i * .152, [.05, .09, .09, .05][i]]; }
  const stick = new THREE.Group(); stick.position.set(-.344, .112, 0); deck.add(stick); add(stick, lathe([[0, .014], [.03, .012], [.045, .003], [.048, 0]]), dark); add(stick, pipe([[0, 0, 0], [0, .1, 0]], .008), mat.steel()); add(stick, ball(.036), mat.gloss(GOLD), 0, .125, 0);
  const caps = skills.map((s, i) => { const [x, y] = spot(i), m = new THREE.MeshPhysicalMaterial({ color: '#3a3b46', roughness: .25, clearcoat: 1, clearcoatRoughness: .1, emissive: GOLD, emissiveIntensity: 0 }), b = new THREE.Group(); b.position.set(x, .112, -y); deck.add(b); add(b, lathe([[.045, .006], [.05, .018], [.058, .017], [.064, .006], [.066, 0]]), dark); const cap = add(b, lathe([[0, .028], [.03, .029], [.043, .027], [.047, .016], [.047, 0]]), m); const hit = new THREE.Mesh(new THREE.CylinderGeometry(.074, .074, .08, 12), new THREE.MeshBasicMaterial({ visible: false })); b.add(aim(hit, 'cap', i)); return { cap, m, k: 0 }; });
  add(pad, pipe([[.2, .06, -.24], [.3, .02, -.4], [.12, .02, -.5], [.13, .07, -.62]], .009), dark);

  // ---------- what is on ----------
  let job = -1, skill = 0, since = 0, plugged = false; const news = [];
  function idle(t) { g.fillStyle = '#0c0c12'; g.fillRect(0, 0, crt.SW, crt.SH); crt.noise(g, .35); g.fillStyle = 'rgba(8,8,12,.55)'; g.fillRect(0, 0, crt.SW, crt.SH); if (t % 1 < .7) crt.text(g, 'LOADING', 320, 258, 64, INK, 'center'); }
  function numbers(t, j) { g.fillStyle = '#101017'; g.fillRect(0, 0, crt.SW, crt.SH); for (let i = 0; i < 60; i++) { const z = ((i * .618 + t * .12) % 1), a = i * 2.4, r = z * z * 420; g.fillStyle = `rgba(255,181,46,${z})`; g.fillRect(320 + Math.cos(a) * r, 240 + Math.sin(a) * r, 2 + z * 6, 2 + z * 6); } g.fillStyle = 'rgba(16,16,23,.72)'; g.fillRect(0, 96, crt.SW, 290); j.score.forEach(([n, label], i) => { lettering(g, n, 50, 172 + i * 140, 96, GOLD, '#050507', 225, 'left'); crt.text(g, label, 304, 186 + i * 140, 50, INK); }); }
  // which of the games is running on the television
  const running = () => { const list = job >= 0 && !desk.skilled ? jobs[job].made : skills[skill].made; return list.length ? list[Math.floor(since / 5) % list.length] : null; };
  const desk = {
    root, hits, carts, caps, news, skilled: false, screen, get job() { return job; }, get skill() { return skill; }, running,
    pickJob(i) { if (i === job) return; job = i; since = 0; plugged = false; }, pickSkill(i) { skill = i; since = 0; caps[i].k = 1.4; },
    draw(t) { const p = running(); if (!desk.skilled && !plugged) idle(t); else if (p) { crt.poster(g, t, p, true, games); if (since % 5 < .18) crt.noise(g, .8); } else if (desk.skilled) numbers(t, skills[skill]); else numbers(t, jobs[job]); map.needsUpdate = true; },
    // rise: the whole set, 0..1. s: from cartridges to controller, 0..1
    step(dt, t, x, rise, s, calm) {
      root.visible = rise > .002; if (!root.visible) return false; root.position.set(x, (rise - 1) * 1.7, 0); desk.skilled = s > .5; if (plugged || desk.skilled) since += dt; let moving = rise < 1 || (s > 0 && s < 1);
      const busy = carts.some((k, i) => i !== job && k.q > .35);
      carts.forEach((k, i) => {
        const want = i === job && !busy ? 1 : 0; if (k.q !== want) { k.q = calm ? want : clamp(k.q + Math.sign(want - k.q) * dt * 1.7, 0, 1); moving = true; if (want && k.q === 1) { plugged = true; since = 0; news.push('plug'); } } k.over = Math.max(0, k.over - dt * 3);
        const a = ease(k.q / .72), d = ease((k.q - .7) / .3), y0 = .045 + k.over * .03 - s * .5, z0 = .84; k.o.position.set(mix((i - 1.5) * .325, 0, a), mix(y0, .52, a) + Math.sin(a * Math.PI) * .2 - d * .24, mix(z0, .29, a)); k.o.rotation.set(mix(-1.02 + k.over * .12, 0, a), 0, mix((i - 1.5) * -.03, 0, a)); k.o.scale.setScalar(Math.max(.01, 1 - ease(s * 1.6) * (k.q > .5 ? 1 : 0))); k.o.visible = s < .6;
      });
      pad.position.set(0, (ease(s) - 1) * .75, .98); pad.visible = s > .01; caps.forEach((k, i) => { const lit = i === skill ? 1 : 0; k.k += (lit - k.k) * Math.min(1, dt * 7); k.m.emissiveIntensity = clamp(k.k, 0, 1.4) * .95; k.cap.position.y = -.009 * clamp(k.k, 0, 1.3); }); stick.rotation.set(Math.sin(t * .9) * .05, 0, -((skill - 1.5) * .12) * s);
      return moving;
    },
  };
  return desk;
}

// ---------- the back of the machine ----------
const LINES = data => [['CREDITS', 0], ['Game programming', 1], [data.profile.name, 2], ['', 1], ['Studios', 1], ...data.experience.map(j => [j.studio, 2]), ['', 1], ['Starring', 1], ...data.projects.map(p => [p.title, 2]), ['', 1], ['Studied', 1], [data.education[0].title, 2], [data.education[0].institution, 2], ['', 1], ['Speaks', 1], ...data.languages.map(l => [l.name, 2]), ['', 1], ['Made in Tunis', 2], ['', 1], ['Thank you for scrolling', 0]];
export function buildRear(parent, data, plates) {
  const rear = new THREE.Group(), hits = []; rear.rotation.y = Math.PI; rear.position.set(0, 0, -.4235); parent.add(rear); add(rear, plate(.655, 1.82, .02, .012, .006), shell, 0, .955, .002);
  const c = document.createElement('canvas'); c.width = 560; c.height = 470; const g = c.getContext('2d', { alpha: false }), map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  add(rear, plate(.6, .515, .02, .03, .008), dark, 0, 1.51, .012); const glass = new THREE.Mesh(new THREE.PlaneGeometry(.56, .47), new THREE.MeshBasicMaterial({ map, toneMapped: false })); glass.position.set(0, 1.51, .0235); rear.add(glass);
  for (const x of [-.29, .29]) for (const y of [.09, .47, 1.82]) add(rear, lathe([[0, .006], [.006, .005], [.0095, 0]], 14).rotateX(Math.PI / 2), mat.steel(), x, y, .012);
  for (let i = 0; i < 6; i++) add(rear, pill(.007, .34), dark, 0, .15 + i * .035, .012, 0, 0, Math.PI / 2);
  const cards = plates.map((p, i) => { const o = new THREE.Group(); o.position.set(0, 1.155 - i * .128, .012); rear.add(o); const full = i === 0, face = canvasTexture(1000, 190, (q, w, h) => { q.fillStyle = full ? GOLD : '#2c2d36'; q.fillRect(0, 0, w, h); q.fillStyle = full ? '#15151b' : INK; q.textBaseline = 'middle'; q.font = '700 84px Figtree'; q.fillText(p.label, 60, h / 2 + 4); q.lineWidth = 13; q.lineCap = q.lineJoin = 'round'; q.strokeStyle = q.fillStyle; q.beginPath(); q.moveTo(w - 96, h / 2 - 28); q.lineTo(w - 66, h / 2); q.lineTo(w - 96, h / 2 + 28); q.stroke(); }); add(o, plate(.585, .114, .024, .014, .005), full ? mat.gloss(GOLD) : grey); const art = print(.555, .1, face, full ? .55 : .4); art.position.z = .0125; art.material.roughness = 1; if (full) { art.material.color.set('#8a8a8a'); art.material.envMapIntensity = 0; } o.add(art); art.name = 'plate'; art.userData.i = i; hits.push(art); return { o, k: 0 }; });
  const lines = LINES(data), size = [66, 34, 48], gap = [84, 40, 54], total = lines.reduce((n, l) => n + gap[l[1]], 0); let y0 = 60; const photo = new Image(); photo.src = 'popup/art/saif.webp';
  return {
    root: rear, hits, cards,
    draw(dt) {
      y0 -= dt * 34; if (y0 < -total - 330) y0 = 500; g.fillStyle = '#0a0a0e'; g.fillRect(0, 0, 560, 470); let y = y0; for (const [str, kind] of lines) { y += gap[kind]; if (y > -20 && y < 540 && str) { let s = size[kind]; g.font = `${s}px Jersey`; const w = g.measureText(str).width; if (w > 520) s *= 520 / w; crt.text(g, str, 280, y, s, kind === 0 ? GOLD : kind === 1 ? '#8d8f9c' : INK, 'center'); } }
      if (photo.naturalWidth && y + 20 < 470) { const h = 280, w = h * photo.naturalWidth / photo.naturalHeight; g.drawImage(photo, 280 - w / 2, y + 30, w, h); } const f = g.createLinearGradient(0, 0, 0, 470); f.addColorStop(0, '#0a0a0e'); f.addColorStop(.13, 'rgba(10,10,14,0)'); f.addColorStop(.87, 'rgba(10,10,14,0)'); f.addColorStop(1, '#0a0a0e'); g.fillStyle = f; g.fillRect(0, 0, 560, 470); map.needsUpdate = true;
    },
    step(dt) { for (const k of cards) { k.k += ((k.on ? 1 : 0) - k.k) * Math.min(1, dt * 12); k.o.position.z = .012 + k.k * .016; } },
  };
}
