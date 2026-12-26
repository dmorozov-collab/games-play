// Checks the memory of shown questions: plays weeks of games in headless Chrome with the real functions of the app
// and measures when a question comes back. Fails if a question returns the same week in the daily modes, the same day
// in the weekly tournament, within 30 days in «Вопросы дня», or if a mini-game repeats before its list runs out.
// With the path of an older copy of islands/ it also builds the same duels in both versions and compares questions.
// Usage: npm i puppeteer-core && node islands/tools/check_memory.mjs [older islands dir]   (ISL_LANG=en for another set)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const puppeteer = createRequire(process.cwd() + '/')('puppeteer-core');

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const chrome = process.env.CHROME || ['/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => fs.existsSync(p));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const serve = (root) => new Promise((ok) => { const s = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(req.url.split(/[?#]/)[0]).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
}).listen(0, () => ok(s)); });
const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--no-sandbox'] });
async function open(root) {
  const s = await serve(root), page = await (await browser.createBrowserContext()).newPage();
  page.on('pageerror', (e) => console.log('page error:', e.message));
  await page.setRequestInterception(true);
  page.on('request', (r) => (r.url().startsWith('http://127.0.0.1') || r.url().startsWith('data:') ? r.continue() : r.abort()));
  await page.goto('http://127.0.0.1:' + s.address().port + '/index.html#test&lang=' + (process.env.ISL_LANG || 'ru'), { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.ISL && window.ISL.LESSONS && window.ISL.LESSONS.math && window.Compete, { timeout: 60000 });
  return { page, s };
}
const cur = await open(here);
const out = await cur.page.evaluate(() => {
  const I = window.ISL, C = window.Compete._test, bad = [], info = [];
  const xpFor = (l) => { let x = 0; for (let i = 1; i < l; i++) x += 100 + (i - 1) * 50; return x + 5; };
  const at = {}; let base = 0; // day a key was shown, per scenario
  const show = (ts, day, gaps, mem) => ts.filter(Boolean).forEach((t) => { const k = I.taskKey(t); if (!k) return; if (k in mem) gaps.push([day - mem[k], t.lv, day]); mem[k] = day; I.seenTask(t); });
  I.state.kept = {};
  for (const L of [3, 5, 8, 12, 20]) {
    I.state.xp = xpFor(L); I.resetSeen();
    const gaps = [], mem = {}, D = 40;
    for (let d = 1; d <= D; d++) {
      const run = (lvs) => show(I.tasksAt(lvs, I.openDecks()), d, gaps, mem);
      run(I.DAILY_LVS); run([1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2]); run([1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2]); run([1, 1, 1, 2, 2, 2, 3, 3, 3, 4]);
      if (L >= 4) run(I.LADDER_LVS); if (L >= 6) run([1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3]);
    }
    const first = gaps.length ? Math.min(...gaps.map((g) => g[2])) : 0, min = gaps.length ? Math.min(...gaps.map((g) => g[0])) : 0;
    info.push('уровень игрока ' + L + ': первый повтор ' + (first ? 'на ' + first + '-й день' : 'позже 40 дней') + ', самый короткий промежуток ' + (min || '—') + ' дн.');
    if (gaps.length && min < 7) bad.push('уровень ' + L + ': вопрос вернулся через ' + min + ' дн.');
  }
  I.state.xp = xpFor(30);
  const decks = I.DECKS.filter((d) => I.LESSONS[d] && I.T[d]);
  for (const d of decks) if (d !== 'math') I.TOURN_LEVELS.forEach((L, li) => {
    I.resetSeen(); const mem = {}, gaps = [];
    for (let day = 1; day <= 7; day++) for (let g = 0; g < 3; g++) show(I.tasksAt(L.lvs, [d], null, L.floor), day, gaps, mem);
    const same = gaps.filter((g) => g[0] === 0).length;
    if (same) bad.push('турнир недели, ' + d + ', ' + L.name + ': ' + same + ' повторов в один день');
  });
  // questions through pickKeys (bets, boss, cup, race): mode after mode, one memory
  I.resetSeen(); { const mem = {}, gaps = []; for (let d = 1; d <= 14; d++) for (let g = 0; g < 5; g++) show(C.pickKeys(C.BET_DIFFS).map((k) => C.taskFor(k)), d, gaps, mem); info.push('соревнования, 14 дней по 5 игр: повторов ' + gaps.length); if (gaps.length) bad.push('соревнования: повторов ' + gaps.length); }
  // questions of the day
  { const mem = {}; let min = 999; for (let i = 0; i < 400; i++) { const dt = new Date(Date.UTC(2027, 0, 1) + i * 864e5), day = dt.getUTCFullYear() + '-' + (dt.getUTCMonth() + 1) + '-' + dt.getUTCDate(); C.qotdSet(day).keys.forEach((k) => { if (/^math/.test(k)) return; const b = I.baseKey(k); if (b in mem) min = Math.min(min, i - mem[b]); mem[b] = i; }); } info.push('вопросы дня: карточка возвращается не раньше чем через ' + min + ' дн.'); if (min < 30) bad.push('вопросы дня: ' + min + ' дн.'); }
  // mini-games
  const M = I.MIXDATA; [['riddle', M.RIDDLES, 8], ['quote', M.QUOTES, 10], ['year', M.EVENTS, 8]].forEach(([k, list, n]) => { I.resetSeen(); const mem = new Set(); let g = 0, rep = 0; while (!rep && g < 200) { const s = I.freshPick(list, n, I.SK[k]); rep = s.filter((x) => mem.has(x)).length; s.forEach((x) => { mem.add(x); I.seenHit(I.SK[k](x)); }); g++; } info.push(k + ': игр без повтора ' + (g - 1)); if (g - 1 < Math.floor(list.length / n)) bad.push(k + ': повтор в игре ' + g); });
  I.resetSeen();
  return { bad, info };
});
out.info.forEach((x) => console.log(x));
if (process.argv[2]) {
  const old = await open(path.resolve(process.argv[2]));
  const f = (plans) => { const I = window.ISL, C = window.Compete._test; const txt = (t) => [t.q.replace(/<[^>]*>/g, ' '), t.right, t.kind === 'choice' ? t.opts.map((o) => o.text).join('/') : t.opts.join('/')].join(' | ');
    if (!plans) { const a = []; for (let i = 0; i < 150; i++) a.push({ s: 's' + i, plan: C.packPlan(C.buildPlan({ genres: Object.keys(C.MG), n: 8 }, 's' + i)), keys: C.pickKeys(C.DUEL_DIFFS, null, null, true) }); for (let i = 0; i < 60; i++) { const q = C.qotdSet('2027-2-' + (i % 28 + 1)); a.push({ s: q.seed, keys: q.keys, plan: a[0].plan }); } return a; }
    return plans.map((p) => { const plan = C.unpackPlan(p.plan); const o = p.keys.length ? C.withSeed(p.s, () => p.keys.map((k) => txt(C.taskFor(k)))) : []; plan.forEach((R, ri) => { const D = C.mixData ? C.mixData() : I.MIXDATA; if (R.k) o.push(...C.withSeed(p.s + ':' + ri, () => R.k.map((k) => txt(C.taskFor(k))))); else if (!R.d) { const L = { truth: D.TRUTH, quote: D.QUOTES, riddle: D.RIDDLES, year: D.EVENTS, chrono: D.EVENTS }[R.g]; o.push(R.x.map((i) => (L[i] ? L[i].t || L[i].q || L[i].a : 'нет')).join('/')); } }); return o; }); };
  const plans = await cur.page.evaluate(f, null), a = await cur.page.evaluate(f, plans), b = await old.page.evaluate(f, plans);
  let diff = 0, n = 0; a.forEach((x, i) => x.forEach((q, j) => { n++; if (q !== b[i][j]) { if (diff++ < 5) console.log(' новая:', q, '\n старая:', b[i][j]); } }));
  console.log('дуэль старая/новая версия: сравнено ' + n + ', отличий ' + diff);
  if (diff) out.bad.push('дуэль: разные вопросы у двух версий');
  old.s.close();
}
await browser.close(); cur.s.close();
if (out.bad.length) { console.log('Нарушения:'); out.bad.forEach((x) => console.log(' - ' + x)); process.exit(1); }
console.log('Повторы в норме.');
process.exit(0);
