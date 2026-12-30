const test = require('node:test');
const assert = require('node:assert/strict');
require('../model.js'); require('../data.js'); require('../design.js'); require('../hand.js');
const { GRIP, Design, Hand } = globalThis;
const job = { kg: 25, travel: 15, pace: 10, wrist: 1 };
const strong = { ...Hand.typical(GRIP, 'men', 30, 'healthy') };
const states = k => k.steps.map(s => s.state).join(' ');

test('a strong hand works a long lever', () => {
  const k = Hand.test(Design.fresh('long'), strong, job);
  assert.equal(k.verdict, 'works'); assert.equal(states(k), 'pass pass pass pass'); assert.equal(k.stall, 1);
});
test('each step can fail by itself', () => {
  const p = Design.fresh('long');
  assert.equal(states(Hand.test(p, { ...strong, reach: 60 }, job)), 'fail skip skip skip');
  assert.equal(states(Hand.test(p, { ...strong, grip: 3 }, job)), 'pass fail skip skip');
  assert.equal(states(Hand.test(p, { ...strong, bend: 0.3 }, job)), 'pass pass fail skip');
  assert.equal(states(Hand.test(p, { ...strong, grip: 18 }, { ...job, pace: 240 })), 'pass pass pass tired');
});
test('a stiff hand stops partway, where its fingers stop bending', () => {
  const p = Design.fresh('plain'), h = { ...strong, bend: 0.4 }, k = Hand.test(p, h, job);
  const mm = k.r.open - k.r.travel * k.stall;
  assert.ok(mm >= Hand.narrowest(0.4, h.length) && mm - Hand.narrowest(0.4, h.length) < 1);
});
test('finger bend matches the spoon handle study', () => {
  assert.ok(Math.abs(Hand.narrowest(0.52, 173) - 44.5) < 0.01);
  assert.equal(Hand.narrowest(1, 173), 0);
});
test('a two-handed handle needs the other hand', () => {
  assert.equal(Hand.test(Design.fresh('two'), { ...strong, second: false }, job).steps[0].state, 'fail');
});
test('weaker, stiffer or more tired hands never do better', () => {
  const rank = { fail: 0, tiring: 1, works: 2 };
  for (const kind of Object.keys(Design.KINDS)) for (const c of Object.keys(Hand.CONDITIONS)) {
    const h = Hand.typical(GRIP, 'women', 50, c), p = Design.fresh(kind), base = rank[Hand.test(p, h, job).verdict];
    for (const worse of [{ grip: h.grip / 2 }, { bend: h.bend / 2 }, { stamina: h.stamina / 2 }, { reach: h.reach / 2 }, { glove: h.glove / 2 }])
      assert.ok(rank[Hand.test(p, { ...h, ...worse }, job).verdict] <= base, `${kind} ${c} ${Object.keys(worse)}`);
  }
});
test('advice and fitting give a handle that does better', () => {
  const h = Hand.typical(GRIP, 'women', 70, 'arthritis'), p = Design.fresh('ratchet');
  assert.equal(Hand.test(p, h, job).verdict, 'fail');
  assert.notEqual(Hand.test(Hand.fit(p, h, job), h, job).verdict, 'fail');
  const lever = +Hand.advice(p, h, job).match(/leverage to ([\d.]+)/)[1];
  assert.notEqual(Hand.test({ ...p, leverage: lever }, h, job).verdict, 'fail');
  assert.equal(Hand.fit(Design.fresh('plain'), h, job), null);
  assert.equal(Hand.advice(Design.fresh('long'), strong, job), '');
});
