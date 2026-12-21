/* Острова знаний — соревнования (без сервера).
   Вопросы дня для всех, дуэль по ссылке/QR, игра рядом (мост iOS), игра компанией,
   турнир на выбывание, ставка уверенности, табло тем, гонка с призраком, босс недели.
   Использует window.ISL из app.js. Новые поля прогресса добавляются в тот же islands.v1. */
(function () {
  'use strict';
  const I = window.ISL;
  if (!I) return;
  const { $, esc, shuffle, pick, one, toast, sky, show } = I;
  const S = () => I.state;
  const WEB_URL = 'https://dmorozov-collab.github.io/games-play/islands/';
  const APP_SCHEME = 'knowledgeislands://';

  // ---------- общие помощники ----------
  let timers = [];
  function later(fn, ms) { const id = setTimeout(fn, ms); timers.push(id); return id; }
  let ticker = null;
  function stopAll() { timers.forEach(clearTimeout); timers = []; if (ticker) clearInterval(ticker); ticker = null; }
  function owl() { return I.ART.owl; }
  // VS card: my owl in my league frame; the friend's league badge if their link carries it
  function vsAvatars(scr, them) {
    if (!I.avatar) return;
    const mine = scr.querySelector('.vs img'); if (mine) mine.outerHTML = I.avatar('vsa');
    const re = scr.querySelector('.vs .re'); if (re && them != null) re.outerHTML = I.avatar('vsa', them);
  }
  function withSeed(seed, fn) { const orig = Math.random; Math.random = I.seeded(String(seed)); try { return fn(); } finally { Math.random = orig; } }
  const randSeed = () => Math.floor(Math.random() * 2176782336).toString(36);
  function allDecks() { return I.DECKS.filter((d) => I.LESSONS[d] && I.T[d]); }
  function deckKeys(d, maxDiff, minDiff) {
    const out = new Set();
    I.LESSONS[d].forEach((l) => { const df = l.difficulty || 1; if (df <= (maxDiff || 3) && df >= (minDiff || 1)) l.items.forEach((id) => { const k = d + ':' + id; if (I.validKey(k)) out.add(k); }); });
    return [...out];
  }
  // n ключей по разным темам, без повторов; lvs — уровень каждого вопроса (1 лёгкий … 4 ультра, см. LEVELS.md).
  // Ключ несёт уровень: «space:sun@3». Если в темах нет вопроса нужного уровня, берётся следующий уровень вверх;
  // ниже нужного уровня вопрос попадает, только когда в выбранных темах нет ничего выше.
  // Дуэль и игра рядом могут свести русский и американский наборы: там берутся только общие для обоих наборов
  // карточки (страны, математика и одинаковые карточки общих островов, список в data/shared.json).
  let SHARED = null;
  fetch('data/shared.json').then((r) => r.json()).then((j) => (SHARED = j)).catch(() => null);
  const COMMON_DECKS = ['flags', 'capitals', 'geo', 'money', 'bigger', 'math'];
  function isShared(k) { const [d, id] = I.splitKey(I.baseKey ? I.baseKey(k) : k); return COMMON_DECKS.includes(d) || !!(SHARED && SHARED[d] && SHARED[d].includes(id)); }
  function pickKeys(lvs, decks, used, shared) {
    if (!SHARED) shared = false; // список общих карточек ещё не загрузился: как раньше
    used = used || new Set();
    decks = decks || allDecks();
    if (shared) decks = decks.filter((d) => COMMON_DECKS.includes(d) || (SHARED && SHARED[d]));
    const from = (want) => {
      for (const d of shuffle(decks.slice())) {
        const ks = I.keysLv([d], want, want).filter((k) => !used.has(k) && (!shared || isShared(k)));
        if (ks.length) { const k = one(ks); used.add(k); return k + '@' + want; }
      }
      return null;
    };
    return lvs.map((lv) => {
      for (let w = lv; w <= 4; w++) { const k = from(w); if (k) return k; }
      for (let w = lv - 1; w >= 1; w--) { const k = from(w); if (k) return k; }
      return one(I.keysLv(['flags'], 1, 1)) + '@1';
    });
  }
  function taskFor(key, hard) {
    if (!key || !I.validKey(key)) return fallbackTask();
    const [deck, id] = I.splitKey(key);
    const D = I.T[deck], lv = I.keyLv(key);
    for (let g = 0; g < 6; g++) {
      const t = lv ? I.taskLv(key, lv, lv) : hard && D.q3 && D.hasHard && D.hasHard(id) ? D.q3(id) : I.anyTask(key);
      if (t && (t.kind === 'choice' || t.kind === 'grid')) return hard ? I.harden(t) : t;
    }
    const t = D.q1(id);
    return t && (t.kind === 'choice' || t.kind === 'grid') ? t : fallbackTask();
  }
  function fallbackTask() { return I.choice('', _t('<div class="q-text">Сколько планет в Солнечной системе?</div>'), _t('Восемь'), [_t('Семь'), _t('Девять'), _t('Десять')]); }
  const deckName = (key) => { const d = (key || '').split(':')[0]; return (I.ISL[d] && I.ISL[d].name) || _t('Разное'); };
  const speedPts = (ms, sec) => Math.round(10 * Math.max(0, sec * 1000 - ms) / (sec * 1000));
  function modal(html) { const m = $('<div class="modal-bg"><div class="modal">' + html + '</div></div>'); document.getElementById('app').appendChild(m); return m; }
  function celebrate(lv, newAch) {
    let delay = 400;
    if (lv && lv.after > lv.before) { later(() => I.levelUp(lv.after), delay); delay += 2400; }
    (newAch || []).forEach((a) => { later(() => toast(_t('🏆 Достижение: ') + a.name, 2000), delay); delay += 2200; });
  }
  function reward(xp) { const lv = I.addXp(xp); const a = I.checkAchievements(); celebrate(lv, a); }
  function topbar(back, mid) { return '<div class="topbar"><button class="iconbtn">' + (back === 'x' ? '✕' : '‹') + '</button>' + mid + '</div>'; }
  function titleBar(title, pill) { return '<div class="title" style="flex:1;margin:0;font-size:21px">' + title + '</div>' + (pill ? '<div class="pill">' + pill + '</div>' : ''); }
  function askName(cb) {
    if (S().name) return cb(S().name);
    const m = modal(_t('<div class="title" style="font-size:21px">Как тебя зовут?</div><div class="sub">Имя увидят друзья, которым ты отправишь вызов.</div><input class="cmp-input" maxlength="16" placeholder="Имя"><button class="btn primary">Готово</button>'));
    const inp = m.querySelector('input');
    m.querySelector('.btn').onclick = () => { const v = inp.value.trim().slice(0, 16); if (!v) return inp.focus(); S().name = v; I.save(); m.remove(); cb(v); };
    setTimeout(() => inp.focus(), 50);
  }

  // ---------- экран вопроса ----------
  // o: { t, top (html), time (сек, 0 = без таймера), pre (html), onQuit, onTick(ms, scr) }
  // cb(ok, ms, timeout, scr)
  function ask(o, cb) {
    stopAll();
    const t = o.t;
    window.ISL_Q = { item: t.item || '', kind: t.kind, ans: t.right, opts: t.kind === 'choice' ? t.opts.map((x) => x.text) : null, why: I.whyOf ? I.whyOf(t) : '' };
    const scr = sky($('<div class="screen cmp-q">' + topbar('x', o.top) + (o.time ? '<div class="tclock"><i style="animation-duration:' + o.time + 's"></i></div>' : '') + (o.under || '') + '<div class="task"><div class="card q-card">' + t.q + '</div>' + (o.pre || '') + '<div class="' + (t.kind === 'grid' ? 'flaggrid' + (t.opts.length === 2 ? ' two' : '') : 'answers') + '"></div><div class="feedback"></div></div></div>'));
    const box = scr.querySelector('.answers,.flaggrid');
    const t0 = Date.now();
    let locked = false;
    const finish = (ok, timeout) => {
      if (locked) return; locked = true;
      if (ticker) { clearInterval(ticker); ticker = null; }
      btns.forEach((b) => (b.disabled = true));
      if (!ok && btns[t.ok]) btns[t.ok].classList.add('good');
      if (t.item) I.srsHit(t.item, ok);
      I.statHit(t, ok);
      cb(ok, Math.min(Date.now() - t0, (o.time || 999) * 1000), timeout, scr);
    };
    const btns = t.opts.map((op, k) => {
      const b = t.kind === 'grid'
        ? $('<button class="flagbtn"' + (I.TEST && k === t.ok ? ' data-ok' : '') + '><img alt="" src="' + I.flag(op) + '">' + (t.labels ? '<span class="cap">' + esc(I.nm(op)) + '</span>' : '') + '</button>')
        : $('<button class="btn c' + (k % 4) + '"' + (I.TEST && k === t.ok ? ' data-ok' : '') + '>' + esc(op.text) + '</button>');
      b.onclick = () => { if (locked) return; b.classList.add(k === t.ok ? 'good' : 'bad'); finish(k === t.ok, false); };
      box.appendChild(b);
      return b;
    });
    scr.querySelector('.iconbtn').onclick = () => { if (o.onQuit) o.onQuit(() => { locked = true; stopAll(); }); };
    show(scr);
    if (o.time || o.onTick) {
      ticker = setInterval(() => {
        const ms = Date.now() - t0;
        if (o.onTick) o.onTick(ms, scr, () => locked);
        if (o.time && ms >= o.time * 1000 && !locked) finish(false, true);
      }, 100);
    }
    return { scr, btns, finish: (ok) => finish(ok, false), lock: () => { locked = true; } };
  }
  function feedback(scr, ok, html) { const fb = scr.querySelector('.feedback'); fb.className = 'feedback show ' + (ok ? 'ok' : 'no'); fb.innerHTML = html; }
  function confirmQuit(text, yes) {
    const m = modal(_t('<div class="title" style="font-size:20px">Выйти?</div><div class="sub">') + esc(text) + _t('</div><button class="btn c1">Выйти</button><button class="btn">Продолжить</button>'));
    const [a, b] = m.querySelectorAll('.btn');
    a.onclick = () => { m.remove(); yes(); };
    b.onclick = () => m.remove();
  }

  // ---------- QR и «Поделиться» ----------
  function qrSvg(text, cls) {
    if (!window.qrcode) return '';
    let q = null;
    for (const lvl of ['L', 'M']) { try { q = window.qrcode(0, lvl); q.addData(text); q.make(); break; } catch (e) { q = null; } }
    if (!q) return '';
    const n = q.getModuleCount(); let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + c + ' ' + r + 'h1v1h-1z';
    return '<svg class="' + (cls || 'qr') + '" viewBox="-2 -2 ' + (n + 4) + ' ' + (n + 4) + '" shape-rendering="crispEdges"><rect x="-2" y="-2" width="' + (n + 4) + '" height="' + (n + 4) + '" fill="#fff"/><path d="' + d + '" fill="#3b2a1e"/></svg>';
  }
  function qrDraw(ctx, text, x, y, size) {
    if (!window.qrcode) return;
    let q; try { q = window.qrcode(0, 'M'); q.addData(text); q.make(); } catch (e) { try { q = window.qrcode(0, 'L'); q.addData(text); q.make(); } catch (e2) { return; } }
    const n = q.getModuleCount(), m = size / (n + 4);
    ctx.fillStyle = '#fff'; ctx.fillRect(x, y, size, size);
    ctx.fillStyle = '#3b2a1e';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) ctx.fillRect(Math.floor(x + (c + 2) * m), Math.floor(y + (r + 2) * m), Math.ceil(m), Math.ceil(m));
  }
  function copyText(s) {
    try { if (navigator.clipboard) { navigator.clipboard.writeText(s); return true; } } catch (e) {}
    try { const ta = document.createElement('textarea'); ta.value = s; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); return true; } catch (e) { return false; }
  }
  async function share(o) { // o: {text, url, canvas}
    const bridge = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.share;
    let img = null;
    try { img = o.canvas ? o.canvas.toDataURL('image/png') : null; } catch (e) { img = null; }
    if (bridge) { bridge.postMessage({ text: o.text, url: o.url || null, image: img }); return; }
    if (navigator.share) {
      try {
        let files = [];
        if (img) { const blob = await (await fetch(img)).blob(); files = [new File([blob], 'islands.png', { type: 'image/png' })]; }
        if (files.length && navigator.canShare && navigator.canShare({ files })) await navigator.share({ files, text: o.text + (o.url ? '\n' + o.url : '') });
        else await navigator.share({ text: o.text, url: o.url });
        return;
      } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    const full = o.text + (o.url ? '\n' + o.url : '');
    const ok = copyText(full);
    const m = modal((img ? '<img class="cmp-shot" alt="" src="' + img + '">' : '') + '<div class="sub">' + (ok ? _t('Текст и ссылка скопированы. Вставь их в мессенджер.') : _t('Скопируй ссылку:')) + (img ? _t(' Картинку можно сохранить долгим нажатием.') : '') + '</div>' + (o.url ? '<input class="cmp-input" readonly value="' + esc(o.url) + '">' : '') + _t('<button class="btn primary">Готово</button>'));
    m.querySelector('.btn').onclick = () => m.remove();
  }
  function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  // картинка результата: заголовок, крупный счёт, клетки ответов, QR со ссылкой
  async function resultCard(o) { // {title, sub, big, bigSub, marks:'gyr', url, foot}
    const W = 1080, H = 1350;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#fbe3cf'); g.addColorStop(1, '#f3c9a8');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fbf3e4'; ctx.strokeStyle = '#d9bf98'; ctx.lineWidth = 8;
    roundRect(ctx, 60, 60, W - 120, H - 120, 56); ctx.fill(); ctx.stroke();
    const font = (w, s) => w + ' ' + s + 'px ui-rounded, "SF Pro Rounded", "Nunito", system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.fillStyle = '#4a3426';
    ctx.font = font(900, 64); ctx.fillText(_t('Острова знаний'), W / 2, 180);
    ctx.fillStyle = '#7a5a44'; ctx.font = font(800, 44); ctx.fillText(o.title, W / 2, 250);
    if (o.sub) { ctx.font = font(700, 36); ctx.fillText(o.sub, W / 2, 302); }
    let withOwl = false;
    try {
      const im = new Image(); im.crossOrigin = 'anonymous';
      await new Promise((res) => { im.onload = res; im.onerror = res; im.src = owl(); setTimeout(res, 1500); });
      if (im.naturalWidth) { ctx.drawImage(im, 90, 330, 230, 230 * im.naturalHeight / im.naturalWidth); ctx.getImageData(0, 0, 1, 1); withOwl = true; }
    } catch (e) { /* картинка с другого домена: рисуем без совёнка */ ctx.fillStyle = '#fbf3e4'; ctx.fillRect(90, 330, 240, 260); withOwl = false; }
    const cx = withOwl ? W / 2 + 80 : W / 2;
    ctx.fillStyle = '#b5741d'; ctx.font = font(900, 170); ctx.fillText(String(o.big), cx, 500);
    ctx.fillStyle = '#7a5a44'; ctx.font = font(800, 42); ctx.fillText(o.bigSub || '', cx, 565);
    const marks = (o.marks || '').split('');
    if (marks.length) {
      const n = marks.length, gap = 14, size = Math.min(80, (W - 220 - gap * (n - 1)) / n), x0 = (W - (n * size + (n - 1) * gap)) / 2;
      marks.forEach((m, i) => { ctx.fillStyle = m === 'g' ? '#5fa36a' : m === 'y' ? '#f2c14e' : '#d4675a'; roundRect(ctx, x0 + i * (size + gap), 630, size, size, 16); ctx.fill(); });
    }
    if (marks.length) {
      const items = [['#5fa36a', _t('верно до 5 с')], ['#f2c14e', _t('верно дольше')], ['#d4675a', _t('ошибка')]];
      ctx.font = font(700, 30); ctx.textAlign = 'left';
      const ws = items.map(([, t]) => ctx.measureText(t).width), gap = 44, dot = 26;
      let x = (W - (ws.reduce((a, b) => a + b, 0) + items.length * (dot + 12) + gap * (items.length - 1))) / 2;
      items.forEach(([c, t], i) => { ctx.fillStyle = c; roundRect(ctx, x, 738, dot, dot, 7); ctx.fill(); ctx.fillStyle = '#7a5a44'; ctx.fillText(t, x + dot + 12, 762); x += dot + 12 + ws[i] + gap; });
      ctx.textAlign = 'center';
    }
    ctx.fillStyle = '#4a3426'; ctx.font = font(900, 46); ctx.fillText(o.foot || _t('Сможешь лучше?'), W / 2, 830);
    if (o.url) {
      qrDraw(ctx, o.url, W / 2 - 170, 870, 340);
      ctx.fillStyle = '#7a5a44'; ctx.font = font(700, 30); ctx.fillText(_t('Наведи камеру, чтобы сыграть'), W / 2, 1250);
    }
    return c;
  }

  // ---------- ссылки ----------
  // компактный формат ссылки: 2|id|seed|ключи|название|имя A|ответы A|имя B|ответы B
  const DCODE = { flags: 'f', capitals: 'c', animals: 'a', geo: 'g', space: 's', bigger: 'b', money: 'm', math: 'x', lit: 'l', hist: 'h', art: 'r', science: 'n', dino: 'd', sport: 'p', ocean: 'o', body: 'y', inv: 'i' };
  const DDECODE = {}; Object.keys(DCODE).forEach((k) => (DDECODE[DCODE[k]] = k));
  const encKey = (k) => { const [d, id] = k.split(':'); return DCODE[d] ? DCODE[d] + id : '~' + d + '~' + id; };
  const decKey = (s) => { if (s[0] === '~') { const m = s.match(/^~([^~]+)~(.*)$/); return m ? m[1] + ':' + m[2] : ''; } return (DDECODE[s[0]] || '?') + ':' + s.slice(1); };
  const encR = (r) => r.map((x) => { const v = x > 0 ? Math.min(x, 199) : 200 + Math.min(-x, 199); return v.toString(36).padStart(2, '0'); }).join('');
  const decR = (s) => (s.match(/../g) || []).map((c) => { const v = parseInt(c, 36); return v >= 200 ? -(v - 200) : v; });
  const clean = (n) => String(n || '').replace(/[|]/g, ' ').slice(0, 16);
  function packDuel(p) { return b64s(['2', p.id, p.s, p.k.map(encKey).join(','), clean(p.t), clean(p.a.n), encR(p.a.r), p.b ? clean(p.b.n) : '', p.b ? encR(p.b.r) : '', p.a.L != null ? p.a.L : '', p.b && p.b.L != null ? p.b.L : ''].join('|')); }
  function unpackDuel(str) {
    const raw = b64sd(str); if (!raw) return null;
    if (raw[0] === '{') { try { return JSON.parse(raw); } catch (e) { return null; } }
    const f = raw.split('|'); if (f[0] !== '2' || f.length < 7) return null;
    const p = { v: 1, id: f[1], s: f[2], k: f[3].split(',').map(decKey), t: f[4] || '', a: { n: f[5] || _t('Друг'), r: decR(f[6]) } };
    if (f[7] && f[8]) p.b = { n: f[7], r: decR(f[8]) };
    if (/^[0-6]$/.test(f[9] || '')) p.a.L = +f[9];
    if (p.b && /^[0-6]$/.test(f[10] || '')) p.b.L = +f[10];
    return p.k.length && p.a.r.length === p.k.length ? p : null;
  }
  function b64s(str) { const bytes = new TextEncoder().encode(str); let s = ''; bytes.forEach((b) => (s += String.fromCharCode(b))); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function b64sd(str) { try { const s = atob(str.replace(/-/g, '+').replace(/_/g, '/')); return new TextDecoder().decode(Uint8Array.from(s, (c) => c.charCodeAt(0))); } catch (e) { return null; } }
  function b64e(obj) { const bytes = new TextEncoder().encode(JSON.stringify(obj)); let s = ''; bytes.forEach((b) => (s += String.fromCharCode(b))); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function b64d(str) { try { const s = atob(str.replace(/-/g, '+').replace(/_/g, '/')); const bytes = Uint8Array.from(s, (c) => c.charCodeAt(0)); return JSON.parse(new TextDecoder().decode(bytes)); } catch (e) { return null; } }
  function webBase() { return /^https?:/.test(location.protocol) && !/localhost|127\.0\.0\.1/.test(location.host) ? location.origin + location.pathname : WEB_URL; }
  const duelUrl = (p) => webBase() + '#d=' + packDuel(p);
  // на веб-странице вызова: кнопка «Открыть в приложении» для тех, у кого игра установлена
  const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const appBtn = (p) => (window.ISLANDS_NATIVE || !(isIOS() || I.TEST) ? '' : '<a class="btn c3 cmp-app" href="' + APP_SCHEME + 'duel#d=' + packDuel(p) + _t('">📲 Открыть в приложении</a><div class="sub cmp-app-note">если «Острова знаний» уже установлены на этом телефоне</div>'));
  function parseLink(text) {
    if (!text) return null;
    const m = String(text).match(/[#?&]d=([A-Za-z0-9_-]+)/);
    if (m) { const p = unpackDuel(m[1]); if (p && p.v === 1 && Array.isArray(p.k)) return { kind: 'duel', p }; }
    const r = String(text).match(/nearby\?room=(\d{4})/);
    if (r) return { kind: 'nearby', room: r[1] };
    return null;
  }
  function openLink(text) {
    const L = parseLink(text);
    if (!L) return false;
    if (L.kind === 'duel') openDuel(L.p);
    else nearbyJoin(L.room);
    return true;
  }
  let ready = false, pendingLink = null;
  window.IslandsOpenLink = (url) => { if (!ready) { pendingLink = url; return; } stopAll(); if (!openLink(url)) toast(_t('Не получилось открыть ссылку')); };

  // ---------- результаты: r — массив: время ответа в десятых секунды, со знаком минус — ошибка ----------
  const QSEC = 15;
  const rScore = (r) => r.reduce((s, x) => s + (x > 0 ? 10 + speedPts(x * 100, QSEC) : 0), 0);
  const rRight = (r) => r.filter((x) => x > 0).length;
  const rMarks = (r) => r.map((x) => (x > 0 ? (x <= 50 ? 'g' : 'y') : 'r')).join('');
  const LEGEND = _t('<div class="cmp-legend"><span><i class="g"></i>верно до 5 с</span><span><i class="y"></i>верно дольше</span><span><i class="r"></i>ошибка</span></div>');
  const markEmoji = (m) => m.split('').map((x) => (x === 'g' ? '🟩' : x === 'y' ? '🟨' : '🟥')).join('');

  // серия из 10 вопросов с таймером; ghost: чужие ответы для живого сравнения
  function playSet(o, done) { // o: {title, keys, seed, them:{name, r}, onQuit}
    const tasks = withSeed(o.seed, () => o.keys.map((k) => taskFor(k)));
    const r = [];
    let score = 0;
    const step = (i) => {
      if (i >= tasks.length) return done(r);
      const them = o.them, tr = them && them.r[i];
      const top = _t('<div class="arena-top duel"><span>Ты <b>') + score + '</b></span><span class="cmp-qn">' + (i + 1) + '/' + tasks.length + '</span>' + (them ? '<span>' + esc(them.name) + ' <b>' + rScore(them.r.slice(0, i)) + '</b></span>' : '<span>⭐</span>') + '</div>';
      ask({ t: tasks[i], top, time: QSEC, onQuit: (stop) => confirmQuit(_t('Результат не сохранится.'), () => { stop(); (o.onQuit || hub)(); }) }, (ok, ms, timeout, scr) => {
        const ds = Math.max(1, Math.round(ms / 100));
        r.push(ok ? ds : -ds);
        const pts = ok ? 10 + speedPts(ms, QSEC) : 0;
        score += pts;
        let html = ok ? _t('Верно! +') + pts : (timeout ? _t('Время вышло. ') : '') + _t('Правильно: <b>') + esc(tasks[i].right) + '</b>';
        if (them && tr !== undefined) html += '<br><small>' + esc(them.name) + ': ' + (tr > 0 ? _t('✓ за ') + (tr / 10).toFixed(1) + _t(' с') : '✗') + '</small>';
        feedback(scr, ok, html);
        later(() => step(i + 1), ok ? 1000 : 1800);
      });
    };
    step(0);
  }

  // ---------- 1. Вопросы дня для всех ----------
  const QOTD_DIFFS = [1, 1, 2, 2, 2, 3, 3, 3, 4, 4];
  function qotdSet(day) { return withSeed('qotd:' + day, () => ({ keys: pickKeys(QOTD_DIFFS), seed: 'qd' + day })); }
  const qotd = () => S().qotd || (S().qotd = {});
  function qotdStreak() { let s = 0; for (let i = 0; i < 400; i++) { if (qotd()[I.dayKey(i)]) s++; else if (i > 0) break; } return s; }
  const ruDate = (day) => { const [y, m, d] = day.split('-'); return d.padStart(2, '0') + '.' + m.padStart(2, '0'); };
  function renderQotdIntro() {
    stopAll();
    const day = I.today(), res = qotd()[day];
    const scr = sky($('<div class="screen">' + topbar('<', titleBar(_t('🌍 Вопросы дня'), '🔥 ' + qotdStreak())) + _t('<div class="arena-intro"><div class="card facts" style="font-size:15px">Сегодня у <b>всех игроков одинаковые 10 вопросов</b>. Одна попытка в день, на вопрос 15 секунд. За верный ответ 10 очков и до 10 за скорость.<br>Сравни результат с друзьями: отправь картинку или вызови их на те же вопросы.</div>') + (res ? _t('<div class="card cmp-today"><div class="sub">Сегодня, ') + ruDate(day) + '</div><div class="cmp-big">' + res.score + '</div><div class="cmp-marks">' + markEmoji(rMarks(res.r)) + '</div>' + LEGEND + _t('<div class="sub">Новые вопросы завтра</div></div><button class="btn c2" data-share>Поделиться результатом</button><button class="btn c3" data-duel>Вызвать друга на эти вопросы</button>') : _t('<button class="btn primary" data-go>Начать</button>')) + qotdHistory() + '</div></div>'));
    scr.querySelector('.iconbtn').onclick = hub;
    const go = scr.querySelector('[data-go]');
    if (go) go.onclick = () => { const set = qotdSet(day); playSet({ keys: set.keys, seed: set.seed, onQuit: renderQotdIntro }, (r) => qotdEnd(day, set, r)); };
    const sh = scr.querySelector('[data-share]'); if (sh) sh.onclick = () => qotdShare(day);
    const du = scr.querySelector('[data-duel]'); if (du) du.onclick = () => askName((name) => { const set = qotdSet(day); sendDuel({ v: 1, id: randSeed(), k: set.keys, s: set.seed, t: _t('Вопросы дня ') + ruDate(day), a: { n: name, r: res.r, L: I.leagueTier() } }); });
    show(scr);
  }
  function qotdHistory() {
    const days = [6, 5, 4, 3, 2, 1, 0].map((i) => { const k = I.dayKey(i), x = qotd()[k]; return '<div class="' + (x ? 'on' : '') + '"><b>' + (x ? x.score : '–') + '</b><small>' + ruDate(k) + '</small></div>'; }).join('');
    return _t('<div class="card"><div class="sub" style="text-align:left">Последние 7 дней</div><div class="cmp-days">') + days + '</div></div>';
  }
  function qotdEnd(day, set, r) {
    const score = rScore(r);
    qotd()[day] = { score, r };
    Object.keys(qotd()).sort().slice(0, -40).forEach((k) => delete qotd()[k]);
    I.save();
    const xp = Math.round(score / 4);
    const scr = sky($('<div class="screen"><div class="result"><img class="owl" alt="" src="' + owl() + _t('"><div class="title">🌍 Вопросы дня</div><div class="card statrow"><div><b>') + score + _t('</b>очков</div><div><b>') + rRight(r) + _t('/10</b>верно</div><div><b>+') + xp + _t('</b>опыта</div></div><div class="cmp-marks big">') + markEmoji(rMarks(r)) + '</div>' + LEGEND + _t('<div class="sub">🔥 Дней подряд: ') + qotdStreak() + _t('</div><button class="btn c2" data-share>Поделиться результатом</button><button class="btn c3" data-duel>Вызвать друга на эти вопросы</button><button class="btn primary">Готово</button></div></div>')));
    scr.querySelector('[data-share]').onclick = () => qotdShare(day);
    scr.querySelector('[data-duel]').onclick = () => askName((name) => sendDuel({ v: 1, id: randSeed(), k: set.keys, s: set.seed, t: _t('Вопросы дня ') + ruDate(day), a: { n: name, r, L: I.leagueTier() } }));
    scr.querySelector('.btn.primary').onclick = () => I.maybeInterstitial(renderQotdIntro);
    show(scr);
    reward(xp);
  }
  async function qotdShare(day) {
    const res = qotd()[day]; if (!res) return;
    const set = qotdSet(day);
    const url = duelUrl({ v: 1, id: randSeed(), k: set.keys, s: set.seed, t: _t('Вопросы дня ') + ruDate(day), a: { n: S().name || _t('Друг'), r: res.r, L: I.leagueTier() } });
    const c = await resultCard({ title: _t('Вопросы дня · ') + ruDate(day), big: res.score, bigSub: _t('очков · ') + rRight(res.r) + _t(' из 10'), marks: rMarks(res.r), url });
    share({ text: _t('Острова знаний · Вопросы дня ') + ruDate(day) + '\n' + markEmoji(rMarks(res.r)) + _t('\n🟩 верно до 5 с · 🟨 верно дольше · 🟥 ошибка\n') + res.score + _t(' очков. Сыграй те же вопросы:'), url, canvas: c });
  }

  // ---------- 2. Дуэль по ссылке ----------
  const DUEL_DIFFS = [1, 1, 2, 2, 2, 3, 3, 3, 4, 4];
  const links = () => S().linkDuels || (S().linkDuels = []);
  function rememberDuel(p) {
    const L = links(), i = L.findIndex((x) => x.id === p.id);
    const rec = { id: p.id, at: Date.now(), t: p.t || '', a: p.a, b: p.b || null, mine: (i >= 0 && L[i].mine) || null };
    if (i >= 0) L.splice(i, 1);
    L.unshift(rec); L.length = Math.min(L.length, 20);
    I.save();
    return rec;
  }
  function renderLinkIntro() {
    stopAll();
    const hist = links().slice(0, 8).map((x) => {
      const me = x.mine === 'a' ? x.a : x.b, them = x.mine === 'a' ? x.b : x.a;
      if (!me) return '';
      const res = them ? (rScore(me.r) > rScore(them.r) ? _t('🏆 победа') : rScore(me.r) === rScore(them.r) ? _t('🤝 ничья') : _t('поражение')) : _t('ждём ответа');
      return '<div class="lrow"><span class="ln">' + (them ? esc(them.n) : _t('Вызов отправлен')) + '</span><small>' + rScore(me.r) + (them ? ' : ' + rScore(them.r) : '') + '</small><b class="cmp-res">' + res + '</b></div>';
    }).join('');
    const scr = sky($('<div class="screen">' + topbar('<', titleBar(_t('🔗 Дуэль по ссылке'), (S().linkWins || 0) + _t(' побед'))) + _t('<div class="arena-intro"><div class="card facts" style="font-size:15px">Пройди 10 вопросов, и игра сделает <b>ссылку и QR-код</b>. Друг откроет их на своём телефоне, сыграет <b>те же вопросы</b> и увидит, кто сильнее. Ответной ссылкой он пришлёт тебе свой результат. Сервер не нужен, всё внутри ссылки.</div><button class="btn primary" data-new>Создать вызов</button><button class="btn c3" data-paste>У меня есть ссылка от друга</button>') + (hist ? _t('<div class="card ltable"><div class="sub" style="text-align:left">Последние дуэли</div>') + hist + '</div>' : '') + '</div></div>'));
    scr.querySelector('.iconbtn').onclick = hub;
    scr.querySelector('[data-new]').onclick = () => askName((name) => {
      const keys = pickKeys(DUEL_DIFFS, null, null, true), seed = randSeed();
      playSet({ keys, seed, onQuit: renderLinkIntro }, (r) => {
        const p = { v: 1, id: randSeed(), k: keys, s: seed, a: { n: name, r, L: I.leagueTier() } };
        const rec = rememberDuel(p); rec.mine = 'a'; I.save();
        reward(Math.round(rScore(r) / 5));
        sendDuel(p, true);
      });
    });
    scr.querySelector('[data-paste]').onclick = pasteLink;
    show(scr);
  }
  function pasteLink() {
    const m = modal(_t('<div class="title" style="font-size:20px">Вставь ссылку</div><div class="sub">Скопируй ссылку из сообщения друга и вставь сюда.</div><input class="cmp-input" placeholder="https://…#d=…"><button class="btn primary">Открыть</button><button class="btn">Отмена</button>'));
    const inp = m.querySelector('input'), [ok, no] = m.querySelectorAll('.btn');
    ok.onclick = () => { if (openLink(inp.value.trim())) m.remove(); else toast(_t('Это не ссылка на вызов')); };
    no.onclick = () => m.remove();
    setTimeout(() => inp.focus(), 50);
  }
  // экран «отправь другу»: QR + кнопки
  function sendDuel(p, fresh) {
    stopAll();
    const url = duelUrl(p), me = p.b ? p.b : p.a, them = p.b ? p.a : null;
    if (!links().some((x) => x.id === p.id)) { const rec = rememberDuel(p); rec.mine = p.b ? 'b' : 'a'; I.save(); }
    const head = them ? _t('Отправь ответ, чтобы ') + esc(them.n) + _t(' увидел(а) итог') : (fresh ? _t('Твой результат: ') + rScore(me.r) + _t(' очков') : _t('Вызов готов'));
    const scr = sky($('<div class="screen">' + topbar('<', titleBar(_t('🔗 Вызов другу'))) + '<div class="arena-intro cmp-send"><div class="sub">' + head + '</div><div class="card cmp-qrbox">' + qrSvg(url) + _t('<div class="sub">Друг может навести камеру на этот код или открыть ссылку</div></div><button class="btn primary" data-share>Отправить ссылку</button><button class="btn c3" data-copy>Скопировать ссылку</button><button class="btn" data-done>Готово</button></div></div>')));
    scr.querySelector('.iconbtn').onclick = renderLinkIntro;
    scr.querySelector('[data-done]').onclick = () => I.maybeInterstitial(renderLinkIntro);
    scr.querySelector('[data-copy]').onclick = () => toast(copyText(url) ? _t('Ссылка скопирована') : _t('Не получилось скопировать'));
    scr.querySelector('[data-share]').onclick = () => share({ text: them ? _t('Мой ответ на твой вызов в «Островах знаний»: ') + rScore(me.r) + _t(' очков. Смотри итог:') : (S().name || _t('Я')) + _t(' вызывает тебя на дуэль в «Островах знаний»! ') + rScore(me.r) + _t(' очков. Сможешь больше?'), url });
    show(scr);
  }
  function openDuel(p) {
    stopAll();
    const known = links().find((x) => x.id === p.id);
    if (p.b) { // ответ на вызов: показать итог
      const rec = rememberDuel(p);
      rec.mine = known && known.mine ? known.mine : (S().name && S().name === p.a.n ? 'a' : 'b'); I.save();
      return duelResult(p, rec.mine);
    }
    if (known && known.mine === 'a') return sendDuel(p);
    if (known && known.b) return duelResult(Object.assign({}, p, { b: known.b }), 'b');
    const scr = sky($('<div class="screen">' + topbar('<', titleBar(_t('⚔️ Вызов'))) + '<div class="arena-intro"><div class="card vs"><div><span class="re">🙂</span><b>' + esc(p.a.n) + '</b><small>' + rScore(p.a.r) + _t(' очков</small></div><div class="vsx">VS</div><div><img alt="" src="') + owl() + _t('"><b>Ты</b><small>?</small></div></div><div class="card facts" style="font-size:15px"><b>') + esc(p.a.n) + _t('</b> вызывает тебя') + (p.t ? ' (' + esc(p.t) + ')' : '') + _t('. Тебя ждут те же 10 вопросов, на каждый 15 секунд. После каждого ответа увидишь, как ответил(а) соперник.</div>') + appBtn(p) + _t('<button class="btn primary">Принять вызов</button></div></div>')));
    vsAvatars(scr, p.a.L);
    scr.querySelector('.iconbtn').onclick = hub;
    scr.querySelector('.btn.primary').onclick = () => askName((name) => {
      playSet({ keys: p.k, seed: p.s, them: { name: p.a.n, r: p.a.r }, onQuit: hub }, (r) => {
        const full = Object.assign({}, p, { b: { n: name, r, L: I.leagueTier() } });
        const rec = rememberDuel(full); rec.mine = 'b'; I.save();
        duelResult(full, 'b', true);
      });
    });
    show(scr);
  }
  function duelResult(p, mine, justPlayed) {
    stopAll();
    const me = mine === 'a' ? p.a : p.b, them = mine === 'a' ? p.b : p.a;
    const ms = rScore(me.r), ts = rScore(them.r), win = ms > ts, tie = ms === ts;
    const tasks = withSeed(p.s, () => p.k.map((k) => taskFor(k)));
    const rows = tasks.map((t, i) => { const a = me.r[i], b = them.r[i]; return '<div class="cmp-row"><span class="cmp-qt">' + (i + 1) + '. ' + esc(deckName(p.k[i])) + '<small>' + esc(t.right || '') + '</small></span><b class="' + (a > 0 ? 'ok' : 'no') + '">' + (a > 0 ? (a / 10).toFixed(1) + _t('с') : '✗') + '</b><b class="' + (b > 0 ? 'ok' : 'no') + '">' + (b > 0 ? (b / 10).toFixed(1) + _t('с') : '✗') + '</b></div>'; }).join('');
    let xp = 0;
    if (justPlayed || (mine === 'a' && !p.seenEnd)) {
      const rec = links().find((x) => x.id === p.id);
      if (rec && !rec.paid) { rec.paid = 1; xp = justPlayed ? (win ? 60 : tie ? 30 : 15) : 0; if (win) S().linkWins = (S().linkWins || 0) + 1; I.save(); }
    }
    const scr = sky($('<div class="screen">' + topbar('<', titleBar(win ? _t('🏆 Победа!') : tie ? _t('🤝 Ничья') : _t('Поражение'))) + '<div class="arena-intro"><div class="card statrow"><div><b>' + ms + _t('</b>ты</div><div><b>') + ts + '</b>' + esc(them.n) + '</div>' + (xp ? '<div><b>+' + xp + _t('</b>опыта</div>') : '') + _t('</div><div class="card cmp-table"><div class="cmp-row head"><span class="cmp-qt"></span><b>Ты</b><b>') + esc(them.n.slice(0, 8)) + '</b></div>' + rows + '</div>' + (justPlayed ? _t('<button class="btn primary" data-reply>Отправить ответ ') + esc(them.n) + '</button>' : appBtn(p)) + _t('<button class="btn c2" data-new>Новый вызов</button><button class="btn" data-home>К соревнованиям</button></div></div>')));
    scr.querySelector('.iconbtn').onclick = hub;
    const rp = scr.querySelector('[data-reply]'); if (rp) rp.onclick = () => sendDuel(p);
    scr.querySelector('[data-new]').onclick = renderLinkIntro;
    scr.querySelector('[data-home]').onclick = () => I.maybeInterstitial(hub);
    show(scr);
    if (xp) reward(xp);
  }

  // ---------- 3. Игра компанией на одном телефоне ----------
  function renderPartySetup() {
    stopAll();
    const P = S().party || (S().party = { names: ['', ''], rounds: 5, diff: 2 });
    const draw = () => {
      const scr = sky($('<div class="screen">' + topbar('<', titleBar(_t('👨‍👩‍👧 Игра компанией'))) + _t('<div class="arena-intro"><div class="card facts" style="font-size:15px">От 2 до 6 игроков, один телефон. Каждый по очереди отвечает на свой вопрос и передаёт телефон дальше. За верный ответ 10 очков и до 5 за скорость.</div><div class="card cmp-names">') + P.names.map((n, i) => '<div class="cmp-name"><span>' + (i + 1) + _t('</span><input class="cmp-input" maxlength="12" placeholder="Игрок ') + (i + 1) + '" value="' + esc(n) + '">' + (P.names.length > 2 ? '<button class="iconbtn" data-rm="' + i + '">✕</button>' : '') + '</div>').join('') + (P.names.length < 6 ? _t('<button class="btn c3" data-add>+ Добавить игрока</button>') : '') + _t('</div><div class="card"><div class="sub" style="text-align:left">Раундов</div><div class="goals" data-g="rounds">') + [3, 5, 8].map((x) => '<button data-v="' + x + '" class="' + (P.rounds === x ? 'on' : '') + '">' + x + '</button>').join('') + _t('</div><div class="sub" style="text-align:left;margin-top:8px">Вопросы</div><div class="goals" data-g="diff">') + [[1, _t('Лёгкие')], [2, _t('Средние')], [3, _t('Сложные')], [4, _t('Ультра')]].map(([v, t]) => '<button data-v="' + v + '" class="' + (P.diff === v ? 'on' : '') + '">' + t + '</button>').join('') + _t('</div></div><button class="btn primary" data-go>Играть</button></div></div>')));
      const sync = () => scr.querySelectorAll('.cmp-name input').forEach((x, i) => (P.names[i] = x.value.trim()));
      scr.querySelector('.iconbtn').onclick = () => { sync(); I.save(); hub(); };
      scr.querySelectorAll('[data-rm]').forEach((b) => (b.onclick = () => { sync(); P.names.splice(+b.dataset.rm, 1); draw(); }));
      const add = scr.querySelector('[data-add]'); if (add) add.onclick = () => { sync(); P.names.push(''); draw(); };
      scr.querySelectorAll('.goals button').forEach((b) => (b.onclick = () => { sync(); P[b.parentNode.dataset.g] = +b.dataset.v; draw(); }));
      scr.querySelector('[data-go]').onclick = () => { sync(); I.save(); startParty(P.names.map((n, i) => n || _t('Игрок ') + (i + 1)), P.rounds, P.diff); };
      show(scr);
    };
    draw();
  }
  function startParty(names, rounds, diff) {
    const players = names.map((n) => ({ n, score: 0, right: 0 }));
    const used = new Set();
    const total = rounds * players.length;
    let turn = 0;
    const next = () => {
      if (turn >= total) return partyEnd(players, names, rounds, diff);
      const p = players[turn % players.length], round = Math.floor(turn / players.length) + 1;
      const scr = sky($(_t('<div class="screen"><div class="result"><div class="sub">Раунд ') + round + _t(' из ') + rounds + _t('</div><div class="title">Передай телефон</div><div class="cmp-pass">') + esc(p.n) + '</div>' + partyTable(players, p) + _t('<button class="btn primary">Я готов(а)!</button><button class="btn" data-x>Закончить игру</button></div></div>')));
      scr.querySelector('.btn.primary').onclick = () => {
        const key = pickKeys([diff], null, used)[0];
        const t = taskFor(key);
        ask({ t, top: '<div class="ladder-top"><span>' + esc(p.n) + '</span><b>⭐ ' + p.score + '</b></div>', time: 20, onQuit: (stop) => confirmQuit(_t('Игра закончится, итоги покажем сразу.'), () => { stop(); partyEnd(players, names, rounds, diff); }) }, (ok, ms, timeout, s2) => {
          const pts = ok ? 10 + Math.round(5 * Math.max(0, 20000 - ms) / 20000) : 0;
          p.score += pts; if (ok) p.right++;
          feedback(s2, ok, ok ? _t('Верно! +') + pts : (timeout ? _t('Время вышло. ') : '') + _t('Правильно: <b>') + esc(t.right) + '</b>');
          turn++;
          later(next, ok ? 1100 : 2000);
        });
      };
      scr.querySelector('[data-x]').onclick = () => confirmQuit(_t('Итоги покажем сразу.'), () => partyEnd(players, names, rounds, diff));
      show(scr);
    };
    next();
  }
  function partyTable(players, cur) {
    const sorted = players.slice().sort((a, b) => b.score - a.score);
    return '<div class="card ltable">' + sorted.map((p, i) => '<div class="lrow ' + (p === cur ? 'me' : '') + '"><span class="lp">' + (i + 1) + '</span><span class="ln">' + esc(p.n) + '</span><b>' + p.score + '</b></div>').join('') + '</div>';
  }
  function partyEnd(players, names, rounds, diff) {
    stopAll();
    const sorted = players.slice().sort((a, b) => b.score - a.score);
    const medals = ['🥇', '🥈', '🥉'];
    const tie = sorted.length > 1 && sorted[0].score === sorted[1].score;
    S().partyGames = (S().partyGames || 0) + 1; I.save();
    const scr = sky($('<div class="screen"><div class="result"><div class="title">' + (tie ? _t('🤝 Ничья на первом месте!') : _t('🏆 Победил(а) ') + esc(sorted[0].n) + '!') + '</div><div class="card ltable">' + sorted.map((p, i) => '<div class="lrow"><span class="lp">' + (medals[i] || i + 1) + '</span><span class="ln">' + esc(p.n) + '</span><small>' + p.right + _t(' верно</small><b>') + p.score + '</b></div>').join('') + _t('</div><button class="btn c2">Ещё раз</button><button class="btn primary">Готово</button></div></div>')));
    const [again, done] = scr.querySelectorAll('.btn');
    again.onclick = () => startParty(names, rounds, diff);
    done.onclick = hub;
    show(scr);
    reward(20);
  }

  // ---------- 4. Турнир на выбывание ----------
  const ROUND_NAMES = [_t('Четвертьфинал'), _t('Полуфинал'), _t('Финал')];
  function renderCupIntro() {
    stopAll();
    const scr = sky($('<div class="screen">' + topbar('<', titleBar(_t('🏆 Турнир'), '🏆 ' + (S().cups || 0))) + _t('<div class="arena-intro"><div class="card facts" style="font-size:15px">8 участников: ты и 7 соперников Арены. <b>Четвертьфинал, полуфинал и финал</b>, в каждом матче 7 вопросов по 10 секунд. Проиграл матч — выбыл. Вопросы по кругам: средние, сложные, в финале ультрасложные.<br>За победу <b>кубок в профиль</b> и 150 опыта.</div>') + I.leagueMini() + _t('<button class="btn primary">Начать турнир</button></div></div>')));
    scr.querySelector('.iconbtn').onclick = hub;
    scr.querySelector('.btn.primary').onclick = startCup;
    const lm = scr.querySelector('.league-mini'); if (lm) lm.onclick = I.renderLeague;
    show(scr);
  }
  function startCup() {
    const me = { e: '🦉', name: S().name || _t('Ты'), me: true, p: 1 };
    const field = shuffle([me].concat(I.RIVALS));
    const cup = { round: 0, rounds: [field], results: [] };
    cupBracket(cup);
  }
  function simMatch(a, b) { const sa = a.p * (0.8 + Math.random() * 0.4), sb = b.p * (0.8 + Math.random() * 0.4); return sa >= sb ? a : b; }
  function cupBracket(cup, lastMsg) {
    stopAll();
    const cols = cup.rounds.map((players, r) => {
      const pairs = []; for (let i = 0; i < players.length; i += 2) pairs.push([players[i], players[i + 1]]);
      const winners = cup.rounds[r + 1] || [];
      return '<div class="cmp-col"><small>' + (ROUND_NAMES[r] || _t('Чемпион')) + '</small>' + (players.length === 1 ? '<div class="cmp-champ">' + players[0].e + '<b>' + esc(players[0].me ? _t('Ты') : players[0].name) + '</b></div>' : pairs.map((pr) => '<div class="cmp-pair">' + pr.map((x) => '<div class="' + (x.me ? 'me ' : '') + (winners.length && !winners.includes(x) ? 'out' : '') + '">' + x.e + ' ' + esc(x.me ? _t('Ты') : x.name.split(' ')[1]) + '</div>').join('') + '</div>').join('')) + '</div>';
    }).join('');
    const alive = cup.rounds[cup.round].some((x) => x.me);
    const over = !alive || cup.rounds[cup.round].length === 1;
    const opp = !over && (() => { const pl = cup.rounds[cup.round], i = pl.findIndex((x) => x.me); return pl[i % 2 ? i - 1 : i + 1]; })();
    const scr = sky($('<div class="screen">' + topbar('<', titleBar(_t('🏆 Турнир'))) + '<div class="arena-intro">' + (lastMsg ? '<div class="sub">' + lastMsg + '</div>' : '') + '<div class="card cmp-bracket">' + cols + '</div>' + (over ? '' : '<div class="card vs"><div><img alt="" src="' + owl() + _t('"><b>Ты</b></div><div class="vsx">') + ROUND_NAMES[cup.round] + '</div><div><span class="re">' + opp.e + '</span><b>' + esc(opp.name) + '</b></div></div>') + '<button class="btn primary">' + (over ? _t('Готово') : _t('В бой!')) + '</button></div></div>'));
    vsAvatars(scr);
    scr.querySelector('.iconbtn').onclick = () => (over ? hub() : confirmQuit(_t('Турнир будет прерван.'), hub));
    scr.querySelector('.btn.primary').onclick = () => (over ? I.maybeInterstitial(renderCupIntro) : cupMatch(cup, opp));
    show(scr);
  }
  function botMatch(o, done) { // o: {rival, n, diff, title}
    const used = new Set();
    let me = 0, bot = 0, i = 0;
    const SEC = 10;
    const step = () => {
      if (i >= o.n) return done(me, bot);
      const t = taskFor(pickKeys([o.diff], null, used)[0], o.diff >= 3);
      const botOk = Math.random() < o.rival.p, botAt = Math.min(9500, (2200 + Math.random() * 5200) / o.rival.spd);
      let botDone = false, botPts = 0;
      const top = _t('<div class="arena-top duel"><span>Ты <b class="ame">') + me + '</b></span><span class="cmp-qn">' + (i + 1) + '/' + o.n + '</span><span class="abot">' + o.rival.e + ' <b>' + bot + '</b><i class="bstat"></i></span></div>';
      const botGo = (scr) => { botDone = true; botPts = botOk ? 10 + Math.round(10 * Math.max(0, SEC * 1000 - botAt) / (SEC * 1000)) : 0; bot += botPts; if (scr) { const b = scr.querySelector('.bstat'); if (b) { b.textContent = _t('ответил'); b.classList.add('on'); } } };
      ask({ t, top, time: SEC, onTick: (ms, scr) => { if (!botDone && ms >= botAt) botGo(scr); }, onQuit: (stop) => confirmQuit(_t('Матч засчитается как поражение.'), () => { stop(); done(me, Math.max(bot, me + 1)); }) }, (ok, ms, timeout, scr) => {
        if (!botDone) botGo(null);
        const pts = ok ? 10 + speedPts(ms, SEC) : 0; me += pts;
        scr.querySelector('.ame').textContent = me; scr.querySelector('.abot b').textContent = bot;
        feedback(scr, ok, (ok ? _t('Верно! +') + pts : (timeout ? _t('Время вышло. ') : '') + _t('Правильно: <b>') + esc(t.right) + '</b>') + '<br><small>' + o.rival.e + ' ' + esc(o.rival.name) + ': ' + (botPts ? '+' + botPts : _t('ошибся')) + '</small>');
        i++;
        later(step, ok ? 1100 : 1700);
      });
    };
    step();
  }
  function cupMatch(cup, opp) {
    botMatch({ rival: opp, n: 7, diff: cup.round + 2 }, (me, bot) => {
      const pl = cup.rounds[cup.round];
      const meP = pl.find((x) => x.me);
      const win = me > bot || (me === bot && Math.random() < 0.5);
      const next = [];
      for (let i = 0; i < pl.length; i += 2) {
        const a = pl[i], b = pl[i + 1];
        next.push(a.me || b.me ? (win ? meP : opp) : simMatch(a, b));
      }
      cup.rounds.push(next); cup.round++;
      let msg = (win ? _t('✅ Ты выиграл(а) ') : _t('❌ Ты проиграл(а) ')) + me + ' : ' + bot + '.';
      if (!win) { reward(10 + cup.round * 15); msg += _t(' Турнир окончен.'); }
      else if (next.length === 1) { S().cups = (S().cups || 0) + 1; I.save(); reward(150); msg = _t('🏆 Кубок твой! Победа в финале ') + me + ' : ' + bot + '.'; }
      else { reward(25); msg += _t(' Дальше: ') + ROUND_NAMES[cup.round].toLowerCase() + '.'; }
      cupBracket(cup, msg);
    });
  }

  // ---------- 5. Ставка уверенности ----------
  const BET_DIFFS = [1, 1, 2, 2, 2, 3, 3, 3, 4, 4];
  function renderBetIntro() {
    stopAll();
    const scr = sky($('<div class="screen">' + topbar('<', titleBar(_t('🎲 Ставка уверенности'), _t('рекорд ') + (S().betBest || 0))) + _t('<div class="arena-intro"><div class="card facts" style="font-size:15px">10 вопросов. Сначала видишь только <b>тему</b> и решаешь, насколько уверен: ставишь <b>1, 2 или 3</b>. Верный ответ даёт 10 × ставку, ошибка столько же отнимает. Максимум 300 очков.</div><button class="btn primary">Начать</button></div></div>')));
    scr.querySelector('.iconbtn').onclick = hub;
    scr.querySelector('.btn.primary').onclick = startBet;
    show(scr);
  }
  function startBet() {
    const keys = pickKeys(BET_DIFFS);
    let i = 0, score = 0, right = 0;
    const step = () => {
      if (i >= keys.length) return betEnd(score, right);
      const k = keys[i];
      const scr = sky($('<div class="screen">' + topbar('x', '<div class="ladder-top"><span>' + (i + 1) + _t(' из 10</span><b>⭐ ') + score + '</b></div>') + _t('<div class="task"><div class="card q-card"><div class="sub">Следующая тема</div><div class="q-text">') + esc(deckName(k)) + _t('</div><div class="sub">Сложность: ') + '●'.repeat(BET_DIFFS[i]) + '<span style="opacity:.3">' + '●'.repeat(4 - BET_DIFFS[i]) + '</span> ' + I.LV_NAMES[BET_DIFFS[i]].toLowerCase() + _t('</div></div><div class="sub">Насколько ты уверен(а)?</div><div class="answers"><button class="btn c3" data-b="1">Сомневаюсь · ставка 1</button><button class="btn c0" data-b="2">Скорее знаю · ставка 2</button><button class="btn c1" data-b="3">Точно знаю · ставка 3</button></div></div></div>')));
      scr.querySelector('.iconbtn').onclick = () => confirmQuit(_t('Результат не сохранится.'), renderBetIntro);
      scr.querySelectorAll('[data-b]').forEach((b) => (b.onclick = () => {
        const bet = +b.dataset.b;
        const t = taskFor(k);
        ask({ t, top: _t('<div class="ladder-top"><span>Ставка ') + bet + '</span><b>⭐ ' + score + '</b></div>', time: 20, pre: '', onQuit: (stop) => confirmQuit(_t('Результат не сохранится.'), () => { stop(); renderBetIntro(); }) }, (ok, ms, timeout, s2) => {
          const d = 10 * bet * (ok ? 1 : -1); score += d; if (ok) right++;
          feedback(s2, ok, (ok ? _t('Верно! +') + d : (timeout ? _t('Время вышло. ') : '') + _t('Правильно: <b>') + esc(t.right) + '</b>. ' + d));
          i++;
          later(step, ok ? 1000 : 1900);
        });
      }));
      show(scr);
    };
    step();
  }
  function betEnd(score, right) {
    const rec = score > (S().betBest || 0);
    S().betBest = Math.max(S().betBest || 0, score); I.save();
    const xp = Math.max(5, Math.round(score / 3));
    const scr = sky($('<div class="screen"><div class="result"><img class="owl" alt="" src="' + owl() + _t('"><div class="title">🎲 Ставка уверенности</div><div class="card statrow"><div><b>') + score + _t('</b>очков</div><div><b>') + right + _t('/10</b>верно</div><div><b>+') + xp + _t('</b>опыта</div></div><div class="sub">') + (rec ? _t('Новый рекорд! 🎉') : _t('Рекорд: ') + S().betBest) + _t('</div><button class="btn c2">Ещё раз</button><button class="btn primary">Готово</button></div></div>')));
    const [a, b] = scr.querySelectorAll('.btn');
    a.onclick = () => I.maybeInterstitial(startBet);
    b.onclick = () => I.maybeInterstitial(hub);
    show(scr);
    reward(xp);
  }

  // ---------- 6. Табло тем ----------
  const PRICES = [100, 200, 300, 400];
  function renderBoardIntro() {
    stopAll();
    const scr = sky($('<div class="screen">' + topbar('<', titleBar(_t('🧩 Табло тем'), _t('рекорд ') + (S().boardBest || 0))) + _t('<div class="arena-intro"><div class="card facts" style="font-size:15px">На табло 4 темы и 4 цены. <b>Сам выбираешь</b>, какой вопрос взять: чем дороже, тем сложнее. Верный ответ приносит его цену, ошибка столько же отнимает. На ответ 20 секунд. Закончить можно в любой момент.</div><button class="btn primary">Открыть табло</button></div></div>')));
    scr.querySelector('.iconbtn').onclick = hub;
    scr.querySelector('.btn.primary').onclick = startBoard;
    show(scr);
  }
  function startBoard() {
    // только темы, где есть вопросы всех четырёх уровней: цена клетки = уровень вопроса
    const decks = pick(allDecks().filter((d) => [1, 2, 3, 4].every((lv) => I.keysLv([d], lv, lv).length >= 2)), 4);
    const B = { decks, done: {}, score: 0, right: 0, used: new Set() };
    boardScreen(B);
  }
  function boardScreen(B) {
    stopAll();
    const cells = B.decks.map((d, r) => '<div class="cmp-brow"><span>' + esc(I.ISL[d].name) + '</span>' + PRICES.map((p, c) => { const st = B.done[r + ':' + c]; return '<button class="cmp-cell ' + (st ? st : '') + '" data-c="' + r + ':' + c + '"' + (st ? ' disabled' : '') + '>' + (st === 'ok' ? '✓' : st === 'no' ? '✗' : p) + '</button>'; }).join('') + '</div>').join('');
    const left = B.decks.length * PRICES.length - Object.keys(B.done).length;
    const scr = sky($('<div class="screen">' + topbar('x', _t('<div class="ladder-top"><span>Осталось ') + left + '</span><b>⭐ ' + B.score + '</b></div>') + '<div class="arena-intro"><div class="card cmp-board">' + cells + _t('</div><div class="sub">Выбери тему и цену</div><button class="btn c2" data-end>Закончить и забрать очки</button></div></div>')));
    scr.querySelector('.iconbtn').onclick = () => boardEnd(B);
    scr.querySelector('[data-end]').onclick = () => boardEnd(B);
    scr.querySelectorAll('.cmp-cell:not([disabled])').forEach((b) => (b.onclick = () => {
      const [r, c] = b.dataset.c.split(':').map(Number);
      const d = B.decks[r], diff = c + 1;
      const key = pickKeys([diff], [d], B.used)[0];
      const t = taskFor(key, c === 3);
      const price = PRICES[c];
      ask({ t, top: '<div class="ladder-top"><span>' + esc(I.ISL[d].name) + ' · ' + price + '</span><b>⭐ ' + B.score + '</b></div>', time: 20, onQuit: (stop) => { stop(); B.done[r + ':' + c] = 'no'; B.score -= price; boardScreen(B); } }, (ok, ms, timeout, scr2) => {
        B.done[r + ':' + c] = ok ? 'ok' : 'no';
        B.score += ok ? price : -price; if (ok) B.right++;
        feedback(scr2, ok, ok ? _t('Верно! +') + price : (timeout ? _t('Время вышло. ') : '') + _t('Правильно: <b>') + esc(t.right) + '</b>. −' + price);
        later(() => (Object.keys(B.done).length >= B.decks.length * PRICES.length ? boardEnd(B) : boardScreen(B)), ok ? 1000 : 1900);
      });
    }));
    show(scr);
  }
  function boardEnd(B) {
    stopAll();
    const rec = B.score > (S().boardBest || 0);
    S().boardBest = Math.max(S().boardBest || 0, B.score); I.save();
    const xp = Math.max(5, Math.round(B.score / 40));
    const scr = sky($('<div class="screen"><div class="result"><img class="owl" alt="" src="' + owl() + _t('"><div class="title">🧩 Табло тем</div><div class="card statrow"><div><b>') + B.score + _t('</b>очков</div><div><b>') + B.right + '/' + Object.keys(B.done).length + _t('</b>верно</div><div><b>+') + xp + _t('</b>опыта</div></div><div class="sub">') + (rec ? _t('Новый рекорд! 🎉') : _t('Рекорд: ') + S().boardBest) + _t('</div><button class="btn c2">Новое табло</button><button class="btn primary">Готово</button></div></div>')));
    const [a, b] = scr.querySelectorAll('.btn');
    a.onclick = () => I.maybeInterstitial(startBoard);
    b.onclick = () => I.maybeInterstitial(hub);
    show(scr);
    reward(xp);
  }

  // ---------- 7. Гонка с призраком ----------
  const RACE_MS = 60000;
  function ghost() { return S().ghost || { score: 12, t: Array.from({ length: 12 }, (_, i) => (i + 1) * 4800), owl: true }; }
  function renderRaceIntro() {
    stopAll();
    const g = ghost();
    const scr = sky($('<div class="screen">' + topbar('<', titleBar(_t('👻 Гонка с призраком'), _t('рекорд ') + (S().ghost ? S().ghost.score : 0))) + _t('<div class="arena-intro"><div class="card facts" style="font-size:15px">60 секунд, отвечай как можно больше верно. Рядом бежит <b>призрак твоего лучшего забега</b>: видно, где ты был(а) в ту же секунду. Обгонишь его — новый рекорд станет призраком.<br><small>') + (g.owl ? _t('Первый призрак — Филя: ') + g.score + _t(' ответов.') : _t('Твой призрак: ') + g.score + _t(' верных ответов.')) + _t('</small></div><button class="btn primary">На старт!</button></div></div>')));
    scr.querySelector('.iconbtn').onclick = hub;
    scr.querySelector('.btn.primary').onclick = startRace;
    show(scr);
  }
  function startRace() {
    const g = ghost(), used = new Set(), times = [];
    const t0 = Date.now();
    let ended = false;
    const goal = Math.max(g.score + 3, 15);
    const lanes = () => {
      const el = Date.now() - t0, gs = g.t.filter((x) => x <= el).length;
      return { el, gs };
    };
    const top = () => '<div class="cmp-race"><div class="cmp-lane"><span>🦉</span><div><i class="me"></i></div><b class="rme">' + times.length + '</b></div><div class="cmp-lane ghost"><span>👻</span><div><i class="gh"></i></div><b class="rgh">0</b></div></div><b class="asec cmp-sec">60</b>';
    const update = (scr) => {
      const { el, gs } = lanes();
      const me = scr.querySelector('.me'), gh = scr.querySelector('.gh');
      if (me) me.style.width = Math.min(100, 100 * times.length / goal) + '%';
      if (gh) gh.style.width = Math.min(100, 100 * gs / goal) + '%';
      const a = scr.querySelector('.rgh'); if (a) a.textContent = gs;
      const s = scr.querySelector('.cmp-sec'); if (s) s.textContent = Math.max(0, Math.ceil((RACE_MS - el) / 1000));
      if (el >= RACE_MS && !ended) { ended = true; stopAll(); later(() => raceEnd(times, g), 200); }
    };
    const step = () => {
      if (ended) return;
      const s = times.length;
      const t = taskFor(pickKeys([s < 6 ? 1 : s < 12 ? 2 : s < 18 ? 3 : 4], null, used)[0]);
      const q = ask({ t, top: top(), time: 0, onTick: (ms, scr) => update(scr), onQuit: (stop) => { stop(); ended = true; stopAll(); renderRaceIntro(); } }, (ok, ms, timeout, scr) => {
        if (ended) return;
        if (ok) times.push(Date.now() - t0);
        update(scr);
        if (!ok) feedback(scr, false, _t('Правильно: <b>') + esc(t.right) + '</b>');
        later(step, ok ? 220 : 900);
      });
      update(q.scr);
    };
    step();
  }
  function raceEnd(times, g) {
    stopAll();
    const beat = times.length > g.score;
    if (beat || !S().ghost) { if (times.length > (S().ghost ? S().ghost.score : 0)) { S().ghost = { score: times.length, t: times }; } }
    if (beat) S().ghostWins = (S().ghostWins || 0) + 1;
    I.save();
    const xp = Math.min(150, times.length * 5);
    const scr = sky($('<div class="screen"><div class="result"><img class="owl" alt="" src="' + owl() + '"><div class="title">' + (beat ? _t('👻 Призрак обогнан!') : _t('👻 Призрак впереди')) + '</div><div class="card statrow"><div><b>' + times.length + _t('</b>ты</div><div><b>') + g.score + _t('</b>призрак</div><div><b>+') + xp + _t('</b>опыта</div></div><div class="sub">') + (beat ? _t('Теперь этот забег — твой новый призрак.') : _t('Не хватило ') + (g.score - times.length + 1) + _t('. Ещё забег?')) + _t('</div><button class="btn c2">Ещё забег</button><button class="btn primary">Готово</button></div></div>')));
    const [a, b] = scr.querySelectorAll('.btn');
    a.onclick = () => I.maybeInterstitial(startRace);
    b.onclick = () => I.maybeInterstitial(hub);
    show(scr);
    reward(xp);
  }

  // ---------- 8. Босс недели ----------
  const BOSSES = {
    flags: ['🐉', _t('Дракон-Знаменосец')], capitals: ['🏰', _t('Хранитель столиц')], geo: ['🗺️', _t('Великий Картограф')], money: ['🪙', _t('Золотой Скряга')], bigger: ['🐘', _t('Титан Материков')],
    space: ['👾', _t('Пожиратель звёзд')], animals: ['🦍', _t('Король джунглей')], math: ['🤖', _t('Робот-Вычислитель')], lit: ['📖', _t('Книжный исполин')], hist: ['🗿', _t('Страж веков')],
    art: ['🎭', _t('Призрак музея')], science: ['🧪', _t('Безумный алхимик')], dino: ['🦖', _t('Тираннозавр Рекс')], sport: ['🥊', _t('Непобедимый чемпион')], ocean: ['🐙', _t('Кракен')],
    body: ['🦠', _t('Вирус-гигант')], inv: ['⚙️', _t('Механический колосс')],
  };
  const BOSS_HP = 2500;
  function bossWeek() {
    const week = I.dkey(I.weekStartDate(0));
    const decks = allDecks().filter((d) => BOSSES[d] && deckKeys(d, 3).length >= 8);
    const deck = withSeed('boss:' + week, () => one(decks));
    const B = S().boss && S().boss.week === week ? S().boss : (S().boss = { week, deck, dmg: 0, tries: 0, best: 0, won: false });
    B.deck = deck;
    return B;
  }
  function renderBossIntro() {
    stopAll();
    const B = bossWeek(), [e, name] = BOSSES[B.deck];
    const hp = Math.max(0, BOSS_HP - B.dmg);
    const ws = I.weekStartDate(0), daysLeft = Math.max(1, 7 - Math.floor((Date.now() - ws.getTime()) / 86400000));
    const scr = sky($('<div class="screen">' + topbar('<', titleBar(_t('🐉 Босс недели'), '🏅 ' + (S().bossWins || 0))) + '<div class="arena-intro"><div class="card cmp-boss"><div class="cmp-boss-e' + (B.won ? ' dead' : '') + '">' + e + '</div><div class="arch-name">' + esc(name) + _t('</div><div class="sub">Тема недели: ') + esc(I.ISL[B.deck].name) + '</div><div class="cmp-hp"><i style="width:' + (100 * hp / BOSS_HP) + '%"></i><b>' + hp + ' / ' + BOSS_HP + '</b></div><div class="sub">' + (B.won ? _t('Побеждён! Новый босс в понедельник.') : _t('До конца недели: ') + daysLeft + _t(' дн. · попыток: ') + B.tries) + _t('</div></div><div class="card facts" style="font-size:15px">Только <b>сложные вопросы</b> одной темы. Каждый верный ответ бьёт босса на 100 и до 50 за скорость. 3 ошибки, и атака окончена, но урон остаётся: возвращайся в течение недели и добей его. Награда: <b>300 опыта</b> и трофей.</div>') + (B.won ? '' : _t('<button class="btn primary">В атаку!</button>')) + '</div></div>'));
    scr.querySelector('.iconbtn').onclick = hub;
    const go = scr.querySelector('.btn.primary'); if (go) go.onclick = startBoss;
    show(scr);
  }
  function startBoss() {
    const B = bossWeek(), [e] = BOSSES[B.deck];
    B.tries++; I.save();
    const used = new Set();
    let lives = 3, dmg = 0, n = 0;
    const SEC = 15;
    const step = () => {
      const hp = Math.max(0, BOSS_HP - B.dmg - dmg);
      if (lives <= 0 || hp <= 0 || n >= 15) return bossEnd(B, dmg);
      const key = pickKeys([n < 8 ? 3 : 4], [B.deck], used)[0];
      const t = taskFor(key, true);
      const top = '<div class="arena-top"><span>' + '❤️'.repeat(lives) + '<span class="off">' + '🤍'.repeat(3 - lives) + '</span></span><div class="cmp-hp sm"><i style="width:' + (100 * hp / BOSS_HP) + '%"></i></div><span>' + e + '</span></div>';
      ask({ t, top, time: SEC, onQuit: (stop) => { stop(); bossEnd(B, dmg); } }, (ok, ms, timeout, scr) => {
        n++;
        if (ok) { const hit = 100 + Math.round(50 * Math.max(0, SEC * 1000 - ms) / (SEC * 1000)); dmg += hit; feedback(scr, true, _t('💥 Удар на ') + hit + '!'); }
        else { lives--; feedback(scr, false, (timeout ? _t('Время вышло. ') : '') + _t('Правильно: <b>') + esc(t.right) + '</b>. ' + e + _t(' бьёт в ответ!')); }
        later(step, ok ? 1000 : 1900);
      });
    };
    step();
  }
  function bossEnd(B, dmg) {
    stopAll();
    B.dmg += dmg; B.best = Math.max(B.best, dmg);
    const killed = !B.won && B.dmg >= BOSS_HP;
    if (killed) { B.won = true; S().bossWins = (S().bossWins || 0) + 1; }
    I.save();
    const [e, name] = BOSSES[B.deck];
    const xp = killed ? 300 : Math.round(dmg / 20);
    const scr = sky($('<div class="screen"><div class="result"><div class="cmp-boss-e' + (killed ? ' dead' : '') + '">' + e + '</div><div class="title">' + (killed ? esc(name) + _t(' побеждён! 🏅') : _t('Атака окончена')) + '</div><div class="card statrow"><div><b>' + dmg + _t('</b>урона</div><div><b>') + Math.max(0, BOSS_HP - B.dmg) + _t('</b>осталось</div><div><b>+') + xp + _t('</b>опыта</div></div><div class="sub">') + (killed ? _t('Трофей недели твой. Новый босс появится в понедельник.') : _t('Урон сохранён. Возвращайся и добей босса до конца недели!')) + _t('</div><button class="btn primary">Готово</button></div></div>')));
    scr.querySelector('.btn').onclick = () => I.maybeInterstitial(renderBossIntro);
    show(scr);
    reward(xp);
  }

  // ---------- 9. Игра рядом (MultipeerConnectivity через мост iOS) ----------
  // транспорт: нативный мост или BroadcastChannel для проверки в браузере (#nearbytest)
  const NB = { tr: null, room: null, host: false, peers: {}, myId: null, onMsg: null, onState: null };
  function nbBridge() { return window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.nearby; }
  const nbAvailable = () => !!nbBridge() || /nearbytest/.test(location.hash) || !!S().nearbyTest;
  function nbOpen(room, host, name) {
    nbClose();
    NB.room = room; NB.host = host; NB.peers = {}; NB.myId = randSeed();
    const br = nbBridge();
    if (br) {
      NB.tr = { send: (o) => br.postMessage({ cmd: 'send', data: JSON.stringify(o) }), close: () => br.postMessage({ cmd: 'leave' }) };
      br.postMessage({ cmd: host ? 'host' : 'join', room, name });
    } else {
      const ch = new BroadcastChannel('islands-nearby-' + room);
      ch.onmessage = (e) => { const m = e.data; if (!m || m.from === NB.myId) return; if (m.to && m.to !== NB.myId) return; if (m.sys === 'hi') { if (NB.host !== !!m.host) { if (!NB.peers[m.from]) ch.postMessage({ sys: 'hi', from: NB.myId, name, host, to: m.from }); window.IslandsNearbyEvent({ type: 'state', id: m.from, name: m.name, state: 'connected' }); } return; } if (m.sys === 'bye') return window.IslandsNearbyEvent({ type: 'state', id: m.from, state: 'notConnected' }); window.IslandsNearbyEvent({ type: 'message', id: m.from, data: m.data }); };
      NB.tr = { send: (o) => ch.postMessage({ from: NB.myId, data: JSON.stringify(o) }), close: () => { ch.postMessage({ sys: 'bye', from: NB.myId }); ch.close(); } };
      ch.postMessage({ sys: 'hi', from: NB.myId, name, host });
    }
  }
  function nbClose() { if (NB.tr) { try { NB.tr.close(); } catch (e) {} } NB.tr = null; NB.onMsg = null; NB.onState = null; }
  window.IslandsNearbyEvent = (ev) => {
    if (!ev) return;
    if (ev.type === 'state') { if (ev.state === 'connected') NB.peers[ev.id] = NB.peers[ev.id] || { name: ev.name || _t('Игрок') }; else if (ev.state === 'notConnected') delete NB.peers[ev.id]; if (NB.onState) NB.onState(ev); }
    else if (ev.type === 'message') { let d = null; try { d = JSON.parse(ev.data); } catch (e) { return; } if (NB.onMsg) NB.onMsg(d, ev.id); }
    else if (ev.type === 'scan') { if (ev.text && !openLink(ev.text)) toast(_t('Это не код комнаты')); }
    else if (ev.type === 'error') toast(ev.message || _t('Ошибка связи'));
  };
  function renderNearbyIntro() {
    stopAll(); nbClose();
    const ok = nbAvailable();
    const scr = sky($('<div class="screen">' + topbar('<', titleBar(_t('📡 Игра рядом'))) + _t('<div class="arena-intro"><div class="card facts" style="font-size:15px">Играйте вместе, <b>каждый на своём телефоне</b>, по Wi‑Fi или Bluetooth. Интернет и сервер не нужны. Один создаёт комнату и показывает QR-код, остальные сканируют его или вводят 4 цифры. До 6 игроков, у всех одни и те же вопросы, счёт виден в реальном времени.</div>') + (ok ? _t('<button class="btn primary" data-host>Создать комнату</button><button class="btn c3" data-join>Войти по коду</button>') + (nbBridge() ? _t('<button class="btn c2" data-scan>Сканировать QR-код</button>') : '') : _t('<div class="card sub">Игра рядом работает в приложении «Острова знаний» на iPhone. В браузере можно сыграть с другом через <b>дуэль по ссылке</b>.</div><button class="btn primary" data-link>Дуэль по ссылке</button>')) + '</div></div>'));
    scr.querySelector('.iconbtn').onclick = hub;
    const h = scr.querySelector('[data-host]'); if (h) h.onclick = () => askName(nearbyHost);
    const j = scr.querySelector('[data-join]'); if (j) j.onclick = () => askName(() => { const m = modal(_t('<div class="title" style="font-size:20px">Код комнаты</div><input class="cmp-input cmp-code" inputmode="numeric" maxlength="4" placeholder="0000"><button class="btn primary">Войти</button><button class="btn">Отмена</button>')); const inp = m.querySelector('input'), [a, b] = m.querySelectorAll('.btn'); a.onclick = () => { if (!/^\d{4}$/.test(inp.value)) return toast(_t('Нужно 4 цифры')); m.remove(); nearbyJoin(inp.value); }; b.onclick = () => m.remove(); setTimeout(() => inp.focus(), 50); });
    const sc = scr.querySelector('[data-scan]'); if (sc) sc.onclick = () => nbBridge().postMessage({ cmd: 'scan' });
    const l = scr.querySelector('[data-link]'); if (l) l.onclick = renderLinkIntro;
    show(scr);
  }
  function nearbyHost(name) {
    const room = String(1000 + Math.floor(Math.random() * 9000));
    nbOpen(room, true, name);
    const roster = () => [{ id: NB.myId, name }].concat(Object.keys(NB.peers).map((id) => ({ id, name: NB.peers[id].name })));
    const draw = () => {
      const list = roster().map((p, i) => '<div class="lrow"><span class="lp">' + (i + 1) + '</span><span class="ln">' + esc(p.name) + (p.id === NB.myId ? _t(' (ты)') : '') + '</span></div>').join('');
      const scr = sky($('<div class="screen">' + topbar('<', titleBar(_t('📡 Комната ') + room)) + '<div class="arena-intro"><div class="card cmp-qrbox">' + qrSvg(APP_SCHEME + 'nearby?room=' + room) + '<div class="cmp-room">' + room + _t('</div><div class="sub">Пусть друзья отсканируют код или введут эти цифры</div></div><div class="card ltable">') + list + '</div><button class="btn primary" data-go' + (roster().length < 2 ? ' disabled style="opacity:.5"' : '') + _t('>Начать (') + roster().length + ')</button></div></div>'));
      scr.querySelector('.iconbtn').onclick = () => { nbClose(); renderNearbyIntro(); };
      scr.querySelector('[data-go]').onclick = () => { if (roster().length < 2) return toast(_t('Ждём хотя бы одного игрока')); const game = { t: 'start', keys: pickKeys(DUEL_DIFFS, null, null, true), seed: randSeed(), players: roster() }; NB.tr.send(game); nearbyPlay(game, name, true); };
      show(scr);
    };
    NB.onState = () => { draw(); NB.tr.send({ t: 'lobby', players: roster() }); };
    NB.onMsg = (m, from) => { if (m.t === 'hello' && NB.peers[from]) { NB.peers[from].name = m.name; draw(); NB.tr.send({ t: 'lobby', players: roster() }); } };
    draw();
  }
  function nearbyJoin(room) {
    const name = S().name;
    if (!name) return askName(() => nearbyJoin(room));
    if (!nbAvailable()) return renderNearbyIntro();
    nbOpen(room, false, name);
    const draw = (players) => {
      const list = (players || []).map((p, i) => '<div class="lrow"><span class="lp">' + (i + 1) + '</span><span class="ln">' + esc(p.name) + '</span></div>').join('');
      const scr = sky($('<div class="screen">' + topbar('<', titleBar(_t('📡 Комната ') + room)) + '<div class="arena-intro"><div class="card facts" style="text-align:center">' + (players ? _t('Ты в комнате! Ждём, когда хозяин начнёт игру.') : _t('Ищем комнату ') + room + _t(' рядом…<br><small>Телефоны должны быть рядом, с включёнными Wi‑Fi и Bluetooth.</small>')) + '</div>' + (list ? '<div class="card ltable">' + list + '</div>' : '') + '</div></div>'));
      scr.querySelector('.iconbtn').onclick = () => { nbClose(); renderNearbyIntro(); };
      show(scr);
    };
    NB.onState = (ev) => { if (ev.state === 'connected') NB.tr.send({ t: 'hello', name }); };
    NB.onMsg = (m) => { if (m.t === 'lobby') draw(m.players); if (m.t === 'start') nearbyPlay(m, name, false); };
    draw(null);
  }
  function nearbyPlay(game, name, isHost) {
    const table = {}; // id -> {name, score, n}
    game.players.forEach((p) => (table[p.id] = { name: p.name, score: 0, n: 0 }));
    const myId = isHost ? NB.myId : (game.players.find((p) => p.name === name) || {}).id || NB.myId;
    if (!table[myId]) table[myId] = { name, score: 0, n: 0 };
    const board = () => '<div class="cmp-live">' + Object.values(table).sort((a, b) => b.score - a.score).map((p) => '<span class="' + (p === table[myId] ? 'me' : '') + '">' + esc(p.name.slice(0, 8)) + ' <b>' + p.score + '</b></span>').join('') + '</div>';
    const redrawBoard = () => { const el = document.querySelector('.cmp-live'); if (el) el.outerHTML = board(); };
    let finished = false;
    const allDone = () => Object.values(table).every((p) => p.n >= game.keys.length);
    const maybeEnd = () => { if (finished && allDone()) nearbyEnd(table, myId, isHost); };
    NB.onMsg = (m, from) => {
      if (m.t === 'ans') { const id = m.id || from; if (!table[id]) table[id] = { name: m.name || _t('Игрок'), score: 0, n: 0 }; table[id].score = m.score; table[id].n = m.n; if (isHost) NB.tr.send({ t: 'table', table }); redrawBoard(); maybeEnd(); }
      if (m.t === 'table' && !isHost) { Object.keys(m.table).forEach((id) => { if (id !== myId) table[id] = m.table[id]; }); redrawBoard(); maybeEnd(); }
    };
    NB.onState = (ev) => { if (ev.state === 'notConnected' && table[ev.id]) { table[ev.id].n = game.keys.length; table[ev.id].name += _t(' (вышел)'); redrawBoard(); maybeEnd(); } };
    const send = () => NB.tr && NB.tr.send({ t: 'ans', id: myId, name, score: table[myId].score, n: table[myId].n });
    const tasks = withSeed(game.seed, () => game.keys.map((k) => taskFor(k)));
    const step = (i) => {
      if (i >= tasks.length) {
        finished = true;
        const scr = sky($(_t('<div class="screen"><div class="result"><div class="title">Ждём остальных…</div>') + board() + '</div></div>'));
        show(scr); maybeEnd(); return;
      }
      ask({ t: tasks[i], top: '<div class="ladder-top"><span>' + (i + 1) + '/' + tasks.length + '</span><b>⭐ ' + table[myId].score + '</b></div>', under: board(), time: QSEC, onQuit: (stop) => confirmQuit(_t('Ты выйдешь из игры.'), () => { stop(); nbClose(); renderNearbyIntro(); }) }, (ok, ms, timeout, scr) => {
        const pts = ok ? 10 + speedPts(ms, QSEC) : 0;
        table[myId].score += pts; table[myId].n = i + 1;
        send(); redrawBoard();
        feedback(scr, ok, ok ? _t('Верно! +') + pts : (timeout ? _t('Время вышло. ') : '') + _t('Правильно: <b>') + esc(tasks[i].right) + '</b>');
        later(() => step(i + 1), ok ? 1000 : 1800);
      });
    };
    step(0);
  }
  function nearbyEnd(table, myId, isHost) {
    stopAll();
    const sorted = Object.entries(table).sort((a, b) => b[1].score - a[1].score);
    const place = sorted.findIndex(([id]) => id === myId) + 1;
    const medals = ['🥇', '🥈', '🥉'];
    S().nearbyGames = (S().nearbyGames || 0) + 1; if (place === 1) S().nearbyWins = (S().nearbyWins || 0) + 1; I.save();
    const xp = place === 1 ? 50 : 25;
    const scr = sky($('<div class="screen"><div class="result"><div class="title">' + (place === 1 ? _t('🏆 Ты победил(а)!') : _t('Твоё место: ') + place) + '</div><div class="card ltable">' + sorted.map(([id, p], i) => '<div class="lrow ' + (id === myId ? 'me' : '') + '"><span class="lp">' + (medals[i] || i + 1) + '</span><span class="ln">' + esc(p.name) + '</span><b>' + p.score + '</b></div>').join('') + _t('</div><button class="btn primary">Готово</button></div></div>')));
    scr.querySelector('.btn').onclick = () => { nbClose(); renderNearbyIntro(); };
    show(scr);
    reward(xp);
  }

  // ---------- хаб «Турниры» ----------
  function hub() {
    stopAll(); I.stopArena();
    const day = I.today(), q = qotd()[day], B = bossWeek(), bh = Math.max(0, BOSS_HP - B.dmg);
    const rows = [
      ['qotd', '🌍', _t('Вопросы дня для всех'), q ? _t('сегодня ') + q.score + _t(' очков · поделись результатом') : _t('одинаковые 10 вопросов у всех игроков'), !q],
      ...(I.tournRow ? [((t) => ['week', '🏟️', t.name, t.sub, t.dot])(I.tournRow())] : []),
      ['link', '🔗', _t('Дуэль с другом по ссылке'), _t('QR-код или ссылка, каждый на своём телефоне')],
      // Android shell has no nearby transport yet: hide the row there instead of pointing to the iPhone app
      ...(window.ISLANDS_PLATFORM === 'android' && !nbBridge() ? [] : [['nearby', '📡', _t('Игра рядом'), nbBridge() ? _t('до 6 телефонов по Wi‑Fi и Bluetooth') : _t('в приложении на iPhone, без интернета')]]),
      ['party', '👨‍👩‍👧', _t('Игра компанией'), _t('2–6 игроков на одном телефоне')],
      ['cup', '🏆', _t('Турнир на выбывание'), _t('сетка из 8 · кубков: ') + (S().cups || 0)],
      ['boss', BOSSES[B.deck][0], _t('Босс недели: ') + BOSSES[B.deck][1], B.won ? _t('побеждён ✓') : _t('здоровье ') + bh + _t(' из ') + BOSS_HP, !B.won && B.tries === 0],
      ['bet', '🎲', _t('Ставка уверенности'), _t('рекорд ') + (S().betBest || 0)],
      ['board', '🧩', _t('Табло тем'), _t('рекорд ') + (S().boardBest || 0)],
      ['race', '👻', _t('Гонка с призраком'), _t('рекорд ') + (S().ghost ? S().ghost.score : 0)],
      ...(window.Conquest ? [window.Conquest.row()] : []),
    ];
    // a mode opens at its player level (I.HUB_UNLOCK); a locked one shows the level and stays in the list
    const open = (k) => !I.isOpen || I.isOpen(k);
    rows.sort((a, b) => (open(a[0]) ? 0 : 1) - (open(b[0]) ? 0 : 1) || (open(a[0]) ? 0 : I.unlockLv(a[0]) - I.unlockLv(b[0])));
    const scr = sky($(_t('<div class="screen with-nav"><div class="title">Соревнования</div><div class="lessons cmp-hub">') + I.leagueMini() + rows.map(([k, e, t, s, dot]) => open(k)
      ? '<button class="lesson-row" data-m="' + k + '"><span class="num">' + e + '</span><span class="flags"><span class="ltitle">' + esc(t) + (dot ? ' <i class="cmp-dot"></i>' : '') + '</span><small>' + esc(s) + '</small></span></button>'
      : '<button class="lesson-row locked" data-lock="' + k + '"><span class="num">🔒</span><span class="flags"><span class="ltitle">' + esc(t) + '</span><small>' + _t('Откроется на уровне ') + I.unlockLv(k) + '</small></span></button>').join('') + '</div></div>'));
    scr.querySelectorAll('[data-lock]').forEach((b) => (b.onclick = () => toast(_t('Откроется на уровне ') + I.unlockLv(b.dataset.lock))));
    const go = { week: () => I.renderTourn(), qotd: renderQotdIntro, link: renderLinkIntro, nearby: renderNearbyIntro, party: renderPartySetup, cup: renderCupIntro, boss: renderBossIntro, bet: renderBetIntro, board: renderBoardIntro, race: renderRaceIntro, conq: () => window.Conquest.intro() };
    scr.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => go[b.dataset.m]()));
    const lm = scr.querySelector('.league-mini'); if (lm) lm.onclick = I.renderLeague;
    show(scr);
    document.getElementById('app').appendChild(I.navbar('league'));
    if (I.leagueNews && (I.state.league || {}).news) setTimeout(() => I.leagueNews(), 300);
  }

  // ---------- достижения ----------
  [
    { id: 'qotd1', e: '🌍', name: _t('Как все'), d: _t('Пройди «Вопросы дня для всех»'), ok: () => Object.keys(S().qotd || {}).length >= 1 },
    { id: 'qotd7', e: '🌟', name: _t('Неделя вопросов'), d: _t('«Вопросы дня» 7 дней подряд'), ok: () => qotdStreak() >= 7 },
    { id: 'link1', e: '🔗', name: _t('Друг побеждён'), d: _t('Выиграй дуэль по ссылке'), ok: () => (S().linkWins || 0) >= 1 },
    { id: 'party1', e: '👨‍👩‍👧', name: _t('Душа компании'), d: _t('Сыграй компанией на одном телефоне'), ok: () => (S().partyGames || 0) >= 1 },
    { id: 'near1', e: '📡', name: _t('Рядом с друзьями'), d: _t('Сыграй в «Игру рядом»'), ok: () => (S().nearbyGames || 0) >= 1 },
    { id: 'cup1', e: '🏆', name: _t('Обладатель кубка'), d: _t('Выиграй турнир на выбывание'), ok: () => (S().cups || 0) >= 1 },
    { id: 'boss1', e: '🗡️', name: _t('Охотник на боссов'), d: _t('Победи босса недели'), ok: () => (S().bossWins || 0) >= 1 },
    { id: 'bet200', e: '🎲', name: _t('Уверенный'), d: _t('Набери 200 очков в «Ставке уверенности»'), ok: () => (S().betBest || 0) >= 200 },
    { id: 'board3k', e: '🧩', name: _t('Хозяин табло'), d: _t('Набери 3000 очков на «Табло тем»'), ok: () => (S().boardBest || 0) >= 3000 },
    { id: 'ghost1', e: '👻', name: _t('Быстрее себя'), d: _t('Обгони своего призрака'), ok: () => (S().ghostWins || 0) >= 1 },
  ].forEach((a) => { if (!I.ACH.some((x) => x.id === a.id)) I.ACH.push(a); });

  function boot() {
    ready = true;
    if (pendingLink) { const u = pendingLink; pendingLink = null; window.IslandsOpenLink(u); }
    checkHash();
    window.addEventListener('hashchange', checkHash);
  }
  function checkHash() {
    if (/nearbytest/.test(location.hash)) S().nearbyTest = 1;
    const h = location.hash;
    if (/[#&]d=/.test(h)) {
      const ok = openLink(h);
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
      if (!ok) toast(_t('Ссылка на вызов повреждена'));
    }
  }
  window.Compete = { hub, boot, openLink, kit: { ask, pickKeys, taskFor, feedback, topbar, titleBar, reward, stopAll, later, confirmQuit, modal }, _test: { pickKeys, taskFor, withSeed, b64e, b64d, parseLink, qotdSet, rScore, QOTD_DIFFS, DUEL_DIFFS, BET_DIFFS } };
})();
