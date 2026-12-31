// Home page: the turning hologram and the two figures worked out from the survey.
{
  const $ = id => document.getElementById(id);
  const share = (sex, kg = 42) => `${Math.round(Model.shareBelow(Model.pick(GRIP, sex, 20, 80), kg) * 100)}%`;
  $('homefig').textContent = share('women');
  // The same figure as 100 people.
  $('crowd').innerHTML = Array.from({ length: 100 }, (_, i) => `<u${i < parseInt($('homefig').textContent) ? ' class="no"' : ''}></u>`).join('');
  $('homemen').textContent = share('men');
  $('homeend').textContent = share('women', 21.8);
  for (const e of document.querySelectorAll('.count')) e.textContent = GRIP.tested.toLocaleString('en-US');

  const kinds = Object.keys(Design.KINDS), stage = Holo.stage($('hero'), { loop: true, labels: false });
  const user = { person: true, grip: 30, hand: 182, reach: 120, glove: 1, wrist: 1, pace: 0, seconds: 2 };
  const hand = Hand.typical(GRIP, 'women', 30, 'healthy');
  const pick = kind => {
    const p = Design.fresh(kind);
    stage?.set(p, Design.evaluate(p, user, { kg: 25, travel: 15 }), `Hologram of the ${Design.KINDS[kind].label.toLowerCase()} prototype in a hand`, hand);
    for (const b of $('herokinds').children) b.setAttribute('aria-pressed', b.dataset.kind === kind);
  };
  $('herokinds').innerHTML = kinds.map(k => `<button type="button" data-kind="${k}">${Design.KINDS[k].label}</button>`).join('');
  $('herokinds').onclick = e => { if (e.target.dataset.kind) pick(e.target.dataset.kind); };
  if (stage) pick('ratchet'); else $('hero').parentElement.hidden = true;
}
