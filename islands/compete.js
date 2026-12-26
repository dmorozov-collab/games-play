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
  function withSeed(seed, fn) { const orig = Math.random; Math.random = I.seeded(String(seed)); try { return I.withCore(fn); } finally { Math.random = orig; } }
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
  // usePast: choose by what this player has already seen; off where every phone must get the same set
  let usePast = true;
  function samePick(fn) { usePast = false; try { return fn(); } finally { usePast = true; } }
  function pickKeys(lvs, decks, used, shared) {
    return shared ? I.withCore(() => pickKeys1(lvs, decks, used, shared)) : pickKeys1(lvs, decks, used);
  }
  function pickKeys1(lvs, decks, used, shared) {
    if (!SHARED) shared = false; // список общих карточек ещё не загрузился: как раньше
    used = used || new Set();
    decks = decks || allDecks();
    if (shared) decks = decks.filter((d) => COMMON_DECKS.includes(d) || (SHARED && SHARED[d]));
    // a theme at random among those with a question the player has not seen; when there are none, the theme and
    // the card seen longest ago (memory of shown questions: app.js)
    const from = (want) => {
      let best = null, at = Infinity;
      for (const d of shuffle(decks.slice())) {
        const ks = I.keysLv([d], want, want).filter((k) => !used.has(k) && (!shared || isShared(k)));
        if (!ks.length) continue;
        const k = usePast ? I.freshKeys(ks, want, want)[0] : one(ks), s = usePast ? I.keySeen(k, want, want) : 0;
        if (s < at) { best = k; at = s; }
        if (!s) break;
      }
      if (best) used.add(best);
      return best && best + '@' + want;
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
    if (I.seenTask) I.seenTask(t);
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
  function feedback(scr, ok, html) { const fb = scr.querySelector('.feedback'); fb.className = 'feedback show ' + (ok ? 'ok' : 'no'); fb.innerHTML = I.loc(html); }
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
  // смешанная игра (p.mix): версия 3, вместо списка вопросов — план раундов и язык того, кто его составил
  function packDuel(p) {
    if (p.mix) return b64s(['3', p.id, p.s, p.mix.lang || LANG, packPlan(p.mix.plan), clean(p.t), clean(p.a.n), encR(p.a.r), p.b ? clean(p.b.n) : '', p.b ? encR(p.b.r) : '', p.a.L != null ? p.a.L : '', p.b && p.b.L != null ? p.b.L : ''].join('|'));
    return b64s(['2', p.id, p.s, p.k.map(encKey).join(','), clean(p.t), clean(p.a.n), encR(p.a.r), p.b ? clean(p.b.n) : '', p.b ? encR(p.b.r) : '', p.a.L != null ? p.a.L : '', p.b && p.b.L != null ? p.b.L : ''].join('|'));
  }
  function unpackDuel(str) {
    const raw = b64sd(str); if (!raw) return null;
    if (raw[0] === '{') { try { return JSON.parse(raw); } catch (e) { return null; } }
    const f = raw.split('|');
    if (f[0] === '3' && f.length >= 8) {
      const plan = unpackPlan(f[4]); if (!plan) return null;
      const p = { v: 1, id: f[1], s: f[2], k: [], mix: { lang: f[3], plan }, t: f[5] || '', a: { n: f[6] || _t('Друг'), r: decR(f[7]) } };
      if (f[8] && f[9]) p.b = { n: f[8], r: decR(f[9]) };
      if (/^[0-6]$/.test(f[10] || '')) p.a.L = +f[10];
      if (p.b && /^[0-6]$/.test(f[11] || '')) p.b.L = +f[11];
      return p.a.r.length === plan.length && (!p.b || p.b.r.length === plan.length) ? p : null;
    }
    if (f[0] !== '2' || f.length < 7) return null;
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
  const pScore = (p, r) => (p && p.mix ? mixTotal(r) : rScore(r)); // p или запись истории (mix: 1)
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
  // The same set for every player, and no card comes back within 30 days. Days go in blocks of 30: a block uses one
  // half of all cards (even and odd blocks take different halves) and inside a block no card is taken twice.
  const QOTD_BLOCK = 30;
  let qotdMemo = {};
  function qotdBlock(b) {
    if (qotdMemo[b]) return qotdMemo[b];
    return (qotdMemo[b] = withSeed('qotdb:' + b, () => samePick(() => {
      const half = (k) => { let h = 0; for (const c of k) h = (h * 31 + c.charCodeAt(0)) >>> 0; return (h >>> 3) % 2; };
      const decks = allDecks(), at = {}, used = new Set();
      [1, 2, 3, 4].forEach((lv) => decks.forEach((d) => (at[d + lv] = shuffle(I.keysLv([d], lv, lv).filter((k) => d === 'math' || half(k) === ((b % 2) + 2) % 2)))));
      return Array.from({ length: QOTD_BLOCK }, () => {
        const today = new Set();
        return QOTD_DIFFS.map((lv) => {
          for (const again of [false, true]) for (const d of shuffle(decks)) {
            if (today.has(d)) continue;
            const L = at[d + lv], i = L.findIndex((k) => again || !used.has(k));
            if (i < 0) continue;
            const k = L.splice(i, 1)[0]; used.add(k); today.add(d); return k + '@' + lv;
          }
          return 'flags:fr@1';
        });
      });
    })));
  }
  function qotdSet(day) {
    const [y, m, d] = day.split('-').map(Number), n = Math.floor(Date.UTC(y, m - 1, d) / 86400000);
    return { keys: qotdBlock(Math.floor(n / QOTD_BLOCK))[n % QOTD_BLOCK], seed: 'qd' + day };
  }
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
    const tw = res && I.towerCard(); if (tw) scr.querySelector('.arena-intro').appendChild(tw);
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
    const rec = { id: p.id, at: Date.now(), t: p.t || '', a: p.a, b: p.b || null, mine: (i >= 0 && L[i].mine) || null, mix: p.mix ? 1 : 0 };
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
      const ms = pScore(x, me.r), ts = them ? pScore(x, them.r) : 0;
      const res = them ? (ms > ts ? _t('🏆 победа') : ms === ts ? _t('🤝 ничья') : _t('поражение')) : _t('ждём ответа');
      return '<div class="lrow"><span class="ln">' + (x.mix ? '🎲 ' : '') + (them ? esc(them.n) : _t('Вызов отправлен')) + '</span><small>' + ms + (them ? ' : ' + ts : '') + '</small><b class="cmp-res">' + res + '</b></div>';
    }).join('');
    const scr = sky($('<div class="screen">' + topbar('<', titleBar(_t('🔗 Дуэль по ссылке'), (S().linkWins || 0) + _t(' побед'))) + _t('<div class="arena-intro"><div class="card facts" style="font-size:15px">Выбери жанры раундов: блиц, табло тем, «Кто сказал?», «Правда или выдумка» и другие, или сыграй микс из всех. Потом пройди игру, и она сделает <b>ссылку и QR-код</b>. Друг откроет их на своём телефоне, сыграет <b>те же раунды</b> и увидит, кто сильнее. Ответной ссылкой он пришлёт тебе свой результат. Сервер не нужен, всё внутри ссылки.</div><button class="btn primary" data-new>Создать вызов</button><button class="btn c3" data-paste>У меня есть ссылка от друга</button>') + (hist ? _t('<div class="card ltable"><div class="sub" style="text-align:left">Последние дуэли</div>') + hist + '</div>' : '') + '</div></div>'));
    scr.querySelector('.iconbtn').onclick = hub;
    scr.querySelector('[data-new]').onclick = () => askName((name) => renderFormat({ title: _t('🔗 Дуэль по ссылке'), back: renderLinkIntro, cta: _t('Играть') }, (fmt) => startMixDuel(name, fmt)));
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
    const head = them ? _t('Отправь ответ, чтобы ') + esc(them.n) + _t(' увидел(а) итог') : (fresh ? _t('Твой результат: ') + pScore(p, me.r) + _t(' очков') : _t('Вызов готов'));
    const scr = sky($('<div class="screen">' + topbar('<', titleBar(_t('🔗 Вызов другу'))) + '<div class="arena-intro cmp-send"><div class="sub">' + head + '</div><div class="card cmp-qrbox">' + qrSvg(url) + _t('<div class="sub">Друг может навести камеру на этот код или открыть ссылку</div></div><button class="btn primary" data-share>Отправить ссылку</button><button class="btn c3" data-copy>Скопировать ссылку</button><button class="btn" data-done>Готово</button></div></div>')));
    scr.querySelector('.iconbtn').onclick = renderLinkIntro;
    scr.querySelector('[data-done]').onclick = () => I.maybeInterstitial(renderLinkIntro);
    scr.querySelector('[data-copy]').onclick = () => toast(copyText(url) ? _t('Ссылка скопирована') : _t('Не получилось скопировать'));
    scr.querySelector('[data-share]').onclick = () => share({ text: them ? _t('Мой ответ на твой вызов в «Островах знаний»: ') + pScore(p, me.r) + _t(' очков. Смотри итог:') : (S().name || _t('Я')) + _t(' вызывает тебя на дуэль в «Островах знаний»! ') + pScore(p, me.r) + _t(' очков. Сможешь больше?'), url });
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
    if (p.mix) return openMixDuel(p);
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
  function openMixDuel(p) {
    const plan = p.mix.plan, N = plan.length;
    const list = plan.map((R, i) => '<span class="mx-chip">' + MG[R.g].e + ' ' + esc(MG[R.g].name) + (i === N - 1 ? ' ×2' : '') + '</span>').join('');
    const scr = sky($('<div class="screen">' + topbar('<', titleBar(_t('⚔️ Вызов'))) + '<div class="arena-intro"><div class="card vs"><div><span class="re">🙂</span><b>' + esc(p.a.n) + '</b><small>' + mixTotal(p.a.r) + _t(' очков</small></div><div class="vsx">VS</div><div><img alt="" src="') + owl() + _t('"><b>Ты</b><small>?</small></div></div><div class="card facts" style="font-size:15px"><b>') + esc(p.a.n) + _t('</b> вызывает тебя') + (p.t ? ' (' + esc(p.t) + ')' : '') + _t('. Тебя ждут те же раунды: ') + N + _t('. Последний — финал с двойными очками. После каждого раунда увидишь счёт соперника.</div><div class="mx-chips">') + list + '</div>' + appBtn(p) + _t('<button class="btn primary">Принять вызов</button></div></div>')));
    vsAvatars(scr, p.a.L);
    scr.querySelector('.iconbtn').onclick = hub;
    scr.querySelector('.btn.primary').onclick = () => askName((name) => {
      playMix({ plan, seed: p.s, lang: p.mix.lang, them: { name: p.a.n, r: p.a.r }, onQuit: hub }, (r) => {
        const full = Object.assign({}, p, { b: { n: name, r, L: I.leagueTier() } });
        const rec = rememberDuel(full); rec.mine = 'b'; I.save();
        mixResult(full, 'b', true);
      });
    });
    show(scr);
  }
  function duelResult(p, mine, justPlayed) {
    if (p.mix) return mixResult(p, mine, justPlayed);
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
    scr.querySelector('.iconbtn').onclick = justPlayed ? () => I.maybeInterstitial(hub) : hub;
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
    again.onclick = () => I.maybeInterstitial(() => startParty(names, rounds, diff));
    done.onclick = () => I.maybeInterstitial(hub);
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
    const h = scr.querySelector('[data-host]'); if (h) h.onclick = () => askName((name) => renderFormat({ title: _t('📡 Игра рядом'), back: renderNearbyIntro, cta: _t('Создать комнату') }, (fmt) => nearbyHost(name, fmt)));
    const j = scr.querySelector('[data-join]'); if (j) j.onclick = () => askName(() => { const m = modal(_t('<div class="title" style="font-size:20px">Код комнаты</div><input class="cmp-input cmp-code" inputmode="numeric" maxlength="4" placeholder="0000"><button class="btn primary">Войти</button><button class="btn">Отмена</button>')); const inp = m.querySelector('input'), [a, b] = m.querySelectorAll('.btn'); a.onclick = () => { if (!/^\d{4}$/.test(inp.value)) return toast(_t('Нужно 4 цифры')); m.remove(); nearbyJoin(inp.value); }; b.onclick = () => m.remove(); setTimeout(() => inp.focus(), 50); });
    const sc = scr.querySelector('[data-scan]'); if (sc) sc.onclick = () => nbBridge().postMessage({ cmd: 'scan' });
    const l = scr.querySelector('[data-link]'); if (l) l.onclick = renderLinkIntro;
    show(scr);
  }
  function nearbyHost(name, fmt) {
    fmt = fmt || mixFmt();
    const room = String(1000 + Math.floor(Math.random() * 9000));
    nbOpen(room, true, name);
    const roster = () => [{ id: NB.myId, name }].concat(Object.keys(NB.peers).map((id) => ({ id, name: NB.peers[id].name })));
    const draw = () => {
      const list = roster().map((p, i) => '<div class="lrow"><span class="lp">' + (i + 1) + '</span><span class="ln">' + esc(p.name) + (p.id === NB.myId ? _t(' (ты)') : '') + '</span></div>').join('');
      const scr = sky($('<div class="screen">' + topbar('<', titleBar(_t('📡 Комната ') + room)) + '<div class="arena-intro"><div class="card cmp-qrbox">' + qrSvg(APP_SCHEME + 'nearby?room=' + room) + '<div class="cmp-room">' + room + _t('</div><div class="sub">Пусть друзья отсканируют код или введут эти цифры</div></div><div class="sub mx-line">') + esc(fmtLine(fmt)) + '</div><div class="card ltable">' + list + '</div><button class="btn primary" data-go' + (roster().length < 2 ? ' disabled style="opacity:.5"' : '') + _t('>Начать (') + roster().length + ')</button></div></div>'));
      scr.querySelector('.iconbtn').onclick = () => { nbClose(); renderNearbyIntro(); };
      scr.querySelector('[data-go]').onclick = () => { if (roster().length < 2) return toast(_t('Ждём хотя бы одного игрока')); const seed = randSeed(), plan = buildPlan(fmt, seed); const game = { t: 'start', keys: pickKeys(DUEL_DIFFS, null, null, true), seed, players: roster(), mix: packPlan(plan), lang: LANG }; NB.tr.send(game); nearbyPlayMix(game, name, true); };
      show(scr);
    };
    const lobby = () => ({ t: 'lobby', players: roster(), fmt: { preset: fmt.preset, genres: fmt.genres, n: fmt.n } });
    NB.onState = () => { draw(); NB.tr.send(lobby()); };
    NB.onMsg = (m, from) => { if (m.t === 'hello' && NB.peers[from]) { NB.peers[from].name = m.name; draw(); NB.tr.send(lobby()); } };
    draw();
  }
  function nearbyJoin(room) {
    const name = S().name;
    if (!name) return askName(() => nearbyJoin(room));
    if (!nbAvailable()) return renderNearbyIntro();
    nbOpen(room, false, name);
    const draw = (players, fmt) => {
      const list = (players || []).map((p, i) => '<div class="lrow"><span class="lp">' + (i + 1) + '</span><span class="ln">' + esc(p.name) + '</span></div>').join('');
      const scr = sky($('<div class="screen">' + topbar('<', titleBar(_t('📡 Комната ') + room)) + '<div class="arena-intro"><div class="card facts" style="text-align:center">' + (players ? _t('Ты в комнате! Ждём, когда хозяин начнёт игру.') : _t('Ищем комнату ') + room + _t(' рядом…<br><small>Телефоны должны быть рядом, с включёнными Wi‑Fi и Bluetooth.</small>')) + '</div>' + (fmt && Array.isArray(fmt.genres) ? '<div class="sub mx-line">' + esc(fmtLine({ preset: fmt.preset, n: fmt.n, genres: fmt.genres.filter((g) => MG[g]) })) + '</div>' : '') + (list ? '<div class="card ltable">' + list + '</div>' : '') + '</div></div>'));
      scr.querySelector('.iconbtn').onclick = () => { nbClose(); renderNearbyIntro(); };
      show(scr);
    };
    NB.onState = (ev) => { if (ev.state === 'connected') NB.tr.send({ t: 'hello', name }); };
    NB.onMsg = (m) => { if (m.t === 'lobby') draw(m.players, m.fmt); if (m.t === 'start') { const plan = m.mix && unpackPlan(m.mix); if (plan) nearbyPlayMix(m, name, false); else nearbyPlay(m, name, false); } };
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
  // игра рядом со смешанными раундами: счёт обновляется после каждого задания, n — сколько раундов пройдено
  function nearbyPlayMix(game, name, isHost) {
    const plan = unpackPlan(game.mix), N = plan.length;
    const table = {};
    game.players.forEach((p) => (table[p.id] = { name: p.name, score: 0, n: 0 }));
    const myId = isHost ? NB.myId : (game.players.find((p) => p.name === name) || {}).id || NB.myId;
    if (!table[myId]) table[myId] = { name, score: 0, n: 0 };
    const board = () => '<div class="cmp-live">' + Object.values(table).sort((a, b) => b.score - a.score).map((p) => '<span class="' + (p === table[myId] ? 'me' : '') + '">' + esc(p.name.slice(0, 8)) + ' <b>' + p.score + '</b></span>').join('') + '</div>';
    const redrawBoard = () => { const el = document.querySelector('.cmp-live'); if (el) el.outerHTML = board(); };
    let finished = false;
    // старые версии игры не знают раундов и играют 10 вопросов: их «n» считается до 10
    const allDone = () => Object.values(table).every((p) => p.n >= N);
    const maybeEnd = () => { if (finished && allDone()) nearbyEnd(table, myId, isHost); };
    NB.onMsg = (m, from) => {
      if (m.t === 'ans') { const id = m.id || from; if (!table[id]) table[id] = { name: m.name || _t('Игрок'), score: 0, n: 0 }; table[id].score = m.score; table[id].n = m.n; if (isHost) NB.tr.send({ t: 'table', table }); redrawBoard(); maybeEnd(); }
      if (m.t === 'table' && !isHost) { Object.keys(m.table).forEach((id) => { if (id !== myId) table[id] = m.table[id]; }); redrawBoard(); maybeEnd(); }
    };
    NB.onState = (ev) => { if (ev.state === 'notConnected' && table[ev.id]) { table[ev.id].n = N; table[ev.id].name += _t(' (вышел)'); redrawBoard(); maybeEnd(); } };
    const live = (score, n) => { table[myId].score = score; table[myId].n = n; if (NB.tr) NB.tr.send({ t: 'ans', id: myId, name, score, n }); redrawBoard(); };
    playMix({ plan, seed: game.seed, lang: game.lang, under: board, live, onQuit: () => { nbClose(); renderNearbyIntro(); } }, () => {
      finished = true;
      const scr = sky($(_t('<div class="screen"><div class="result"><div class="title">Ждём остальных…</div>') + board() + '</div></div>'));
      show(scr); maybeEnd();
    });
  }
  function nearbyEnd(table, myId, isHost) {
    stopAll();
    const sorted = Object.entries(table).sort((a, b) => b[1].score - a[1].score);
    const place = 1 + sorted.filter(([, p]) => p.score > (table[myId] || { score: 0 }).score).length; // равный счёт — одно место
    const medals = ['🥇', '🥈', '🥉'];
    S().nearbyGames = (S().nearbyGames || 0) + 1; if (place === 1) S().nearbyWins = (S().nearbyWins || 0) + 1; I.save();
    const xp = place === 1 ? 50 : 25;
    const scr = sky($('<div class="screen"><div class="result"><div class="title">' + (place === 1 ? _t('🏆 Ты победил(а)!') : _t('Твоё место: ') + place) + '</div><div class="card ltable">' + sorted.map(([id, p], i) => '<div class="lrow ' + (id === myId ? 'me' : '') + '"><span class="lp">' + (medals[i] || i + 1) + '</span><span class="ln">' + esc(p.name) + '</span><b>' + p.score + '</b></div>').join('') + _t('</div><button class="btn primary">Готово</button></div></div>')));
    scr.querySelector('.btn').onclick = () => { nbClose(); I.maybeInterstitial(renderNearbyIntro); };
    show(scr);
    reward(xp);
  }


  // ---------- 10. Смешанная игра с друзьями: раунды разных жанров (дуэль по ссылке и игра рядом) ----------
  // Игра — это план из раундов. Раунд = один жанр и 2–12 заданий, любой раунд приносит до 100 очков,
  // последний раунд — финал, его очки удваиваются. План (ключи вопросов и номера фраз, фактов, событий)
  // составляет тот, кто бросает вызов или создаёт комнату, и передаёт его в ссылке или сообщении,
  // поэтому у всех одни и те же задания. Фразы, загадки и события у каждого языка свои: если язык
  // соперника другой, такие раунды берут свои задания той же сложности (факты «Правды или выдумки»
  // во всех языках идут в одном порядке, поэтому совпадают).
  const MG = {
    isl: { c: 'i', e: '🏝️', easy: 1, name: _t('Вопросы островов'), rule: _t('3 вопроса из разных тем, на каждый 15 секунд. Чем быстрее верный ответ, тем больше очков.') },
    blitz: { c: 'z', e: '⏱️', easy: 1, name: _t('Блиц'), rule: _t('30 секунд: ответь на как можно больше вопросов. За каждый верный ответ 10 очков.') },
    truth: { c: 't', e: '🎭', easy: 1, name: _t('Правда или выдумка'), rule: _t('5 удивительных фактов: правда это или выдумка? За каждый верный ответ 20 очков.') },
    quote: { c: 'q', e: '💬', easy: 1, name: _t('Кто сказал?'), rule: _t('4 знаменитые фразы: угадай, кто это сказал. За каждый верный ответ 25 очков.') },
    pairs: { c: 'p', e: '🔗', name: _t('Соедини пары'), rule: _t('Соедини 4 пары за 45 секунд. 80 очков, минус 15 за каждую ошибку, и до 20 очков за скорость.') },
    bet: { c: 'b', e: '🎲', name: _t('Ставка уверенности'), rule: _t('3 вопроса. Сначала видишь только тему и ставишь 10, 20 или 30 очков. Верно: ставка твоя, ошибка: столько же теряешь. Все три верно: ещё 10.') },
    board: { c: 'd', e: '🧩', name: _t('Табло тем'), rule: _t('Выбери 3 клетки на табло: чем дороже, тем сложнее вопрос. Верно: цена твоя, ошибка: столько же теряешь. Все три верно: ещё 10.') },
    riddle: { c: 'r', e: '🦉', name: _t('Загадки Фили'), rule: _t('2 загадки с подсказками. Угадал с первой подсказки: 50 очков, со второй: 35, с третьей: 20.') },
    chrono: { c: 'c', e: '⏳', name: _t('Машина времени'), rule: _t('Дважды по 4 события: нажимай от самого древнего к новому. За каждое на своём месте 10 очков, за все четыре ещё 10.') },
    year: { c: 'y', e: '🎯', name: _t('Угадай год'), rule: _t('2 события: двигай ползунок к нужному году. Чем ближе, тем больше очков, до 50 за каждое.') },
  };
  const MG_IDS = Object.keys(MG);
  const MG_BY_C = {}; MG_IDS.forEach((g) => (MG_BY_C[MG[g].c] = g));
  const MX_PRESETS = { mix: { genres: MG_IDS, n: 6 }, fast: { genres: ['isl', 'blitz', 'truth', 'quote'], n: 4 } };
  const MX_LENS = [4, 6, 8];
  const mixTotal = (r) => r.reduce((s, x) => s + x, 0) + (r.length ? r[r.length - 1] : 0); // вся игра: финал ×2
  const mixPart = (r, N) => (r.length >= N ? mixTotal(r.slice(0, N)) : r.reduce((s, x) => s + x, 0)); // счёт по ходу игры
  // friends may have an older version: rounds use only the content every version has (entries without n: 1 stand first)
  let mixCore = null, mixFrom = null;
  const mixData = () => {
    const M = I.MIXDATA; if (!M) return { RIDDLES: [], EVENTS: [], TRUTH: [], QUOTES: [] };
    if (mixFrom !== M.TRUTH) { mixFrom = M.TRUTH; mixCore = {}; Object.keys(M).forEach((k) => (mixCore[k] = M[k].filter((x) => !x.n))); }
    return mixCore;
  };
  const MX_SEEN = { t: 'truth', q: 'quote', r: 'riddle', y: 'year', c: 'chrono' };
  const MX_PAIR_DECKS = { f: 'flags', c: 'capitals', m: 'money' };

  // ---- план игры ----
  function idxPick(list, n, used, tag, filt) {
    const all = list.map((x, i) => i).filter((i) => !used.has(tag + i) && (!filt || filt(list[i])));
    const src = all.length >= n ? all : list.map((x, i) => i);
    const got = usePast ? I.freshPick(src, n, (i) => I.SK[MX_SEEN[tag]](list[i])) : I.pick(src, n);
    got.forEach((i) => used.add(tag + i));
    return got.sort((a, b) => (list[a].lv || 2) - (list[b].lv || 2));
  }
  function chronoIdx(used) {
    const E = mixData().EVENTS;
    for (let g = 0; g < 300; g++) {
      const a = one(E);
      const win = E.map((e, i) => i).filter((i) => E[i].y >= a.y && !used.has('c' + i));
      if (win.length < 4) continue;
      const set = (usePast && g < 100 ? I.freshPick(win, 4, (i) => I.SK.chrono(E[i])) : I.pick(win, 4)).sort((x, y) => E[x].y - E[y].y);
      if (set.every((e, i) => !i || E[e].y - E[set[i - 1]].y >= 80)) { set.forEach((i) => used.add('c' + i)); return set; }
    }
    return I.pick(E.map((e, i) => i), 4);
  }
  function makeRound(g, used) {
    const D = mixData();
    switch (g) {
      case 'isl': return { k: pickKeys([1, 2, 3], null, used, true) };
      case 'blitz': return { k: pickKeys([1, 1, 2, 1, 2, 2, 1, 2, 2, 2, 1, 2], null, used, true) };
      case 'bet': return { k: pickKeys([2, 2, 3], null, used, true) };
      case 'board': {
        let decks = I.pick(allDecks().filter((d) => [1, 2, 3].every((lv) => I.keysLv([d], lv, lv).some(isShared))), 3);
        if (decks.length < 3) decks = decks.concat(I.pick(allDecks().filter((d) => !decks.includes(d)), 3 - decks.length));
        const k = [];
        decks.forEach((d) => [1, 2, 3].forEach((lv) => k.push(pickKeys([lv], [d], used, true)[0])));
        return { k };
      }
      case 'pairs': {
        for (let g2 = 0; g2 < 30; g2++) {
          const c = one(Object.keys(MX_PAIR_DECKS)), d = MX_PAIR_DECKS[c];
          const ids = I.pick(I.keysLv([d], 1, 2).map((k) => I.splitKey(k)[1]).filter((id) => !used.has('p' + id)), 4);
          const t = ids.length === 4 && I.T[d].pairs && I.T[d].pairs(ids);
          if (t && t.pairs.length === 4) { ids.forEach((id) => used.add('p' + id)); return { d: c, x: ids }; }
        }
        return { d: 'c', x: ['fr', 'de', 'it', 'es'] };
      }
      case 'truth': return { x: idxPick(D.TRUTH, 5, used, 't') };
      case 'quote': return { x: idxPick(D.QUOTES, 4, used, 'q') };
      case 'riddle': return { x: idxPick(D.RIDDLES, 2, used, 'r') };
      case 'year': return { x: idxPick(D.EVENTS, 2, used, 'y', (e) => (e.lv || 2) <= 3) };
      case 'chrono': return { x: chronoIdx(used).concat(chronoIdx(used)) };
    }
    return { k: pickKeys([1, 2, 3], null, used, true) };
  }
  function buildPlan(fmt, seed) {
    return withSeed('mix:' + seed, () => {
      const genres = fmt.genres.filter((g) => MG[g]);
      if (!genres.length) genres.push('isl');
      const n = fmt.n || 6, order = [];
      let bag = [];
      while (order.length < n) {
        if (!bag.length) bag = shuffle(genres.slice());
        let i = bag.findIndex((g) => g !== order[order.length - 1]); if (i < 0) i = 0;
        order.push(bag.splice(i, 1)[0]);
      }
      // финал: табло или ставка, если они выбраны; лёгкие жанры в начале
      const fin = order.findIndex((g) => g === 'board' || g === 'bet');
      if (fin >= 0 && fin < n - 1) { const g = order[fin]; order.splice(fin, 1); order.push(g); }
      const head = order.slice(0, n - 1), tail = order[n - 1];
      const sorted = head.filter((g) => MG[g].easy).concat(head.filter((g) => !MG[g].easy));
      for (let i = 1; i < sorted.length; i++) if (sorted[i] === sorted[i - 1]) { const j = sorted.findIndex((g, k) => k > i && g !== sorted[i] && sorted[k - 1] !== g && (k + 1 >= sorted.length || sorted[k + 1] !== sorted[i])); if (j > 0) { const t = sorted[i]; sorted[i] = sorted[j]; sorted[j] = t; } }
      if (sorted.length && sorted[sorted.length - 1] === tail && genres.length > 1) { const j = sorted.findIndex((g, k) => g !== tail && (k === 0 || sorted[k - 1] !== tail) && (k + 1 >= sorted.length - 1 || sorted[k + 1] !== tail)); if (j >= 0) { const t = sorted[j]; sorted[j] = sorted[sorted.length - 1]; sorted[sorted.length - 1] = t; } }
      const used = new Set();
      return sorted.concat([tail]).map((g) => Object.assign({ g }, makeRound(g, used)));
    });
  }
  // в ссылке: «i:ключ,ключ;t:3,17;p:c,fr,de,it,es»
  const packPlan = (plan) => plan.map((R) => MG[R.g].c + ':' + (R.k ? R.k.map(encKey).join(',') : R.d ? R.d + ',' + R.x.join(',') : R.x.map((n) => n.toString(36)).join(','))).join(';');
  function unpackPlan(s) {
    const out = String(s || '').split(';').map((part) => {
      const g = MG_BY_C[part[0]], v = part.slice(2).split(',').filter(Boolean);
      if (!g || part[1] !== ':' || !v.length) return null;
      if (['isl', 'blitz', 'bet', 'board'].includes(g)) return { g, k: v.map(decKey) };
      if (g === 'pairs') return { g, d: v[0], x: v.slice(1) };
      return { g, x: v.map((n) => parseInt(n, 36)).filter((n) => n >= 0) };
    });
    return out.length && out.every(Boolean) ? out : null;
  }
  // задания раунда из «чужого» языка или старой версии данных: свои той же сложности
  function localIdx(R, lang, seed, ri) {
    const D = mixData(), list = { truth: D.TRUTH, quote: D.QUOTES, riddle: D.RIDDLES, year: D.EVENTS, chrono: D.EVENTS }[R.g];
    const same = R.g === 'truth' || lang === LANG;
    if (same && R.x.length && R.x.every((i) => i < list.length)) return R.x;
    return withSeed(seed + ':loc:' + ri, () => samePick(() => makeRound(R.g, new Set()).x));
  }

  // ---- экран выбора формата ----
  function mixFmt() { const f = S().mixFmt; return f && f.genres && f.genres.length ? f : { preset: 'mix', genres: MG_IDS.slice(), n: 6 }; }
  const fmtLine = (f) => (f.preset === 'mix' ? _t('Микс') : f.preset === 'fast' ? _t('Быстрая') : _t('Своя')) + ' · ' + f.n + ' ' + I.plural(f.n, _t('раунд'), _t('раунда'), _t('раундов')) + ' · ' + f.genres.map((g) => MG[g].e).join('');
  function renderFormat(o, cb) { // o: {title, back, cta}
    stopAll();
    const f = JSON.parse(JSON.stringify(mixFmt()));
    const draw = () => {
      const seg = (k, t) => '<button class="mx-seg' + (f.preset === k ? ' on' : '') + '" data-p="' + k + '">' + t + '</button>';
      const rows = MG_IDS.map((g) => { const on = f.genres.includes(g); return '<button class="lesson-row mx-g' + (on ? ' on' : '') + '" data-g="' + g + '"><span class="num">' + MG[g].e + '</span><span class="flags"><span class="ltitle">' + esc(MG[g].name) + '</span></span><span class="mx-chk">' + (on ? '✓' : '') + '</span></button>'; }).join('');
      const lens = MX_LENS.map((n) => '<button class="mx-seg' + (f.n === n ? ' on' : '') + '" data-n="' + n + '">' + n + '</button>').join('');
      const scr = sky($('<div class="screen">' + topbar('<', titleBar(o.title)) + '<div class="arena-intro mx-fmt"><div class="mx-segs">' + seg('mix', _t('🎲 Микс')) + seg('fast', _t('⚡ Быстрая')) + seg('own', _t('✏️ Своя')) + '</div><div class="sub">' + (f.preset === 'mix' ? _t('Все жанры вперемешку, финал с двойными очками.') : f.preset === 'fast' ? _t('4 коротких раунда из лёгких жанров.') : _t('Отметь жанры галочками.')) + '</div><div class="lessons mx-list">' + rows + _t('</div><div class="sub">Раундов в игре</div><div class="mx-segs">') + lens + '</div><button class="btn primary" data-go>' + o.cta + '</button></div></div>'));
      scr.querySelector('.iconbtn').onclick = o.back;
      scr.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => { f.preset = b.dataset.p; if (MX_PRESETS[f.preset]) { f.genres = MX_PRESETS[f.preset].genres.slice(); f.n = MX_PRESETS[f.preset].n; } draw(); }));
      scr.querySelectorAll('[data-g]').forEach((b) => (b.onclick = () => {
        const g = b.dataset.g, i = f.genres.indexOf(g);
        if (i >= 0) { if (f.genres.length === 1) return toast(_t('Нужен хотя бы один жанр')); f.genres.splice(i, 1); } else f.genres.push(g);
        f.genres.sort((a, c) => MG_IDS.indexOf(a) - MG_IDS.indexOf(c));
        f.preset = 'own'; draw();
      }));
      scr.querySelectorAll('[data-n]').forEach((b) => (b.onclick = () => { f.n = +b.dataset.n; if (f.preset === 'fast' && f.n !== 4) f.preset = 'own'; if (f.preset === 'mix' && f.n !== 6) f.preset = 'own'; draw(); }));
      scr.querySelector('[data-go]').onclick = () => { S().mixFmt = f; I.save(); cb(f); };
      show(scr);
    };
    draw();
  }

  // ---- игра по плану ----
  // o: {plan, seed, lang, them:{name, r}, onQuit, under() (html живого счёта), live(score, roundsDone)}
  function playMix(o, done) {
    const r = [], N = o.plan.length;
    const quit = (stop) => confirmQuit(_t('Результат не сохранится.'), () => { if (stop) stop(); stopAll(); o.onQuit(); });
    const intro = (ri) => {
      stopAll();
      if (ri >= N) return done(r);
      const R = o.plan[ri], M = MG[R.g], fin = ri === N - 1;
      const my = mixPart(r, N), th = o.them ? mixPart(o.them.r.slice(0, ri), N) : null;
      const last = ri ? _t('Прошлый раунд: +') + r[ri - 1] + (o.them && o.them.r[ri - 1] != null ? ' · ' + esc(o.them.name) + ': +' + o.them.r[ri - 1] : '') : '';
      const scr = sky($('<div class="screen">' + topbar('x', '<div class="ladder-top"><span>' + _t('Раунд ') + (ri + 1) + _t(' из ') + N + '</span><b>⭐ ' + my + '</b></div>') + (o.under ? o.under() : '') + '<div class="arena-intro mx-intro"><div class="mx-big">' + M.e + '</div><div class="title" style="font-size:24px;margin:0">' + esc(M.name) + '</div>' + (fin ? _t('<div class="pill mx-fin">Финал: очки ×2</div>') : '') + '<div class="card facts" style="font-size:15px">' + M.rule + '</div>' + (o.them ? '<div class="card statrow"><div><b>' + my + _t('</b>ты</div><div><b>') + th + '</b>' + esc(o.them.name) + '</div></div>' : '') + (last ? '<div class="sub">' + last + '</div>' : '') + _t('<button class="btn primary">Начать раунд</button></div></div>')));
      scr.querySelector('.iconbtn').onclick = () => quit();
      scr.querySelector('.btn.primary').onclick = () => {
        const ctx = {
          ri, R, seed: o.seed + ':' + ri, lang: o.lang, quit,
          under: o.under || (() => ''),
          top: (rs, extra) => '<div class="ladder-top"><span>' + M.e + ' ' + (ri + 1) + '/' + N + (extra ? ' · ' + extra : '') + '</span><b>⭐ ' + (my + rs * (fin ? 2 : 1)) + '</b></div>',
          live: (rs) => { if (o.live) o.live(my + rs * (fin ? 2 : 1), ri); },
        };
        let ended = false; // раунд заканчивается один раз, даже если кнопку «Дальше» нажали дважды
        MIX_RUN[R.g](ctx, (score) => { if (ended) return; ended = true; r.push(score); if (o.live) o.live(mixPart(r, N), ri + 1); intro(ri + 1); });
      };
      show(scr);
    };
    intro(0);
  }

  // ---- жанры ----
  const clockHtml = (sec) => '<div class="tclock"><i style="animation-duration:' + sec + 's;animation-name:tclock"></i></div>';
  function mxScreen(ctx, rs, extra, sec, body) {
    const scr = sky($('<div class="screen cmp-q">' + topbar('x', ctx.top(rs, extra)) + (sec ? clockHtml(sec) : '') + ctx.under() + '<div class="task">' + body + '<div class="feedback"></div></div></div>'));
    return scr;
  }
  // обычные вопросы через ask(): pts(ok, ms) → очки
  function askSeries(ctx, tasks, sec, pts, done, o) {
    let rs = 0;
    const step = (i) => {
      if (i >= tasks.length) return done(rs);
      ask({ t: tasks[i], top: ctx.top(rs, (i + 1) + '/' + tasks.length), under: ctx.under(), time: sec, onQuit: (stop) => ctx.quit(stop) }, (ok, ms, timeout, scr) => {
        const p = pts(ok, ms, i); rs += p; ctx.live(rs);
        feedback(scr, ok, (ok ? _t('Верно! +') + p : (timeout ? _t('Время вышло. ') : '') + _t('Правильно: <b>') + esc(tasks[i].right) + '</b>') + (o && o.after ? o.after(i) : ''));
        later(() => step(i + 1), ok ? 900 : 1700);
      });
    };
    step(0);
  }
  const keyTasks = (ctx) => withSeed(ctx.seed, () => ctx.R.k.map((k) => taskFor(k)));
  const MIX_RUN = {
    isl(ctx, done) { askSeries(ctx, keyTasks(ctx), QSEC, (ok, ms) => (ok ? 24 + Math.round(9 * Math.max(0, QSEC * 1000 - ms) / (QSEC * 1000)) : 0), done); },
    blitz(ctx, done) {
      const tasks = keyTasks(ctx), end = Date.now() + 30000;
      let rs = 0, right = 0;
      const step = (i) => {
        const left = (end - Date.now()) / 1000;
        if (i >= tasks.length || left <= 0.3 || right >= 10) return done(rs);
        ask({ t: tasks[i], top: ctx.top(rs, '⏱ ' + Math.ceil(left)), under: ctx.under(), time: left, onQuit: (stop) => ctx.quit(stop),
          onTick: (ms, scr) => { const s = scr.querySelector('.ladder-top span'); if (s) s.textContent = MG.blitz.e + ' ⏱ ' + Math.max(0, Math.ceil((end - Date.now()) / 1000)); } }, (ok, ms, timeout, scr) => {
          if (ok) { rs += 10; right++; } ctx.live(rs);
          if (timeout) { feedback(scr, false, _t('Время вышло!')); return later(() => done(rs), 900); }
          feedback(scr, ok, ok ? _t('Верно! +10') : _t('Правильно: <b>') + esc(tasks[i].right) + '</b>');
          later(() => step(i + 1), ok ? 350 : 900);
        });
      };
      step(0);
    },
    quote(ctx, done) {
      const Q = mixData().QUOTES, idx = localIdx(ctx.R, ctx.lang, ctx.seed, ctx.ri);
      const fam = (g) => (g === 'hist' || g === 'phil' ? 'hp' : g);
      const tasks = withSeed(ctx.seed, () => idx.map((i) => {
        const q = Q[i];
        let pool = [...new Set(Q.filter((x) => fam(x.g) === fam(q.g) && x.a !== q.a).map((x) => x.a))];
        if (pool.length < 3) pool = [...new Set(Q.filter((x) => x.a !== q.a).map((x) => x.a))];
        return I.choice('quotes:' + q.a, _t('<div class="sub">Кто сказал или написал?</div>') + '<div class="q-text">' + window.L10N.q[0] + esc(q.q.replace(/[.]$/, '')) + window.L10N.q[1] + '</div>', q.a, I.pick(pool, 3), { why: q.s, sk: I.SK.quote(q) });
      }));
      askSeries(ctx, tasks, QSEC, (ok) => (ok ? 25 : 0), done, { after: (i) => '<br><small>' + esc(Q[idx[i]].s || '') + '</small>' });
    },
    truth(ctx, done) {
      const T = mixData().TRUTH, idx = localIdx(ctx.R, ctx.lang, ctx.seed, ctx.ri), SEC = 12;
      let rs = 0;
      const step = (i) => {
        stopAll();
        if (i >= idx.length) return done(rs);
        const f = T[idx[i]];
        I.seenHit(I.SK.truth(f));
        window.ISL_Q = { item: 'truth:' + f.t.slice(0, 60), kind: 'truth', ans: f.ok ? _t('правда') : _t('выдумка'), why: f.w };
        const scr = mxScreen(ctx, rs, (i + 1) + '/' + idx.length, SEC, '<div class="card q-card tf-card"><div class="sub">' + esc(f.c) + '</div><div class="q-text">' + esc(f.t) + '</div></div><div class="tf-btns"><button class="btn c2"' + (I.TEST && f.ok ? ' data-ok' : '') + _t('>✅ Правда</button><button class="btn c0"') + (I.TEST && !f.ok ? ' data-ok' : '') + _t('>🎭 Выдумка</button></div><div class="tf-out"></div>'));
        scr.querySelector('.iconbtn').onclick = () => ctx.quit();
        let locked = false;
        const btns = scr.querySelectorAll('.tf-btns .btn');
        const answer = (said) => {
          if (locked) return; locked = true; stopAll();
          const ok = said === f.ok;
          if (said != null) btns[said ? 0 : 1].classList.add(ok ? 'good' : 'bad');
          if (!ok) btns[f.ok ? 0 : 1].classList.add('good');
          if (ok) rs += 20; ctx.live(rs);
          const out = scr.querySelector('.tf-out');
          out.innerHTML = '<div class="card tf-why"><b>' + (ok ? _t('✓ Верно! +20') : said == null ? _t('Время вышло.') : '✗') + ' ' + (f.ok ? _t('Это правда.') : _t('Это выдумка.')) + '</b><p>' + esc(f.w) + _t('</p><button class="btn primary">Дальше</button></div>');
          scr.querySelector('.tf-btns').style.display = 'none';
          const ck = scr.querySelector('.tclock'); if (ck) ck.style.visibility = 'hidden';
          out.querySelector('.btn').onclick = () => step(i + 1);
        };
        btns.forEach((b, k) => (b.onclick = () => answer(k === 0)));
        later(() => answer(null), SEC * 1000);
        show(scr);
      };
      step(0);
    },
    riddle(ctx, done) {
      const RD = mixData().RIDDLES, idx = localIdx(ctx.R, ctx.lang, ctx.seed, ctx.ri), SEC = 40;
      let rs = 0;
      const step = (i) => {
        stopAll();
        if (i >= idx.length) return done(rs);
        const r = RD[idx[i]];
        const opts = withSeed(ctx.seed + ':' + i, () => shuffle([r.a].concat(I.pick(RD.filter((x) => x.cat === r.cat && x.a !== r.a).map((x) => x.a), 3))));
        I.seenHit(I.SK.riddle(r));
        window.ISL_Q = { item: 'riddle:' + r.a, kind: 'riddle', ans: r.a, opts, why: r.clues.join(' / ') };
        let shown = 1, locked = false;
        const scr = mxScreen(ctx, rs, (i + 1) + '/' + idx.length, SEC, _t('<div class="card q-card riddle"><div class="sub">Загадка · ') + esc(String(r.cat).toLowerCase()) + _t('</div><div class="clues"></div><button class="btn c3 more">Ещё подсказка</button></div><div class="answers"></div>'));
        scr.querySelector('.iconbtn').onclick = () => ctx.quit();
        const clues = scr.querySelector('.clues'), more = scr.querySelector('.more');
        const draw = () => { while (clues.children.length < shown) { const k = clues.children.length; clues.appendChild($('<p class="clue"><b>' + (k + 1) + '.</b> ' + esc(r.clues[k]) + '</p>')); } if (shown >= Math.min(3, r.clues.length)) more.remove(); };
        draw();
        more.onclick = () => { if (!locked) { shown++; draw(); } };
        const ans = scr.querySelector('.answers');
        const fin = (o) => {
          if (locked) return; locked = true; stopAll();
          const ok = o === r.a, p = ok ? [50, 35, 20][shown - 1] || 20 : 0;
          btns.forEach((b, k) => { if (opts[k] === r.a) b.classList.add('good'); else if (opts[k] === o) b.classList.add('bad'); b.disabled = true; });
          rs += p; ctx.live(rs);
          feedback(scr, ok, ok ? r.e + _t(' Верно! +') + p : (o == null ? _t('Время вышло. ') : '') + _t('Это ') + r.e + ' <b>' + esc(r.a) + '</b>');
          later(() => step(i + 1), ok ? 1100 : 1900);
        };
        const btns = opts.map((o, k) => { const b = $('<button class="btn c' + k + '"' + (I.TEST && o === r.a ? ' data-ok' : '') + '>' + esc(o) + '</button>'); b.onclick = () => fin(o); ans.appendChild(b); return b; });
        later(() => fin(null), SEC * 1000);
        show(scr);
      };
      step(0);
    },
    chrono(ctx, done) {
      const E = mixData().EVENTS, idx = localIdx(ctx.R, ctx.lang, ctx.seed, ctx.ri), SEC = 45;
      const sets = [idx.slice(0, 4), idx.slice(4, 8)].filter((s) => s.length === 4);
      let rs = 0;
      const step = (i) => {
        stopAll();
        if (i >= sets.length) return done(rs);
        const set = sets[i].map((k) => E[k]), order = set.slice().sort((a, b) => a.y - b.y);
        const cards = withSeed(ctx.seed + ':' + i, () => shuffle(set.slice()));
        set.forEach((e) => I.seenHit(I.SK.chrono(e)));
        window.ISL_Q = { item: 'chrono', kind: 'chrono', ans: order.map((e) => e.t + ' — ' + I.yearStr(e.y)).join('; ') };
        const picked = [];
        const scr = mxScreen(ctx, rs, (i + 1) + '/' + sets.length, SEC, _t('<div class="card q-card"><div class="q-text" style="font-size:19px">Нажимай по порядку:<br>от самого древнего к новому</div></div><div class="chrono"></div>'));
        scr.querySelector('.iconbtn').onclick = () => ctx.quit();
        const box = scr.querySelector('.chrono');
        let locked = false;
        const els = cards.map((ev) => {
          const b = $('<button class="cev"' + (I.TEST ? ' data-y="' + ev.y + '"' : '') + '><span class="ce">' + ev.e + '</span><span class="ct">' + esc(ev.t) + '</span><span class="cn"></span></button>');
          b.onclick = () => {
            if (locked) return;
            const k = picked.indexOf(ev);
            if (k >= 0) { if (k === picked.length - 1) { picked.pop(); b.querySelector('.cn').textContent = ''; b.classList.remove('on'); } return; }
            picked.push(ev); b.classList.add('on'); b.querySelector('.cn').textContent = picked.length;
            if (picked.length === 4) later(check, 300);
          };
          box.appendChild(b);
          return b;
        });
        function check() {
          if (locked) return; locked = true; stopAll();
          let right = 0;
          cards.forEach((ev, k) => {
            const ok = picked.indexOf(ev) === order.indexOf(ev);
            if (ok) right++;
            els[k].classList.add(ok ? 'good' : 'bad');
            els[k].querySelector('.cn').innerHTML = (order.indexOf(ev) + 1) + '<small>' + I.yearStr(ev.y) + '</small>';
          });
          const p = right * 10 + (right === 4 ? 10 : 0);
          rs += p; ctx.live(rs);
          feedback(scr, right >= 2, (right === 4 ? _t('Идеально! ') : _t('На своём месте: ') + right + _t(' из 4. ')) + '+' + p);
          const nx = $(_t('<button class="btn primary">Дальше</button>'));
          nx.onclick = () => step(i + 1);
          scr.querySelector('.task').appendChild(nx);
          const ck = scr.querySelector('.tclock'); if (ck) ck.style.visibility = 'hidden';
        }
        later(check, SEC * 1000);
        show(scr);
      };
      step(0);
    },
    year(ctx, done) {
      const E = mixData().EVENTS, idx = localIdx(ctx.R, ctx.lang, ctx.seed, ctx.ri), SEC = 30;
      const ERA = (y) => (y >= 1800 ? { lo: 1750, hi: 2025, tol: 40 } : y >= 1400 ? { lo: 1350, hi: 1850, tol: 120 } : y >= 0 ? { lo: 0, hi: 1500, tol: 300 } : { lo: -3500, hi: 500, tol: 1000 });
      let rs = 0;
      const step = (i) => {
        stopAll();
        if (i >= idx.length) return done(rs);
        const ev = E[idx[i]], Er = ERA(ev.y);
        let v = Math.round((Er.lo + Er.hi) / 2);
        I.seenHit(I.SK.year(ev));
        window.ISL_Q = { item: 'timeline:' + ev.t, kind: 'year', ans: I.yearStr(ev.y) };
        const scr = mxScreen(ctx, rs, (i + 1) + '/' + idx.length, SEC, _t('<div class="card q-card"><div class="sub">В каком году?</div><div class="q-text" style="font-size:20px">') + ev.e + ' ' + esc(ev.t) + '</div></div><div class="card yg"><div class="yg-val"></div><input type="range" min="' + Er.lo + '" max="' + Er.hi + '" step="1" value="' + v + '"' + (I.TEST ? ' data-y="' + ev.y + '"' : '') + '><div class="yg-ends"><span>' + I.yearStr(Er.lo) + '</span><span>' + I.yearStr(Er.hi) + _t('</span></div><div class="yg-steps"><button class="btn c3" data-d="-10">−10</button><button class="btn c3" data-d="-1">−1</button><button class="btn c3" data-d="1">+1</button><button class="btn c3" data-d="10">+10</button></div></div><button class="btn primary yg-go">Ответить</button>'));
        scr.querySelector('.iconbtn').onclick = () => ctx.quit();
        const rng = scr.querySelector('input'), val = scr.querySelector('.yg-val'), go = scr.querySelector('.yg-go');
        const draw = () => (val.textContent = I.yearStr(v));
        rng.oninput = () => { v = +rng.value; draw(); };
        scr.querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => { v = Math.max(Er.lo, Math.min(Er.hi, v + +b.dataset.d)); rng.value = v; draw(); }));
        draw();
        let locked = false;
        const fin = () => {
          if (locked) return; locked = true; stopAll();
          const diff = Math.abs(v - ev.y), p = diff === 0 ? 50 : Math.max(0, Math.round(45 - diff * 45 / Er.tol));
          rs += p; ctx.live(rs);
          feedback(scr, p >= 25, (diff === 0 ? _t('🎯 Точно в год! ') : '') + _t('Правильно: <b>') + I.yearStr(ev.y) + '</b>' + (diff ? _t(', ты ошибся на ') + diff + ' ' + I.plural(diff, _t('год'), _t('года'), _t('лет')) : '') + '. +' + p);
          rng.disabled = true; scr.querySelectorAll('.yg-steps .btn').forEach((b) => (b.disabled = true));
          go.textContent = _t('Дальше'); go.onclick = () => step(i + 1);
          const ck = scr.querySelector('.tclock'); if (ck) ck.style.visibility = 'hidden';
        };
        go.onclick = fin;
        later(fin, SEC * 1000);
        show(scr);
      };
      step(0);
    },
    pairs(ctx, done) {
      const d = MX_PAIR_DECKS[ctx.R.d] || 'capitals', SEC = 45;
      const t = withSeed(ctx.seed, () => (I.T[d].pairs && I.T[d].pairs(ctx.R.x)) || I.T.capitals.pairs(['fr', 'de', 'it', 'es']));
      window.ISL_Q = { item: d + ':pairs', kind: 'pairs', ans: t.pairs.map((p) => p.r).join('; ') };
      const n = t.pairs.length;
      const [L, Rr] = withSeed(ctx.seed + ':o', () => [shuffle(t.pairs.map((_, i) => i)), shuffle(t.pairs.map((_, i) => i))]);
      const scr = mxScreen(ctx, 0, '', SEC, '<div class="card q-card"><div class="q-text">' + esc(t.title) + '</div><div class="sub">' + esc(t.sub) + '</div></div><div class="pairs"></div>');
      scr.querySelector('.iconbtn').onclick = () => ctx.quit();
      const grid = scr.querySelector('.pairs'), t0 = Date.now();
      let sel = null, left = n, errors = 0, locked = false;
      const cells = [];
      for (let i = 0; i < n; i++) {
        const a = $('<button class="pair" data-side="L" data-id="' + L[i] + '">' + t.pairs[L[i]].l + '</button>');
        const b = $('<button class="pair" data-side="R" data-id="' + Rr[i] + '">' + t.pairs[Rr[i]].r + '</button>');
        grid.appendChild(a); grid.appendChild(b); cells.push(a, b);
      }
      const fin = () => {
        if (locked) return; locked = true; stopAll();
        const ms = Date.now() - t0, all = !left;
        const p = Math.round(Math.max(0, 80 - 15 * errors) * (n - left) / n) + (all ? Math.round(20 * Math.max(0, SEC * 1000 - ms) / (SEC * 1000)) : 0);
        ctx.live(p);
        feedback(scr, all, (all ? _t('Все пары найдены! ') : _t('Время вышло. ')) + (errors ? _t('Ошибок: ') + errors + '. ' : '') + '+' + p);
        later(() => done(p), 1600);
      };
      cells.forEach((c) => (c.onclick = () => {
        if (locked || c.classList.contains('done')) return;
        if (!sel || sel.dataset.side === c.dataset.side) { cells.forEach((x) => x.classList.remove('sel')); sel = c; c.classList.add('sel'); return; }
        if (sel.dataset.id === c.dataset.id) { sel.classList.add('done'); c.classList.add('done'); sel.classList.remove('sel'); sel = null; left--; if (!left) fin(); }
        else { errors++; [sel, c].forEach((x) => { x.classList.remove('sel'); x.classList.add('bad'); setTimeout(() => x.classList.remove('bad'), 350); }); sel = null; }
      }));
      later(fin, SEC * 1000);
      show(scr);
    },
    bet(ctx, done) {
      const keys = ctx.R.k, tasks = keyTasks(ctx);
      let rs = 0, right = 0;
      const step = (i) => {
        stopAll();
        if (i >= keys.length) { if (right === keys.length) { rs += 10; toast(_t('Все ставки сыграли! +10')); } ctx.live(rs); return done(rs); }
        const lv = I.keyLv(keys[i]) || 2;
        const scr = mxScreen(ctx, rs, (i + 1) + '/' + keys.length, 0, _t('<div class="card q-card"><div class="sub">Следующая тема</div><div class="q-text">') + esc(deckName(keys[i])) + _t('</div><div class="sub">Сложность: ') + '●'.repeat(lv) + '<span style="opacity:.3">' + '●'.repeat(4 - lv) + '</span> ' + I.LV_NAMES[lv].toLowerCase() + _t('</div></div><div class="sub">Сколько ставишь?</div><div class="answers"><button class="btn c3" data-b="10">Сомневаюсь · 10</button><button class="btn c0" data-b="20">Скорее знаю · 20</button><button class="btn c1" data-b="30">Точно знаю · 30</button></div>'));
        scr.querySelector('.iconbtn').onclick = () => ctx.quit();
        scr.querySelectorAll('[data-b]').forEach((b) => (b.onclick = () => {
          const bet = +b.dataset.b;
          ask({ t: tasks[i], top: ctx.top(rs, _t('ставка ') + bet), under: ctx.under(), time: 20, onQuit: (stop) => ctx.quit(stop) }, (ok, ms, timeout, s2) => {
            rs += ok ? bet : -bet; if (ok) right++; ctx.live(rs);
            feedback(s2, ok, ok ? _t('Верно! +') + bet : (timeout ? _t('Время вышло. ') : '') + _t('Правильно: <b>') + esc(tasks[i].right) + '</b>. −' + bet);
            later(() => step(i + 1), ok ? 1000 : 1800);
          });
        }));
        show(scr);
      };
      step(0);
    },
    board(ctx, done) {
      const keys = ctx.R.k, tasks = keyTasks(ctx), PR = [10, 20, 30], PICKS = 3;
      const decks = [0, 1, 2].map((r) => (keys[r * 3] || '').split(':')[0]);
      const st = {};
      let rs = 0, right = 0, taken = 0;
      const screen = () => {
        stopAll();
        if (taken >= PICKS) { if (right === PICKS) { rs += 10; toast(_t('Все три верно! +10')); } ctx.live(rs); return done(rs); }
        const cells = decks.map((d, r) => '<div class="cmp-brow"><span>' + esc((I.ISL[d] && I.ISL[d].name) || deckName(keys[r * 3])) + '</span>' + PR.map((p, c) => { const s = st[r * 3 + c]; return '<button class="cmp-cell ' + (s || '') + '" data-c="' + (r * 3 + c) + '"' + (s ? ' disabled' : '') + '>' + (s === 'ok' ? '✓' : s === 'no' ? '✗' : p) + '</button>'; }).join('') + '</div>').join('');
        const scr = mxScreen(ctx, rs, _t('выбор ') + (taken + 1) + '/' + PICKS, 0, '<div class="card cmp-board">' + cells + _t('</div><div class="sub">Выбери тему и цену</div>'));
        scr.querySelector('.iconbtn').onclick = () => ctx.quit();
        scr.querySelectorAll('.cmp-cell:not([disabled])').forEach((b) => (b.onclick = () => {
          const ci = +b.dataset.c, price = PR[ci % 3], t = tasks[ci];
          ask({ t, top: ctx.top(rs, price), under: ctx.under(), time: 20, onQuit: (stop) => ctx.quit(stop) }, (ok, ms, timeout, s2) => {
            st[ci] = ok ? 'ok' : 'no'; taken++; rs += ok ? price : -price; if (ok) right++; ctx.live(rs);
            feedback(s2, ok, ok ? _t('Верно! +') + price : (timeout ? _t('Время вышло. ') : '') + _t('Правильно: <b>') + esc(t.right) + '</b>. −' + price);
            later(screen, ok ? 1000 : 1800);
          });
        }));
        show(scr);
      };
      screen();
    },
  };

  // ---- дуэль по ссылке со смешанными раундами ----
  function startMixDuel(name, fmt) {
    const seed = randSeed(), plan = buildPlan(fmt, seed);
    playMix({ plan, seed, lang: LANG, onQuit: renderLinkIntro }, (r) => {
      const p = { v: 1, id: randSeed(), k: [], s: seed, mix: { plan, lang: LANG }, a: { n: name, r, L: I.leagueTier() } };
      const rec = rememberDuel(p); rec.mine = 'a'; I.save();
      reward(Math.round(mixTotal(r) / 8));
      sendDuel(p, true);
    });
  }
  function mixResult(p, mine, justPlayed) {
    stopAll();
    const me = mine === 'a' ? p.a : p.b, them = mine === 'a' ? p.b : p.a;
    const ms = mixTotal(me.r), ts = mixTotal(them.r), win = ms > ts, tie = ms === ts;
    const N = p.mix.plan.length;
    let wins = 0, losses = 0;
    const rows = p.mix.plan.map((R, i) => { const a = me.r[i], b = them.r[i]; if (a > b) wins++; else if (b > a) losses++; return '<div class="cmp-row"><span class="cmp-qt">' + (i + 1) + '. ' + MG[R.g].e + ' ' + esc(MG[R.g].name) + (i === N - 1 ? '<small>' + _t('финал ×2') + '</small>' : '') + '</span><b class="' + (a >= b ? 'ok' : 'no') + '">' + a + '</b><b class="' + (b >= a ? 'ok' : 'no') + '">' + b + '</b></div>'; }).join('');
    let xp = 0;
    if (justPlayed) {
      const rec = links().find((x) => x.id === p.id);
      if (rec && !rec.paid) { rec.paid = 1; xp = win ? 60 : tie ? 30 : 15; if (win) S().linkWins = (S().linkWins || 0) + 1; I.save(); }
    }
    const scr = sky($('<div class="screen">' + topbar('<', titleBar(win ? _t('🏆 Победа!') : tie ? _t('🤝 Ничья') : _t('Поражение'))) + '<div class="arena-intro"><div class="card statrow"><div><b>' + ms + _t('</b>ты</div><div><b>') + ts + '</b>' + esc(them.n) + '</div>' + (xp ? '<div><b>+' + xp + _t('</b>опыта</div>') : '') + '</div><div class="sub">' + _t('Раунды: ') + wins + ' : ' + losses + _t('</div><div class="card cmp-table"><div class="cmp-row head"><span class="cmp-qt"></span><b>Ты</b><b>') + esc(them.n.slice(0, 8)) + '</b></div>' + rows + '</div>' + (justPlayed ? _t('<button class="btn primary" data-reply>Отправить ответ ') + esc(them.n) + '</button>' : appBtn(p)) + _t('<button class="btn c2" data-new>Новый вызов</button><button class="btn" data-home>К соревнованиям</button></div></div>')));
    scr.querySelector('.iconbtn').onclick = justPlayed ? () => I.maybeInterstitial(hub) : hub;
    const rp = scr.querySelector('[data-reply]'); if (rp) rp.onclick = () => sendDuel(p);
    scr.querySelector('[data-new]').onclick = renderLinkIntro;
    scr.querySelector('[data-home]').onclick = () => I.maybeInterstitial(hub);
    show(scr);
    if (xp) reward(xp);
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
  window.Compete = { hub, boot, openLink, kit: { ask, pickKeys, taskFor, feedback, topbar, titleBar, reward, stopAll, later, confirmQuit, modal }, _test: { mixData, pickKeys, taskFor, withSeed, b64e, b64d, parseLink, qotdSet, rScore, QOTD_DIFFS, DUEL_DIFFS, BET_DIFFS, MG, buildPlan, packPlan, unpackPlan, packDuel, unpackDuel, playMix, mixTotal, renderFormat, openDuel, duelUrl } };
})();
