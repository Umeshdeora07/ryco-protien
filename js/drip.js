// The glossy melting band at the top of the story. It lengthens with scroll and finally floods the screen.
// Each drip: [gap before it, width, length]. The row repeats and is stretched to fit the screen.
const ROW = [[1.5, 0.8, 26], [0.7, 1.15, 58], [1.7, 0.6, 16], [0.8, 0.9, 40], [0.45, 0.7, 88], [2.1, 1.2, 30], [0.9, 0.62, 66],
  [1.6, 0.95, 20], [0.6, 1.1, 74], [0.5, 0.6, 112], [1.9, 0.85, 34], [1.1, 1.2, 52]];
export function createDrip(svg) {
  svg.innerHTML = '<path class="d-edge"/><path class="d-main"/><g class="d-shine"></g><circle class="d-main" r="6"/>';
  const [edge, main] = svg.querySelectorAll('path'), shine = svg.querySelector('g'), drop = svg.querySelector('circle');
  let w = 1, h = 1, wide = true, drips = [];
  const resize = () => {
    w = svg.clientWidth; h = svg.clientHeight; wide = w > 900 && w / h > 1.15;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const unit = w < 700 ? 30 : 46;
    let x = 0; drips = [];
    for (let i = 0; x < w; i++) {
      const [g, d, l] = ROW[(i + 3) % ROW.length];
      const a = x + g * unit, b = a + d * unit;
      // keep drips short above the headline so they never run into it
      const cap = wide ? ((a + b) / 2 < w * 0.45 ? 0.45 : 1.15) : 0.42;
      drips.push({ x0: x, a, b, l: l * cap, i }); x = b;
    }
    shine.innerHTML = '<path/>'.repeat(drips.length);
  };
  resize();
  const draw = (p, flood, time) => {
    const base = (w < 700 ? 74 : 80) + flood ** 2.2 * (h + 120);
    const len = ({ l, i }) => l * (0.8 + p * 0.55) + Math.sin(time * 0.8 + i * 1.7) * 4 + 4 + flood * h * (0.35 + (ROW[(i * 5) % ROW.length][2] / 112) * 0.75);
    const path = (dy) => {
      let s = `M0 -20V${base + dy}`;
      for (const o of drips) {
        const g = o.a - o.x0, r = (o.b - o.a) / 2, y = base + len(o) + dy;
        s += `A${g / 2} ${Math.min(g / 2, 16 + g * 0.12)} 0 0 1 ${o.a} ${base + dy}V${y}A${r} ${r} 0 0 0 ${o.b} ${y}V${base + dy}`;
      }
      return s + 'V-20Z';
    };
    edge.setAttribute('d', path(7)); main.setAttribute('d', path(0));
    [...shine.children].forEach((e, i) => {
      const o = drips[i], d = o.b - o.a, y = base + len(o), l = len(o);
      e.setAttribute('d', `M${o.a + d * 0.27} ${y - Math.min(44, l * 0.5 + 6)}V${y + d * 0.08}`);
    });
    const k = drips.reduce((a, b) => (b.b < w && len(b) > len(a) ? b : a), drips[0]);
    const t = (time * 0.45) % 1;
    drop.setAttribute('cx', (k.a + k.b) / 2); drop.setAttribute('cy', base + len(k) + (k.b - k.a) / 2 + t * t * h * 0.4);
    drop.style.opacity = flood > 0.02 || !wide ? 0 : 1 - t * t;
  };
  return { draw, resize };
}
