// "Build a shake": pick a flavour, liquid and add-ins; the glass and recipe follow.
const BASES = {
  milk: { name: 'Milk', tint: '#fff8ea', step: 'Pour 300 ml of cold milk' },
  oat: { name: 'Oat drink', tint: '#ecd9b4', step: 'Pour 300 ml of cold oat drink' },
  water: { name: 'Water', tint: '#d9e6ea', step: 'Pour 300 ml of cold water' },
  coffee: { name: 'Cold coffee', tint: '#7a4a2c', step: 'Pour 300 ml of cold black coffee' },
};
const SHAKE = { chocolate: '#7c412a', vanilla: '#f3dca2' };
const EXTRAS = {
  banana: { name: 'Banana', step: 'one ripe banana, sliced', art: '<circle r="27" fill="#ffe48a" stroke="#f4c430" stroke-width="6"/><path d="M0-9v18M-8-4 8 4M-8 4 8-4" stroke="#b98a1c" stroke-width="3" stroke-linecap="round"/>' },
  berry: { name: 'Strawberries', step: 'a handful of strawberries', art: '<path d="M0 32C-40 6-28-24 0-18 28-24 40 6 0 32Z" fill="#e3203c"/><path d="M-20-18 0-32 20-18 0-10Z" fill="#2f8f3f"/><path d="M-10 0v4M8-2v4M0 12v4M14 8v3M-14 10v3" stroke="#ffd9a0" stroke-width="3" stroke-linecap="round"/>' },
  peanut: { name: 'Peanut butter', step: 'a spoon of peanut butter', art: '<path d="M-30 8C-34-10-12-8-10-20 10-34 34-14 24 2 40 20 6 30-4 22-16 30-28 24-30 8Z" fill="#c98238"/><path d="M-14 6C-4-8 12-10 12 2 12 12-2 12-2 4" stroke="#f0b56c" stroke-width="5" fill="none" stroke-linecap="round"/>' },
  oats: { name: 'Oats', step: 'two spoons of oats', art: '<g fill="#e8c78c" stroke="#b98d4a" stroke-width="2.5"><ellipse rx="15" ry="9" transform="translate(-14 -8) rotate(24)"/><ellipse rx="15" ry="9" transform="translate(14 -2) rotate(-30)"/><ellipse rx="15" ry="9" transform="translate(-4 14) rotate(8)"/></g>' },
  dates: { name: 'Dates', step: 'two dates, stones out', art: '<ellipse rx="30" ry="17" fill="#6a2c14" transform="rotate(-20)"/><path d="M-20 2C-6-10 8-12 22-10" stroke="#a3552f" stroke-width="4" fill="none" stroke-linecap="round"/>' },
  ice: { name: 'Ice', step: 'four ice cubes', art: '<rect x="-24" y="-24" width="48" height="48" rx="10" fill="#e4f6ff" stroke="#a9d8ee" stroke-width="4" transform="rotate(14)"/><path d="M-10-10 4-14" stroke="#fff" stroke-width="6" stroke-linecap="round"/>' },
};
const SPOTS = [[150, 205, -14], [238, 190, 18], [196, 280, 6], [160, 345, -26], [232, 350, 30], [196, 215, 40]];
const mix = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');

export function initBuilder(flavour, calm) {
  const $ = (s) => document.querySelector(s), svg = $('#mix');
  const pick = { flavour: flavour(), base: 'milk', extra: ['banana', 'ice'] };
  svg.innerHTML = `<defs><clipPath id="cup"><path d="M96 96H304L272 440Q268 462 246 462H154Q132 462 128 440Z"/></clipPath></defs>
    <ellipse cx="200" cy="500" rx="130" ry="14" fill="#2b100a" opacity=".22"/>
    <path d="M250 -8 218 440" stroke="#fff4dc" stroke-width="22" stroke-linecap="round"/><path d="M250 -8 218 440" stroke="#1d6fe0" stroke-width="22" stroke-dasharray="20 24"/>
    <g clip-path="url(#cup)"><g class="wave"><path class="liq" d="M0 150Q50 128 100 150T200 150 300 150 400 150 500 150 600 150V480H0Z"/></g></g>
    <g id="pieces"></g>
    <path d="M84 84H316L282 446Q278 476 250 476H150Q122 476 118 446Z" fill="#fff" fill-opacity=".07" stroke="#fff" stroke-width="8" stroke-linejoin="round"/>
    <path d="M118 122 138 380" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".7"/>`;
  const liq = svg.querySelector('.liq'), pieces = svg.querySelector('#pieces');
  const names = { chocolate: 'Chocolate', vanilla: 'Vanilla' };
  const btn = (g, k, n) => `<button type="button" class="opt" data-g="${g}" data-k="${k}">${n}</button>`;
  $('#o-flavour').innerHTML = Object.entries(names).map(([k, n]) => btn('flavour', k, n)).join('');
  $('#o-base').innerHTML = Object.entries(BASES).map(([k, b]) => btn('base', k, b.name)).join('');
  $('#o-extra').innerHTML = Object.entries(EXTRAS).map(([k, b]) => btn('extra', k, b.name)).join('');

  let shown = [];
  const draw = () => {
    const { flavour: f, base, extra } = pick;
    document.querySelectorAll('#build .opt').forEach((b) => {
      const { g, k } = b.dataset, on = g === 'extra' ? extra.includes(k) : pick[g] === k;
      b.setAttribute('aria-pressed', on); b.disabled = g === 'extra' && !on && extra.length >= 3;
    });
    liq.setAttribute('fill', mix(SHAKE[f], BASES[base].tint, base === 'coffee' ? 0.4 : 0.22));
    pieces.innerHTML = extra.flatMap((k, i) => [i, i + 3].map((s, j) => {
      const [x, y, r] = SPOTS[s], fresh = !shown.includes(k) && !calm;
      return `<g transform="translate(${x} ${y}) rotate(${r})"><g ${fresh ? `class="piece" style="animation-delay:${j * 90}ms"` : ''}>${EXTRAS[k].art}</g></g>`;
    })).join('');
    shown = [...extra];
    const words = extra.filter((k) => k !== 'ice').map((k) => ({ berry: 'strawberry', dates: 'date', oats: 'oat' }[k] || EXTRAS[k].name.toLowerCase()));
    $('#mix-name').textContent = [f[0].toUpperCase() + f.slice(1), base === 'coffee' ? 'coffee' : '', ...words, 'shake'].filter(Boolean).join(' ');
    const list = extra.map((k) => EXTRAS[k].step), said = list.length > 1 ? list.slice(0, -1).join(', ') + ' and ' + list.at(-1) : list[0];
    $('#mix-steps').innerHTML = [BASES[base].step, `Add one scoop of Ryco ${f}`, said && `Drop in ${said}`, list.length ? 'Blend until smooth' : 'Shake until smooth'].filter(Boolean).map((s) => `<li>${s}</li>`).join('');
  };
  $('#build').addEventListener('click', (e) => {
    const b = e.target.closest('.opt'); if (!b) return;
    const { g, k } = b.dataset;
    if (g === 'extra') pick.extra = pick.extra.includes(k) ? pick.extra.filter((x) => x !== k) : [...pick.extra, k];
    else pick[g] = k;
    draw();
  });
  $('#surprise').addEventListener('click', () => {
    const r = (o) => Object.keys(o)[Math.floor(Math.random() * Object.keys(o).length)];
    pick.flavour = r(names); pick.base = r(BASES);
    pick.extra = Object.keys(EXTRAS).sort(() => Math.random() - 0.5).slice(0, 2 + Math.round(Math.random()));
    shown = []; draw();
  });
  draw();
}
