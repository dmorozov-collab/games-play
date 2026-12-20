// Checks that no test asks the same question twice and that questions about one card never stand next to each other.
// Runs the real app in headless Chrome and builds every mode hundreds of times: lessons and master lessons of every
// island (the seasonal one too), island trials, review, daily task, ladder, weekly tournament, competitions.
// «Соедини пары» of the kind «картинка — название» (a card drawing and its title) is an error too.
// A true/false form of a question counts as the same question. Math topics are skipped for «one card in a row»:
// every math task is a new generated example. Mistakes asked again at the end of a lesson are not
// built here (they are added while playing and marked retry).
// Usage: npm i puppeteer-core && node islands/tools/check_repeats.mjs [path to Chrome] [runs, default 200]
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
await page.goto('http://127.0.0.1:' + port + '/index.html#test' + (process.env.ISL_LANG ? '&lang=' + process.env.ISL_LANG : ''), { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.ISL && window.ISL.LESSONS && window.ISL.LESSONS.math && window.Compete, { timeout: 60000 });
console.log('Набор:', await page.evaluate(() => window.LANG + ', уроков ' + window.ISL.DECKS.filter((d) => window.ISL.LESSONS[d]).reduce((s, d) => s + window.ISL.LESSONS[d].length, 0)));

const RUNS = +(process.argv[3] || 200);
const report = await page.evaluate((RUNS) => {
  const I = window.ISL, C = window.Compete._test;
  const bad = [], stat = {}, runs = {};
  const note = (mode, msg) => { if (bad.length < 80) bad.push(mode + ': ' + msg); stat[mode] = (stat[mode] || 0) + 1; };
  const card = (t) => (t && t.item) || I.qBase(t);
  const check = (mode, where, ts) => {
    runs[mode] = (runs[mode] || 0) + 1;
    const seen = new Set();
    ts.forEach((t, j) => {
      // «Соедини пары» never asks to match a card's drawing with its title: that is guessing, not knowledge
      if (t && t.kind === 'pairs' && /картинк|рисун/.test(t.sub || '')) note(mode, 'pairs «' + t.sub + '» in ' + where);
      if (!t) return;
      const b = I.qBase(t);
      if (seen.has(b)) note(mode, where + ': повтор «' + String(t.q || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) + '»');
      seen.add(b);
      if (j && card(t) === card(ts[j - 1]) && !/^math:/.test(card(t))) note(mode + ' (одна карточка подряд)', where + ': ' + card(t));
    });
  };
  const decks = I.DECKS.filter((d) => I.LESSONS[d] && I.T[d]);
  I.state.xp = 1e7;
  for (let r = 0; r < RUNS; r++) decks.forEach((d) => I.LESSONS[d].forEach((les, i) => {
    const ts = I.cleanTasks(I.buildTasks(d, les.items, (les.difficulty || 1) >= 3));
    check('уроки', d + ' урок ' + (i + 1), ts);
    check('мастер-уроки', d + ' урок ' + (i + 1), I.cleanTasks(I.masterTasks(d, les.items, ts.slice())));
  }));
  for (let r = 0; r < RUNS / 4; r++) decks.forEach((d) => check('испытание', d, I.cleanTasks(I.byLevel(I.tasksAt(I.TRIAL_LVS, [d], null, 2)))));
  for (let r = 0; r < RUNS / 4; r++) decks.forEach((d) => I.TOURN_LEVELS.forEach((L) => check('турнир недели', d + ' ' + L.name, I.cleanTasks(I.byLevel(I.tasksAt(L.lvs, [d], null, L.floor))))));
  for (let r = 0; r < RUNS; r++) {
    check('задание дня', '', I.cleanTasks(I.byLevel(I.tasksAt(I.DAILY_LVS, I.openDecks()))));
    const used = new Set();
    check('лестница', '', I.LADDER_LVS.map((lv) => I.tasksAt([lv], I.openDecks(), used)[0]));
    const keys = I.shuffle([].concat(...decks.map((d) => [].concat(...I.LESSONS[d].map((l) => l.items)).map((id) => d + ':' + id)))).filter(I.validKey).slice(0, 10);
    check('повторение', '', I.cleanTasks(I.shuffle(keys.map(I.anyTask))));
  }
  const sets = { 'вопросы дня': C.QOTD_DIFFS, 'дуэль по ссылке': C.DUEL_DIFFS, 'ставка уверенности': C.BET_DIFFS, 'компания': [2, 2, 2, 2, 2, 2, 2, 2, 2, 2], 'турнир на выбывание': [2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4], 'гонка с призраком': [1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4] };
  for (let r = 0; r < RUNS; r++) Object.keys(sets).forEach((mode) => C.withSeed(mode + r, () => check(mode, '', C.pickKeys(sets[mode]).map((k) => C.taskFor(k)))));
  return { bad, stat, runs };
}, RUNS);
await browser.close();
server.close();
console.log('Собрано наборов:', report.runs);
if (report.bad.length) {
  console.log('Нарушения:', report.stat);
  report.bad.forEach((b) => console.log(' - ' + b));
  process.exit(1);
}
console.log('Ни в одном наборе вопрос не повторяется, вопросы об одной карточке не стоят подряд.');
