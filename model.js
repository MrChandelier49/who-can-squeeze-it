// The sums behind the page. No page code here, so it can be tested on its own.
globalThis.Model = {
  G: 9.80665,
  LB: 2.2046226218,

  toKg(value, unit) {
    return unit === 'N' ? value / this.G : unit === 'lb' ? value / this.LB : value;
  },
  fromKg(kg, unit) {
    return unit === 'N' ? kg * this.G : unit === 'lb' ? kg * this.LB : kg;
  },

  // Grip a person must have: the device's force, eased by a longer handle,
  // and raised if people should only use part of their strength.
  gripNeeded(forceKg, leverage, effort) {
    return forceKg / leverage / effort;
  },

  pick(data, sex, from, to) {
    return data.groups.filter(g => g.sex === sex && g.from >= from && g.from <= to);
  },

  // Share (0 to 1) of the chosen people whose strongest squeeze is below kg.
  shareBelow(groups, kg) {
    const total = groups.reduce((sum, g) => sum + g.weight, 0);
    if (!total) return NaN;
    return groups.reduce((sum, g) => {
      const last = g.below.length - 1;
      const at = Math.min(Math.max(kg, 0), last);
      const low = Math.floor(at), high = Math.min(low + 1, last);
      const value = g.below[low] + (g.below[high] - g.below[low]) * (at - low);
      return sum + value * g.weight;
    }, 0) / total;
  },

  // Highest whole-kg force that leaves out no more than the given share.
  forceFor(groups, share) {
    let kg = 0;
    while (kg < 100 && this.shareBelow(groups, kg + 1) <= share) kg++;
    return kg;
  },

  bars(groups, step, max) {
    const out = [];
    for (let kg = 0; kg < max; kg += step)
      out.push({ kg, share: this.shareBelow(groups, kg + step) - this.shareBelow(groups, kg) });
    return out;
  },
};
