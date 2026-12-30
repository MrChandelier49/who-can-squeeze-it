const test = require('node:test'), assert = require('node:assert');
require('../model.js'); require('../shared.js');

test('a share from a survey is never shown as exactly none or all', () => {
  assert.equal(App.percent(0), 'under 1%');
  assert.equal(App.percent(0.009), 'under 1%');
  assert.equal(App.percent(0.01), '1%');
  assert.equal(App.percent(0.5), '50%');
  assert.equal(App.percent(0.99), '99%');
  assert.equal(App.percent(1), 'over 99%');
});
