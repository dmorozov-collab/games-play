// Checks that game modes take questions of the right level (see islands/LEVELS.md).
// Runs the real app in headless Chrome and builds every mode many times:
//   - every generated question has a level 1..4;
//   - lessons go from easy to hard (levels never go down inside a lesson);
//   - island trials, weekly tournaments, the ladder, daily task never take a question below their level;
//   - competitions (questions of the day, duels, confidence bet, party, cup, race, boss, board) never go below
//     the level they ask for.
// Usage: npm i puppeteer-core && node islands/tools/check_levels_modes.mjs [path to Chrome]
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

const report = await page.evaluate(() => {
  const I = window.ISL, C = window.Compete._test;
  const bad = [], stat = {};
  const note = (mode, msg) => { if (bad.length < 60) bad.push(mode + ': ' + msg); stat[mode] = (stat[mode] || 0) + 1; };
  const lvOk = (t) => t && Number.isInteger(t.lv) && t.lv >= 1 && t.lv <= 4;
  const decks = I.DECKS.filter((d) => I.LESSONS[d] && I.T[d]);
  I.state.xp = 1e7; // all islands open
  let checked = 0;
  // 1. every question variant of every card has a level, and the task carries the same level
  decks.forEach((d) => new Set([].concat(...I.LESSONS[d].map((l) => l.items))).forEach((id) => {
    const k = d + ':' + id; if (!I.validKey(k)) return;
    I.T[d].vars(id).forEach((v) => { const t = v.make(); checked++; if (!lvOk(t) || t.lv !== v.lv) note('вопросы', k + ' уровень ' + (t && t.lv) + ' вместо ' + v.lv); });
  }));
  // 2. lessons: levels never go down
  for (let r = 0; r < 5; r++) decks.forEach((d) => I.LESSONS[d].forEach((les, i) => {
    const ts = I.buildTasks(d, les.items, (les.difficulty || 1) >= 3).filter((t) => t && t.lv);
    // a lone harder task may stand between two questions about one card (spreadTasks), otherwise levels only go up
    ts.forEach((t, j) => { if (j && t.lv < ts[j - 1].lv && !(j >= 2 && ts[j - 2].lv <= t.lv)) note('уроки', d + ' урок ' + (i + 1) + ': уровень ' + ts[j - 1].lv + ' → ' + t.lv); });
  }));
  // 3. island trial: 12 questions, none below medium, easy to hard
  for (let r = 0; r < 10; r++) decks.forEach((d) => {
    const ts = I.byLevel(I.tasksAt(I.TRIAL_LVS, [d], null, 2));
    if (ts.length < 12) note('испытание', d + ': только ' + ts.length + ' вопросов');
    ts.forEach((t) => { if (!lvOk(t) || t.lv < 2) note('испытание', d + ': вопрос уровня ' + t.lv); });
  });
  // 4. weekly tournament: every theme at every tournament level
  const themes = ['cinema', 'music', 'hist', 'space', 'capitals', 'animals', 'lit', 'sport', 'art', 'science', 'flags', 'ocean', 'inv', 'dino', 'body', 'geo', 'cook', 'myth', 'plants', 'earth', 'words', 'travel', 'newyear', 'spaceweek'].filter((d) => I.LESSONS[d]);
  for (let r = 0; r < 10; r++) themes.forEach((d) => I.TOURN_LEVELS.forEach((L) => {
    const ts = I.tasksAt(L.lvs, [d], null, L.floor);
    if (ts.length < 10) note('турнир недели', d + ' (' + L.name + '): только ' + ts.length + ' вопросов');
    ts.forEach((t) => { if (!lvOk(t) || t.lv < L.floor) note('турнир недели', d + ' (' + L.name + '): вопрос уровня ' + t.lv); });
  }));
  // 5. ladder and daily task: question i is not below its step
  for (let r = 0; r < 30; r++) {
    const used = new Set();
    I.LADDER_LVS.forEach((lv, i) => { const t = I.tasksAt([lv], I.openDecks(), used)[0]; if (!lvOk(t) || t.lv < lv) note('лестница', 'ступень ' + (i + 1) + ': уровень ' + (t && t.lv) + ' вместо ' + lv); });
    I.tasksAt(I.DAILY_LVS, I.openDecks()).forEach((t, i) => { if (!lvOk(t) || t.lv < I.DAILY_LVS[i]) note('задание дня', 'вопрос ' + (i + 1) + ': уровень ' + t.lv); });
  }
  // 6. competitions: the key asks for a level, the question is never below it
  const sets = { 'вопросы дня': C.QOTD_DIFFS, 'дуэль по ссылке': C.DUEL_DIFFS, 'ставка уверенности': C.BET_DIFFS, 'компания: лёгкие': [1, 1, 1, 1, 1], 'компания: средние': [2, 2, 2, 2, 2], 'компания: сложные': [3, 3, 3, 3, 3], 'компания: ультра': [4, 4, 4, 4, 4], 'турнир на выбывание': [2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4], 'гонка с призраком': [1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4] };
  for (let r = 0; r < 40; r++) Object.keys(sets).forEach((mode) => C.withSeed(mode + r, () => {
    const lvs = sets[mode], keys = C.pickKeys(lvs);
    keys.forEach((k, i) => { const t = C.taskFor(k); checked++; if (!lvOk(t) || t.lv < lvs[i]) note(mode, k + ': уровень ' + (t && t.lv) + ' вместо ' + lvs[i]); });
  }));
  // board: 4 themes × 4 prices, price = level; boss: one theme, levels 3 and 4
  const boardDecks = decks.filter((d) => [1, 2, 3, 4].every((lv) => I.keysLv([d], lv, lv).length >= 2));
  if (boardDecks.length < 4) note('табло тем', 'тем со всеми уровнями только ' + boardDecks.length);
  boardDecks.forEach((d) => [1, 2, 3, 4].forEach((lv) => { const t = C.taskFor(C.pickKeys([lv], [d])[0]); if (!lvOk(t) || t.lv !== lv) note('табло тем', d + ' цена ' + lv + ': уровень ' + (t && t.lv)); }));
  decks.forEach((d) => { if (I.keysLv([d], 3, 4).length < 8) return; const used = new Set(); for (let n = 0; n < 15; n++) { const lv = n < 8 ? 3 : 4; const t = C.taskFor(C.pickKeys([lv], [d], used)[0], true); if (!lvOk(t) || t.lv < 3) note('босс недели', d + ': уровень ' + (t && t.lv)); } });
  return { bad, stat, checked, decks: decks.length };
});
await browser.close();
server.close();
console.log('Проверено вопросов: ' + report.checked + ', колод: ' + report.decks);
if (report.bad.length) {
  console.log('Нарушения по режимам:', report.stat);
  report.bad.forEach((b) => console.log(' - ' + b));
  process.exit(1);
}
console.log('Все режимы берут вопросы своего уровня, уроки идут от лёгких к сложным.');
