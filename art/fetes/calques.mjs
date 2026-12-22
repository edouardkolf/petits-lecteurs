// Prépare les fêtes de fin de niveau en relief : chaque scène SVG garde son squelette animé, et chaque morceau rigide
// (tout ce qui bouge d'un bloc) devient une image à gonfler. Étape 1 sur 2, voir tout.sh.
//   node art/fetes/calques.mjs <dossier de travail> [scène…]
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const [work, ...only] = process.argv.slice(2);
mkdirSync(`${work}/calques`, { recursive: true });
const N = 512;
const server = await createServer({ server: { port: 5795, fs: { strict: false } }, logLevel: 'error' });
await server.listen();
const chrome = '/usr/bin/google-chrome';
const browser = await chromium.launch(existsSync(chrome) ? { executablePath: chrome, args: ['--no-sandbox'] } : {});
const page = await browser.newPage();
page.on('pageerror', (e) => console.error(String(e)));
await page.goto(server.resolvedUrls.local[0], { waitUntil: 'commit', timeout: 120000 }); await page.waitForTimeout(1500);
await page.evaluate(() => { document.body.innerHTML = '<div id="s"></div>'; });

/** Rend chaque forme du SVG seule, sur un carré de N px : un calque par forme. */
const layersOf = (svg) => page.evaluate(async ([src, N]) => {
  const root = new DOMParser().parseFromString(src, 'image/svg+xml').documentElement;
  const leaves = [...root.querySelectorAll('path,circle,ellipse,rect,polygon,polyline,line')].filter((e) => !e.closest('defs,clipPath,mask'));
  leaves.forEach((e, i) => e.setAttribute('data-k', i));
  root.setAttribute('width', N); root.setAttribute('height', N);
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); const res = [];
  for (let i = 0; i < leaves.length; i += 1) {
    const one = root.cloneNode(true); one.querySelectorAll('[data-k]').forEach((e) => { if (Number(e.getAttribute('data-k')) !== i) e.remove(); });
    const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(one)); await img.decode();
    g.clearRect(0, 0, N, N); g.drawImage(img, 0, 0, N, N);
    const d = g.getImageData(0, 0, N, N).data; let n = 0; for (let k = 3; k < d.length; k += 4) n += d[k] > 20; if (n > 12) res.push(c.toDataURL('image/png').slice(22));
  }
  return res;
}, [svg, N]);

const sizes = {};
const save = async (id, svg, px) => {
  sizes[id] = Math.max(sizes[id] ?? 0, px);
  if (!existsSync(`${work}/calques/${id}.json`)) writeFileSync(`${work}/calques/${id}.json`, JSON.stringify(await layersOf(svg)));
};

const names = readFileSync('src/games/reading/celebration/scenes/index.ts', 'utf8').match(/'[a-z]+-[a-z]+'(?=: \(\))/g).map((s) => s.slice(1, -1));
const scenes = {};
for (const name of names.filter((n) => !only.length || only.includes(n))) {
  const { out, chunks } = await page.evaluate(async (key) => {
    const { scene } = await import(`/src/games/reading/celebration/scenes/${key}.ts`);
    const { OBJECT_DEFS } = await import('/src/games/reading/celebration/object.ts');
    const css = scene.css(); const moving = new Set([...css.matchAll(/\.([\w-]+)\s*[{,:]/g)].map((m) => m[1]));
    const host = document.getElementById('s');
    host.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 412 915" width="412" height="915"><defs>${OBJECT_DEFS}</defs>${scene.svg()}</svg>`;
    const svg = host.firstChild; const S = new XMLSerializer();
    const clean = (s) => s.replace(/ xmlns(:\w+)?="[^"]*"/g, '');
    const defs = [...svg.querySelectorAll('defs')].map((d) => clean(S.serializeToString(d))).join('');
    const inDefs = (e) => /^(defs|clipPath|mask|linearGradient|radialGradient|style)$/.test(e.tagName);
    const live = (e) => e.hasAttribute('data-t') || e.hasAttribute('data-vif') || e.classList.contains('obj') || [...e.classList].some((c) => moving.has(c));
    const liveIn = (e) => live(e) || [...e.children].some(liveIn);
    const chunks = [];
    const flush = (run) => {
      if (!run.length) return;
      const parent = run[0].parentNode; const m = parent.getScreenCTM(); const o = svg.getScreenCTM(); const k = Math.hypot(m.a, m.b) / Math.hypot(o.a, o.b);
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); parent.insertBefore(g, run[0]); run.forEach((e) => g.append(e));
      let b; try { b = g.getBBox({ stroke: true }); } catch { b = g.getBBox(); }
      const pad = 8 / k + 0.04 * Math.max(b.width, b.height); const [x, y, w, h] = [b.x - pad, b.y - pad, b.width + 2 * pad, b.height + 2 * pad]; const side = Math.max(w, h); const [cx, cy] = [x + w / 2, y + h / 2];
      const r = (n) => Math.round(n * 100) / 100; const box = [cx - side / 2, cy - side / 2, side].map(r);
      chunks.push({ svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box[0]} ${box[1]} ${box[2]} ${box[2]}">${defs}${clean(g.innerHTML)}</svg>`, px: side * k, box });
      const im = document.createElementNS('http://www.w3.org/2000/svg', 'image'); im.setAttribute('data-morceau', chunks.length - 1); g.replaceWith(im);
    };
    const walk = (e) => {
      let run = [];
      for (const c of [...e.children]) {
        if (inDefs(c)) continue;
        if (liveIn(c)) { flush(run); run = []; if (!c.hasAttribute('data-t') && !c.classList.contains('obj')) walk(c); else if (c.children.length) walk(c); } else run.push(c);
      }
      flush(run);
    };
    walk(svg);
    svg.firstChild.remove();
    return { out: clean(svg.innerHTML), chunks };
  }, name);
  let s = out;
  for (const [i, c] of chunks.entries()) {
    const id = createHash('sha1').update(c.svg).digest('hex').slice(0, 10);
    await save(id, c.svg, c.px);
    s = s.replace(new RegExp(`<image data-morceau="${i}"(/>|></image>)`), `<image data-id="${id}" data-box="${c.box.join(' ')}"/>`);
  }
  scenes[name] = s.replace(/<g class="obj"([^>]*)\/>/g, '<g class="obj"$1></g>').replace(/\n\s*/g, '');
  console.log(name, chunks.length, 'morceaux');
}
// Les objets (lettres, étoile) : gonflés une fois pour toutes, posés au rendu (object.ts).
const objets = JSON.parse(readFileSync(`${work}/objets.json`, 'utf8'));
for (const [label, o] of Object.entries(objets)) {
  const [x, y, side] = o.box;
  await save(`objet-${label}`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${side} ${side}">${o.svg}</svg>`, 170);
}
writeFileSync(`${work}/scenes.json`, JSON.stringify({ scenes, sizes }));
await browser.close();
await server.close();
process.exit(0);
