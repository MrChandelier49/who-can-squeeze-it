// Settings every page shares: the device's force, the unit and the first chart's choices.
{
  const START = { kg: 25, unit: 'kg', from: 20, to: 80, lever: 1, effort: 1 };
  const KEY = 'who-can-squeeze-it';
  let s = { ...START };
  try { s = { ...s, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* storage is off */ }
  const names = { kg: 'kg', N: 'newtons', lb: 'pounds' }, listeners = [];

  globalThis.App = {
    state: () => s,
    show: kg => `${+Model.fromKg(kg, s.unit).toFixed(s.unit === 'kg' ? 1 : 0)} ${names[s.unit]}`,
    percent: x => x > 0 && x < 0.01 ? 'under 1%' : x > 0.99 && x < 1 ? 'over 99%' : `${Math.round(x * 100)}%`,
    set(change) {
      s = { ...s, ...change };
      try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage is off */ }
      for (const f of listeners) f();
    },
    reset() { App.set(START); },
    onChange(fn) { listeners.push(fn); },
  };
}
