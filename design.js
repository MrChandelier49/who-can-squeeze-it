// The sums behind the prototype designer. Every number has its source in README.md.
{
  const M = globalThis.Model;
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  // Share of best grip kept when a handle is this many mm wider or narrower than the best width.
  const SPAN = [[-30, 0.46], [-20, 0.70], [-10, 0.94], [0, 1], [12, 0.94], [22, 0.84], [57, 0.56], [100, 0.22]];
  // Two-handed grip by handle width in mm, as a share of the strongest width.
  const TWO = [[38, 1], [76, 0.80], [127, 0.47], [165, 0.27]];

  globalThis.Design = {
    TRAVEL_ARM: 50,
    KINDS: {
      plain: { label: 'Plain lever', gain: 'Simple, cheap and one-handed.', cost: 'Everything depends on one squeeze.' },
      long: { label: 'Long lever', gain: 'Less force for each squeeze.', cost: 'The handle has to open wider.' },
      ratchet: { label: 'Ratchet', gain: 'Splits the work into several easy squeezes.', cost: 'Slower, with more parts.' },
      two: { label: 'Two-handed', gain: 'Adds the strength of the other hand.', cost: 'No free hand to hold anything else.' },
      power: { label: 'Powered', gain: 'A motor does the work and the hand pulls a light trigger.', cost: 'Needs a battery, and costs and weighs more.' },
    },
    maxLeverage(kind) { return { plain: 1.5, long: 3, ratchet: 5, two: 3, power: 1 }[kind]; },
    fresh(kind) {
      return {
        kind, name: this.KINDS[kind].label, closed: 52, length: 120, soft: true, spring: true,
        leverage: { plain: 1, long: 1.8, ratchet: 3, two: 1.5, power: 1 }[kind],
        squeezes: kind === 'ratchet' ? 3 : 1, trigger: 2, weight: kind === 'power' ? 1.1 : 0.5,
      };
    },

    bestSpan(hand) { return clamp(50 + (hand - 185) / 2, 50, 60); },
    curve(points, x) {
      const at = clamp(x, points[0][0], points.at(-1)[0]);
      const i = Math.max(1, points.findIndex(p => p[0] >= at));
      const [a, y] = points[i - 1], [b, z] = points[i];
      return y + (z - y) * (at - a) / (b - a);
    },
    spanFactor(mm, best) { return this.curve(SPAN, mm - best); },
    // Two hands on one handle, compared with a normal one-handed grip.
    twoHandFactor(mm) { return 1.61 * this.curve(TWO, mm); },

    // Largest share of full strength that is acceptable at this pace.
    effort(usesPerHour, squeezes, seconds) {
      if (!usesPerHour) return 1;
      return 1 - Math.min(usesPerHour * squeezes * seconds / 3600, 0.9) ** 0.24;
    },

    evaluate(p, user, job, groups) {
      const power = p.kind === 'power', two = p.kind === 'two';
      const squeezes = p.kind === 'ratchet' ? p.squeezes : 1;
      const force = power ? p.trigger : job.kg / p.leverage;
      const travel = power ? 10 : job.travel * p.leverage / squeezes;
      const open = p.closed + travel;
      const best = this.bestSpan(user.hand);
      const at = mm => two ? this.twoHandFactor(mm) : this.spanFactor(mm, best);
      // The curve has one peak, so the hardest moment is at one end of the stroke.
      const width = Math.min(at(p.closed), at(open));
      const effort = this.effort(user.pace, squeezes, user.seconds);
      const other = user.glove * user.wrist;
      const needed = force / (width * other * effort * (user.person ? 1 : user.strength));
      const blocked = [];
      if (open > user.reach) blocked.push(`It opens to ${Math.round(open)} mm, wider than the ${user.reach} mm these hands can open.`);
      if (two && user.oneHand) blocked.push('It needs two hands.');
      const result = { force, travel, open, squeezes, width, effort, needed, blocked, best };
      if (user.person) {
        result.load = needed / user.grip;
        result.out = blocked.length || result.load > 1 ? 1 : 0;
      } else result.out = blocked.length ? 1 : M.shareBelow(groups, needed);
      return result;
    },

    checks(p, r) {
      return [
        [p.closed >= 51, `Closed width is ${p.closed} mm. At least 51 mm is advised.`],
        [r.open <= 89, `Open width is ${Math.round(r.open)} mm. No more than 89 mm is advised.`],
        [p.length >= 100, `Handle is ${p.length} mm long. At least 100 mm is advised, and 120 mm is better.`],
        [p.weight <= 1.4, `Tool weighs ${p.weight} kg. No more than 1.4 kg is advised for one hand.`],
        [p.soft, p.soft ? 'Soft, non-slip cover.' : 'No soft, non-slip cover.'],
        [p.spring, p.spring ? 'Springs back open by itself.' : 'The hand has to pull it back open.'],
      ];
    },

    // Try every size this handle could be and keep the one that leaves out the fewest people.
    fit(p, user, job, groups) {
      let best = null, bestScore = Infinity;
      const range = (from, to) => Array.from({ length: Math.round((to - from) * 10) + 1 }, (_, i) => (from * 10 + i) / 10);
      const levers = p.kind === 'power' ? [1] : range(1, this.maxLeverage(p.kind));
      const pumps = p.kind === 'ratchet' ? [2, 3, 4, 5, 6] : [1];
      const narrowest = user.reach < 75 ? 35 : 51;
      for (const leverage of levers) for (const squeezes of pumps) for (let closed = narrowest; closed <= 66; closed++) {
        const t = { ...p, leverage, squeezes, closed, trigger: Math.min(p.trigger, 2) };
        const r = this.evaluate(t, user, job, groups);
        const main = r.blocked.length ? 100 : user.person ? Math.round(r.load * 50) / 50 : Math.round(r.out * 200) / 200;
        // Fewest people left out first, then the advised widths, then the simplest handle.
        const score = main * 1000 + (r.out > 0.99 ? r.needed * 0.1 : 0) + (closed < 51 ? 30 : 0) + (r.open > 89 ? 50 : 0)
          + squeezes + leverage * 0.01 + r.open * 0.0001;
        if (score < bestScore) { bestScore = score; best = t; }
      }
      return best;
    },
  };
}
