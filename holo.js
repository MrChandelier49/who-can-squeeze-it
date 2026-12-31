// Draws a prototype as a hologram you can spin, tilt, zoom and squeeze. All sizes are in millimetres.
// Needs three.js. Without WebGL, Holo.works is false and the designer shows its flat drawing instead.
{
  const T = globalThis.THREE;
  const COOL = 0x8fc3d6, WARM = 0xff4b45, SKIN = 0xf3f6f7, STAGE = 0x11181c;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const works = (() => {
    try { const c = document.createElement('canvas'); return !!(T && (c.getContext('webgl2') || c.getContext('webgl'))); } catch { return false; }
  })();
  globalThis.Holo = { works, stage: () => null, thumb: () => {} };

  if (works) {
    const time = { value: 0 }, glow = { transparent: true, depthWrite: false, blending: T.AdditiveBlending };
    const skin = color => new T.ShaderMaterial({
      ...glow, uniforms: { time, color: { value: new T.Color(color) } },
      vertexShader: `varying vec3 n, v; varying float h;
        void main() { vec4 w = modelMatrix * vec4(position, 1.), m = viewMatrix * w; h = w.y; n = normalMatrix * normal; v = -m.xyz; gl_Position = projectionMatrix * m; }`,
      fragmentShader: `uniform float time; uniform vec3 color; varying vec3 n, v; varying float h;
        void main() {
          float rim = pow(1. - abs(dot(normalize(n), normalize(v))), 1.7);
          float top = max(normalize(n).y, 0.);
          float lines = .8 + .2 * sin(h * 2.6 - time * 2.);
          float sweep = smoothstep(.94, 1., sin(h * .02 - time * .9));
          gl_FragColor = vec4(color * (.13 + rim * .8 + top * .16 + sweep * .12) * lines, 1.);
        }`,
    });
    const paint = Object.fromEntries([['cool', COOL], ['warm', WARM], ['hand', SKIN]].map(([k, c]) =>
      [k, { skin: skin(c), edge: new T.LineBasicMaterial({ ...glow, color: c, opacity: 0.4 }) }]));
    const block = new T.MeshBasicMaterial({ colorWrite: false, transparent: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    const ink = new T.LineBasicMaterial({ color: 0xffffff });
    const floorSkin = new T.ShaderMaterial({
      ...glow, side: T.DoubleSide, uniforms: { size: { value: 1 }, color: { value: new T.Color(COOL) } },
      vertexShader: 'varying vec2 p; void main() { p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float size; uniform vec3 color; varying vec2 p;
        void main() {
          float d = length(p) / size;
          vec2 g = abs(fract(p / 10. - .5) - .5) / fwidth(p / 10.);
          float grid = (1. - min(min(g.x, g.y), 1.)) * (1. - smoothstep(.2, .92, d)) * .3;
          float ring = 1. - smoothstep(0., 2.5, abs(d - .95) / fwidth(d));
          float inner = 1. - smoothstep(0., 1.5, abs(d - .89) / fwidth(d));
          gl_FragColor = vec4(color * (grid + ring * .75 + inner * .3 + (1. - smoothstep(0., 1., d)) * .1), 1.);
        }`,
    });
    const beamSkin = new T.ShaderMaterial({
      ...glow, side: T.DoubleSide, uniforms: { color: { value: new T.Color(COOL) } },
      vertexShader: 'varying float u; void main() { u = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform vec3 color; varying float u; void main() { gl_FragColor = vec4(color * pow(1. - u, 2.5) * .05, 1.); }',
    });

    // Shapes
    const solid = (geo, tint, edges = true) => {
      const g = new T.Group();
      const skinned = new T.Mesh(geo, paint[tint].skin);
      g.add(skinned);
      // The hand hides its own far side, but the tool still shows through it.
      if (tint === 'hand') { const hide = new T.Mesh(geo, block); hide.renderOrder = 1; skinned.renderOrder = 2; g.add(hide); }
      if (edges) g.add(new T.LineSegments(new T.EdgesGeometry(geo, 28), paint[tint].edge));
      return g;
    };
    const plate = (points, depth) => {
      const s = new T.Shape(points.map(p => new T.Vector2(...p)));
      const g = new T.ExtrudeGeometry(s, { depth: depth - 2, bevelThickness: 1, bevelSize: 1, bevelSegments: 2 });
      return g.translate(0, 0, 1 - depth / 2);
    };
    const pin = (r, depth) => new T.CylinderGeometry(r, r, depth, 36).rotateX(Math.PI / 2);
    const tube = (points, r) => new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(p[0], p[1], p[2] || 0))), 32, r, 14);
    // A handle lying along x, from 0 to length, with a swell for the palm and a flared end.
    function grip(length, radius, tint, soft) {
      const at = t => radius * (0.86 + 0.14 * Math.sin(Math.PI * clamp(t * 1.15, 0, 1)) + 0.22 * clamp((t - 0.9) * 12, 0, 1) ** 2);
      const line = [new T.Vector2(0.01, 0)];
      for (let i = 0; i <= 40; i++) line.push(new T.Vector2(at(i / 40), i / 40 * length));
      line.push(new T.Vector2(0.01, length + radius * 0.4));
      const g = new T.Group();
      g.add(solid(new T.LatheGeometry(line, 28).rotateZ(-Math.PI / 2), tint, false));
      if (soft) for (let x = 12; x < length * 0.88; x += 7)
        g.add(solid(new T.TorusGeometry(at(x / length) + 0.3, 1, 6, 28).rotateY(Math.PI / 2).translate(x, 0, 0), tint, false));
      return g;
    }
    const jaw = side => plate([[2, 0], [2, 8 * side], [-12, 10 * side], [-38, 7 * side], [-64, 2.5 * side], [-64, 0.3 * side]], 11);
    const gear = () => {
      const pts = [];
      for (let i = 0; i < 18; i++) for (const [r, a] of [[14, 0], [18, 0.25], [18, 0.5], [14, 0.6]])
        pts.push([r * Math.cos((i + a) / 18 * 2 * Math.PI), r * Math.sin((i + a) / 18 * 2 * Math.PI)]);
      return plate(pts, 5);
    };

    // Where the handle and jaws are, v of the way through one full use.
    function cycle(v, squeezes) {
      if (squeezes === 1) return { hand: v, jaw: v };
      const c = v * squeezes, i = Math.max(Math.ceil(c) - 1, 0), f = c - i, last = i === squeezes - 1;
      const pull = last ? 1 : 0.7;
      return { hand: f <= pull ? f / pull : 1 - (f - pull) / (1 - pull), jaw: (i + Math.min(f / pull, 1)) / squeezes };
    }

    function build(p, r) {
      const root = new T.Group(), spots = [];
      const spot = (parent, x, y, text, z = 0) => { const o = new T.Object3D(); o.position.set(x, y, z); parent.add(o); spots.push({ o, text }); return o; };
      const gauge = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]), ink);
      gauge.frustumCulled = false;
      root.add(gauge);
      const span = spot(root, 0, 0, '');
      const measure = (x1, y1, x2, y2, z, width) => {
        const a = gauge.geometry.attributes.position;
        a.setXYZ(0, x1, y1, z); a.setXYZ(1, x2, y2, z); a.needsUpdate = true;
        span.position.set((x1 + x2) / 2, (y1 + y2) / 2, z);
        spots[0].text = `${Math.round(width)} mm`;
      };
      let pose;

      if (p.kind === 'power') {
        const long = Math.min(p.length, 130), front = 18, back = front + p.closed, mid = back - 15;
        root.add(solid(new T.CylinderGeometry(19, 19, mid + 34, 40).rotateZ(Math.PI / 2).translate((mid + 34) / 2 - 12, 0, 0), 'cool'));
        root.add(solid(new T.CylinderGeometry(17, 9, 16, 40).rotateZ(Math.PI / 2).translate(-20, 0, 0), 'cool'));
        root.add(solid(new T.CylinderGeometry(6, 6, 40, 24).rotateZ(Math.PI / 2).translate(-48, 0, 0), 'cool'));
        for (let i = 0; i < 4; i++) root.add(solid(new T.TorusGeometry(19.3, 1, 6, 40).rotateY(Math.PI / 2).translate(mid + 2 + i * 5, 0, 0), 'cool', false));
        const handle = grip(long, 15, 'cool', p.soft);
        handle.rotation.z = -Math.PI / 2; handle.position.set(mid, -12, 0); handle.scale.z = 0.85;
        root.add(handle);
        root.add(solid(plate([[-24, 0], [26, 0], [26, -20], [-24, -20]], 40).translate(mid, -14 - long, 0), 'cool'));
        const trigger = solid(plate([[0, 0], [12, 0], [11, -14], [12, -30], [5, -34], [3, -18]], 10), 'warm');
        trigger.position.y = -17; root.add(trigger);
        const top = solid(jaw(1), 'warm'), low = solid(jaw(-1), 'cool');
        top.position.x = low.position.x = -68; root.add(top, low);
        spot(trigger, 2, -30, 'Trigger'); spot(root, mid, -22 - long, 'Battery'); spot(root, mid + 10, 20, 'Motor');
        pose = v => {
          trigger.position.x = front - 10 * (1 - v); top.rotation.z = -0.28 * (1 - v);
          measure(trigger.position.x + 1, -36, back, -36, 16, p.closed + 10 * (1 - v));
          // One hand around the grip, turned on its side, with the first finger on the trigger.
          return [{ x: back, y: -68, turn: -Math.PI / 2, widths: [p.closed + 10 * (1 - v), 30, 30, 30] }];
        };
      } else {
        const two = p.kind === 'two', arm = 50 * Math.min(p.leverage, 3), R = 8, gap = p.closed - 2 * R;
        const from = Math.max(16, arm - p.length / 2), long = arm + p.length / 2 - from;
        const swing = Math.asin(Math.min(r.travel / arm, 0.95));
        const half = (side, tint) => {
          const g = new T.Group(), y = side * gap / 2;
          g.add(solid(tube([[0, 0], [from * 0.35, y * 0.55], [from * 0.8, y], [from + 6, y]], 5), tint, false));
          const h = grip(long, R, tint, p.soft); h.position.set(from, y, 0); g.add(h);
          if (two) g.add(solid(new T.CylinderGeometry(13, 13, 3, 36).rotateZ(Math.PI / 2).translate(from + 2, y, 0), tint));
          root.add(g);
          return g;
        };
        const top = half(1, two ? 'warm' : 'cool'), low = half(-1, 'warm');
        const upJaw = solid(jaw(1), 'warm'), downJaw = solid(jaw(-1), 'cool');
        root.add(upJaw, downJaw, solid(pin(11, 15), 'cool'), solid(pin(4.5, 21), 'cool'));
        let wheel = null, coil = null;
        if (p.kind === 'ratchet') {
          wheel = solid(gear(), 'cool'); wheel.position.z = 14; root.add(wheel);
          const pawl = solid(plate([[0, 0], [16, 3], [18, 7], [0, 6]], 5), 'warm');
          pawl.position.set(16, -2, 14); root.add(pawl);
        }
        const at = (a, x, y) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
        const sx = from + 14;
        if (p.spring) {
          coil = solid(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 73 }, (_, i) =>
            new T.Vector3(5 * Math.cos(i / 6 * Math.PI), i / 72 * 40, 5 * Math.sin(i / 6 * Math.PI)))), 200, 1, 6), 'cool', false);
          root.add(coil);
        }
        spot(top, arm + p.length * 0.3, gap / 2 + R, two ? 'One hand here' : 'Palm side');
        spot(low, arm + p.length * 0.3, -gap / 2 - R, two ? 'Other hand here' : 'Fingers pull here');
        spot(root, -52, 0, 'Jaws');
        pose = v => {
          const c = cycle(v, r.squeezes), a = swing * (1 - c.hand);
          const up = two ? a / 2 : 0, down = up - a;
          top.rotation.z = up; low.rotation.z = down;
          upJaw.rotation.z = -0.28 * (1 - c.jaw);
          if (wheel) wheel.rotation.z = -c.jaw * r.squeezes * Math.PI / 6;
          const [ax, ay] = at(up, sx, gap / 2 - 5), [bx, by] = at(down, sx, -gap / 2 + 5);
          if (coil) { coil.position.set(bx, by, 0); coil.scale.y = Math.max(ay - by, 1) / 40; coil.rotation.z = Math.atan2(bx - ax, ay - by); }
          const [cx, cy] = at(up, arm, p.closed / 2), [dx, dy] = at(down, arm, -p.closed / 2);
          const wide = p.closed + r.travel * (1 - c.hand);
          measure(cx, cy, dx, dy, 13, wide);
          if (two) return [{ x: cx, y: cy, turn: up, widths: [16, 16, 16, 16] }, { x: dx, y: dy, turn: down, widths: [16, 16, 16, 16], under: true }];
          // The handles are not parallel, so the outer fingers reach further.
          return [{ x: cx, y: cy, turn: up, widths: [-1.5, -0.5, 0.5, 1.5].map(i => wide + i * 20 * Math.sin(a)) }];
        };
      }
      pose(0);
      const box = new T.Box3().setFromObject(root), center = box.getCenter(new T.Vector3());
      return {
        root, spots, pose, box, center, radius: box.getSize(new T.Vector3()).length() / 2,
        dispose() { root.traverse(o => o.geometry && o.geometry.dispose()); },
      };
    }

    // A hand sized from its length. Finger proportions are for index, middle, ring and little finger.
    const FINGERS = [[0.255, 0.141, 0.125], [0.276, 0.161, 0.130], [0.250, 0.167, 0.130], [0.208, 0.130, 0.120]];
    const BEND = [80, 104, 68].map(v => v * Math.PI / 180); // a full bend at each joint
    const bone = (long, a, b) => {
      const line = [];
      for (let i = 0; i <= 8; i++) { const t = i / 8 * Math.PI / 2; line.push(new T.Vector2(a * Math.sin(t), -a * Math.cos(t))); }
      for (let i = 0; i <= 8; i++) { const t = i / 8 * Math.PI / 2; line.push(new T.Vector2(b * Math.cos(t), long + b * Math.sin(t))); }
      return new T.LatheGeometry(line, 20).rotateX(Math.PI / 2); // points along +z
    };
    function buildHand(h, under) {
      const L = h.length, k = L / 192, wide = 87 * k, puff = h.glove < 0.6 ? 1.25 : h.glove < 1 ? 1.1 : 1, g = new T.Group(), body = new T.Group();
      // Fingers point along +z here. A right hand is the mirror image, and so is the hand underneath.
      const flip = (h.side === 'left') !== !!under ? 1 : -1;
      g.add(body);
      const palm = 0.45 * L, thick = 11 * k * puff;
      const s = new T.Shape(), w = wide / 2, n = wide * 0.34;
      s.moveTo(-w, 0); s.quadraticCurveTo(-w * 1.02, palm * 0.6, -n, palm); s.lineTo(n, palm); s.quadraticCurveTo(w * 1.04, palm * 0.6, w, 0); s.quadraticCurveTo(0, -9 * k, -w, 0);
      const slab = new T.ExtrudeGeometry(s, { depth: thick, bevelThickness: 7 * k, bevelSize: 5 * k, bevelSegments: 5, curveSegments: 16 });
      // The palm's near side lies at y = 0 and it runs back from the knuckles at z = 0.
      slab.rotateX(-Math.PI / 2).translate(0, 7 * k, 0);
      body.add(solid(slab, 'hand', false));
      const wrist = new T.CylinderGeometry(n * 0.86, n, 58 * k, 28, 1, true).rotateX(-Math.PI / 2);
      wrist.scale(1, 0.72, 1).translate(0, 12 * k, -palm - 26 * k);
      body.add(solid(wrist, 'hand', false));
      const chains = FINGERS.map((f, i) => {
        const segs = f.map(v => v * L), radius = [10.2, 9.2, 8.2].map(v => v * k * puff * (i === 3 ? 0.86 : 1) * 0.92);
        const joints = [];
        let parent = body;
        segs.forEach((long, j) => {
          const o = new T.Group();
          if (j) o.position.z = segs[j - 1]; else o.position.set((i - 1.5) * wide / 4, 9 * k, 0);
          const tip = radius[j + 1] || radius[j] * 0.88;
          o.add(solid(bone(j === 2 ? long - tip : long, radius[j], tip), 'hand', false));
          parent.add(o); joints.push(o); parent = o;
        });
        return { segs, joints, radius: radius[2], now: 0 };
      });
      // The thumb lies along the side of the handle, pointing towards the jaws.
      const spots = [[-wide * 0.3, 6 * k, -palm * 0.72], [-wide * 0.56, -3 * k, -palm * 0.42], [-wide * 0.8, -9 * k, -palm * 0.24], [-wide * 1.02, -11 * k, -palm * 0.14]].map(i => new T.Vector3(...i));
      for (let i = 0; i < 3; i++) {
        const long = spots[i].distanceTo(spots[i + 1]), o = new T.Group();
        o.add(solid(bone(long, [13, 10.5, 9.5][i] * k * puff, [10.5, 9.5, 8][i] * k * puff), 'hand', false));
        o.position.copy(spots[i]); o.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), spots[i + 1].clone().sub(spots[i]).normalize());
        body.add(o);
      }

      const limit = BEND[1] * Math.min(h.bend * 1.05, 1), ahead = 26 * k;
      return {
        g,
        // open: 0 holds the handle, 1 is flat. fist: makes the fullest fist this hand can. lift: distance off the handle.
        pose({ x, y, turn, widths }, { open = 0, fist = false, lift = 0 }) {
          g.position.set(x, y, 0); g.rotation.set(under ? Math.PI : 0, 0, turn, 'ZYX');
          g.scale.z = flip;
          // Tip the palm forward over a wide handle, so the knuckles come closer.
          const most = Math.min(Math.max(...widths), h.reach + (widths[0] > 16 ? 0 : 99)), lean = clamp((most - 48 * k) / (62 * k), 0, 1) ** 1.5 * 0.95 * (fist ? 0 : 1 - open);
          body.rotation.x = lean;
          body.position.set(0, lift - ahead * Math.sin(lean), ahead * Math.cos(lean));
          chains.forEach((c, i) => {
            let a, b, d;
            if (fist) [a, b, d] = BEND.map(v => v * h.bend);
            else {
              // Where the fingertip should end up, seen from the knuckle.
              const target = Math.min(widths[i], h.reach), ky = 9 * k * Math.cos(lean) + body.position.y - lift, kz = body.position.z + 9 * k * Math.sin(lean);
              const dy = ky + target + c.radius * 0.9, dz = -c.segs[2] * 0.3 - kz, far = Math.hypot(dy, dz);
              const [p, q, t] = c.segs, end = bend => { const e = bend * 1.65; return [p + q * Math.cos(bend) + t * Math.cos(e), q * Math.sin(bend) + t * Math.sin(e)]; };
              let lo = 0, hi = limit;
              for (let n = 0; n < 22; n++) { const m = (lo + hi) / 2; if (Math.hypot(...end(m)) > far) lo = m; else hi = m; }
              b = lo; d = b * 0.65;
              const [ez, ey] = end(b);
              a = Math.atan2(dy, dz) - Math.atan2(ey, ez) - lean;
              a = Math.min(a, BEND[0] * 1.35);
              a += (0.05 - a) * open; b += (0.18 - b) * open; d += (0.1 - d) * open;
            }
            c.joints[0].rotation.x = a; c.joints[1].rotation.x = b; c.joints[2].rotation.x = d;
          });
        },
        dispose() { g.traverse(o => o.geometry && o.geometry.dispose()); },
      };
    }

    // Light from the projector below, sized to the model.
    function base() {
      const g = new T.Group();
      const floor = new T.Mesh(new T.PlaneGeometry(2, 2), floorSkin);
      const beam = new T.Mesh(new T.CylinderGeometry(1.15, 0.9, 1, 64, 1, true), beamSkin);
      floor.rotation.x = -Math.PI / 2;
      g.add(floor, beam);
      let size = 1;
      // The floor pattern is measured in millimetres, so its plane is rebuilt instead of stretched.
      floor.onBeforeRender = () => { floorSkin.uniforms.size.value = size; floorSkin.uniformsNeedUpdate = true; };
      return {
        g,
        fit(m) {
          const s = Math.ceil(m.radius * 0.95 / 10) * 10;
          if (s !== size) { size = s; floor.geometry.dispose(); floor.geometry = new T.PlaneGeometry(2 * s, 2 * s); }
          g.position.set(m.center.x, m.box.min.y - 14, m.center.z);
          beam.scale.set(s, m.radius * 1.1, s); beam.position.y = m.radius * 0.55;
        },
      };
    }
    function aim(cam, m, yaw, tilt, zoom, aspect, pan, room = 1) {
      const far = m.radius * room * (m.box.max.y - m.box.min.y > m.box.max.x - m.box.min.x ? 0.94 : 0.84) / Math.sin(cam.fov * Math.PI / 360) / Math.min(aspect * 0.8, 1) / zoom;
      const c = new T.Vector3(m.center.x, m.center.y - m.radius * (room > 1 ? 0 : 0.16), m.center.z);
      cam.position.set(Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt)).multiplyScalar(far).add(c);
      cam.up.set(0, 1, 0); cam.lookAt(c);
      if (pan) { cam.translateX(pan.x * m.radius); cam.translateY(pan.y * m.radius); }
      cam.aspect = aspect; cam.near = far / 50; cam.far = far * 6; cam.updateProjectionMatrix();
    }

    // Small pictures for the prototype list, all drawn by one hidden renderer.
    let mini;
    Holo.thumb = (canvas, p, r, yaw = -0.45, color = STAGE) => {
      mini ||= { gl: new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), scene: new T.Scene(), cam: new T.PerspectiveCamera(28), base: base() };
      const { gl, scene, cam } = mini, m = build(p, r);
      gl.setSize(canvas.width, canvas.height, false); gl.setClearColor(color);
      mini.base.fit(m); scene.add(m.root, mini.base.g);
      m.root.children[0].visible = false;
      aim(cam, m, yaw, 0.3, 1, canvas.width / canvas.height);
      gl.render(scene, cam);
      canvas.getContext('2d').drawImage(gl.domElement, 0, 0);
      scene.remove(m.root); m.dispose();
    };

    // A full viewer. el is an empty box; options: wheel (scrolling zooms), loop (squeezes by itself), labels.
    Holo.stage = (el, { wheel = false, loop = false, labels = true } = {}) => {
      const HOME = { yaw: -0.5, tilt: 0.3, zoom: 1, x: 0, y: 0 };
      const want = { ...HOME }, view = { ...HOME };
      const gl = new T.WebGLRenderer({ antialias: true }), scene = new T.Scene(), cam = new T.PerspectiveCamera(28), ground = base();
      gl.setClearColor(STAGE); scene.add(ground.g);
      el.classList.add('stage');
      el.innerHTML = `<div class="view" tabindex="0" role="img"></div><div class="tags" aria-hidden="true"></div>
        <div class="bar"><button type="button" data-do="out" aria-label="Zoom out">&minus;</button><button type="button" data-do="in" aria-label="Zoom in">+</button>
        <button type="button" data-do="spin" aria-pressed="true">Spin</button><button type="button" data-do="labels" aria-pressed="${labels}">Labels</button><button type="button" data-do="hand" aria-pressed="true" hidden>Hand</button><button type="button" data-do="home">Reset</button></div>
        <div class="bar squeeze"><button type="button" data-do="play">Squeeze</button><input type="range" min="0" max="1" step="0.005" value="0" aria-label="How far the handle is squeezed"></div>`;
      const box = el.querySelector('.view'), tags = el.querySelector('.tags'), slide = el.querySelector('input');
      const button = k => el.querySelector(`[data-do=${k}]`);
      box.append(gl.domElement);
      let hands = [], held = null, fist = 0, act = null, showHand = true;
      let model, data, stale = false, spin = !still.matches, v = 0, playing = loop && !still.matches ? 0 : null, seen = true, last = 0, queued = false;
      button('spin').setAttribute('aria-pressed', spin);

      const stop = () => { if (act) { const end = act.end; act = null; end(true); } fist = 0; };
      const setSpin = on => { spin = on; button('spin').setAttribute('aria-pressed', on); wake(); };
      // Back to the starting view, the short way round.
      const front = () => { Object.assign(want, HOME, { yaw: HOME.yaw + Math.round((want.yaw - HOME.yaw) / (2 * Math.PI)) * 2 * Math.PI }); wake(); };
      const zoom = k => { want.zoom = clamp(want.zoom * k, 0.6, 6); wake(); };
      const turn = (dx, dy) => { want.yaw -= dx; want.tilt = clamp(want.tilt + dy, -1.4, 1.5); wake(); };

      function wake() { if (!queued && seen) { queued = true; requestAnimationFrame(frame); } }
      function frame(now) {
        queued = false;
        const dt = Math.min((now - last) / 1000, 0.05); last = now;
        if (!model && !data) return;
        if (stale) {
          if (model) { scene.remove(model.root); model.dispose(); }
          model = build(data.p, data.r); scene.add(model.root); ground.fit(model);
          for (const h of hands) { scene.remove(h.g); h.dispose(); }
          hands = data.hand ? (data.p.kind === 'two' && data.hand.second ? [false, true] : [false]).map(u => buildHand(data.hand, u)) : [];
          for (const h of hands) scene.add(h.g);
          stale = false;
        }
        if (!still.matches) time.value = now / 1000;
        if (spin) want.yaw += dt * 0.35;
        if (playing !== null) {
          const long = 1.1 * data.r.squeezes + 0.4;
          playing += dt;
          v = playing < long ? Math.min(playing / (long - 0.4), 1) : 1 - (playing - long) / 0.6;
          if (playing > long + 0.6) { v = 0; playing = loop ? -1.5 : null; }
          v = clamp(v, 0, 1); slide.value = v;
        }
        // A test is a list of moves. Each one changes how squeezed, lifted and open the hand is.
        let lift = 0, open = 0, shake = 0;
        if (act) {
          act.t += dt;
          while (act && act.t > act.moves[0].time) {
            const m = act.moves[0];
            v = m.to; act.from = { v, lift: m.lift, open: m.open };
            act.t -= m.time; act.moves.shift(); m.then?.();
            if (!act.moves.length) { act.end(); act = null; }
          }
          if (act) {
            const m = act.moves[0], t = act.t / m.time, e = t * t * (3 - 2 * t), mix = (a, b) => a + (b - a) * (m.even ? t : e);
            v = mix(act.from.v, m.to); lift = mix(act.from.lift, m.lift); open = mix(act.from.open, m.open); shake = m.shake || 0;
            v = clamp(v + shake * Math.sin(now * 0.05) * 0.012, 0, 1);
          }
          slide.value = v;
        }
        if (fist) fist = Math.max(fist - dt, 0);
        model.root.visible = !fist;
        let moving = false;
        for (const k in view) {
          const d = want[k] - view[k];
          view[k] += still.matches ? d : d * Math.min(dt * 12, 1);
          if (Math.abs(d) > 0.0005) moving = true;
        }
        held = model.pose(v);
        hands.forEach((h, i) => { h.g.visible = showHand; h.pose(held[i], { lift, open, fist: fist > 0 }); });
        const w = box.clientWidth, h = box.clientHeight;
        if (w && h) {
          const ratio = Math.min(devicePixelRatio, 2);
          if (gl.domElement.width !== Math.round(w * ratio) || gl.domElement.height !== Math.round(h * ratio)) { gl.setPixelRatio(ratio); gl.setSize(w, h); }
          aim(cam, model, view.yaw, view.tilt, view.zoom, w / h, view, hands.length && showHand ? 1.25 : 1);
          const on = !fist && button('labels').getAttribute('aria-pressed') === 'true';
          model.root.children[0].visible = on;
          gl.render(scene, cam);
          tag(on, w, h);
        }
        if (seen && (!still.matches || moving || playing !== null || act || fist)) wake();
      }
      function tag(on, w, h) {
        if (tags.children.length !== model.spots.length) tags.innerHTML = model.spots.map(() => '<span></span>').join('');
        const placed = [];
        model.spots.forEach((s, i) => {
          const q = s.o.getWorldPosition(new T.Vector3()).project(cam), t = tags.children[i];
          const x = (q.x + 1) / 2 * w, y = (1 - q.y) / 2 * h;
          if (t.textContent !== s.text) t.textContent = s.text;
          // Hide a label that would leave the picture or cover one already placed.
          const clear = placed.every(([a, b]) => Math.abs(a - x) > 120 || Math.abs(b - y) > 30);
          t.hidden = !on || !clear || x < 10 || x > w - 10 || y < 16 || y > h - 16;
          t.classList.toggle('flip', x > w - 130);
          if (!t.hidden) { placed.push([x, y]); t.style.transform = `translate(${x}px,${y}px)`; }
        });
      }

      // Drag turns it. Shift or the right button slides it. Two fingers zoom and tilt.
      const down = new Map();
      // The wheel zooms only after a click, so it can't catch someone who is scrolling the page.
      let clicked = false;
      box.onpointerleave = () => { clicked = false; };
      box.onpointerdown = e => { clicked = true; down.set(e.pointerId, [e.clientX, e.clientY]); box.setPointerCapture(e.pointerId); setSpin(false); };
      box.onpointermove = e => {
        const old = down.get(e.pointerId);
        if (!old) return;
        const dx = e.clientX - old[0], dy = e.clientY - old[1];
        if (down.size === 2) {
          const other = [...down].find(([id]) => id !== e.pointerId)[1];
          const gap = (x, y) => Math.max(Math.hypot(x - other[0], y - other[1]), 1);
          zoom(gap(e.clientX, e.clientY) / gap(...old)); turn(0, dy * 0.004);
        } else if (e.shiftKey || e.buttons & 2) {
          const k = 2.2 / box.clientHeight / want.zoom;
          want.x = clamp(want.x - dx * k, -1.2, 1.2); want.y = clamp(want.y + dy * k, -1.2, 1.2); wake();
        } else turn(dx * 0.009, dy * 0.009);
        down.set(e.pointerId, [e.clientX, e.clientY]);
      };
      box.onpointerup = box.onpointercancel = e => down.delete(e.pointerId);
      box.oncontextmenu = e => e.preventDefault();
      box.ondblclick = front;
      box.addEventListener('wheel', e => {
        if (!(wheel && clicked) && !e.ctrlKey) return;
        const k = Math.exp(-clamp(e.deltaY, -120, 120) * 0.0022), next = clamp(want.zoom * k, 0.6, 6);
        // At either end of the zoom, let the page scroll again.
        if (next === want.zoom) return;
        e.preventDefault(); zoom(k);
      }, { passive: false });
      box.onkeydown = e => {
        const act = { ArrowLeft: () => turn(-0.15, 0), ArrowRight: () => turn(0.15, 0), ArrowUp: () => turn(0, 0.12), ArrowDown: () => turn(0, -0.12), '+': () => zoom(1.2), '=': () => zoom(1.2), '-': () => zoom(1 / 1.2), 0: front }[e.key];
        if (act && !e.ctrlKey && !e.metaKey) { e.preventDefault(); setSpin(false); act(); }
      };
      el.addEventListener('click', e => {
        const k = e.target.dataset.do;
        if (k === 'in') zoom(1.3); else if (k === 'out') zoom(1 / 1.3);
        else if (k === 'spin') setSpin(!spin);
        else if (k === 'home') { front(); setSpin(false); }
        else if (k === 'labels') { e.target.setAttribute('aria-pressed', e.target.getAttribute('aria-pressed') !== 'true'); wake(); }
        else if (k === 'hand') { showHand = !showHand; e.target.setAttribute('aria-pressed', showHand); wake(); }
        else if (k === 'play') { stop(); playing = 0; wake(); }
      });
      slide.oninput = () => { stop(); playing = null; v = +slide.value; wake(); };
      const sized = new ResizeObserver(wake); sized.observe(box);
      const watch = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }); watch.observe(box);

      return {
set(p, r, text, hand = null) {
          stop(); data = { p: { ...p }, r, hand: hand && { ...hand } }; stale = true; v = +slide.value; button('hand').hidden = !hand;
          box.setAttribute('aria-label', text || `${p.name} hologram`); wake();
        },
        // Shows the fullest fist this hand can make, without the handle, for a moment.
        fist() { if (!still.matches) { stop(); fist = 1.6; wake(); } },
        // Plays a result from Hand.test. say(n) is called as step n is reached, and end() when it is over.
        test(k, say, end) {
          stop(); playing = null; v = 0; setSpin(false); front();
          const n = k.r.squeezes, failed = k.steps.findIndex(s => s.state === 'fail');
          const rest = { lift: 0, open: 0 }, moves = [
            { time: 0.5, to: 0, lift: 70, open: 1 },
            { time: 1, to: 0, ...rest, then: () => say(0) },
          ];
          if (failed === 0) moves.push({ time: 1.4, to: 0, ...rest, shake: 0 });
          else if (failed === 1) moves.push({ time: 0.9, to: 0.03, ...rest, shake: 1, then: () => say(1) }, { time: 1, to: 0.03, ...rest, shake: 1 });
          else {
            // With a ratchet, the first pull is 70% of the first squeeze.
            const full = failed === 2 ? k.stall * (n > 1 ? 0.7 / n : 1) : 1;
            moves.push({ time: 0.35, to: Math.min(0.08, full), ...rest, then: () => say(1) });
            moves.push({ time: Math.max(1.1 * n * full, 0.4), to: full, ...rest, even: n > 1, then: () => say(2) });
            if (failed === 2) moves.push({ time: 1.2, to: full, ...rest, shake: 1 });
            else {
              const slow = k.verdict === 'tiring';
              for (let i = 0; i < 2; i++) moves.push({ time: 0.4, to: 0, ...rest }, { time: (slow ? 1.1 + i * 0.5 : 0.6) * n, to: 1, ...rest, even: n > 1, shake: slow ? 0.6 : 0 });
              moves[moves.length - 1].then = () => say(3);
              moves.push({ time: 0.5, to: 0, ...rest });
            }
          }
          if (still.matches) { [0, 1, 2, 3].forEach(say); v = failed > -1 ? 0 : 1; slide.value = v; end(); wake(); return; }
          act = { t: 0, moves, from: { v: 0, lift: 70, open: 1 }, end }; wake();
        },
      };
    };
  }
}
