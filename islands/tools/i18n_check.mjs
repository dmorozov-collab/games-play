// Проверка английского набора интерфейса.
// 1) Русский текст в коде должен быть обёрнут в _t('…'), иначе в наборе 'en' он останется русским.
// 2) У каждого _t('…') должен быть перевод в каждом i18n/<lang>.js (window.I18N_<LANG>, ключ — русский текст целиком).
//    Переводы должны сохранять HTML-теги.
// --wrap: обернуть все необёрнутые русские строки в _t(…) (правит файлы на месте).
// Usage: node islands/tools/i18n_check.mjs [--wrap]   (нужен acorn: npm i acorn, или глобальный из node-tools)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let acorn;
try { acorn = require('acorn'); } catch (e) { acorn = await import('/opt/node-tools/node_modules/acorn/dist/acorn.mjs'); }
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILES = ['app.js', 'compete.js', 'report.js'];
const CY = /[А-Яа-яЁё]/;
const wrap = process.argv.includes('--wrap');
global.window = {};
const DICTS = {};
for (const f of fs.readdirSync(path.join(root, 'i18n')).filter((x) => /^[a-z]{2}\.js$/.test(x)).sort()) {
  new Function('window', fs.readFileSync(path.join(root, 'i18n', f), 'utf8'))(global.window);
  DICTS[f.slice(0, 2)] = global.window['I18N_' + f.slice(0, 2).toUpperCase()] || {};
}
const tags = (s) => (s.match(/<[^>]+>/g) || []).map((t) => t.replace(/\s.*$/, '')).join('');
let bad = 0;
for (const [l, d] of Object.entries(DICTS)) for (const [k, v] of Object.entries(d)) {
  if (tags(k) !== tags(v)) { bad++; console.log(`i18n/${l}.js: теги не совпадают: ${JSON.stringify(k).slice(0, 90)}`); }
  if (CY.test(v)) { bad++; console.log(`i18n/${l}.js: русский текст в переводе: ${JSON.stringify(v).slice(0, 90)}`); }
}
for (const f of FILES) {
  const file = path.join(root, f);
  let src = fs.readFileSync(file, 'utf8');
  const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script', locations: true });
  const raw = [];
  (function walk(n, parent, key) {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'Literal' && typeof n.value === 'string' && CY.test(n.value)) {
      const isKey = parent && parent.type === 'Property' && key === 'key' && !parent.computed;
      const wrapped = parent && parent.type === 'CallExpression' && parent.callee.type === 'Identifier' && parent.callee.name === '_t';
      if (wrapped) for (const [l, d] of Object.entries(DICTS)) if (!(n.value in d)) { bad++; console.log(`${f}:${n.loc.start.line} нет перевода (${l}): ${JSON.stringify(n.value).slice(0, 100)}`); }
      // EN ? 'English' : 'Русский' — текст уже на обоих языках (кнопка смены языка, даты события)
      const bilingual = parent && parent.type === 'ConditionalExpression' && parent.test.type === 'Identifier' && parent.test.name === 'EN';
      if (!wrapped && !isKey && !bilingual) raw.push(n);
    }
    if (n.type === 'TemplateLiteral' && n.quasis.some((q) => CY.test(q.value.cooked))) { bad++; console.log(`${f}:${n.loc.start.line} шаблонная строка с русским текстом: перепиши через _t('…') + …`); }
    for (const k in n) { const c = n[k]; if (Array.isArray(c)) c.forEach((x) => walk(x, n, k)); else if (c && typeof c.type === 'string') walk(c, n, k); }
  })(ast, null, null);
  if (wrap && raw.length) {
    raw.sort((a, b) => b.start - a.start).forEach((n) => { src = src.slice(0, n.start) + '_t(' + src.slice(n.start, n.end) + ')' + src.slice(n.end); });
    fs.writeFileSync(file, src);
    console.log(`${f}: обёрнуто ${raw.length}, запусти проверку ещё раз`);
  } else raw.forEach((n) => { bad++; console.log(`${f}:${n.loc.start.line} русская строка без _t: ${JSON.stringify(n.value).slice(0, 80)}`); });
}
console.log(bad ? `Проблем: ${bad}` : 'OK: весь интерфейс переведён');
process.exit(bad ? 1 : 0);
