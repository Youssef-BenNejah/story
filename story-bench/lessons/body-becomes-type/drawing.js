  // `items` of the "wood" look is what happened to it: 0 nothing, 1 hit, 2 healed badly, 3 harder there, 4 Rock (falls), 5 Rock (stands).
  // Where the wounds are, how it walks and how it falls are only a drawing. The story does not say.
  /* The machete. Nobody holds it, so nobody in the story is blamed for the hit. */
  const blade = (x, y, turn, from, to, k) => {
    const c = Math.cos(turn), s = Math.sin(turn), at = (l, w) => at2([x - (l * c - w * s) * k, y - (l * s + w * c) * k]);
    const grip = from === 0 ? shape(`M${at(-15, -2)}L${at(0, -1.8)}L${at(0, 1.8)}L${at(-15, 2.4)}Z`, T.ink) : '';
    const tip = to > 40 ? `L${at(to - 5, 4.6)}L${at(to, 0.5)}L${at(to - 1, -3)}` : `L${at(to, 4.2)}L${at(to - 3, 1.4)}L${at(to + 1.5, -0.6)}L${at(to - 1, -3)}`;
    return shape(`M${at(from, -3)}${from ? `L${at(from + 2.5, -0.6)}L${at(from - 1.5, 1.4)}` : ''}L${at(from, 3)}${tip}Z`, T.steel) + stroke(`M${at(from + 2, -2)}L${at(to - 3, -2)}`, T.sail, 1.4) + grip;
  };
  const LONG = 46, HIT = 0.95;
  function machete(R, q, t, breaks, k) {
    const  back = ease((t - 1.7) / 0.7), turn = t < 0.7 ? 0.25 + 0.75 * ease(t / 0.7) : t < HIT ? 1 - ease((t - 0.7) / (HIT - 0.7)) : back * 0.8;
    const up = t < 0.7 ? 1 : t < HIT ? 1 - ease((t - 0.7) / (HIT - 0.7)) : back; // away from the figure, and in again
    const px = q[0] + (LONG - 4 + up * 30) * k, py = q[1] - 4 * k - up * 6 * k, show = clamp(t / 0.3) * (1 - clamp((t - 2.1) / 0.3));
    let out = `<g opacity="${n(show)}">${blade(px, py, turn, 0, breaks && t >= HIT ? 23 : LONG, k)}</g>`;
    if (breaks && t >= HIT) {
      const f = clamp((t - HIT) / 0.75), gone = 1 - clamp((t - 3.7) / 0.4), turn2 = 3.4 * f, mx = q[0] + (6 + f * 16) * k, my = q[1] - 46 * f * (1 - f) * 1.6 * R.u + f * 66 * R.u; // it turns around its own middle
      out += `<g opacity="${n(gone)}">${blade(mx + 34 * Math.cos(turn2) * k, my + 34 * Math.sin(turn2) * k, turn2, 23, LONG, k)}</g>`;
    }
    const flash = 1 - Math.abs(t - HIT - 0.08) / 0.16;
    if (flash > 0) out += [-2.5, -1.6, -0.6, 0.4].map((a) => stroke(`M${at2([q[0] + Math.cos(a) * 7 * k, q[1] + Math.sin(a) * 7 * k])}L${at2([q[0] + Math.cos(a) * 14 * k, q[1] + Math.sin(a) * 14 * k])}`, T.ink, 2, n(clamp(flash)))).join('');
    return out;
  }
  const HARD = [['head', 'chin', 'crown', 0.75, 5, 4, 1], ['chest', 'waist', 'chest', 0.8, 7, 6, 2], ['collar', 'chest', 'neck', 0.6, 6, 4.5, 3], ['hips', 'hip', 'waist', 0.3, 5.5, 4.5, 4], ['foreL', 'elL', 'wrL', 0.45, 3.8, 6, 5], ['upperR', 'shR', 'elR', 0.4, 4.4, 5.5, 6], ['foreR', 'elR', 'wrR', 0.5, 3.6, 5.5, 7], ['thighL', 'hipL', 'kneeL', 0.45, 5, 7.5, 8], ['shinL', 'kneeL', 'ankleL', 0.4, 4, 7, 9], ['thighR', 'hipR', 'kneeR', 0.6, 4.8, 6.5, 10], ['shinR', 'kneeR', 'ankleR', 0.45, 4, 6.5, 11]];
  function hurt(R, P, t, items) {
    const open = clamp(items) * (1 - clamp(items - 1)), healed = clamp(items - 1), harder = clamp(items - 2), rock = clamp(items - 3), stage = Math.round(items), falls = stage === 4 && items < 4.5;
    const turn = falls ? t % 6.2 : t, fall = falls ? 1.5 * (turn < 2.6 ? 0 : turn < 4.7 ? ((turn - 2.6) / 0.55 >= 1 ? 1 : clamp((turn - 2.6) / 0.55) ** 2) : 1 - ease((turn - 4.7) / 1.2)) : 0;
    const walk = falls ? Math.min(turn, 2.6) * 3 : t * (rock > 0.5 ? 3 : 4.2), from = falls ? -32 : 0, size = 1 - 0.24 * (items > 4 ? clamp(5 - items) : rock);
    const p = pose(R, { phase: walk, step: 0.42 - 0.2 * rock, knee: 0.7 * (1 - rock), arms: 0.22 - 0.08 * rock, elbow: 0.3 * (1 - rock) + 0.06, lean: 0.07 * (1 - rock), from, fall, size });
    const tone = { body: mix(PLAIN.body, T.soft, rock * 0.55), light: mix(PLAIN.light, T.steel, rock), joint: mix(PLAIN.joint, T.soft, rock) }, dark = mix(T.soft, T.ink, harder * 0.45);
    let q = null;
    const extra = { upperL: (f, k) => {
      q = along(f, 'shL', 'elL', 0.6);
      const cut = open > 0.02 ? shape(`M${at2([q[0] + 3.6 * k, q[1] - 2.4 * k * open])}L${at2([q[0] - 2.6 * k, q[1]])}L${at2([q[0] + 3.6 * k, q[1] + 2.4 * k * open])}Z`, T.deep) : '';
      const grow = 0.55 * healed + 0.3 * harder;
      return cut + (healed > 0.02 ? lump(q, 6.4 * k * grow * 1.35, 7.6 * k * grow * 1.25, 5, dark, T.steel) + lump([q[0] + 2 * k, q[1] + 4 * k * grow], 4 * k * grow, 4.4 * k * grow, 8, dark, T.steel) : '');
    } };
    if (rock > 0.02) for (const [id, a, b, along2, rx, ry, seed] of HARD) extra[id] = (f, k) => lump(along(f, a, b, along2), rx * k * rock, ry * k * rock, seed, dark, T.steel);
    const body = figure(R, P, p, tone, 1, extra), k = R.u * size * 0.85, left = pointsAt([R.at(14, 31, 0)], P)[0], right = pointsAt([R.at(30, 22, 0)], P)[0];
    const pieces = falls ? `<g opacity="${n(rock)}">${blade(left[0], left[1], 0.5, 0, 23, k)}${blade(right[0] + 30 * k, right[1] + 6 * k, 0.2, 23, LONG, k)}</g>` : '';
    return shadow(R, P, from + fall * 18, 15 + fall * 8) + pieces + body + ((stage === 1 || stage === 3) && q ? machete(R, q, t % (stage === 3 ? 4.4 : 3.6), stage === 3, k) : '');
  }
  const wooden = moving(100, (items) => ({ 1: 1.0, 3: 1.25, 4: 2.98 }[Math.round(items)] ?? 0.4), hurt, (R, P) => ground(R, P, mix(T.sail, T.steel, 0.45)));

  /* Soaked at the port: planks, a leaking drum, a puddle, drops, and the smell. */
  const WET = { body: mix(T.foam, T.sail, 0.25), light: mix(T.sail, T.foam, 0.3), joint: T.hull };
  const soaked = moving(100, () => 0.6, (R, P, t) => {
    const p = pose(R, { phase: t * 3.4, step: 0.26, knee: 0.45, arms: 0.16, elbow: 0.25, lean: 0.1 });
    const run = (a, b, from, to, off, w) => (f, k) => stroke(`M${at2([along(f, a, b, from)[0] + off * k, along(f, a, b, from)[1]])}L${at2([along(f, a, b, to)[0] + off * k, along(f, a, b, to)[1]])}`, T.deep, w * k);
    const extra = { head: run('crown', 'chin', 0, 0.75, 1.5, 2.2), chest: run('chest', 'waist', 0.1, 1, 3, 2.6), collar: run('neck', 'chest', 0.4, 1.1, -3, 2.4), upperL: run('shL', 'elL', 0.2, 0.95, 1, 2), foreL: run('elL', 'wrL', 0.1, 0.95, 0.6, 1.8), upperR: run('shR', 'elR', 0.3, 0.9, 0, 1.8), thighL: run('hipL', 'kneeL', 0.1, 0.9, 1.4, 2.2), shinL: run('kneeL', 'ankleL', 0.1, 0.95, 0.6, 1.8), thighR: run('hipR', 'kneeR', 0.2, 0.9, 0.5, 2) };
    const body = figure(R, P, p, WET, 1, extra), hand = pointsAt([p.J.haL], P)[0], elbow = pointsAt([p.J.elL], P)[0], top = pointsAt([p.J.crown], P)[0], k = R.u;
    const drop = ([x, y], shift) => { const f = (t * 0.9 + shift) % 1, y2 = y + 3 * k + f * f * 26 * k; return `<path d="M${n(x)} ${n(y2 - 3.4 * k)}Q${n(x + 2.4 * k)} ${n(y2 + 1.6 * k)} ${n(x)} ${n(y2 + 1.8 * k)}Q${n(x - 2.4 * k)} ${n(y2 + 1.6 * k)} ${n(x)} ${n(y2 - 3.4 * k)}Z" fill="${T.deep}" opacity="${n(f > 0.85 ? (1 - f) / 0.15 : 1)}"/>`; };
    const smell = [-11, 0, 11].map((dx, i) => { const f = (t * 0.35 + i / 3) % 1, x = top[0] + dx * k, y = top[1] - (11 + f * 9) * k; return stroke(`M${n(x)} ${n(y)}q${n(3 * k)} ${n(-3 * k)} 0 ${n(-6 * k)}t0 ${n(-6 * k)}`, T.hull, 1.7 * k, n(Math.sin(f * Math.PI) * 0.8)); }).join('');
    return body + drop(hand, 0) + drop(elbow, 0.5) + smell;
  }, (R, P) => {
    let out = ground(R, P, mix(T.sail, T.steel, 0.6));
    for (let y = -30; y <= 30; y += 10) out += stroke(lineOnTop([-38 * R.u, y * R.u], [38 * R.u, y * R.u], R.z0, P), T.soft, 0.8, 0.55);
    out += `<path d="${ring(3 * R.u, 2 * R.u, 25 * R.u, R.z0, P)}" fill="${T.deep}" opacity=".88"/><path d="${ring(-14 * R.u, -19 * R.u, 12 * R.u, R.z0, P)}" fill="${T.deep}" opacity=".88"/>`;
    const tone = { top: T.steel, shade: shade(T.steel) }, drum = (z, h, r) => solid(cylinder(-24 * R.u, -25 * R.u, r * R.u, R.z0 + z * R.u, h * R.u, P, 32), tone, { crease: 'none' });
    return out + drum(0, 9, 10) + drum(9, 1.6, 10.8) + drum(10.6, 9, 10) + drum(19.6, 1.6, 10.8) + `<path d="${ring(-20 * R.u, -23 * R.u, 2 * R.u, R.z0 + 21.4 * R.u, P)}" fill="${T.deep}"/>`;
  });

  /* Weeks of running: the road passes under it. */
  const THIN = { body: mix(T.coral, T.sail, 0.4), light: T.sail, joint: T.steel };
  const runner = moving(100, () => 0.32, (R, P, t) => {
    let road = '';
    for (const y of [-24, 24]) for (let i = 0; i < 5; i++) { const a = ((i * 20 - t * 62) % 100 + 100) % 100 - 50, x0 = Math.max(-37, a), x1 = Math.min(37, a + 10); if (x1 > x0) road += stroke(lineOnTop([x0 * R.u, y * R.u], [x1 * R.u, y * R.u], R.z0, P), T.sail, 2.4 * R.u); }
    const phase = t * 11, p = pose(R, { phase, step: 0.85, knee: 1.5, arms: 0.85, elbow: 1.1, lean: 0.38, bob: 3 + 3 * Math.abs(Math.sin(phase)) });
    const cord = (a, b) => (f, k) => stroke(`M${at2(along(f, a, b, 0.05))}L${at2(along(f, a, b, 0.95))}`, T.ink, 0.8 * k, 0.75);
    const extra = { upperL: cord('shL', 'elL'), foreL: cord('elL', 'wrL'), thighL: cord('hipL', 'kneeL'), shinL: cord('kneeL', 'ankleL'), thighR: cord('hipR', 'kneeR'), shinR: cord('kneeR', 'ankleR'), chest: cord('waist', 'chest') };
    return road + shadow(R, P, 0, 12) + figure(R, P, p, THIN, 0.62, extra);
  }, (R, P) => ground(R, P, T.soft));
  return { looks: { wood: wooden, soaked, runner } };
};
