// One hand trying one handle. Sources and guesses are listed in README.md.
{
  const D = globalThis.Design, M = globalThis.Model;
  // Starting points. grip is a share of the usual grip. Values marked "guess" are ours, not from a study.
  const CONDITIONS = {
    healthy: { label: 'Healthy', grip: 1, bend: 1, stamina: 1, open: 1, glove: 1 },
    arthritis: { label: 'Hand arthritis', grip: 0.33, bend: 0.7 /* guess */, stamina: 0.7 /* guess */, open: 0.85 /* guess */, glove: 1 },
    stroke: { label: 'Weaker hand after a stroke', grip: 0.18, bend: 0.5 /* guess */, stamina: 0.6 /* guess */, open: 0.6 /* guess */, glove: 1 },
    gloves: { label: 'Heavy work gloves', grip: 1, bend: 0.85 /* guess */, stamina: 1, open: 1, glove: 0.5 },
  };
  const LENGTH = { women: 173, men: 191 };
  const range = (a, b, step) => Array.from({ length: Math.round((b - a) / step) + 1 }, (_, i) => +(a + i * step).toFixed(2));

  globalThis.Hand = {
    CONDITIONS,
    // A typical hand for this sex, age and condition. Every value can then be changed.
    typical(data, sex, age, condition) {
      const c = CONDITIONS[condition], length = LENGTH[sex];
      return {
        sex, age, condition, length, reach: Math.round(length * 0.55 * c.open), grip: Math.round(M.forceFor(M.pick(data, sex, age, age), 0.5) * c.grip * 2) / 2,
        bend: c.bend, stamina: c.stamina, glove: c.glove, second: true, side: 'right',
      };
    },
    // The narrowest handle these fingers can close around. A straight line through two points for a hand
    // 173 mm long: a full fist on a 10 mm handle, and 52% of a full bend on a 44.5 mm one.
    narrowest(bend, length) { return bend >= 1 ? 0 : (10 + (1 - bend) / 0.48 * 34.5) * length / 173; },

    test(p, hand, job, show = kg => `${+kg.toFixed(1)} kg`) {
      const user = { person: true, grip: hand.grip, hand: hand.length, reach: hand.reach, glove: hand.glove, wrist: job.wrist, pace: 0, seconds: 2, oneHand: !hand.second };
      const r = D.evaluate(p, user, job, null), two = p.kind === 'two', what = p.kind === 'power' ? 'trigger' : 'handle';
      const at = mm => (two ? D.twoHandFactor(mm) : D.spanFactor(mm, r.best)) * hand.glove * job.wrist * hand.grip;
      const steps = [], small = two ? 0 : this.narrowest(hand.bend, hand.length);
      const add = (name, state, text) => { steps.push({ name, state, text }); return state !== 'fail'; };
      const done = (verdict, stall) => {
        for (const name of ['Reach', 'Squeeze', 'Finish', 'Repeat'].slice(steps.length)) steps.push({ name, state: 'skip', text: 'Not reached.' });
        return { r, steps, verdict, stall, load: r.force / Math.min(at(r.open), at(p.closed)) };
      };

      if (two && !hand.second) { add('Reach', 'fail', 'This handle needs two hands, and only one is free.'); return done('fail', null); }
      if (!add('Reach', r.open <= hand.reach ? 'pass' : 'fail', r.open <= hand.reach
        ? `The ${what} opens to ${Math.round(r.open)} mm, and this hand opens to ${hand.reach} mm.`
        : `The fingers stop ${Math.max(Math.round(r.open - hand.reach), 1)} mm short. The ${what} opens to ${Math.round(r.open)} mm, and this hand to ${hand.reach} mm.`)) return done('fail', null);

      const first = at(r.open);
      if (!add('Squeeze', r.force <= first ? 'pass' : 'fail', `It takes ${show(r.force)}, and this hand can give ${show(first)} at that width.`)) return done('fail', 0);

      // Follow the handle in, 1% at a time, until the hand runs out of strength or bend.
      let stall = 1, why = '';
      for (let i = 1; i <= 100 && !why; i++) {
        const mm = r.open - r.travel * i / 100;
        if (mm < small) why = `The fingers can't bend far enough. They stop at ${Math.round(small)} mm, and the ${what} closes to ${p.closed} mm.`;
        else if (r.force > at(mm)) why = `The hand gets weaker as the ${what} narrows, and gives out at ${Math.round(mm)} mm.`;
        if (why) stall = (i - 1) / 100;
      }
      if (!add('Finish', why ? 'fail' : 'pass', why || (r.squeezes > 1 ? `It closes all the way, ${r.squeezes} squeezes in a row.` : 'It closes all the way.'))) return done('fail', stall);

      const load = r.force / Math.min(first, at(p.closed)), limit = Math.min(D.effort(job.pace, r.squeezes, 2) * hand.stamina, 1);
      if (!job.pace) { add('Repeat', 'pass', 'It is only used once.'); return done('works', 1); }
      const tired = load > limit;
      add('Repeat', tired ? 'tired' : 'pass', `Each squeeze takes ${Math.round(load * 100)}% of this hand's strength. At this pace it should stay below ${Math.round(limit * 100)}%.`);
      return done(tired ? 'tiring' : 'works', 1);
    },

    // The best version of this handle for this hand, or null if no size works.
    fit(p, hand, job) {
      let best = null, low = Infinity;
      const levers = p.kind === 'power' ? [1] : range(1, D.maxLeverage(p.kind), 0.1), pumps = p.kind === 'ratchet' ? [2, 3, 4, 5, 6] : [1];
      for (const leverage of levers) for (const squeezes of pumps) for (const closed of range(35, 75, 1)) {
        const t = { ...p, leverage, squeezes, closed, trigger: Math.min(p.trigger, 2) }, k = this.test(t, hand, job);
        if (k.verdict === 'fail') continue;
        const score = (k.verdict === 'tiring' ? 1000 * k.load + 1000 : 0) + (closed < 51 ? 30 : 0) + (k.r.open > 89 ? 50 : 0) + squeezes + leverage + k.load;
        if (score < low) { low = score; best = t; }
      }
      return best;
    },

    // The smallest single change that helps, in words.
    advice(p, hand, job) {
      const now = this.test(p, hand, job).verdict;
      if (now === 'works') return '';
      const fields = [['closed', range(35, 75, 1), v => `Make the closed width ${v} mm instead of ${p.closed} mm.`]];
      if (p.kind !== 'power') fields.push(['leverage', range(1, D.maxLeverage(p.kind), 0.1), v => `Change the leverage to ${v} times.`]);
      if (p.kind === 'ratchet') fields.push(['squeezes', [2, 3, 4, 5, 6], v => `Split it into ${v} squeezes.`]);
      for (const goal of now === 'fail' ? ['works', 'tiring'] : ['works']) {
        for (const [f, values, say] of fields) {
          const v = values.filter(v => this.test({ ...p, [f]: v }, hand, job).verdict === goal).sort((a, b) => Math.abs(a - p[f]) - Math.abs(b - p[f]))[0];
          if (v !== undefined) return say(v) + (goal === 'tiring' ? ' It would then work, but still be tiring.' : '');
        }
      }
      const rank = t => t ? { works: 2, tiring: 1, fail: 0 }[this.test(t, hand, job).verdict] : 0;
      if (rank(this.fit(p, hand, job)) > (now === 'tiring' ? 1 : 0)) return 'No single change fixes it, but "Fit it to this hand" can.';
      for (const goal of now === 'fail' ? [2, 1] : [2]) for (const kind of ['long', 'ratchet', 'two', 'power'])
        if (kind !== p.kind && rank(this.fit(D.fresh(kind), hand, job)) === goal) return `No size of this handle ${now === 'fail' ? 'works' : 'is easier'} for this hand. Try a ${D.KINDS[kind].label.toLowerCase()} one.`;
      return now === 'fail' ? 'None of these prototypes works for this hand. Lower the force the job needs.' : 'Use it less often, or lower the force the job needs.';
    },
  };
}
