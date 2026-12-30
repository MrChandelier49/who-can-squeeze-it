// The "Check a force" page: controls and the two charts.
{
  const $ = id => document.getElementById(id);
  const AGES = [20, 30, 40, 50, 60, 70, 80];
  const { state, show, percent, set } = App;

  $('from').innerHTML = AGES.map(a => `<option value="${a}">${a === 80 ? '80 and over' : a}</option>`).join('');
  $('to').innerHTML = AGES.map(a => `<option value="${a}">${a === 80 ? '80 and over' : a + 9}</option>`).join('');

  function chart(svg, groups, need, label, top) {
    const W = svg.clientWidth || 600, H = 150, base = H - 24, max = 80, step = 2;
    const x = kg => 4 + kg / max * (W - 8);
    const bars = Model.bars(groups, step, max);
    const cut = Math.min(need, max);
    let out = '';
    for (const b of bars) {
      const h = b.share / top * (base - 24), y = base - h;
      const draw = (a, z, fill) => z > a && (out += `<rect x="${x(a) + .5}" y="${y}" width="${Math.max(x(z) - x(a) - 1, .5)}" height="${h}" fill="${fill}"/>`);
      const mid = Math.min(Math.max(cut, b.kg), b.kg + step);
      draw(b.kg, mid, 'var(--out)');
      draw(mid, b.kg + step, 'var(--soft)');
    }
    out += `<line x1="0" x2="${W}" y1="${base}" y2="${base}" stroke="var(--line)"/>`;
    for (const kg of [0, 20, 40, 60, 80])
      out += `<text x="${x(kg)}" y="${H - 6}" text-anchor="${kg === 0 ? 'start' : kg === 80 ? 'end' : 'middle'}">${kg === 80 ? show(kg) : show(kg).split(' ')[0]}</text>`;
    const right = cut > max * .6;
    out += `<line x1="${x(cut)}" x2="${x(cut)}" y1="4" y2="${base}" stroke="var(--ink)" stroke-width="2"/>`
      + `<text x="${x(cut) + (right ? -8 : 8)}" y="15" text-anchor="${right ? 'end' : 'start'}">needs a grip of ${show(need)}</text>`;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('aria-label', label);
    svg.innerHTML = out;
  }

  function draw() {
    const s = state();
    const need = Model.gripNeeded(s.kg, s.lever, s.effort);
    const women = Model.pick(GRIP, 'women', s.from, s.to), men = Model.pick(GRIP, 'men', s.from, s.to);
    const w = Model.shareBelow(women, need), m = Model.shareBelow(men, need);
    const out = { 1: "couldn't use it", 0.5: 'would need more than half their strength', 0.3: 'would need more than 30% of their strength' }[s.effort];
    $('answer').textContent = `${percent(w)} of women and ${percent(m)} of men ${out}.`;
    $('wtext').textContent = `${percent(w)} ${s.effort === 1 ? 'left out' : 'over the limit'}`;
    $('mtext').textContent = `${percent(m)} ${s.effort === 1 ? 'left out' : 'over the limit'}`;
    const top = Math.max(...[women, men].flatMap(g => Model.bars(g, 2, 80)).map(b => b.share));
    chart($('wchart'), women, need, `Women's grip strength. ${percent(w)} are below ${show(need)}.`, top);
    chart($('mchart'), men, need, `Men's grip strength. ${percent(m)} are below ${show(need)}.`, top);
    const limit = Model.forceFor(women, 0.05) * s.lever * s.effort;
    $('target').textContent = `To keep that to about 1 in 20 of these women, keep the device's force at or below ${show(limit)} with these settings.`;
    $('leverout').textContent = s.lever === 1 ? 'no change' : `${s.lever} times the leverage`;
    $('levernote').textContent = s.lever === 1 ? 'More leverage means less squeeze.'
      : `The squeeze drops to ${show(s.kg / s.lever)}, but the hand moves ${s.lever} times as far.`;
  }

  function fill() {
    const s = state();
    if (document.activeElement !== $('force')) $('force').value = +Model.fromKg(s.kg, s.unit).toFixed(1);
    $('slide').value = s.kg;
    $('slide').setAttribute('aria-valuetext', show(s.kg));
    for (const id of ['unit', 'from', 'to', 'lever', 'effort']) $(id).value = s[id];
    draw();
  }

  $('force').oninput = e => {
    const v = parseFloat(e.target.value);
    if (v > 0) set({ kg: Model.toKg(v, state().unit) });
  };
  $('force').onblur = fill;
  $('slide').oninput = e => set({ kg: +e.target.value });
  $('unit').onchange = e => set({ unit: e.target.value });
  $('from').onchange = e => set({ from: +e.target.value, to: Math.max(state().to, +e.target.value) });
  $('to').onchange = e => set({ to: +e.target.value, from: Math.min(state().from, +e.target.value) });
  $('lever').oninput = e => set({ lever: +e.target.value });
  $('effort').onchange = e => set({ effort: +e.target.value });
  $('form').onsubmit = e => e.preventDefault();
  $('reset').onclick = App.reset;
  for (const b of document.querySelectorAll('[data-kg]')) b.onclick = () => set({ kg: +b.dataset.kg });

  App.onChange(fill);
  const sized = new ResizeObserver(draw);
  sized.observe($('wchart'));
  fill();
}
