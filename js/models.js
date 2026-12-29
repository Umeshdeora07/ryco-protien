// 3D objects, all built in code so there are no model files to load.
import * as THREE from 'three';
import { LOGO_PATH, LOGO_BOX } from './logo.js';

const V2 = (a) => a.map(([x, y]) => new THREE.Vector2(x, y));
const lathe = (pts, seg = 96) => new THREE.LatheGeometry(V2(pts), seg);
const mesh = (g, m, cast = true) => {
  const o = new THREE.Mesh(g, m);
  o.castShadow = cast; o.receiveShadow = true;
  return o;
};
const plastic = (color, o = {}) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.25, ...o });

/* ---------- packaging artwork ---------- */

function drawLogo(c, cx, cy, width, color) {
  const [x, y, w, h] = LOGO_BOX, s = width / w;
  c.save();
  c.translate(cx - (w * s) / 2 - x * s, cy - (h * s) / 2 - y * s);
  c.scale(s, s);
  c.fillStyle = color;
  c.fill(new Path2D(LOGO_PATH));
  c.restore();
}

// The label wraps the tub, so the front is printed twice, half a turn apart.
export function labelTexture(f) {
  const W = 4096, H = 1114, cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  c.fillStyle = f.label; c.fillRect(0, 0, W, H);

  // melting band along the top of the label
  const L = [70, 190, 110, 40, 150, 90, 230, 60], n = 16, cw = W / n, g = cw * 0.4, d = cw - g, b = 80;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(0, b);
  for (let i = 0; i < n; i++) {
    const x = i * cw, l = b + L[i % 8];
    c.arc(x + g / 2, b, g / 2, Math.PI, 0, false);
    c.lineTo(x + g, l);
    c.arc(x + g + d / 2, l, d / 2, Math.PI, 0, true);
    c.lineTo(x + cw, b);
  }
  c.lineTo(W, 0); c.closePath(); c.fillStyle = f.labelDrip; c.fill();

  for (const cx of [W * 0.25, W * 0.75]) {
    drawLogo(c, cx, 590, 1010, f.labelInk);
    c.textAlign = 'center'; c.fillStyle = f.labelInk;
    c.font = '132px Bagel, sans-serif'; c.fillText(f.name, cx, 920);
    c.font = '600 58px Figtree, sans-serif'; c.fillText('Protein powder', cx, 1010);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

function lidTexture(f) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512;
  const c = cv.getContext('2d');
  c.fillStyle = f.tub; c.fillRect(0, 0, 512, 512);
  drawLogo(c, 256, 262, 330, f.label);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

/* ---------- powder ---------- */

const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, k = (t) => t * t * (3 - 2 * t);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * k(u) + (c - a) * k(v) + (a - b - c + d) * k(u) * k(v);
}
let grain;
const grainTexture = () => {
  if (grain) return grain;
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const c = cv.getContext('2d'), im = c.createImageData(256, 256);
  for (let i = 0; i < im.data.length; i += 4) {
    const v = 150 + Math.random() * 105; im.data.set([v, v, v, 255], i);
  }
  c.putImageData(im, 0, 0);
  grain = new THREE.CanvasTexture(cv);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.repeat.set(3, 3);
  return grain;
};
export const powderMaterial = (color) =>
  new THREE.MeshStandardMaterial({ color, roughness: 1, bumpMap: grainTexture(), bumpScale: 2.2, map: grainTexture() });

function mound(radius, height, rough, mat) {
  const N = 40, S = 72, pos = [], uv = [], idx = [];
  for (let r = 0; r <= N; r++) for (let s = 0; s <= S; s++) {
    const t = r / N, a = (s / S) * Math.PI * 2, x = Math.cos(a) * t * radius, z = Math.sin(a) * t * radius;
    const n = noise(x * 5 / radius + 9, z * 5 / radius + 4) * 0.65 + noise(x * 13 / radius + 40, z * 13 / radius + 20) * 0.35;
    pos.push(x, height * (1 - t * t) + (n - 0.4) * rough * (1 - t ** 6), z);
    uv.push(x / radius / 2 + 0.5, z / radius / 2 + 0.5);
    if (r < N && s < S) { const i = r * (S + 1) + s, j = i + S + 1; idx.push(i, i + 1, j, j, i + 1, j + 1); }
  }
  const b = new THREE.BufferGeometry();
  b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  b.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  b.setIndex(idx); b.computeVertexNormals();
  return mesh(b, mat);
}

/* ---------- objects ---------- */

export function makeTub(f) {
  const root = new THREE.Group(), body = new THREE.Group(), lid = new THREE.Group();
  const bodyMat = plastic(f.tub);
  bodyMat.side = THREE.DoubleSide;
  const labelMat = plastic('#ffffff', { map: labelTexture(f), roughness: 0.45, clearcoat: 0.35 });
  const topMat = plastic('#ffffff', { map: lidTexture(f) });
  const powder = powderMaterial(f.powder);

  body.add(mesh(lathe([[0, 0], [0.9, 0], [0.96, 0.02], [1, 0.08], [1, 2.02], [0.985, 2.08], [0.93, 2.12], [0.9, 2.14],
    [0.9, 2.4], [0.885, 2.415], [0.86, 2.415], [0.85, 2.4], [0.85, 0.4], [0, 0.4]]), bodyMat));
  const label = mesh(new THREE.CylinderGeometry(1.006, 1.006, 1.72, 128, 1, true), labelMat);
  label.position.y = 1.04; label.rotation.y = -Math.PI / 2;
  body.add(label);
  const heap = mound(0.85, 0.16, 0.16, powder);
  heap.position.y = 2.0;
  body.add(heap);

  lid.add(mesh(lathe([[0.93, 0], [0.99, 0], [0.99, 0.34], [0.97, 0.39], [0.92, 0.41], [0.86, 0.41], [0.84, 0.385], [0, 0.385], [0, 0.32], [0.93, 0.32], [0.93, 0]]), bodyMat));
  const ridge = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.017, 0.27, 2, 6), bodyMat, 90);
  const m = new THREE.Matrix4();
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * Math.PI * 2;
    ridge.setMatrixAt(i, m.makeTranslation(Math.cos(a) * 0.99, 0.18, Math.sin(a) * 0.99));
  }
  lid.add(ridge);
  const disc = mesh(new THREE.CircleGeometry(0.83, 64), topMat, false);
  disc.rotation.x = -Math.PI / 2; disc.position.y = 0.388;
  lid.add(disc);
  lid.position.y = 2.13;

  root.add(body, lid);
  root.userData = { lid, body };
  return root;
}

export function makeScoop(powderMat) {
  const g = new THREE.Group(), mat = plastic('#ffffff', { side: THREE.DoubleSide, roughness: 0.3 });
  g.add(mesh(lathe([[0, -0.4], [0.24, -0.4], [0.31, -0.35], [0.36, 0], [0.385, 0.01], [0.385, 0.03], [0.35, 0.03], [0.29, -0.33], [0, -0.36]], 48), mat));
  const s = new THREE.Shape();
  s.moveTo(0.34, -0.09); s.lineTo(1.5, -0.12); s.absarc(1.55, 0, 0.12, -Math.PI / 2, Math.PI / 2); s.lineTo(0.34, 0.09);
  const hole = new THREE.Path(); hole.absarc(1.53, 0, 0.055, 0, Math.PI * 2); s.holes.push(hole);
  const h = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 20 }), mat);
  h.rotation.x = -Math.PI / 2; h.position.y = -0.03;
  g.add(h);
  const heap = mound(0.35, 0.24, 0.1, powderMat);
  g.add(heap);
  g.userData = { heap };
  return g;
}

export function makeBottle() {
  const g = new THREE.Group();
  const p = [[0, 0], [0.42, 0], [0.5, 0.06], [0.5, 1.15], [0.44, 1.4], [0.24, 1.75], [0.21, 1.95], [0.21, 2.2], [0.25, 2.22], [0.25, 2.32], [0.21, 2.34]];
  g.add(mesh(lathe(p, 64), plastic('#ffffff', { roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04, side: THREE.DoubleSide })));
  const band = mesh(new THREE.CylinderGeometry(0.504, 0.504, 0.55, 64, 1, true), plastic('#1d6fe0', { roughness: 0.3 }));
  band.position.y = 0.68;
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 180;
  const c = cv.getContext('2d');
  c.fillStyle = '#1d6fe0'; c.fillRect(0, 0, 1024, 180);
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '120px Bagel, sans-serif';
  for (const x of [256, 768]) c.fillText('Milk', x, 130);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  band.material.map = t; band.material.color.set('#fff'); band.rotation.y = -Math.PI / 2;
  g.add(band);
  return g;
}

const IN = [[0.0, 0.5], [0.3, 0.54], [0.47, 0.72], [0.55, 1.05], [0.62, 1.6], [0.76, 2.75]]; // inside of the glass
const innerRadius = (y) => {
  for (let i = 1; i < IN.length; i++) if (y <= IN[i][1]) {
    const [r0, y0] = IN[i - 1], [r1, y1] = IN[i];
    return r0 + ((r1 - r0) * Math.max(0, y - y0)) / (y1 - y0);
  }
  return 0.76;
};

export function makeGlass(f) {
  const g = new THREE.Group();
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff', transparent: true, opacity: 0.2, roughness: 0.03, metalness: 0, clearcoat: 1,
    envMapIntensity: 1.7, side: THREE.DoubleSide, depthWrite: false,
  });
  const cup = mesh(lathe([[0, 0.03], [0.62, 0.03], [0.66, 0.05], [0.62, 0.09], [0.24, 0.17], [0.17, 0.26], [0.24, 0.38], [0.46, 0.52],
    [0.58, 0.72], [0.62, 1.05], [0.69, 1.6], [0.86, 2.95], [0.85, 2.99], [0.82, 2.99], [0.81, 2.95]], 72), glassMat);
  cup.renderOrder = 5; cup.receiveShadow = false;

  const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0.5);
  const u = { uMix: { value: 0 }, uTime: { value: 0 }, uShake: { value: new THREE.Color(f.shake) } };
  const liquid = (clip) => {
    const m = new THREE.MeshPhysicalMaterial({ color: '#fffaf0', roughness: 0.28, clearcoat: 0.5, emissive: '#fff3df', emissiveIntensity: 0.05, side: THREE.DoubleSide, clippingPlanes: clip ? [plane] : [] });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = (modelMatrix * vec4(position,1.)).xyz - modelMatrix[3].xyz * vec3(1.,0.,1.);');
      // milk and powder fold into each other with a warped noise field
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vP; uniform float uMix, uTime; uniform vec3 uShake;
        float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
        float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
          return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
                     mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        float an = uTime*.5 + uMix*9. - length(vP.xz)*3.; mat2 ro = mat2(cos(an),-sin(an),sin(an),cos(an));
        vec3 q = vP; q.xz = ro*q.xz; q.y = q.y*.9 + uTime*.12;
        float w = n3(q*2.2 + n3(q*3.1+uTime*.2)*1.8)*.7 + n3(q*6.)*.3;
        float k = smoothstep(.0, .16, uMix*1.3 - w*(1.-uMix*.15) + (vP.y-1.6)*.12*(1.-uMix));
        diffuseColor.rgb = mix(diffuseColor.rgb, uShake, k*step(.001,uMix));`);
    };
    return m;
  };
  const side = mesh(lathe(IN, 64), liquid(true));
  const top = mesh(new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2), liquid(false));

  const foamMat = new THREE.MeshPhysicalMaterial({ color: '#fff4e4', roughness: 0.55, clearcoat: 0.3 });
  const foam = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), foamMat, 150);
  const mt = new THREE.Matrix4();
  for (let i = 0; i < 150; i++) {
    const r = Math.sqrt(i / 150) * 0.7, a = i * 2.39996, s = 0.075 + hash(i, 3) * 0.075;
    mt.makeScale(s, s * 0.8, s).setPosition(Math.cos(a) * r, 0.1 * (1 - (r / 0.75) ** 2) + hash(i, 7) * 0.04, Math.sin(a) * r);
    foam.setMatrixAt(i, mt);
  }
  foam.castShadow = true;

  const sc = document.createElement('canvas'); sc.width = 64; sc.height = 256;
  const c = sc.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, 64, 256); c.fillStyle = '#ff5230';
  for (let y = -64; y < 256; y += 64) { c.beginPath(); c.moveTo(0, y + 64); c.lineTo(64, y); c.lineTo(64, y + 32); c.lineTo(0, y + 96); c.fill(); }
  const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace; st.wrapT = THREE.RepeatWrapping; st.repeat.y = 3;
  const straw = mesh(new THREE.CylinderGeometry(0.075, 0.075, 3.1, 24, 1, true), plastic('#fff', { map: st, side: THREE.DoubleSide }));

  g.add(cup, side, top, foam, straw);
  const set = (level, mix, froth, strawIn, time, worldY = 0) => {
    const y = 0.5 + level * 2.12, on = level > 0.004;
    side.visible = top.visible = on;
    plane.constant = y + worldY;
    const r = innerRadius(y) * 0.995; top.scale.set(r, 1, r); top.position.y = y;
    u.uMix.value = mix; u.uTime.value = time;
    foam.visible = froth > 0.01; foam.position.y = y - 0.04 - (1 - froth) * 0.24; foam.scale.set(0.7 + froth * 0.3, froth, 0.7 + froth * 0.3);
    straw.visible = strawIn > 0.001;
    straw.position.set(0.3, 2.35 + (1 - strawIn) * 4, -0.12); straw.rotation.z = -0.2;
  };
  set(0, 0, 0, 0, 0);
  g.userData = { set, uniforms: u, foamMat, surface: () => top.position.y };
  return g;
}

/* ---------- things floating around the hero ---------- */

export function makeFloaters(kind) {
  const g = new THREE.Group();
  if (kind === 'chocolate') {
    const s = new THREE.Shape(), a = 0.2, r = 0.05;
    s.moveTo(-a + r, -a); s.lineTo(a - r, -a); s.quadraticCurveTo(a, -a, a, -a + r); s.lineTo(a, a - r); s.quadraticCurveTo(a, a, a - r, a);
    s.lineTo(-a + r, a); s.quadraticCurveTo(-a, a, -a, a - r); s.lineTo(-a, -a + r); s.quadraticCurveTo(-a, -a, -a + r, -a);
    const base = new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 4 });
    const mat = plastic('#4a1f12', { roughness: 0.32 });
    for (let i = 0; i < 9; i++) {
      const o = new THREE.Group(); o.add(mesh(base, mat));
      if (i % 3 === 0) { const b = mesh(base, mat); b.position.x = 0.45; o.add(b); }
      g.add(o);
    }
  } else {
    const petal = new THREE.SphereGeometry(1, 20, 12), pm = plastic('#fffaf0', { roughness: 0.6, clearcoat: 0 }), cm = plastic('#ffb01f', { roughness: 0.6 });
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.6, 0, 0), new THREE.Vector3(0, 0.3, 0.1), new THREE.Vector3(0.6, -0.05, 0));
    const pod = new THREE.TubeGeometry(curve, 30, 0.05, 10), podM = plastic('#3b1a10', { roughness: 0.45 });
    for (let i = 0; i < 9; i++) {
      const o = new THREE.Group();
      if (i % 3 === 1) o.add(mesh(pod, podM));
      else {
        for (let k = 0; k < 6; k++) {
          const p = mesh(petal, pm), t = (k / 6) * Math.PI * 2;
          p.scale.set(0.19, 0.085, 0.022); p.position.set(Math.cos(t) * 0.18, Math.sin(t) * 0.18, 0); p.rotation.set(0, 0, t); p.rotateY(-0.35);
          o.add(p);
        }
        const c = mesh(new THREE.ConeGeometry(0.075, 0.16, 20, 1, true), cm); cm.side = THREE.DoubleSide;
        c.rotation.x = -Math.PI / 2; c.position.z = 0.08; o.add(c);
      }
      g.add(o);
    }
  }
  return g;
}
