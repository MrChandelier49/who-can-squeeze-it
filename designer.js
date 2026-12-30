{
  const $ = id => document.getElementById(id);
  const D = Design, KEY = 'who-can-squeeze-it-designs', AGES = [20, 30, 40, 50, 60, 70, 80];
  const HAND = { women: 173, men: 191, both: 182 };
  const start = () => ({
    mode: 'group', sex: 'both', from: 20, to: 80, grip: 15, strength: 1, hand: 182, reach: 100,
    glove: 1, wrist: 1, pace: 10, oneHand: false, travel: 15, pick: 0,
    list: Object.keys(D.KINDS).map(k => D.fresh(k)),
  });
  let d = start(), before = null;
  try {
    const old = JSON.parse(localStorage.getItem(KEY));
    if (old && old.list?.length && old.list.every(p => D.KINDS[p.kind])) d = { ...d, ...old };
  } catch { /* storage is off */ }

  const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const { state, show, percent } = App;
  const stage = Holo.stage($('holo'), { wheel: true });
  $('big').toggleAttribute('hidden', !!stage); $('holo').hidden = $('hint').hidden = !stage;
  const now = () => d.list[d.pick];
  const user = () => ({
    person: d.mode === 'person', grip: d.grip, strength: d.strength, hand: d.hand, reach: d.reach,
    glove: d.glove, wrist: d.wrist, pace: d.pace, seconds: 2, oneHand: d.oneHand,
  });
  const job = () => ({ kg: state().kg, travel: d.travel });
  const groups = () => (d.sex === 'both' ? ['women', 'men'] : [d.sex]).flatMap(x => Model.pick(GRIP, x, d.from, d.to));
  const rate = p => D.evaluate(p, user(), job(), groups());

  $('dfrom').innerHTML = AGES.map(a => `<option value="${a}">${a === 80 ? '80+' : a}</option>`).join('');
  $('dto').innerHTML = AGES.map(a => `<option value="${a}">${a === 80 ? '80+' : a + 9}</option>`).join('');
  $('kind').innerHTML = Object.entries(D.KINDS).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('');

  // Side view in millimetres. Orange is the part the hand moves.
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
          + `<text x="6" y="${box(p, r) + 12}">open ${Math.round(r.open)} mm${p.kind === 'two' ? ', other hand on the orange handle' : ', fingers on the orange handle'}</text>`;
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

  const headline = r => r.blocked.length ? 'Not usable' : d.mode === 'person'
    ? `${Math.round(r.load * 100)}%` : percent(r.out);
  const caption = r => r.blocked.length ? r.blocked[0] : d.mode === 'person'
    ? (r.load <= 1 ? 'of what they can manage' : 'of what they can manage, so too hard') : 'left out';

  function cards(rated) {
    const low = Math.min(...rated.map(r => d.mode === 'person' && !r.blocked.length ? r.load : r.out + (r.blocked.length ? 9 : 0)));
    $('cards').innerHTML = d.list.map((p, i) => {
      const r = rated[i], k = D.KINDS[p.kind];
      const score = d.mode === 'person' && !r.blocked.length ? r.load : r.out + (r.blocked.length ? 9 : 0);
      return `<button type="button" class="card" data-i="${i}" aria-pressed="${i === d.pick}">`
        + (stage ? '<canvas width="400" height="240"></canvas>' : `<svg viewBox="0 0 320 ${Math.max(190, box(p, r))}" aria-hidden="true">${drawing(p, r)}</svg>`)
        + `<strong>${esc(p.name)}</strong>`
        + `<span class="big">${headline(r)}</span><span>${esc(caption(r))}${score === low && score < 1 ? ', the lowest here' : ''}</span><em>${k.cost}</em></button>`;
    }).join('');
    if (stage) for (const [i, c] of [...$('cards').querySelectorAll('canvas')].entries()) Holo.thumb(c, d.list[i], rated[i]);
  }

  function answer(p, r) {
    if (r.blocked.length) return `This handle won't work for ${d.mode === 'person' ? 'this person' : 'these people'}.`;
    const pace = d.pace ? ' at this pace' : '';
    if (d.mode === 'person') return r.load <= 1 ? `This person could use it${pace}.` : `This handle is too hard for this person${pace}.`;
    return `${percent(r.out)} of these people couldn't manage it${pace}.`;
  }
  function reason(p, r) {
    if (r.blocked.length) return r.blocked.join(' ');
    const lost = Math.round((1 - r.width / (p.kind === 'two' ? 1.61 : 1)) * 100);
    return `Each use takes ${r.squeezes === 1 ? 'one squeeze' : r.squeezes + ' squeezes'} of ${show(r.force)}. `
      + (lost > 1 ? `At its hardest point the handle's width costs about ${lost}% of grip. ` : 'The width suits these hands. ')
      + (r.effort < 1 ? `At this pace, each squeeze should stay below ${Math.round(r.effort * 100)}% of full strength. ` : '')
      + `So a person needs a normal grip of about ${show(r.needed)}${d.mode === 'group' && d.strength !== 1 ? ' before the condition weakens it' : ''}.`.replace('about', r.needed > 100 ? 'more than' : 'about').replace(show(r.needed), show(Math.min(r.needed, 100)))
      + ` ${D.KINDS[p.kind].gain}`;
  }

  function draw() {
    const person = d.mode === 'person', rated = d.list.map(rate), p = now(), r = rated[d.pick];
    for (const e of document.querySelectorAll('#people .group')) e.hidden = person;
    for (const e of document.querySelectorAll('#people .person')) e.hidden = !person;
    for (const e of document.querySelectorAll('[data-for]')) e.hidden = !e.dataset.for.split(' ').includes(p.kind);
    const set = (id, v) => { if (document.activeElement !== $(id) || $(id).type !== 'text') $(id).value = v; };
    for (const [id, v] of Object.entries({ mode: d.mode, sex: d.sex, dfrom: d.from, dto: d.to, grip: d.grip, strength: d.strength, hand: d.hand, reach: d.reach, glove: d.glove, wrist: d.wrist, pace: d.pace, dforce: state().kg, dunit: state().unit, travel: d.travel })) set(id, v);
    $('cond').value = ['1', '0.33', '0.18'].includes(String(d.strength)) ? String(d.strength) : '';
    $('onehand').checked = d.oneHand;
    $('pleverage').max = Math.max(D.maxLeverage(p.kind), 1.1);
    for (const f of ['name', 'leverage', 'squeezes', 'trigger', 'closed', 'length', 'weight']) set('p' + f, p[f]);
    $('psoft').checked = p.soft; $('pspring').checked = p.spring;
    const out = {
      gripout: show(d.grip), strengthout: `${Math.round(d.strength * 100)}%`, handout: `${d.hand} mm`, reachout: `${d.reach} mm`,
      dforceout: show(state().kg), travelout: `${d.travel} mm`, pleverageout: p.leverage === 1 ? 'none' : `${p.leverage} times`, psqueezesout: p.squeezes,
      ptriggerout: show(p.trigger), pclosedout: `${p.closed} mm`, plengthout: `${p.length} mm`, pweightout: `${p.weight} kg`,
    };
    for (const id in out) $(id).textContent = out[id];
    cards(rated);
    const said = answer(p, r);
    $('danswer').textContent = `${p.name}: ${said[0].toLowerCase()}${said.slice(1)}`;
    $('why').textContent = reason(p, r);
    const told = `Hologram of ${p.name}, ${p.closed} mm wide closed and ${Math.round(r.open)} mm open.`;
    if (stage) stage.set(p, r, told);
    $('big').setAttribute('viewBox', `0 0 320 ${box(p, r) + 18}`);
    $('big').setAttribute('aria-label', `Side view of ${p.name}, ${p.closed} mm wide closed and ${Math.round(r.open)} mm open.`);
    $('big').innerHTML = drawing(p, r, true);
    $('checks').innerHTML = D.checks(p, r).map(([ok, t]) => `<li><b>${ok ? 'OK' : 'Check'}</b><span>${esc(t)}</span></li>`).join('');
    $('undo').disabled = !before;
    $('remove').disabled = d.list.length === 1;
    $('copied').textContent = '';
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* storage is off */ }
  }

  const keep = () => { before = JSON.stringify({ list: d.list, pick: d.pick }); };
  const on = (id, fn, ev = 'input') => $(id).addEventListener(ev, e => { fn(e.target); draw(); });
  on('mode', t => { d.mode = t.value; }); on('dfrom', t => { d.from = +t.value; d.to = Math.max(d.to, d.from); });
  on('sex', t => { d.sex = t.value; d.hand = HAND[d.sex]; });
  on('dto', t => { d.to = +t.value; d.from = Math.min(d.from, d.to); });
  on('cond', t => { if (t.value) d.strength = +t.value; else { d.strength = 0.6; $('strength').focus(); } });
  for (const id of ['grip', 'strength', 'hand', 'reach', 'glove', 'wrist', 'pace', 'travel']) on(id, t => { d[id] = +t.value; });
  on('onehand', t => { d.oneHand = t.checked; });
  $('dforce').addEventListener('input', e => App.set({ kg: +e.target.value }));
  $('dunit').addEventListener('change', e => App.set({ unit: e.target.value }));
  for (const f of ['leverage', 'squeezes', 'trigger', 'closed', 'length', 'weight']) {
    $('p' + f).addEventListener('pointerdown', keep);
    on('p' + f, t => { now()[f] = +t.value; });
  }
  on('pname', t => { now().name = t.value || D.KINDS[now().kind].label; });
  $('pname').addEventListener('blur', draw);
  on('psoft', t => { now().soft = t.checked; }); on('pspring', t => { now().spring = t.checked; });
  $('cards').addEventListener('click', e => {
    const b = e.target.closest('[data-i]');
    if (b) { d.pick = +b.dataset.i; draw(); $('cards').children[d.pick].focus({ preventScroll: true }); }
  });
  const click = (id, fn) => { $(id).onclick = () => { fn(); draw(); }; };
  click('add', () => { keep(); d.list.push(D.fresh($('kind').value)); d.pick = d.list.length - 1; });
  click('copy', () => { keep(); d.list.push({ ...now(), name: `${now().name} copy`.slice(0, 40) }); d.pick = d.list.length - 1; });
  click('remove', () => { keep(); d.list.splice(d.pick, 1); d.pick = Math.min(d.pick, d.list.length - 1); });
  click('fit', () => { keep(); d.list[d.pick] = D.fit(now(), user(), job(), groups()); });
  click('undo', () => { if (before) { d = { ...d, ...JSON.parse(before) }; before = null; } });
  click('dreset', () => { keep(); const old = before; d = start(); before = old; });
  $('dform').onsubmit = e => e.preventDefault();
  $('summary').onclick = async () => {
    const p = now(), r = rate(p);
    const who = d.mode === 'person' ? `One person with a ${show(d.grip)} grip`
      : `${{ both: 'Women and men', women: 'Women', men: 'Men' }[d.sex]}, ages ${d.from} to ${d.to === 80 ? '80 and over' : d.to + 9}, at ${Math.round(d.strength * 100)}% of usual strength`;
    const text = [`${p.name} (${D.KINDS[p.kind].label})`, answer(p, r), reason(p, r), `Designed for: ${who}; hand length ${d.hand} mm.`,
      `Job: ${show(state().kg)} over ${d.travel} mm of hand travel.`, ...D.checks(p, r).map(([ok, t]) => `${ok ? 'OK' : 'Check'}: ${t}`),
      'An early design estimate, not proof that a device is safe.'].join('\n');
    try { await navigator.clipboard.writeText(text); $('copied').textContent = 'Copied.'; } catch { $('copied').textContent = "Couldn't copy from this browser."; }
  };
  App.onChange(draw);
  draw();
}
