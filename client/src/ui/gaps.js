// What you look through while you hide: every kind of hiding place has its own hole, named by the piece
// in the level (shared/constants/lockers.js). The door stays where it is while your eyes move, so the
// hole slides across the picture. Drawn once as a flat shape and then only moved.
const NS = 'http://www.w3.org/2000/svg'; // one unit is a hundredth of the window's height; 0, 0 is straight out
const box = (x0, y0, x1, y1, r = 1) => `M${x0 + r} ${y0}H${x1 - r}Q${x1} ${y0} ${x1} ${y0 + r}V${y1 - r}Q${x1} ${y1} ${x1 - r} ${y1}H${x0 + r}Q${x0} ${y1} ${x0} ${y1 - r}V${y0 + r}Q${x0} ${y0} ${x0 + r} ${y0}Z`;
const round = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
const line = (d, c, w, more = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${more}/>`;
const bolt = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="#020302" stroke-width="0.8"/><path d="M${x - r * 0.6} ${y - r * 0.2}L${x + r * 0.6} ${y + r * 0.2}" stroke="#020302" stroke-width="0.7"/>`;
const list = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
// Loose pencil strokes, the same every time.
const hatch = (n, c, seed = 1) => { let a = seed; const r = () => (a = (a * 16807) % 2147483647) / 2147483647; return `<path fill="none" stroke="${c}" stroke-width="0.45" d="${list(n, () => { const x = r() * 260 - 130, y = r() * 150 - 75, l = 3 + r() * 7; return `M${x.toFixed(1)} ${y.toFixed(1)}l${l.toFixed(1)} ${(-l * 0.8).toFixed(1)}`; })}"/>`; };
const almond = (s) => `M${s * 4.5} 3Q${s * 17} ${-21} ${s * 35} ${-11}Q${s * 47} ${-4} ${s * 54} 1Q${s * 40} 18 ${s * 23} 16Q${s * 11} 14 ${s * 4.5} 3Z`;

// hole: what you see through. tone: the door inside, almost black. lip: its lit edge. under, over: more of it.
const LOOKS = {
  slats: () => ({ tone: '#080b0b', lip: '#273030', hole: list(6, (i) => box(-58, -40.5 + i * 14, 58, -32 + i * 14, 1.6)), over: list(6, (i) => line(`M-57 ${-31.2 + i * 14}H57`, '#1b2424', 1.6)) + line('M-66 -80V80M66 -80V80', '#141b1b', 1.4) }),
  punched: () => { const at = []; for (let j = -3; j <= 3; j++) for (let i = -4; i <= 4; i++) at.push([i * 14.4 + (j % 2 ? 7.2 : 0), j * 12.6]); return { tone: '#090c0b', lip: '#29322d', hole: at.map(([x, y]) => round(x, y, 6.1)).join(''), over: line('M-76 -80V80M76 -80V80M-76 50H76M-76 -50H76', '#161d1a', 1.4) }; },
  curtain: () => ({ tone: '#12070a', lip: '#34161c', hole: 'M-9 -90C-15 -50 -10 -30 -17 -8C-22 14 -18 30 -27 90L22 90L22 -90Z',
    over: `${line(list(7, (i) => `M${-14 - i * 13} -90C${-22 - i * 13} -40 ${-14 - i * 14} 0 ${-26 - i * 14} 90`), '#060204', 5)}${line(list(7, (i) => `M${-20 - i * 13} -90C${-28 - i * 13} -40 ${-20 - i * 14} 0 ${-33 - i * 14} 90`), '#2a1016', 1.2)}<path d="M22 -90H200V90H22Z" fill="#0a0a0c"/>${line('M25 -90V90', '#2a2a30', 1.4)}${line('M34 -90V90', '#030304', 2)}${list(5, (i) => bolt(29.5, -48 + i * 24, 1.4, '#17171b'))}` }),
  hatch: () => ({ tone: '#0d0a06', lip: '#3a2d15', hole: 'M-40 32V-10A40 32 0 0 1 40 -10V32Z',
    over: `${list(5, (i) => { const x = -26 + i * 13, y = -10 - Math.sqrt(1 - (x / 40) ** 2) * 32; return line(`M${x} ${y}V32`, '#050403', 3.4) + line(`M${x - 0.7} ${y}V32`, '#4a3a1c', 0.8); })}${line('M-40 8H40', '#050403', 2.6)}<path d="M-54 32H54L62 44H-62Z" fill="#171108"/>${line('M-54 32H54', '#4a3a1c', 0.9)}${line('M-47 32V-10A47 39 0 0 1 47 -10V32', '#241b0c', 1.6)}` }),
  keyhole: () => ({ tone: '#100609', lip: '#4a3716', hole: 'M-13 5A21 21 0 1 1 13 5L19 39H-19Z', over: `${line('M-20 8A29 29 0 1 1 20 8L28 47H-28Z', '#2b1f0c', 2)}${line('M-24 9.500A33 33 0 1 1 24 9.500L33 51H-33Z', '#050203', 1.6)}${[[0, -50], [-43, 46], [43, 46]].map(([x, y]) => bolt(x, y, 2.6, '#2b1f0c')).join('')}` }),
  eyes: () => ({ tone: '#0e0a05', lip: '#54401a', hole: almond(-1) + almond(1),
    over: `${line('M-58 -18Q-34 -38 -6 -19M58 -18Q34 -38 6 -19', '#2e220c', 3.2)}${line('M-52 1L-72 9M52 1L72 9', '#2e220c', 2.4)}${line(list(9, (i) => `M-120 ${-78 + i * 7}L-78 ${-72 + i * 6}M120 ${-78 + i * 7}L78 ${-72 + i * 6}`), '#1d1608', 2.2)}${line('M-3 6Q-7 24 -8 34M3 6Q7 24 8 34', '#1d1608', 1.4)}` }),
  plank: () => ({ tone: '#0b0704', lip: '#3a2616', hole: 'M-84 -3L-62 -13L-51 -10L-38 -17L-20 -13L-9 -18L8 -14L22 -19L41 -13L55 -16L80 -8L71 -2L78 3L52 7L44 4L30 12L14 8L-4 14L-19 9L-33 13L-49 6L-60 9L-71 3ZM-30 34L-6 31L22 33L-4 36.500Z',
    over: `${line('M-140 26Q-60 21 0 26T140 24M-140 -34Q-50 -39 10 -34T140 -37M-140 47Q-40 44 40 48T140 46M-140 -56H140', '#1c1109', 1.1)}${line('M-140 21.500H-40Q0 24 40 22L140 21', '#030201', 2)}${line('M-51 -10L-58 -20M22 -19L30 -27M30 12L35 20M-19 9L-25 17', '#2a1a0d', 0.9)}${bolt(-92, 14, 2, '#1d1a17')}${bolt(94, 12, 2, '#1d1a17')}` }),
  ajar: () => ({ tone: '#0a0e10', lip: '#3a484d', hole: 'M-15 -100L-13 100H19L15 -100Z',
    over: `${line('M-20 -100L-18 100', '#151c1f', 7)}${line('M-24.500 -100L-22.500 100', '#2b363a', 0.9)}${line('M21 -100L25 100', '#1b2326', 4)}${line(list(16, (i) => `M${-14.5 + (i % 3)} ${-50 + i * 6.7}l${3 + (i * 7) % 5} ${(i % 2 ? 1 : -1) * 1.6}M${16 + i * 0.12} ${-47 + i * 6.7}l${-2 - (i * 5) % 5} ${i % 2 ? -1.6 : 1.2}`), '#63777c', 0.8)}${line('M40 -14H62V20H40Z', '#1c2528', 1.6)}` }),
  porthole: () => ({ tone: '#070a0e', lip: '#2c3a46', hole: round(0, 0, 41), over: `${line(round(0, 0, 47), '#141c24', 9)}${line(round(0, 0, 52.5), '#2a3742', 0.9)}${list(12, (i) => bolt(Math.cos(i * 0.5236) * 47, Math.sin(i * 0.5236) * 47, 1.9, '#25313b'))}${line('M-34 -23L-17 -12L-20 -1L-6 6M-17 -12L-8 -22M-20 -1L-30 5', 'rgba(150,176,186,0.4)', 0.5)}${line('M-31 -14A34 34 0 0 1 -10 -32.500', 'rgba(150,176,186,0.16)', 3)}` }),
  visor: () => ({ tone: '#0a0807', lip: '#3a2f29', hole: 'M-47 -13L-5 -11V12L-45 13ZM5 -11L47 -13L45 13L5 12Z',
    over: `${[[-38, -21, 1], [-25, -21, 1], [-12, -20, 1], [14, -20, 1], [28, -21, 1], [40, -21, 1], [-32, 21, -1], [-17, 21, -1], [19, 21, -1], [35, 21, -1]].map(([x, y, s]) => `<path d="M${x - 2.6} ${y}L${x} ${y + s * 14.5}L${x + 2.6} ${y}Z" fill="#0d0a09" stroke="#4a3b33" stroke-width="0.6"/>`).join('')}${line('M-90 -26H90M-90 26H90M0 -26V26', '#1c1613', 1.8)}${list(9, (i) => bolt(-64 + i * 16, -32, 1.7, '#231b17') + bolt(-64 + i * 16, 32, 1.7, '#231b17'))}` }),
};

// How far a hole gives way when a hand forces it: how much bigger, and how far down (vh). Narrow ones give more, or you would never see the hand.
const BENT = { eyes: [1.5, 12], visor: [1.7, 12], plank: [1.9, 12], slats: [2.6, 0], punched: [1.3, 0], hatch: [0.6, 6] };

export function createGaps(root) {
  const made = {}; let now = null, forced = 0;
  function make(kind) {
    const { tone, lip, hole, over = '' } = LOOKS[kind](), svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '-200 -100 400 200'); svg.setAttribute('aria-hidden', 'true');
    // The edge is too close to your eyes to be sharp: it fades, then the lit lip.
    const door = `M-400 -300H400V300H-400Z${hole}`;
    svg.innerHTML = `<clipPath id="door-${kind}"><path clip-rule="evenodd" d="${door}"/></clipPath><path fill="${tone}" fill-rule="evenodd" d="${door}"/><g clip-path="url(#door-${kind})" opacity="0.55">${hatch(260, lip, kind.length * 7919 + 3)}</g>${line(hole, 'rgba(0,0,0,0.28)', 5)}${line(hole, 'rgba(0,0,0,0.5)', 2.8)}${line(hole, lip, 0.7)}${over}`;
    root.append(svg); return svg;
  }
  return {
    // kind: which hole, or null when you are not in one. yaw, pitch: how far you have turned from straight out. reach: something is forcing its way in.
    update(dt, kind, yaw = 0, pitch = 0, reach = false) {
      if (kind !== now) { if (now) made[now].style.display = 'none'; if (kind) (made[kind] ||= make(kind)).style.display = ''; now = kind; root.hidden = !kind; forced = 0; }
      if (!kind) return;
      forced += ((reach ? 1 : 0) - forced) * (1 - Math.exp(-3 * dt));
      const x = Math.tan(yaw) * 38, y = Math.tan(pitch) * 38, [grow, sink] = BENT[kind] || [0.55, 0], k = 1 + forced * grow, shake = forced * 0.5;
      made[kind].style.transform = `translate3d(${(x + (Math.random() - 0.5) * shake).toFixed(2)}vh, ${(y + forced * sink + (Math.random() - 0.5) * shake).toFixed(2)}vh, 0) scale(${k.toFixed(3)})`;
    },
  };
}
