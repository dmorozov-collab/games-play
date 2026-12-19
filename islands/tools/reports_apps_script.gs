/* Острова знаний — приёмник жалоб на вопросы и статистики ответов. Google Apps Script.
   Установка (один раз): script.google.com → новый проект → вставить этот файл → выполнить setup()
   → Развернуть → Новое развёртывание → Веб-приложение, «Выполнять от моего имени», доступ «Все».
   URL …/exec вписать в ENDPOINT в islands/net.js, ключ чтения из журнала setup() — в ~/.islands-reports.
   Игра (net.js) шлёт POST {v:1, reports:[…], stats:{"deck|id|qi|lv":[ответов, верных]}} (text/plain).
   Жалобы — строки листа «Жалобы», статистика — счётчики листа «Статистика» (строка на ключ+уровень).
   Чтение и смена статуса — только с ключом READ_KEY. Исходник: games-play/islands/tools/reports_apps_script.gs */
const SHEET = 'Жалобы';
const COLS = ['received', 'rid', 'ts', 'status', 'reason', 'island', 'qid', 'kind', 'q', 'ans', 'opts', 'why', 'comment', 'ver', 'platform', 'note'];
const STAT_SHEET = 'Статистика';
const STAT_COLS = ['key', 'lv', 'n', 'ok', 'updated'];
const STATUSES = ['new', 'fixed', 'removed', 'rejected', 'dup'];

function setup() {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('READ_KEY')) p.setProperty('READ_KEY', Utilities.getUuid().replace(/-/g, ''));
  // отдельный скрипт сам создаёт Таблицу «Острова знаний — жалобы» и запоминает её id
  if (!p.getProperty('SPREADSHEET_ID') && !SpreadsheetApp.getActiveSpreadsheet()) {
    p.setProperty('SPREADSHEET_ID', SpreadsheetApp.create('Острова знаний — жалобы').getId());
  }
  sheet_(); sheet_(STAT_SHEET, STAT_COLS);
  Logger.log('READ_KEY = ' + p.getProperty('READ_KEY'));
  Logger.log('SHEET = https://docs.google.com/spreadsheets/d/' + (p.getProperty('SPREADSHEET_ID') || SpreadsheetApp.getActiveSpreadsheet().getId()));
}

function sheet_(name, cols) {
  name = name || SHEET; cols = cols || COLS;
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  const ss = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(cols); sh.setFrozenRows(1); }
  return sh;
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function clean_(v, n) { let s = String(v == null ? '' : v).slice(0, n || 1000); if (/^[=+\-@]/.test(s)) s = "'" + s; return s; }
function authed_(key) { const k = PropertiesService.getScriptProperties().getProperty('READ_KEY'); return !!k && key === k; }

function doPost(e) {
  let data;
  try { data = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: 'bad json' }); }
  if (data.action) return admin_(data);
  const list = (Array.isArray(data.reports) ? data.reports : []).slice(0, 20);
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const nStats = addStats_(data.stats);
    const sh = sheet_();
    const last = sh.getLastRow();
    const from = Math.max(2, last - 1000);
    const seen = new Set(last >= 2 ? sh.getRange(from, 2, last - from + 1, 1).getValues().map((r) => String(r[0])) : []);
    const now = new Date();
    const rows = list.filter((r) => r && r.rid && !seen.has(String(r.rid)) && r.reason).map((r) =>
      COLS.map((c) => (c === 'received' ? now : c === 'status' ? 'new' : c === 'note' ? '' : clean_(r[c]))));
    if (rows.length) sh.getRange(sh.getLastRow() + 1, 1, rows.length, COLS.length).setValues(rows);
    return out_({ ok: true, added: rows.length, stats: nStats });
  } finally { lock.releaseLock(); }
}

// счётчики: одна строка на "deck|id|qi" + уровень, n и ok прибавляются
function addStats_(stats) {
  if (!stats || typeof stats !== 'object') return 0;
  const sh = sheet_(STAT_SHEET, STAT_COLS);
  const last = sh.getLastRow();
  const vals = last >= 2 ? sh.getRange(2, 1, last - 1, 5).getValues() : [];
  const idx = {};
  vals.forEach((r, i) => (idx[r[0] + '#' + r[1]] = i));
  const now = new Date();
  const fresh = [];
  let touched = false;
  let n = 0;
  Object.keys(stats).slice(0, 1500).forEach((full) => {
    const c = stats[full];
    if (!Array.isArray(c)) return;
    const add = Math.max(0, Math.min(1000, +c[0] || 0)), good = Math.max(0, Math.min(add, +c[1] || 0));
    if (!add) return;
    const cut = full.lastIndexOf('|');
    const key = clean_(full.slice(0, cut), 120), lv = Math.max(1, Math.min(4, +full.slice(cut + 1) || 1));
    const id = key + '#' + lv;
    if (id in idx && idx[id] < vals.length) { const r = vals[idx[id]]; r[2] = (+r[2] || 0) + add; r[3] = (+r[3] || 0) + good; r[4] = now; touched = true; }
    else { idx[id] = vals.length + fresh.length; fresh.push([key, lv, add, good, now]); }
    n++;
  });
  if (touched) sh.getRange(2, 3, vals.length, 3).setValues(vals.map((r) => [r[2], r[3], r[4]]));
  if (fresh.length) sh.getRange(last + 1, 1, fresh.length, STAT_COLS.length).setValues(fresh);
  return n;
}

// GET ?key=READ_KEY[&status=new] → жалобы JSON-ом; ?key=…&what=stats → счётчики статистики
function doGet(e) {
  const q = e.parameter || {};
  if (!authed_(q.key)) return out_({ ok: false, error: 'key' });
  if (q.what === 'stats') {
    const v = sheet_(STAT_SHEET, STAT_COLS).getDataRange().getValues(); v.shift();
    return out_({ ok: true, count: v.length, stats: v.map((r) => ({ key: r[0], lv: r[1], n: r[2], ok: r[3] })) });
  }
  const sh = sheet_();
  const vals = sh.getDataRange().getValues();
  const head = vals.shift();
  let rows = vals.map((r, i) => { const o = { row: i + 2 }; head.forEach((h, j) => (o[h] = r[j] instanceof Date ? r[j].toISOString() : r[j])); return o; });
  if (q.status) rows = rows.filter((r) => r.status === q.status);
  return out_({ ok: true, count: rows.length, reports: rows });
}

// POST {action:'status', key, rids:[…], status, note}
function admin_(d) {
  if (!authed_(d.key)) return out_({ ok: false, error: 'key' });
  if (d.action !== 'status' || STATUSES.indexOf(d.status) < 0) return out_({ ok: false, error: 'action' });
  const sh = sheet_();
  const ids = sh.getRange(2, 2, Math.max(1, sh.getLastRow() - 1), 1).getValues().map((r) => String(r[0]));
  const want = new Set((d.rids || []).map(String));
  let n = 0;
  ids.forEach((id, i) => {
    if (!want.has(id)) return;
    sh.getRange(i + 2, COLS.indexOf('status') + 1).setValue(d.status);
    if (d.note) sh.getRange(i + 2, COLS.indexOf('note') + 1).setValue(clean_(d.note, 500));
    n++;
  });
  return out_({ ok: true, updated: n });
}
