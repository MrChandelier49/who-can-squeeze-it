// Turns a prototype into solid parts for a 3D printer and writes them as one STL file, in millimetres.
// Each part is a formula for "how far is this point from the surface", which is then wrapped in triangles.
// That always gives a closed solid, which is what slicing software needs.
{
  const TAU = Math.PI * 2, D = globalThis.Design;
  const DEEP = 18, R = 8, HOLE = 4.3, PIN = 3.9;
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

  // Formulas
  const slab = (d2, z, z0, z1, round) => { // a flat outline given depth, with rounded edges
    const a = d2 + round, b = Math.abs(z - (z0 + z1) / 2) - (z1 - z0) / 2 + round;
    return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - round;
  };
  const tube = (r, z0, z1, x = 0, y = 0) => (px, py, z) => slab(Math.hypot(px - x, py - y) - r, z, z0, z1, 0.4);
  function trail(points) { // distance to a bent line, and how far along it the nearest point is
    const segs = points.slice(1).map((b, i) => { const a = points[i]; return [a[0], a[1], b[0] - a[0], b[1] - a[1], (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2]; });
    return (x, y) => {
      let best = Infinity, px = 0;
      for (const [ax, ay, dx, dy, l] of segs) {
        const t = clamp(((x - ax) * dx + (y - ay) * dy) / l, 0, 1), d = Math.hypot(x - ax - t * dx, y - ay - t * dy);
        if (d < best) { best = d; px = ax + t * dx; }
      }
      return [best, px];
    };
  }
  function polygon(pts) {
    return (x, y) => {
      let d = Infinity, inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [ax, ay] = pts[j], [bx, by] = pts[i], dx = bx - ax, dy = by - ay;
        const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
        d = Math.min(d, Math.hypot(x - ax - t * dx, y - ay - t * dy));
        if ((ay > y) !== (by > y) && x < dx * (y - ay) / dy + ax) inside = !inside;
      }
      return inside ? -d : d;
    };
  }

  // One half of a hinged tool: a handle, its arm, the hinge and the opposite jaw. The other half is the
  // same part turned over, so the file holds two copies.
  function half(p) {
    const arm = D.TRAVEL_ARM * Math.min(p.leverage, 3), y = p.closed / 2 - R;
    const from = Math.max(20, arm - p.length / 2), end = arm + p.length / 2;
    const line = trail([[0, 0], [13, 8.6], [from, y], [end - R, y]]);
    const jaw = polygon([[0, -0.1], [-46, -0.1], [-46, -3], [-22, -9], [-8, -10.5], [0, -9]]);
    const groove = x => p.soft && x > from + 8 && x < end - 14 ? 0.5 - 0.5 * Math.cos((x - from - 8) / 7 * TAU) : 0;
    return {
      box: [[-49, -15, -1], [end + 4, Math.max(y, 8.6) + R + 4, DEEP + 1]],
      at(x, py, z) {
        const [d, near] = line(x, py);
        const wide = near < from ? 6.5 + 1.5 * clamp((near - 13) / (from - 13), 0, 1) : R - 0.8 * groove(near);
        let v = slab(d - wide, z, 0, DEEP, near < 14 ? 1 : 4);
        v = Math.min(v, slab(jaw(x, py), z, 0, DEEP, 0.3));
        const r = Math.hypot(x, py);
        v = Math.max(v, Math.min(13.2 - r, z - (DEEP / 2 - 0.2)));      // leave room for the other half
        v = Math.min(v, slab(r - 12, z, 0, DEEP / 2 - 0.2, 0.4));       // hinge
        return Math.max(v, HOLE - r);
      },
    };
  }
  const pin = long => {
    const head = tube(8, 0, 3), rod = tube(PIN, 0, 3 + long);
    return { box: [[-10, -10, -1], [10, 10, long + 5]], at: (x, y, z) => Math.min(head(x, y, z), rod(x, y, z)) };
  };
  const cap = () => { const out = tube(8, 0, 4); return { box: [[-10, -10, -1], [10, 10, 6]], at: (x, y, z) => Math.max(out(x, y, z), 4.1 - Math.hypot(x, y)) }; };

  // One side of the powered handle, cut down the middle so that it prints flat. The trigger is fixed where it rests.
  function side(p, mirror) {
    const long = Math.min(p.length, 130), front = 18, mid = front + p.closed - 15, top = -12;
    const body = trail([[-6, 0], [mid + 6, 0]]), nose = trail([[-46, 0], [0, 0]]), grip = trail([[mid, top], [mid, top - long]]);
    const pack = polygon([[mid - 24, top - long], [mid + 26, top - long], [mid + 26, top - long - 20], [mid - 24, top - long - 20]]);
    const trig = polygon([[front - 10, -10], [front + 4, -10], [front + 2, -32], [front + 4, -48], [front - 5, -52], [front - 7, -34]]);
    const pegs = [[mid, -4], [mid, top - long - 10]];
    const round = (d2, z, r) => Math.hypot(Math.max(d2 + r, 0), z) - r; // a rod with round sides
    const f = (x, y, z) => {
      let v = round(body(x, y)[0] - 19, z, 19);
      v = Math.min(v, round(nose(x, y)[0] - 7, z, 7));
      const [g] = grip(x, y), groove = p.soft && y < top - 14 && y > top - long + 8 ? 0.4 - 0.4 * Math.cos((y - top) / 7 * TAU) : 0;
      v = Math.min(v, round(g - 15 + groove, z / 0.85, 15));
      v = Math.min(v, slab(pack(x, y), z, -20, 20, 2), slab(trig(x, y), z, -6, 6, 1.5));
      v = Math.max(v, -z);
      for (const [a, b] of pegs) v = Math.max(v, -Math.max(Math.hypot(x - a, y - b) - 3.2, z - 8)); // peg holes
      return v;
    };
    const box = [[-55, top - long - 23, -1], [mid + 29, 21, 22]];
    if (!mirror) return { box, at: f };
    return { box: [[-box[1][0], box[0][1], -1], [-box[0][0], box[1][1], 22]], at: (x, y, z) => f(-x, y, z) };
  }
  const peg = () => { const f = tube(2.9, 0, 15); return { box: [[-5, -5, -1], [5, 5, 17]], at: f }; };

  // Marching tetrahedra on a 1 mm grid: every small cube is cut into six, the same way each time, so nothing leaks.
  const TETS = [[0, 1, 3, 7], [0, 1, 5, 7], [0, 2, 3, 7], [0, 2, 6, 7], [0, 4, 5, 7], [0, 4, 6, 7]];
  function wrap({ box, at }, step = 1) {
    const [lo, hi] = box.map(b => b.map(v => Math.floor(v / step) * step)), n = lo.map((v, i) => Math.ceil((hi[i] - v) / step) + 2);
    const values = new Float32Array(n[0] * n[1] * n[2]), id = (i, j, k) => i + n[0] * (j + n[1] * k);
    // Half a step off the grid, so flat faces do not land exactly on it.
    const pos = (i, a) => lo[a] + (i - 0.37) * step;
    for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) {
      const v = at(pos(i, 0), pos(j, 1), pos(k, 2));
      values[id(i, j, k)] = Math.abs(v) < 0.02 ? (v < 0 ? -0.02 : 0.02) : v;
    }
    const out = [], c = new Float64Array(8), P = Array.from({ length: 8 }, () => [0, 0, 0]);
    const cut = (a, b) => {
      if (a > b) [a, b] = [b, a]; // always the same way round, so neighbours agree to the last digit
      const t = c[a] / (c[a] - c[b]);
      return [0, 1, 2].map(q => P[a][q] + (P[b][q] - P[a][q]) * t);
    };
    const face = (a, b, d, inner) => {
      const u = [0, 1, 2].map(q => b[q] - a[q]), v = [0, 1, 2].map(q => d[q] - a[q]);
      const m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const away = m[0] * (a[0] - inner[0]) + m[1] * (a[1] - inner[1]) + m[2] * (a[2] - inner[2]);
      if (away >= 0) out.push(...a, ...b, ...d); else out.push(...a, ...d, ...b);
    };
    for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
      let inside = 0;
      for (let q = 0; q < 8; q++) { c[q] = values[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (c[q] < 0) inside++; }
      if (!inside || inside === 8) continue;
      for (let q = 0; q < 8; q++) { P[q][0] = pos(i + (q & 1), 0); P[q][1] = pos(j + (q >> 1 & 1), 1); P[q][2] = pos(k + (q >> 2), 2); }
      for (const t of TETS) {
        const a = t.filter(q => c[q] < 0), b = t.filter(q => c[q] >= 0);
        if (!a.length || !b.length) continue;
        if (a.length === 1) face(cut(a[0], b[0]), cut(a[0], b[1]), cut(a[0], b[2]), P[a[0]]);
        else if (a.length === 3) {
          const o = P[b[0]], m = [cut(a[0], b[0]), cut(a[1], b[0]), cut(a[2], b[0])], mirrored = m[0].map((v, q) => 2 * v - o[q]);
          face(...m, mirrored);
        } else {
          const w = cut(a[0], b[0]), x = cut(a[0], b[1]), y = cut(a[1], b[1]), z = cut(a[1], b[0]);
          const inner = P[a[0]].map((v, q) => (v + P[a[1]][q]) / 2);
          face(w, x, y, inner); face(w, y, z, inner);
        }
      }
    }
    return Float32Array.from(out);
  }

  // Put the parts next to each other, flat on the bed.
  function lay(meshes) {
    const total = meshes.reduce((s, m) => s + m.length, 0), out = new Float32Array(total);
    let o = 0, y = 0, x = 0, row = 0, wide = 0;
    meshes.forEach(m => {
      const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < m.length; i++) { const a = i % 3; if (m[i] < lo[a]) lo[a] = m[i]; if (m[i] > hi[a]) hi[a] = m[i]; }
      const w = hi[0] - lo[0], h = hi[1] - lo[1];
      if (x && (w > 60 || x + w > wide)) { y += row + 6; x = 0; row = 0; }
      for (let i = 0; i < m.length; i += 3) { out[o++] = m[i] - lo[0] + x; out[o++] = m[i + 1] - lo[1] + y; out[o++] = m[i + 2] - lo[2]; }
      x += w + 6; row = Math.max(row, h); wide = Math.max(wide, w);
    });
    return { mesh: out, size: [Math.ceil(Math.max(wide, x - 6)), Math.ceil(y + row)] };
  }
  function stl(mesh) {
    const count = mesh.length / 9, buffer = new ArrayBuffer(84 + count * 50), view = new DataView(buffer);
    new Uint8Array(buffer).set(new TextEncoder().encode('Who can squeeze it, size model, millimetres'));
    view.setUint32(80, count, true);
    for (let i = 0; i < count; i++) {
      const a = mesh.subarray(i * 9, i * 9 + 9), at = 84 + i * 50;
      const u = [a[3] - a[0], a[4] - a[1], a[5] - a[2]], v = [a[6] - a[0], a[7] - a[1], a[8] - a[2]];
      const m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...m) || 1;
      m.forEach((q, k) => view.setFloat32(at + k * 4, q / l, true));
      for (let k = 0; k < 9; k++) view.setFloat32(at + 12 + k * 4, a[k], true);
    }
    return buffer;
  }

  globalThis.Print = {
    half, wrap, stl, DEEP,
    // which: 'all', 'a' or 'b' for one large piece, or 'small' for the pins.
    parts(p, which = 'all') {
      const power = p.kind === 'power', big = power ? [side(p, false), side(p, true)] : [half(p), half(p)];
      const small = power ? [peg(), peg()] : [pin(DEEP + 4.6), cap()];
      return { all: [...big, ...small], a: [big[0]], b: [big[1]], small }[which];
    },
    make(p, which) {
      const step = p.kind === 'power' && which !== 'small' ? 1.4 : 1;
      let first;
      const { mesh, size } = lay(this.parts(p, which).map((part, i) => {
        // The two halves of a lever are the same, so the second one is a copy.
        const m = i === 1 && which === 'all' && p.kind !== 'power' ? first : wrap(part, i > 1 ? 1 : step);
        first ||= m;
        return m;
      }));
      return { data: stl(mesh), size };
    },
    // Bed size in millimetres without building the file.
    bed(p, which = 'all') {
      const boxes = this.parts(p, which === 'all' ? 'a' : which).map(q => q.box), [lo, hi] = boxes[0];
      const w = hi[0] - lo[0] - 5, h = hi[1] - lo[1] - 3;
      return which === 'all' ? [Math.ceil(w), Math.ceil(2 * h + 28)] : which === 'small' ? [40, 20] : [Math.ceil(w), Math.ceil(h)];
    },
  };
}
