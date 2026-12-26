// Series UI localization. Language = saved choice, ?lang=, or the phone language; default English outside Russian.
// L('Текст {0}', x)  -> translated text with {0}.. filled in (key = the Russian source text).
// P(n, 'эпизод|эпизода|эпизодов') -> "n episodes" using the language's plural rules.
// Dictionaries: i18n/ui.<lang>.js (window.I18N_UI = { "<ru key>": "text" | { one, few, many, other } }), made by tools/apply_i18n.py.
(function () {
  const LANGS = ['ru', 'en', 'es', 'pt', 'fr', 'de'];  // it, tr, pl, id, ja, ko, zh: later (user 2026-12-09)
  const NAMES = { ru: 'Русский', en: 'English', es: 'Español', pt: 'Português', fr: 'Français', de: 'Deutsch', it: 'Italiano', tr: 'Türkçe',
    pl: 'Polski', id: 'Bahasa Indonesia', ja: '日本語', ko: '한국어', zh: '简体中文' };
  function detect() {
    const q = new URLSearchParams(location.search).get('lang');
    if (q && LANGS.includes(q)) { localStorage.setItem('series:lang', q); return q; }
    const s = localStorage.getItem('series:lang'); if (s && LANGS.includes(s)) return s;
    for (const l of (navigator.languages || [navigator.language || ''])) {
      const b = String(l).slice(0, 2).toLowerCase(); if (b === 'uk' || b === 'be' || b === 'kk') return 'ru'; if (LANGS.includes(b)) return b;
    }
    return 'en';
  }
  const lang = detect();
  document.documentElement.lang = lang;
  window.I18N_UI = window.I18N_UI || {};
  if (lang !== 'ru') document.write('<script src="i18n/ui.' + lang + '.js"><\/script>');
  const fill = (s, a) => String(s).replace(/\{(\d+)\}/g, (_, k) => a[k] ?? '');
  const rules = (() => { try { return new Intl.PluralRules(lang); } catch (e) { return { select: n => n === 1 ? 'one' : 'other' }; } })();
  window.L = (key, ...a) => { const t = window.I18N_UI[key]; return fill(typeof t === 'string' && t ? t : key, a); };
  window.P = (n, forms) => {
    const t = window.I18N_UI[forms];
    if (t && typeof t === 'object') return n + ' ' + (t[rules.select(n)] || t.other || t.one || '');
    const [a, b, c] = forms.split('|');   // Russian source forms
    return n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? b : c);
  };
  window.I18N = {
    lang, LANGS, NAMES,
    set(l) { if (!LANGS.includes(l)) return; localStorage.setItem('series:lang', l); const u = new URL(location.href); u.searchParams.delete('lang'); if (u.toString() === location.href) location.reload(); else location.replace(u.toString()); },
    // text object from catalog / story: {ru, en, es, ...}
    pick(t) { if (t == null) return ''; if (typeof t !== 'object') return String(t); return t[lang] ?? t.en ?? t.ru ?? Object.values(t)[0] ?? ''; },
    // static markup: <x data-i18n>Русский текст</x>
    apply(root) { (root || document).querySelectorAll('[data-i18n]').forEach(el => { if (!el.dataset.i18nKey) el.dataset.i18nKey = el.textContent.trim(); el.textContent = L(el.dataset.i18nKey); }); },
  };
  document.addEventListener('DOMContentLoaded', () => I18N.apply());
})();
