// The lever on the science page: less force, more distance.
{
  const $ = id => document.getElementById(id);
  const stage = Holo.stage($('labholo'), { labels: true });
  const user = { person: true, grip: 30, hand: 182, reach: 120, glove: 1, wrist: 1, pace: 0, seconds: 2 };
  const draw = () => {
    const p = { ...Design.fresh('long'), leverage: +$('lableverage').value };
    const r = Design.evaluate(p, user, { kg: 25, travel: 15 });
    stage?.set(p, r, 'Lever hologram');
    $('lableverageout').textContent = `${p.leverage} times`;
    $('labforce').textContent = `${r.force.toFixed(1)} kg`;
    $('labtravel').textContent = `${Math.round(r.travel)} mm`;
    $('labforcebar').style.width = `${r.force / 25 * 100}%`;
    $('labtravelbar').style.width = `${r.travel / 45 * 100}%`;
  };
  $('lableverage').oninput = draw;
  draw();
}
