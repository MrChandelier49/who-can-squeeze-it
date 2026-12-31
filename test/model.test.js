const test = require('node:test');
const assert = require('node:assert/strict');
require('../model.js');
require('../data.js');
const { Model, GRIP } = globalThis;
const near = (a, b, d = 1e-9) => assert.ok(Math.abs(a - b) <= d, `${a} is not near ${b}`);
const ramp = Array.from({ length: 101 }, (_, k) => k / 100);
const step = Array.from({ length: 101 }, (_, k) => (k > 50 ? 1 : 0));

test('units convert both ways', () => {
  near(Model.fromKg(42, 'N'), 411.8793, 1e-3);
  for (const u of ['kg', 'N', 'lb']) near(Model.toKg(Model.fromKg(30, u), u), 30);
});
test('leverage lowers the grip needed and effort raises it', () => {
  near(Model.gripNeeded(30, 2, 1), 15);
  near(Model.gripNeeded(30, 1, 0.5), 60);
});
test('groups are blended by how many people they stand for', () => {
  const g = [{ weight: 1, below: ramp }, { weight: 3, below: step }];
  near(Model.shareBelow(g, 40), 0.1);
  near(Model.shareBelow([g[0]], 40.5), 0.405);
  near(Model.shareBelow([g[0]], 500), 1);
});
test('forceFor finds the largest force inside the limit', () => {
  assert.equal(Model.forceFor([{ weight: 1, below: ramp }], 0.05), 5);
});
test('survey figures are complete and sensible', () => {
  assert.equal(GRIP.groups.length, 14);
  for (const g of GRIP.groups) {
    assert.equal(g.below.length, 101);
    assert.equal(g.below[0], 0);
    assert.ok(g.people > 100 && g.below[100] >= 0.999);
    for (let k = 1; k <= 100; k++) assert.ok(g.below[k] >= g.below[k - 1]);
  }
  const women = Model.pick(GRIP, 'women', 20, 80), men = Model.pick(GRIP, 'men', 20, 80);
  assert.ok(Model.shareBelow(women, 30) > Model.shareBelow(men, 30));
  assert.ok(Model.shareBelow(Model.pick(GRIP, 'women', 80, 80), 20) > Model.shareBelow(Model.pick(GRIP, 'women', 20, 29), 20));
});

test('our middle values are close to a study of surgeons', () => {
  const middle = (sex, from, to) => { const g = Model.pick(GRIP, sex, from, to); let k = 0; while (Model.shareBelow(g, k) < 0.5) k += 0.1; return k; };
  // 220 surgeons aged 20 to 70, middle value 28.5 and 41.1 kg. Theirs averages three tries and ours takes the best, so ours is higher.
  assert.ok(Math.abs(middle('women', 20, 60) - 28.5) < 2);
  assert.ok(Math.abs(middle('men', 20, 60) - 41.1) < 8);
});
