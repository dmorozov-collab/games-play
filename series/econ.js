// Series economy (Choices-style), fully on the device: tickets for episodes, crystals for premium choices, VIP.
// Ads and purchases are stubs here; in the Unity app they go to the ad network and the store.
'use strict';
// Inside the store app (Unity shell, page opened from a local file) stories come from the static content host.
const CONTENT_BASE = location.protocol === 'file:' ? 'https://dmorozov-collab.github.io/games-play/series/' : '';
// Android WebView's fetch() refuses file:// URLs; local files (catalog.json) are read with XHR instead.
if (location.protocol === 'file:') {
  const nativeFetch = window.fetch.bind(window);
  window.fetch = (url, opts) => {
    const abs = new URL(String(url), location.href);
    if (abs.protocol !== 'file:') return nativeFetch(url, opts);
    return new Promise((res, rej) => {
      const x = new XMLHttpRequest();
      x.open('GET', abs.href); x.responseType = 'blob';
      x.onload = () => (x.status === 0 || x.status === 200) && x.response ? res(new Response(x.response, { status: 200 })) : rej(new TypeError('Failed to load ' + abs.href));
      x.onerror = () => rej(new TypeError('Failed to load ' + abs.href));
      x.send();
    });
  };
}

// Bridge to the native shell (Unity + WebView): ads and store purchases. Absent in the browser -> stubs below.
const Native = (() => {
  const pend = {}; let n = 0;
  window.NativeDone = (id, result) => { const f = pend[id]; delete pend[id]; if (f) f(result); };
  return {
    has: () => typeof window.Unity !== 'undefined' && typeof window.Unity.call === 'function',
    call(cmd, args = {}) { return new Promise(res => { const id = 'r' + (++n); pend[id] = res; window.Unity.call(JSON.stringify({ id, cmd, ...args })); }); },
  };
})();

const SM = t => t[I18N.lang] || t.en;
const NOAD = { ru: ['Реклама не загрузилась', 'Попробуй ещё раз чуть позже.'], en: ['No ad available', 'Please try again a little later.'], es: ['No hay anuncios disponibles', 'Inténtalo de nuevo más tarde.'], pt: ['Nenhum anúncio disponível', 'Tente novamente mais tarde.'], fr: ['Aucune publicité disponible', 'Réessaie un peu plus tard.'], de: ['Keine Werbung verfügbar', 'Versuche es später noch einmal.'] };
const NOREST = { ru: 'Активных подписок не найдено.', en: 'No active subscription found.', es: 'No se encontró ninguna suscripción activa.', pt: 'Nenhuma assinatura ativa encontrada.', fr: 'Aucun abonnement actif trouvé.', de: 'Kein aktives Abo gefunden.' };
const Econ = (() => {
  const KEY = 'series:econ', MAX_T = 3, REGEN_MS = 2 * 3600e3, AD_CRYSTALS = 3, ADS_PER_DAY = 5, EP_REWARD = 2,
    DAILY_GIFT = 5, PREMIUM_PRICE = 20, SKIP_PRICE = 10, START = { t: MAX_T, c: 30 };
  const today = () => new Date().toISOString().slice(0, 10);
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (!s) s = { t: START.t, tAt: Date.now(), c: START.c, vip: 0, adDay: '', adN: 0, gift: '', done: {}, bought: {} };
  const subs = [];
  // Launch parameters from the native shell: returning=1 (old Series player found on the device), vip=<expiry ms>
  const qp = new URLSearchParams(location.search);
  // ads=0: build without an ad network (RuStore): hide every "watch an ad" button. The shell passes it on the
  // first page load; later pages keep it from localStorage.
  if (qp.has('returning')) localStorage.setItem('series:noads', qp.get('ads') === '0' ? '1' : '');
  if (localStorage.getItem('series:noads') === '1') {
    const st = document.createElement('style'); st.textContent = '.ad,.pk:has(#adc){display:none!important}';
    (document.head || document.documentElement).appendChild(st);
  }
  if (qp.get('vip')) s.vip = Math.max(s.vip, +qp.get('vip') || 0);
  if (qp.get('returning') === '1' && !s.comp) { s.comp = 1; s.vip = Math.max(Date.now(), s.vip) + 30 * 864e5; s.c += 500; s.compNew = 1; }
  localStorage.setItem(KEY, JSON.stringify(s));
  function save() { localStorage.setItem(KEY, JSON.stringify(s)); subs.forEach(f => f()); }
  function regen() {
    if (s.t >= MAX_T) { s.tAt = Date.now(); return; }
    const n = Math.floor((Date.now() - s.tAt) / REGEN_MS);
    if (n > 0) { s.t = Math.min(MAX_T, s.t + n); s.tAt += n * REGEN_MS; if (s.t >= MAX_T) s.tAt = Date.now(); localStorage.setItem(KEY, JSON.stringify(s)); }
  }
  const vip = () => s.vip > Date.now();
  const E = {
    MAX_T, PREMIUM_PRICE, EP_REWARD, AD_CRYSTALS, SKIP_PRICE,
    onChange(f) { subs.push(f); },
    vip,
    tickets() { regen(); return s.t; },
    crystals() { return s.c; },
    nextTicketMs() { regen(); return s.t >= MAX_T ? 0 : Math.max(0, s.tAt + REGEN_MS - Date.now()); },
    // the first episode of every story is free, so a new player can always start reading
    isFree(ep) { return ep === 0 || vip(); },
    canRead(ep) { return E.isFree(ep) || E.tickets() > 0; },
    spendRead(ep) {
      if (E.isFree(ep)) return true;
      regen(); if (s.t <= 0) return false;
      if (s.t >= MAX_T) s.tAt = Date.now();
      s.t--; save(); return true;
    },
    addTickets(n) { regen(); s.t += n; save(); },
    canSpend(n) { return s.c >= n; },
    spend(n) { if (s.c < n) return false; s.c -= n; save(); return true; },
    add(n) { s.c += n; save(); },
    premiumOwned(key) { return !!s.bought[key]; },
    buyPremium(key, price) { if (s.bought[key]) return true; if (!E.spend(price)) return false; s.bought[key] = 1; save(); return true; },
    // reward once per episode
    episodeDone(story, ep) { const k = story + ':' + ep; if (s.done[k]) return 0; s.done[k] = 1; s.c += EP_REWARD; save(); return EP_REWARD; },
    adsLeft() { if (s.adDay !== today()) { s.adDay = today(); s.adN = 0; } return ADS_PER_DAY - s.adN; },
    useAd() { E.adsLeft(); s.adN++; save(); },
    giftReady() { return s.gift !== today(); },
    takeGift() { if (!E.giftReady()) return 0; s.gift = today(); s.c += DAILY_GIFT; save(); return DAILY_GIFT; },
    // one-time gift for players of the old Series, shown once on the home screen
    takeCompNotice() { if (!s.compNew) return false; s.compNew = 0; save(); return true; },
    setVip(days) { s.vip = Math.max(Date.now(), s.vip) + days * 864e5; save(); },
    reset() { localStorage.removeItem(KEY); location.reload(); },
  };
  return E;
})();

// ---- shared UI bits: HUD, modal, ad and purchase stubs ----
const UI = (() => {
  const css = `
  .hud{display:flex;gap:6px}.hud .pill{border:0;background:rgba(0,0,0,.45);color:#fff;border-radius:14px;padding:6px 10px;font:700 13px -apple-system,system-ui,sans-serif;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
  .mdl{position:fixed;inset:0;z-index:100;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:22px}
  .mdl .box{width:100%;max-width:340px;background:#1f1a2b;color:#fff;border-radius:22px;padding:22px 18px;text-align:center;font:15px/1.4 -apple-system,system-ui,sans-serif}
  .mdl h3{margin:0 0 8px;font-size:20px}.mdl p{margin:0 0 14px;opacity:.75}
  .mdl button{display:block;width:100%;border:0;border-radius:14px;padding:13px;margin-top:9px;font:800 16px -apple-system,system-ui,sans-serif;background:#ff5c8a;color:#fff}
  .mdl button.sec{background:rgba(255,255,255,.12)}.mdl button.vip{background:linear-gradient(135deg,#7b3cff,#ff5c8a)}.mdl button.ad{background:#2e8b57}
  .adstub{position:fixed;inset:0;z-index:200;background:#000;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;font:16px -apple-system,system-ui,sans-serif}
  .adstub b{font-size:22px}.adstub small{opacity:.5}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const fmt = ms => { const m = Math.ceil(ms / 60000); return m >= 60 ? L('{0} ч {1} мин', Math.floor(m / 60), m % 60) : L('{0} мин', m); };
  // live countdown h:mm:ss for the episode wait timer
  const clock = ms => { const t = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(t / 3600)}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
  function liveTimer(el) { const tick = () => { if (!document.body.contains(el)) return clearInterval(iv); el.textContent = clock(Econ.nextTicketMs()); }; const iv = setInterval(tick, 1000); tick(); }
  // skip the wait: spend crystals for a ticket right now
  async function skipWithCrystals() {
    if (!Econ.canSpend(Econ.SKIP_PRICE) && !(await noCrystals(Econ.SKIP_PRICE))) return false;
    if (!Econ.spend(Econ.SKIP_PRICE)) return false; Econ.addTickets(1); return true;
  }
  function hud(el, onTap) {
    const draw = () => {
      const t = Econ.vip() ? '∞' : (Econ.tickets() >= Econ.MAX_T ? `${Econ.tickets()}` : `${Econ.tickets()}/${Econ.MAX_T}`);
      el.innerHTML = `<div class="hud"><button class="pill" data-k="t">🎫 ${t}</button><button class="pill" data-k="c">💎 ${Econ.crystals()}</button></div>`;
      el.querySelectorAll('button').forEach(b => b.onclick = ev => { ev.stopPropagation(); onTap ? onTap(b.dataset.k) : (location.href = 'index.html#shop'); });
    };
    draw(); Econ.onChange(draw); setInterval(draw, 30000);
  }
  function modal(title, text, buttons) {
    return new Promise(res => {
      const m = document.createElement('div'); m.className = 'mdl';
      m.innerHTML = `<div class="box"><h3>${title}</h3>${text ? `<p>${text}</p>` : ''}</div>`;
      for (const [label, cls, val] of buttons) {
        const b = document.createElement('button'); b.textContent = label; if (cls) b.className = cls;
        b.onclick = ev => { ev.stopPropagation(); m.remove(); res(val); }; m.firstChild.appendChild(b);
      }
      m.onclick = ev => ev.stopPropagation();
      document.body.appendChild(m);
    });
  }
  // Placeholder for the real ad SDK: a black screen with a countdown.
  function showAd(rewarded) {
    if (Native.has()) return Native.call('ad', { rewarded: !!rewarded }).then(r => r === true || r === 'true' || !rewarded);
    return new Promise(res => {
      const a = document.createElement('div'); a.className = 'adstub'; let n = rewarded ? 5 : 3;
      a.innerHTML = `<b>${L('Реклама')}</b><div id="adn">${n}</div><small>${L('заглушка: здесь будет ролик рекламной сети')}</small>`;
      a.onclick = ev => ev.stopPropagation();
      document.body.appendChild(a);
      const iv = setInterval(() => { n--; a.querySelector('#adn').textContent = n; if (n <= 0) { clearInterval(iv); a.remove(); res(true); } }, 1000);
    });
  }
  async function watched() { if (await showAd(true)) return true; await modal(...SM(NOAD), [[L('Ок'), 'sec']]); return false; }
  async function rewardTicket() { if (!await watched()) return false; Econ.addTickets(1); return true; }
  async function rewardCrystals() { if (Econ.adsLeft() <= 0) { await modal(L('На сегодня всё'), L('Бесплатные кристаллы за рекламу снова будут завтра.'), [[L('Ок'), 'sec']]); return false; } if (!await watched()) return false; Econ.useAd(); Econ.add(Econ.AD_CRYSTALS); return true; }
  // Placeholder for App Store / Google Play purchase.
  async function buy(product) {
    if (Native.has()) {
      const r = await Native.call('buy', { product: product.id });
      if (r === 'unavailable') { await modal(L('Покупки недоступны'), L('Магазин приложений сейчас недоступен. Проверь интернет и аккаунт магазина и попробуй ещё раз.'), [[L('Ок'), 'sec']]); return false; }
      if (r !== true && r !== 'true') return false;
    } else {
    const ok = await modal(L('Тестовая покупка'), L('{0} за {1}. Это заглушка: деньги не списываются.', product.title, product.price), [[L('Купить'), '', true], [L('Отмена'), 'sec', false]]);
    if (!ok) return false;
    }
    if (product.crystals) Econ.add(product.crystals);
    if (product.tickets) Econ.addTickets(product.tickets);
    if (product.vipDays) Econ.setVip(product.vipDays);
    return true;
  }
  async function noTickets() {
    const ms = Econ.nextTicketMs();
    const first = !localStorage.getItem('series:tip:tk'); localStorage.setItem('series:tip:tk', '1');
    const intro = first ? `<div style="margin-bottom:10px;opacity:.85">${L('Каждый новый эпизод открывается за 🎫 билет. Билеты восстанавливаются сами, а ещё их дают за рекламу и за ежедневную награду.')}</div>` : '';
    const p = modal(L('Эпизод откроется через'), `${intro}<b class="tk-timer" style="font-size:30px;color:#ffcf3b;opacity:1">${clock(ms)}</b><br>${L('или открой прямо сейчас:')}`,
      [['▶ ' + L('Реклама: открыть сейчас'), 'ad', 'ad'], [`💎 ${Econ.SKIP_PRICE}: ${L('открыть сейчас')}`, '', 'cr'], [L('VIP: читать без ограничений'), 'vip', 'vip'], [L('Подождать'), 'sec', null]]);
    const te = document.querySelector('.mdl .tk-timer'); if (te) liveTimer(te);
    const r = await p;
    if (r === 'ad') return rewardTicket();
    if (r === 'cr') return skipWithCrystals();
    if (r === 'vip') location.href = 'index.html#shop';
    return false;
  }
  async function noCrystals(need) {
    const r = await modal(L('Не хватает кристаллов'), L('Нужно 💎 {0}, у тебя 💎 {1}.', need, Econ.crystals()),
      [[`▶ ${L('Реклама')}: +${Econ.AD_CRYSTALS} 💎`, 'ad', 'ad'], [L('В магазин'), '', 'shop'], [L('Выбрать другой вариант'), 'sec', null]]);
    if (r === 'ad') return rewardCrystals();
    if (r === 'shop') location.href = 'index.html#shop';
    return false;
  }
  return { hud, modal, showAd, rewardTicket, rewardCrystals, buy, noTickets, noCrystals, fmt, clock, liveTimer, skipWithCrystals };
})();

// Reading progress per story (episodes finished), shared by the catalog and the reader.
const Prog = {
  get(id) { return +(localStorage.getItem('series:prog:' + id) || 0); },
  set(id, n) { localStorage.setItem('series:prog:' + id, String(Math.max(n, Prog.get(id)))); },
  save(id) { try { return JSON.parse(localStorage.getItem('series:' + id)); } catch (e) { return null; } },
};

// Favourites and episode likes: kept on the device (no server needed).
const Social = (() => {
  const K = 'series:social';
  let s; try { s = JSON.parse(localStorage.getItem(K)); } catch (e) {}
  s = s || { fav: {}, likes: {} };
  const save = () => localStorage.setItem(K, JSON.stringify(s));
  return {
    isFav: id => !!s.fav[id],
    toggleFav(id) { if (s.fav[id]) delete s.fav[id]; else s.fav[id] = Date.now(); save(); return !!s.fav[id]; },
    favs: () => Object.keys(s.fav).sort((a, b) => s.fav[b] - s.fav[a]),
    like: (story, ep) => s.likes[story + ':' + ep] || 0,
    setLike(story, ep, v) { const k = story + ':' + ep; if (s.likes[k] === v) delete s.likes[k]; else s.likes[k] = v; save(); return s.likes[k] || 0; },
  };
})();
