// App Store screenshots for «Острова знаний» / Knowledge Islands.
// Renders the web game in Chrome at phone size, then puts a caption above it.
// Run from the repo root (needs network for the island art):
//   cd islands-ios/store/screenshots && npm i playwright-core@1
//   python3 -m http.server 8765 --directory ../../..   (in another terminal, from anywhere)
//   CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node shots.mjs
// Output: out/<lang>-<size>/NN-name.png  (6.9" = 1320x2868, 6.5" = 1284x2778), no alpha.
import { chromium } from 'playwright-core';
import fs from 'fs';

const BASE = process.env.BASE || 'http://localhost:8765/islands/index.html';
const CHROME = process.env.CHROME || undefined;
const SIZES = process.env.SIZES ? JSON.parse(process.env.SIZES) : { '6.9': { w: 440, h: 956 }, '6.5': { w: 428, h: 926 } }; // CSS px at @3x; Android stores: SIZES='{"android":{"w":360,"h":640}}' -> 1080x1920
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;

const CAP = {
  ru: {
    map: ['Около 30 островов', 'от флагов до космоса'],
    learn: ['Сначала урок', 'с картинками и фактами'],
    quiz: ['Объяснение', 'после каждого ответа'],
    gallery: ['Настоящие картины', 'великих художников'],
    compete: ['Дуэли и турниры', 'с друзьями и без интернета'],
    event: ['Новогодний остров', 'подарки до 14 января'],
  },
  en: {
    map: ['About 30 islands', 'from flags to outer space'],
    learn: ['Learn first', 'with picture cards and facts'],
    quiz: ['An explanation', 'after every answer'],
    gallery: ['Real paintings', 'by the great masters'],
    compete: ['Duels and tournaments', 'with friends, even offline'],
    event: ['Holiday Island', 'gifts through January 6'],
  },
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// fills the save with progress so the map looks lived-in
async function seed(p) {
  await p.evaluate(() => {
    const S = window.ISL.state;
    const done = { flags: 5, capitals: 4, animals: 4, space: 3, geo: 3, hist: 2, lit: 2, art: 2, science: 1, dino: 2, ocean: 1, money: 1 };
    Object.entries(done).forEach(([d, n]) => { for (let i = 0; i < n; i++) S.stars[d + ':' + i] = i % 3 === 2 ? 2 : 3; });
    S.lessonsDone = 30;
    const t = new Date(); for (let i = 0; i < 6; i++) { const d = new Date(t - i * 864e5); S.days[d.toISOString().slice(0, 10)] = 60 + i * 7; }
    window.ISL.save();
  });
}
const openIsland = (p, id) => p.evaluate((id) => { const b = [...document.querySelectorAll('[data-id]')].find((e) => e.dataset.id === id) || [...document.querySelectorAll('button')].find((e) => e.dataset.isl === id); if (b) b.click(); return !!b; }, id);
const clickText = (p, re) => p.evaluate((src) => { const r = new RegExp(src); const b = [...document.querySelectorAll('button')].find((e) => r.test(e.textContent)); if (b) b.click(); return !!b; }, re.source);

const SCREENS = {
  async map(p) { await p.evaluate(() => window.ISL.renderMap()); await sleep(1500); },
  async learn(p, lang) {
    await p.evaluate(() => window.ISL.renderMap()); await sleep(600);
    await clickText(p, lang === 'en' ? /^Animals/ : /^Животные/); await sleep(800);
    await p.evaluate(() => { const r = [...document.querySelectorAll('.lesson-row')][4] || document.querySelector('.lesson-row'); r.click(); });
    await sleep(800);
    const b = await p.$('.screen .btn.primary, .screen .btn'); // "Начать" on master intro, if shown
    await sleep(1200);
  },
  async quiz(p) {
    for (let i = 0; i < 8; i++) { const ok = await p.$('[data-ok]'); if (ok) break; await p.evaluate(() => { const b = document.querySelector('.screen .btn.primary') || [...document.querySelectorAll('.screen .btn')].pop(); b && b.click(); }); await sleep(500); }
    await p.evaluate(() => { const ok = document.querySelector('[data-ok]'); const bad = [...document.querySelectorAll('.answers .btn')].find((b) => !b.hasAttribute('data-ok')); (bad || ok).click(); });
    await sleep(1200);
  },
  async gallery(p, lang) {
    await p.evaluate(() => window.ISL.renderMap()); await sleep(500);
    await clickText(p, lang === 'en' ? /Gallery/ : /Галерея/); await sleep(800);
    // first gallery mode ("Знакомые картины"), then answer once so the painting and its caption show
    await p.evaluate(() => { const b = [...document.querySelectorAll('.screen button')].find((e) => e.offsetHeight > 40 && !/locked/.test(e.className) && !e.classList.contains('iconbtn')); b && b.click(); });
    await sleep(2000);
  },
  async compete(p) { await p.evaluate(() => window.Compete.hub()); await sleep(1200); },
  async event(p, lang) {
    await p.evaluate(() => window.ISL.renderMap()); await sleep(500);
    await p.evaluate(() => { const e = document.querySelector('.event-banner, .ev-banner, [data-event]'); if (e) e.click(); });
    await clickText(p, lang === 'en' ? /Holiday Island/ : /Новогодний остров/); await sleep(1500);
  },
};

function frame(png, top, bottom, s) {
  const img = 'data:image/png;base64,' + png.toString('base64');
  const ph = Math.round(s.h * 0.83), pw = Math.round(ph * s.w / s.h);
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
  html,body{margin:0;width:${s.w}px;height:${s.h}px;overflow:hidden}
  body{background:linear-gradient(180deg,#bfe6e0 0%,#f6dcc3 55%,#f3c9a8 100%);font-family:ui-rounded,"SF Pro Rounded","Nunito",system-ui,sans-serif;color:#3a2a20;text-align:center}
  h1{margin:${Math.round(s.h * 0.04)}px 16px 4px;font-size:34px;line-height:1.1;font-weight:900;letter-spacing:-.3px}
  h2{margin:0 16px;font-size:21px;font-weight:700;color:#6b4a35}
  .ph{position:absolute;left:50%;top:${Math.round(s.h * 0.165)}px;transform:translateX(-50%);width:${pw}px;height:${ph}px;border-radius:40px;overflow:hidden;border:7px solid #2b2220;box-shadow:0 12px 40px rgba(60,30,10,.28)}
  .ph img{width:100%;height:100%;display:block}
  </style></head><body><h1>${top}</h1><h2>${bottom}</h2><div class="ph"><img src="${img}"></div></body></html>`;
}

const b = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
for (const lang of ['ru', 'en']) {
  for (const [size, s] of Object.entries(SIZES)) {
    const dir = `out/${lang}-${size}`; fs.mkdirSync(dir, { recursive: true });
    let n = 0;
    for (const name of Object.keys(SCREENS)) {
      n++;
      if (ONLY && !ONLY.includes(name)) continue;
      // fresh context per screen: the game is driven from the map each time
      const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: lang === 'en' ? 'en-US' : 'ru-RU' });
      const p = await ctx.newPage();
      if (process.env.PLATFORM) await p.addInitScript((pl) => { window.ISLANDS_PLATFORM = pl; }, process.env.PLATFORM);
      p.on('pageerror', (e) => console.log(lang, name, 'ERR', e.message));
      await p.goto(BASE + '#test' + (lang === 'en' ? '&lang=en' : '') + '&lvl24'); await sleep(2000);
      await seed(p);
      if (name === 'quiz') await SCREENS.learn(p, lang);
      await SCREENS[name](p, lang);
      await p.evaluate(() => document.querySelectorAll('.toast,.tip').forEach((e) => e.remove()));
      const raw = await p.screenshot();
      await ctx.close();
      const fctx = await b.newContext({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: s.dsf || 3 });
      const fp = await fctx.newPage();
      await fp.setContent(frame(raw, ...CAP[lang][name], s)); await sleep(400);
      const out = `${dir}/${String(n).padStart(2, '0')}-${name}.png`;
      await fp.screenshot({ path: out, omitBackground: false });
      await fctx.close();
      console.log('saved', out);
    }
  }
}
await b.close();
