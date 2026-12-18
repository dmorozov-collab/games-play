/* Острова знаний — web prototype (iteration 1).
   Offline, no server. Progress in localStorage. Data: data/*.json. */
(function () {
  'use strict';

  // Art: local copies first (art/*.webp), remote fallback while assets live in Higgsfield.
  const REMOTE = 'https://d2ol7oe51mr4n9.cloudfront.net/user_3MltbGSERLLEunCBA7QS1ZOxugl/';
  const ART_REMOTE = {
    map: REMOTE + 'f14aac6e-805a-41a0-9c62-6435c807459d.webp',
    sky: REMOTE + 'be4b4a4b-7a6c-4dff-86bd-86250aae8bd0.webp',
    owl: REMOTE + '4a721e32-b2f8-4725-a444-e8e7b91cb2d2.webp',
  };
  const ART = {};
  const LOCAL_ART = !!window.ISLANDS_NATIVE; // iOS shell bundles art/*.webp next to index.html

  // Island hotspots, in percent of the 9:16 map art.
  const ISLANDS = [
    { id: 'space',    name: 'Космос',            x: 33, y: 18, unlock: 6, soon: true },
    { id: 'capitals', name: 'Столицы',           x: 68, y: 34, unlock: 2 },
    { id: 'flags',    name: 'Флаги',             x: 34, y: 50, unlock: 1 },
    { id: 'animals',  name: 'Животные',          x: 68, y: 67, unlock: 4, soon: true },
    { id: 'review',   name: 'Повторение',        x: 42, y: 80, unlock: 1, review: true },
  ];

  const XP_CORRECT = 10, XP_COMBO = 5, XP_LESSON = 20;
  const SRS_DAYS = [1, 3, 7, 14, 30];
  const DAY = 86400000;
  const KEY = 'islands.v1';
  const TEST = /test/.test(location.hash);

  let COUNTRIES = {}, LIST = [], LESSONS = {};
  let state = load();
  const app = document.getElementById('app');

  // ---------- storage ----------
  function load() {
    try { return Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || '{}')); }
    catch (e) { return fresh(); }
  }
  function fresh() { return { xp: 0, stars: {}, srs: {}, seenTips: {}, lessonsDone: 0 }; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  function level(xp) { let l = 1, need = 100; while (xp >= need) { xp -= need; l++; need = 100 + (l - 1) * 50; } return { l, cur: xp, need }; }

  // ---------- helpers ----------
  const $ = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a, n) => shuffle(a).slice(0, n);
  const flag = (id) => 'flags/' + id + '.svg';
  const nm = (id) => COUNTRIES[id].name.ru;
  const cap = (id) => COUNTRIES[id].capital.ru;
  function starsHtml(n) { let s = ''; for (let i = 0; i < 3; i++) s += i < n ? '★' : '<span class="off">★</span>'; return s; }
  function toast(msg, ms) { const t = $('<div class="toast">' + esc(msg) + '</div>'); app.appendChild(t); setTimeout(() => t.remove(), ms || 1400); }

  function preload(url) { return new Promise((res) => { const i = new Image(); i.onload = () => res(true); i.onerror = () => res(false); i.src = url; }); }
  async function resolveArt() {
    for (const k of Object.keys(ART_REMOTE)) ART[k] = LOCAL_ART ? 'art/' + k + '.webp' : ART_REMOTE[k];
    await Promise.all(Object.values(ART).map(preload));
    app.style.backgroundImage = 'url(' + ART.sky + ')';
  }

  // distractors: same region & tier first, then anything
  function distractors(id, n, filter) {
    const c = COUNTRIES[id];
    const ok = (x) => x.id !== id && (!filter || filter(x));
    let pool = LIST.filter((x) => ok(x) && x.region === c.region && Math.abs(x.tier - c.tier) <= 1);
    if (pool.length < n) pool = pool.concat(LIST.filter((x) => ok(x) && !pool.includes(x)));
    return pick(pool, n).map((x) => x.id);
  }

  // ---------- map ----------
  function renderMap() {
    const lv = level(state.xp);
    app.innerHTML = '';
    const map = $('<div class="map"><div class="map-inner"></div></div>');
    const inner = map.firstChild;
    inner.style.backgroundImage = 'url(' + ART.map + ')';
    ISLANDS.forEach((isl) => {
      const open = !isl.soon && lv.l >= isl.unlock;
      let label = esc(isl.name);
      if (isl.review) { const due = dueReview().length; label += due ? ' <small>' + due + '</small>' : ''; }
      else if (isl.soon) label = '☁ ' + label + ' <small>скоро</small>';
      else if (!open) label = '🔒 ' + label + ' <small>ур. ' + isl.unlock + '</small>';
      else label += ' <small>' + islandStars(isl.id) + '★</small>';
      const b = $('<button class="hotspot ' + (open ? 'open' : 'locked') + '" style="left:' + isl.x + '%;top:' + isl.y + '%"><span class="hit"></span><span class="label">' + label + '</span></button>');
      b.onclick = () => {
        if (isl.soon) return toast('Этот остров откроется в следующих обновлениях');
        if (!open) return toast('Откроется на уровне ' + isl.unlock);
        if (isl.review) return startReview();
        renderIsland(isl);
      };
      inner.appendChild(b);
    });
    app.appendChild(map);
    app.appendChild(hud());
    const tip = nextTip();
    if (tip) {
      const t = $('<div class="owl-tip"><img alt="" src="' + ART.owl + '"><div class="bubble">' + esc(tip) + '</div></div>');
      app.appendChild(t);
    }
  }

  function hud() {
    const lv = level(state.xp);
    return $('<div class="hud"><div class="pill" style="flex:1"><span class="lvl">' + lv.l + '</span><div class="xpbar"><i style="width:' + Math.round(100 * lv.cur / lv.need) + '%"></i></div><span>' + lv.cur + '/' + lv.need + '</span></div><div class="pill">★ ' + totalStars() + '</div></div>');
  }

  function nextTip() {
    const lv = level(state.xp).l;
    if (!state.lessonsDone) return 'Привет! Я Филя. Начнём с острова «Флаги»: нажми на него!';
    if (dueReview().length) return 'На острове «Повторение» тебя ждут ' + dueReview().length + ' слов. Повторять полезно!';
    if (lv < 2) return 'Ещё немного, и откроется остров «Столицы» (уровень 2).';
    return null;
  }

  function islandStars(id) { return (LESSONS[id] || []).reduce((s, _, i) => s + (state.stars[id + ':' + i] || 0), 0); }
  function totalStars() { return Object.values(state.stars).reduce((a, b) => a + b, 0); }

  // ---------- island ----------
  function renderIsland(isl) {
    const lessons = LESSONS[isl.id];
    const scr = $('<div class="screen"><div class="topbar"><button class="iconbtn">‹</button><div class="title" style="flex:1;margin:0">' + esc(isl.name) + '</div><div class="pill">★ ' + islandStars(isl.id) + '/' + lessons.length * 3 + '</div></div><div class="lessons"></div></div>');
    scr.style.backgroundImage = 'url(' + ART.sky + ')';
    scr.querySelector('.iconbtn').onclick = renderMap;
    const list = scr.querySelector('.lessons');
    let firstOpen = null;
    lessons.forEach((les, i) => {
      const done = state.stars[isl.id + ':' + i] || 0;
      const unlocked = i === 0 || (state.stars[isl.id + ':' + (i - 1)] || 0) > 0;
      const flags = les.countries.map((c) => '<img alt="" src="' + flag(c) + '">').join('');
      const row = $('<button class="lesson-row ' + (unlocked ? '' : 'locked') + '"><span class="num">' + (unlocked ? i + 1 : '🔒') + '</span><span class="flags">' + flags + '</span><span class="stars">' + starsHtml(done) + '</span></button>');
      if (unlocked) { row.onclick = () => startLesson(isl, i); if (!done && firstOpen === null) firstOpen = row; }
      list.appendChild(row);
    });
    app.innerHTML = '';
    app.appendChild(scr);
    if (firstOpen) firstOpen.scrollIntoView({ block: 'center' });
  }

  // ---------- lesson flow ----------
  function startLesson(isl, idx) {
    const ids = LESSONS[isl.id][idx].countries;
    const mode = isl.id === 'capitals' ? 'cap' : 'flag';
    const isReplay = (state.stars[isl.id + ':' + idx] || 0) > 0;
    const run = { isl, idx, ids, mode, tasks: buildTasks(ids, mode), pos: 0, firstTry: 0, total: 0, combo: 0, xp: 0, mistakes: new Set(), hints: 1 };
    if (isReplay) renderTask(run); else renderLearn(run, 0);
  }

  function renderLearn(run, i) {
    const id = run.ids[i];
    const c = COUNTRIES[id];
    const lines = run.mode === 'cap'
      ? ['Столица страны <b>' + esc(nm(id)) + '</b> — <b>' + esc(cap(id)) + '</b>.', 'Часть света: ' + esc(c.regionName.ru) + '.']
      : ['Это флаг страны <b>' + esc(nm(id)) + '</b>.', 'Часть света: ' + esc(c.regionName.ru) + '.' + (cap(id) ? ' Столица: ' + esc(cap(id)) + '.' : '')];
    const dots = run.ids.map((_, k) => '<i class="' + (k === i ? 'on' : '') + '"></i>').join('');
    const scr = $('<div class="screen"><div class="topbar"><button class="iconbtn">✕</button><div class="sub" style="flex:1">Узнай · ' + (i + 1) + ' из ' + run.ids.length + '</div></div><div class="learn"><div class="card"><img class="big-flag" alt="" src="' + flag(id) + '"><div class="title">' + esc(run.mode === 'cap' ? cap(id) : nm(id)) + '</div><div class="facts">' + lines.map((l) => '<p style="margin:6px 0">' + l + '</p>').join('') + '</div></div><div class="dots">' + dots + '</div></div><button class="btn primary">' + (i + 1 < run.ids.length ? 'Дальше' : 'Проверим себя!') + '</button></div>');
    scr.style.backgroundImage = 'url(' + ART.sky + ')';
    scr.querySelector('.iconbtn').onclick = () => renderIsland(run.isl);
    scr.querySelector('.btn').onclick = () => (i + 1 < run.ids.length ? renderLearn(run, i + 1) : renderTask(run));
    app.innerHTML = '';
    app.appendChild(scr);
  }

  function buildTasks(ids, mode) {
    const T = [];
    const o = shuffle(ids);
    if (mode === 'flag') {
      o.forEach((id) => T.push({ type: 'flag2name', id }));
      pick(ids, 2).forEach((id) => T.push({ type: 'name2flag', id }));
      pick(ids, 2).forEach((id) => T.push({ type: 'tf', id, truth: Math.random() < 0.5 }));
      T.push({ type: 'pairs', ids: pick(ids, 4) });
    } else {
      o.forEach((id) => T.push({ type: 'country2cap', id }));
      pick(ids, 2).forEach((id) => T.push({ type: 'cap2country', id }));
      pick(ids, 2).forEach((id) => T.push({ type: 'tf', id, truth: Math.random() < 0.5 }));
      T.push({ type: 'pairs', ids: pick(ids, 4) });
    }
    // keep the first task simple, shuffle the rest
    const first = T.shift();
    return [first].concat(shuffle(T));
  }

  function taskScreen(run, inner) {
    const pct = Math.round(100 * run.pos / run.tasks.length);
    const scr = $('<div class="screen"><div class="topbar"><button class="iconbtn">✕</button><div class="progress"><i style="width:' + pct + '%"></i></div></div><div class="task"></div><div class="feedback"></div></div>');
    scr.style.backgroundImage = 'url(' + ART.sky + ')';
    scr.querySelector('.iconbtn').onclick = () => { if (confirmLeave()) renderIsland(run.isl); };
    const task = scr.querySelector('.task');
    task.appendChild(inner);
    const ans = task.querySelector('.answers,.flaggrid,.tf,.pairs');
    if (ans) { const o = $('<img class="owl-mid" alt="" src="' + ART.owl + '">'); ans.parentNode.insertBefore(o, ans); }
    app.innerHTML = '';
    app.appendChild(scr);
    return scr;
  }
  function confirmLeave() { return true; }

  function renderTask(run) {
    if (run.pos >= run.tasks.length) return finish(run);
    const t = run.tasks[run.pos];
    ({ flag2name: tChoice, country2cap: tChoice, cap2country: tChoice, name2flag: tFlagGrid, tf: tTrueFalse, pairs: tPairs })[t.type](run, t);
  }

  function answered(run, t, correct, id, scr) {
    if (!t.retry) run.total++;
    if (correct) {
      if (!t.retry && !t.missed) { run.firstTry++; run.combo++; run.xp += XP_CORRECT + (run.combo >= 3 ? XP_COMBO : 0); }
      if (!t.retry && run.review) srsHit(id, true);
    } else {
      run.combo = 0;
      t.missed = true;
      if (id) { run.mistakes.add(id); srsHit(id, false); }
    }
    const fb = scr.querySelector('.feedback');
    if (correct) {
      fb.className = 'feedback show ok';
      fb.textContent = run.combo >= 3 ? 'Верно! Серия ' + run.combo + ' 🔥' : pick(['Верно!', 'Отлично!', 'Так держать!', 'Супер!'], 1)[0];
      setTimeout(() => { run.pos++; renderTask(run); }, 750);
    } else {
      fb.className = 'feedback show no';
      fb.innerHTML = 'Правильно: <b>' + esc(rightText(t)) + '</b>. Вернёмся к этому в конце урока.';
      // re-queue the same question at the end (Lingualeo-style)
      run.tasks.push(Object.assign({}, t, { retry: true, missed: false }));
      setTimeout(() => { run.pos++; renderTask(run); }, 1700);
    }
  }
  function rightText(t) {
    if (t.type === 'flag2name' || t.type === 'name2flag' || t.type === 'cap2country') return nm(t.id);
    if (t.type === 'country2cap') return cap(t.id);
    if (t.type === 'tf') return t.truth ? 'это правда' : (t.mode === 'cap' ? cap(t.id) : nm(t.id));
    return '';
  }

  function tChoice(run, t) {
    let q, opts, correct;
    if (t.type === 'flag2name') {
      q = '<div class="q-text">Чей это флаг?</div><img class="q-flag" alt="" src="' + flag(t.id) + '">';
      opts = shuffle([t.id].concat(distractors(t.id, 3))).map((id) => ({ id, text: nm(id) }));
    } else if (t.type === 'country2cap') {
      q = '<img class="q-flag" style="width:45%" alt="" src="' + flag(t.id) + '"><div class="q-text">Столица страны<br>' + esc(nm(t.id)) + '?</div>';
      opts = shuffle([t.id].concat(distractors(t.id, 3, (x) => !!x.capital.ru))).map((id) => ({ id, text: cap(id) }));
    } else {
      q = '<div class="q-text">' + esc(cap(t.id)) + ' — столица какой страны?</div>';
      opts = shuffle([t.id].concat(distractors(t.id, 3, (x) => !!x.capital.ru))).map((id) => ({ id, text: nm(id) }));
    }
    correct = t.id;
    const box = $('<div style="display:contents"><div class="card q-card">' + q + '</div><div class="answers"></div></div>');
    const ans = box.querySelector('.answers');
    let locked = false;
    const btns = opts.map((o, k) => {
      const b = $('<button class="btn c' + k + '"' + (TEST && o.id === correct ? ' data-ok' : '') + '>' + esc(o.text) + '</button>');
      b.onclick = () => {
        if (locked) return; locked = true;
        const ok = o.id === correct;
        b.classList.add(ok ? 'good' : 'bad');
        if (!ok) btns.forEach((x, j) => { if (opts[j].id === correct) x.classList.add('good'); });
        answered(run, t, ok, t.id, scr);
      };
      ans.appendChild(b);
      return b;
    });
    const scr = taskScreen(run, box);
    // hint: remove two wrong answers (rewarded-ad stub)
    const h = $('<button class="hintbtn" aria-label="Подсказка">💡<small>AD</small></button>');
    h.onclick = () => rewarded('Подсказка: убираем два неверных ответа', () => {
      let n = 0; btns.forEach((x, j) => { if (opts[j].id !== correct && n < 2) { x.classList.add('dim'); x.disabled = true; n++; } });
      h.remove();
    });
    scr.querySelector('.topbar').appendChild(h);
  }

  function tFlagGrid(run, t) {
    const opts = shuffle([t.id].concat(distractors(t.id, 3)));
    const box = $('<div style="display:contents"><div class="card q-card"><div class="q-text">Найди флаг:<br>' + esc(nm(t.id)) + '</div></div><div class="flaggrid"></div></div>');
    const grid = box.querySelector('.flaggrid');
    let locked = false;
    const btns = opts.map((id) => {
      const b = $('<button class="flagbtn"' + (TEST && id === t.id ? ' data-ok' : '') + '><img alt="" src="' + flag(id) + '"></button>');
      b.onclick = () => {
        if (locked) return; locked = true;
        const ok = id === t.id;
        b.classList.add(ok ? 'good' : 'bad');
        if (!ok) btns.forEach((x, j) => { if (opts[j] === t.id) x.classList.add('good'); });
        answered(run, t, ok, t.id, scr);
      };
      grid.appendChild(b);
      return b;
    });
    const scr = taskScreen(run, box);
  }

  function tTrueFalse(run, t) {
    t.mode = run.mode;
    if (!t.other) t.other = t.truth ? t.id : distractors(t.id, 1, run.mode === 'cap' ? (x) => !!x.capital.ru : null)[0];
    const claim = run.mode === 'cap'
      ? 'Столица страны ' + esc(nm(t.id)) + ' — <b>' + esc(cap(t.other)) + '</b>'
      : 'Это флаг страны <b>' + esc(nm(t.other)) + '</b>';
    const box = $('<div style="display:contents"><div class="card q-card"><div class="sub">Верно или нет?</div><img class="q-flag" alt="" src="' + flag(t.id) + '"><div class="q-text" style="font-weight:800">' + claim + '</div></div><div class="tf"><button class="btn c1">Неверно</button><button class="btn c2">Верно</button></div></div>');
    const [no, yes] = box.querySelectorAll('.tf .btn');
    if (TEST) (t.truth ? yes : no).setAttribute('data-ok', '');
    let locked = false;
    const go = (say) => { if (locked) return; locked = true; const ok = say === t.truth; (say ? yes : no).classList.add(ok ? 'good' : 'bad'); answered(run, t, ok, t.id, scr); };
    no.onclick = () => go(false); yes.onclick = () => go(true);
    const scr = taskScreen(run, box);
  }

  function tPairs(run, t) {
    const left = shuffle(t.ids), right = shuffle(t.ids);
    const box = $('<div style="display:contents"><div class="card q-card"><div class="q-text">Соедини пары</div><div class="sub">' + (run.mode === 'cap' ? 'страна — столица' : 'флаг — страна') + '</div></div><div class="pairs"></div></div>');
    const grid = box.querySelector('.pairs');
    let sel = null, left2 = t.ids.length, errors = 0;
    const cells = [];
    for (let i = 0; i < left.length; i++) {
      const a = left[i], b = right[i];
      const L = $('<button class="pair" data-side="L" data-id="' + a + '">' + (run.mode === 'cap' ? esc(nm(a)) : '<img alt="" src="' + flag(a) + '">') + '</button>');
      const R = $('<button class="pair" data-side="R" data-id="' + b + '">' + esc(run.mode === 'cap' ? cap(b) : nm(b)) + '</button>');
      grid.appendChild(L); grid.appendChild(R); cells.push(L, R);
    }
    cells.forEach((c) => c.onclick = () => {
      if (c.classList.contains('done')) return;
      if (!sel || sel.dataset.side === c.dataset.side) { cells.forEach((x) => x.classList.remove('sel')); sel = c; c.classList.add('sel'); return; }
      if (sel.dataset.id === c.dataset.id) {
        sel.classList.add('done'); c.classList.add('done'); sel = null; left2--;
        if (!left2) {
          const ok = errors === 0;
          if (ok) answered(run, t, true, null, scr);
          else { run.total++; run.combo = 0; const fb = scr.querySelector('.feedback'); fb.className = 'feedback show ok'; fb.textContent = 'Все пары найдены!'; setTimeout(() => { run.pos++; renderTask(run); }, 800); }
        }
      } else {
        errors++; [sel, c].forEach((x) => { x.classList.remove('sel'); x.classList.add('bad'); setTimeout(() => x.classList.remove('bad'), 350); });
        run.mistakes.add(sel.dataset.side === 'L' ? sel.dataset.id : c.dataset.id);
        sel = null;
      }
    });
    const scr = taskScreen(run, box);
  }

  function finish(run) {
    const acc = run.total ? run.firstTry / run.total : 1;
    const stars = acc >= 0.9 ? 3 : acc >= 0.7 ? 2 : 1;
    const key = run.isl.id + ':' + run.idx;
    const before = level(state.xp).l;
    if (!run.review) state.stars[key] = Math.max(state.stars[key] || 0, stars);
    run.xp += XP_LESSON;
    state.xp += run.xp;
    state.lessonsDone++;
    save();
    const after = level(state.xp).l;
    const msg = run.mistakes.size ? 'Ошибки (' + run.mistakes.size + ') я отправил на остров «Повторение».' : 'Ни одной ошибки, ты молодец!';
    const scr = $('<div class="screen"><div class="result"><img class="owl" alt="" src="' + ART.owl + '"><div class="title">' + (run.review ? 'Повторение пройдено!' : 'Урок пройден!') + '</div>' + (run.review ? '' : '<div class="big-stars">' + starsHtml(stars) + '</div>') + '<div class="card statrow"><div><b>' + Math.round(acc * 100) + '%</b>точность</div><div><b>+' + run.xp + '</b>опыта</div></div><div class="sub">' + esc(msg) + '</div><button class="btn c2" data-x2>x2 опыта за рекламу <small>(AD)</small></button><button class="btn primary">Дальше</button></div></div>');
    scr.style.backgroundImage = 'url(' + ART.sky + ')';
    const x2 = scr.querySelector('[data-x2]');
    x2.onclick = () => rewarded('Удваиваем опыт за урок', () => { state.xp += run.xp; save(); x2.remove(); toast('+' + run.xp + ' опыта'); checkLevelUp(after); });
    scr.querySelector('.btn.primary').onclick = () => {
      maybeInterstitial(() => (run.review ? renderMap() : renderIsland(run.isl)));
    };
    app.innerHTML = '';
    app.appendChild(scr);
    if (after > before) setTimeout(() => levelUp(after), 400);
  }

  function checkLevelUp(prev) { const now = level(state.xp).l; if (now > prev) levelUp(now); }
  function levelUp(l) {
    const unlocked = ISLANDS.filter((i) => !i.soon && i.unlock === l).map((i) => '«' + i.name + '»');
    toast('Новый уровень: ' + l + '!' + (unlocked.length ? ' Открыт остров ' + unlocked.join(', ') : ''), 2200);
  }

  // ---------- ads (stubs for the prototype) ----------
  function rewarded(what, cb) {
    const m = $('<div class="modal-bg"><div class="modal"><div class="title" style="font-size:20px">Реклама</div><div class="sub">' + esc(what) + '.<br>В игре здесь будет короткий ролик. В прототипе — сразу награда.</div><button class="btn primary">Получить</button><button class="btn">Не сейчас</button></div></div>');
    const [ok, no] = m.querySelectorAll('.btn');
    ok.onclick = () => { m.remove(); cb(); };
    no.onclick = () => m.remove();
    app.appendChild(m);
  }
  let sinceAd = 0;
  function maybeInterstitial(next) {
    sinceAd++;
    if (state.lessonsDone <= 3 || sinceAd < 3) return next();
    sinceAd = 0;
    const m = $('<div class="modal-bg"><div class="modal"><div class="sub">Здесь будет межстраничная реклама (не чаще раза в 3 урока, первые 3 урока без неё).</div><button class="btn primary">Закрыть</button></div></div>');
    m.querySelector('.btn').onclick = () => { m.remove(); next(); };
    app.appendChild(m);
  }

  // ---------- spaced repetition ----------
  function srsHit(id, good) {
    if (!id) return;
    const r = state.srs[id] || { box: 0, due: 0 };
    if (good) { if (r.due) { r.box = Math.min(r.box + 1, SRS_DAYS.length - 1); r.due = Date.now() + SRS_DAYS[r.box] * DAY; } else return; }
    else { r.box = 0; r.due = Date.now(); }
    state.srs[id] = r;
    save();
  }
  function dueReview() { const now = Date.now(); return Object.keys(state.srs).filter((id) => state.srs[id].due && state.srs[id].due <= now && COUNTRIES[id]); }
  function startReview() {
    const due = dueReview();
    if (!due.length) return toast('Повторять пока нечего. Ошибки из уроков попадут сюда.', 2000);
    const ids = due.slice(0, 8);
    const isl = ISLANDS.find((i) => i.id === 'review');
    const tasks = shuffle(ids.map((id) => ({ type: 'flag2name', id })).concat(ids.filter((id) => cap(id)).map((id) => ({ type: 'country2cap', id }))));
    const run = { isl, idx: 0, ids, mode: 'flag', tasks, pos: 0, firstTry: 0, total: 0, combo: 0, xp: 0, mistakes: new Set(), review: true };
    // answering right in review moves the card to the next box
    run.tasks.forEach((t) => (t.reviewItem = true));
    renderTask(run);
  }

  // ---------- boot ----------
  async function boot() {
    app.innerHTML = '<div class="screen" style="justify-content:center;align-items:center"><div class="title">Острова знаний</div><div class="sub">загрузка…</div></div>';
    const [c, l] = await Promise.all([fetch('data/countries.json').then((r) => r.json()), fetch('data/islands.json').then((r) => r.json()), resolveArt()]);
    LIST = c.countries; LIST.forEach((x) => (COUNTRIES[x.id] = x));
    l.islands.forEach((i) => (LESSONS[i.id] = i.lessons));
    if (/reset/.test(location.hash)) { state = fresh(); save(); }
    if (location.hash === '#lvl5') { state.xp = 900; save(); }
    renderMap();
  }
  boot();
})();
