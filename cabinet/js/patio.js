import * as THREE from '../../vendor/three.module.min.js';
import { canvasTexture } from './art.js';

// A small white and blue patio, the kind you find around Tunis. Day at first, dusk once you play.
const lerp = THREE.MathUtils.lerp;
let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function tileArt() {
  const map = canvasTexture(512, 512, (g, S) => {
    const c = S / 2, white = '#f1efe6', blue = '#2c6ea6', ochre = '#dfae55', pale = '#a9cbdd';
    g.fillStyle = white; g.fillRect(0, 0, S, S);
    const star = (x, y, r, col, q = .62) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, k = i % 2 ? r * q : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * k, y + Math.sin(a) * k); } g.fill(); };
    for (const [x, y] of [[0, 0], [S, 0], [0, S], [S, S]]) { star(x, y, 190, pale); star(x, y, 128, blue); star(x, y, 62, white); }
    star(c, c, 232, blue, .7); star(c, c, 196, white, .7); star(c, c, 140, ochre); star(c, c, 84, white); star(c, c, 44, blue);
    g.strokeStyle = 'rgba(60,70,80,.55)'; g.lineWidth = 5; g.strokeRect(0, 0, S, S);
    for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '70,60,50'},${rnd() * .1})`; g.fillRect(rnd() * S, rnd() * S, 2 + rnd() * 5, 2 + rnd() * 5); }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping; return map;
}
function plaster() {
  const map = canvasTexture(512, 512, (g, S) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 700; i++) { const v = 128 + (rnd() - .5) * 46, r = 8 + rnd() * 46; g.fillStyle = `rgba(${v},${v},${v},.22)`; g.beginPath(); g.ellipse(rnd() * S, rnd() * S, r, r * .35, rnd() * 3, 0, 7); g.fill(); }
  });
  map.colorSpace = THREE.NoColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(3, 1.4); return map;
}
function glowArt() { return canvasTexture(128, 128, (g, S) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.42)'); r.addColorStop(.65, 'rgba(255,255,255,.1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, S, S); }); }

export function buildPatio(scene, renderer) {
  const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const std = (color, roughness = .8, extra) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const tiles = tileArt(); tiles.repeat.set(20, 20);
  add(new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), std('#ffffff', .5, { map: tiles }), 0, 0, 1.6).castShadow = false;
  const wall = std('#fbfaf6', .95, { bumpMap: plaster(), bumpScale: 1.4 }), blue = std('#1566b0', .5), blueDark = std('#0e4a86', .55), stone = std('#dcb277', .85);
  add(new THREE.BoxGeometry(9, 2.62, .3), wall, 0, 1.31, -1.25);
  add(new THREE.BoxGeometry(9.1, .07, .42), std('#c8673c', .8), 0, 2.65, -1.22);           // terracotta coping
  add(new THREE.BoxGeometry(9, .13, .03), blue, 0, .065, -1.09);
  for (const s of [-1, 1]) { add(new THREE.BoxGeometry(.3, 2.62, 9), wall, s * 3.35, 1.31, 3.1); add(new THREE.BoxGeometry(.03, .13, 9), blue, s * 3.19, .065, 3.1); }

  // The studded blue door
  const door = new THREE.Group(); door.position.set(1.5, 0, -1.1); scene.add(door);
  const arch = (w, h, Type = THREE.Shape) => { const s = new Type(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, Math.PI); s.lineTo(-w / 2, 0); return s; };
  const frame = arch(1.36, 2.36); frame.holes.push(arch(1.04, 2.2, THREE.Path));
  add(new THREE.ExtrudeGeometry(frame, { depth: .1, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2, curveSegments: 28 }), stone, 0, 0, -.02, door);
  add(new THREE.ExtrudeGeometry(arch(1.04, 2.2), { depth: .03, bevelEnabled: false, curveSegments: 28 }), blue, 0, 0, -.02, door);
  add(new THREE.BoxGeometry(.018, 2.18, .012), blueDark, 0, 1.09, .014, door); add(new THREE.BoxGeometry(1.04, .05, .02), blueDark, 0, 1.68, .016, door);
  const spots = [], line = (x0, y0, x1, y1, n) => { for (let i = 0; i <= n; i++) spots.push([lerp(x0, x1, i / n), lerp(y0, y1, i / n)]); }, ring = (x, y, r, n) => { for (let i = 0; i < n; i++) spots.push([x + Math.cos(i / n * 6.283) * r, y + Math.sin(i / n * 6.283) * r]); };
  for (const s of [-1, 1]) {
    line(s * .06, .1, s * .46, .1, 9); line(s * .06, 1.6, s * .46, 1.6, 9); line(s * .06, .1, s * .06, 1.6, 30); line(s * .46, .1, s * .46, 1.6, 30);
    ring(s * .26, 1.2, .15, 22); ring(s * .26, 1.2, .07, 10); ring(s * .26, .5, .15, 22); ring(s * .26, .5, .07, 10);
    line(s * .26, .72, s * .13, .85, 4); line(s * .13, .85, s * .26, .98, 4); line(s * .26, .98, s * .39, .85, 4); line(s * .39, .85, s * .26, .72, 4);
  }
  for (let i = 0; i <= 26; i++) { const a = i / 26 * Math.PI; spots.push([Math.cos(a) * .43, 1.74 + Math.sin(a) * .38 - .02]); }
  const studs = new THREE.InstancedMesh(new THREE.SphereGeometry(.0125, 8, 5, 0, 6.3, 0, 1.6).rotateX(Math.PI / 2), std('#10151c', .35, { metalness: .6 }), spots.length), m = new THREE.Matrix4();
  spots.forEach(([x, y], i) => studs.setMatrixAt(i, m.makeTranslation(x, y, .01))); door.add(studs);
  for (const s of [-1, 1]) add(new THREE.TorusGeometry(.042, .009, 8, 24), std('#191c22', .35, { metalness: .8 }), s * .075, 1.02, .03, door);
  add(new THREE.BoxGeometry(1.5, .1, .5), stone, 0, .05, .2, door);

  // Bougainvillea falling over the wall
  const petal = new THREE.BufferGeometry(); petal.setAttribute('position', new THREE.Float32BufferAttribute([0, -.5, 0, .36, .02, .13, 0, .55, 0, -.36, .02, .13], 3)); petal.setIndex([0, 1, 2, 0, 2, 3]); petal.computeVertexNormals();
  const flora = (count, colors, size, spread) => {
    const mesh = new THREE.InstancedMesh(petal, new THREE.MeshStandardMaterial({ roughness: .75, side: THREE.DoubleSide }), count), o = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const t = Math.pow(rnd(), 1.25), x = -3.15 + t * 3.2, fall = (1 - t) * 1.35 + .22 + .42 * Math.abs(Math.sin(t * 11)), h = Math.pow(rnd(), 1.4);
      const puff = (rnd() - .5) * spread; o.position.set(x + puff, 2.86 - h * fall + (rnd() - .5) * .14, -1.02 + rnd() * (.42 * (1 - h * .6)) + .02);
      o.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); o.scale.setScalar(size * (.7 + rnd() * .6)); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); mesh.setColorAt(i, c.set(colors[Math.floor(rnd() * colors.length)]));
    }
    mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh); return mesh;
  };
  flora(4200, ['#e0218a', '#c2187a', '#ef4aa5', '#d11f93', '#a8126b'], .07, .22); flora(2000, ['#3f7a3a', '#5a9444', '#2f6236'], .075, .26);

  // Mint tea on a little table, and a pot
  const table = new THREE.Group(); table.position.set(-1.28, 0, -.35); scene.add(table);
  add(new THREE.CylinderGeometry(.27, .27, .025, 40), blue, 0, .5, 0, table); add(new THREE.TorusGeometry(.27, .012, 8, 48).rotateX(Math.PI / 2), blueDark, 0, .5, 0, table);
  for (let i = 0; i < 3; i++) { const l = add(new THREE.CylinderGeometry(.012, .012, .52, 8), blueDark, Math.cos(i * 2.1) * .17, .25, Math.sin(i * 2.1) * .17, table); l.rotation.set(Math.sin(i * 2.1) * .22, 0, -Math.cos(i * 2.1) * .22); }
  const tea = new THREE.MeshPhysicalMaterial({ color: '#d98a22', emissive: '#7a3c00', emissiveIntensity: .35, roughness: .08, transparent: true, opacity: .8, clearcoat: 1 }), gold = std('#e3b455', .25, { metalness: .9 });
  for (const [x, z] of [[-.07, .08], [.1, .11]]) { add(new THREE.CylinderGeometry(.032, .024, .085, 20), tea, x, .555, z, table).receiveShadow = false; add(new THREE.TorusGeometry(.032, .003, 6, 24).rotateX(Math.PI / 2), gold, x, .6, z, table); const leaf = add(petal, std('#4c9a3f', .7, { side: THREE.DoubleSide }), x + .01, .61, z, table); leaf.scale.setScalar(.03); }
  add(new THREE.LatheGeometry([[0, 0], [.055, 0], [.075, .04], [.06, .095], [.03, .13], [.034, .145], [.012, .16], [.012, .18], [0, .185]].map(p => new THREE.Vector2(...p)), 28), gold, 0, .513, -.08, table);
  const spout = add(new THREE.TorusGeometry(.05, .008, 8, 16, 1.7), gold, -.085, .56, -.08, table); spout.rotation.z = -1.2;
  const pot = add(new THREE.LatheGeometry([[0, 0], [.15, 0], [.21, .3], [.24, .31], [.24, .36], [.2, .36], [.19, .3], [0, .3]].map(p => new THREE.Vector2(...p)), 32), std('#c8673c', .85), -2.3, 0, -.6);
  const trunk = add(new THREE.CylinderGeometry(.022, .04, 2.2, 8), std('#7a5a3e', .9), -2.42, 1.35, -.82); trunk.rotation.z = .08; trunk.rotation.x = -.12; pot.receiveShadow = true;

  // Lantern
  const lamp = new THREE.Group(); lamp.position.set(.68, 2.02, -.98); scene.add(lamp);
  add(new THREE.BoxGeometry(.02, .02, .14), blueDark, 0, .17, -.05, lamp);
  const bulb = new THREE.MeshBasicMaterial({ color: '#ffd9a0' }); add(new THREE.CylinderGeometry(.05, .038, .15, 6), bulb, 0, .02, 0, lamp).castShadow = false;
  add(new THREE.ConeGeometry(.075, .07, 6), blueDark, 0, .13, 0, lamp); add(new THREE.CylinderGeometry(.045, .045, .015, 6), blueDark, 0, -.062, 0, lamp);
  for (let i = 0; i < 6; i++) add(new THREE.CylinderGeometry(.004, .004, .16, 5), blueDark, Math.cos(i * 1.0472) * .049, .02, Math.sin(i * 1.0472) * .049, lamp);

  // Light
  const sun = new THREE.DirectionalLight('#fff0d2', 3.4); sun.position.set(-2.6, 4.6, 3.6); sun.target.position.set(0, .8, 0); scene.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -3.6, right: 3, top: 3, bottom: -2.6, near: .5, far: 11 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .012; sun.shadow.radius = 3;
  const sky = new THREE.HemisphereLight('#bfdcff', '#e8c79a', 1.1); scene.add(sky);
  const lantern = new THREE.PointLight('#ffb060', 0, 5, 1.7); lantern.position.set(.68, 1.95, -.72); scene.add(lantern);
  const spill = new THREE.PointLight('#ffffff', 0, 3.4, 1.8); spill.position.set(0, 1.5, .95); scene.add(spill);
  const glowMap = glowArt(), halo = (color, x, y, z, w, h) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.set(x, y, z); s.scale.set(w, h, 1); scene.add(s); return s; };
  const lampHalo = halo('#ffb060', .68, 2.04, -.8, 1.1, 1.1);
  // Soft contact shadow under the cabinet
  const foot = add(new THREE.PlaneGeometry(1.25, 1.35).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowMap, color: '#0c1420', transparent: true, opacity: .75, depthWrite: false }), 0, .004, -.02); foot.castShadow = false; foot.renderOrder = 1;

  // Reflections: a sky dome with a bright side, baked once
  const env = new THREE.Scene(), dome = new THREE.Mesh(new THREE.SphereGeometry(5, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){vec3 c=mix(vec3(.5,.42,.33),vec3(.55,.72,.95),smoothstep(-.25,.35,p.y));c+=vec3(2.6,2.3,1.9)*smoothstep(.72,.9,dot(p,normalize(vec3(-.7,.55,.6))));c+=vec3(.9)*smoothstep(.1,.0,abs(p.x-.62))*smoothstep(-.1,.3,p.y)*step(0.,p.z);gl_FragColor=vec4(c,1.);}' }));
  env.add(dome); const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(env, .02).texture; pmrem.dispose();
  scene.background = new THREE.Color();
  const day = { sky: new THREE.Color('#6db9ee'), top: new THREE.Color('#bfdcff'), low: new THREE.Color('#efe0cc'), sun: new THREE.Color('#fff7ea') };
  const dusk = { sky: new THREE.Color('#1b2a63'), top: new THREE.Color('#5a74d8'), low: new THREE.Color('#5b3a66'), sun: new THREE.Color('#ff8a6a') };
  return {
    setDusk(k) {
      scene.background.lerpColors(day.sky, dusk.sky, k); sky.color.lerpColors(day.top, dusk.top, k); sky.groundColor.lerpColors(day.low, dusk.low, k); sun.color.lerpColors(day.sun, dusk.sun, Math.min(1, k * 1.6));
      sun.intensity = lerp(3.3, .22, k); sky.intensity = lerp(1.15, .62, k); scene.environmentIntensity = lerp(.5, .2, k);
      sun.position.set(lerp(-2.6, -4.6, k), lerp(4.6, 1.9, k), 3.6);
      lantern.intensity = k * 3; lampHalo.material.opacity = k * .42; bulb.color.set('#8d7a5c').lerp(new THREE.Color('#ffe2b0'), k); spill.intensity = k * 2.4;
    },
    tint(color) { spill.color.set(color).lerp(new THREE.Color('#ffffff'), .35); },
  };
}
