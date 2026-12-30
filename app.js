{
  const $ = id => document.getElementById(id);
  const AGES = [20, 30, 40, 50, 60, 70, 80];
  const START = { kg: 25, unit: 'kg', from: 20, to: 80, lever: 1, effort: 1 };
  const KEY = 'who-can-squeeze-it';
  let s = { ...START }, changed = null;
  try { s = { ...s, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* storage is off */ }

  const names = { kg: 'kg', N: 'newtons', lb: 'pounds' };
  const show = kg => `${+Model.fromKg(kg, s.unit).toFixed(s.unit === 'kg' ? 1 : 0)} ${names[s.unit]}`;
  const percent = x => x > 0 && x < 0.01 ? 'under 1%' : x > 0.99 && x < 1 ? 'over 99%' : `${Math.round(x * 100)}%`;

  $('from').innerHTML = AGES.map(a => `<option value="${a}">${a === 80 ? '80 and over' : a}</option>`).join('');
  $('to').innerHTML = AGES.map(a => `<option value="${a}">${a === 80 ? '80 and over' : a + 9}</option>`).join('');
  $('count').textContent = GRIP.tested.toLocaleString('en-US');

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
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage is off */ }
    if (changed) changed();
  }

  function fill(skip) {
    if (skip !== 'force') $('force').value = +Model.fromKg(s.kg, s.unit).toFixed(1);
    $('slide').value = s.kg;
    $('slide').setAttribute('aria-valuetext', show(s.kg));
    for (const id of ['unit', 'from', 'to', 'lever', 'effort']) $(id).value = s[id];
    draw();
  }

  $('force').oninput = e => {
    const v = parseFloat(e.target.value);
    if (v > 0) { s.kg = Model.toKg(v, s.unit); fill('force'); }
  };
  $('force').onblur = () => fill();
  $('slide').oninput = e => { s.kg = +e.target.value; fill(); };
  $('unit').onchange = e => { s.unit = e.target.value; fill(); };
  $('from').onchange = e => { s.from = +e.target.value; s.to = Math.max(s.to, s.from); fill(); };
  $('to').onchange = e => { s.to = +e.target.value; s.from = Math.min(s.from, s.to); fill(); };
  $('lever').oninput = e => { s.lever = +e.target.value; fill(); };
  $('effort').onchange = e => { s.effort = +e.target.value; fill(); };
  $('form').onsubmit = e => e.preventDefault();
  $('reset').onclick = () => { s = { ...START }; fill(); };
  for (const b of document.querySelectorAll('[data-kg]')) b.onclick = () => { s.kg = +b.dataset.kg; fill(); };

  // Shared with designer.js, so both parts use the same force and unit.
  globalThis.App = { state: () => s, show, percent, setForce(kg) { s.kg = kg; fill(); }, onChange(fn) { changed = fn; } };

  new ResizeObserver(draw).observe($('wchart'));
  fill();
}
