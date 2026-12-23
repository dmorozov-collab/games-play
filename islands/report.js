/* Острова знаний — жалобы на ошибки в вопросах и карточках.
   Кнопка «i» в углу каждой карточки вопроса (.q-card) и карточки «Узнай» (.learn .card).
   Экран вопроса заранее кладёт контекст в window.ISL_Q = { item, kind, ans, opts, why }.
   Жалоба без личных данных: id вопроса, остров, текст, ответ, причина, комментарий, версия, платформа.
   Очередь и отправка — общий модуль net.js (localStorage 'islands.net', уходит при появлении сети). */
(function () {
  'use strict';
  const DAY_LIMIT = 30; // не больше жалоб в день с устройства
  const REASONS = [
    ['answer', _t('Ошибка в ответе')],
    ['wording', _t('Неточная формулировка')],
    ['offensive', _t('Обидное или некорректное содержание')],
    ['other', _t('Другое')],
  ];
  const app = document.getElementById('app');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cut = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);

  // ---------- стили ----------
  const css = document.createElement('style');
  css.textContent =
    '.rep-host{position:relative}' +
    '.rep-i{position:absolute;top:6px;right:6px;width:28px;height:28px;border-radius:50%;border:2px solid var(--edge,#d9bf98);background:var(--paper,#fbf3e4);color:var(--ink2,#7a5a44);font:italic 800 15px/1 Georgia,serif;display:grid;place-items:center;cursor:pointer;z-index:5;padding:0;opacity:.85}' +
    '.rep-i:active{transform:scale(.92)}' +
    '.rep-modal .rep-q{font-size:14px;color:var(--ink2,#7a5a44);max-height:76px;overflow:auto;margin:0}' +
    '.rep-reasons{display:flex;flex-direction:column;gap:8px}' +
    '.rep-reasons label{display:flex;align-items:center;gap:10px;padding:10px 12px;border:2px solid var(--edge,#d9bf98);border-radius:14px;font-weight:700;font-size:15px;cursor:pointer;background:#fff8}' +
    '.rep-reasons input{width:18px;height:18px;accent-color:#e08a3c;flex:none}' +
    '.rep-reasons label.on{border-color:#e08a3c;background:#fff3e2}' +
    '.rep-modal textarea{width:100%;box-sizing:border-box;min-height:64px;border:2px solid var(--edge,#d9bf98);border-radius:14px;padding:10px;font:inherit;font-size:15px;background:#fff;color:inherit;resize:none}' +
    '.rep-row{display:flex;gap:10px}.rep-row .btn{flex:1}' +
    '.rep-note{font-size:12px;color:var(--ink2,#7a5a44);text-align:center;margin:-4px 0 0}';
  document.head.appendChild(css);

  // ---------- очередь: общий модуль net.js ----------
  const LKEY = 'islands.reports.days';
  const today = () => new Date().toISOString().slice(0, 10);
  function version() {
    const sc = document.querySelector('script[src^="app.js"]');
    const web = sc ? (sc.getAttribute('src').match(/v=(\d+)/) || [])[1] : '';
    return (window.ISLANDS_APP_VERSION ? window.ISLANDS_APP_VERSION + ' / ' : '') + 'web v' + (web || '?');
  }
  function platform() {
    const ua = navigator.userAgent;
    const ios = (ua.match(/OS (\d+)[._](\d+)/) || []);
    const os = /iPhone|iPad|iPod/.test(ua) ? 'iOS ' + (ios[1] ? ios[1] + '.' + ios[2] : '') : /Android/.test(ua) ? 'Android' : /Mac/.test(ua) ? 'macOS' : /Windows/.test(ua) ? 'Windows' : 'other';
    return (window.ISLANDS_NATIVE ? 'app ' : 'browser ') + os.trim();
  }
  function islandName(item) {
    const I = window.ISL;
    const d = String(item || '').split(':')[0];
    const isl = I && I.ISL && I.ISL[d];
    if (isl) return isl.name;
    const names = { riddle: _t('Загадки Фили'), truth: _t('Правда или выдумка'), quotes: _t('Кто сказал?'), gallery: _t('Галерея'), timeline: _t('Угадай год'), chrono: _t('Машина времени'), newyear: _t('Новогодний остров'), spaceweek: _t('Неделя космоса') };
    return names[d] || d;
  }
  function enqueue(r) {
    let days = {};
    try { days = JSON.parse(localStorage.getItem(LKEY) || '{}'); } catch (e) {}
    const d = today();
    if ((days[d] || 0) >= DAY_LIMIT) return false;
    days = { [d]: (days[d] || 0) + 1 };
    try { localStorage.setItem(LKEY, JSON.stringify(days)); } catch (e) {}
    if (window.IslandsNet) window.IslandsNet.report(r);
    return true;
  }

  // ---------- окно жалобы ----------
  function cardText(card) {
    const c = card.cloneNode(true);
    c.querySelectorAll('.rep-i,button').forEach((b) => b.remove());
    c.querySelectorAll('div,p,br,li,.title').forEach((e) => e.after(' ')); // detached node: innerText has no line breaks
    return cut(c.textContent, 600);
  }
  function toast(msg) {
    if (window.ISL && window.ISL.toast) return window.ISL.toast(msg, 2200);
  }
  function open(card, ctx) {
    const text = cardText(card);
    const m = document.createElement('div');
    m.className = 'modal-bg';
    m.innerHTML = _t('<div class="modal rep-modal"><div class="title" style="margin:0;font-size:20px">Сообщить об ошибке</div>') +
      '<p class="rep-q">' + esc(text) + '</p>' +
      '<div class="rep-reasons">' + REASONS.map(([k, t]) => '<label><input type="radio" name="rep" value="' + k + '">' + esc(t) + '</label>').join('') + '</div>' +
      _t('<textarea maxlength="500" placeholder="Комментарий (необязательно). Например, какой ответ верный"></textarea>') +
      _t('<p class="rep-note">Отправим только этот вопрос и ваш комментарий, без личных данных.</p>') +
      _t('<div class="rep-row"><button class="btn c3 rep-cancel">Отмена</button><button class="btn primary rep-send" disabled>Отправить</button></div></div>');
    const send = m.querySelector('.rep-send');
    m.querySelectorAll('.rep-reasons input').forEach((inp) => inp.addEventListener('change', () => {
      m.querySelectorAll('.rep-reasons label').forEach((l) => l.classList.toggle('on', l.contains(inp) && inp.checked));
      send.disabled = false;
    }));
    const close = () => m.remove();
    m.addEventListener('click', (e) => { if (e.target === m) close(); });
    m.querySelector('.rep-cancel').addEventListener('click', close);
    send.addEventListener('click', () => {
      const sel = m.querySelector('.rep-reasons input:checked');
      if (!sel) return;
      const r = {
        rid: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
        ts: new Date().toISOString(),
        qid: cut((window.XL ? window.LANG + '/' : '') + (ctx.item || ''), 120), // другие наборы: en/deck:id, es/deck:id …
        island: cut(islandName(ctx.item), 60),
        kind: cut(ctx.kind || '', 20),
        q: text,
        ans: cut(ctx.ans, 300),
        opts: Array.isArray(ctx.opts) ? ctx.opts.map((o) => cut(o, 120)).join(' | ') : '',
        why: cut(ctx.why, 600),
        reason: sel.value,
        comment: cut(m.querySelector('textarea').value, 500),
        ver: version(),
        platform: platform(),
      };
      close();
      const ok = enqueue(r);
      toast(ok ? (navigator.onLine === false || !(window.IslandsNet && window.IslandsNet.configured) ? _t('Спасибо! Отправим, когда появится сеть') : _t('Спасибо! Мы проверим этот вопрос')) : _t('Сегодня уже много жалоб. Попробуйте завтра'));
    });
    app.appendChild(m);
  }

  // ---------- кнопка «i» ----------
  function attach(card, ctx) {
    if (card.querySelector(':scope > .rep-i')) return;
    card.classList.add('rep-host');
    const b = document.createElement('button');
    b.className = 'rep-i';
    b.setAttribute('aria-label', _t('Сообщить об ошибке'));
    b.textContent = 'i';
    b.addEventListener('click', (e) => { e.stopPropagation(); open(card, ctx); });
    card.appendChild(b);
  }
  function scan() {
    const card = app.querySelector('.q-card:not(.rep-host), .learn .card:not(.rep-host)');
    if (!card) return;
    // контекст снимаем в момент появления карточки: следующий экран перезапишет window.ISL_Q
    attach(card, Object.assign({}, window.ISL_Q || {}));
  }
  new MutationObserver(scan).observe(app, { childList: true, subtree: true });

})();
