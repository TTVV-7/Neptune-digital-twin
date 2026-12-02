// Preview pictures of the built keychains: node render/render.mjs [name ...]
// Writes out/<name>/<name>.png (as used), <name>-side.png and <name>-printbed.png (as on the bed),
// and out/lineup.png with every model.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.stl': 'application/octet-stream' };

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, r));
const port = server.address().port;

const all = fs.readdirSync(path.join(ROOT, 'out')).filter(n => fs.existsSync(path.join(ROOT, 'out', n, 'manifest.json')));
const names = process.argv.slice(2).length ? process.argv.slice(2) : all;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 1200 } });
page.on('pageerror', e => console.error('page error:', e.message));

async function shot(models, view, file, w = 1600, h = 1200) {
  await page.setViewportSize({ width: w, height: h });
  await page.goto(`http://localhost:${port}/render/index.html?models=${models}&view=${view}&w=${w}&h=${h}`);
  await page.waitForFunction('window.done === true', null, { timeout: 60000 });
  await page.locator('canvas').screenshot({ path: file });
  console.log('wrote', path.relative(ROOT, file));
}

for (const n of names) {
  await shot(n, 'hero', path.join(ROOT, 'out', n, `${n}.png`));
  await shot(n, 'side', path.join(ROOT, 'out', n, `${n}-side.png`));
  await shot(n, 'bed', path.join(ROOT, 'out', n, `${n}-printbed.png`));
}
const cars = ['formula', 'wedge', 'saucer'].filter(n => all.includes(n));
if (cars.length > 1) await shot(cars.join(','), 'hero', path.join(ROOT, 'out', 'lineup.png'), 2400, 1000);
await browser.close();
server.close();
