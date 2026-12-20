/* Острова знаний — общий модуль отправки в облако (без своего сервера).
   Приёмник: Google Apps Script → Google Таблица (tools/reports_apps_script.gs).
   Всё копится в localStorage 'islands.net' (прогресс islands.v1 не трогаем) и уходит, когда есть сеть.
   API (window.IslandsNet):
     report(obj)            — жалоба на вопрос (report.js)
     stat({k, ok, lv})      — статистика ответа: k = "deck|id|qi", ok 0/1, lv 1..4.
                              Суммируется на устройстве в счётчики [ответов, верных] по k|lv, уходит пачкой.
     flush()                — отправить сейчас (само зовётся при запуске, возврате в игру, появлении сети, раз в 2 мин)
   В клиенте нет ключей: запись открытая, чтение только с ключом в Script Properties. */
(function () {
  'use strict';
  // URL веб-приложения Apps Script (…/exec). Пусто — всё копится и уйдёт, когда URL появится.
  const ENDPOINT = 'https://script.google.com/macros/s/AKfycby9p31gvhG1IvpudU1khDcmTlZzDIlPscI5kA_hmEBFIfmHX60V12Wr0h9qDa9VDbM2hA/exec';
  const KEY = 'islands.net';
  const MAX_REPORTS = 200, MAX_STAT_KEYS = 3000;

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }
  function store(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function S() { const s = load(); s.reports = s.reports || []; s.stats = s.stats || {}; return s; }

  function report(r) {
    const s = S();
    s.reports.push(r);
    if (s.reports.length > MAX_REPORTS) s.reports = s.reports.slice(-MAX_REPORTS);
    store(s);
    flush();
  }
  function stat(e) {
    if (!e || !e.k) return;
    const lv = Math.max(1, Math.min(4, +e.lv || 1));
    const k = String(e.k).slice(0, 120) + '|' + lv;
    const s = S();
    if (!s.stats[k] && Object.keys(s.stats).length >= MAX_STAT_KEYS) return;
    const c = s.stats[k] || (s.stats[k] = [0, 0]);
    c[0]++; if (e.ok) c[1]++;
    store(s);
  }

  let sending = false;
  function flush() {
    if (!ENDPOINT || sending || navigator.onLine === false) return;
    const s = S();
    const reports = s.reports.slice(0, 20);
    const keys = Object.keys(s.stats).slice(0, 1000);
    if (!reports.length && !keys.length) return;
    const stats = {}; keys.forEach((k) => (stats[k] = s.stats[k]));
    sending = true;
    // text/plain + no-cors: без предварительного запроса CORS; ответ не читаем, успех = запрос ушёл
    fetch(ENDPOINT, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ v: 1, reports, stats }) })
      .then(() => {
        const s2 = S();
        const sent = new Set(reports.map((r) => r.rid));
        s2.reports = s2.reports.filter((r) => !sent.has(r.rid));
        // вычитаем отправленное (пока шёл запрос, могли добавиться новые ответы)
        keys.forEach((k) => { const c = s2.stats[k]; if (!c) return; c[0] -= stats[k][0]; c[1] -= stats[k][1]; if (c[0] <= 0) delete s2.stats[k]; });
        store(s2);
        sending = false;
        if (s2.reports.length || Object.keys(s2.stats).length) setTimeout(flush, 2000);
      })
      .catch(() => { sending = false; });
  }
  window.addEventListener('online', flush);
  document.addEventListener('visibilitychange', () => setTimeout(flush, document.hidden ? 0 : 1500));
  setTimeout(flush, 5000);
  setInterval(flush, 120000);

  window.IslandsNet = { report, stat, flush, configured: !!ENDPOINT, pending: () => { const s = S(); return { reports: s.reports.length, stats: Object.keys(s.stats).length }; } };
})();
