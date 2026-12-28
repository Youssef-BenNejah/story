  /* `items` is the step, 1 to 6. The house, the steps and the distances are only a drawing. */
  const SPOTS = [ // where each one is at the end of steps 1 to 6: [x, y]
    [[42, 0], [42, 0], [22, -4], [4, -3], [-25, 0], [-34, 2]],
    [[66, -27], [66, -27], [34, -12], [17, -12], [-8, -11], [-26, -11]],
    [[48, 28], [48, 28], [30, 22], [12, 20], [-22, 12], [-27, 13]],
    [[90, -26], [90, -26], [90, -26], [38, -26], [12, -24], [-8, -22]],
    [[92, 2], [92, 2], [92, 2], [36, 1], [8, 0], [-12, 1]],
    [[90, 29], [90, 29], [90, 29], [40, 28], [14, 26], [-6, 25]],
    [[104, -13], [104, -13], [104, -13], [56, -13], [28, -12], [6, -10]],
    [[106, 15], [106, 15], [106, 15], [57, 15], [30, 13], [8, 13]],
  ], STILL = [0.9, 2.3, -1.1], LASTS = [1, 2, 4, 7, 5, 5];
  // Two of them slip on the steps and fall back down.
  const heightAt = (x) => [[-20, 3], [-26, 3], [-32, 3]].reduce((z, [edge, rise]) => z + rise * clamp((edge + 1.5 - x) / 3), 0);
  const street = moving(68, (items) => (Math.round(items) === 2 ? 1.5 : Math.round(items) === 6 ? 2.6 : 99), (R, P, t, items) => {
    const step = Math.max(1, Math.min(6, Math.round(items))), dark = step === 6 && t > 1.2, glow = dark ? T.deep : '#F2B632';
    let out = flatShape(R, P, [[-38, -6, 9], [-38, 6, 9], [-38, 6, 42], [-38, -6, 42]], step === 6 ? T.deep : T.hull);
    for (const [a, b] of [[-19, -11], [11, 19]]) out += flatShape(R, P, [[-38, a, 28], [-38, b, 28], [-38, b, 44], [-38, a, 44]], glow);
    for (const [a, b] of [[-66, -58], [-50, -42]]) out += flatShape(R, P, [[a, 23, 28], [b, 23, 28], [b, 23, 44], [a, 23, 44]], glow);
    if (step === 2) for (let i = 0; i < 3; i++) { const f = (t / 2.6 + i / 3) % 1; out += wave(R, P, -36, 0, 0.3, 12 + f * 74, -0.38, 0.38, Math.sin(f * Math.PI) * 0.9); }
    const list = SPOTS.map((at, i) => {
      const [x1, y1] = at[step - 1], [x0, y0] = at[Math.max(0, step - 2)], late = step === 3 ? [0, 1.3, 1.5][i] ?? 0 : step === 4 ? (i > 2 ? 0 : 0.6) : 0;
      const k = clamp((t - late) / (step === 5 && i === 0 ? 4.5 : LASTS[step - 1])), x = lerp(x0, x1, k), y = lerp(y0, y1, k), slips = i === 0 || i === 2;
      const fall = !slips ? 0 : step === 5 ? -1.5 * clamp((t - (i ? 5.1 : 4.6)) / 0.6) ** 2 : step === 6 ? -1.5 * (1 - ease(t / 1.1)) : 0;
      // At first they stand anywhere. The one that hears turns, then the closest ones.
      const turned = step === 1 ? 0 : step === 2 ? (i === 0 ? ease((t - 1.1) / 0.8) : 0) : step === 3 ? (i === 0 ? 1 : ease((t - late + 0.7) / 0.7)) : 1;
      const h = lerp(STILL[i] ?? Math.PI, i === 2 ? -Math.PI : Math.PI, i > 2 ? 1 : turned), sway = step < 3 ? Math.sin(t * 1.4 + i * 2) * 0.25 : 0;
      return { x, svg: someone(R, P, 'zombie', ZOMBIE, { x, y, z: heightAt(x) * (1 + fall / 1.5), h, walked: -x * 0.5 + sway, fall, dead: true, show: clamp((74 - x) / 8) }) };
    }).filter((z) => z.x < 74).map((z) => z.svg);
    if (step === 6) for (const [i, y] of [[0, 32], [1, 34]]) { const x = lerp(-34, -76, clamp((t - 0.2 - i * 0.7) / 4)); list.push(someone(R, P, 'person', PLAIN, { x, y, h: Math.PI, walked: -x * 0.45, show: clamp((t - i * 0.7) / 0.5) * clamp((x + 76) / 9) })); }
    return out + inOrder(list);
  }, (R, P) => floor(R, P, mix(T.sail, T.steel, 0.45)) + block(R, P, -70, -27, 32, 54, 0, 9, mix(T.sail, T.steel, 0.7)) + block(R, P, -70, -23, 32, 46, 9, 48, T.sail) + block(R, P, -71, -25, 34, 50, 57, 4, T.soft)
    + [[-38, 6], [-32, 3]].map(([x, h]) => block(R, P, x, -18, 6, 36, 0, h, mix(T.sail, T.steel, 0.7))).join('') + block(R, P, -26, -18, 6, 36, 0, 1.2, mix(T.sail, T.steel, 0.7)));
  return { looks: { street } };
};
