import * as THREE from '../../vendor/three.module.min.js';
import { canvasTexture } from './art.js';

// Metres. The outline is drawn as (z, y): z points at the player.
const W = .67, DEPTH0 = -.42, DEPTH1 = .47, HEIGHT = 1.9;
function outline(flip = 1) {
  const s = new THREE.Shape(), p = (z, y) => [z * flip, y];
  s.moveTo(...p(-.42, 0)); s.lineTo(...p(.30, 0)); s.lineTo(...p(.30, .62));
  s.bezierCurveTo(...p(.30, .76), ...p(.47, .76), ...p(.47, .88));
  s.lineTo(...p(.47, .95)); s.quadraticCurveTo(...p(.47, .985), ...p(.43, 1.0));
  s.lineTo(...p(.28, 1.065)); s.quadraticCurveTo(...p(.235, 1.085), ...p(.222, 1.13));
  s.lineTo(...p(.15, 1.42)); s.bezierCurveTo(...p(.13, 1.52), ...p(.33, 1.50), ...p(.335, 1.60));
  s.lineTo(...p(.345, 1.84)); s.quadraticCurveTo(...p(.345, 1.9), ...p(.285, 1.9));
  s.lineTo(...p(-.36, 1.9)); s.quadraticCurveTo(...p(-.42, 1.9), ...p(-.42, 1.84)); s.closePath();
  return s;
}
const roundRect = (w, h, r, Type = THREE.Shape) => {
  const s = new Type(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
};

export function buildMachine(screenTexture) {
  const root = new THREE.Group();
  const paint = new THREE.MeshPhysicalMaterial({ roughness: .42, clearcoat: .6, clearcoatRoughness: .22 });
  const trim = new THREE.MeshPhysicalMaterial({ roughness: .3, clearcoat: .8, clearcoatRoughness: .15 });
  const black = new THREE.MeshStandardMaterial({ color: '#15151b', roughness: .55 });
  const steel = new THREE.MeshStandardMaterial({ color: '#cfd6dc', roughness: .22, metalness: 1 });
  const iron = new THREE.MeshStandardMaterial({ color: '#33343c', roughness: .45, metalness: .75 });
  const sideArt = new THREE.MeshPhysicalMaterial({ roughness: .38, clearcoat: .7, clearcoatRoughness: .2 });
  const deckArt = new THREE.MeshPhysicalMaterial({ roughness: .3, clearcoat: .8, clearcoatRoughness: .2 });
  const kickArt = new THREE.MeshStandardMaterial({ roughness: .5 });
  const marqueeArt = new THREE.MeshBasicMaterial({ toneMapped: false });
  const add = (geo, mat, parent = root, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };

  // Two side panels, their artwork and the rubber edge moulding
  const panel = new THREE.ExtrudeGeometry(outline(), { depth: .026, bevelEnabled: false, curveSegments: 14 }); panel.translate(0, 0, -.013); panel.rotateY(-Math.PI / 2);
  const edge = outline().getPoints(14).map(p => new THREE.Vector3(0, p.y, p.x));
  const path = new THREE.CurvePath(); edge.forEach((p, i) => { const q = edge[(i + 1) % edge.length]; if (p.distanceTo(q) > 1e-4) path.add(new THREE.LineCurve3(p, q)); });
  const bead = new THREE.TubeGeometry(path, 320, .0155, 8, true);
  for (const side of [-1, 1]) {
    add(panel, paint, root, side * .352);
    add(bead, trim, root, side * .352);
    const art = new THREE.ShapeGeometry(outline(-side), 14), pos = art.attributes.position, uv = art.attributes.uv;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), a = side > 0 ? -DEPTH1 : DEPTH0; uv.setXY(i, (x - a) / (DEPTH1 - DEPTH0), pos.getY(i) / HEIGHT); }
    art.rotateY(side * Math.PI / 2); add(art, sideArt, root, side * .3665).castShadow = false;
  }
  // A slab whose outer face runs from p0 to p1. Local axes: x across, y along, z outwards.
  const slab = (p0, p1, mat, thick = .02) => {
    const dz = p1[0] - p0[0], dy = p1[1] - p0[1], len = Math.hypot(dz, dy), g = new THREE.Group();
    g.position.set(0, (p0[1] + p1[1]) / 2, (p0[0] + p1[0]) / 2); g.rotation.x = Math.atan2(dz, dy); root.add(g);
    if (mat) add(new THREE.BoxGeometry(W + .012, len, thick), mat, g, 0, 0, -thick / 2);
    g.userData.len = len; return g;
  };
  slab([.235, 0], [.235, .09], black);
  const kick = slab([.268, .085], [.268, .69], kickArt);
  slab([.268, .69], [.435, .85], black); slab([.435, .848], [.435, .95], paint);
  const deck = slab([.437, .948], [.205, 1.045], black, .03);
  add(new THREE.PlaneGeometry(W + .01, deck.userData.len), deckArt, deck, 0, 0, .0012).castShadow = false;
  const glass = slab([.2, 1.05], [.088, 1.475], null), grille = slab([.088, 1.475], [.29, 1.585], black);
  const sign = slab([.302, 1.595], [.312, 1.845], black, .04);
  slab([.30, 1.868], [-.40, 1.868], paint); slab([-.40, 1.88], [-.40, .02], black);

  // Tube and bezel
  const bezel = roundRect(W + .01, .445, .002); bezel.holes.push(roundRect(.562, .42, .03, THREE.Path));
  add(new THREE.ExtrudeGeometry(bezel, { depth: .012, bevelEnabled: true, bevelSize: .006, bevelThickness: .008, bevelSegments: 3, curveSegments: 8 }), black, glass, 0, 0, -.012);
  const tube = new THREE.PlaneGeometry(.556, .417, 24, 18), tp = tube.attributes.position;
  for (let i = 0; i < tp.count; i++) { const x = tp.getX(i) / .278, y = tp.getY(i) / .2085; tp.setZ(i, -.013 * (x * x * .6 + y * y * .55)); }
  tube.computeVertexNormals();
  add(new THREE.PlaneGeometry(.6, .435), new THREE.MeshBasicMaterial({ color: '#030304' }), glass, 0, 0, -.012).castShadow = false;
  const crt = new THREE.ShaderMaterial({
    uniforms: { map: { value: screenTexture }, power: { value: 1 }, roll: { value: 0 } },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D map;uniform float power,roll;varying vec2 u;
      void main(){
        vec2 c=u-.5; float px=max(fwidth(u.y)*240.,.0001);
        vec3 col=vec3(texture2D(map,u+c*.0035).r,texture2D(map,u).g,texture2D(map,u-c*.0035).b);
        vec3 halo=(texture2D(map,u+vec2(.007,.004)).rgb+texture2D(map,u-vec2(.007,-.005)).rgb+texture2D(map,u+vec2(0.,-.008)).rgb)/3.;
        col=col*.97+halo*halo*.2*(1.-col);
        float line=.5+.5*cos(u.y*240.*6.28318);                      // 240 scan lines
        col*=1.-.30*line*(1.-smoothstep(.25,.6,px));                // fade out before they shimmer
        col*=1.-smoothstep(.42,.86,length(c*vec2(1.08,1.12)))*.55;
        col+=.035*smoothstep(.02,.0,abs(u.y-roll));
        float sheen=smoothstep(.62,1.,u.y+u.x*.25-.12)*.05;
        gl_FragColor=vec4(col*power+vec3(.012,.013,.02)+sheen,1.);
        #include <colorspace_fragment>
      }`,
  });
  const tubeMesh = add(tube, crt, glass, 0, 0, .012); tubeMesh.castShadow = false; tubeMesh.name = 'screen';

  // Speaker holes above the tube
  const hole = new THREE.CircleGeometry(.0052, 8), holes = new THREE.InstancedMesh(hole, new THREE.MeshBasicMaterial({ color: '#000' }), 90), m4 = new THREE.Matrix4();
  for (let i = 0; i < 90; i++) { const s = i < 45 ? -1 : 1, k = i % 45; m4.makeTranslation(s * .17 + (k % 9 - 4) * .017, (Math.floor(k / 9) - 2) * .017, .001); holes.setMatrixAt(i, m4); }
  grille.add(holes);

  // Lit sign with steel retainers
  add(new THREE.PlaneGeometry(W + .008, .235), marqueeArt, sign, 0, 0, .002).castShadow = false;
  for (const y of [-.121, .121]) add(new THREE.BoxGeometry(W + .012, .012, .012), steel, sign, 0, y, .004);

  // Joystick
  const lathe = (pts, n = 28) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)).reverse(), n).rotateX(Math.PI / 2);
  add(lathe([[0, .006], [.04, .006], [.044, .003], [.045, 0]]), iron, deck, -.19, 0, 0);
  const stick = new THREE.Group(); stick.position.set(-.19, 0, .003); deck.add(stick);
  add(new THREE.CylinderGeometry(.0065, .0075, .075, 14).rotateX(Math.PI / 2), steel, stick, 0, 0, .037);
  add(lathe([[0, .012], [.018, .010], [.024, .004], [.026, 0]]), black, stick);
  const knob = new THREE.MeshPhysicalMaterial({ roughness: .18, clearcoat: 1, clearcoatRoughness: .05 });
  add(new THREE.SphereGeometry(.0265, 32, 22), knob, stick, 0, 0, .088);
  // Buttons
  const capA = new THREE.MeshPhysicalMaterial({ roughness: .22, clearcoat: 1, clearcoatRoughness: .08 }), capB = capA.clone();
  const button = (x, y, r, mat) => {
    add(lathe([[r * .84, .004], [r * .86, .012], [r * .98, .013], [r * 1.1, .008], [r * 1.13, 0]]), mat, deck, x, y, 0);
    return add(lathe([[0, .0145], [r * .5, .0152], [r * .74, .018], [r * .82, .016], [r * .83, 0]]), mat, deck, x, y, .002);
  };
  const a = button(.115, .018, .037, capA), b = button(.235, .018, .030, capB);

  // Coin door
  const door = new THREE.Group(); door.position.set(0, -.06, 0); kick.add(door);
  add(new THREE.ExtrudeGeometry(roundRect(.27, .34, .012), { depth: .008, bevelEnabled: true, bevelSize: .004, bevelThickness: .003, bevelSegments: 2 }), iron, door);
  add(new THREE.ExtrudeGeometry(roundRect(.236, .306, .008), { depth: .006, bevelEnabled: true, bevelSize: .003, bevelThickness: .002, bevelSegments: 2 }), black, door, 0, 0, .008);
  const coinFace = canvasTexture(128, 160, (g, w, h) => { g.fillStyle = '#d3141f'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '30px Bowlby'; g.textAlign = 'center'; g.fillText('INSERT', w / 2, 112); g.fillText('COIN', w / 2, 144); g.fillStyle = '#2a0205'; g.fillRect(w / 2 - 7, 14, 14, 62); });
  const reject = new THREE.MeshBasicMaterial({ map: coinFace });
  for (const x of [-.056, .056]) { add(new THREE.BoxGeometry(.074, .092, .012), steel, door, x, .06, .016); add(new THREE.PlaneGeometry(.058, .074), reject, door, x, .06, .0225).castShadow = false; }
  add(new THREE.BoxGeometry(.13, .07, .008), iron, door, 0, -.085, .016); add(new THREE.PlaneGeometry(.1, .045), new THREE.MeshBasicMaterial({ color: '#050507' }), door, 0, -.087, .0205);
  add(new THREE.CylinderGeometry(.01, .01, .012, 16).rotateX(Math.PI / 2), steel, door, 0, .005, .018);
  // Bolts on the deck
  for (const x of [-.31, .31]) for (const y of [-.1, .1]) add(lathe([[0, .004], [.004, .0035], [.007, 0]], 12), steel, deck, x, y, .001);

  // Generous invisible touch targets
  const ghost = new THREE.MeshBasicMaterial({ visible: false }), hit = [];
  const target = (name, parent, x, y, z, w, h, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), ghost); m.position.set(x, y, z); m.name = name; parent.add(m); hit.push(m); };
  target('stick', deck, -.19, 0, .05, .17, .2, .13); target('a', deck, .115, .015, .01, .115, .17, .03); target('b', deck, .235, .015, .01, .11, .17, .03);
  target('coin', door, 0, 0, .02, .27, .34, .03); hit.push(tubeMesh);

  const slot = new THREE.Object3D(); slot.position.set(.056, .075, .03); door.add(slot);
  return {
    root, hit, stick, buttons: { a, b }, crt, slot, reject,
    wear(l) {
      const s = l.skin; paint.color.set(s.body); trim.color.set(s.trim); knob.color.set(s.trim); capA.color.set(s.pop); capB.color.set(s.ink);
      for (const [mat, map] of [[sideArt, l.side], [deckArt, l.deck], [kickArt, l.kick], [marqueeArt, l.marquee]]) { mat.map = map; mat.needsUpdate = true; }
    },
    glow(k) { marqueeArt.color.setScalar(.9 + k * .22); },
  };
}
