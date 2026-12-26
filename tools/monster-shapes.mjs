// What the monsters are made of. Our own designs. Metres, standing on y = 0, facing -z, their
// right hand on the +x side. Shapes are used in order, each melting into what is there already:
//   { ball, r, rot } egg   { from, to, r } limb   { box, size, round, rot }   { hoop, r: [ring, thick] }
//   color, stuff (its wrinkles), bone (what moves it), k (how softly it melts, m)
//   spread: how far the arms are held out while sculpting   cut: carves away instead   paint: only colours what is there (0..1)
const arc = (n, f) => Array.from({ length: n }, (_, i) => f(n > 1 ? i / (n - 1) : 0, i));
const limb = (pts, r, more) => pts.slice(1).map((p, i) => ({ from: pts[i], to: p, r: Array.isArray(r) ? [r[i], r[i + 1]] : r, ...more }));
const both = (f) => [1, -1].map((s) => f(s, s > 0 ? 'R' : 'L'));
const BONE = 0xcfc29a, STAIN = 0x8a7040, INK = 0x070506, MEAT = 0x7a1a1a, GUM = 0x4a1014;

// A hand hanging down from the wrist [x, y, z]; grip bones bend all its fingers.
function hand([x, y, z], side, S, { long = 0.13, r = 0.011, palm = 0.036, color, nail = STAIN, stuff = 'skin', claw = 0.03 }) {
  const b = `hand${S}`, g = `grip${S}`, h = palm * 2.2;
  return [
    { ball: [x, y - h * 0.5, z], r: [palm * 0.55, h * 0.62, palm * 1.05], color, stuff, bone: b, k: 0.02 },
    ...[-1.5, -0.5, 0.5, 1.5].map((n, i) => {
      const l = long * [0.86, 1, 0.97, 0.76][i], fz = z + n * palm * 0.55, a = [x, y - h * 0.95, fz], c = [x - side * 0.004, y - h * 0.95 - l * 0.45, fz * 1 + n * 0.006], d = [x - side * 0.016, y - h * 0.95 - l, fz + n * 0.009 - 0.006];
      return [{ from: a, to: c, r: [r * 1.05, r], color, stuff, bone: g, k: 0.008 }, { ball: c, r: r * 1.22, color, stuff, bone: g, k: 0.006 }, { from: c, to: d, r: [r, r * 0.72], color, stuff, bone: g, k: 0.006 }, { from: d, to: [d[0] - side * 0.006, d[1] - claw, d[2] - 0.004], r: [r * 0.62, 0.0025], color: nail, stuff: 'hard', bone: g, k: 0.003 }];
    }),
    { from: [x, y - h * 0.3, z - palm * 0.8], to: [x - side * 0.01, y - h * 0.75, z - palm * 1.7], r: [r * 1.2, r], color, stuff, bone: b, k: 0.012 }, { from: [x - side * 0.01, y - h * 0.75, z - palm * 1.7], to: [x - side * 0.02, y - h * 1.2, z - palm * 1.95], r: [r, r * 0.7], color, stuff, bone: g, k: 0.006 },
  ];
}
// A row of teeth along a curve. at(u) -> [x, y, z], u from -1 to 1. down: which way they point.
const teeth = (n, at, long, wide, down, bone, seed = 1) => arc(n, (t, i) => { const u = t * 2 - 1, [x, y, z] = at(u), l = long * (0.7 + 0.55 * Math.abs(Math.sin(i * 7.3 + seed))) * (Math.sin(i * 3.1 + seed) > 0.93 ? 0.3 : 1), lean = Math.sin(i * 5.7 + seed) * 0.005; return { from: [x, y, z], to: [x + lean, y + down * l, z - 0.002 + lean * 0.4], r: [wide, wide * 0.55], color: i % 3 ? BONE : 0xa8904c, stuff: 'tooth', bone, k: 0.0025 }; });
const spine = (list, more) => list.map(([y, z, r]) => ({ ball: [0, y, z], r: [r * 1.1, r * 0.8, r], k: 0.025, ...more }));

export const BEASTS = {
  // A man stretched until he nearly stopped being one, in what is left of somebody's pyjamas.
  lodger() {
    const SKIN = 0xb0a488, CLOTH = 0x5f7180, at = 'torso', y0 = 2.0, bones = [
      ['hips', null, 0, 1.06, 0], ['torso', 'hips', 0, 1.2, 0], ['chest', 'torso', 0, 1.45, 0.01], ['neck', 'chest', 0, 1.74, 0.0], ['head', 'neck', 0, 1.95, -0.05], ['jaw', 'head', 0, 2.005, -0.045],
      ...both((s, S) => [[`arm${S}`, 'chest', s * 0.205, 1.68, 0.02], [`fore${S}`, `arm${S}`, s * 0.27, 1.16, 0.03], [`hand${S}`, `fore${S}`, s * 0.3, 0.68, 0.0], [`grip${S}`, `hand${S}`, s * 0.3, 0.6, 0.0], [`leg${S}`, 'hips', s * 0.09, 1.04, 0], [`shin${S}`, `leg${S}`, s * 0.105, 0.56, -0.015], [`foot${S}`, `shin${S}`, s * 0.11, 0.09, 0.02]]).flat(),
    ];
    const s = { color: SKIN }, c = { color: CLOTH, stuff: 'cloth' };
    return { bones, layers: { body: { shapes: [
      // trunk: belly sucked in under the ribs
      { ball: [0, 1.5, 0.02], r: [0.155, 0.22, 0.115], bone: 'chest', k: 0.05, ...s }, { ball: [0, 1.24, 0.03], r: [0.095, 0.2, 0.07], bone: at, k: 0.07, ...s }, { from: [-0.17, 1.66, 0.02], to: [0.17, 1.66, 0.02], r: 0.045, bone: 'chest', k: 0.06, ...s },
      ...arc(7, (t, i) => both((q) => limb([[q * 0.012, 1.655 - i * 0.043, -0.088 - Math.sin(t * 2) * 0.016], [q * 0.085, 1.65 - i * 0.047, -0.09], [q * 0.14, 1.665 - i * 0.045, -0.03], [q * 0.13, 1.69 - i * 0.043, 0.06]], [0.008, 0.0105, 0.0105, 0.008], { bone: 'chest', k: 0.014, ...s }))),
      ...both((q) => limb([[q * 0.01, 1.67, -0.085], [q * 0.1, 1.7, -0.06], [q * 0.19, 1.705, 0.01]], [0.013, 0.012, 0.016], { bone: 'chest', k: 0.012, ...s })),
      ...spine(arc(10, (t) => [1.12 + t * 0.58, 0.095 + Math.sin(t * 3) * 0.045, 0.02]), { bone: 'chest', ...s }),
      { from: [0, 1.66, 0.02], to: [0, 1.93, -0.02], r: [0.05, 0.04], bone: 'neck', k: 0.04, ...s }, ...both((q) => ({ from: [q * 0.03, 1.69, -0.06], to: [q * 0.035, 1.93, -0.04], r: 0.012, bone: 'neck', k: 0.014, ...s })), { ball: [0, 1.82, -0.05], r: [0.018, 0.028, 0.022], bone: 'neck', k: 0.015, ...s },
      // trousers, too short, held up with string
      { ball: [0, 1.06, 0.01], r: [0.145, 0.12, 0.105], bone: 'hips', k: 0.04, ...c }, { hoop: [0, 1.135, 0.012], r: [0.108, 0.014], flat: 1.4, color: 0xa09468, stuff: 'cloth', bone: 'hips', k: 0.012 },
      ...both((q, S) => [{ from: [q * 0.085, 1.02, 0], to: [q * 0.105, 0.56, -0.01], r: [0.085, 0.066], bone: `leg${S}`, k: 0.04, ...c }, { from: [q * 0.105, 0.56, -0.01], to: [q * 0.112, 0.3, 0.01], r: [0.066, 0.075], bone: `shin${S}`, k: 0.035, ...c },
        { from: [q * 0.112, 0.34, 0.012], to: [q * 0.11, 0.08, 0.03], r: [0.036, 0.026], bone: `shin${S}`, k: 0.012, ...s }, { ball: [q * 0.11, 0.05, 0.035], r: [0.034, 0.045, 0.042], bone: `foot${S}`, k: 0.02, ...s }, { from: [q * 0.11, 0.05, 0.02], to: [q * 0.125, 0.026, -0.14], r: [0.035, 0.026], bone: `foot${S}`, k: 0.025, ...s },
        ...[-2, -1, 0, 1, 2].map((n) => ({ from: [q * 0.123 + n * 0.0155, 0.022, -0.14], to: [q * 0.126 + n * 0.019, 0.016, -0.2 + Math.abs(n + q) * 0.008], r: [0.0115, 0.0095], bone: `foot${S}`, k: 0.007, ...s })),
        // arms down past the knees
        { ball: [q * 0.2, 1.675, 0.02], r: [0.058, 0.06, 0.055], bone: `arm${S}`, k: 0.05, ...s }, { from: [q * 0.205, 1.67, 0.02], to: [q * 0.268, 1.16, 0.03], r: [0.042, 0.03], bone: `arm${S}`, k: 0.03, ...s }, { ball: [q * 0.27, 1.16, 0.036], r: 0.038, bone: `fore${S}`, k: 0.02, ...s }, { from: [q * 0.27, 1.15, 0.03], to: [q * 0.298, 0.7, 0], r: [0.034, 0.02], bone: `fore${S}`, k: 0.02, ...s },
        ...[-0.012, 0.012].map((n) => ({ from: [q * 0.272, 1.05, -0.0 + n], to: [q * 0.298, 0.71, n], r: [0.014, 0.012], bone: `fore${S}`, k: 0.01, ...s })),
        ...hand([q * 0.3, 0.69, 0], q, S, { long: 0.25, r: 0.0105, palm: 0.036, color: 0xa39678, claw: 0.045 })]),
      // the head: a long skull with the skin gone tight, and a jaw that has come unhooked
      { ball: [0, y0 + 0.19, 0.0], r: [0.108, 0.13, 0.13], bone: 'head', k: 0.04, ...s }, { from: [0, y0 + 0.16, -0.06], to: [0, y0 + 0.055, -0.095], r: [0.07, 0.046], bone: 'head', k: 0.045, ...s },
      ...both((q) => [{ from: [q * 0.03, y0 + 0.205, -0.128], to: [q * 0.082, y0 + 0.19, -0.09], r: [0.016, 0.013], bone: 'head', k: 0.018, ...s }, { from: [q * 0.045, y0 + 0.1, -0.115], to: [q * 0.1, y0 + 0.125, -0.03], r: [0.017, 0.012], bone: 'head', k: 0.016, ...s }, { ball: [q * 0.112, y0 + 0.13, 0.02], r: [0.012, 0.035, 0.022], bone: 'head', k: 0.01, ...s }]),
      { from: [0, y0 + 0.17, -0.128], to: [0, y0 + 0.1, -0.148], r: [0.01, 0.014], bone: 'head', k: 0.018, ...s },
      // jaw, hanging
      ...both((q) => limb([[q * 0.082, y0 + 0.06, -0.01], [q * 0.074, y0 - 0.09, -0.055], [q * 0.035, y0 - 0.165, -0.115], [0, y0 - 0.172, -0.125]], [0.02, 0.022, 0.022, 0.024], { bone: 'jaw', k: 0.025, ...s })), ...both((q) => ({ from: [q * 0.075, y0 + 0.05, -0.05], to: [q * 0.066, y0 - 0.09, -0.075], r: [0.014, 0.012], bone: 'jaw', k: 0.03, ...s })),
      { ball: [0, y0 - 0.06, -0.02], r: [0.062, 0.1, 0.04], color: 0x2a0a0c, stuff: 'gore', bone: 'jaw', k: 0.02 },
      { ball: [0, y0 - 0.045, -0.115], r: [0.052, 0.1, 0.065], cut: true, k: 0.012, color: 0x1c0506, stuff: 'gore', wet: 0.9 },
      ...both((q) => ({ ball: [q * 0.047, y0 + 0.158, -0.13], r: [0.029, 0.034, 0.036], cut: true, k: 0.014, color: 0x120a0a })), ...both((q) => ({ ball: [q * 0.008, y0 + 0.088, -0.164], r: [0.005, 0.008, 0.012], cut: true, k: 0.004, color: INK })),
      ...both((q) => ({ ball: [q * 0.046, y0 + 0.155, -0.108], r: 0.0155, color: 0xb8b090, stuff: 'hard', wet: 1, bone: 'head', k: 0.003 })), 
      { from: [0, y0 - 0.12, -0.07], to: [0.008, y0 - 0.09, -0.15], r: [0.026, 0.014], color: 0x6a2428, stuff: 'gore', bone: 'jaw', k: 0.01 },
      ...teeth(11, (u) => [u * 0.05, y0 + 0.045 + u * u * 0.012, -0.143 + u * u * 0.045], 0.034, 0.0062, -1, 'head', 1), ...teeth(10, (u) => [u * 0.044, y0 - 0.142 + u * u * 0.03, -0.142 + u * u * 0.045], 0.032, 0.0058, 1, 'jaw', 4),
      // threads of skin still holding the mouth
      ...[[-0.044, 0.006], [0.036, -0.01], [0.049, 0.004]].map(([x, l]) => ({ from: [x, y0 + 0.045, -0.12], to: [x * 0.9 + l, y0 - 0.12, -0.115], r: 0.0035, color: 0x8a5048, stuff: 'gore', bone: 'jaw', k: 0.008 })),
      ...arc(13, (t, i) => ({ from: [(t - 0.5) * 0.15, y0 + 0.31 - (t - 0.5) ** 2 * 0.25, 0.0], to: [(t - 0.5) * 0.23, y0 + 0.02 - (i % 3) * 0.05, 0.085 - Math.abs(t - 0.5) * 0.12], r: [0.012, 0.0045], color: 0x16120f, stuff: 'cloth', rough: 0.3, wet: 0.7, bone: 'head', k: 0.006 })),
      { ball: [0.02, 1.35, -0.1], r: [0.1, 0.16, 0.08], paint: 0.55, color: 0x5c4a40, k: 0.1, ragged: 0.5 }, ...both((q) => ({ ball: [q * 0.047, y0 + 0.16, -0.13], r: 0.045, paint: 0.75, color: 0x3a2428, k: 0.05 })), { ball: [0, y0 - 0.1, -0.15], r: [0.07, 0.12, 0.06], paint: 0.6, color: 0x4a1414, k: 0.06, ragged: 1, wet: 0.8 },
      { from: [0, 0.3, 0], to: [0, 1.12, 0], r: 0.4, paint: 0.75, color: 0x2c343c, k: 0.02, where: (x, y, z) => (Math.sin(Math.atan2(x - Math.sign(x) * 0.1, z) * 9) > 0.35 ? 1 : 0) }, { ball: [0.05, 0.9, -0.1], r: [0.12, 0.2, 0.06], paint: 0.6, color: 0x3a2420, k: 0.08, ragged: 1 },
    ], spread: 0.5, regions: [{ min: [-0.3, -0.02, -0.3], max: [0.3, 0.92, 0.2], h: 0.0105 }, { min: [-0.36, 0.9, -0.2], max: [0.36, 1.8, 0.25], h: 0.0115 }, ...[[0.34, 1.12], [-1.12, -0.34]].map(([a, b]) => ({ min: [a, 0.35, -0.16], max: [b, 1.7, 0.2], h: 0.0078 })), { min: [-0.2, 1.78, -0.24], max: [0.2, 2.36, 0.2], h: 0.0056 }] } } };
  },

  // Ward sister. Starch and needles; under the bandages, nothing that should be able to smile.
  matron() {
    const DRESS = 0xb8bfae, WINE = 0x5a1a22, SKIN = 0x9c7468, y0 = 1.72, bones = [
      ['hips', null, 0, 1.0, 0], ['torso', 'hips', 0, 1.1, 0], ['chest', 'torso', 0, 1.36, 0], ['neck', 'chest', 0, 1.58, 0], ['head', 'neck', 0, 1.7, -0.01], ['jaw', 'head', 0, 1.765, 0.0],
      ...both((s, S) => [[`arm${S}`, 'chest', s * 0.2, 1.5, 0.01], [`fore${S}`, `arm${S}`, s * 0.27, 1.16, 0.02], [`hand${S}`, `fore${S}`, s * 0.3, 0.84, 0], [`grip${S}`, `hand${S}`, s * 0.3, 0.76, 0]]).flat(), ['skirt', 'hips', 0, 0.9, 0], ['hem', 'skirt', 0, 0.45, 0],
    ];
    const d = { color: DRESS, stuff: 'cloth' }, w = { color: WINE, stuff: 'cloth', rough: 0.4 }, s = { color: SKIN }, g = { color: MEAT, stuff: 'gore' };
    const cap = [{ box: [0, y0 + 0.31, 0.03], size: [0.23, 0.09, 0.13], rot: [0.16, 0, 0.06], round: 0.022, color: 0xc4ccbc, stuff: 'cloth', rough: 0.25, bone: 'head', k: 0.006 }, { box: [0.005, y0 + 0.318, -0.038], size: [0.06, 0.018, 0.012], rot: [0.16, 0, 0.06], round: 0.003, color: 0xa82020, stuff: 'hard', bone: 'head', k: 0.002 }, { box: [0.005, y0 + 0.318, -0.038], size: [0.018, 0.06, 0.012], rot: [0.16, 0, 0.06], round: 0.003, color: 0xa82020, stuff: 'hard', bone: 'head', k: 0.002 }];
    const wraps = (f) => arc(11, (t, i) => ({ hoop: [Math.sin(i * 2.3) * 0.006, y0 - 0.115 + t * 0.38, -0.006], r: [f(t), 0.0165], flat: 1.25, rot: [Math.sin(i * 1.9) * 0.24, 0, Math.cos(i * 2.7) * 0.2], color: i % 2 ? 0xb4a884 : 0xc4b994, stuff: 'wrap', k: 0.007 }));
    return { bones, layers: {
      body: { spread: 0.75, shapes: [
        { from: [0, 1.02, 0], to: [0, 0.5, 0], r: [0.15, 0.3], bone: 'skirt', k: 0.05, ...d, stuff: 'pleat' }, { from: [0, 0.5, 0], to: [0, 0.16, 0.01], r: [0.3, 0.37], bone: 'hem', k: 0.06, ...d, stuff: 'pleat' }, { box: [0, -0.2, 0], size: [2, 0.44, 2], round: 0.01, cut: true, k: 0.02, color: 0x1c1816, stuff: 'cloth' },
        { from: [0, 1.0, 0], to: [0, 1.17, 0], r: [0.135, 0.115], bone: 'torso', k: 0.05, ...w }, { ball: [0, 1.38, 0], r: [0.165, 0.2, 0.125], bone: 'chest', k: 0.06, ...w }, ...both((q) => ({ ball: [q * 0.07, 1.37, -0.09], r: [0.07, 0.075, 0.05], bone: 'chest', k: 0.04, ...w })), { hoop: [0, 1.06, 0], r: [0.13, 0.018], flat: 1.8, color: 0x2a1412, stuff: 'hard', bone: 'torso', k: 0.008 },
        // apron and its cross
        { box: [0, 0.68, -0.3], size: [0.37, 0.74, 0.5], round: 0.03, paint: 0.95, color: 0x4a4438, k: 0.012 }, { box: [0, 0.69, -0.3], size: [0.34, 0.73, 0.5], round: 0.03, paint: 1, color: 0xd0d2c0, k: 0.008 }, { box: [0, 1.33, -0.137], size: [0.21, 0.36, 0.03], rot: [-0.02, 0, 0], round: 0.012, bone: 'chest', k: 0.012, color: 0xc0c4b0, stuff: 'cloth', rough: 0.3 },
        { box: [0, 1.42, -0.158], size: [0.075, 0.022, 0.012], round: 0.003, color: 0xa82020, stuff: 'hard', bone: 'chest', k: 0.002 }, { box: [0, 1.42, -0.158], size: [0.022, 0.075, 0.012], round: 0.003, color: 0xa82020, stuff: 'hard', bone: 'chest', k: 0.002 },
        { from: [0, 1.5, 0.01], to: [0, 1.74, 0], r: [0.052, 0.042], bone: 'neck', k: 0.03, ...s }, { hoop: [0, 1.565, 0.004], r: [0.062, 0.017], flat: 1.7, color: 0xc4ccbc, stuff: 'cloth', rough: 0.2, bone: 'chest', k: 0.01 },
        ...both((q, S) => [{ ball: [q * 0.2, 1.5, 0.01], r: [0.085, 0.088, 0.08], bone: `arm${S}`, k: 0.03, ...w }, { from: [q * 0.215, 1.45, 0.012], to: [q * 0.268, 1.17, 0.02], r: [0.056, 0.04], bone: `arm${S}`, k: 0.03, ...w }, { from: [q * 0.268, 1.17, 0.02], to: [q * 0.288, 0.99, 0.01], r: [0.041, 0.044], bone: `fore${S}`, k: 0.025, ...w }, { hoop: [q * 0.29, 0.985, 0.01], r: [0.034, 0.013], flat: 1.6, color: 0xc4ccbc, stuff: 'cloth', rough: 0.2, bone: `fore${S}`, k: 0.008 },
          { from: [q * 0.29, 1.0, 0.01], to: [q * 0.3, 0.85, 0], r: [0.027, 0.021], bone: `fore${S}`, k: 0.012, ...s }, ...hand([q * 0.3, 0.85, 0], q, S, { long: 0.12, r: 0.0098, palm: 0.032, color: SKIN, claw: 0.02 }),
          // a syringe strapped along each finger
          ...[-1, 0, 1].map((n) => [{ from: [q * 0.314, 0.79, n * 0.026], to: [q * 0.31, 0.66, n * 0.032], r: 0.0105, color: n ? 0x88a890 : 0x7a2420, stuff: 'hard', wet: 1, bone: `grip${S}`, k: 0.003 }, { ball: [q * 0.314, 0.795, n * 0.026], r: [0.016, 0.004, 0.016], color: 0x9aa4a4, stuff: 'hard', wet: 0.9, bone: `grip${S}`, k: 0.002 }, { from: [q * 0.31, 0.66, n * 0.032], to: [q * 0.306, 0.49, n * 0.042 - 0.01], r: [0.0052, 0.0022], color: 0xa8b0b0, stuff: 'hard', wet: 1, bone: `grip${S}`, k: 0.002 }])]),
        // ---- The face: skinned, lidless, and grinning to the ears ----
        { ball: [0, y0 + 0.17, 0.02], r: [0.105, 0.115, 0.125], bone: 'head', k: 0.03, ...g }, { from: [0, y0 + 0.12, -0.05], to: [0, y0 + 0.055, -0.075], r: [0.066, 0.05], bone: 'head', k: 0.035, ...g },
        ...both((q) => [{ from: [q * 0.02, y0 + 0.175, -0.108], to: [q * 0.08, y0 + 0.18, -0.07], r: [0.014, 0.012], bone: 'head', k: 0.012, ...g }, { from: [q * 0.05, y0 + 0.085, -0.095], to: [q * 0.098, y0 + 0.11, -0.01], r: [0.017, 0.014], bone: 'head', k: 0.012, ...g }]),
        ...both((q) => limb([[q * 0.09, y0 + 0.06, 0.005], [q * 0.078, y0 - 0.03, -0.02], [q * 0.035, y0 - 0.075, -0.09], [0, y0 - 0.08, -0.1]], [0.021, 0.022, 0.019, 0.02], { bone: 'jaw', k: 0.016, ...g })), { ball: [0, y0 - 0.02, -0.03], r: [0.06, 0.05, 0.05], color: 0x380a0c, stuff: 'gore', bone: 'jaw', k: 0.02 },
        // the grin: a slot right round to where the ears were
        ...both((q) => limb([[0, y0 + 0.004, -0.125], [q * 0.05, y0 + 0.014, -0.105], [q * 0.088, y0 + 0.045, -0.045], [q * 0.1, y0 + 0.075, -0.005]], [0.03, 0.029, 0.02, 0.006], { cut: true, k: 0.007, color: 0x1c0405, stuff: 'gore', wet: 1 })),
        // eyes: one bulging with nothing to close over it, the other a hole with a stitch through it
        ...both((q) => ({ ball: [q * 0.044, y0 + 0.13, -0.108], r: [0.031, 0.029, 0.034], cut: true, k: 0.008, color: 0x140405, stuff: 'gore' })), { ball: [0.044, y0 + 0.13, -0.098], r: 0.027, color: 0xd0c8a8, stuff: 'hard', wet: 1, bone: 'head', k: 0.003 },
        { ball: [0.043, y0 + 0.129, -0.1235], r: [0.0085, 0.0085, 0.004], color: 0x0c0a08, stuff: 'hard', wet: 1, bone: 'head', k: 0.002 }, { ball: [0.044, y0 + 0.13, -0.098], r: 0.0272, paint: 0.8, color: 0x8a1c18, k: 0.004, where: (x, y, z) => (Math.abs(Math.sin(Math.atan2(y - 1.85, x - 0.044) * 5 + z * 90)) < 0.22 ? 1 : 0.12) },
        ...both((q) => ({ from: [q * 0.009, y0 + 0.082, -0.135], to: [q * 0.013, y0 + 0.05, -0.128], r: [0.007, 0.011], cut: true, k: 0.005, color: INK, stuff: 'gore' })),
        ...teeth(17, (u) => { const a = u * 1.25; return [Math.sin(a) * 0.094, y0 + 0.032 + u * u * 0.034, -0.012 - Math.cos(a) * 0.106]; }, 0.033, 0.0064, -1, 'head', 2), ...teeth(16, (u) => { const a = u * 1.18; return [Math.sin(a) * 0.088, y0 - 0.04 + u * u * 0.05, -0.012 - Math.cos(a) * 0.1]; }, 0.032, 0.006, 1, 'jaw', 5),
        // strings of cheek that still reach across, and rags of old bandage grown in
        ...both((q) => [0.052, 0.07, 0.084].map((x, i) => ({ from: [q * x, y0 + 0.07 + i * 0.012, -0.098 + i * 0.03], to: [q * (x - 0.004), y0 - 0.045 + i * 0.016, -0.082 + i * 0.03], r: [0.0055, 0.004], color: 0x8a2a26, stuff: 'gore', rough: 0.4, bone: 'jaw', k: 0.008 }))),
        ...[[-0.06, 0.22, -0.09, -0.1, 0.12, -0.05], [0.075, 0.24, -0.06, 0.11, 0.1, 0.0], [-0.09, 0.05, 0.06, -0.1, -0.12, 0.05], [0.08, 0.02, 0.07, 0.09, -0.16, 0.06], [0.02, 0.0, 0.1, 0.03, -0.2, 0.1]].map(([a, b, c, e, f, h]) => ({ from: [a, y0 + b, c], to: [e, y0 + f, h], r: [0.013, 0.006], color: 0xa89a74, stuff: 'wrap', bone: 'head', k: 0.008 })),
        ...arc(9, (t) => ({ from: [(t - 0.5) * 0.17, y0 + 0.24, 0.04], to: [(t - 0.5) * 0.24, y0 + 0.02, 0.125 - Math.abs(t - 0.5) * 0.1], r: [0.016, 0.005], color: 0x1c100c, stuff: 'cloth', rough: 0.3, wet: 0.6, bone: 'head', k: 0.008 })), ...cap,
        { ball: [0.03, y0 + 0.2, -0.02], r: [0.07, 0.06, 0.1], paint: 0.6, color: 0xb89c80, k: 0.04, ragged: 1.6 }, { ball: [0, 0.75, -0.3], r: [0.14, 0.26, 0.1], paint: 0.7, color: 0x4a1512, k: 0.08, ragged: 1.5 }, { ball: [0.06, 1.3, -0.17], r: [0.08, 0.1, 0.06], paint: 0.7, color: 0x5a1814, k: 0.05, ragged: 1.6 }, { ball: [0, 0, 0], r: [0.7, 0.3, 0.7], paint: 0.7, color: 0x2e2822, k: 0.25, ragged: 1 },
      ], regions: [{ min: [-0.52, 0, -0.52], max: [0.52, 0.92, 0.52], h: 0.0135 }, { min: [-0.36, 0.9, -0.3], max: [0.36, 1.64, 0.25], h: 0.011 }, ...[[0.34, 1.2], [-1.2, -0.34]].map(([a, b]) => ({ min: [a, 0.6, -0.16], max: [b, 1.6, 0.16], h: 0.0066 })), { min: [-0.16, 1.62, -0.2], max: [0.16, 2.12, 0.18], h: 0.005 }] },
      // The bandages, hung on their own so they can come off (scenes/monsters.js).
      wrap: { shapes: [...wraps((t) => 0.07 + Math.sin(Math.min(1, t * 1.02) * 2.45 + 0.4) * 0.064).map((x) => ({ ...x, bone: 'head' })), { ball: [0, y0 + 0.07, -0.004], r: [0.114, 0.2, 0.134], color: 0xa89c78, stuff: 'wrap', bone: 'head', k: 0.012 }, { ball: [0.043, y0 + 0.128, -0.142], r: [0.016, 0.022, 0.028], cut: true, k: 0.01, color: INK },
        { ball: [0.04, y0 + 0.1, -0.14], r: [0.035, 0.06, 0.04], paint: 0.8, color: 0x5a1612, k: 0.04, ragged: 1.4 }, { ball: [-0.03, y0 + 0.0, -0.14], r: [0.06, 0.025, 0.05], paint: 0.75, color: 0x5a1612, k: 0.03, ragged: 1.6 }], regions: [{ min: [-0.19, 1.56, -0.22], max: [0.19, 2.12, 0.2], h: 0.0066 }] },
    } };
  },

  // The site poured him by mistake. No eyes; two great horns to hear with.
  foreman() {
    const ROCK = 0x87817a, DARK = 0x5e5a54, VEST = 0xc05c14, TAPE = 0xb8b858, RUST = 0x6a3a1c, y0 = 1.72, bones = [
      ['hips', null, 0, 0.86, 0], ['torso', 'hips', 0, 1.0, 0], ['chest', 'torso', 0, 1.35, 0], ['head', 'chest', 0, 1.7, -0.16], ['jaw', 'head', 0, 1.74, -0.2],
      ...both((s, S) => [[`arm${S}`, 'chest', s * 0.5, 1.62, 0], [`fore${S}`, `arm${S}`, s * 0.64, 1.08, 0.02], [`hand${S}`, `fore${S}`, s * 0.67, 0.62, -0.02], [`grip${S}`, `hand${S}`, s * 0.67, 0.5, -0.02], [`leg${S}`, 'hips', s * 0.19, 0.8, 0], [`shin${S}`, `leg${S}`, s * 0.21, 0.44, -0.02], [`foot${S}`, `shin${S}`, s * 0.21, 0.12, 0.02]]).flat(),
    ];
    const r = { color: ROCK, stuff: 'stone' }, k = { color: DARK, stuff: 'stone' }, v = { color: VEST, stuff: 'cloth', rough: 0.6 };
    const horn = (q) => arc(7, (t) => ({ ball: [q * (0.13 + t * 0.27), y0 + 0.15 + t * t * 0.17, -0.12 - t * 0.09], r: 0.032 + t ** 1.8 * 0.125, color: 0xa07a2c, stuff: 'hard', rough: 0, bone: 'head', k: 0.045 }));
    return { bones, layers: { body: { shapes: [
      { ball: [0, 1.0, 0.0], r: [0.33, 0.27, 0.28], bone: 'torso', k: 0.08, ...r }, { ball: [0, 1.4, 0.02], r: [0.47, 0.33, 0.33], bone: 'chest', k: 0.12, ...r }, { ball: [0, 1.62, 0.12], r: [0.36, 0.2, 0.24], bone: 'chest', k: 0.12, ...r }, { ball: [0, 0.84, 0.0], r: [0.3, 0.17, 0.23], bone: 'hips', k: 0.06, color: 0x3c4048, stuff: 'cloth' },
      // the vest he was wearing, stretched and set into him
      { ball: [0, 1.4, 0.03], r: [0.485, 0.35, 0.365], bone: 'chest', k: 0.03, ...v }, { ball: [0, 1.17, 0.02], r: [0.4, 0.27, 0.335], bone: 'torso', k: 0.05, ...v }, { from: [0.02, 1.8, -0.36], to: [-0.02, 0.9, -0.4], r: [0.13, 0.085], cut: true, k: 0.03, ...k },
      ...[[-0.33, 1.72, -0.1, 0.12], [0.36, 1.68, 0.12, 0.13], [0.12, 1.16, -0.27, 0.08], [-0.16, 1.0, -0.24, 0.07], [0.22, 1.74, 0.24, 0.11]].map(([x, y, z, q], i) => ({ box: [x, y, z], size: [q * 1.5, q, q * 1.2], rot: [i, i * 2.1, i * 0.7], round: 0.012, bone: 'chest', k: 0.02, ...k })),
      ...[[-0.24, 1.7, 0.2, -0.34, 2.02, 0.34], [-0.1, 1.78, 0.24, -0.1, 2.08, 0.42], [0.28, 1.72, 0.2, 0.42, 1.98, 0.3], [0.06, 1.76, 0.26, 0.16, 1.97, 0.45]].map(([a, b, c, d, e, f]) => limb([[a, b, c], [(a + d) / 2 + 0.02, (b + e) / 2 + 0.03, (c + f) / 2 - 0.02], [d, e, f]], 0.013, { color: RUST, stuff: 'hard', bone: 'chest', k: 0.008 })),
      ...both((q, S) => [{ ball: [q * 0.5, 1.6, 0.01], r: [0.2, 0.2, 0.2], bone: `arm${S}`, k: 0.09, ...r }, { from: [q * 0.53, 1.55, 0.01], to: [q * 0.635, 1.1, 0.02], r: [0.155, 0.115], bone: `arm${S}`, k: 0.05, ...r }, { ball: [q * 0.645, 1.06, 0.03], r: 0.125, bone: `fore${S}`, k: 0.04, ...k }, { from: [q * 0.645, 1.04, 0.02], to: [q * 0.668, 0.66, -0.01], r: [0.12, 0.15], bone: `fore${S}`, k: 0.05, ...r },
        { from: [q * 0.19, 0.8, 0], to: [q * 0.21, 0.46, -0.01], r: [0.165, 0.135], bone: `leg${S}`, k: 0.04, color: 0x3c4048, stuff: 'cloth' }, { from: [q * 0.21, 0.46, -0.01], to: [q * 0.21, 0.2, 0.01], r: [0.13, 0.14], bone: `shin${S}`, k: 0.035, color: 0x34383e, stuff: 'cloth' }, { box: [q * 0.215, 0.1, -0.05], size: [0.27, 0.2, 0.42], round: 0.075, bone: `foot${S}`, k: 0.025, color: 0x5c4026, stuff: 'hard', rough: 0 }, { box: [q * 0.215, 0.015, -0.05], size: [0.29, 0.05, 0.45], round: 0.02, bone: `foot${S}`, k: 0.006, color: 0x14100e, stuff: 'hard' }]),
      // right: a block of paving still on its iron; left: a hand, more or less
      { box: [0.68, 0.42, -0.02], size: [0.4, 0.38, 0.4], rot: [0.05, 0.3, 0.06], round: 0.03, bone: 'handR', k: 0.035, ...r }, { box: [0.72, 0.3, 0.1], size: [0.3, 0.2, 0.24], rot: [0.5, 0.7, 0.3], round: 0.02, bone: 'handR', k: 0.02, ...k }, ...[[0.12, 0.12], [-0.1, 0.05], [0.02, -0.14]].map(([a, b]) => limb([[0.68 + a, 0.3, b], [0.69 + a * 1.2, 0.17, b * 1.3], [0.71 + a * 1.9, 0.09, b * 1.2]], 0.013, { color: RUST, stuff: 'hard', bone: 'handR', k: 0.006 })),
      { ball: [-0.67, 0.55, -0.02], r: [0.12, 0.15, 0.15], bone: 'handL', k: 0.05, ...r }, ...[-1, 0, 1].map((n) => [{ from: [-0.675, 0.46, n * 0.09 - 0.02], to: [-0.67, 0.32, n * 0.11 - 0.03], r: [0.05, 0.046], bone: 'gripL', k: 0.02, ...r }, { from: [-0.67, 0.32, n * 0.11 - 0.03], to: [-0.64, 0.2, n * 0.115 - 0.05], r: [0.046, 0.034], bone: 'gripL', k: 0.015, ...k }]), { from: [-0.66, 0.54, -0.13], to: [-0.62, 0.4, -0.22], r: [0.052, 0.04], bone: 'gripL', k: 0.02, ...r },
      // the head: a lump, a crack for a mouth, the hat he died in
      { ball: [0, y0 + 0.06, -0.2], r: [0.165, 0.2, 0.17], bone: 'head', k: 0.06, ...r, rough: 0.4 }, { box: [0, y0 - 0.075, -0.26], size: [0.28, 0.11, 0.23], round: 0.04, bone: 'jaw', k: 0.02, ...r, rough: 0.4 }, { box: [0, y0 + 0.11, -0.345], size: [0.25, 0.05, 0.06], rot: [0.2, 0, 0.05], round: 0.02, bone: 'head', k: 0.03, ...k }, { ball: [0, y0 + 0.05, -0.36], r: [0.034, 0.045, 0.03], bone: 'head', k: 0.03, ...r },
      ...limb([[-0.15, y0 - 0.0, -0.3], [-0.08, y0 - 0.028, -0.37], [-0.02, y0 - 0.006, -0.38], [0.05, y0 - 0.03, -0.375], [0.15, y0 + 0.012, -0.3]], [0.02, 0.04, 0.038, 0.042, 0.018], { cut: true, k: 0.01, color: 0x0c0806, stuff: 'gore' }),
      ...teeth(7, (u) => [u * 0.115, y0 + 0.02 - Math.abs(u) * 0.004, -0.355 + u * u * 0.055], 0.036, 0.0115, -1, 'head', 3).map((t) => ({ ...t, color: 0xc8bfa0, stuff: 'stone', rough: 0.1 })), ...teeth(6, (u) => [u * 0.1, y0 - 0.05, -0.355 + u * u * 0.05], 0.036, 0.0115, 1, 'jaw', 6).map((t) => ({ ...t, color: 0xb8ae90, stuff: 'stone', rough: 0.1 })),
      { ball: [0, y0 + 0.17, -0.17], r: [0.2, 0.15, 0.215], color: 0xc89018, stuff: 'hard', bone: 'head', k: 0.012, fine: 1e-6 }, { ball: [0, y0 + 0.155, -0.2], r: [0.225, 0.016, 0.26], color: 0xc89018, stuff: 'hard', bone: 'head', k: 0.012 }, { box: [0, y0 + 0.3, -0.16], size: [0.05, 0.045, 0.3], round: 0.02, color: 0xc89018, stuff: 'hard', bone: 'head', k: 0.02 },
      ...both(horn), ...both((q) => ({ ball: [q * 0.47, y0 + 0.36, -0.245], r: [0.1, 0.125, 0.125], rot: [0, 0, q * 0.5], cut: true, k: 0.012, color: 0x0c0806, stuff: 'hard' })),
      ...[1.22, 1.44].map((y) => ({ box: [0, y, 0], size: [1.2, 0.06, 1], round: 0.001, paint: 0.95, color: TAPE, k: 0.004, where: (x, yy, z) => (Math.abs(x) > 0.1 + Math.max(0, z) && Math.abs(x) < 0.47 ? 1 : 0) })), { ball: [0.12, y0 + 0.28, -0.22], r: 0.09, paint: 0.8, color: 0x3c3020, k: 0.06, ragged: 2 }, { ball: [0, y0 - 0.1, -0.36], r: [0.1, 0.12, 0.08], paint: 0.75, color: 0x3a1c10, k: 0.06, ragged: 1.4, wet: 0.5 }, { ball: [0, 0, 0], r: [1, 0.35, 1], paint: 0.6, color: 0x4a4034, k: 0.3, ragged: 1 },
    ], spread: 0.4, regions: [{ min: [-1.45, -0.02, -0.46], max: [1.45, 1.6, 0.5], h: 0.0175 }, { min: [-0.8, 1.56, -0.5], max: [0.8, 2.24, 0.52], h: 0.0125 }] } } };
  },

  // Pale and wet and much too long, and it walks on hands.
  grub() {
    const SKIN = 0xc6ae92, PINK = 0xa87868, N = 7, R = [0.27, 0.35, 0.38, 0.37, 0.33, 0.26, 0.17], z = (i) => (i - 1) * 0.4, bones = [
      ...arc(N, (_, i) => [`seg${i}`, null, 0, R[i] * 0.98 + 0.06, z(i)]), ['head', null, 0, 0.36, -0.62], ['jaw', 'head', 0, 0.28, -0.66],
      ...arc(N - 1, (_, i) => both((s, S) => [`foot${S}${i}`, `seg${i}`, s * R[i] * 0.78, R[i] * 0.62, z(i)])).flat(),
    ], s = { color: SKIN };
    const foot = (i) => both((q, S) => { const b = `foot${S}${i}`, x = q * R[i] * 0.78, e = q * (R[i] * 1.02 + 0.07); return [{ from: [x, R[i] * 0.62, z(i)], to: [e, 0.2, z(i) + 0.02], r: [0.05, 0.03], bone: b, k: 0.04, ...s }, { from: [e, 0.2, z(i) + 0.02], to: [e + q * 0.01, 0.045, z(i) - 0.02], r: [0.032, 0.022], bone: b, k: 0.016, ...s }, { ball: [e + q * 0.015, 0.026, z(i) - 0.05], r: [0.034, 0.02, 0.04], bone: b, k: 0.014, ...s }, ...[-1.5, -0.5, 0.5, 1.5].map((n) => ({ from: [e + q * 0.015 + n * 0.017, 0.018, z(i) - 0.075], to: [e + q * 0.02 + n * 0.031, 0.012, z(i) - 0.15 + Math.abs(n) * 0.01], r: [0.0115, 0.008], bone: b, k: 0.007, ...s })), { from: [e - q * 0.012, 0.022, z(i) - 0.04], to: [e - q * 0.052, 0.013, z(i) - 0.085], r: [0.012, 0.009], bone: b, k: 0.008, ...s }]; });
    return { bones, layers: { body: { shapes: [
      ...arc(N, (_, i) => [{ ball: [0, R[i] * 0.95 + 0.06, z(i)], r: [R[i], R[i] * 0.9, 0.275], bone: `seg${i}`, k: 0.05, ...s }, ...both((q) => ({ ball: [q * R[i] * 0.66, R[i] * 1.35 + 0.05, z(i) + 0.03], r: [0.07, 0.05, 0.08], bone: `seg${i}`, k: 0.05, color: 0xd6c6a4 })), ...arc(3, (t, n) => ({ ball: [Math.sin(i * 3 + n * 2.1) * R[i] * 0.6, R[i] * (1.72 - 0.1 * n) + 0.05, z(i) + (n - 1) * 0.09], r: 0.026 + 0.012 * Math.sin(i + n * 3), bone: `seg${i}`, k: 0.02, color: 0xd8c890, wet: 1 }))]),
      ...arc(N - 1, (_, i) => foot(i)),
      // the front end: lips, and then teeth, and then more teeth
      { ball: [0, 0.37, -0.64], r: [0.235, 0.23, 0.2], bone: 'head', k: 0.08, ...s }, { hoop: [0, 0.35, -0.8], r: [0.15, 0.036], rot: [Math.PI / 2, 0, 0], bone: 'head', k: 0.035, color: PINK, wet: 0.8 }, { from: [-0.08, 0.215, -0.79], to: [0.08, 0.215, -0.79], r: 0.036, bone: 'jaw', k: 0.04, color: PINK, wet: 0.8 },
      { from: [0, 0.35, -0.86], to: [0, 0.35, -0.58], r: [0.135, 0.07], cut: true, k: 0.02, color: 0x2a0709, stuff: 'gore', wet: 1 },
      ...[[15, 0.128, -0.8, 0.055], [12, 0.108, -0.735, 0.05], [9, 0.085, -0.67, 0.04]].flatMap(([n, r, zz, l], row) => arc(n, (_, i) => { const a = (i / n) * 6.283 + row * 0.2, q = l * (0.75 + 0.4 * Math.abs(Math.sin(i * 5.1))); return { from: [Math.cos(a) * r, 0.35 + Math.sin(a) * r, zz], to: [Math.cos(a) * (r - q), 0.35 + Math.sin(a) * (r - q), zz - 0.025], r: [0.0115, 0.0035], color: i % 3 ? BONE : 0xa08848, stuff: 'tooth', bone: Math.sin(a) < -0.3 ? 'jaw' : 'head', k: 0.004 }; })),
      // too many eyes, human ones
      ...[[-0.115, 0.535, 0.028], [0.12, 0.525, 0.032], [-0.045, 0.57, 0.019], [0.05, 0.575, 0.016], [-0.185, 0.47, 0.02], [0.195, 0.455, 0.022], [0.0, 0.545, 0.013]].flatMap(([x, y, r]) => { const f = [x * 1.0, y, -0.735 + Math.abs(x) * 0.42 + (y - 0.52) * 0.9]; return [{ ball: f, r: r * 1.45, bone: 'head', k: 0.014, color: PINK, wet: 0.8 }, { ball: [f[0], f[1] + r * 0.2, f[2] - r * 0.95], r: r * 0.98, cut: true, k: 0.004, color: 0x300c0c }, { ball: [f[0], f[1] + r * 0.15, f[2] - r * 0.5], r, color: 0xcac4a4, stuff: 'hard', wet: 1, bone: 'head', k: 0.002 }, { ball: [f[0], f[1] + r * 0.2, f[2] - r * 1.42], r: [r * 0.36, r * 0.36, r * 0.16], color: INK, stuff: 'hard', wet: 1, bone: 'head', k: 0.001 }]; }),
      ...arc(N, (_, i) => ({ hoop: [0, R[i] * 0.95 + 0.06, z(i) + 0.2], r: [R[i] * 0.88, 0.05], rot: [Math.PI / 2, 0, 0], paint: 0.6, color: 0x6a443c, k: 0.06, ragged: 0.8 })), { ball: [0, 0.05, 0.8], r: [0.6, 0.16, 2], paint: 0.6, color: 0x5c4634, k: 0.15, ragged: 1 }, { ball: [0, 0.35, -0.82], r: [0.19, 0.19, 0.1], paint: 0.5, color: 0x6a1c1c, k: 0.05, ragged: 1 },
    ], regions: [{ min: [-0.56, 0, -0.42], max: [0.56, 0.86, 2.3], h: 0.0165 }, { min: [-0.44, 0, -0.95], max: [0.44, 0.78, -0.4], h: 0.0088 }] } } };
  },

  // Came to a funeral. Stayed. Its face went on the wrong way up.
  mourner() {
    const SHROUD = 0x5a5a62, VEIL = 0x74727a, PALE = 0xa8a894, y0 = 1.72, bones = [
      ['hips', null, 0, 1.0, 0], ['torso', 'hips', 0, 1.1, 0], ['chest', 'torso', 0, 1.4, 0], ['head', 'chest', 0, 1.68, -0.02], ['jaw', 'head', 0, 1.8, -0.05],
      ...both((s, S) => [[`arm${S}`, 'chest', s * 0.2, 1.54, 0.02], [`fore${S}`, `arm${S}`, s * 0.29, 1.12, 0.02], [`hand${S}`, `fore${S}`, s * 0.31, 0.74, 0], [`grip${S}`, `hand${S}`, s * 0.31, 0.67, 0]]).flat(), ['skirt', 'hips', 0, 0.9, 0.02], ['hem', 'skirt', 0, 0.45, 0.04],
    ];
    const c = { color: SHROUD, stuff: 'shroud' }, v = { color: VEIL, stuff: 'shroud', rough: 0.55 }, s = { color: PALE }, turnOver = (list) => list.flat(9).map((q) => { const f = ([x, y, z]) => [x, 2 * (y0 + 0.06) - y, z]; return { ...q, ...(q.ball && { ball: f(q.ball) }), ...(q.from && { from: f(q.from), to: f(q.to) }), ...(q.rot && { rot: q.rot.map((a) => -a) }) }; });
    return { bones, layers: { body: { shapes: [
      { from: [0, 1.2, 0.02], to: [0, 0.6, 0.03], r: [0.15, 0.24], bone: 'skirt', k: 0.08, ...c }, { from: [0, 0.6, 0.03], to: [0, 0.12, 0.08], r: [0.24, 0.3], bone: 'hem', k: 0.08, ...c, rough: 1.6 }, { ball: [0, 1.42, 0.03], r: [0.2, 0.25, 0.14], bone: 'chest', k: 0.08, ...c },
      // hem in rags
      ...arc(15, (t, i) => { const a = i * 0.419 + 0.1, l = 0.16 + 0.2 * Math.abs(Math.sin(i * 4.7)); return { from: [Math.sin(a) * 0.29, 0.2, 0.08 + Math.cos(a) * 0.29], to: [Math.sin(a + 0.12) * 0.35, 0.05 - l, 0.1 + Math.cos(a + 0.12) * 0.36], r: [0.075, 0.008], bone: 'hem', k: 0.05, ...c, rough: 0.5 }; }), { from: [0, -0.4, 0.06], to: [0, 0.2, 0.05], r: [0.34, 0.1], cut: true, k: 0.05, color: 0x08090a, stuff: 'shroud' },
      // the front has come open on a cage of ribs
      { ball: [0, 1.3, -0.16], r: [0.095, 0.2, 0.13], cut: true, k: 0.03, color: 0x0a0a0b, stuff: 'gore', wet: 0.4 }, { from: [0, 1.12, -0.02], to: [0, 1.5, -0.02], r: 0.022, ...s, bone: 'chest', k: 0.01 }, ...arc(6, (t, i) => both((q) => limb([[q * 0.006, 1.46 - i * 0.05, -0.02], [q * 0.075, 1.47 - i * 0.052, -0.05], [q * 0.07, 1.445 - i * 0.052, -0.115], [q * 0.016, 1.43 - i * 0.05, -0.138]], [0.009, 0.0095, 0.0085, 0.006], { ...s, bone: 'chest', k: 0.007 }))),
      ...both((q, S) => [{ ball: [q * 0.19, 1.53, 0.02], r: [0.09, 0.09, 0.085], bone: `arm${S}`, k: 0.06, ...c }, { from: [q * 0.21, 1.5, 0.02], to: [q * 0.29, 1.12, 0.02], r: [0.066, 0.062], bone: `arm${S}`, k: 0.04, ...c }, { from: [q * 0.29, 1.12, 0.02], to: [q * 0.31, 0.88, 0.03], r: [0.062, 0.095], bone: `fore${S}`, k: 0.04, ...c }, { from: [q * 0.31, 0.74, 0.03], to: [q * 0.305, 0.98, 0.02], r: [0.1, 0.045], cut: true, bone: `fore${S}`, k: 0.02, color: 0x08090a, stuff: 'shroud' }, ...[0, 1, 2, 3].map((n) => ({ from: [q * 0.31 + Math.sin(n * 1.6) * 0.08, 0.88, 0.03 + Math.cos(n * 1.6) * 0.08], to: [q * 0.315 + Math.sin(n * 1.6) * 0.09, 0.66 - (n % 2) * 0.09, 0.05 + Math.cos(n * 1.6) * 0.09], r: [0.026, 0.005], bone: `fore${S}`, k: 0.02, ...c, rough: 0.2 })),
        { from: [q * 0.295, 1.08, 0.02], to: [q * 0.31, 0.74, 0], r: [0.022, 0.0155], bone: `fore${S}`, k: 0.01, ...s }, ...hand([q * 0.31, 0.745, 0], q, S, { long: 0.21, r: 0.0082, palm: 0.029, color: PALE, nail: 0x2c2820, claw: 0.035 })]),
      // hood and veil round a face that has run like wax
      { ball: [0, y0 + 0.13, 0.03], r: [0.145, 0.2, 0.165], bone: 'head', k: 0.06, ...v }, { from: [0, y0 + 0.08, 0.04], to: [0, 1.5, 0.05], r: [0.13, 0.15], bone: 'head', k: 0.06, ...v }, ...both((q) => ({ from: [q * 0.12, y0 + 0.14, -0.06], to: [q * 0.15, 1.42, -0.08], r: [0.03, 0.022], bone: 'head', k: 0.035, ...v })), { from: [-0.09, y0 + 0.28, -0.08], to: [0.09, y0 + 0.28, -0.08], r: 0.03, bone: 'head', k: 0.05, ...v },
      { ball: [0, y0 + 0.1, -0.13], r: [0.092, 0.17, 0.12], cut: true, k: 0.025, color: 0x070708, stuff: 'gore', wet: 0 },
      ...turnOver([{ ball: [0, y0 + 0.17, -0.055], r: [0.08, 0.095, 0.08], bone: 'head', k: 0.02, ...s }, { from: [0, y0 + 0.13, -0.08], to: [0, y0 + 0.045, -0.095], r: [0.056, 0.04], bone: 'head', k: 0.04, ...s }, ...both((q) => ({ from: [q * 0.05, y0 + 0.08, -0.09], to: [q * 0.036, y0 - 0.12, -0.1], r: [0.018, 0.0155], bone: 'jaw', k: 0.03, ...s })), { from: [-0.03, y0 - 0.125, -0.112], to: [0.03, y0 - 0.125, -0.112], r: 0.02, bone: 'jaw', k: 0.025, ...s }, { ball: [0, y0 - 0.04, -0.05], r: [0.045, 0.09, 0.03], bone: 'jaw', color: 0x0c0809, stuff: 'gore', k: 0.015 },
      { from: [0, y0 + 0.028, -0.135], to: [0, y0 - 0.088, -0.14], r: [0.024, 0.031], cut: true, k: 0.014, color: 0x070405, stuff: 'gore', wet: 0.8 }, ...both((q) => ({ ball: [q * 0.035, y0 + 0.145, -0.13], r: [0.021, 0.031, 0.034], rot: [0, 0, q * 0.35], cut: true, k: 0.012, color: 0x060506, stuff: 'gore' })), ...both((q) => ({ ball: [q * 0.007, y0 + 0.082, -0.142], r: [0.0045, 0.011, 0.012], cut: true, k: 0.004, color: INK })), ...both((q) => ({ from: [q * 0.012, y0 + 0.195, -0.13], to: [q * 0.062, y0 + 0.165, -0.105], r: [0.01, 0.009], bone: 'head', k: 0.012, ...s })),
      ...teeth(6, (u) => [u * 0.02, y0 + 0.034, -0.133 + u * u * 0.01], 0.018, 0.0036, -1, 'head', 2), ...[-0.024, 0.002, 0.019].map((x) => ({ from: [x, y0 + 0.03, -0.125], to: [x * 1.15, y0 - 0.1, -0.128], r: 0.0026, bone: 'jaw', k: 0.006, ...s }))]),
      ...arc(13, (t, i) => { const a = (t - 0.5) * 4.4, x = Math.sin(a) * 0.155, z = 0.02 - Math.cos(a) * 0.17, y = y0 + 0.27 + Math.cos(i * 2.4) * 0.012; return [{ ball: [x, y, z], r: [0.03, 0.022, 0.03], rot: [i, i * 2, 0], color: [0x6a2a30, 0x8a7a58, 0x54303c, 0x4a4a30][i % 4], stuff: 'gore', wet: 0, bone: 'head', k: 0.006 }, { from: [x, y, z], to: [x * 1.25 + Math.sin(i * 5) * 0.02, y + 0.045 * Math.cos(i * 3), z * 1.25], r: [0.007, 0.003], color: 0x3c3a22, stuff: 'hard', wet: 0, bone: 'head', k: 0.004 }]; }),
      // it has been crying for some time
      ...both((q) => ({ from: [q * 0.036, y0 - 0.03, -0.15], to: [q * 0.04, y0 - 0.17, -0.12], r: [0.012, 0.007], paint: 0.95, color: 0x0a090a, k: 0.008, ragged: 0.7, wet: 1 })), { ball: [0, 0.1, 0], r: [0.7, 0.4, 0.7], paint: 0.6, color: 0x3c342a, k: 0.4, ragged: 1.2 },
    ], spread: 0.6, regions: [{ min: [-0.46, -0.36, -0.42], max: [0.46, 0.92, 0.6], h: 0.0145 }, { min: [-0.36, 0.9, -0.26], max: [0.36, 1.6, 0.32], h: 0.0115 }, ...[[0.34, 1.1], [-1.1, -0.34]].map(([a, b]) => ({ min: [a, 0.4, -0.2], max: [b, 1.6, 0.25], h: 0.0078 })), { min: [-0.24, 1.56, -0.24], max: [0.24, 2.12, 0.26], h: 0.0062 }] } } };
  },
};
