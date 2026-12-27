// The icon on a phone's home screen: the worker's helmet, looking at you, in pen strokes.
//   node tools/make-icon.mjs   -> client/public/app/icon-*.png
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const strokes = (n, x0, y0, w, h, angle, color, wide) => Array.from({ length: n }, () => { const x = x0 + rnd() * w, y = y0 + rnd() * h, l = 30 + rnd() * 90, a = angle + (rnd() - 0.5) * 0.2; return `<path d="M${x} ${y}l${Math.cos(a) * l} ${Math.sin(a) * l}" stroke="${color}" stroke-width="${wide * (0.5 + rnd())}" opacity="${0.25 + rnd() * 0.5}"/>`; }).join('');
const art = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" stroke-linecap="round"><defs><radialGradient id="g" cx=".5" cy=".42" r=".7"><stop offset="0" stop-color="#1c5030"/><stop offset=".6" stop-color="#0a2415"/><stop offset="1" stop-color="#020804"/></radialGradient><clipPath id="c"><path d="M256 96c78 0 126 56 126 134v210H130V230c0-78 48-134 126-134z"/></clipPath></defs>
<rect width="512" height="512" fill="url(#g)"/>${strokes(120, -40, -40, 560, 560, 0.95, '#000', 5)}
<path d="M256 96c78 0 126 56 126 134v210c0 90-252 90-252 0V230c0-78 48-134 126-134z" fill="#e0a92c"/><g clip-path="url(#c)">${strokes(90, 290, 80, 120, 380, 2.3, '#3a2406', 6)}${strokes(50, 330, 80, 80, 380, 0.8, '#3a2406', 6)}${strokes(40, 120, 390, 260, 70, 2.3, '#3a2406', 5)}<path d="M120 412h280" stroke="#17181b" stroke-width="20"/></g>
<rect x="156" y="176" width="200" height="118" rx="52" fill="#050d0a" stroke="#17181b" stroke-width="14"/><g fill="#7dff6a"><rect x="200" y="212" width="26" height="42"/><rect x="286" y="212" width="26" height="42"/></g>
<path d="M256 96c78 0 126 56 126 134v210M130 440V230c0-78 48-134 126-134" fill="none" stroke="#0b0705" stroke-width="10"/></svg>`;
mkdirSync('client/public/app', { recursive: true });
const browser = await chromium.launch();
try {
  for (const size of [180, 192, 512]) { const page = await browser.newPage({ viewport: { width: size, height: size } }); await page.setContent(`<body style="margin:0"><div style="width:${size}px;height:${size}px">${art}</div>`); await page.screenshot({ path: `client/public/app/icon-${size}.png` }); await page.close(); }
} finally { await browser.close(); }
