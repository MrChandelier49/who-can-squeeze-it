{
  const $ = id => document.getElementById(id);
  const D = Design, KEY = 'who-can-squeeze-it-designs', AGES = [20, 30, 40, 50, 60, 70, 80];
  const HAND = { women: 173, men: 191, both: 182 };
  const start = () => ({
    sex: 'both', from: 20, to: 80, strength: 1, hand: 182, reach: 100,
    glove: 1, wrist: 1, pace: 10, oneHand: false, travel: 15, pick: 0,
    list: Object.keys(D.KINDS).map(k => D.fresh(k)), test: Hand.typical(GRIP, 'women', 70, 'healthy'),
  });
  let d = start();
  try {
    const old = JSON.parse(localStorage.getItem(KEY));
    if (old && old.list?.length && old.list.every(p => D.KINDS[p.kind])) d = { ...d, ...old };
  } catch { /* storage is off */ }

  const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const { state, show, percent } = App;
  $('dback').hidden = !App.first('designer') || JSON.stringify(d) === JSON.stringify(start());
  const stage = Holo.stage($('holo'), { wheel: true });
  $('big').toggleAttribute('hidden', !!stage); $('holo').hidden = $('hint').hidden = !stage;
  const now = () => d.list[d.pick];
  const user = () => ({
    strength: d.strength, hand: d.hand, reach: d.reach,
    glove: d.glove, wrist: d.wrist, pace: d.pace, seconds: 2, oneHand: d.oneHand,
  });
  const job = () => ({ kg: state().kg, travel: d.travel });
  const groups = () => (d.sex === 'both' ? ['women', 'men'] : [d.sex]).flatMap(x => Model.pick(GRIP, x, d.from, d.to));
  const rate = p => D.evaluate(p, user(), job(), groups());

  $('dfrom').innerHTML = AGES.map(a => `<option value="${a}">${a === 80 ? '80+' : a}</option>`).join('');
  $('dto').innerHTML = AGES.map(a => `<option value="${a}">${a === 80 ? '80+' : a + 9}</option>`).join('');
  $('kind').innerHTML = Object.entries(D.KINDS).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('');

  // Side view in millimetres. Red is the part the hand moves.
  // Only used where the browser can't draw holograms.
  function drawing(p, r, labels) {
    const arm = D.TRAVEL_ARM * (p.kind === 'power' ? 1 : Math.min(p.leverage, 3));
    const px = 58, py = 34, end = px + arm + p.length / 2, from = Math.max(px + 8, px + arm - p.length / 2);
    const turn = Math.atan(r.travel / arm) * 180 / Math.PI, low = py + p.closed;
    const lever = (cls, a) => `<g transform="rotate(${a} ${px} ${py})">`
      + `<path class="${cls}" d="M${px - 4} ${py + 2}L${px + 6} ${py - 3}L${from + 6} ${low - 7}H${end - 6}a7 7 0 0 1 0 14H${from}z"/></g>`;
    let s = `<path class="steel" d="M4 ${py - 9}Q30 ${py - 17} ${px} ${py - 9}V${py + 1}H4z"/>`
      + `<path class="steel" d="M4 ${py + 3}H${px}V${py + 9}Q30 ${py + 15} 4 ${py + 9}z"/>`
      + `<rect class="steel" x="${px}" y="${py - 7}" width="${from - px + 8}" height="13"/>`
      + `<rect class="grip" x="${from}" y="${py - 9}" width="${end - from}" height="17" rx="8"/>`;
    if (p.kind === 'power') {
      const tx = px + 22;
      s = s.replace(/<rect class="grip".*$/, '')
        + `<rect class="steel" x="${px}" y="${py - 16}" width="96" height="30" rx="8"/>`
        + `<rect class="grip" x="${tx + p.closed - 22}" y="${py + 10}" width="22" height="${Math.min(p.length, 112)}" rx="9"/>`
        + `<rect class="steel" x="${tx + p.closed - 32}" y="${py + 8 + Math.min(p.length, 112)}" width="44" height="16" rx="4"/>`
        + `<path class="move" d="M${tx - 8} ${py + 14}h11q-5 18 0 36h-7q-8 -14 -4 -36z"/>`
        + (labels ? `<text x="${tx + p.closed + 18}" y="${py + 20 + Math.min(p.length, 112)}">battery</text><text x="${tx - 12}" y="${py + 66}" text-anchor="middle">trigger</text>` : '');
    } else {
      s += lever('move', turn) + `<g>${lever('ghost', 0)}</g><circle class="grip" cx="${px}" cy="${py}" r="6"/>`;
      if (p.kind === 'ratchet') s += Array.from({ length: 6 }, (_, i) => `<path class="grip" d="M${px + 14 + i * 5} ${py + 6}l5 0l-2.5 6z"/>`).join('');
      if (labels) {
        const x = px + arm, y = py - 14;
        s += `<text x="${Math.min(x, 250)}" y="${y}" text-anchor="middle">${p.kind === 'two' ? 'one hand here' : 'palm side'}</text>`
          + `<text x="${end + 6 > 240 ? 312 : end + 8}" y="${low + 4}" ${end + 6 > 240 ? 'text-anchor="end" dy="-16"' : ''}>closed ${p.closed} mm</text>`
          + `<text x="6" y="${py + 34}">jaws</text>`
          + `<text x="6" y="${box(p, r) + 12}">open ${Math.round(r.open)} mm${p.kind === 'two' ? ', other hand on the red handle' : ', fingers on the red handle'}</text>`;
      }
    }
    return s;
  }

  // Tall enough for the open handle, plus a line of labels.
  function box(p, r) {
    const arm = D.TRAVEL_ARM * (p.kind === 'power' ? 1 : Math.min(p.leverage, 3)), a = Math.atan(r.travel / arm);
    const low = p.kind === 'power' ? 34 + Math.min(p.length, 112) + 24 : 34 + (p.closed + 8) * Math.cos(a) + (arm + p.length / 2) * Math.sin(a);
    return Math.ceil(Math.max(low, 34 + p.closed + 10) + 6);
  }

  const score = r => r.out + (r.blocked.length ? 9 : 0);

  function cards(rated) {
    const low = Math.min(...rated.map(score));
    $('cards').innerHTML = d.list.map((p, i) => {
      const r = rated[i], k = D.KINDS[p.kind];
      return `<button type="button" class="card" data-i="${i}" aria-pressed="${i === d.pick}">`
        + (stage ? '<canvas width="400" height="240"></canvas>' : `<svg viewBox="0 0 320 ${Math.max(190, box(p, r))}" aria-hidden="true">${drawing(p, r)}</svg>`)
        + `<strong>${esc(p.name)}</strong>`
        + `<span class="big">${r.blocked.length ? 'Not usable' : percent(r.out)}</span><span>${esc(r.blocked[0] || 'left out')}${score(r) === low && low < 1 ? ', the lowest here' : ''}</span><em>${k.gain} ${k.cost}</em></button>`;
    }).join('');
    if (stage) for (const [i, c] of [...$('cards').querySelectorAll('canvas')].entries()) Holo.thumb(c, d.list[i], rated[i]);
  }

  function answer(p, r) {
    if (r.blocked.length) return `This handle won’t work for these people.`;
    return `${percent(r.out)} of these people couldn’t manage it${d.pace ? ' at this pace' : ''}.`;
  }
  function reason(p, r) {
    if (r.blocked.length) return r.blocked.join(' ');
    const lost = Math.round((1 - r.width / (p.kind === 'two' ? 1.61 : 1)) * 100);
    return `Each use takes ${r.squeezes === 1 ? 'one squeeze' : r.squeezes + ' squeezes'} of ${show(r.force)}. `
      + (lost > 1 ? `At its hardest point the handle's width costs about ${lost}% of grip. ` : 'The width suits these hands. ')
      + (r.effort < 1 ? `At this pace, each squeeze should stay below ${Math.round(r.effort * 100)}% of full strength. ` : '')
      + `So a person needs a normal grip of about ${show(r.needed)}${d.strength !== 1 ? ' before the condition weakens it' : ''}.`.replace('about', r.needed > 100 ? 'more than' : 'about').replace(show(r.needed), show(Math.min(r.needed, 100)))
      + ` ${D.KINDS[p.kind].gain}`;
  }

  function draw() {
    const rated = d.list.map(rate), p = now(), r = rated[d.pick];
    for (const e of document.querySelectorAll('[data-for]')) e.hidden = !e.dataset.for.split(' ').includes(p.kind);
    const set = (id, v) => { if (document.activeElement !== $(id) || $(id).type !== 'text') $(id).value = v; };
    for (const [id, v] of Object.entries({ sex: d.sex, dfrom: d.from, dto: d.to, strength: d.strength, hand: d.hand, reach: d.reach, glove: d.glove, wrist: d.wrist, pace: d.pace, dforce: state().kg, dunit: state().unit, travel: d.travel })) set(id, v);
    $('cond').value = ['1', '0.33', '0.18'].includes(String(d.strength)) ? String(d.strength) : '';
    $('onehand').checked = d.oneHand;
    $('pleverage').max = Math.max(D.maxLeverage(p.kind), 1.1);
    for (const f of ['name', 'leverage', 'squeezes', 'trigger', 'closed', 'length', 'weight']) set('p' + f, p[f]);
    $('psoft').checked = p.soft; $('pspring').checked = p.spring;
    const out = {
      strengthout: `${Math.round(d.strength * 100)}%`, handout: `${d.hand} mm`, reachout: `${d.reach} mm`,
      dforceout: show(state().kg), travelout: `${d.travel} mm`, pleverageout: p.leverage === 1 ? 'none' : `${p.leverage} times`, psqueezesout: p.squeezes,
      ptriggerout: show(p.trigger), pclosedout: `${p.closed} mm`, plengthout: `${p.length} mm`, pweightout: `${p.weight} kg`,
    };
    for (const id in out) $(id).textContent = out[id];
    cards(rated); pieces();
    const said = answer(p, r);
    $('danswer').textContent = `${p.name}: ${said[0].toLowerCase()}${said.slice(1)}`;
    $('why').textContent = reason(p, r);
    people(p, r);
    const told = `Hologram of ${p.name}, ${p.closed} mm wide closed and ${Math.round(r.open)} mm open.`;
    drawTest(p, r, told);
    $('big').setAttribute('viewBox', `0 0 320 ${box(p, r) + 18}`);
    $('big').setAttribute('aria-label', `Side view of ${p.name}, ${p.closed} mm wide closed and ${Math.round(r.open)} mm open.`);
    $('big').innerHTML = drawing(p, r, true);
    $('checks').innerHTML = D.checks(p, r).map(([ok, t]) => `<li><b>${ok ? 'OK' : 'Check'}</b><span>${esc(t)}</span></li>`).join('');
    $('remove').disabled = d.list.length === 1;
    $('copied').textContent = $('fitted').textContent = '';
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* storage is off */ }
  }

  // Who is left out, and what would bring them back.
  let fixes = [];
  const from100 = x => Math.min(Math.max(Math.round(x * 100), 1), 99);
  function people(p, r) {
    const all = groups(), rows = D.whoIsOut(p, user(), job(), all), few = r.out < 0.01;
    const cell = (sex, a) => {
      const x = rows.find(g => g.sex === sex && g.from === a);
      return x ? `<td class="${x.share > 0.6 ? 'most' : ''}" style="--share:${Math.round(x.share * 100)}%">${percent(x.share)}</td>` : '<td>not included</td>';
    };
    $('who').tBodies[0].innerHTML = AGES.filter(a => a >= d.from && a <= d.to)
      .map(a => `<tr><th scope="row">${a === 80 ? '80 and over' : `${a} to ${a + 9}`}</th>${cell('women', a)}${cell('men', a)}</tr>`).join('');
    const part = test => Math.round(rows.filter(test).reduce((n, x) => n + x.part, 0) * 100);
    const said = [];
    if (d.sex === 'both') said.push(`${part(x => x.sex === 'women')}% are women`);
    if (d.from < 70 && d.to >= 70) said.push(`${part(x => x.from >= 70)}% are 70 or older`);
    $('most').textContent = r.blocked.length ? 'Everyone, because of a problem that strength can’t solve.'
      : few ? 'Hardly anyone in this group.' : said.length ? `Of everyone this handle leaves out, ${said.join(' and ')}.` : `${percent(r.out)} of this group.`;
    const [low, high] = D.range(r, all);
    $('range').textContent = r.blocked.length || percent(low) === percent(high) ? ''
      : `If the force, or our estimate of the grip needed, is 10% off either way, the share left out runs from ${percent(low)} to ${percent(high)}.`;
    // Changes to this handle first, then the best swap. A near tie goes to the simpler type, which is listed first in KINDS.
    const list = D.changes(p, user(), job(), all, show), swaps = list.filter(f => f.set.add), order = Object.keys(D.KINDS);
    const swap = swaps.filter(f => f.gain >= swaps[0].gain - 0.01).sort((a, b) => order.indexOf(a.set.add.kind) - order.indexOf(b.set.add.kind))[0];
    fixes = [...list.filter(f => !f.set.add).slice(0, 4), ...(swap ? [swap] : [])];
    $('backlead').textContent = fixes.length ? `One change at a time, with the biggest gain first.${swap && fixes.length > 1 ? ' The last one swaps this handle for another type.' : ''}`
      : few ? 'This handle already works for nearly everyone here.' : 'No single change helps much. Try “Fit it to these people” or a different prototype.';
    $('fixes').innerHTML = fixes.map((f, i) => `<li><b>+${from100(f.gain)}</b><div><h3>${esc(f.text)}</h3><p>Brings back ${from100(f.gain)} of every 100 people. ${esc(f.cost)}</p></div><button type="button" data-fix="${i}">Try it</button></li>`).join('');
    $('fixed').textContent = '';
  }
  $('out').addEventListener('click', e => {
    if (e.target.id === 'unfix') { $('undo').click(); $('fixes').querySelector('button')?.focus({ preventScroll: true }); return; }
    const f = fixes[e.target.dataset?.fix];
    if (!f) return;
    keep();
    const was = rate(now()).out;
    if (f.set.p) Object.assign(now(), f.set.p);
    if (f.set.user) Object.assign(d, f.set.user);
    if (f.set.add) { d.list.push(f.set.add); d.pick = d.list.length - 1; }
    if (f.set.kg) App.set({ kg: f.set.kg }); else draw();
    keep();
    $('fixed').innerHTML = `${esc(f.text)}: done. The share left out went from ${percent(was)} to ${percent(rate(now()).out)}. <button type="button" id="unfix">Undo</button>`;
    $('unfix').focus({ preventScroll: true });
  });

  // The hand that tries the handle.
  const hjob = () => ({ ...job(), pace: d.pace, wrist: d.wrist });
  const SAY = { works: 'It works', tiring: 'It works, but it is tiring', fail: "It doesn’t work" };
  const MARK = { pass: 'Passed', fail: 'Failed', tired: 'Tiring', skip: 'Not tested', wait: 'Waiting' };
  let shown = 0;
  function steps(k) {
    $('steps').innerHTML = k.steps.map((s, i) => {
      const state = i < shown ? s.state : 'wait';
      return `<li class="${state}"><h3>${s.name}</h3><b>${MARK[state]}</b><p>${i < shown ? esc(s.text) : ''}</p></li>`;
    }).join('');
  }
  function verdict(k) {
    const tip = Hand.advice(now(), d.test, hjob());
    $('verdict').className = `answer ${k.verdict}`;
    $('verdict').textContent = `${SAY[k.verdict]} for this hand.`;
    $('tip').textContent = tip;
  }
  function drawTest(p, r, told) {
    const h = d.test;
    for (const [id, v] of Object.entries({ hsex: h.sex, hage: h.age, hcond: h.condition, hlength: h.length, hreach: h.reach, hgrip: h.grip, hbend: h.bend, hstamina: h.stamina, hglove: h.glove, hside: h.side })) $(id).value = v;
    $('hsecond').checked = h.second;
    for (const [id, v] of Object.entries({ hlengthout: `${h.length} mm`, hreachout: `${h.reach} mm`, hgripout: show(h.grip), hbendout: h.bend === 1 ? 'full fist' : `${Math.round(h.bend * 100)}% of a fist`, hstaminaout: h.stamina === 1 ? 'usual' : `${Math.round(h.stamina * 100)}% of usual` })) $(id).textContent = v;
    // Any change to the hand, the handle or the job makes the last result out of date.
    shown = 0;
    steps(Hand.test(p, h, hjob(), show));
    $('verdict').className = 'answer'; $('verdict').textContent = 'Can this hand use it?'; $('tip').textContent = '';
    $('trial').textContent = 'Test this handle';
    const [w, l] = Print.bed(p, $('piece').value), wide = w > 220 || l > 220;
    $('bed').textContent = `Needs a print bed of about ${w} by ${l} mm.${wide ? $('piece').value === 'all' ? ' If yours is smaller, print the pieces one at a time.' : ' Try it corner to corner, or shorten the handle.' : ''}`;
    if (stage) stage.set(p, r, told, h);
  }
  function trial() {
    const p = now(), k = Hand.test(p, d.test, hjob(), show), all = () => { shown = 4; steps(k); verdict(k); $('trial').textContent = 'Test it again'; };
    shown = 0; steps(k); $('verdict').className = 'answer'; $('verdict').textContent = 'Testing…'; $('tip').textContent = '';
    if (!stage) return all();
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, behavior = calm ? 'auto' : 'smooth';
    if (!calm) $('holo').scrollIntoView({ block: 'nearest', behavior });
    const mine = trial.id = {};
    stage.test(k, i => { if (trial.id === mine) { shown = i + 1; steps(k); } }, cut => { if (trial.id === mine && !cut) { all(); $('verdict').scrollIntoView({ block: innerWidth < 860 ? 'start' : 'nearest', behavior }); } });
  }

  // Every finished change can be undone, including the people, the force and the test hand.
  const snap = () => JSON.stringify({ d, kg: state().kg }), past = [];
  let last = snap();
  const keep = () => {
    if (snap() !== last) { past.push(last); if (past.length > 100) past.shift(); last = snap(); }
    $('undo').disabled = !past.length;
  };
  document.querySelector('.designer').addEventListener('change', keep);
  keep();
  const on = (id, fn, ev = 'input') => $(id).addEventListener(ev, e => { fn(e.target); draw(); });
  on('dfrom', t => { d.from = +t.value; d.to = Math.max(d.to, d.from); });
  on('sex', t => { d.sex = t.value; d.hand = HAND[d.sex]; });
  on('dto', t => { d.to = +t.value; d.from = Math.min(d.from, d.to); });
  on('cond', t => { if (t.value) d.strength = +t.value; else { d.strength = 0.6; $('strength').focus(); } });
  for (const id of ['strength', 'hand', 'reach', 'glove', 'wrist', 'pace', 'travel']) on(id, t => { d[id] = +t.value; });
  on('onehand', t => { d.oneHand = t.checked; });
  $('dforce').addEventListener('input', e => App.set({ kg: +e.target.value }));
  $('dunit').addEventListener('change', e => App.set({ unit: e.target.value }));
  for (const f of ['leverage', 'squeezes', 'trigger', 'closed', 'length', 'weight']) {
    on('p' + f, t => { now()[f] = +t.value; });
  }
  on('pname', t => { now().name = t.value || D.KINDS[now().kind].label; });
  $('pname').addEventListener('blur', draw);
  on('psoft', t => { now().soft = t.checked; }); on('pspring', t => { now().spring = t.checked; });
  $('cards').addEventListener('click', e => {
    const b = e.target.closest('[data-i]');
    if (b) { keep(); d.pick = +b.dataset.i; last = snap(); draw(); $('cards').children[d.pick].focus({ preventScroll: true }); }
  });
  const click = (id, fn) => { $(id).onclick = () => { keep(); fn(); draw(); keep(); }; };
  click('add', () => { d.list.push(D.fresh($('kind').value)); d.pick = d.list.length - 1; });
  click('copy', () => { d.list.push({ ...now(), name: `${now().name} copy`.slice(0, 40) }); d.pick = d.list.length - 1; });
  click('remove', () => { d.list.splice(d.pick, 1); d.pick = Math.min(d.pick, d.list.length - 1); });
  click('fit', () => { d.list[d.pick] = D.fit(now(), user(), job(), groups()); });
  const fitNow = $('fit').onclick;
  $('fit').onclick = () => {
    const was = now(); fitNow();
    const p = now(), names = { leverage: v => `leverage ${v} times`, squeezes: v => `${v} squeezes`, closed: v => `closed width ${v} mm`, trigger: v => `trigger ${show(v)}` };
    const changed = Object.keys(names).filter(k => was[k] !== p[k]).map(k => names[k](p[k]));
    $('fitted').textContent = (changed.length ? `Changed to ${changed.join(', ')}.` : 'These are already the best sizes for these people.')
      + (rate(p).blocked.length ? " It still won't work for them, so try another prototype." : '');
  };
  $('undo').onclick = () => {
    keep();
    if (!past.length) return;
    const old = JSON.parse(last = past.pop());
    d = old.d; App.set({ kg: old.kg }); keep();
  };
  click('dreset', () => { d = start(); $('dback').hidden = true; App.set({ kg: 25 }); });
  $('dback').lastElementChild.onclick = () => $('dreset').click();
  for (const b of document.querySelectorAll('[data-go]')) b.onclick = () => $(b.dataset.go).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  $('dform').onsubmit = e => e.preventDefault();
  $('summary').onclick = async () => {
    const p = now(), r = rate(p), pick = id => $(id).selectedOptions[0].text;
    const who = `${{ both: 'Women and men', women: 'Women', men: 'Men' }[d.sex]}, ages ${d.from} to ${d.to === 80 ? '80 and over' : d.to + 9}, at ${Math.round(d.strength * 100)}% of usual strength`;
    const text = [`${p.name} (${D.KINDS[p.kind].label})`, answer(p, r), reason(p, r), `Designed for: ${who}; hand length ${d.hand} mm, opening to ${d.reach} mm.`,
      `Job: ${show(state().kg)} over ${d.travel} mm of hand travel. Used: ${pick('pace').toLowerCase()}. Gloves: ${pick('glove').toLowerCase()}. Wrist: ${pick('wrist').toLowerCase()}.${d.oneHand ? ' Only one hand is free.' : ''}`,
      `Handle: ${p.kind === 'power' ? `trigger ${show(p.trigger)}` : p.leverage === 1 ? 'no extra leverage' : `leverage ${p.leverage} times`}, closed width ${p.closed} mm, open width ${Math.round(r.open)} mm, length ${p.length} mm.`, ...D.checks(p, r).map(([ok, t]) => `${ok ? 'OK' : 'Check'}: ${t}`),
      ...(fixes.length ? [`Best single change: ${fixes[0].text.toLowerCase().replace(/\bkg\b/g, 'kg')}, which brings back ${from100(fixes[0].gain)} of every 100 people.`] : []),
      'An early design estimate, not proof that a device is safe.', 'https://mrchandelier49.github.io/who-can-squeeze-it/'].join('\n');
    try { await navigator.clipboard.writeText(text); $('copied').textContent = 'Copied.'; } catch { $('copied').textContent = "Couldn't copy from this browser."; }
  };
  const newHand = () => { const { sex, age, condition, side, second } = d.test; d.test = { ...Hand.typical(GRIP, sex, age, condition), side, second }; };
  $('hage').innerHTML = AGES.map(a => `<option value="${a}">${a === 80 ? '80 and over' : `${a} to ${a + 9}`}</option>`).join('');
  $('hcond').innerHTML = Object.entries(Hand.CONDITIONS).map(([k, c]) => `<option value="${k}">${c.label}</option>`).join('');
  on('hsex', t => { d.test.sex = t.value; newHand(); }); on('hage', t => { d.test.age = +t.value; newHand(); }); on('hcond', t => { d.test.condition = t.value; newHand(); });
  for (const f of ['length', 'reach', 'grip', 'bend', 'stamina', 'glove']) on('h' + f, t => { d.test[f] = +t.value; });
  $('hbend').addEventListener('input', () => stage?.fist());
  on('hside', t => { d.test.side = t.value; }); on('hsecond', t => { d.test.second = t.checked; });
  $('trial').onclick = trial;
  $('hform').onsubmit = e => e.preventDefault();
  click('hreset', () => { d.test = Hand.typical(GRIP, 'women', 70, 'healthy'); });
  $('hfit').onclick = () => {
    const best = Hand.fit(now(), d.test, hjob());
    if (!best) { const k = Hand.test(now(), d.test, hjob(), show); shown = 4; steps(k); verdict(k); return; }
    keep(); d.list[d.pick] = best; draw(); keep(); trial();
  };

  // STL files for a 3D printer
  const pieces = () => {
    const power = now().kind === 'power', old = $('piece').value;
    const list = power ? { all: 'Everything in one file', a: 'Right half', b: 'Left half', small: 'Two pegs' } : { all: 'Everything in one file', a: 'One handle half (print two)', small: 'Pin and cap' };
    $('piece').innerHTML = Object.entries(list).map(([k, t]) => `<option value="${k}">${t}</option>`).join('');
    $('piece').value = list[old] ? old : 'all';
    $('howto').textContent = power
      ? 'Print the two halves flat side down, push the pegs into the holes and glue the halves together. The trigger is fixed at its resting place, and there is no motor.'
      : 'Turn one half over and stack it on the other so the round hinges meet. Push the pin through and glue on the cap, or use an M8 bolt about 30 mm long. '
        + (now().kind === 'ratchet' ? 'The gear is not included, so each pull moves the handle by one squeeze.' : 'The spring is not included.');
  };
  $('piece').onchange = draw;
  $('stl').onclick = () => {
    const p = now(), piece = $('piece').value, name = `${p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'handle'}${piece === 'all' ? '' : '-' + { a: 'half', b: 'other-half', small: 'pins' }[piece]}.stl`;
    $('stl').disabled = true; $('saved').textContent = 'Making the file…';
    setTimeout(async () => {
      try {
        const file = new Blob([Print.make(p, piece).data], { type: 'model/stl' });
        // Inside a Claude preview, the page has to ask Claude to save the file.
        const saver = globalThis.claude?.use ? await claude.use('downloads') : null;
        if (saver) await saver.save({ filename: name, data: file });
        else {
          const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 60000);
        }
        $('saved').textContent = `${name} is ready, ${(file.size / 1e6).toFixed(1)} MB.`;
      } catch (e) { $('saved').textContent = e?.code === 'declined' ? 'Not saved.' : "Couldn't save the file here. Try it on the public website."; }
      $('stl').disabled = false;
    }, 30);
  };
  App.onChange(draw);
  draw();
}
