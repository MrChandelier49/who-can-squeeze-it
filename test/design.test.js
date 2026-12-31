const test = require('node:test');
const assert = require('node:assert/strict');
require('../model.js'); require('../data.js'); require('../design.js');
const { Model, GRIP, Design } = globalThis;
const near = (a, b, d = 1e-6) => assert.ok(Math.abs(a - b) <= d, `${a} is not near ${b}`);
const user = { hand: 180, strength: 1, glove: 1, wrist: 1, pace: 0, seconds: 2, reach: 100 };
const job = { kg: 25, travel: 15 };
const women = Model.pick(GRIP, 'women', 20, 80);
const run = (p, u = {}, j = job) => Design.evaluate(p, { ...user, ...u }, j, women);

test('grip is best at the best width and matches the stapler study', () => {
  near(Design.spanFactor(50, 50), 1);
  near(Design.spanFactor(110, 53), 148 / 266, 0.01);
  assert.ok(Design.spanFactor(40, 50) < 1 && Design.spanFactor(90, 50) < Design.spanFactor(70, 50));
  near(Design.spanFactor(500, 50), 0.22); near(Design.spanFactor(0, 60), 0.46);
});
test('two hands match the published points', () => {
  near(Design.twoHandFactor(38), 1.61);
  near(Design.twoHandFactor(76) / 1.61, 0.80);
  near(Design.twoHandFactor(165) / 1.61, 0.27);
});
test('pace follows the published equation', () => {
  near(Design.effort(450, 1, 2), 0.283, 0.001);
  assert.equal(Design.effort(0, 1, 2), 1);
  assert.ok(Design.effort(60, 3, 2) < Design.effort(60, 1, 2));
});
test('leverage saves force but opens the handle wider', () => {
  const a = run(Design.fresh('plain')), b = run({ ...Design.fresh('plain'), leverage: 2 });
  near(b.force, a.force / 2); near(b.travel, a.travel * 2);
});
test('a ratchet shares the travel between squeezes', () => {
  near(run({ ...Design.fresh('ratchet'), leverage: 3, squeezes: 3 }).travel, 15);
});
test('weaker hands, gloves and bent wrists never help', () => {
  const p = Design.fresh('long'), base = run(p).needed;
  for (const u of [{ strength: 0.33 }, { glove: 0.5 }, { wrist: 0.71 }, { pace: 60 }]) assert.ok(run(p, u).needed > base);
});
test('hands that cannot open wide enough, or only one hand, rule a handle out', () => {
  assert.equal(run(Design.fresh('long'), { reach: 60 }).out, 1);
  assert.equal(run(Design.fresh('two'), { oneHand: true }).blocked.length, 1);
});
test('one person mode ignores the group strength setting', () => {
  const r = run(Design.fresh('plain'), { person: true, grip: 50, strength: 0.1 });
  near(r.load, r.needed / 50); assert.equal(r.out, 0);
});
test('fit never makes a handle worse', () => {
  for (const kind of Object.keys(Design.KINDS)) for (const u of [{}, { strength: 0.33 }, { reach: 60 }, { pace: 60, hand: 200 }]) {
    const p = Design.fresh(kind), full = { ...user, ...u };
    assert.ok(run(Design.fit(p, full, job, women), u).out <= run(p, u).out + 0.006, kind + JSON.stringify(u));
  }
});

test('the share of each group adds back up to the whole', () => {
  const p = Design.fresh('plain'), groups = GRIP.groups, r = Design.evaluate(p, user, job, groups);
  const rows = Design.whoIsOut(p, user, job, groups), all = groups.reduce((n, g) => n + g.weight, 0);
  assert.equal(rows.length, 14);
  assert.ok(Math.abs(rows.reduce((n, x) => n + x.share * x.weight, 0) / all - r.out) < 1e-9);
  assert.ok(Math.abs(rows.reduce((n, x) => n + x.part, 0) - 1) < 1e-9);
});

test('changes are ranked, and each one really gives the share it promises', () => {
  const who = { ...user, glove: 0.5, wrist: 0.71, pace: 60 };
  for (const kind of Object.keys(Design.KINDS)) {
    const p = Design.fresh(kind), now = Design.evaluate(p, who, job, women), list = Design.changes(p, who, job, women);
    list.forEach((c, i) => {
      const r = Design.evaluate({ ...(c.set.add || p), ...c.set.p }, { ...who, ...c.set.user }, { ...job, kg: c.set.kg || job.kg }, women);
      near(r.out, c.out); near(now.out - r.out, c.gain);
      assert.ok(c.gain >= 0.01 && !r.blocked.length && (!i || c.gain <= list[i - 1].gain));
    });
  }
});
test('no change is offered when nobody is left out', () => {
  assert.equal(Design.changes(Design.fresh('power'), user, { kg: 1, travel: 10 }, women).length, 0);
});
test('a cut in force of a quarter is worth what the survey says', () => {
  // Plain lever at its best width would need 25 kg, then 19 kg (18.75 rounded to the slider's half steps).
  const c = Design.changes(Design.fresh('plain'), user, job, women).find(x => x.set.kg);
  assert.equal(c.set.kg, 19);
});
test('the 10% range sits around the estimate', () => {
  const r = run(Design.fresh('plain')), [low, high] = Design.range(r, women);
  near(low, Model.shareBelow(women, r.needed * 0.9)); near(high, Model.shareBelow(women, r.needed * 1.1));
  assert.ok(low < r.out && r.out < high);
  assert.deepEqual(Design.range(run(Design.fresh('plain'), { reach: 50 }), women), [1, 1]);
});
