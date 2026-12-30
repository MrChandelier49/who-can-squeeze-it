// Settings every page shares: the device's force, the unit and the first chart's choices.
{
  const START = { kg: 25, unit: 'kg', from: 20, to: 80, lever: 1, effort: 1 };
  const KEY = 'who-can-squeeze-it';
  let s = { ...START };
  try { s = { ...s, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* storage is off */ }
  // True the first time a page asks in this tab, so it can point out settings left from an earlier visit.
  const first = page => { try { const k = `${KEY}-${page}`, seen = sessionStorage.getItem(k); sessionStorage.setItem(k, '1'); return !seen; } catch { return false; } };
  const old = first('site') && Object.keys(START).some(k => s[k] !== START[k]);
  const names = { kg: 'kg', N: 'newtons', lb: 'pounds' }, listeners = [];

  globalThis.App = {
    state: () => s, first, old,
    show: kg => `${+Model.fromKg(kg, s.unit).toFixed(s.unit === 'kg' ? 1 : 0)} ${names[s.unit]}`,
    // A survey can't show that a share is exactly none or all.
    percent: x => x < 0.01 ? 'under 1%' : x > 0.99 ? 'over 99%' : `${Math.round(x * 100)}%`,
    set(change) {
      s = { ...s, ...change };
      try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage is off */ }
      for (const f of listeners) f();
    },
    reset() { App.set(START); },
    onChange(fn) { listeners.push(fn); },
  };
}
