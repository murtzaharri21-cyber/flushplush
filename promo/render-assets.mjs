import puppeteer from 'puppeteer';
import fs from 'fs';
import sharp from 'sharp';
const OUT = '/tmp/promo-out'; fs.mkdirSync(OUT + '/plush', { recursive: true }); fs.mkdirSync(OUT + '/lineups', { recursive: true }); fs.mkdirSync(OUT + '/screens', { recursive: true });
const BASE = 'http://127.0.0.1:8765';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ headless: 'shell', args: ['--no-sandbox', '--disable-gpu'], protocolTimeout: 600000 });
const errs = [];
const save = async (dataUrl, file) => fs.writeFileSync(file, Buffer.from(dataUrl.split(',')[1], 'base64'));

/* ---------- portraits & lineups ---------- */
const P = await browser.newPage();
P.on('pageerror', (e) => errs.push('portrait: ' + e.message));
await P.goto(BASE + '/promo/portrait.html'); await P.evaluate(() => window.ready);
const PORTRAITS = [
  ['plushies', 11, 'love', 'leo-lion'], ['plushies', 6, 'joy', 'bamboo-panda'], ['plushies', 1, 'happy', 'mochi-bunny'], ['plushies', 13, 'wink', 'sparkle-unicorn'], ['plushies', 17, 'love', 'starbear'],
  ['plushies', 0, 'joy', 'peep-chick'], ['plushies', 9, 'happy', 'waddle-penguin'], ['plushies', 7, 'wink', 'maple-fox'],
  ['floofies', 11, 'joy', 'floofy-goldie'], ['floofies', 6, 'love', 'floofy-lulu'], ['floofies', 16, 'happy', 'floofy-prism'], ['floofies', 4, 'joy', 'floofy-skye'],
  ['forest', 3, 'happy', 'forest-prickles-hedgehog'], ['forest', 7, 'love', 'forest-rusty-redpanda'],
  ['ocean', 0, 'joy', 'ocean-bubbles-puffer'], ['ocean', 11, 'happy', 'ocean-captain-whale'],
  ['sweets', 4, 'love', 'sweets-cuppy-cupcake'], ['sweets', 13, 'joy', 'sweets-scoop-icecream'],
  ['safari', 7, 'happy', 'safari-tigo-tiger'], ['safari', 8, 'joy', 'safari-ellie-elephant'],
  ['bugs', 0, 'joy', 'garden-buzzy-bee'], ['bugs', 2, 'love', 'garden-flutter-butterfly'],
  ['arctic', 1, 'happy', 'arctic-pengy-penguin'], ['arctic', 4, 'joy', 'arctic-polo-polarbear'],
  ['dino', 0, 'joy', 'dino-rexy'], ['dino', 1, 'happy', 'dino-trixie'],
  ['magic', 15, 'love', 'magic-drago-dragon'], ['magic', 10, 'wink', 'magic-kitsune'],
];
for (const [fam, lvl, mood, name] of PORTRAITS) {
  const d = await P.evaluate((a) => window.renderPlush(...a), [fam, lvl, 560, mood, 900]);
  await save(d, `${OUT}/plush/${name}.png`);
}
console.log('portraits', PORTRAITS.length);
const FAMS = [
  ['plushies', 'Plushies', '🧸', '#ffb3cf', '#ff7fae'], ['floofies', 'Floofies', '🧶', '#ffd36b', '#ffa43a'],
  ['forest', 'Forest Friends', '🦔', '#8fd98a', '#3fae6b'], ['ocean', 'Ocean Pals', '🐳', '#7fd3ff', '#2f8fe0'],
  ['sweets', 'Sweet Treats', '🧁', '#ffc2e6', '#f57fc4'], ['safari', 'Safari Friends', '🦁', '#ffd889', '#f2a23c'],
  ['bugs', 'Garden Bugs', '🐝', '#c9ef8a', '#7dc23f'], ['arctic', 'Arctic Pals', '❄️', '#c8ecff', '#7fb8ec'],
  ['dino', 'Dino Land', '🦖', '#b9e88a', '#5daa4f'], ['magic', 'Magic Realm', '🔮', '#cdb2ff', '#7b55e0'],
];
for (const [fam, title, emoji, a, b] of FAMS) {
  const d = await P.evaluate((x) => window.renderLineup(...x), [fam, title, emoji, a, b]);
  await sharp(Buffer.from(d.split(',')[1], 'base64')).jpeg({ quality: 90 }).toFile(`${OUT}/lineups/family-${fam}.jpg`);
}
console.log('lineups', FAMS.length);
await P.close();

/* ---------- real game screenshots ---------- */
const SET = (o = {}) => JSON.stringify({ v: 2, lang: 'en', dark: false, reduceMotion: false, haptics: true, reminder: false, reminderTime: '17:00', ...o });
const jar = (balls, score = 2400) => JSON.stringify({ v: 1, score, maxLevel: 9, merges: 40, bestCombo: 4, drops: 60, current: 2, next: 1, balls });
const BALLS = [[9, 100, 520, 0], [8, 290, 530, 0], [6, 230, 410, 0], [5, 90, 390, 0], [7, 330, 390, 0], [3, 160, 310, 0], [4, 280, 300, 0], [1, 215, 280, 0], [2, 350, 280, 0], [0, 60, 300, 0]];
const base = { 'floofies.xp': '52000', 'floofies.seen': '11', 'floofies.best': '18450', 'floofies.boosters': JSON.stringify({ pop: 5, rainbow: 4, shake: 6 }) };
const view = { width: 360, height: 640, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
const clickText = (page, re) => page.evaluate((src) => { const r = new RegExp(src); const b = [...document.querySelectorAll('button')].find((b) => r.test(b.textContent.replace(/\s+/g, ' ').trim())); if (b) { b.click(); return true; } return false; }, re.source);
async function shot(name, extra, settings, action) {
  const p = await browser.newPage();
  p.on('pageerror', (e) => errs.push(name + ': ' + e.message));
  await p.setViewport(view);
  await p.goto(BASE + '/dist/index.html');
  await p.evaluate((cfg) => { localStorage.clear(); localStorage.setItem('floofies.settings', cfg.s); for (const [k, v] of Object.entries(cfg.e)) localStorage.setItem(k, v); }, { s: settings, e: extra });
  await p.reload(); await sleep(2600);
  if (action) await action(p);
  await p.screenshot({ path: `${OUT}/screens/${name}.jpg`, type: 'jpeg', quality: 90 });
  await p.close();
}
const play = async (p) => { await clickText(p, /Continue/); await sleep(2300); };
await shot('home-menu', { ...base, 'floofies.save': jar(BALLS) }, SET());
await shot('home-locked-worlds', { ...base, 'floofies.xp': '130000' }, SET());
for (const f of FAMS.map((x) => x[0])) await shot(`gameplay-${f}`, { ...base, 'floofies.xp': '9000000', 'floofies.collection': f, 'floofies.save': jar(BALLS) }, SET(), play);
for (const tier of [0, 1, 2, 3]) {
  await shot(`gift-${tier + 1}star`, { ...base, 'floofies.gifts': JSON.stringify([{ id: 4242 + tier, tier, why: 'level', n: [5, 15, 10, 25][tier], items: [{ pop: 1, shake: 1 }, { pop: 2, rainbow: 1, shake: 1 }, { pop: 2, rainbow: 2, shake: 2 }, { pop: 4, rainbow: 4, shake: 4 }][tier] }]) }, SET(), async (p) => {
    await p.evaluate(() => document.querySelector('.gift-fab')?.click()); await sleep(700); await p.click('.gift-btn'); await sleep(2700);
  });
}
await shot('gift-closed', { ...base, 'floofies.gifts': JSON.stringify([{ id: 99, tier: 3, why: 'level', n: 25, items: { pop: 4, rainbow: 4, shake: 4 } }]) }, SET(), async (p) => { await p.evaluate(() => document.querySelector('.gift-fab')?.click()); await sleep(900); });
await shot('daily-streak', { ...base }, SET(), async (p) => { await clickText(p, /Daily gift/); await sleep(800); });
await shot('sticker-book', { ...base, 'floofies.stickers': JSON.stringify(['first', 'combo3', 'make16', 'make256', 'level5', 'level10', 'fever', 'golden', 'pop', 'rainbow', 'shake', 'daily']) }, SET(), async (p) => { await clickText(p, /Stickers/); await sleep(800); });
await shot('dark-mode', { ...base, 'floofies.save': jar(BALLS) }, SET({ dark: true }), play);
await shot('language-japanese', { ...base }, SET({ lang: 'ja' }));
await shot('language-arabic', { ...base }, SET({ lang: 'ar' }));
await shot('settings-parental', { ...base }, SET(), async (p) => { await p.click('button[aria-label="Settings"]'); await sleep(700); });
console.log('errors:', errs.length ? errs : 'none');
await browser.close();
