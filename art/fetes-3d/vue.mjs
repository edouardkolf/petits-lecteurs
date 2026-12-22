import { build } from 'esbuild'; import { createRequire } from 'node:module'; import { writeFileSync } from 'node:fs';
const { chromium } = createRequire('/home/claude/da-pl/package.json')('@playwright/test');
const [, , src, out, w = 1200, h = 700, ...ts] = process.argv;
await build({ entryPoints: [src], bundle: true, outfile: '/tmp/f3d.js', format: 'iife', loader: { '.webp': 'dataurl', '.json': 'json' }, logLevel: 'error' });
writeFileSync('/tmp/f3d.html', '<!doctype html><meta charset=utf8><style>body{margin:0;overflow:hidden}</style><body><script src="f3d.js"></script>');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +(process.env.DPR ?? 1) }); p.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 600))); p.on('pageerror', (e) => console.log(String(e.stack).slice(0, 600)));
await p.addInitScript(() => { for (const c of [WebGL2RenderingContext]) { const q = c.prototype.getParameter; c.prototype.getParameter = function (k) { return k === 37446 ? 'essai' : q.call(this, k); }; } const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, o) { return g.call(this, k, o && { ...o, failIfMajorPerformanceCaveat: false }); }; }); await p.goto('file:///tmp/f3d.html'); await p.waitForFunction(() => document.title === 'pret', null, { timeout: 120000 });
if (!ts.length) await p.screenshot({ path: out }); else for (const [i, t] of ts.entries()) { await p.evaluate((t) => window.aller(t), +t); await p.screenshot({ path: out.replace('.png', `-${String(i).padStart(2, '0')}.png`) }); }
await b.close(); process.exit(0);
