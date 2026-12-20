/* Острова знаний — язык и набор контента.
   Одно приложение, два набора: 'ru' (Россия) и 'en' (США). Набор выбирается по языку телефона,
   в Профиле его можно сменить вручную (сохраняется в localStorage 'islands.lang', затем перезагрузка).
   Тексты интерфейса в коде написаны по-русски и обёрнуты в _t('…'): в наборе 'en' перевод берётся
   из window.I18N_EN (i18n/en.js), если перевода нет — остаётся русский текст.
   Контент: data/<колода>.json (ru) и data/en/<колода>.json (en). Колода без английского файла в 'en' скрыта.
   Проверка: #lang=en или #lang=ru в адресе. */
(function () {
  'use strict';
  const KEY = 'islands.lang';
  const RU_LANGS = /^(ru|be|kk|ky|tg)\b/i;
  function detect() {
    const h = (location.hash.match(/lang=(ru|en)/) || [])[1];
    if (h) return h;
    try { const s = localStorage.getItem(KEY); if (s === 'ru' || s === 'en') return s; } catch (e) { /* private mode */ }
    const list = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'ru']);
    return RU_LANGS.test(list[0] || 'ru') ? 'ru' : 'en';
  }
  const LANG = detect();
  window.LANG = LANG;
  window.EN = LANG === 'en';
  document.documentElement.lang = LANG;
  window._t = function (s) {
    if (LANG === 'ru') return s;
    const d = window.I18N_EN;
    return (d && Object.prototype.hasOwnProperty.call(d, s)) ? d[s] : s;
  };
  // путь к файлу контента набора
  window.dataPath = function (name) { return LANG === 'en' ? 'data/en/' + name + '.json' : 'data/' + name + '.json'; };
  window.setLang = function (l) {
    try { localStorage.setItem(KEY, l); } catch (e) { /* private mode */ }
    location.hash = '';
    location.reload();
  };
  if (LANG === 'en') document.title = 'Knowledge Islands';
})();
