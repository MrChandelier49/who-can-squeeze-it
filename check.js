// The "Check a force" page: controls and the two charts.
{
  const $ = id => document.getElementById(id);
  const AGES = [20, 30, 40, 50, 60, 70, 80];
  const { state, show, percent, set } = App;

  $('from').innerHTML = AGES.map(a => `<option value="${a}">${a === 80 ? '80+' : a}</option>`).join('');
  $('to').innerHTML = AGES.map(a => `<option value="${a}">${a === 80 ? '80+' : a + 9}</option>`).join('');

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
      draw(b.kg, mid, 'var(--accent)');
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
    const out = { 1: "couldn’t use it", 0.5: 'would need more than half their strength', 0.3: 'would need more than 30% of their strength' }[s.effort];
    $('answer').textContent = `${percent(w).replace('u', 'U').replace(/^o/, 'O')} of women and ${percent(m)} of men ${out}.`;
    $('wtext').textContent = `${percent(w)} ${s.effort === 1 ? 'left out' : 'over the limit'}`;
    $('mtext').textContent = `${percent(m)} ${s.effort === 1 ? 'left out' : 'over the limit'}`;
    const top = Math.max(...[women, men].flatMap(g => Model.bars(g, 2, 80)).map(b => b.share));
    chart($('wchart'), women, need, `Women's grip strength. ${percent(w)} are below ${show(need)}.`, top);
    chart($('mchart'), men, need, `Men's grip strength. ${percent(m)} are below ${show(need)}.`, top);
    const near = x => Model.shareBelow(women, need * x);
    const limit = Model.forceFor(women, 0.05) * s.lever * s.effort;
    $('target').textContent = `To keep that to about 1 in 20 of these women, keep the device's force at or below ${show(limit)} with these settings.`
      + (percent(near(.9)) === percent(near(1.1)) ? '' : ` If the force you entered is 10% off either way, the share of women runs from ${percent(near(.9))} to ${percent(near(1.1))}.`);
    const count = g => g.reduce((n, x) => n + x.people, 0), nw = count(women), nm = count(men);
    const ages = s.to === 80 ? `${s.from} and over` : `${s.from} to ${s.to + 9}`;
    $('sample').textContent = `Based on ${nw.toLocaleString('en-US')} women and ${nm.toLocaleString('en-US')} men aged ${ages}, measured in a US survey from 2011 to 2014. It covers adults only, so nobody under 20 is included.`
      + (Math.min(nw, nm) < 500 ? ' A group this small could be off by 5 points or more.' : '');
    $('leverout').textContent = s.lever === 1 ? 'no change' : `${s.lever} times the leverage`;
    $('levernote').textContent = s.lever === 1 ? 'More leverage means less squeeze.'
      : `The squeeze drops to ${show(s.kg / s.lever)}, but the hand moves ${s.lever} times as far.`;
  }

  // The number as typed, until another control changes the force.
  let typed = null;
  const MAX = 200;

  function note() {
    const s = state(), wrong = typed !== null && !(Model.toKg(typed, s.unit) > 0 && Model.toKg(typed, s.unit) <= MAX), liters = +s.kg.toFixed(s.kg < 10 ? 1 : 0);
    $('force').setAttribute('aria-invalid', wrong);
    $('forcenote').textContent = wrong ? `Enter a force above 0, up to ${show(MAX)}. The chart still shows ${show(s.kg)}.`
      : `About the weight of ${liters} liter${liters === 1 ? '' : 's'} of water, or ${s.unit === 'N' ? `${+s.kg.toFixed(1)} kg` : `${Math.round(s.kg * Model.G)} newtons`}.`;
  }

  function fill() {
    const s = state();
    if (typed === null) $('force').value = +Model.fromKg(s.kg, s.unit).toFixed(1);
    $('slide').value = s.kg;
    $('slide').setAttribute('aria-valuetext', show(s.kg));
    for (const id of ['unit', 'from', 'to', 'lever', 'effort']) $(id).value = s[id];
    note();
    draw();
  }

  $('force').oninput = e => {
    typed = parseFloat(e.target.value);
    use(state().unit);
  };
  // Someone who types 100 and then picks newtons means 100 newtons, so a typed number stays as it is.
  function use(unit) {
    const kg = Model.toKg(typed, unit);
    set(typed !== null && kg > 0 && kg <= MAX ? { unit, kg } : { unit });
  }
  const other = change => { typed = null; set(change); };
  $('slide').oninput = e => other({ kg: +e.target.value });
  $('unit').onchange = e => use(e.target.value);
  $('from').onchange = e => set({ from: +e.target.value, to: Math.max(state().to, +e.target.value) });
  $('to').onchange = e => set({ to: +e.target.value, from: Math.min(state().from, +e.target.value) });
  $('lever').oninput = e => set({ lever: +e.target.value });
  $('effort').onchange = e => set({ effort: +e.target.value });
  $('form').onsubmit = e => e.preventDefault();
  $('reset').onclick = $('back').lastElementChild.onclick = () => { typed = null; $('back').hidden = true; App.reset(); };
  $('back').hidden = !App.old;
  for (const b of document.querySelectorAll('[data-kg]')) b.onclick = () => other({ kg: +b.dataset.kg });

  App.onChange(fill);
  const sized = new ResizeObserver(draw);
  sized.observe($('wchart'));
  fill();
}
