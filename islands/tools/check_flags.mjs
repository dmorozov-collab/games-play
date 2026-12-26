// Checks flags that look the same in the game (Monaco and Indonesia, Chad and Romania).
// 1) Draws every flag at 96x64 and compares all pairs: if under 1% of pixels differ clearly, the pair must be listed
//    in FLAG_SAME in app.js. 2) Builds flag questions many times (Чей это флаг?, Найди флаг, правда или нет,
//    Соедини пары, whole lessons) and fails if two flags of one FLAG_SAME group meet in one question.
// Usage: npm i puppeteer-core && node islands/tools/check_flags.mjs [path to Chrome] [runs, default 40]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const chrome = process.argv[2] || process.env.CHROME || ['/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => fs.existsSync(p));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(req.url.split(/[?#]/)[0]).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
}).listen(0);
const port = server.address().port;

const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('page error:', e.message));
await page.goto('http://127.0.0.1:' + port + '/index.html#test', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.ISL && window.ISL.LESSONS && window.ISL.LESSONS.flags, { timeout: 60000 });

const RUNS = +(process.argv[3] || 40);
const sim = await page.evaluate(async () => {
  const ids = [...new Set(window.ISL.LESSONS.flags.flatMap((l) => l.items))];
  const W = 96, H = 64, data = {};
  for (const id of ids) {
    const img = new Image(); img.src = 'flags/' + id + '.svg';
    try { await img.decode(); } catch (e) { continue; }
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0, W, H);
    data[id] = x.getImageData(0, 0, W, H).data;
  }
  const out = [], k = Object.keys(data);
  for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) {
    const a = data[k[i]], b = data[k[j]]; let s = 0;
    for (let t = 0; t < a.length; t += 4) if (Math.abs(a[t] - b[t]) + Math.abs(a[t + 1] - b[t + 1]) + Math.abs(a[t + 2] - b[t + 2]) > 90) s++;
    const share = 100 * s / (a.length / 4);
    if (share < 1) out.push([k[i], k[j], +share.toFixed(2)]);
  }
  return { n: k.length, same: out };
});
const report = await page.evaluate((RUNS, same) => {
  const I = window.ISL, T = I.T, bad = [];
  const listed = (a, b) => I.FLAG_SAME.some((g) => g.includes(a) && g.includes(b));
  same.forEach(([a, b]) => { if (!listed(a, b)) bad.push('флаги ' + a + ' и ' + b + ' почти одинаковы, но их нет в FLAG_SAME'); });
  const byName = {}; Object.keys(I.COUNTRIES).forEach((id) => (byName[I.nm(id)] = id));
  const idsOf = (t) => {
    const s = new Set(), html = JSON.stringify(t);
    for (const m of html.matchAll(/flags\/([a-z]{2})\.svg/g)) s.add(m[1]);
    (t.opts || []).forEach((o) => { const v = typeof o === 'string' ? o : o.text; if (I.COUNTRIES[v]) s.add(v); else if (byName[v]) s.add(byName[v]); });
    for (const m of (t.q || '').matchAll(/<b>([^<]+)<\/b>/g)) if (byName[m[1]]) s.add(byName[m[1]]);
    return [...s];
  };
  let n = 0;
  const check = (where, t) => {
    if (!t) return; n++;
    const ids = idsOf(t);
    for (const g of I.FLAG_SAME) { const hit = g.filter((x) => ids.includes(x)); if (hit.length > 1 && bad.length < 60) bad.push(where + ': ' + hit.join(' и ') + ' в одном вопросе (' + (t.sub || t.kind) + ')'); }
  };
  const all = Object.keys(I.COUNTRIES);
  for (let r = 0; r < RUNS; r++) {
    all.forEach((id) => { check('Чей это флаг? ' + id, T.flags.q1(id)); check('Найди флаг ' + id, T.flags.q2(id)); check('правда или нет ' + id, T.flags.tf(id)); });
    I.LESSONS.flags.forEach((l, i) => {
      check('пары, урок ' + (i + 1), T.flags.pairs(I.pick(l.items, 4)));
      check('пары, урок ' + (i + 1), T.flags.pairs(l.items));
      I.buildTasks('flags', l.items, r % 2 === 1).forEach((t) => check('урок Флагов ' + (i + 1), t));
    });
  }
  return { bad, n };
}, RUNS, sim.same);
await browser.close(); server.close();
console.log('Флагов сравнено: ' + sim.n + ', почти одинаковых пар: ' + sim.same.map((x) => x[0] + '/' + x[1]).join(', '));
console.log('Вопросов с флагами проверено: ' + report.n);
if (report.bad.length) { console.log(report.bad.join('\n')); process.exit(1); }
console.log('Одинаковые на вид флаги ни разу не стоят в одном вопросе.');
