/* Острова знаний — язык и набор контента.
   Одно приложение, несколько наборов: 'ru' (Россия), 'en' (США), 'es' (Испания и Латинская Америка),
   'pt' (Бразилия), 'de' (Германия, Австрия, Швейцария). Набор выбирается по языку телефона,
   в Профиле его можно сменить вручную (localStorage 'islands.lang', затем перезагрузка).
   Тексты интерфейса в коде написаны по-русски и обёрнуты в _t('…'): в другом наборе перевод берётся
   из window.I18N_<LANG> (i18n/<lang>.js, грузится здесь же), если перевода нет — остаётся русский текст.
   Контент: data/<колода>.json (ru) и data/<lang>/<колода>.json. Колода без файла в наборе скрыта.
   Проверка: #lang=es и т. п. в адресе. */
(function () {
  'use strict';
  const KEY = 'islands.lang';
  const ALL = ['ru', 'en', 'es', 'pt', 'de'];
  const RU_LANGS = /^(ru|be|kk|ky|tg)\b/i;
  function fromLocale(s) {
    s = String(s || '').toLowerCase();
    if (RU_LANGS.test(s)) return 'ru';
    const p = s.split(/[-_]/)[0];
    return ALL.includes(p) ? p : null;
  }
  function detect() {
    const h = (location.hash.match(/lang=(ru|en|es|pt|de)/) || [])[1];
    if (h) return h;
    try { const s = localStorage.getItem(KEY); if (ALL.includes(s)) return s; } catch (e) { /* private mode */ }
    const list = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'ru']);
    // первый язык из списка телефона, который у нас есть; иначе английский
    for (const l of list) { const x = fromLocale(l); if (x) return x; }
    return 'en';
  }
  const LANG = detect();
  window.LANG = LANG;
  window.XL = LANG !== 'ru'; // любой нерусский набор
  window.EN = LANG === 'en'; // именно американский набор (мили, ÷)
  window.LANG_NAMES = { ru: 'Русский', en: 'English (US)', es: 'Español', pt: 'Português (Brasil)', de: 'Deutsch' };
  // описание набора на его же языке: показывается в выборе языка в Профиле
  window.LANG_DESC = {
    ru: 'Русские острова: Пушкин, история России, Новый год и другие.',
    en: 'American islands: Mark Twain, US history, Christmas and more.',
    es: 'Islas del mundo hispano: Cervantes, la historia de España y América Latina, la Navidad y los Reyes Magos.',
    pt: 'Ilhas do Brasil: Machado de Assis, a história do Brasil, o Natal e muito mais.',
    de: 'Deutschsprachige Inseln: Goethe, deutsche Geschichte, Weihnachten und mehr.',
  };
  // мелочи оформления по языку: кавычки, разделитель тысяч, где в названии валюты основное слово,
  // знак деления, конец праздничного события
  window.L10N = {
    ru: { q: ['«', '»'], sep: ' ', curLast: false, div: ' : ', until: '14 января', untilSpace: '12 апреля', title: 'Острова знаний' },
    en: { q: ['“', '”'], sep: ',', curLast: true, div: ' ÷ ', until: 'January 6', untilSpace: 'April 12', title: 'Knowledge Islands' },
    es: { q: ['«', '»'], sep: '.', curLast: false, div: ' : ', until: '6 de enero', untilSpace: '12 de abril', title: 'Islas del saber' },
    pt: { q: ['“', '”'], sep: '.', curLast: false, div: ' ÷ ', until: '6 de janeiro', untilSpace: '12 de abril', title: 'Ilhas do saber' },
    de: { q: ['„', '“'], sep: '.', curLast: false, div: ' : ', until: '6. Januar', untilSpace: '12. April', title: 'Wissensinseln' },
  }[LANG];
  document.documentElement.lang = LANG === 'pt' ? 'pt-BR' : LANG;
  window._t = function (s) {
    if (LANG === 'ru') return s;
    const d = window['I18N_' + LANG.toUpperCase()];
    return (d && Object.prototype.hasOwnProperty.call(d, s)) ? d[s] : s;
  };
  // путь к файлу контента набора
  window.dataPath = function (name) { return LANG === 'ru' ? 'data/' + name + '.json' : 'data/' + LANG + '/' + name + '.json'; };
  window.setLang = function (l) {
    try { localStorage.setItem(KEY, l); } catch (e) { /* private mode */ }
    location.hash = '';
    location.reload();
  };
  document.title = window.L10N.title;
  // строки интерфейса нужного языка: обычный <script>, чтобы они были готовы до app.js
  if (LANG !== 'ru') document.write('<script src="i18n/' + LANG + '.js?v=6"><\/script>');
})();
