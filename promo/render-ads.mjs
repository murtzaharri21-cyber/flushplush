import puppeteer from 'puppeteer';
import fs from 'fs';
const OUT = '/tmp/promo-ads'; fs.mkdirSync(OUT, { recursive: true });
const VIEW = { sq: [540, 540, 2], st: [360, 640, 3], ls: [960, 540, 2], yt: [640, 360, 2], fb: [600, 314, 2], ps: [360, 640, 3] };
const browser = await puppeteer.launch({ headless: 'shell', args: ['--no-sandbox', '--disable-gpu'] });
const errs = [];
const probe = await browser.newPage();
await probe.goto('http://127.0.0.1:8765/promo/ads.html?ad=sq-1-squish-merge');
const list = await probe.evaluate(() => window.LIST); await probe.close();
for (const id of (process.argv[2] ? process.argv[2].split(',') : list)) {
  const [w, h, d] = VIEW[id.split('-')[0]];
  const p = await browser.newPage();
  p.on('pageerror', (e) => errs.push(id + ': ' + e.message));
  await p.setViewport({ width: w, height: h, deviceScaleFactor: d });
  await p.goto(`http://127.0.0.1:8765/promo/ads.html?ad=${id}`, { waitUntil: 'load' });
  await p.evaluate(() => window.render());
  await new Promise((r) => setTimeout(r, 250));
  await p.screenshot({ path: `${OUT}/${id}.jpg`, type: 'jpeg', quality: 92 });
  await p.close();
}
console.log('ads', list.length, 'errors:', errs.length ? errs : 'none');
await browser.close();
