/* Острова знаний — язык и набор контента.
   Одно приложение, несколько наборов: 'ru' (Россия), 'en' (США), 'es' (Испания и Латинская Америка),
   'pt' (Бразилия), 'de' (Германия, Австрия, Швейцария), 'ja' (Япония), 'ko' (Корея). Набор выбирается по языку телефона,
   в Профиле его можно сменить вручную (localStorage 'islands.lang', затем перезагрузка).
   Тексты интерфейса в коде написаны по-русски и обёрнуты в _t('…'): в другом наборе перевод берётся
   из window.I18N_<LANG> (i18n/<lang>.js, грузится здесь же), если перевода нет — остаётся русский текст.
   Контент: data/<колода>.json (ru) и data/<lang>/<колода>.json. Колода без файла в наборе скрыта.
   Проверка: #lang=es и т. п. в адресе. */
(function () {
  'use strict';
  const KEY = 'islands.lang';
  const ALL = ['ru', 'en', 'es', 'pt', 'de', 'ja', 'ko'];
  const RU_LANGS = /^(ru|be|kk|ky|tg)\b/i;
  function fromLocale(s) {
    s = String(s || '').toLowerCase();
    if (RU_LANGS.test(s)) return 'ru';
    const p = s.split(/[-_]/)[0];
    return ALL.includes(p) ? p : null;
  }
  function detect() {
    const h = (location.hash.match(/lang=(ru|en|es|pt|de|ja|ko)/) || [])[1];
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
  window.LANG_NAMES = { ru: 'Русский', en: 'English (US)', es: 'Español', pt: 'Português (Brasil)', de: 'Deutsch', ja: '日本語', ko: '한국어' };
  // описание набора на его же языке: показывается в выборе языка в Профиле
  window.LANG_DESC = {
    ru: 'Русские острова: Пушкин, история России, Новый год и другие.',
    en: 'American islands: Mark Twain, US history, Christmas and more.',
    es: 'Islas del mundo hispano: Cervantes, la historia de España y América Latina, la Navidad y los Reyes Magos.',
    pt: 'Ilhas do Brasil: Machado de Assis, a história do Brasil, o Natal e muito mais.',
    de: 'Deutschsprachige Inseln: Goethe, deutsche Geschichte, Weihnachten und mehr.',
    ja: '日本ならではの島：夏目漱石、日本の歴史、お正月など。',
    ko: '한국만의 섬: 윤동주, 한국사, 설날 등.',
  };
  // мелочи оформления по языку: кавычки, разделитель тысяч, где в названии валюты основное слово,
  // знак деления, конец праздничного события.
  // cjk: язык без пробелов/с иероглифами (точки, переносы и форма вопросов в app.js); bc, yr — как пишется год
  // Соллаль (корейский Новый год по Луне), месяц и день по корейскому календарю; остров открыт до недели после него
  const SEOLLAL = { 2027: [2, 7], 2028: [1, 27], 2029: [2, 13], 2030: [2, 3], 2031: [1, 23], 2032: [2, 11], 2033: [1, 31], 2034: [2, 19], 2035: [2, 8], 2036: [1, 28], 2037: [2, 15], 2038: [2, 4], 2039: [1, 24], 2040: [2, 12] };
  const afterSeollal = (y) => { const [m, n] = SEOLLAL[y] || [2, 20], d = new Date(y, m - 1, n + 7); return [d.getMonth() + 1, d.getDate()]; };
  window.L10N = {
    ru: { q: ['«', '»'], sep: ' ', curLast: false, div: ' : ', until: '14 января', title: 'Острова знаний' },
    en: { q: ['“', '”'], sep: ',', curLast: true, div: ' ÷ ', until: 'January 6', title: 'Knowledge Islands' },
    es: { q: ['«', '»'], sep: '.', curLast: false, div: ' : ', until: '6 de enero', title: 'Islas del saber' },
    pt: { q: ['“', '”'], sep: '.', curLast: false, div: ' ÷ ', until: '6 de janeiro', title: 'Ilhas do saber' },
    de: { q: ['„', '“'], sep: '.', curLast: false, div: ' : ', until: '6. Januar', title: 'Wissensinseln' },
    ja: { q: ['「', '」'], sep: ',', curBase: /^(米|CFA|スイス)/, div: ' ÷ ', until: '1月14日', to: [1, 14], bc: '紀元前', yr: '年', title: '知識の島' },
    ko: { q: ['‘', '’'], sep: ',', curLast: true, div: ' ÷ ', to: afterSeollal, untilOf: (d) => (d.getMonth() + 1) + '월 ' + d.getDate() + '일', bc: '기원전 ', yr: '년', title: '지식의 섬' },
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
  if (LANG !== 'ru') document.write('<script src="i18n/' + LANG + '.js?v=9"><\/script>');
})();
