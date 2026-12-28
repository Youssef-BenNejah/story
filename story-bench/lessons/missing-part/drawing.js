  /* `items` is the step, 1 to 6. The weapon is a closed box, because the story has no finished design. The table, the path and the people are only a drawing. */
  const TOP = 17, RADIO = [-52, -2], LAMP = [-20, -9], CELL = [-37, 12], BOX = [-27, 9], GROUND = [16, 12];
  const bench = moving(56, (items) => ({ 1: 1, 4: 99, 5: 3.4 }[Math.round(items)] ?? 99), (R, P, t, items) => {
    const step = Math.max(1, Math.min(6, Math.round(items))), put = (x, y, w, d, z, h, hex) => block(R, P, x - w / 2, y - d / 2, w, d, z, h, hex);
    const turn = t % 5, moved = step < 4 ? 0 : step === 4 ? ease((t - 0.8) / 1.4) : 1, radioOn = step === 1 ? turn < 2.5 : step < 4, lampOn = step === 1 ? turn >= 2.5 : false;
    const list = [], add = (d, svg) => list.push({ d, svg });
    // On the table: the radio, the light, the battery.
    const cable = (to, on) => on ? stroke(`M${at2(spot(R, P, ...CELL, TOP + 0.4))}L${at2(spot(R, P, to[0], CELL[1], TOP + 0.4))}L${at2(spot(R, P, ...to, TOP + 0.4))}`, T.ink, 1.1 * R.u) : '';
    let table = [[-64, -18], [-10, -18], [-64, 16], [-10, 16]].map(([x, y]) => block(R, P, x, y, 3, 3, 0, 14, T.soft)).join('') + block(R, P, -66, -20, 61, 41, 14, 3, mix(T.steel, T.sail, 0.35)) + cable(RADIO, radioOn && moved === 0) + cable(LAMP, lampOn && moved === 0);
    table += put(...LAMP, 7, 7, TOP, 1.5, T.soft) + stroke(`M${at2(spot(R, P, ...LAMP, TOP + 1.5))}L${at2(spot(R, P, ...LAMP, TOP + 13))}`, T.ink, 1.2 * R.u);
    const bulb = spot(R, P, ...LAMP, TOP + 16);
    if (lampOn) table += `<circle cx="${n(bulb[0])}" cy="${n(bulb[1])}" r="${n(9 * R.u)}" fill="#F2B632" opacity=".3"/>`;
    table += disc(bulb, 3.9 * R.u, lampOn ? '#F2B632' : T.soft);
    table += put(...RADIO, 9, 17, TOP, 11, T.soft) + stroke(`M${at2(spot(R, P, RADIO[0], RADIO[1] - 7, TOP + 11))}L${at2(spot(R, P, RADIO[0], RADIO[1] - 10, TOP + 25))}`, T.ink, 0.9 * R.u);
    const face = RADIO[0] + 4.5; table += flatShape(R, P, [[face, -9, TOP + 2.5], [face, -1, TOP + 2.5], [face, -1, TOP + 9], [face, -9, TOP + 9]], T.steel) + flatShape(R, P, [[face, 1, TOP + 5], [face, 5, TOP + 5], [face, 5, TOP + 9], [face, 1, TOP + 9]], radioOn ? '#F2B632' : T.deep);
    if (radioOn) for (let i = 0; i < 2; i++) { const f = (t * 0.7 + i / 2) % 1, [x, y] = spot(R, P, RADIO[0], RADIO[1] - 10, TOP + 26), r = (3 + f * 8) * R.u; table += stroke(`M${n(x - r * 0.8)} ${n(y - r * 0.6)}A${n(r)} ${n(r)} 0 0 1 ${n(x + r * 0.8)} ${n(y - r * 0.6)}`, T.hull, 0.9 * R.u, n(Math.sin(f * Math.PI))); }
    if (moved > 0) table += `<path d="M${[[-3, -2.5], [3, -2.5], [3, 2.5], [-3, 2.5]].map(([a, b]) => at2(spot(R, P, CELL[0] + a, CELL[1] + b, TOP + 0.2))).join('L')}Z" fill="none" stroke="${T.ink}" stroke-width="1.4" stroke-dasharray="4 3"/>`;
    // The box: open and empty, then closed around the battery, then down on the path.
    const out = step >= 5 ? 1 : 0, closed = step > 4 || (step === 4 && t > 2.5), works = step === 5, [bx, by] = out ? GROUND : BOX, bz = out ? 0 : TOP, hex = step === 6 ? T.soft : T.foam;
    const cell = (x, y, z) => put(x, y, 5, 4, z, 7, T.coral) + put(x, y, 2, 1.6, z + 7, 1, T.ink);
    let box = '';
    if (step >= 2) {
      box = put(bx, by, 13, 11, bz, closed ? 11 : 9, hex);
      if (!closed) box += flatShape(R, P, [[bx - 5.2, by - 4.2, bz + 9], [bx + 5.2, by - 4.2, bz + 9], [bx + 5.2, by + 4.2, bz + 9], [bx - 5.2, by + 4.2, bz + 9]], T.deep);
      else box += put(bx, by, 14.5, 12.5, bz + 11, 1.8, step === 6 ? T.ink : T.hull);
    }
    const held = moved < 1 ? cell(lerp(CELL[0], BOX[0], moved), lerp(CELL[1], BOX[1], moved), TOP + Math.sin(moved * Math.PI) * 16 + moved * 5) : closed ? '' : cell(...BOX, TOP + 4);
    add(-20, table + (out ? '' : box) + held);
    if (out) {
      const pulse = works ? [0, 1, 2].map((i) => { const f = (t * 0.8 + i / 3) % 1; return wave(R, P, ...GROUND, 0.3, 9 + f * 13, 0, Math.PI * 2, Math.sin(f * Math.PI) * 0.8); }).join('') : '';
      const crack = step === 6 ? stroke(`M${at2(spot(R, P, bx + 6.6, by - 3, 11))}L${at2(spot(R, P, bx + 6.6, by, 7))}L${at2(spot(R, P, bx + 6.6, by - 1.5, 5))}L${at2(spot(R, P, bx + 6.6, by + 2, 0.5))}`, T.sail, 1.1 * R.u) : '';
      add(bx + by, pulse + box + crack);
    }
    if (step >= 3) for (const [i, [x, y, h]] of [[-50, -29, 1.5], [-26, -29, 1.6], [0, -4, 3.1]].entries()) {
      const goes = step === 5 && i === 2, k = goes ? clamp((t - 1.4) / 5) : 0;
      if (goes) { if (k < 1) add(...Object.values(someone(R, P, 'person', PLAIN, { x: lerp(0, 74, k), y: lerp(-4, 0, clamp(k * 5)), h: t > 0.9 ? 0 : lerp(3.1, 0, ease(t / 0.9)), walked: k * 30, size: 0.42, show: clamp((74 - lerp(0, 74, k)) / 8) }))); continue; }
      if (step === 6 && i === 2) continue;
      add(...Object.values(someone(R, P, 'person', PLAIN, { x, y, h, walked: Math.sin(t * 1.2 + i * 2) * 0.12, size: 0.42, show: step === 3 ? clamp((t - i * 0.35) / 0.5) : 1 })));
    }
    if (step >= 2) for (const [i, y] of [-13, 0, 13].entries()) {
      const apart = step === 5 ? ease((t - 0.2) / 1.2) : step === 6 ? 1 - ease(t / 1.6) : 0, y1 = lerp(y, [-23, -21, 23][i], apart), x = 46 + (i === 1 ? 7 : 0) + [0, 5, 16][i] * apart;
      add(...Object.values(someone(R, P, 'zombie', ZOMBIE, { x, y: y1, h: Math.PI, walked: Math.sin(t * 1.4 + i * 2) * 0.25 + apart * 5, size: 0.42, dead: true, show: step === 2 ? clamp((t - i * 0.25) / 0.5) : 1 })));
    }
    const near = block(R, P, 26, 32, 44, 5, 0, 9, mix(T.sail, T.steel, 0.7));
    return inOrder(list) + near;
  }, (R, P) => floor(R, P, mix(T.sail, T.steel, 0.45)) + flatShape(R, P, [[26, -30, 0.1], [70, -30, 0.1], [70, 31, 0.1], [26, 31, 0.1]], mix(T.sail, T.steel, 0.2), 'none') + block(R, P, 26, -36, 44, 5, 0, 9, mix(T.sail, T.steel, 0.7)));
  return { looks: { bench } };
};
