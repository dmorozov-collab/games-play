// Series meta-game, all on the device (no server): shards + collection, scene gallery, relationships,
// wardrobe, achievements + profile level, daily login streak + daily quests, story quiz.
// Loaded after econ.js by the catalog (index.html) and the reader (read.html).
'use strict';
const Meta = (() => {
  const KEY = 'series:meta';
  const day = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return day(d); };
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  s = Object.assign({ shards: {}, seen: {}, looks: {}, ach: {}, eps: 0, choices: 0, prem: 0, stories: {}, finished: {},
    streak: 0, lastLogin: '', loginTaken: '', q: null, quiz: null, secret: 0 }, s || {});
  const listeners = [];
  const save = () => { localStorage.setItem(KEY, JSON.stringify(s)); listeners.forEach(f => f()); };

  // ---------- secret crossover story ----------
  const SECRET_ID = 'Crossover', SECRET_AT = 12;   // shards needed to open the secret story

  // ---------- daily login: 7-day cycle ----------
  const LOGIN = [{ c: 5 }, { t: 1 }, { c: 10 }, { t: 2 }, { c: 15 }, { t: 2 }, { c: 30, t: 3 }];
  function loginState() {
    const today = day();
    if (s.loginTaken === today) return { ready: false, dayN: s.streak, reward: LOGIN[(s.streak - 1) % 7] };
    const next = s.lastLogin === yesterday() ? s.streak + 1 : 1;
    return { ready: true, dayN: next, reward: LOGIN[(next - 1) % 7] };
  }
  function takeLogin() {
    const st = loginState(); if (!st.ready) return null;
    s.streak = st.dayN; s.lastLogin = s.loginTaken = day();
    if (st.reward.c) Econ.add(st.reward.c); if (st.reward.t) Econ.addTickets(st.reward.t);
    check(); save(); return st;
  }
  const rewardText = r => [r.c ? '💎 ' + r.c : '', r.t ? '🎫 ' + r.t : ''].filter(Boolean).join(' + ');

  // ---------- daily quests ----------
  const QUESTS = [
    { id: 'ep', title: L('Прочитай 1 эпизод'), need: 1, r: { c: 3 } },
    { id: 'choice', title: L('Сделай 10 выборов'), need: 10, r: { c: 2 } },
    { id: 'other', title: L('Загляни в историю, которую ещё не читал(а)'), need: 1, r: { t: 1 } },
  ];
  const ALL_DONE = { c: 5 };
  function quests() {
    if (!s.q || s.q.day !== day()) { s.q = { day: day(), p: {}, taken: {}, all: 0 }; localStorage.setItem(KEY, JSON.stringify(s)); }
    return QUESTS.map(q => ({ ...q, p: Math.min(q.need, s.q.p[q.id] || 0), done: (s.q.p[q.id] || 0) >= q.need, taken: !!s.q.taken[q.id] }));
  }
  function bump(id, n = 1) { quests(); s.q.p[id] = (s.q.p[id] || 0) + n; }
  function takeQuest(id) {
    const q = quests().find(x => x.id === id); if (!q || !q.done || q.taken) return null;
    s.q.taken[id] = 1; if (q.r.c) Econ.add(q.r.c); if (q.r.t) Econ.addTickets(q.r.t);
    save(); return q.r;
  }
  const allQuestsTaken = () => quests().every(q => q.taken);
  function takeAllBonus() { if (!allQuestsTaken() || s.q.all) return null; s.q.all = 1; Econ.add(ALL_DONE.c); save(); return ALL_DONE; }

  // ---------- events from the reader ----------
  function startStory(id) {
    if (!s.stories[id]) { s.stories[id] = Date.now(); bump('other'); check(); save(); }
  }
  function choice(premium) { s.choices++; bump('choice'); if (premium) s.prem++; check(); save(); }
  function episodeDone(story, epIdx, last) {
    s.eps++; bump('ep'); if (last) s.finished[story] = 1; check(); save();
  }
  function addShard(story, key) {
    const m = (s.shards[story] ||= {}); if (m[key]) return 0;
    m[key] = 1; check(); save(); return Object.keys(m).length;
  }
  const shardCount = story => story ? Object.keys(s.shards[story] || {}).length : Object.values(s.shards).reduce((a, m) => a + Object.keys(m).length, 0);
  function seen(story, img) {
    const m = (s.seen[story] ||= {}); if (m[img]) return false; m[img] = 1; check(); save(); return true;
  }
  const seenList = story => Object.keys(s.seen[story] || {});
  const seenCount = () => Object.values(s.seen).reduce((a, m) => a + Object.keys(m).length, 0);
  function look(story, who, name, label) {
    const k = story + '|' + who + '|' + label; if (s.looks[k]) return; s.looks[k] = { story, who: name, label, at: Date.now() }; check(); save();
  }
  const looks = () => Object.values(s.looks).sort((a, b) => b.at - a.at);
  function rels(story, V, S) {   // relationship meters from the story's own variables (Relationships.X, Rel.X, Trust.X)
    const out = [], names = (s.relNames ||= {})[story] ||= {};
    for (const [k, v] of Object.entries(V || {})) {
      const m = /^(Relationships|Rel|Trust)\.(.+)$/.exec(k); if (!m || typeof v !== 'number') continue;
      let name = names[k];
      if (S) {
        const key = m[2].toLowerCase();
        const c = Object.values(S.characters || {}).find(c => (c.name && (c.name.en === m[2] || c.name.ru === m[2])) ||
          JSON.stringify(c.skin || c.sprites || {}).toLowerCase().includes('img/' + key + '_'));
        if (c && c.name) name = names[k] = c.name.ru || c.name.en;
      }
      const ru = name && /[А-Яа-яЁё]/.test(name) ? name : null;
      const lg = (window.I18N && I18N.lang) || 'ru';
      if (lg !== 'ru' && name && /[А-Яа-яЁё]/.test(name)) name = m[2].replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2');
      if (lg !== 'ru' && !name) name = m[2].replace(/_/g, ' & ');
      out.push({ key: k, ru, name: name || m[2].replace(/_/g, ' ' + L('и') + ' '), v });
    }
    return out;
  }

  // ---------- achievements ----------
  const ACH = [
    { id: 'ep1', icon: '📖', title: L('Первые страницы'), desc: L('Прочитай первый эпизод'), ok: () => s.eps >= 1 },
    { id: 'ep10', icon: '📚', title: L('Книжный червь'), desc: L('Прочитай 10 эпизодов'), ok: () => s.eps >= 10 },
    { id: 'ep50', icon: '🏛', title: L('Библиотекарь'), desc: L('Прочитай 50 эпизодов'), ok: () => s.eps >= 50 },
    { id: 'fin1', icon: '🏁', title: L('До последней строчки'), desc: L('Пройди историю до конца'), ok: () => Object.keys(s.finished).length >= 1 },
    { id: 'fin5', icon: '🏆', title: L('Марафонец'), desc: L('Пройди 5 историй до конца'), ok: () => Object.keys(s.finished).length >= 5 },
    { id: 'st3', icon: '🧭', title: L('Исследователь'), desc: L('Начни 3 разные истории'), ok: () => Object.keys(s.stories).length >= 3 },
    { id: 'st10', icon: '🗺', title: L('Путешественник'), desc: L('Начни 10 разных историй'), ok: () => Object.keys(s.stories).length >= 10 },
    { id: 'ch100', icon: '🔀', title: L('Решала'), desc: L('Сделай 100 выборов'), ok: () => s.choices >= 100 },
    { id: 'prem', icon: '💎', title: L('Особый путь'), desc: L('Сделай премиум-выбор'), ok: () => s.prem >= 1 },
    { id: 'sh1', icon: '✦', title: L('Первый осколок'), desc: L('Найди осколок в истории'), ok: () => shardCount() >= 1 },
    { id: 'sh12', icon: '🌟', title: L('Хранитель осколков'), desc: L('Собери {0} осколков и открой тайную историю', SECRET_AT), ok: () => shardCount() >= SECRET_AT },
    { id: 'gal30', icon: '🖼', title: L('Коллекционер сцен'), desc: L('Открой 30 сцен в галерее'), ok: () => seenCount() >= 30 },
    { id: 'look5', icon: '👗', title: L('Модная икона'), desc: L('Собери 5 образов в гардеробе'), ok: () => Object.keys(s.looks).length >= 5 },
    { id: 'login7', icon: '🔥', title: L('Неделя с Series'), desc: L('Заходи 7 дней подряд'), ok: () => s.streak >= 7 },
  ];
  let fresh = [];
  function check() { for (const a of ACH) if (!s.ach[a.id] && a.ok()) { s.ach[a.id] = Date.now(); fresh.push(a); } }
  const takeFresh = () => { const f = fresh; fresh = []; return f; };
  const achievements = () => ACH.map(a => ({ ...a, got: !!s.ach[a.id] }));

  // ---------- level ----------
  const LEVELS = ['Новичок', 'Читатель', 'Книголюб', 'Знаток сюжетов', 'Мастер выбора', 'Хранитель историй', 'Легенда Series'].map(s => L(s));
  function level() {
    const xp = s.eps * 10 + Object.keys(s.ach).length * 25 + shardCount() * 5 + Object.keys(s.finished).length * 30;
    let lv = 1, need = 50, acc = 0;
    while (xp >= acc + need) { acc += need; lv++; need = Math.round(need * 1.4); }
    return { lv, xp, into: xp - acc, need, title: LEVELS[Math.min(LEVELS.length - 1, Math.floor((lv - 1) / 2))] };
  }

  // ---------- quiz ----------
  const GENRE = { Dragons: ['Fantasy', 'Adventure', 'Drama'], Hotline911: ['Drama', 'Thriller', 'Slice of Life'] };
  const QUIZ = [
    { q: L('Что тебе хочется сегодня?'), a: [[L('Любовь и страсть'), ['Romance', 'Hot', 'Celebrity']], [L('Магия и мистика'), ['Fantasy', 'Paranormal']], [L('Тайна или расследование'), ['Mystery', 'Detective', 'Criminal', 'Thriller']], [L('Приключения'), ['Adventure', 'Action', 'Survival']]] },
    { q: L('Какое настроение?'), a: [[L('Лёгкое и смешное'), ['Comedy', 'Slice of Life', 'Teen', 'Celebrity']], [L('Драма и чувства'), ['Drama', 'Family', 'Romance']], [L('Мрачное, чтобы мурашки'), ['Horror', 'Thriller', 'Paranormal']]] },
    { q: L('Сколько времени на чтение?'), a: [[L('Коротко, на один вечер'), 'short'], [L('Большая история надолго'), 'long'], [L('Без разницы'), 'any']] },
  ];
  function recommend(items, answers) {
    const want = [...answers[0], ...answers[1]], len = answers[2];
    return items.map(i => {
      const tags = (i.tags && i.tags.length ? i.tags : GENRE[i.id]) || [];
      let sc = tags.reduce((a, t) => a + (answers[0].includes(t) ? 3 : 0) + (answers[1].includes(t) ? 2 : 0), 0);
      if (len === 'short') sc += i.episodes <= 2 ? 2 : i.episodes <= 5 ? 1 : 0;
      if (len === 'long') sc += i.episodes >= 8 ? 2 : i.episodes >= 5 ? 1 : 0;
      if (!want.length) sc += 0;
      return { i, sc };
    }).sort((a, b) => b.sc - a.sc).slice(0, 3).map(x => x.i);
  }
  function quizDone(ids) { s.quiz = { at: Date.now(), ids }; save(); }

  return {
    onChange: f => listeners.push(f), state: () => s,
    LOGIN, loginState, takeLogin, rewardText,
    quests, takeQuest, takeAllBonus, allQuestsTaken, ALL_DONE,
    startStory, choice, episodeDone, addShard, shardCount, seen, seenList, seenCount, look, looks, rels,
    achievements, takeFresh, level, SECRET_ID, SECRET_AT, secretOpen: () => shardCount() >= SECRET_AT,
    QUIZ, recommend, quizDone, quizTaken: () => !!s.quiz,
  };
})();
