const test = require('node:test');
const assert = require('node:assert/strict');
require('../model.js'); require('../design.js'); require('../print.js');
const { Design, Print } = globalThis;

// Every edge of a closed solid is shared by two triangles that run along it in opposite directions.
function check(mesh) {
  const edges = new Map(), name = i => `${mesh[i]},${mesh[i + 1]},${mesh[i + 2]}`;
  let volume = 0;
  for (let t = 0; t < mesh.length; t += 9) {
    const n = [name(t), name(t + 3), name(t + 6)];
    for (let i = 0; i < 3; i++) {
      const a = n[i], b = n[(i + 1) % 3], back = `${b}|${a}`;
      if (edges.has(back)) { const c = edges.get(back) - 1; if (c) edges.set(back, c); else edges.delete(back); } else edges.set(`${a}|${b}`, (edges.get(`${a}|${b}`) || 0) + 1);
    }
    const [a, b, c, d, e, f, g, h, i] = mesh.subarray(t, t + 9);
    volume += (a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g)) / 6;
  }
  return { open: edges.size, volume };
}
test('every part is a closed solid', () => {
  for (const kind of ['plain', 'power']) for (const which of ['a', 'b', 'small']) for (const part of Print.parts(Design.fresh(kind), which)) {
    const { open, volume } = check(Print.wrap(part, 2));
    assert.equal(open, 0, `${kind} ${which}`); assert.ok(volume > 100);
  }
});
test('two halves put together have the closed width that was asked for', () => {
  for (const closed of [35, 52, 75]) {
    const p = { ...Design.fresh('plain'), closed, soft: false }, m = Print.wrap(Print.half(p));
    let top = 0;
    for (let i = 0; i < m.length; i += 3) if (m[i] > 40 && m[i] < 80) top = Math.max(top, m[i + 1]);
    assert.ok(Math.abs(top * 2 - closed) < 0.2, `${closed} came out as ${top * 2}`);
  }
});
test('halves do not overlap at any angle', () => {
  const at = Print.half({ ...Design.fresh('plain'), closed: 35 }).at;
  for (const deg of [0, 10, 25, 50]) {
    const a = deg * Math.PI / 180;
    for (let x = -45; x < 110; x += 2) for (let y = -50; y < 30; y += 2) for (let z = 1; z < Print.DEEP; z += 2) {
      // Turn the point back into the second half's own position: open it, then turn it over.
      const bx = x * Math.cos(a) - y * Math.sin(a), by = x * Math.sin(a) + y * Math.cos(a);
      assert.ok(at(x, y, z) > -0.05 || at(bx, -by, Print.DEEP - z) > -0.05, `${deg} degrees at ${x}, ${y}, ${z}`);
    }
  }
});
test('the file is a valid binary STL that fits its stated bed', () => {
  const p = Design.fresh('plain'), { data, size } = Print.make(p, 'all'), bed = Print.bed(p, 'all');
  assert.equal(data.byteLength, 84 + 50 * new DataView(data).getUint32(80, true));
  assert.ok(size[0] <= bed[0] && size[1] <= bed[1]);
});
