// The scroll story: one 3D stage whose every position is a function of scroll progress p (0 to 1).
import * as THREE from 'three';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { FLAVOURS } from './config.js';
import { makeTub, makeScoop, makeBottle, makeGlass, makeFloaters, powderMaterial } from './models.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (t) => t * t * (3 - 2 * t);
export const seg = (p, a, b) => ease(clamp((p - a) / (b - a)));
// keyframes: rows of [progress, ...values]
const kf = (p, rows) => {
  if (p <= rows[0][0]) return rows[0].slice(1);
  for (let i = 1; i < rows.length; i++) if (p <= rows[i][0]) {
    const a = rows[i - 1], b = rows[i], t = ease((p - a[0]) / (b[0] - a[0]));
    return a.slice(1).map((v, k) => v + (b[k + 1] - v) * t);
  }
  return rows.at(-1).slice(1);
};

const CAMERA = [ // progress, elevation, distance, look-at height
  [0, 0.12, 9.6, 1.3], [0.12, 0.12, 9.6, 1.3], [0.26, 1.02, 7.6, 1.9], [0.41, 0.98, 7.6, 1.9],
  [0.5, 0.14, 10.6, 2.05], [0.62, 0.2, 10.6, 2.05], [0.7, 0.52, 8.8, 1.8], [0.76, 0.5, 8.8, 1.8], [0.86, 0.13, 10.8, 1.55], [1, 0.13, 10.8, 1.55],
];
const SCOOP = [ // progress, x, y, z, tilt, yaw
  [0.25, 4.6, 4.6, 0.6, 0, 0], [0.31, 0.5, 3.1, 0.1, 0.75, 0], [0.345, 0.05, 2.12, 0.05, 0.5, 0], [0.37, -0.05, 2.2, 0, 0, 0],
  [0.41, 0, 3.3, 0.1, 0, 0], [0.47, 4.5, 5.2, 0, 0, 0], [0.6, 4.5, 4.6, 0, 0, 0], [0.64, 0.5, 4.05, 0, 0, 0],
  [0.665, 0.45, 4.05, 0, 1.9, 0], [0.705, 0.45, 4.05, 0, 2.1, 0], [0.75, 4.8, 5.2, 0, 0.6, 0],
];
const BOTTLE = [ // progress, x, y, tilt
  [0.47, -4.5, 6.2, 0], [0.525, -1.95, 4.35, -1.2], [0.545, -1.95, 4.45, -1.85], [0.585, -1.95, 4.5, -2.02], [0.6, -2, 4.5, -1.2], [0.64, -4.8, 6.4, 0],
];
const N = 1100;

export function createScene(canvas, flavour, calm) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.62;
  const sun = new THREE.DirectionalLight('#fff3e0', 2.6);
  sun.position.set(-4, 8, 5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -4, far: 24 });
  sun.shadow.radius = 6; sun.shadow.normalBias = 0.03;
  scene.add(sun);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.24, color: '#1a0804' }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  scene.add(floor);

  const keys = Object.keys(FLAVOURS), tubs = {}, floaters = {};
  const pivot = new THREE.Group(), spin = new THREE.Group();
  pivot.add(spin); spin.position.y = -1.26; scene.add(pivot);
  for (const k of keys) {
    tubs[k] = makeTub(FLAVOURS[k]); tubs[k].visible = k === flavour; spin.add(tubs[k]);
    floaters[k] = makeFloaters(k); scene.add(floaters[k]);
  }
  const powder = powderMaterial(FLAVOURS[flavour].powder);
  const scoop = makeScoop(powder), bottle = makeBottle(), glass = makeGlass(FLAVOURS[flavour]);
  bottle.children.forEach((c) => (c.position.y -= 1.2)); // tilt around its middle
  scene.add(scoop, bottle, glass);

  const stream = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), powder, N);
  stream.castShadow = true; stream.frustumCulled = false; scene.add(stream);
  const rnd = Array.from({ length: N }, () => [Math.random(), Math.random(), Math.random(), Math.random()]);
  const milkMat = new THREE.MeshPhysicalMaterial({ color: '#fffaf0', roughness: 0.2, clearcoat: 0.6, emissive: '#fff3df', emissiveIntensity: 0.16 });
  const milk = new THREE.Mesh(new THREE.BufferGeometry(), milkMat); milk.castShadow = true; scene.add(milk);

  let w = 1, h = 1, wide = true, zoom = 1;
  const resize = () => {
    w = canvas.clientWidth || 1; h = canvas.clientHeight || 1;
    renderer.setPixelRatio(Math.min(devicePixelRatio, w < 800 ? 1.75 : 1.8));
    renderer.setSize(w, h, false);
    const a = w / h; wide = a > 1.15; zoom = Math.max(1, (wide ? 1 : 0.72) / a);
    camera.aspect = a;
    if (wide) camera.setViewOffset(w, h, -w * 0.15, -h * 0.015, w, h);
    else camera.setViewOffset(w, h, 0, -h * 0.12, w, h);
    camera.updateProjectionMatrix();
  };
  resize();

  let current = flavour, turn = null;
  const target = { shake: new THREE.Color(FLAVOURS[flavour].shake), powder: new THREE.Color(FLAVOURS[flavour].powder) };
  const setFlavour = (k) => {
    if (k === current) return;
    turn = { from: current, to: k, t: calm ? 1 : 0 }; current = k;
    target.shake.set(FLAVOURS[k].shake); target.powder.set(FLAVOURS[k].powder);
  };

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), v = new THREE.Vector3(), sv = new THREE.Vector3();
  const curvePts = [0, 1, 2, 3].map(() => new THREE.Vector3());
  let intro = calm ? 1 : 0, mx = 0, my = 0, yaw = 0, lastMilk = '';
  const pointer = { x: 0, y: 0 };
  const show = {}; keys.forEach((k) => (show[k] = k === flavour ? 1 : 0));

  function render(p, dt, time) {
    intro = Math.min(1, intro + dt / 1.9);
    mx += (pointer.x - mx) * 0.06; my += (pointer.y - my) * 0.06;

    /* camera */
    const [el, dist, ty] = kf(p, CAMERA), fin = seg(p, 0.76, 0.88);
    const d = dist * zoom * (wide ? 1 : 1 + fin * 0.34), az = mx * 0.09;
    camera.position.set(Math.sin(az) * Math.cos(el) * d, ty + Math.sin(el + my * 0.03) * d, Math.cos(az) * Math.cos(el) * d);
    camera.lookAt(0, ty, 0);

    /* flavour change: one full spin, labels swap when the tub is edge-on */
    if (turn) {
      turn.t = Math.min(1, turn.t + dt / 0.9); yaw = ease(turn.t) * Math.PI * 2;
      if (turn.t > 0.45) keys.forEach((k) => (tubs[k].visible = k === turn.to));
      if (turn.t >= 1) { turn = null; yaw = 0; }
    }
    glass.userData.uniforms.uShake.value.lerp(target.shake, 0.08); powder.color.lerp(target.powder, 0.08);

    /* tub: tumbles in on load, leaves for the glass, comes back at the end */
    const i = 1 - Math.pow(1 - intro, 3), roll = (1 - i) * Math.PI * 2;
    const wob = intro > 0.55 ? Math.sin((intro - 0.55) * 26) * 0.11 * Math.pow(1 - (intro - 0.55) / 0.45, 2) : 0;
    const a = roll + wob, out = seg(p, 0.42, 0.51), back = seg(p, 0.77, 0.88);
    const gap = wide ? 1 : 0.92;
    const tx = -(1 - i) * 7.5 + (back > 0 ? -7.5 + back * (7.5 - 1.12 * gap) : -out * 7.5);
    pivot.position.set(tx, 1.28 * Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)) - 0.02, -0.5 * back);
    pivot.rotation.z = a;
    spin.rotation.y = yaw + mx * 0.25 + (back > 0 ? 0.28 * back : 0) - out * 1.5 * (1 - back);

    /* lid unscrews and flies off */
    const un = seg(p, 0.12, 0.19), fly = seg(p, 0.18, 0.27), shut = back;
    for (const k of keys) {
      const lid = tubs[k].userData.lid;
      if (shut > 0) { lid.position.set(0, 2.13, 0); lid.rotation.set(0, 0, 0); lid.visible = true; continue; }
      lid.position.set(fly * 4.6, 2.13 + un * 0.42 + fly * 2.6, -fly * 0.6);
      lid.rotation.set(fly * 0.7, un * 7, -fly * 1.5); lid.visible = fly < 0.995;
    }

    /* floaters */
    const gone = seg(p, 0.07, 0.17);
    for (const k of keys) {
      show[k] += ((k === current ? 1 : 0) - show[k]) * Math.min(1, dt * 5);
      const vis = show[k] * (1 - gone) * i, g = floaters[k];
      g.visible = vis > 0.01;
      if (g.visible) g.children.forEach((o, n) => {
        const an = n * 2.39996 + 0.5, r = (wide ? 1.75 : 1.5) + (n % 3) * 0.42 + gone * 3;
        o.position.set(Math.cos(an) * r + mx * 0.2 * (n % 3), 1.45 + Math.sin(an) * r * (wide ? 0.62 : 0.85) + Math.sin(time * 0.9 + n) * 0.09, -0.9 + (n % 4) * 0.45);
        o.position.y = Math.max(0.4, o.position.y);
        if (o.position.y < 2.75 && Math.abs(o.position.x) < 1.4) o.position.x = o.position.x < 0 ? -1.4 : 1.4; // never through the tub
        if (wide) o.position.x = Math.max(-1.75, o.position.x); // stay clear of the headline
        o.rotation.set(n + time * 0.22, n * 2 + time * 0.3, n * 3); o.scale.setScalar(vis * (0.75 + (n % 3) * 0.22));
      });
    }

    /* scoop */
    let [sx, sy, sz, st, sr] = kf(p, SCOOP);
    scoop.visible = p > 0.25 && p < 0.75;
    if (!wide && p > 0.5) { sy -= 0.45; scoop.scale.setScalar(0.8); } else scoop.scale.setScalar(1);
    scoop.position.set(sx, sy, sz); scoop.rotation.set(0, sr - 0.25, st);
    scoop.userData.heap.visible = p > 0.352;
    scoop.userData.heap.scale.setScalar(Math.max(0.001, 1 - seg(p, 0.655, 0.7)));

    /* glass */
    const gin = seg(p, 0.42, 0.51), gx = 7.5 * (1 - gin) + back * 1.12 * gap;
    glass.visible = p > 0.42; glass.position.set(gx, 0, back * 0.35);
    const fill = clamp((p - 0.548) / 0.052) * 0.8 + seg(p, 0.655, 0.72) * 0.12 + seg(p, 0.78, 0.84) * 0.05;
    glass.userData.set(fill, seg(p, 0.655, 0.77), seg(p, 0.77, 0.83), seg(p, 0.8, 0.87), time);
    const level = glass.userData.surface();

    /* milk */
    const [bx, by, bt] = kf(p, BOTTLE);
    bottle.visible = p > 0.47 && p < 0.64;
    bottle.position.set(bx, by, 0); bottle.rotation.z = bt;
    milk.visible = p > 0.543 && p < 0.603;
    if (milk.visible) {
      const head = clamp((p - 0.543) / 0.01), tail = clamp((p - 0.596) / 0.007);
      const key = p.toFixed(4) + (time * 20 | 0);
      if (key !== lastMilk) {
        lastMilk = key;
        const L = 1.12, x0 = bx - Math.sin(bt) * L, y0 = by + Math.cos(bt) * L, wv = Math.sin(time * 9) * 0.015;
        curvePts[0].set(x0 - 0.03, y0 + 0.02, 0); curvePts[1].set(x0 + (0 - x0) * 0.55, y0 - 0.22, 0);
        curvePts[2].set(-0.02 + wv, y0 - 0.95, 0); curvePts[3].set(wv, level - 0.05, 0);
        const c = new THREE.CatmullRomCurve3(curvePts), S = 28, R = 12, pos = [], idx = [];
        for (let s = 0; s <= S; s++) {
          const t = tail + (head - tail) * (s / S), pt = c.getPoint(t), tg = c.getTangent(t);
          const rad = (0.15 - 0.055 * t + Math.sin(t * 16 - time * 14) * 0.006) * (s === S && head < 1 ? 0.2 : 1);
          for (let k = 0; k <= R; k++) {
            const th = (k / R) * Math.PI * 2;
            pos.push(pt.x - tg.y * Math.cos(th) * rad, pt.y + tg.x * Math.cos(th) * rad, Math.sin(th) * rad);
            if (s < S && k < R) { const A = s * (R + 1) + k, B = A + R + 1; idx.push(A, A + 1, B, B, A + 1, B + 1); }
          }
        }
        milk.geometry.dispose(); milk.geometry = new THREE.BufferGeometry();
        milk.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        milk.geometry.setIndex(idx); milk.geometry.computeVertexNormals();
        milkMat.side = THREE.DoubleSide;
      }
    }

    /* falling powder */
    const on = clamp((p - 0.65) / 0.012) * (1 - clamp((p - 0.7) / 0.012));
    stream.visible = on > 0;
    if (stream.visible) {
      const y0 = sy - 0.12, x0 = sx - 0.32;
      for (let n = 0; n < N; n++) {
        const [r1, r2, r3, r4] = rnd[n], t = (r1 + time * (0.9 + r4 * 0.25)) % 1, y = y0 - (y0 - level) * t * t;
        const sp = 0.07 + t * 0.16, s = (0.007 + r4 ** 4 * 0.026) * (r2 < on ? 1 : 0);
        v.set(x0 * (1 - t * 0.9) + (r2 - 0.5) * 2 * sp, y, (r3 - 0.5) * 2 * sp);
        stream.setMatrixAt(n, m4.compose(v, q.setFromEuler(e3.set(r1 * 6, r2 * 6 + time, 0)), sv.setScalar(s)));
      }
      stream.instanceMatrix.needsUpdate = true;
    }
    renderer.render(scene, camera);
  }
  return { render, resize, setFlavour, pointer, get introDone() { return intro >= 1; } };
}
