// The key room of each kind of place: one big room that is always there, looks like nothing else
// and holds what the place is about. Everything stands in the middle, at least 2.1 m from the
// walls, so doors can be anywhere.
//
// Each builder gets k: L and S (inside length and width), h, rng, and
//   b(kind, u0, u1, y0, y1, v0, v1)   a box. u runs along the room, v across, both from the middle
//   solid / over / noGo / pit         floor taken; a ceiling at y to walk under; where monsters don't walk; a hole
//   climb / hide / gear               somewhere to stand; to crouch under; to use (shared/sim/places.js)
//   slope(kind, u, rise, v0, v1, thick)   a ramp from u towards +u, up (or down to the floor, if rise is negative).
//                                     Returns where it ends
const ring = (k, kind, deep, y, thick = 0.25) => { // a gallery all along the walls
  const u = k.L / 2, v = k.S / 2, mid = (a, b) => k.climb(a, y, b, y);
  for (const s of [-1, 1]) {
    k.b(kind, -u, u, y - thick, y, Math.min(s * v, s * (v - deep)), Math.max(s * v, s * (v - deep)));
    k.b(kind, Math.min(s * u, s * (u - deep)), Math.max(s * u, s * (u - deep)), y - thick, y, -v + deep, v - deep);
    k.over(-u, u, Math.min(s * v, s * (v - deep)), Math.max(s * v, s * (v - deep)), y - thick); k.over(Math.min(s * u, s * (u - deep)), Math.max(s * u, s * (u - deep)), -v + deep, v - deep, y - thick);
    mid(0, s * (v - deep / 2)); mid(s * (u - deep / 2), 0);
  }
};
const both = (f) => { f(-1); f(1); };
const span = (a, b) => [Math.min(a, b), Math.max(a, b)];

export const UPSTAIRS = 3.8; // m: the second floor, where there is one
export const WHEEL = { r: 3.2, y: 4.35, cars: 8, turn: 0.24, half: 0.62, drop: 0.95 }; // turn: radians a second. drop: a car's floor below where it hangs

export const KEY_ROOMS = {
  // The seance parlour: a round floor under a chandelier, eight chairs, and a board that answers.
  house(k) {
    k.b('ledge', -1.5, 1.5, 0, 0.26, -2.9, 2.9); both((s) => { k.b('ledge', ...span(s * 1.5, s * 2.9), 0, 0.26, -1.5, 1.5); both((t) => k.b('ledge', ...span(s * 1.5, s * 2.3), 0, 0.26, ...span(t * 1.5, t * 2.3))); });
    k.b('cabinet', -0.22, 0.22, 0.26, 0.98, -0.22, 0.22); k.b('cabinet', -0.55, 0.55, 0.98, 1.06, -1.05, 1.05); both((s) => k.b('cabinet', ...span(s * 0.55, s * 1.05), 0.98, 1.06, -0.55, 0.55));
    k.gear('board', [0, 1.07, 0], [0, 1], { away: 2.35 });
    for (const [u, v, s, t] of [[1.55, 0, 1, 0], [-1.55, 0, -1, 0], [0, 1.55, 0, 1], [0, -1.55, 0, -1]]) {
      k.b('fabric', u - 0.23, u + 0.23, 0.26, 0.72, v - 0.23, v + 0.23);
      k.b('cabinet', ...(s ? [...span(u + s * 0.23, u + s * 0.3), 0.26, 1.35, v - 0.23, v + 0.23] : [u - 0.23, u + 0.23, 0.26, 1.35, ...span(v + t * 0.23, v + t * 0.3)]));
    }
    both((s) => both((t) => { // four columns, and curtains drawn round half of it
      const u = s * 3.2, v = t * 3.2;
      k.b('stone', u - 0.32, u + 0.32, 0, 0.4, v - 0.32, v + 0.32); k.b('cabinet', u - 0.2, u + 0.2, 0.4, k.h - 0.5, v - 0.2, v + 0.2); k.b('gilt', u - 0.3, u + 0.3, k.h - 0.5, k.h - 0.2, v - 0.3, v + 0.3);
      k.solid(u - 0.32, u + 0.32, v - 0.32, v + 0.32);
      k.b('curtain', ...span(s * 2.88, s * 1.7), 0, 3.1, ...span(t * 3.14, t * 3.26)); k.solid(...span(s * 2.88, s * 1.7), ...span(t * 3.14, t * 3.26));
    }));
    both((t) => k.b('gilt', -2.9, 2.9, 3.1, 3.2, t * 3.2 - 0.05, t * 3.2 + 0.05));
    k.b('iron', -0.03, 0.03, 3.4, k.h, -0.03, 0.03); k.b('gilt', -0.8, 0.8, 3.3, 3.4, -0.06, 0.06); both((t) => k.b('gilt', -0.06, 0.06, 3.3, 3.4, ...span(t * 0.06, t * 0.8)));
    k.solid(-1.85, 1.85, -1.85, 1.85);
  },

  // The operating theatre: rows of seats going up all round, so everybody could watch.
  hospital(k) {
    both((s) => {
      k.b('stone', ...span(s * 2.6, s * 3.25), 0, 0.7, -3.4, 3.4); k.b('stone', ...span(s * 3.25, s * 3.9), 0, 1.4, -3.4, 3.4); k.b('rail', ...span(s * 2.62, s * 2.68), 1.3, 1.36, -3.4, 3.4);
      for (const v of [-3.3, 0, 3.3]) k.b('metal', ...span(s * 2.62, s * 2.68), 0.7, 1.3, v - 0.03, v + 0.03);
      k.solid(...span(s * 2.6, s * 3.9), -3.4, 3.4); k.climb(s * 3.575, 1.4, 1.5); k.climb(s * 3.575, 1.4, -1.5);
    });
    k.b('enamel', -0.25, 0.25, 0, 0.72, -0.35, 0.35); k.b('sheet', -0.4, 0.4, 0.72, 0.86, -1, 1); k.climb(0, 0.86, 0);
    k.b('metal', -0.08, 0.08, 2.8, k.h, -0.08, 0.08); k.b('enamel', -0.75, 0.75, 2.6, 2.8, -0.35, 0.35); k.b('enamel', -0.35, 0.35, 2.6, 2.8, 0.35, 0.75); k.b('enamel', -0.35, 0.35, 2.6, 2.8, -0.75, -0.35); k.over(-0.75, 0.75, -0.75, 0.75, 2.6);
    k.solid(-0.6, 0.6, -1.1, 1.1);
    k.b('metal', -0.95, -0.9, 0, 0.8, 1.45, 1.5); k.b('metal', -0.45, -0.4, 0, 0.8, 1.45, 1.5); k.b('enamel', -1, -0.35, 0.8, 0.85, 1.2, 1.75); k.b('metal', -0.95, -0.9, 0, 0.8, 1.68, 1.73); k.b('metal', -0.45, -0.4, 0, 0.8, 1.68, 1.73); k.solid(-1, -0.35, 1.2, 1.75);
    k.b('metal', 0.95, 1.25, 0, 0.08, -0.15, 0.15); k.b('metal', 1.08, 1.12, 0.08, 1.95, -0.02, 0.02); k.solid(0.9, 1.3, -0.2, 0.2); k.gear('drip', [1.1, 1.7, 0], [0, 1]);
  },

  // Three storeys of scaffolding in a shell with no roof. The way up to the second floor.
  construction(k) {
    ring(k, 'ledge', 2, UPSTAIRS);
    const pole = (u, v, y) => { k.b('pole', u - 0.05, u + 0.05, 0, y, v - 0.05, v + 0.05); k.solid(u - 0.05, u + 0.05, v - 0.05, v + 0.05); };
    const e = k.L / 2 - 2;
    k.b('ledge', -3.2, -0.6, 1.72, 1.9, -1.3, 1.3); k.b('ledge', -0.6, 2, UPSTAIRS - 0.18, UPSTAIRS, -1.3, 1.3); k.b('ledge', 2, e, UPSTAIRS - 0.18, UPSTAIRS, -0.5, 0.5);
    for (const v of [-1.24, 1.24]) { pole(-3.14, v, 1.72); pole(-0.68, v, 1.72); pole(-0.5, v, UPSTAIRS - 0.18); pole(1.94, v, UPSTAIRS - 0.18); }
    k.b('pole', -0.55, 1.9, 1.05, 1.13, -1.38, -1.3); k.b('pole', -0.55, 1.9, 2.2, 2.28, 1.3, 1.38); k.b('pole', -3.09, -0.73, 0.95, 1.03, -1.38, -1.3);
    both((t) => k.b('pole', -0.6, 2, UPSTAIRS + 0.95, UPSTAIRS + 1.02, ...span(t * 1.24, t * 1.3))); for (const u of [-0.55, 1.95]) both((t) => k.b('pole', u - 0.04, u + 0.04, UPSTAIRS, UPSTAIRS + 0.95, ...span(t * 1.22, t * 1.3)));
    k.b('crate', -3.2, -2, 0, 1, 1.4, 2.6); k.solid(-3.2, -2, 1.4, 2.6); k.over(-3.2, -0.6, -1.3, 1.3, 1.72); k.over(-0.6, e, -1.3, 1.3, UPSTAIRS - 0.18);
    k.solid(-3.2, 2, -1.3, 1.3); k.climb(-2.6, 1, 2); k.climb(-1.9, 1.9, 0);
    k.steps([[-2.6, 1, 2], [-1.9, 1.9, 0.3], [0.7, UPSTAIRS, 0], [k.L / 2 - 1, UPSTAIRS, 0]]);
    k.b('hazard', 0.2, 1.4, 0, 0.9, 2, 3.2); k.solid(0.2, 1.4, 2, 3.2); k.climb(0.8, 0.9, 2.6); // the generator that has been running since Friday
  },

  // A station nobody has been able to find on the plan. The train is still in it.
  tunnel(k) {
    const u = Math.min(6.4, k.L / 2 - 2.2), w = 1.45, doors = [-u * 0.5, u * 0.5], f = 0.24, top = 2.5;
    k.b('metal', -u, u, 0, f, -w, w); k.b('metal', -u, u, top, top + 0.16, -w, w); k.b('iron', -u + 0.3, u - 0.3, top + 0.16, top + 0.4, -0.7, 0.7); k.over(-u, u, -w, w, top);
    both((s) => {
      k.b('hazard', ...span(s * u, s * (u - 0.1)), f, 1.15, -w, w); k.b('metal', ...span(s * u, s * (u - 0.1)), 2.15, top, -w, w); both((t) => k.b('metal', ...span(s * u, s * (u - 0.1)), 1.15, 2.15, ...span(t * w, t * (w - 0.3))));
      const wall = (a, b) => { k.b('hazard', a, b, f, 1.15, ...span(s * w, s * (w - 0.08))); k.b('metal', a, b, 2.15, top, ...span(s * w, s * (w - 0.08))); for (const x of [a + 0.06, (a + b) / 2, b - 0.06]) k.b('metal', x - 0.06, x + 0.06, 1.15, 2.15, ...span(s * w, s * (w - 0.08))); };
      wall(-u + 0.1, doors[0] - 0.75); wall(doors[0] + 0.75, doors[1] - 0.75); wall(doors[1] + 0.75, u - 0.1);
      for (const [a, b] of [[-u + 0.4, doors[0] - 1], [doors[0] + 1, doors[1] - 1], [doors[1] + 1, u - 0.4]]) if (b - a > 0.6) { k.b('fabric', a, b, f, f + 0.46, ...span(s * (w - 0.08), s * (w - 0.55))); if (s > 0) k.climb((a + b) / 2, f + 0.46, s * (w - 0.32)); }
    });
    for (const x of [-u * 0.5, 0, u * 0.5]) k.b('pole', x - 0.025, x + 0.025, f, top, -0.025, 0.025);
    k.solid(-u, u, -w, w);
    both((s) => { const x = s * (u * 0.5); k.b('stone', x - 0.3, x + 0.3, 0, k.h, ...span(s * 2.05, s * 2.55)); k.solid(x - 0.3, x + 0.3, ...span(s * 2.05, s * 2.55)); });
    k.b('hazard', u * 0.5 - 0.28, u * 0.5 + 0.28, 0.85, 1.75, 2.55, 2.68); k.solid(u * 0.5 - 0.3, u * 0.5 + 0.3, 2.55, 2.7); k.gear('breaker', [u * 0.5, 1.3, 2.7], [0, 1]);
  },

  // Barnaby's Burrow: a climbing frame with tubes to crawl through, a slide, and a ball pit.
  arcade(k) {
    const post = (u, v, y, c) => k.b(c, u - 0.07, u + 0.07, 0, y, v - 0.07, v + 0.07);
    k.b('ledge', -4.9, -2.6, 1.72, 1.9, -1.6, 1.6); k.over(-4.9, -2.6, -1.6, 1.6, 1.72);
    for (const [u, c] of [[-4.83, 'game'], [-2.67, 'game2']]) both((t) => { post(u, t * 1.53, 1.72, c); k.b(c, u - 0.07, u + 0.07, 1.9, 3.8, ...span(t * 1.46, t * 1.6)); });
    k.b('stripe', -5, -2.5, 3.8, 3.9, -1.7, 1.7);
    both((t) => { // the tubes, either side of the slide
      const c = t > 0 ? 'game3' : 'game', v = t * 2.6;
      k.b(c, -2.2, 1.4, 0, 0.92, v - 0.62, v - 0.5); k.b(c, -2.2, 1.4, 0, 0.92, v + 0.5, v + 0.62); k.b('ledge', -2.2, 1.4, 0.92, 1.04, v - 0.62, v + 0.62); k.solid(-2.2, 1.4, v - 0.62, v + 0.62); k.hide(-0.4, v); k.climb(-0.4, 1.04, v);
    });
    const end = k.slope('marquee', -2.6, -1.9, -0.55, 0.55, 0.16); k.solid(-4.9, end, -1.6, 1.6);
    k.b('crate', -4.3, -3.3, 0, 0.95, 1.65, 2.65); k.solid(-4.3, -3.3, 1.65, 2.65); k.climb(-3.75, 1.9, 0); k.climb(-3.8, 0.95, 2.15); k.steps([[-3.8, 0.95, 2.15], [-3.75, 1.9, 0.7]]);
    const p0 = Math.max(end + 0.1, 2.05), p1 = 5; // the pit
    k.b('game2', p0, p1, 0, 0.42, -1.8, -1.6); k.b('game2', p0, p1, 0, 0.42, 1.6, 1.8); k.b('game', p1 - 0.2, p1, 0, 0.42, -1.6, 1.6); k.solid(p0, p1, -1.8, 1.8); k.gear('balls', [(p0 + p1) / 2, 0.2, 0], [0, 1], { w: p1 - p0 - 0.3, d: 3.1 });
  },

  // The auditorium. The seats still face the stage, and so does whoever was in them.
  theatre(k) {
    const a = -k.L / 2 + 2.15, b = a + 3.6, w = Math.min(4.6, k.S / 2 - 2.15);
    k.b('wood', a, b, 0, 0.95, -w, w); k.climb((a + b) / 2, 0.95, 0); k.climb(a + 0.8, 0.95, -w + 1.4); k.solid(a, b, -w, w);
    both((t) => { k.b('gilt', b - 0.5, b, 0.95, 5, ...span(t * w, t * (w - 0.5))); k.b('curtain', b - 0.35, b - 0.1, 0.95, 4.2, ...span(t * (w - 0.5), t * (w - 1.7))); k.b('curtain', a, a + 0.12, 0.95, 4.6, ...span(t * w, t * 0.4)); });
    k.b('gilt', b - 0.5, b, 5, 5.5, -w, w); k.b('curtain', b - 0.35, b - 0.1, 4.2, 5, -w + 0.5, w - 0.5); k.b('wood', b + 0.05, b + 0.75, 0, 0.48, -0.7, 0.7); k.solid(b, b + 0.75, -0.7, 0.7);
    const last = k.L / 2 - 4; let n = 0;
    for (let u = b + 2; u < last && n < 5; u += 1.35, n++) both((t) => { k.b('fabric', u - 0.26, u + 0.24, 0, 0.46, ...span(t * 0.65, t * w)); k.b('fabric', u + 0.24, u + 0.36, 0, 1.05, ...span(t * 0.65, t * w)); k.solid(u - 0.26, u + 0.36, ...span(t * 0.65, t * w)); });
    const u = k.L / 2 - 2.65; // the control desk, at the back
    k.b('cabinet', u - 0.45, u + 0.45, 0, 0.9, -1.3, 1.3); k.b('metal', u - 0.2, u + 0.4, 0.9, 1.25, -1.2, -0.4); k.solid(u - 0.45, u + 0.45, -1.3, 1.3); k.gear('desk', [u, 1, 0.4], [1, 0]); k.climb(u, 0.9, 0.95);
  },

  // The insect hall: a rotunda of pillars, with the biggest beetle ever found in the middle.
  museum(k) {
    for (const [u, v] of [[4.2, 1.75], [1.75, 4.2]]) both((s) => both((t) => { k.b('stone', s * u - 0.4, s * u + 0.4, 0, 0.3, t * v - 0.4, t * v + 0.4); k.b('stone', s * u - 0.27, s * u + 0.27, 0.3, k.h - 0.6, t * v - 0.27, t * v + 0.27); k.b('stone', s * u - 0.42, s * u + 0.42, k.h - 0.6, k.h - 0.25, t * v - 0.42, t * v + 0.42); k.solid(s * u - 0.4, s * u + 0.4, t * v - 0.4, t * v + 0.4); }));
    k.b('ledge', -2, 2, 0, 0.8, -1.1, 1.1); k.solid(-2.4, 2.4, -1.5, 1.5); k.climb(1.75, 0.8, 0.8);
    k.b('gilt2', -1.1, 0.7, 1.25, 1.95, -0.7, 0.7); k.b('gilt2', -0.9, 0.5, 1.95, 2.2, -0.45, 0.45); k.b('bone', 0.7, 1.25, 1.2, 1.7, -0.5, 0.5); k.b('bone', 1.25, 1.6, 1.25, 1.55, -0.3, 0.3); both((t) => { k.b('bone', 1.6, 2.2, 1.35, 1.45, ...span(t * 0.12, t * 0.24)); for (const u of [-0.8, -0.1, 0.6]) { k.b('bone', u - 0.05, u + 0.05, 1.3, 1.4, ...span(t * 0.7, t * 1)); k.b('bone', u - 0.05, u + 0.05, 0.8, 1.4, ...span(t * 1.0, t * 1.09)); } });
    for (const [u, v, fu, fv] of [[0, 3.4, 0, 1], [0, -3.4, 0, -1], [3.5, 0, 1, 0], [-3.5, 0, -1, 0]]) { const [a, c] = fu ? [0.3, 0.6] : [0.6, 0.3]; k.b('cabinet', u - a, u + a, 0, 0.85, v - c, v + c); k.b('hidden', u - a, u + a, 0.85, 1.25, v - c, v + c); k.solid(u - a, u + a, v - c, v + c); k.gear('bugs', [u, 0.85, v], [fu, fv]); }
  },

  // The chapel. The rope still goes up to the bell, and the bell still goes a long way.
  graveyard(k) {
    const u0 = -k.L / 2 + 2.2, u1 = k.L / 2 - 2.2;
    for (let u = u0 + 0.4, n = 0; u < u1 - 4.6 && n < 5; u += 1.55, n++) both((t) => { k.b('wood', u - 0.22, u + 0.22, 0.4, 0.48, ...span(t * 0.75, t * 3)); k.b('wood', u - 0.3, u - 0.22, 0, 1.05, ...span(t * 0.75, t * 3)); both((s) => k.b('wood', u - 0.22, u + 0.22, 0, 0.4, ...span(t * (1.875 + s * 1.125), t * (1.875 + s * 1.045)))); k.solid(u - 0.3, u + 0.22, ...span(t * 0.75, t * 3)); });
    both((t) => { for (const u of [u0 + 1.1, u1 - 3.4]) { k.b('stone', u - 0.3, u + 0.3, 0, k.h, ...span(t * 3.2, t * 3.75)); k.solid(u - 0.3, u + 0.3, ...span(t * 3.2, t * 3.75)); } });
    k.b('stone', u1 - 2.3, u1, 0, 0.28, -2.4, 2.4); k.solid(u1 - 2.3, u1, -2.4, 2.4); k.b('stone', u1 - 1.3, u1 - 0.4, 0.28, 1.2, -1.1, 1.1); k.b('sheet', u1 - 1.34, u1 - 0.36, 1.2, 1.24, -0.5, 0.5); k.solid(u1 - 1.35, u1 - 0.35, -1.1, 1.1); k.climb(u1 - 0.85, 1.2, 0.8);
    k.b('cabinet', u1 - 0.12, u1, 0.28, 3.6, -0.14, 0.14); k.b('cabinet', u1 - 0.12, u1, 2.5, 2.78, -0.75, -0.14); k.b('cabinet', u1 - 0.12, u1, 2.5, 2.78, 0.14, 0.75); k.solid(u1 - 0.12, u1, -0.2, 0.2);
    k.gear('bell', [u1 - 2.9, 1.2, 0], [-1, 0], { high: k.h });
  },

  // The wheel. Nothing else reaches the gallery: ride up, and get off at the right moment.
  fair(k) {
    ring(k, 'ledge', 2, UPSTAIRS);
    const r = WHEEL.r, y = WHEEL.y;
    k.b('game', -r - 0.6, r + 0.6, 0, 0.14, -1.5, 1.5); k.b('ledge', -r - 0.6, r + 0.6, 0.14, 0.2, -1.5, 1.5);
    both((t) => { k.b('iron', -0.14, 0.14, 0.2, y + 0.2, ...span(t * 1.05, t * 1.25)); both((s) => k.b('iron', ...span(s * 0.14, s * 1.6), 0.2, 0.4, ...span(t * 1.05, t * 1.25))); });
    k.b('iron', -0.1, 0.1, y - 0.1, y + 0.1, -1.05, 1.05);
    k.solid(-r - 0.8, r + 0.8, -1.7, 1.7); k.noGo(-r - 0.4, r + 0.4, -1, 1); k.gear('wheel', [0, y, 0], [0, 1]);
  },

  // A hill indoors, or what was indoors. Walk up it; with a sled you are down before it has turned round.
  snow(k) {
    const w = Math.min(3.6, k.S / 2 - 2.2), rise = k.L > 18 ? 4.6 : 3.2, u0 = -k.L / 2 + 2.2, end = k.slope('snow', u0, rise, -w, w, 0.7), back = k.L / 2 - 2.15;
    if (end + 1.2 > back) return false;
    k.b('snow', end, back, 0, rise, -w, w); k.solid(u0, back, -w, w); k.hill(u0, end, back, -w, w, rise);
    for (const f of [0.18, 0.5, 0.82]) both((t) => { const u = u0 + (end - u0) * f, y = rise * f; k.b('pole', u - 0.03, u + 0.03, y - 0.1, y + 1.5, ...span(t * w, t * (w - 0.06))); k.b('fabric', u + 0.03, u + 0.4, y + 1.2, y + 1.48, ...span(t * (w - 0.02), t * (w - 0.04))); }); // flags up both sides
    k.climb((end + back) / 2, rise, w - 1, rise); k.gear('sled', [(end + back) / 2, rise, -w + 1], [-1, 0]);
    both((t) => k.b('ice', back - 0.5, back, rise, rise + 1.1, ...span(t * w, t * (w - 0.6)))); k.b('pole', back - 0.35, back - 0.27, rise, rise + 3, -0.04, 0.04); k.b('fabric', back - 1.1, back - 0.35, rise + 2.4, rise + 2.9, -0.02, 0.02);
    return true;
  },

  // The core. It hums. The walk round it is out of reach of most things.
  ship(k) {
    k.b('hull2', -1.3, 1.3, 0, 0.5, -1.3, 1.3); k.b('glow', -0.62, 0.62, 0.5, k.h - 0.9, -0.62, 0.62); k.b('hull2', -1.3, 1.3, k.h - 0.9, k.h, -1.3, 1.3);
    both((s) => both((t) => k.b('hull', ...span(s * 0.72, s * 1), 0.5, k.h - 0.9, ...span(t * 0.72, t * 1))));
    for (const y of [1.6, 3.6]) if (y < k.h - 1.2) { both((s) => { k.b('hull', ...span(s * 0.66, s * 1.1), y, y + 0.14, -0.7, 0.7); k.b('hull', -0.66, 0.66, y, y + 0.14, ...span(s * 0.66, s * 1.1)); }); }
    k.solid(-1.3, 1.3, -1.3, 1.3);
    both((s) => { // the catwalk, and what holds it up
      k.b('ledge', -4.4, 4.4, 2.2, 2.4, ...span(s * 4.4, s * 3)); k.b('ledge', ...span(s * 4.4, s * 3), 2.2, 2.4, -3, 3); k.over(-4.4, 4.4, ...span(s * 4.4, s * 3), 2.2); k.over(...span(s * 4.4, s * 3), -3, 3, 2.2);
      both((t) => { k.b('hull', ...span(s * 4.35, s * 4.1), 0, 2.2, ...span(t * 4.35, t * 4.1)); k.solid(...span(s * 4.35, s * 4.1), ...span(t * 4.35, t * 4.1)); }); k.climb(0, 2.4, s * 3.7);
    });
    k.b('crate', -2.5, -1.5, 0, 1, 1.75, 2.9); k.solid(-2.5, -1.5, 1.75, 2.9); k.climb(-2, 1, 2.3); k.steps([[-2, 1, 2.3], [-2, 2.4, 3.7]]);
    k.b('hull', 1.6, 2.7, 0, 0.95, -2.6, -1.9); k.b('glow', 1.7, 2.6, 0.95, 1, -2.5, -2.1); k.solid(1.6, 2.7, -2.6, -1.9);
  },

  // The Styx: right through the building, wall to wall. Too wide to step over; not too wide to jump.
  underworld(k) {
    const u = k.L / 2 - 4.3, w = 1.55;
    k.pit('water', -u, u, -w, w); k.solid(-u, u, -w, w); k.river(-u, u, w);
    both((s) => { // a dock at either end
      both((t) => { k.b('pole', ...span(s * (u + 0.05), s * (u + 0.2)), 0, 1, ...span(t * 1.35, t * 1.5)); k.b('ember', ...span(s * (u + 0.04), s * (u + 0.21)), 1, 1.18, ...span(t * 1.33, t * 1.52)); k.solid(...span(s * (u + 0.05), s * (u + 0.2)), ...span(t * 1.35, t * 1.5)); });
      k.gear('dock', [s * (u + 0.1), 0.9, 0], [s, 0], { end: s > 0 ? 1 : 0 });
    });
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * u * 0.5, t = i % 2 ? 1 : -1, y = 2.2 + k.rng() * 1.6; k.b('basalt', x - 0.35, x + 0.35, k.h - y, k.h, ...span(t * 0.4, t * 1.1)); }
  },
};
