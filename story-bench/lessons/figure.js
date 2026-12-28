// The jointed wooden figure for the lessons, drawn flat: no face, no blood. Colours are the tokens of src/tokens.css.
// This is the first half of every lesson drawing. scripts/build-lesson.mjs puts it before the lesson's own drawing.js,
// so that no lesson page carries the drawings of another one.
export default ({ kit, core }) => {
  const { slabOf, cylinder, lineOnTop, pointsAt, depthOf, ring } = kit, { rig, env, solid } = core;
  const T = { hull: '#17363C', deep: '#0E2429', sail: '#E4E9E3', ink: '#12201F', soft: '#42534F', steel: '#93A9AD', foam: '#8FC1B5', coral: '#F59AA8' };
  const mix = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('').toUpperCase();
  const clamp = (v) => Math.max(0, Math.min(1, v)), ease = (v) => { const c = clamp(v); return c * c * (3 - 2 * c); };
  const n = (v) => v.toFixed(1), at2 = ([x, y]) => `${n(x)} ${n(y)}`;
  const shape = (d, fill, line = T.ink, w = 1) => `<path d="${d}" fill="${fill}" stroke="${line}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const stroke = (d, color, w, o = 1) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${n(w)}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
  const disc = ([x, y], r, fill) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}" stroke="${T.ink}" stroke-width="1"/>`;
  /** The outline around two circles: one piece of turned wood. */
  function pill([ax, ay], ra, [bx, by], rb) {
    const d = Math.hypot(bx - ax, by - ay);
    if (d <= Math.abs(ra - rb) + 0.01) { const [x, y, r] = ra > rb ? [ax, ay, ra] : [bx, by, rb]; return `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 1 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 1 ${n(-2 * r)} 0Z`; }
    const th = Math.atan2(by - ay, bx - ax), al = Math.acos((ra - rb) / d), p = (x, y, r, a) => at2([x + r * Math.cos(a), y + r * Math.sin(a)]);
    return `M${p(ax, ay, ra, th - al)}L${p(bx, by, rb, th - al)}A${n(rb)} ${n(rb)} 0 ${al > Math.PI / 2 ? 1 : 0} 1 ${p(bx, by, rb, th + al)}L${p(ax, ay, ra, th + al)}A${n(ra)} ${n(ra)} 0 ${al < Math.PI / 2 ? 1 : 0} 1 ${p(ax, ay, ra, th - al)}Z`;
  }
  const wood = (a, ra, b, rb, tone) => shape(pill(a, ra, b, rb), tone.body) + `<path d="${pill([a[0] - ra * 0.3, a[1] - ra * 0.2], ra * 0.45, [b[0] - rb * 0.3, b[1] - rb * 0.2], rb * 0.45)}" fill="${tone.light}"/>`;
  /** A rough lump, always the same for the same number. */
  const lump = ([x, y], rx, ry, seed, fill, light) => {
    const pts = Array.from({ length: 9 }, (_, i) => { const h = Math.sin(seed * 12.9 + i * 78.2) * 43758.5, k = 0.78 + (h - Math.floor(h)) * 0.4, a = (i / 9) * Math.PI * 2; return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]; });
    return shape(`M${pts.map(at2).join('L')}Z`, fill) + stroke(`M${at2(pts[5])}L${at2([x - rx * 0.1, y - ry * 0.1])}L${at2(pts[7])}`, light, 1);
  };

  /** Every joint of the figure, in world units. `fall` tips it forward like a plank, and backward below zero. */
  function pose(R, { phase = 0, step = 0.4, knee = 0.6, arms = 0.4, lean = 0.05, elbow = 0.25, size = 1, from = 0, fall = 0, bob = 0, h = 0.22, x: cx = 0, y: cy = 0, z: cz = 0 }) {
    const F = [Math.cos(h), Math.sin(h)], S = [-Math.sin(h), Math.cos(h)]; // S points to the figure's left, the side we see
    const P2 = (f, s, z) => ({ f, s, z }), go = (o, len, a) => P2(o.f + Math.sin(a) * len, o.s, o.z - Math.cos(a) * len), J = {};
    J.hip = P2(0, 0, 0); J.neck = go(J.hip, -31, -lean); J.chest = go(J.hip, -22, -lean); J.waist = go(J.hip, -9, -lean); J.chin = go(J.neck, -5, -lean * 1.3); J.crown = go(J.chin, -11, -lean * 1.3);
    for (const [k, side] of [['L', 1], ['R', -1]]) {
      const p = phase + (side > 0 ? 0 : Math.PI), a = Math.sin(p) * step + lean * 0.4, bend = knee * Math.max(0, Math.sin(p + 1.9)) + 0.04;
      J['hip' + k] = P2(0, side * 5.5, -1); J['knee' + k] = go(J['hip' + k], 24, a); J['ankle' + k] = go(J['knee' + k], 23, a - bend); J['toe' + k] = go(J['ankle' + k], 8.5, a - bend + 1.35);
      const b = -Math.sin(p) * arms; J['sh' + k] = { ...go(J.hip, -29, -lean), s: side * 13 }; J['el' + k] = go(J['sh' + k], 17, b + lean * 0.5); J['wr' + k] = go(J['el' + k], 15, b + elbow); J['ha' + k] = go(J['wr' + k], 6, b + elbow + 0.1);
    }
    const low = Math.min(J.ankleL.z, J.ankleR.z, J.toeL.z, J.toeR.z) - 2.6, c = Math.cos(fall), s = Math.sin(fall), out = {};
    for (const [k, j] of Object.entries(J)) {
      const z = (j.z - low + bob) * size, f = j.f * size, ff = f * c + z * s, zz = Math.max(-f * s + z * c, 0) + 4 * size * Math.abs(s), x = from + ff;
      out[k] = R.at(cx + x * F[0] + j.s * size * S[0], cy + x * F[1] + j.s * size * S[1], cz + zz);
    }
    return { J: out, size, side: S };
  }
  /** Draws the figure from its joints. `extra` may add something right after a piece. */
  function figure(R, P, { J, size, side }, tone, thin = 1, extra = {}) {
    const k = R.u * size, facing = Math.sign(depthOf([...side, 0], P)) || 1, flat = Object.fromEntries(Object.entries(J).map(([id, p]) => [id, pointsAt([p], P)[0]]));
    const mid = (a, b) => depthOf(J[a].map((v, i) => (v + J[b][i]) / 2), P), piece = (id, a, ra, b, rb, near = 0) => ({ d: mid(a, b) + near, svg: wood(flat[a], ra * thin * k, flat[b], rb * thin * k, tone) + (extra[id]?.(flat, k) ?? '') });
    const ball = (a, r, near = 0) => ({ d: depthOf(J[a], P) + near, svg: disc(flat[a], r * thin * k, tone.joint) + (extra[a]?.(flat, k) ?? '') });
    const list = [piece('hips', 'hip', 7.5, 'waist', 5), piece('chest', 'waist', 6, 'chest', 10, 0.2), piece('collar', 'chest', 10, 'neck', 5, 0.3), piece('head', 'chin', 4.6, 'crown', 6.4, 1)];
    for (const s of ['L', 'R']) { const near = (s === 'L' ? 6 : -6) * facing * R.u * Math.min(1, size * 1.4); list.push(piece('thigh' + s, 'hip' + s, 5.6, 'knee' + s, 3.8), piece('shin' + s, 'knee' + s, 4.1, 'ankle' + s, 2.7), piece('foot' + s, 'ankle' + s, 2.9, 'toe' + s, 2.5), ball('knee' + s, 3.3, 0.5), piece('upper' + s, 'sh' + s, 4.1, 'el' + s, 3.1, near), piece('fore' + s, 'el' + s, 3.3, 'wr' + s, 2.4, near), piece('hand' + s, 'wr' + s, 2.5, 'ha' + s, 2, near), ball('sh' + s, 4.3, near + 0.2), ball('el' + s, 3, near + 0.6)); }
    return list.sort((a, b) => a.d - b.d).map((x) => x.svg).join('');
  }
  const along = (f, a, b, t) => [f[a][0] + (f[b][0] - f[a][0]) * t, f[a][1] + (f[b][1] - f[a][1]) * t];
  const PLAIN = { body: mix(T.steel, T.sail, 0.35), light: T.sail, joint: T.steel }, shade = (h) => [mix(h, T.ink, 0.35), mix(h, T.ink, 0.28), mix(h, T.ink, 0.16), mix(h, T.ink, 0.08)];
  const ground = (R, P, hex) => solid(slabOf(R.pl(-40, -40, 80, 80, 7), 0, R.z0, P, 8, 1.2), { top: hex, shade: shade(hex) }, { crease: 'none' });
  const shadow = (R, P, x, w) => `<path d="${ring(x * R.u, 0, w * R.u, R.z0, P)}" fill="${T.ink}" opacity=".16"/>`;
  /** A look that redraws its live part about 30 times a second. */
  const moving = (height, still, scene, fixed) => ({
    build(e, P, pal) { const R = rig(e, P, pal); return { env: env(R.hx, R.hy, R.z0 + height * R.u), layers: [fixed(R, P), { live: 'all', draw: (s, now) => scene(R, P, s.t ?? still(now?.items ?? 0), now?.items ?? 0) }] }; },
    state: () => ({ t: null, stage: null, wait: 0 }),
    ping() {},
    tick(s, dt, e) {
      const stage = Math.round(e.items ?? 0);
      if (s.stage !== stage) { s.stage = stage; s.t = 0; }
      s.t += dt; s.wait += dt;
      if (s.wait < 0.032) return null;
      s.wait = 0; return { all: true };
    },
  });

  /* Pieces of a scene: a wide floor, blocks, flat shapes, sound. */
  const floor = (R, P, hex) => solid(slabOf({ x: -R.hx, y: -R.hy, w: R.hx * 2, d: R.hy * 2, r: 7 * R.u }, 0, R.z0, P, 8, 1.2), { top: hex, shade: shade(hex) }, { crease: 'none' });
  const block = (R, P, x, y, w, d, z, h, hex, round = 0.6) => solid(slabOf(R.pl(x, y, w, d, round), R.z0 + z * R.u, h * R.u, P, 4, 0), { top: hex, shade: shade(hex) }, { crease: 'none' });
  const spot = (R, P, x, y, z) => pointsAt([R.at(x, y, z)], P)[0];
  const flatShape = (R, P, pts, fill, line = T.ink, w = 1) => shape(`M${pts.map((p) => at2(spot(R, P, ...p))).join('L')}Z`, fill, line, w);
  const wave = (R, P, x, y, z, r, from, to, o, color = T.hull) => stroke(`M${Array.from({ length: 13 }, (_, i) => { const a = from + ((to - from) * i) / 12; return at2(spot(R, P, x + Math.cos(a) * r, y + Math.sin(a) * r, z)); }).join('L')}`, color, 1.1 * R.u, n(o));
  const ZOMBIE = { body: mix(T.steel, T.soft, 0.4), light: T.steel, joint: T.soft }, lerp = (a, b, k) => a + (b - a) * k;
  /** Somebody in a scene, walking when `walked` grows. */
  const someone = (R, P, who, tone, { x, y, z = 0, h = 0, walked = 0, size = 0.34, fall = 0, dead = false, show = 1 }) => {
    const p = pose(R, { x, y, z, h, size, fall, phase: walked, step: dead ? 0.36 : 0.42, knee: 0.6, arms: dead ? 0.12 : 0.35, elbow: dead ? 0.55 : 0.25, lean: dead ? 0.16 : 0.04 });
    return { d: x + y, svg: `<g data-who="${who}" opacity="${n(show)}"><path d="${ring(x * R.u, y * R.u, 5.5 * R.u, R.z0 + z * R.u, P)}" fill="${T.ink}" opacity=".16"/>${figure(R, P, p, tone)}</g>` };
  };
  const inOrder = (list) => list.sort((a, b) => a.d - b.d).map((f) => f.svg).join('');

