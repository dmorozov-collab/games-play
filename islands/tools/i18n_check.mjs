// Проверка английского набора интерфейса.
// 1) Русский текст в коде должен быть обёрнут в _t('…'), иначе в наборе 'en' он останется русским.
// 2) У каждого _t('…') должен быть перевод в i18n/en.js (window.I18N_EN, ключ — русский текст целиком).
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
new Function('window', fs.readFileSync(path.join(root, 'i18n/en.js'), 'utf8'))(global.window);
const EN = global.window.I18N_EN || {};
let bad = 0;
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
      if (wrapped && !(n.value in EN)) { bad++; console.log(`${f}:${n.loc.start.line} нет перевода: ${JSON.stringify(n.value)}`); }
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
