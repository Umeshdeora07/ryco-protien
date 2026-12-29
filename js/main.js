import { FLAVOURS, SHOP } from './config.js';
import { logoSVG } from './logo.js';
import { createDrip } from './drip.js';
import { initBuilder } from './builder.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rupees = (n) => '₹' + n.toLocaleString('en-IN');
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
};

$$('[data-logo]').forEach((e) => (e.innerHTML = logoSVG()));
$('.duo').innerHTML = Object.entries(FLAVOURS).map(([k, f]) => `<article style="--w:${f.world}"><h3>${f.name}</h3><p>${f.blurb}</p>
  <button class="btn" type="button" data-add="${k}">Add to bag</button><img src="img/tub-${k}.webp" width="900" height="1100" loading="lazy" alt="Ryco ${f.name.toLowerCase()} protein powder tub"></article>`).join('');
const words = $$('.words div');
[['Chocolate', 'Vanilla', 'Shake it', 'Blend it'], ['With milk', 'With coffee', 'With banana', 'With oats']]
  .forEach((w, i) => (words[i].innerHTML = [...w, ...w, ...w, ...w].map((t) => `<span>${t}</span>`).join('')));
$('#sample').hidden = !SHOP.priceIsSample;
if (SHOP.instagram) $('#social').insertAdjacentHTML('beforeend', `<a href="${SHOP.instagram}">Instagram</a>`);
if (SHOP.email) $('#social').insertAdjacentHTML('beforeend', ` <a href="mailto:${SHOP.email}">${SHOP.email}</a>`);

/* pencil sketch behind the tub: dumbbell, kettlebell, milk can */
const pots = [
  'M0 384H1600',
  // dumbbell
  'M96 300h26a8 8 0 0 1 8 8v68a8 8 0 0 1-8 8H96a8 8 0 0 1-8-8v-68a8 8 0 0 1 8-8zM138 288h28a8 8 0 0 1 8 8v88h-44v-88a8 8 0 0 1 8-8z',
  'M174 328h96M174 348h96M196 328v20M212 328v20M228 328v20M244 328v20',
  'M278 288h28a8 8 0 0 1 8 8v88h-44v-88a8 8 0 0 1 8-8zM322 300h26a8 8 0 0 1 8 8v68a8 8 0 0 1-8 8h-26a8 8 0 0 1-8-8v-68a8 8 0 0 1 8-8z',
  // kettlebell
  'M452 384c-52-22-54-92-8-116h72c46 24 44 94-8 116z', 'M446 268c-26-70 94-70 68 0M464 262c-14-40 46-40 32 0', 'M480 302a22 22 0 1 0 .1 0',
  // milk can
  'M600 384V266c0-20 26-26 34-52h72c8 26 34 32 34 52v118z', 'M626 214h88M630 200h80c10 0 10-22 0-22h-80c-10 0-10 22 0 22zM600 286h140M600 352h140', 'M604 254c-40-6-40 60-4 62M736 254c40-6 40 60 4 62',
];
$('.sketch').innerHTML = pots.map((d) => `<path pathLength="1" d="${d}"/>`).join('');

/* ---------- flavour ---------- */
let flavour = store.get('ryco-flavour', 'chocolate'); if (!FLAVOURS[flavour]) flavour = 'chocolate';
let scene = null;
function pick(k, save = true) {
  flavour = k; const f = FLAVOURS[k], s = document.body.style;
  document.body.dataset.flavour = k;
  s.setProperty('--world', f.world); s.setProperty('--drip', f.drip); s.setProperty('--drip-edge', f.dripEdge);
  s.setProperty('--on-drip', f.onDrip); s.setProperty('--shine', f.dripShine);
  $('meta[name=theme-color]').content = f.drip;
  $$('[data-pick]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.pick === k));
  $$('[data-f]').forEach((e) => (e.textContent = e.dataset.f === 'price' ? rupees(f.price) : f[e.dataset.f]));
  const im = $('#shop-img');
  im.classList.add('swap');
  setTimeout(() => { im.src = `img/tub-${k}.webp`; im.alt = `Ryco ${f.name.toLowerCase()} protein powder tub`; im.classList.remove('swap'); }, calm ? 0 : 180);
  $('.fallback').src = `img/tub-${k}.webp`;
  $$('[data-piece]').forEach((e) => (e.src = `img/piece-${k}.webp`));
  scene?.setFlavour(k);
  if (save) store.set('ryco-flavour', k);
}
$$('[data-pick]').forEach((b) => b.addEventListener('click', () => pick(b.dataset.pick)));
pick(flavour, false);

/* ---------- bag ---------- */
let bag = store.get('ryco-bag', {}), qty = 1;
const dlg = $('#bag');
function drawBag() {
  const rows = Object.entries(bag).filter(([k, n]) => FLAVOURS[k] && n > 0);
  $('#bag-count').textContent = rows.reduce((a, [, n]) => a + n, 0);
  $('#bag-list').innerHTML = rows.length ? rows.map(([k, n]) => `<div class="item"><img style="--w:${FLAVOURS[k].world}" src="img/tub-${k}.webp" width="900" height="1100" alt="">
    <div><b>${FLAVOURS[k].name}</b><br>${FLAVOURS[k].size}<div class="qty"><button type="button" data-step="-1" data-k="${k}" aria-label="One fewer ${k}">−</button><output>${n}</output><button type="button" data-step="1" data-k="${k}" aria-label="One more ${k}">+</button></div></div>
    <b>${rupees(FLAVOURS[k].price * n)}</b></div>`).join('') : '<p>Your bag is empty.</p>';
  $('#bag-sum').innerHTML = rows.length ? `<div class="tot"><span>Total</span><span>${rupees(rows.reduce((a, [k, n]) => a + n * FLAVOURS[k].price, 0))}</span></div>
    <button class="btn" type="button" id="checkout">Checkout</button><p class="small" id="note" role="status">${SHOP.priceIsSample ? 'Sample prices.' : ''}</p>` : '';
}
const add = (k, n = 1) => {
  bag[k] = Math.min(99, (bag[k] || 0) + n); store.set('ryco-bag', bag); drawBag();
  const b = $('#bag-open'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
  dlg.showModal();
};
$$('[data-add]').forEach((b) => b.addEventListener('click', () => add(b.dataset.add || flavour)));
$('#add').addEventListener('click', () => { add(flavour, qty); qty = 1; $('#qty').textContent = 1; });
$('#less').addEventListener('click', () => ($('#qty').textContent = qty = Math.max(1, qty - 1)));
$('#more').addEventListener('click', () => ($('#qty').textContent = qty = Math.min(20, qty + 1)));
$('#bag-open').addEventListener('click', () => dlg.showModal());
$('#bag-close').addEventListener('click', () => dlg.close());
dlg.addEventListener('click', (e) => {
  if (e.target === dlg) return dlg.close();
  if (e.target.id === 'checkout') return ($('#note').textContent = 'Checkout opens at launch. Your bag is saved on this device until then.');
  const { step, k } = e.target.dataset; if (!step) return;
  bag[k] = Math.min(99, bag[k] + +step); if (bag[k] < 1) delete bag[k];
  store.set('ryco-bag', bag); drawBag();
  (dlg.querySelector(`[data-k="${k}"][data-step="${step}"]`) || $('#bag-close')).focus();
});
drawBag();
initBuilder(() => flavour, calm);

/* ---------- footer drip ---------- */
const foot = $('.foot-drip');
const footDraw = () => {
  const w = foot.clientWidth, h = 130, n = Math.max(5, Math.round(w / 104)), c = w / n, r = c * 0.28, g = c - 2 * r;
  foot.setAttribute('viewBox', `0 0 ${w} ${h}`); // the drip upside down: it splashes upward
  let s = `M0 ${h}V100`;
  for (let i = 0; i < n; i++) { const x = i * c, t = 40 + ((i * 37) % 48); s += `A${g / 2} ${g / 3} 0 0 0 ${x + g} 100V${t}A${r} ${r} 0 0 1 ${x + c} ${t}V100`; }
  foot.innerHTML = `<path d="${s}V${h}Z"/>`;
};
footDraw();

// each colour block melts into the next one
const edges = () => $$('.edge').forEach((e, k) => {
  const w = e.clientWidth, u = w < 700 ? 26 : 40; e.setAttribute('viewBox', `0 0 ${w} 80`);
  let s = 'M0 0V22', x = 0;
  for (let i = k * 3; x < w; i++) {
    const g = u * (1 + ((i * 29) % 17) / 7), d = u * (0.55 + ((i * 13) % 7) / 12), l = 24 + ((i * 31) % 11) * (w < 700 ? 1.6 : 2.6), a = x + g;
    s += `A${g / 2} ${Math.min(g / 2, 13)} 0 0 1 ${a} 22V${l}A${d / 2} ${d / 2} 0 0 0 ${a + d} ${l}V22`; x = a + d;
  }
  e.innerHTML = `<path style="fill:${e.dataset.c}" d="${s}V0Z"/>`;
});
edges();
const floats = $$('[data-par]');

/* ---------- scroll story ---------- */
const story = $('#story'), stage = $('.stage'), canvas = $('#scene'), sketch = $('.sketch'), drip = createDrip($('.drip'));
const caps = $$('.cap').map((el) => ({ el, a: +el.dataset.in, b: +el.dataset.out }));
const c01 = (x) => Math.min(1, Math.max(0, x)), sm = (p, a, b) => { const t = c01((p - a) / (b - a)); return t * t * (3 - 2 * t); };
const goal = () => c01(-story.getBoundingClientRect().top / (story.offsetHeight - innerHeight));
let p = goal(), last = performance.now(), size = '';

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000), time = calm ? 0 : now / 1000; last = now;
  const g = goal(); p += (g - p) * (calm ? 1 : 1 - Math.exp(-dt * 7)); if (Math.abs(g - p) < 0.0002) p = g;
  const key = stage.clientWidth + 'x' + stage.clientHeight;
  if (key !== size) { size = key; drip.resize(); scene?.resize(); footDraw(); edges(); }
  if (story.getBoundingClientRect().bottom > -50) {
    drip.draw(p, sm(p, 0.735, 0.83), time);
    for (const { el, a, b } of caps) {
      const i = a ? sm(p, a - 0.02, a + 0.012) : 1, o = 1 - sm(p, b, b + 0.022), v = i * o;
      el.style.opacity = v; el.style.visibility = v < 0.02 ? 'hidden' : 'visible';
      el.style.transform = `translateY(${(1 - i) * 46 - (1 - o) * 46}px)`;
    }
    const s = 1 - sm(p, 0.13, 0.22) + sm(p, 0.45, 0.52) * (1 - sm(p, 0.63, 0.68));
    sketch.style.opacity = s * 0.5; sketch.style.transform = `translateY(${(1 - s) * 60}px) scale(${1 + (1 - s) * 0.15})`;
    scene?.render(p, dt, time);
  }
  if (!calm) for (const e of floats) { // ingredients drift at different speeds while you scroll
    const r = e.parentElement.getBoundingClientRect(); if (r.bottom < -200 || r.top > innerHeight + 200) continue;
    const d = +e.dataset.par, y = (r.top + r.height / 2 - innerHeight / 2) * d;
    e.style.transform = `translateY(${y + Math.sin(now / 1100 + d * 30) * 7}px) rotate(${y * 0.09}deg)`;
  }
  const wy = words[0].parentElement.getBoundingClientRect();
  if (!calm && wy.top < innerHeight && wy.bottom > 0) words.forEach((r, i) => { // slides on its own, faster while scrolling
    const loop = r.scrollWidth / 4, x = (((now * 0.045 - wy.top * 0.7) % loop) + loop) % loop;
    r.style.transform = `translate3d(${i ? x - loop : -x}px,0,0)`;
  });
  requestAnimationFrame(frame);
}
addEventListener('pointermove', (e) => { if (scene && !calm && e.pointerType === 'mouse') { scene.pointer.x = e.clientX / innerWidth * 2 - 1; scene.pointer.y = e.clientY / innerHeight * 2 - 1; } });
requestAnimationFrame(frame);

try {
  await Promise.all([document.fonts.load('40px Bagel'), document.fonts.load('600 40px Figtree')]).catch(() => {});
  const { createScene } = await import('./scene.js');
  scene = createScene(canvas, flavour, calm);
} catch (err) {
  console.warn('3D is not available here, showing pictures instead.', err);
  $('.fallback').hidden = false;
}
