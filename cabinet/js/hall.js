import * as THREE from '../../vendor/three.module.min.js';
import { canvasTexture } from './art.js';

// A retro games hall without ends. Wall and floor repeat once per machine, so the row can loop forever.
export const GAP = 1.02;
const PER = 4, WALL_H = 3.2;
let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function tileArt() {
  const map = canvasTexture(512, 512, (g, S) => {
    const c = S / 2, white = '#f1e9d6', blue = '#1f5f96', ochre = '#e2a33f', pale = '#a9cbdd';
    g.fillStyle = white; g.fillRect(0, 0, S, S);
    const star = (x, y, r, col, q = .62) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, k = i % 2 ? r * q : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * k, y + Math.sin(a) * k); } g.fill(); };
    for (const [x, y] of [[0, 0], [S, 0], [0, S], [S, S]]) { star(x, y, 190, pale); star(x, y, 128, blue); star(x, y, 62, white); }
    star(c, c, 232, blue, .7); star(c, c, 196, white, .7); star(c, c, 140, ochre); star(c, c, 84, white); star(c, c, 44, blue);
    g.strokeStyle = 'rgba(60,50,50,.5)'; g.lineWidth = 5; g.strokeRect(0, 0, S, S);
    for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '70,50,40'},${rnd() * .1})`; g.fillRect(rnd() * S, rnd() * S, 2 + rnd() * 5, 2 + rnd() * 5); }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping; return map;
}
// One machine wide: cream plaster, a rolling seventies stripe, glazed tiles below. Lamp pools are painted in.
function wallArt() {
  const map = canvasTexture(480, 1280, (g, w, h) => {
    const y = m => h - m / WALL_H * h;
    g.fillStyle = '#f3d9a4'; g.fillRect(0, 0, w, h);
    ['#7c1f2c', '#d9432a', '#f08a2c', '#f6c04a', '#1f8a86'].forEach((c, i) => { g.strokeStyle = c; g.lineWidth = 38; g.beginPath(); for (let x = -10; x <= w + 10; x += 10) g[x < 0 ? 'moveTo' : 'lineTo'](x, y(2.42) + i * 37 + Math.sin(x / w * Math.PI * 2) * 62); g.stroke(); });
    g.fillStyle = '#17486f'; g.fillRect(0, y(1.05), w, h); const t = 60;
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const v = rnd() * 14 - 7; g.fillStyle = (r + c) % 2 ? `rgb(${236 + v},${228 + v},${206 + v})` : `rgb(${30 + v},${98 + v},${146 + v})`; g.fillRect(c * t + 2, y(1.0) + r * t + 2, t - 4, t - 4); }
    g.fillStyle = '#7c1f2c'; g.fillRect(0, y(1.06), w, 14);
    const pool = g.createRadialGradient(w / 2, y(2.5), 10, w / 2, y(1.9), h * .52); pool.addColorStop(0, 'rgba(60,16,30,0)'); pool.addColorStop(.38, 'rgba(60,16,30,.16)'); pool.addColorStop(1, 'rgba(44,12,32,.68)'); g.fillStyle = pool; g.fillRect(0, 0, w, h);
  });
  map.wrapS = THREE.RepeatWrapping; return map;
}
const glowArt = () => canvasTexture(128, 128, (g, S) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.42)'); r.addColorStop(.65, 'rgba(255,255,255,.1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, S, S); });

// The page version starts in a black studio: a dark mirror floor and no wall to see.
const dark = (w, h, c, speck) => { const m = canvasTexture(w, h, g => { g.fillStyle = c; g.fillRect(0, 0, w, h); for (let i = 0; i < speck; i++) { g.fillStyle = `rgba(255,255,255,${rnd() * .05})`; g.fillRect(rnd() * w, rnd() * h, 1, 1); } }); m.wrapS = m.wrapT = THREE.RepeatWrapping; return m; };

export function buildHall(scene, renderer, studio) {
  scene.background = new THREE.Color('#2a0f1f'); const wide = GAP * PER * 4, set = new THREE.Group(), lamps = new THREE.Group(); set.add(lamps); scene.add(set);
  const tiles = studio ? dark(256, 256, '#0b0a0d', 400) : tileArt(); 
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(wide, 6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tiles, roughness: .38 })); floor.position.z = 2.2; floor.receiveShadow = true; set.add(floor);
  const paper = studio ? dark(64, 64, '#000000', 0) : wallArt(); 
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(wide, WALL_H), new THREE.MeshStandardMaterial({ map: paper, roughness: .75 })); wall.position.set(0, WALL_H / 2, -.72); wall.receiveShadow = true; set.add(wall);
  const skirting = new THREE.Mesh(new THREE.BoxGeometry(wide, .1, .03), new THREE.MeshStandardMaterial({ color: '#3a1420', roughness: .5 })); skirting.position.set(0, .05, -.7); set.add(skirting);
  // Enamel pendant lamps, one per machine
  const n = PER * 4 + 1, o = new THREE.Object3D(), row = (geo, mat, y, z) => { const m = new THREE.InstancedMesh(geo, mat, n); for (let i = 0; i < n; i++) { o.position.set((i - (n - 1) / 2) * GAP, y, z); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.frustumCulled = false; lamps.add(m); };
  row(new THREE.LatheGeometry([[.17, 0], [.165, .02], [.1, .075], [.045, .1], [.035, .15], [0, .15]].map(p => new THREE.Vector2(...p)), 28), new THREE.MeshStandardMaterial({ color: '#d9432a', roughness: .3, side: THREE.DoubleSide }), 2.36, .12);
  row(new THREE.SphereGeometry(.055, 16, 12), new THREE.MeshBasicMaterial({ color: '#fff0c4' }), 2.375, .12); row(new THREE.CylinderGeometry(.004, .004, 1, 5), new THREE.MeshBasicMaterial({ color: '#2a0f1f' }), 3.0, .12);

  const glow = glowArt(), warm = new THREE.HemisphereLight('#ffe2bd', '#5a2c40', .72); scene.add(warm);
  const key = new THREE.DirectionalLight('#ffe9cc', 1.45); key.castShadow = true; key.shadow.mapSize.set(2048, 1024); Object.assign(key.shadow.camera, { left: -5, right: 5, top: 2.4, bottom: -2.4, near: .5, far: 9 }); key.shadow.bias = -.0005; key.shadow.normalBias = .015; key.shadow.radius = 4; scene.add(key, key.target);
  const lamp = new THREE.SpotLight('#ffe6bd', 34, 5, .36, .9, 1.6); scene.add(lamp, lamp.target);
  const spill = new THREE.PointLight('#ffffff', 1.5, 3, 1.8); scene.add(spill);

  const env = new THREE.Scene(); env.add(new THREE.Mesh(new THREE.SphereGeometry(5, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){vec3 c=mix(vec3(.32,.16,.16),vec3(.85,.62,.42),smoothstep(-.3,.5,p.y));c+=vec3(3.,2.5,1.8)*smoothstep(.86,.95,dot(p,normalize(vec3(-.45,.75,.5))));c+=vec3(1.6,1.4,1.1)*smoothstep(.06,.0,abs(p.y-.42))*step(.1,p.z);gl_FragColor=vec4(c,1.);}' })));
  const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(env, .02).texture; scene.environmentIntensity = .34; pmrem.dispose();
  return {
    floor, wall, skirting, lamps, warm, key, tile: GAP / 2, gap: GAP,
    // Soft dark patch under a machine, and its colour spilling on the shiny floor
    ground(root, color) {
      const flat = (w, h, z, mat, order) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false, ...mat })); m.position.set(0, .003 + order * .001, z); m.renderOrder = order; root.add(m); return m; };
      flat(1.15, 1.25, -.03, { color: '#1a0710', opacity: .85 }, 1); return flat(1.25, 1.5, .85, { color, opacity: .3, blending: THREE.AdditiveBlending }, 2);
    },
    follow(x, color) { set.position.x = Math.round(x / GAP) * GAP; if (color) spill.color.lerp(color, .12); key.position.set(x - 1.6, 4.4, 3.4); key.target.position.set(x, .7, 0); },
    light(x) { lamp.position.set(x, 2.9, 1.5); lamp.target.position.set(x, .9, 0); spill.position.set(x, 1.45, .95); },
  };
}
