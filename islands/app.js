/* Острова знаний — web prototype (iteration 2).
   Offline, no server. Progress in localStorage. Data: data/*.json. */
(function () {
  'use strict';

  // ---------- art ----------
  const REMOTE = 'https://d2ol7oe51mr4n9.cloudfront.net/user_3MltbGSERLLEunCBA7QS1ZOxugl/';
  const ART_REMOTE = {
    map: REMOTE + 'f14aac6e-805a-41a0-9c62-6435c807459d.webp',
    map2: REMOTE + '1745fb08-df09-4db6-90aa-276aec3c966e.webp',
    map3: REMOTE + '14161a4c-ba7e-40c5-b935-c850a5016b74.webp',
    map4: REMOTE + '05c827e4-26b2-49f9-b322-a4f36026c73b.webp',
    arch_art: REMOTE + '5a483f2e-46d1-4aa5-b142-640a2a4e45fb.webp',
    map5: REMOTE + '03ab6d2f-d7c4-4ff6-8899-92a38ba4afdd.webp',
    map6: REMOTE + '8be9fde9-eb5c-44e5-b942-8bd11efb2ca8.webp',
    cards_dino: REMOTE + '29561927-3910-4126-a0b5-43ca10136ecb.webp',
    cards_sport: REMOTE + '02656c8e-fc24-4875-9397-66ba3c79c36b.webp',
    gal_a: REMOTE + 'a993f17f-218c-45ec-b6af-0727ab69d94c.webp',
    gal_b: REMOTE + '9c55981a-ac69-4ec9-874b-087e39423319.webp',
    gal_c: 'img/gal_c.webp', // paintings with "n":1, built by tools/build_gallery.py
    gal_d: 'img/gal_d.webp',
    map7: REMOTE + 'bd1d5a22-545f-4306-ba81-74d54e4f41fa.webp',
    cards_body: REMOTE + 'eb63c6f7-dede-4696-882e-bb15bca3c91f.webp',
    cards_ocean: REMOTE + '7f3b185f-a80f-44db-a1dd-30ec82c99108.webp',
    cards_inv: REMOTE + 'e3f3a44a-c5c2-495d-a5a6-b5a54da45fd6.webp',
    arch_science: REMOTE + 'f54ca990-d74d-471e-8b5c-7089d46b1819.webp',
    cards_art: REMOTE + '952a2c9b-d970-4243-aaef-b3f108a4a1d0.webp',
    cards_science: REMOTE + 'fc965467-232a-43d6-97d0-b92c7ec73deb.webp',
    sky: REMOTE + 'be4b4a4b-7a6c-4dff-86bd-86250aae8bd0.webp',
    owl: REMOTE + '4a721e32-b2f8-4725-a444-e8e7b91cb2d2.webp',
    arch_geo: REMOTE + 'cb5d1ebc-f003-4495-8339-c2fbca429d83.webp',
    arch_nature: REMOTE + 'f4920fe2-fadf-4f03-84b1-f00c50bd8190.webp',
    arch_space: REMOTE + '65210790-4cf8-4a6e-83fc-b399de360971.webp',
    arch_humboldt: REMOTE + '6e58f991-3425-4e02-93e3-7bb45f2d9e85.webp',
    cards_space: REMOTE + 'f6dacffb-63e8-44cb-8129-5fa9f0958146.webp',
    cards_animals: REMOTE + 'b01a51ba-1d0c-472a-9351-eb4218606f71.webp',
    cards_lit: REMOTE + 'c2ebe013-f69a-4a2f-9c00-3cfad53f660c.webp',
    cards_hist: REMOTE + '1f01a7dd-7b3c-4642-b3f7-6b436c1f8278.webp',
    arch_math: REMOTE + '7557491a-422e-44ea-8007-cb74b6f72a8a.webp',
    arch_lit: REMOTE + '95bfb985-6657-4bb0-b0e2-be2475ab7717.webp',
    arch_hist: REMOTE + '74bec58a-38cf-48f0-85c5-332f291d2643.webp',
    map8: REMOTE + '8e799b72-214b-47cb-9c1b-c462e75f9b32.webp',
    ev_newyear: REMOTE + 'b8b26cef-a2df-4a93-af5c-30bc005fa7ee.webp',
    arch_frost: REMOTE + '640ef44e-5284-4f82-aab8-d5951472191c.webp',
    map_sky: REMOTE + '0aa2e4e0-fd92-4b5d-81da-105e56995966.webp',
    map_isl: REMOTE + 'd97a3f33-e622-47b3-86a8-3d856413708c.webp',
    map_isl2: REMOTE + 'eb8f1184-0d5d-4c06-a730-7a35f2668952.webp',
    cards_real: REMOTE + '892a3b91-563a-472a-9806-0f6203438049.webp',
    map_pen: REMOTE + '188fd7f7-3750-4fa2-85f0-997fcaf2a6ca.webp',
  };
  const ART = {};
  const LOCAL_ART = !!window.ISLANDS_NATIVE; // iOS shell bundles art/*.webp next to index.html

  // ---------- islands ----------
  // page 1 = lower map art, page 2 = upper map art. x/y in percent of the 9:16 page.
  const ISLANDS = [
    { id: 'plants',   name: _t('Растения'),   page: 9, x: 33, y: 82, unlock: 17, kind: 'facts' },
    { id: 'earth',    name: _t('Планета Земля'), page: 9, x: 67, y: 64, unlock: 18, kind: 'facts' },
    { id: 'words',    name: _t('Языки мира'), page: 9, x: 32, y: 45, unlock: 19, kind: 'facts' },
    { id: 'travel',   name: _t('Путешественники'), page: 9, x: 66, y: 24, unlock: 20, kind: 'facts' },
    { id: 'cinema',   name: _t('Кино'),       page: 8, x: 33, y: 29, unlock: 6, kind: 'facts' },
    { id: 'music',    name: _t('Музыка'),     page: 8, x: 67, y: 48, unlock: 7, kind: 'facts' },
    { id: 'cook',     name: _t('Кухня мира'), page: 8, x: 30, y: 68, unlock: 9, kind: 'facts' },
    { id: 'myth',     name: _t('Мифология'),  page: 8, x: 66, y: 86, unlock: 13, kind: 'facts' },
    { id: 'gallery',  name: _t('Галерея'),    page: 7, x: 27, y: 22, unlock: 8, mode: 'gallery' },
    { id: 'ocean',    name: _t('Океан'),      page: 7, x: 70, y: 40, unlock: 6, kind: 'facts' },
    { id: 'body',     name: _t('Тело человека'), page: 7, x: 33, y: 54, unlock: 11, kind: 'facts' },
    { id: 'truth',    name: _t('Правда или выдумка'), page: 7, x: 68, y: 64, unlock: 5, mode: 'truth' },
    { id: 'inv',      name: _t('Изобретения'), page: 7, x: 60, y: 84, old: [7, 40, 84], unlock: 16, kind: 'facts' },
    { id: 'dino',     name: _t('Динозавры'),  page: 6, x: 32, y: 24, old: [6, 32, 24], unlock: 4, kind: 'facts' },
    { id: 'sport',    name: _t('Спорт'),      page: 6, x: 68, y: 52, old: [6, 69, 40], unlock: 8, kind: 'facts' },
    { id: 'quote',    name: _t('Кто сказал?'), page: 5, x: 28, y: 76, unlock: 3, mode: 'quote' },
    { id: 'riddle',   name: _t('Загадки Фили'), page: 5, x: 68, y: 76, unlock: 4, mode: 'riddle', old: [6, 30, 57] },
    { id: 'chrono',   name: _t('Машина времени'), page: 6, x: 32, y: 80, old: [6, 70, 75], unlock: 12, mode: 'chrono' },
    { id: 'art',      name: _t('Искусство'),  page: 5, x: 69, y: 22, old: [5, 35, 28], unlock: 12, kind: 'facts' },
    { id: 'science',  name: _t('Человек и наука'), page: 5, x: 32, y: 50, old: [5, 66, 63], unlock: 15, kind: 'facts' },
    { id: 'duel',     name: _t('Дуэль'),      page: 4, x: 37, y: 26, old: [4, 63, 26], unlock: 3, mode: 'duel' },
    { id: 'blitz',    name: _t('Блиц'),       page: 4, x: 74, y: 45, old: [4, 26, 45], unlock: 2, mode: 'blitz' },
    { id: 'surv',     name: _t('Выживание'),  page: 4, x: 36, y: 74, old: [4, 64, 74], unlock: 6, mode: 'surv' },
    { id: 'hist',     name: _t('История'),    page: 3, x: 67, y: 22, old: [3, 33, 22], unlock: 14, kind: 'facts' },
    { id: 'lit',      name: _t('Литература'), page: 3, x: 30, y: 40, old: [3, 70, 40], unlock: 10, kind: 'facts' },
    { id: 'math',     name: _t('Математика'), page: 3, x: 68, y: 66, old: [3, 32, 66], unlock: 9, kind: 'math' },
    { id: 'ladder',   name: _t('Лестница'),   page: 2, x: 35, y: 33, unlock: 4, mode: 'ladder' },
    { id: 'bigger',   name: _t('Что больше?'), page: 2, x: 68, y: 50, unlock: 7, kind: 'country' },
    { id: 'money',    name: _t('Валюты'),     page: 2, x: 31, y: 66, unlock: 11, kind: 'country' },
    { id: 'geo',      name: _t('География'),  page: 2, x: 66, y: 84, unlock: 3, kind: 'country' },
    { id: 'space',    name: _t('Космос'),     page: 1, x: 33, y: 18, unlock: 5, kind: 'facts' },
    { id: 'capitals', name: _t('Столицы'),    page: 1, x: 68, y: 34, unlock: 2, kind: 'country' },
    { id: 'flags',    name: _t('Флаги'),      page: 1, x: 34, y: 50, unlock: 1, kind: 'country' },
    { id: 'animals',  name: _t('Животные'),   page: 1, x: 68, y: 67, unlock: 2, kind: 'facts' },
    { id: 'review',   name: _t('Повторение'), page: 1, x: 42, y: 80, unlock: 1, mode: 'review' },
  ];
  const ISL = {}; ISLANDS.forEach((i) => (ISL[i.id] = i));
  // ---------- what opens at which player level ----------
  // islands: ISLANDS[].unlock; modes of the «Турниры» tab: HUB_UNLOCK. Playing with friends (link, nearby, party),
  // questions of the day and holiday islands are open from level 1: invitations and events must always work.
  const HUB_UNLOCK = { qotd: 1, link: 1, nearby: 1, party: 1, week: 2, race: 5, boss: 7, bet: 8, cup: 10, board: 10, conq: 12 };
  const HUB_NAME = { week: _t('Турнир недели'), race: _t('Гонка с призраком'), boss: _t('Босс недели'), bet: _t('Ставка уверенности'), cup: _t('Турнир на выбывание'), board: _t('Табло тем'), conq: _t('Захват архипелага') };
  // unlock levels before 21.12.2026 (everything open by level 6, all tournament modes at once): saves made then keep
  // what they had open (state.kept), nothing is taken away
  const OLD_UNLOCK = { cinema: 3, music: 3, cook: 4, myth: 5, gallery: 4, ocean: 3, body: 5, truth: 3, inv: 6, dino: 3, sport: 4, quote: 2, riddle: 2, chrono: 5, art: 5, science: 6, duel: 3, blitz: 2, surv: 4, hist: 6, lit: 5, math: 4, ladder: 3, bigger: 4, money: 5, geo: 3, space: 4, capitals: 2, flags: 1, animals: 2, review: 1 };
  const unlockLv = (id) => (ISL[id] ? ISL[id].unlock : HUB_UNLOCK[id]) || 1;
  function isOpen(id) { return level(state.xp).l >= unlockLv(id) || !!(state.kept || {})[id]; }
  function keepOpened() {
    if (state.unlockV >= 2) return;
    const l = level(state.xp).l, kept = {};
    if (state.xp > 0 || state.lessonsDone) {
      Object.keys(OLD_UNLOCK).forEach((id) => { if (l >= OLD_UNLOCK[id] && l < unlockLv(id)) kept[id] = 1; });
      Object.keys(HUB_UNLOCK).forEach((id) => { if (l < HUB_UNLOCK[id] && (id !== 'week' || l >= 2)) kept[id] = 1; });
    }
    state.kept = kept; state.unlockV = 2; save();
  }
  // names of what opens exactly at level l (islands on the map and tournament modes)
  function opensAt(l) {
    return ISLANDS.filter((i) => i.unlock === l && (i.mode || LESSONS[i.id]) && !(state.kept || {})[i.id]).map((i) => i.name)
      .concat(Object.keys(HUB_NAME).filter((k) => HUB_UNLOCK[k] === l && !(state.kept || {})[k]).map((k) => HUB_NAME[k]));
  }
  // the next level that opens something: { l, names } or null
  function nextUnlock() {
    for (let l = level(state.xp).l + 1; l <= 30; l++) { const n = opensAt(l); if (n.length) return { l, names: n }; }
    return null;
  }
  // islands drawn whole (one picture each in the atlas map_isl, 3200x3999): [x, y, w, h] in the atlas,
  // then the rim of the island (widest row of grass) as a share of the picture: row, left, right. Bridges start at the rim.
  const ISL_ATLAS = [3200, 3999];
  const ISL_ATLAS2 = [1244, 1306]; // atlas map_isl2: islands of page 9
  const ISL_SPRITE = {"space":[0,0,597,700,0.527,0.015,0.998],"capitals":[0,2771,620,630,0.452,0.003,0.989],"flags":[624,3405,620,593,0.467,0.008,0.969],"animals":[1872,1408,620,677,0.43,0.032,0.989],"review":[2496,3405,620,516,0.419,0.0,0.998],"ladder":[601,0,505,700,0.659,0.018,0.962],"bigger":[1248,3405,620,593,0.474,0.002,0.998],"money":[1872,3405,620,583,0.491,0.006,0.997],"geo":[1248,2771,620,622,0.548,0.0,0.998],"hist":[0,3405,620,594,0.458,0.005,0.994],"lit":[1110,0,590,700,0.567,0.003,0.998],"math":[1872,2092,620,637,0.513,0.008,0.998],"duel":[1248,2092,620,648,0.461,0.008,0.987],"blitz":[1704,0,448,700,0.613,0.007,0.984],"surv":[2156,0,530,700,0.59,0.004,0.998],"art":[0,1408,620,680,0.465,0.027,0.995],"science":[0,704,580,700,0.546,0.0,0.981],"dino":[2496,1408,620,677,0.498,0.024,0.979],"sport":[1248,1408,620,678,0.497,0.003,0.998],"riddle":[584,704,509,700,0.614,0.008,0.998],"chrono":[2496,2092,620,637,0.488,0.002,0.997],"gallery":[1872,2771,620,618,0.435,0.008,0.994],"ocean":[1097,704,598,700,0.491,0.002,0.998],"body":[624,2771,620,626,0.482,0.003,0.998],"truth":[2318,704,620,691,0.443,0.002,0.976],"inv":[1699,704,615,700,0.57,0.008,0.995],"cinema":[624,1408,620,679,0.418,0.0,0.995],"music":[624,2092,620,650,0.492,0.003,0.998],"cook":[0,2092,620,675,0.459,0.013,0.985],"myth":[2496,2771,620,601,0.476,0.002,0.981],"quote":[2690,0,506,686,0.606,0.0,0.998],"plants":[0,0,620,638,0.527,0.002,0.998,2],"earth":[624,0,620,639,0.463,0.002,0.997,2],"words":[0,643,620,663,0.501,0.0,0.997,2],"travel":[624,643,620,633,0.479,0.002,0.997,2]};
  // where an island stands on its map page, in % of the page: centre x, centre y, width
  const ISL_PLACE = {"space":[38.8,18.6,41.1],"capitals":[66.0,34.4,38.5],"flags":[34.4,51.2,38.9],"animals":[67.8,67.0,37.1],"review":[42.0,85.3,43.9],"ladder":[34.9,17,34.1],"bigger":[68.4,38,43.5],"money":[31.9,58,45.9],"geo":[66.2,78,49.5],"hist":[66.6,22,46.8],"lit":[31.8,47,46.2],"math":[66.5,73,48.0],"duel":[34.0,24,51.0],"blitz":[67.6,50.5,48.6],"surv":[31.4,78,46.8],"art":[69,21,52],"science":[32,49,50],"dino":[32,22,44],"sport":[68,50,46],"riddle":[68,77,40],"chrono":[32,79,45],"gallery":[31.9,24,45.0],"ocean":[70.6,35.7,41.6],"body":[31.8,51.9,46.0],"truth":[73.0,62.6,38.9],"inv":[60,81,44.5],"cinema":[32.1,26.6,45.5],"music":[70.2,45.5,42.6],"cook":[31.7,63.2,46.2],"myth":[67.5,82,46.6],"quote":[27,72,36],"plants":[33,82,46],"earth":[67,62,46],"words":[32,42,46],"travel":[66,22,46]};
  const DECKS = ['flags', 'capitals', 'animals', 'geo', 'space', 'bigger', 'money', 'math', 'lit', 'hist', 'art', 'science', 'dino', 'sport', 'ocean', 'body', 'inv', 'cinema', 'music', 'cook', 'myth', 'plants', 'earth', 'words', 'travel'];
  // fact decks loaded from data/<deck>.json (cook and myth: when their files appear)
  const FACT_FILES = ['space', 'animals', 'lit', 'hist', 'art', 'science', 'dino', 'sport', 'ocean', 'body', 'inv', 'cinema', 'music', 'cook', 'myth', 'plants', 'earth', 'words', 'travel', 'newyear'];

  const XP_CORRECT = 10, XP_COMBO = 5, XP_LESSON = 20, XP_DAILY = 50;
  const SRS_DAYS = [1, 3, 7, 14, 30];
  const DAY = 86400000;
  // each content set keeps its own progress; the first start of a set takes over the progress of the set played most (takeOver)
  const KEY = XL ? 'islands.v1.' + LANG : 'islands.v1';
  const TEST = /test/.test(location.hash);
  const LADDER_XP = [10, 20, 30, 50, 100, 150, 200, 250, 300, 500, 600, 700, 800, 900, 1000];
  const LADDER_SAFE = [4, 9]; // indexes of safe steps (5th and 10th)

  let COUNTRIES = {}, LIST = [], LESSONS = {}, FACTS = {}, FACT_LIST = {};
  let state = load();
  const app = document.getElementById('app');
  let mapScroll = null;

  // ---------- storage ----------
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      return Object.assign(fresh(), raw ? JSON.parse(raw) : takeOver());
    }
    catch (e) { return fresh(); }
  }
  // First start of a set (the phone's language got its own set after an update, or the player changed it in the Profile):
  // everything that does not depend on the texts comes from the set with the most experience. That set's own save is
  // only read. Lessons, cards to review and crowns wait in «carry»: they need the loaded lessons (applyCarry).
  function takeOver() {
    const saves = Object.keys(LANG_NAMES).filter((l) => l !== LANG).map((l) => {
      try { return JSON.parse(localStorage.getItem(l === 'ru' ? 'islands.v1' : 'islands.v1.' + l) || 'null'); } catch (e) { return null; }
    }).filter(Boolean);
    if (!saves.length) return {};
    const from = saves.reduce((a, b) => ((b.xp || 0) > (a.xp || 0) ? b : a));
    const { stars, srs, crowns, truthSeen, linkDuels, carry, ...rest } = from;
    return Object.assign(rest, { noAds: saves.some((x) => x.noAds), carry: carry || { stars, srs, crowns } });
  }
  // a lesson counts as passed in the new set when most of its cards are the ones the player has learned;
  // lessons about the country itself (literature, history…) stay new
  function applyCarry() {
    const c = state.carry; if (!c) return;
    const stars = c.stars || {}, srs = c.srs || {}, SAME = ['flags', 'capitals', 'geo', 'money', 'bigger', 'math'];
    Object.keys(srs).forEach((k) => { if (validKey(k) && !state.srs[k]) state.srs[k] = srs[k]; });
    Object.keys(LESSONS).forEach((d) => LESSONS[d].forEach((les, i) => {
      const k = d + ':' + i; if (!stars[k]) return;
      if (SAME.includes(d) || les.items.filter((id) => srs[d + ':' + id]).length * 3 >= les.items.length * 2) state.stars[k] = Math.max(state.stars[k] || 0, stars[k]);
    }));
    Object.keys(c.crowns || {}).forEach((d) => { if (islandDone(d)) crowns()[d] = c.crowns[d]; });
    delete state.carry; save();
  }
  function fresh() {
    return { xp: 0, stars: {}, srs: {}, lessonsDone: 0, days: {}, goal: 50, ach: {}, daily: {}, ladderBest: 0,
      perfect: 0, reviewed: 0, noAds: false };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  // ---------- memory of shown questions ----------
  // One memory for all modes: question key -> number of the show (grows by one with every question). Modes take
  // questions the player has not seen yet, then the ones seen longest ago. Kept apart from the save: it is big and
  // may be lost without harm. Keys: qk of a question («space|sun|h»), 'r|', 'q|', 'y|', 'c|', 't|', 'g|' of mini-games.
  const SEEN_KEY = KEY + '.seen';
  const SEEN = (() => { try { const o = JSON.parse(localStorage.getItem(SEEN_KEY) || 'null'); if (o && o.m) return o; } catch (e) { /* new memory */ } return { n: 0, m: {} }; })();
  let seenTm = null;
  function seenSave() { clearTimeout(seenTm); seenTm = null; try { localStorage.setItem(SEEN_KEY, JSON.stringify(SEEN)); } catch (e) { /* no room: works until the app is closed */ } }
  window.addEventListener('pagehide', () => { if (seenTm) seenSave(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && seenTm) seenSave(); });
  const seenAt = (k) => SEEN.m[k] || 0; // 0: never shown
  function seenHit(k) { if (!k) return; SEEN.m[k] = ++SEEN.n; if (!seenTm) seenTm = setTimeout(seenSave, 1500); }
  const hash = (x) => { let h = 5381; for (const c of String(x)) h = ((h * 33) ^ c.codePointAt(0)) >>> 0; return h.toString(36); };
  // key of a shown task; the true/false form counts as the same question
  const taskKey = (t) => (t && (t.sk || (t.qk ? t.qk.replace(/tf$/, '') : ''))) || '';
  function seenTask(t) { if (t && !t.retry) seenHit(taskKey(t)); }
  // the list ordered for a new game: never shown first (at random), then shown longest ago
  const freshFirst = (list, key) => shuffle(list).map((x) => [x, seenAt(key(x))]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
  const freshPick = (list, n, key) => freshFirst(list, key).slice(0, n);
  const SK = { riddle: (r) => 'r|' + hash(r.cat + r.a), quote: (q) => 'q|' + hash(q.q), year: (e) => 'y|' + hash(e.t), chrono: (e) => 'c|' + hash(e.t), truth: (f) => 't|' + hash(f.t), gallery: (p) => 'g|' + p.id };
  // Core content: what the first released versions (up to 1.0.2) have. Games shared by several phones (duel by link,
  // game nearby, questions of the day) build questions from a seed, so they use only core content, otherwise an old
  // and a new version would ask different questions. Everything added later carries n: 1.
  let CORE = false;
  function withCore(fn) { const old = CORE; CORE = true; try { return fn(); } finally { CORE = old; } }

  function level(xp) { let l = 1, need = 100; while (xp >= need) { xp -= need; l++; need = 100 + (l - 1) * 50; } return { l, cur: xp, need }; }
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  function dayKey(offset) { const d = new Date(Date.now() - offset * DAY); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function addXp(n) {
    const before = level(state.xp).l;
    state.xp += n;
    state.days[today()] = (state.days[today()] || 0) + n;
    save();
    if (state.quests) questEvent('xp', todayXp(), true);
    return { before, after: level(state.xp).l };
  }
  function streak() {
    let s = 0;
    const g = state.goal;
    if ((state.days[dayKey(0)] || 0) >= g) s = 1;
    for (let i = 1; i < 400; i++) { if ((state.days[dayKey(i)] || 0) >= g) s++; else break; }
    return s;
  }
  const todayXp = () => state.days[today()] || 0;
  // longest run of days with the goal met (last 400 days), kept as the record
  function bestStreak() {
    let best = 0, run = 0;
    for (let i = 400; i >= 0; i--) { if ((state.days[dayKey(i)] || 0) >= state.goal) best = Math.max(best, ++run); else run = 0; }
    state.bestStreak = Math.max(state.bestStreak || 0, best);
    return state.bestStreak;
  }
  // what was done each day, for the profile's week card: l lessons, g games, f new facts, i islands; three weeks kept
  function dayStat(k, isl) {
    const st = state.st || (state.st = {}), keep = new Set([...Array(21)].map((_, i) => dayKey(i)));
    Object.keys(st).forEach((x) => { if (!keep.has(x)) delete st[x]; });
    const d = st[today()] || (st[today()] = { l: 0, g: 0, f: 0, i: [] });
    if (k) d[k]++;
    if (isl && !d.i.includes(isl)) d.i.push(isl);
  }

  // ---------- helpers ----------
  // Japanese: the pieces glued by the code end with Latin . ? ! — after a Japanese letter they become 。？！
  const jaDots = (h) => (LANG !== 'ja' ? h : h.replace(/([ぁ-んァ-ヶー々一-龠」）])((?:<\/b>)?)([.?!])(?=\s|<|$)/g, (m, a, b, c) => a + b + { '.': '。', '?': '？', '!': '！' }[c]).replace(/。 /g, '。'));
  // quotes and full stops of the set's language; for every text the code puts on the page
  const loc = (h) => { h = jaDots(h); return L10N.q[0] !== '«' ? h.replace(/«/g, L10N.q[0]).replace(/»/g, L10N.q[1]) : h; };
  const $ = (h) => { const t = document.createElement('template'); t.innerHTML = loc(h).trim(); return t.content.firstChild; };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a, n) => shuffle(a).slice(0, n);
  const one = (a) => a[Math.floor(Math.random() * a.length)];
  const flag = (id) => 'flags/' + id + '.svg';
  const C = (id) => COUNTRIES[id];
  const nm = (id) => COUNTRIES[id].name[LANG] || COUNTRIES[id].name.ru;
  const cap = (id) => COUNTRIES[id].capital[LANG];
  const curw = (id) => (COUNTRIES[id].currency || {})[LANG];
  // «доллар США» / «US dollar»: one family of currencies is never right and wrong in one question
  const curBase = (w) => { if (L10N.curBase) return String(w).replace(L10N.curBase, ''); const p = String(w).split(' '); return L10N.curLast ? p[p.length - 1] : p[0]; };
  // a question about x: «prefix x?» in most languages; where x does not come last the translation says where it stands (%s)
  const qx = (p, x) => (p.includes('%s') ? p.replace('%s', () => x) : p + x + '?') + '</div>';
  const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, L10N.sep);
  // area: km² in the Russian set, square miles in the American one
  const areaStr = (km) => fmt(EN ? Math.round(km * 0.386102) : km) + (EN ? ' sq mi' : _t(' км²'));
  function starsHtml(n) { let s = ''; for (let i = 0; i < 3; i++) s += i < n ? '★' : '<span class="off">★</span>'; return s; }
  function toast(msg, ms) { const t = $('<div class="toast">' + esc(msg) + '</div>'); app.appendChild(t); setTimeout(() => t.remove(), ms || 1400); }
  function sky(el) { el.style.backgroundImage = 'url(' + ART.sky + ')'; return el; }
  function show(el) { app.innerHTML = ''; app.appendChild(el); return el; }
  const flagImg = (id, cls) => '<img class="' + (cls || 'q-flag') + '" alt="" src="' + flag(id) + '">';

  function preload(url) { return new Promise((res) => { const i = new Image(); i.onload = () => res(true); i.onerror = () => res(false); i.src = url; }); }
  async function resolveArt() {
    for (const k of Object.keys(ART_REMOTE)) ART[k] = LOCAL_ART && !ART_REMOTE[k].startsWith('img/') ? 'art/' + k + '.webp' : ART_REMOTE[k];
    await Promise.all(Object.keys(ART).filter((k) => !k.startsWith('cards_')).map((k) => preload(ART[k]).then((ok) => { if (!ok && ART_REMOTE[k].startsWith('img/')) delete ART[k]; })));
    Object.keys(ART).filter((k) => k.startsWith('cards_')).forEach((k) => preload(ART[k])); // warm up, don't block
    app.style.backgroundImage = 'url(' + ART.sky + ')';
  }

  // distractor countries: same region & similar tier first, then anything
  function distractors(id, n, filter) {
    const c = C(id);
    const ok = (x) => x.id !== id && (!filter || filter(x));
    let pool = LIST.filter((x) => ok(x) && x.region === c.region && Math.abs(x.tier - c.tier) <= 1);
    if (pool.length < n) pool = pool.concat(LIST.filter((x) => ok(x) && !pool.includes(x)));
    return pick(pool, n).map((x) => x.id);
  }
  // lookalike flags: «Чей это флаг?» puts a twin among the options (one for easy countries, two otherwise)
  const FLAG_TWINS = [['td', 'ro', 'ad', 'md'], ['id', 'mc', 'pl'], ['nl', 'lu', 'ru', 'hr'], ['au', 'nz'], ['ie', 'ci', 'it'], ['ml', 'sn', 'gn', 'cm'], ['no', 'is', 'dk', 'fi', 'se'], ['si', 'sk', 'ru', 'rs'], ['co', 'ec', 've'], ['ht', 'li'], ['eg', 'iq', 'sy', 'ye'], ['jo', 'kw', 'ae', 'sd'], ['qa', 'bh'], ['my', 'us', 'lr'], ['hn', 'ni', 'sv', 'gt'], ['at', 'lv']];
  // flags that look the same in the game (checked by tools/check_flags.mjs): never in one question or one «Соедини пары»
  const FLAG_SAME = [['id', 'mc'], ['td', 'ro']];
  const sameFlag = (a, b) => FLAG_SAME.some((g) => g.includes(a) && g.includes(b));
  const FLAG_NOTE = { id: _t('Почти как флаг Монако, но длиннее: 2:3, а у Монако 4:5.'), mc: _t('Почти как флаг Индонезии, но короче: 4:5, а у Индонезии 2:3.'), td: _t('Почти как флаг Румынии: синий у Чада темнее, а жёлтый ближе к оранжевому.'), ro: _t('Почти как флаг Чада: синий у Румынии светлее, а жёлтый чище.') };
  function flagDistractors(id, n) {
    const g = FLAG_TWINS.find((t) => t.includes(id));
    const tw = g ? pick(g.filter((x) => x !== id && COUNTRIES[x] && !sameFlag(id, x)), Math.min(C(id).tier >= 2 ? 2 : 1, n)) : [];
    const out = [];
    for (const x of tw.concat(distractors(id, n + tw.length + 4))) if (!out.includes(x) && ![id].concat(out).some((y) => sameFlag(x, y))) out.push(x);
    return out.slice(0, n);
  }
  // capitals people often mistake for the real one: the biggest or the former capital
  const CAP_TRAP = { au: _t('Сидней'), ca: _t('Торонто'), tr: _t('Стамбул'), br: _t('Рио-де-Жанейро'), ng: _t('Лагос'), pk: _t('Карачи'), ch: _t('Цюрих'), nz: _t('Окленд'), us: _t('Нью-Йорк'), in: _t('Мумбаи'), ma: _t('Касабланка'), vn: _t('Хошимин'), kz: _t('Алматы'), mm: _t('Янгон'), tz: _t('Дар-эс-Салам'), ci: _t('Абиджан'), ec: _t('Гуаякиль'), ae: _t('Дубай'), cn: _t('Шанхай'), bj: _t('Котону'), bz: _t('Белиз'), jp: _t('Киото'), bi: _t('Бужумбура'), mw: _t('Блантайр'), cm: _t('Дуала'), sa: _t('Джидда') };
  const capWrong = (id) => { const w = distractors(id, 3, (x) => !!x.capital[LANG]).map(cap); const t = CAP_TRAP[id]; if (t && !w.includes(t)) w[0] = t; return w; };
  // n distinct values from a pool, none equal to `not`
  function distinctVals(pool, not, n) {
    const seen = new Set([not]), out = [];
    for (const v of shuffle(pool)) { if (v && !seen.has(v)) { seen.add(v); out.push(v); if (out.length >= n) break; } }
    return out;
  }
  const CONTINENTS = [_t('Европа'), _t('Азия'), _t('Африка'), _t('Северная Америка'), _t('Южная Америка'), _t('Океания')];
  const areaRank = () => { if (!areaRank.r) { areaRank.r = {}; LIST.slice().sort((a, b) => b.area - a.area).forEach((x, i) => (areaRank.r[x.id] = i + 1)); } return areaRank.r; };

  // ---------- task builders (each returns a generic task) ----------
  // choice: { kind:'choice', item, q (html), opts:[{text|img}], ok (index), right (text) }
  // grid:   { kind:'grid', item, q, opts:[flag ids], ok, right }
  // tf:     { kind:'tf', item, q, truth, right }
  // pairs:  { kind:'pairs', title, sub, pairs:[{l,r}] (html) }
  function choice(item, q, rightText, wrongTexts, extra) {
    const texts = shuffle([rightText].concat(wrongTexts.slice(0, 3)));
    return Object.assign({ kind: 'choice', item, q, opts: texts.map((t) => ({ text: t })), ok: texts.indexOf(rightText), right: rightText }, extra || {});
  }
  function qcard(inner) { return inner; }
  // context of the question on screen, for the «i» error report button (report.js)
  const qref = (o) => { window.ISL_Q = o; };

  const T = {
    flags: {
      learn: (id) => ({ img: flagImg(id, 'big-flag'), title: nm(id), lines: [_t('Это флаг страны <b>') + esc(nm(id)) + '</b>.', _t('Часть света: ') + esc(C(id).continent) + '.' + (cap(id) ? _t(' Столица: ') + esc(cap(id)) + '.' : '')].concat(FLAG_NOTE[id] ? [esc(FLAG_NOTE[id])] : []) }),
      icon: (id) => '<img alt="" src="' + flag(id) + '">',
      q1: (id) => choice('flags:' + id, _t('<div class="q-text">Чей это флаг?</div>') + flagImg(id), nm(id), flagDistractors(id, 3).map(nm)),
      q2: (id) => { const opts = shuffle([id].concat(flagDistractors(id, 3))); return { kind: 'grid', item: 'flags:' + id, q: _t('<div class="q-text">Найди флаг:<br>') + esc(nm(id)) + '</div>', opts, ok: opts.indexOf(id), right: nm(id) }; },
      has3: (id) => !!cap(id),
      q3: (id) => choice('flags:' + id, _t('<div class="q-text">Назови столицу страны с этим флагом</div>') + flagImg(id), cap(id), capWrong(id)),
      tf: (id) => { const truth = Math.random() < 0.5; const other = truth ? id : flagDistractors(id, 1)[0]; return { kind: 'tf', item: 'flags:' + id, q: flagImg(id) + _t('<div class="q-text">Это флаг страны <b>') + esc(nm(other)) + '</b></div>', truth, right: _t('это флаг страны ') + nm(id) }; },
      pairs: (ids) => { const u = ids.filter((id, i) => !ids.slice(0, i).some((x) => sameFlag(x, id))); return u.length >= 3 ? { kind: 'pairs', title: _t('Соедини пары'), sub: _t('флаг — страна'), pairs: u.map((id) => ({ l: '<img alt="" src="' + flag(id) + '">', r: esc(nm(id)) })) } : null; },
    },
    capitals: {
      learn: (id) => ({ img: flagImg(id, 'big-flag'), title: cap(id), lines: [_t('Столица страны <b>') + esc(nm(id)) + '</b> — <b>' + esc(cap(id)) + '</b>.', _t('Часть света: ') + esc(C(id).continent) + '.'] }),
      icon: (id) => '<img alt="" src="' + flag(id) + '">',
      q1: (id) => choice('capitals:' + id, flagImg(id, 'q-flag small') + qx(_t('<div class="q-text">Столица страны<br>'), esc(nm(id))), cap(id), capWrong(id)),
      q2: (id) => choice('capitals:' + id, '<div class="q-text">' + esc(cap(id)) + _t(' — столица какой страны?</div>'), nm(id), distractors(id, 3, (x) => !!x.capital[LANG]).map(nm)),
      has3: (id) => !!cap(id),
      q3: (id) => choice('capitals:' + id, qx(_t('<div class="q-text">В какой части света находится столица<br>'), esc(cap(id))), C(id).continent, distinctVals(CONTINENTS, C(id).continent, 3)),
      tf: (id) => { const truth = Math.random() < 0.5; const trap = !truth && CAP_TRAP[id] && Math.random() < 0.6; const other = truth ? id : distractors(id, 1, (x) => !!x.capital[LANG])[0]; return { kind: 'tf', item: 'capitals:' + id, q: flagImg(id) + _t('<div class="q-text">Столица страны ') + esc(nm(id)) + ' — <b>' + esc(trap ? CAP_TRAP[id] : cap(other)) + '</b></div>', truth, right: _t('столица — ') + cap(id) }; },
      pairs: (ids) => ({ kind: 'pairs', title: _t('Соедини пары'), sub: _t('страна — столица'), pairs: ids.map((id) => ({ l: esc(nm(id)), r: esc(cap(id)) })) }),
    },
    geo: {
      learn: (id) => {
        const c = C(id);
        const nb = c.borders.slice(0, 4).map(nm);
        return { img: flagImg(id, 'big-flag'), title: nm(id), lines: [
          _t('Часть света: <b>') + esc(c.continent) + '</b> (' + esc(c.sub) + ').',
          c.borders.length ? _t('Соседи: ') + esc(nb.join(', ')) + (c.borders.length > 4 ? _t(' и другие') : '') + '.' : _t('Сухопутных соседей нет.'),
          c.landlocked ? _t('Выхода к морю <b>нет</b>.') : _t('Выход к морю <b>есть</b>.')] };
      },
      icon: (id) => '<img alt="" src="' + flag(id) + '">',
      q1: (id) => choice('geo:' + id, flagImg(id, 'q-flag small') + qx(_t('<div class="q-text">В какой части света страна '), esc(nm(id))), C(id).continent, distinctVals(CONTINENTS, C(id).continent, 3)),
      q2: (id) => {
        const c = C(id);
        if (!c.borders.length) return T.geo.q1(id);
        const nb = one(c.borders);
        const wrong = distractors(id, 12, (x) => !c.borders.includes(x.id)).slice(0, 3);
        return choice('geo:' + id, flagImg(id, 'q-flag small') + qx(_t('<div class="q-text">С какой страной граничит '), esc(nm(id))), nm(nb), wrong.map(nm));
      },
      // which country is not a neighbour: three real neighbours and a country of the same region that has no border with it
      has3: (id) => C(id).borders.filter((x) => COUNTRIES[x]).length >= 3,
      q3: (id) => {
        const nb = pick(C(id).borders.filter((x) => COUNTRIES[x]), 3);
        const far = distractors(id, 1, (x) => !C(id).borders.includes(x.id))[0];
        return choice('geo:' + id, flagImg(id, 'q-flag small') + qx(_t('<div class="q-text">Какая страна НЕ граничит со страной '), esc(nm(id))), nm(far), nb.map(nm));
      },
      tf: (id) => ({ kind: 'tf', item: 'geo:' + id, q: flagImg(id) + _t('<div class="q-text">У страны ') + esc(nm(id)) + _t(' есть выход к морю</div>'), truth: !C(id).landlocked, right: C(id).landlocked ? _t('выхода к морю нет') : _t('выход к морю есть') }),
      pairs: null,
    },
    money: {
      learn: (id) => ({ img: flagImg(id, 'big-flag'), title: curw(id), lines: [_t('Валюта страны <b>') + esc(nm(id)) + '</b> — <b>' + esc(curw(id)) + '</b>.', _t('Часть света: ') + esc(C(id).continent) + '.'] }),
      icon: (id) => '<img alt="" src="' + flag(id) + '">',
      q1: (id) => choice('money:' + id, flagImg(id, 'q-flag small') + qx(_t('<div class="q-text">Какая валюта в стране '), esc(nm(id))), curw(id), distinctVals(LIST.map((x) => curw(x.id)).filter((w) => w && curBase(w) !== curBase(curw(id))), curw(id), 3)),
      q2: (id) => {
        const w = curw(id), base = curBase(w);
        const wrong = distractors(id, 30, (x) => x.currency && curw(x.id) && curBase(curw(x.id)) !== base).slice(0, 3);
        return choice('money:' + id, _t('<div class="q-text">В какой стране платят<br>«') + esc(w) + '»?</div>', nm(id), wrong.map(nm));
      },
      has3: (id) => !!cap(id),
      q3: (id) => {
        const w = curw(id), base = curBase(w);
        const wrong = distractors(id, 30, (x) => !!x.capital[LANG] && x.currency && curw(x.id) && curBase(curw(x.id)) !== base).slice(0, 3);
        return choice('money:' + id, _t('<div class="q-text">В какой столице платят<br>«') + esc(w) + '»?</div>', cap(id), wrong.map(cap));
      },
      tf: (id) => {
        const truth = Math.random() < 0.5;
        const w = truth ? curw(id) : distinctVals(LIST.map((x) => curw(x.id)).filter((v) => v && curBase(v) !== curBase(curw(id))), curw(id), 1)[0];
        return { kind: 'tf', item: 'money:' + id, q: flagImg(id) + _t('<div class="q-text">В стране ') + esc(nm(id)) + _t(' платят <b>«') + esc(w) + '»</b></div>', truth, right: _t('валюта — ') + curw(id) };
      },
      pairs: (ids) => {
        const seen = new Set(); const u = ids.filter((id) => { const b = curw(id); if (seen.has(b)) return false; seen.add(b); return true; });
        return u.length >= 3 ? { kind: 'pairs', title: _t('Соедини пары'), sub: _t('страна — валюта'), pairs: u.slice(0, 4).map((id) => ({ l: esc(nm(id)), r: esc(curw(id)) })) } : null;
      },
    },
    bigger: {
      learn: (id) => ({ img: flagImg(id, 'big-flag'), title: nm(id), lines: [_t('Площадь: <b>') + areaStr(C(id).area) + '</b>.', _t('Место в мире по площади: <b>') + areaRank()[id] + _t('</b> из ') + LIST.length + '.'] }),
      icon: (id) => '<img alt="" src="' + flag(id) + '">',
      q1: (id) => {
        const a = C(id).area;
        const pool = LIST.filter((x) => x.id !== id && (x.area > a * 1.5 || x.area < a / 1.5) && x.tier <= Math.max(C(id).tier, 2));
        const o = one(pool.length ? pool : LIST.filter((x) => x.id !== id));
        const big = a > o.area ? id : o.id;
        const pair = shuffle([id, o.id]);
        return { kind: 'grid', item: 'bigger:' + id, q: _t('<div class="q-text">Какая страна больше по площади?</div><div class="sub">') + esc(nm(pair[0])) + _t(' или ') + esc(nm(pair[1])) + '</div>', opts: pair, ok: pair.indexOf(big), right: nm(big) + ' (' + areaStr(C(big).area) + ')', labels: true };
      },
      q2: (id) => {
        const opts = shuffle([id].concat(pick(LIST.filter((x) => x.id !== id && x.region === C(id).region && x.area < C(id).area / 1.3), 3).map((x) => x.id)));
        if (opts.length < 4) return T.bigger.q1(id);
        const big = opts.reduce((m, x) => (C(x).area > C(m).area ? x : m), opts[0]);
        return { kind: 'grid', item: 'bigger:' + big, q: _t('<div class="q-text">Какая из этих стран самая большая?</div>'), opts, ok: opts.indexOf(big), right: nm(big), labels: true };
      },
      // enough smaller (q2) or bigger (q3) countries in the same region to choose from; otherwise q1 is asked instead
      has2: (id) => LIST.filter((x) => x.region === C(id).region && x.area < C(id).area / 1.3).length >= 3,
      has3: (id) => LIST.filter((x) => x.region === C(id).region && x.area > C(id).area * 1.3).length >= 3,
      q3: (id) => {
        const opts = shuffle([id].concat(pick(LIST.filter((x) => x.id !== id && x.region === C(id).region && x.area > C(id).area * 1.3), 3).map((x) => x.id)));
        if (opts.length < 4) return T.bigger.q1(id);
        return { kind: 'grid', item: 'bigger:' + id, q: _t('<div class="q-text">Какая из этих стран самая маленькая?</div>'), opts, ok: opts.indexOf(id), right: nm(id), labels: true };
      },
      tf: (id) => {
        const o = one(LIST.filter((x) => x.id !== id && (x.area > C(id).area * 1.5 || x.area < C(id).area / 1.5)));
        const truth = C(id).area > o.area;
        return { kind: 'tf', item: 'bigger:' + id, q: flagImg(id) + '<div class="q-text">' + esc(nm(id)) + _t(' больше, чем ') + esc(nm(o.id)) + '</div>', truth, right: nm(id) + ': ' + areaStr(C(id).area) + ', ' + nm(o.id) + ': ' + areaStr(o.area) };
      },
      pairs: null,
    },
  };
  // fact decks (space, animals)
  // card pictures: one sprite sheet per fact deck (cells in data order)
  const SPRITES = { space: { key: 'cards_space', cols: 6, rows: 6 }, animals: { key: 'cards_animals', cols: 7, rows: 7, n: 45 }, lit: { key: 'cards_lit', cols: 6, rows: 6 }, hist: { key: 'cards_hist', cols: 6, rows: 6 }, art: { key: 'cards_art', cols: 6, rows: 6 }, science: { key: 'cards_science', cols: 6, rows: 6 }, dino: { key: 'cards_dino', cols: 6, rows: 6 }, sport: { key: 'cards_sport', cols: 6, rows: 6 }, ocean: { key: 'cards_ocean', cols: 6, rows: 6 }, body: { key: 'cards_body', cols: 6, rows: 6 }, inv: { key: 'cards_inv', cols: 6, rows: 6 } };
  const FIDX = {};
  // cards about a real work of art show the work itself (public domain): a painting of the Gallery, or a photo from
  // the sheet cards_real (sculptures and buildings, sources in CREDITS.md)
  const REAL = { 'art:mona': 'mona', 'art:starry': 'starry', 'art:bogatyri': 'bogatyrs', 'art:bears': 'pinemorning', 'art:wave': 'ninthwave', 'art:rooks': 'rooks', 'art:malevich': 'blacksquare', 'art:rembrandt': 'nightwatch', 'art:monet': 'impression', 'art:leonardo': 'lastsupper', 'art:repin': 'burlaki', 'art:brullov': 'pompeii', 'art:surikov': 'morozova', 'art:serov': 'peaches', 'art:levitan': 'eternal', 'art:kuindzhi': 'dnieper', 'art:vermeer': 'pearl', 'art:hokusai': 'greatwave', 'art:munch': 'scream', 'art:raphael': 'sistine', 'art:klimt': 'kiss', 'hist:pompeii': 'pompeii' };
  const REAL_PHOTO = { 'art:venus': 0, 'art:thinker': 1, 'art:horseman': 2, 'art:basil': 3, 'art:tajmahal': 4, 'art:hermitage': 5, 'art:michelangelo': 6, 'hist:pyramid': 7, 'hist:wall': 8, 'hist:eiffel': 9, 'hist:liberty': 10 };
  // English set: real pictures of American cards (public domain or free licence, sources in CREDITS.md) on the sheet
  // named in data/en/real.json: { sheet, cols, items: { 'deck:id': cell } }. Only cards listed there use it.
  let REAL_EN = null;
  function realPic(key, cls) {
    const u = REAL_EN && REAL_EN.items && REAL_EN.items[key];
    if (u != null && REAL_EN.sheet) { const c = REAL_EN.cols || 12; return '<span class="pic real ' + cls + '" style="background-image:url(' + REAL_EN.sheet + ');background-size:' + c * 100 + '% ' + c * 100 + '%;background-position:' + (u % c) / (c - 1) * 100 + '% ' + Math.floor(u / c) / (c - 1) * 100 + '%"></span>'; }
    const r = REAL[key];
    if (r) { const p = GALLERY.find((x) => x.id === r); if (!p || !ART.gal_a) return null; const [sheet, k] = galCell(p); return '<span class="pic real ' + cls + '" style="background-image:url(' + sheet + ');background-size:600% 600%;background-position:' + (k % 6) / 5 * 100 + '% ' + Math.floor(k / 6) / 5 * 100 + '%"></span>'; }
    const i = REAL_PHOTO[key];
    if (i === undefined || !ART.cards_real) return null;
    return '<span class="pic real ' + cls + '" style="background-image:url(' + ART.cards_real + ');background-size:600% 600%;background-position:' + (i % 6) / 5 * 100 + '% ' + Math.floor(i / 6) / 5 * 100 + '%"></span>';
  }
  // shared cards without a drawn picture: a real one from data/common.json ({ deck: { sheet, cols, items } }), the same in every set
  // unless the set has its own under 'lang/deck:id'
  let COMMON = null;
  function commonPic(key, cls) {
    const c = COMMON && COMMON[key.split(':')[0]], u = c && (c.items[LANG + '/' + key] ?? c.items[key]); // 'ja/deck:id': a set whose card with this id is about something else
    if (u == null) return null;
    const n = c.cols, k = n > 1 ? n - 1 : 1;
    return '<span class="pic real ' + cls + '" style="background-image:url(' + c.sheet + ');background-size:' + n * 100 + '% ' + n * 100 + '%;background-position:' + (u % n) / k * 100 + '% ' + Math.floor(u / n) / k * 100 + '%"></span>';
  }
  function pic(deck, id, cls, emo) {
    const real = realPic(deck + ':' + id, cls); if (real) return real;
    const sp = SPRITES[deck], i = FIDX[deck + ':' + id];
    if (!sp || !ART[sp.key] || i === undefined || i >= (sp.n || sp.cols * sp.rows)) return commonPic(deck + ':' + id, cls) || emo; // cards added after the sheet was drawn (n cells): a common picture or the emoji
    const x = (i % sp.cols) / (sp.cols - 1) * 100, y = Math.floor(i / sp.cols) / (sp.rows - 1) * 100;
    return '<span class="pic ' + cls + '" style="background-image:url(' + ART[sp.key] + ');background-size:' + sp.cols * 100 + '% ' + sp.rows * 100 + '%;background-position:' + x + '% ' + y + '%"></span>';
  }
  // «почему так»: explanation of a question. Own x in the deck, then data/why.json (by question text), then the card's fact.
  let WHY = {};
  function qWhy(deck, id, q) { return q.x || WHY[deck + '|' + q.q] || FACTS[deck + ':' + id].fact; }
  const stripTags = (s) => String(s).replace(/<[^>]+>/g, '');
  function whyOf(t) {
    if (t.why) return t.why;
    if (!t.item) return '';
    const [d, id] = t.item.split(':');
    if (d === 'math') return MT[id] ? MT[id].learn.join(' ') : '';
    if (FACTS[t.item]) return FACTS[t.item].fact;
    try { return T[d].learn(id).lines.map(stripTags).join(' '); } catch (e) { return ''; }
  }
  // feedback sheet with the explanation and a «Дальше» button (the player reads at their own pace)
  function whySheet(fb, cls, head, t, btn, next, note) {
    const w = whyOf(t);
    fb.className = 'feedback show sheet ' + cls;
    fb.innerHTML = loc('<div class="fb-head">' + head + '</div>' + (w ? '<p class="why">💡 ' + esc(w) + '</p>' : '') + (note ? '<small>' + esc(note) + '</small>' : '') + '<button class="btn primary">' + btn + '</button>');
    fb.querySelector('.btn').onclick = next;
  }
  function factDeck(deck) {
    const F = (id) => FACTS[deck + ':' + id];
    const P = (id, cls, emo) => pic(deck, id, cls, emo);
    // numbers of the questions in use: "o":1 marks an old question that repeats another card, it stays only for duels and questions of the day (CORE)
    const live = (id) => { const a = F(id).qs.map((_, i) => i), b = CORE ? a : a.filter((i) => !F(id).qs[i].o); return b.length ? b : a; };
    const hard = (id) => { const h = F(id).qh; return h && (CORE || !h.o) ? h : null; };
    return {
      learn: (id) => ({ img: P(id, 'lg', '<div class="big-emoji">' + F(id).e + '</div>'), title: F(id).name, lines: [esc(F(id).fact)] }),
      icon: (id) => P(id, 'xs', '<span class="emo">' + F(id).e + '</span>'),
      // every question carries its level lv (1–4, see LEVELS.md) and a stable key qk for answer stats
      ask: (id, qi) => { const it = F(id), q = qi === 'h' ? it.qh : it.qs[qi]; const w = qWhy(deck, id, q); return choice(deck + ':' + id, P(id, 'md', '<div class="big-emoji sm">' + it.e + '</div>') + '<div class="q-text">' + esc(q.q) + '</div>', q.a, shuffle(q.w), Object.assign({ why: w, lv: q.lv || (qi === 'h' ? 3 : 2), qk: deck + '|' + id + '|' + qi }, qi === 'h' ? { deep: w !== it.fact } : {})); },
      q1: (id) => T[deck].ask(id, live(id)[0]),
      // q2: the second question or, when it was shown more recently, one of those added later (qs[2] and on)
      q2: (id) => { const a = live(id); return T[deck].ask(id, a.length < 2 ? a[0] : CORE ? 1 : freshPick(a.slice(1), 1, (i) => deck + '|' + id + '|' + i)[0]); },
      q3: (id) => T[deck].ask(id, hard(id) ? 'h' : live(id)[1] || live(id)[0]),
      hasHard: (id) => !!hard(id),
      vars: (id) => live(id).map((i) => ({ lv: F(id).qs[i].lv || 2, n: F(id).qs[i].n, k: deck + '|' + id + '|' + i, make: () => T[deck].ask(id, i) })).concat(hard(id) ? [{ lv: F(id).qh.lv || 3, k: deck + '|' + id + '|h', make: () => T[deck].ask(id, 'h') }] : []).filter((v) => !CORE || !v.n),
      tf: (id) => {
        const i = freshPick(live(id), 1, (j) => deck + '|' + id + '|' + j)[0], q = F(id).qs[i]; const truth = Math.random() < 0.5; const ans = truth ? q.a : one(q.w);
        return { kind: 'tf', item: deck + ':' + id, lv: q.lv || 2, qk: deck + '|' + id + '|' + i + 'tf', why: qWhy(deck, id, q), q: P(id, 'md', '<div class="big-emoji sm">' + F(id).e + '</div>') + '<div class="q-text" style="font-size:18px">' + esc(q.q) + '</div><div class="q-text">— ' + esc(ans) + '</div>', truth, right: q.a };
      },
      // pairs check knowledge, not symbols: a card and a short fact about it (year, number, person, name), one kind
      // per task so every answer on the right looks plausible for every card on the left
      pairs: (ids) => {
        // only questions that read as a plain fact without the question text: who, where, when, what is it called
        const KR = {
          ru: [/\bне\b|НЕ|кроме|лишн|неправ|тот же|вместе|соперни|помог|друг|больше всего|меньше всего|назв|прозв|имя|основа|половин|часть/, /^В каком году/, /^(Где|В какой стране|Из какой страны|В каком городе) .*(появил|изобр[её]л|придума|родил|находится|стоит|живут|живёт|обита|хранится|построил|начал)/, /^Кто (написал|снял|нарисовал|изобр[её]л|создал|сочинил|открыл|построил|придумал|основал|автор|первым|первой)/],
          en: [/\bnot\b|NOT|except|odd one|wrong|same|together|rival|help|friend|most|least|call|nickname|name|found|half|part/i, /^(In )?what year\b/i, /^(Where|In which country|In what country|From which country|In which city|In what city)\b.*\b(appear|invent|creat|born|located|stand|live|found|kept|built|begin|began|start)/i, /^Who (wrote|directed|painted|invented|created|composed|discovered|built|came up|founded|was the first)/],
          es: [/\bno\b|NO|excepto|sobra|incorrect|mismo|misma|junt|rival|ayud|amig|\bmás\b|menos|llam|apodo|nombre|fund|mitad|parte/i, /^¿En qué año\b/i, /^¿(Dónde|En qué país|De qué país|En qué ciudad)\b.*\b(apareci|surgi|invent|cre[óa]|naci|está|se encuentra|viv|guarda|constru|empez|comenz)/i, /^¿Quién (escribió|dirigió|pintó|inventó|creó|compuso|descubrió|construyó|ideó|fundó|fue el primer|fue la primera)/],
          pt: [/\bnão\b|NÃO|exceto|sobra|errad|mesm|junt|rival|ajud|amig|\bmais\b|menos|cham|apelid|nome|fund|metade|parte/i, /^Em que ano\b/i, /^(Onde|Em que país|De que país|Em que cidade)\b.*\b(surgi|aparec|invent|cri|nasc|fica|está|viv|guardad|constru|começ)/i, /^Quem (escreveu|dirigiu|pintou|inventou|criou|compôs|descobriu|construiu|fundou|foi o primeiro|foi a primeira)/],
          de: [/\bnicht\b|NICHT|außer|passt nicht|falsch|gleich|zusammen|rival|half|hilf|freund|meist|wenigst|heißt|nennt|spitzname|name|gegründet|hälfte|teil/i, /^In welchem Jahr\b/i, /^(Wo|In welchem Land|Aus welchem Land|In welcher Stadt)\b.*\b(entstand|erfunden|erfand|geboren|liegt|steht|leb|aufbewahrt|gebaut|begann|beginnt)/i, /^Wer (schrieb|drehte|malte|erfand|schuf|komponierte|entdeckte|baute|gründete|war der erste|war die erste)/],
          ja: [/ない|以外|まちがい|誤|同じ|一緒|ライバル|助け|友|もっとも|最も|いちばん|一番|呼ば|呼ぶ|名前|別名|半分/, /何年/, /(どこ|どの国|どの都市|何という国).*(生まれ|発明|誕生|ある|住|建|始ま|発祥|見られ|描か)|(生まれ|発明|誕生|ある|住|建|始ま|発祥).*(どこ|どの国|どの都市)/, /(書いた|描いた|発明した|作った|つくった|作曲した|発見した|建てた|考えた|監督した|最初に.*した)(の|人|人物|作家|画家|監督)*は(だれ|誰)/],
          ko: [/않|아닌|없|제외|틀린|같은|함께|라이벌|도운|친구|가장|부르|불리|이름|별명|절반/, /몇 년/, /(어디|어느 나라|어느 도시).*(태어|발명|생겨|있|살|지어|시작|만들)|(태어|발명|생겨|있|사는|지어|시작|만들).*(어디|어느 나라|어느 도시)/, /(쓴|그린|발명한|만든|작곡한|발견한|세운|생각해 낸|감독한|처음.*한) (사람|작가|화가|감독|인물)[은는] 누구/],
        }[LANG];
        const kindOf = (q) => KR[0].test(q.q) ? null : KR[1].test(q.q) && /^\d{3,4}/.test(q.a) ? 'year' : KR[2].test(q.q) ? 'where' : KR[3].test(q.q) ? 'who' : null;
        const by = {};
        ids.forEach((id) => {
          const it = F(id), name = it.name.toLowerCase();
          it.qs.map((q, i) => ({ id, q, i })).filter((x) => x.q.a.length <= 30 && !x.q.a.toLowerCase().includes(name) && !name.includes(x.q.a.toLowerCase()))
            .sort((a, b) => (a.q.lv || 2) - (b.q.lv || 2)).forEach((x) => { const k = kindOf(x.q); if (!k) return; (by[k] = by[k] || {}); if (!by[k][id]) by[k][id] = x; });
        });
        const kinds = Object.keys(by).map((k) => [k, Object.values(by[k])]).filter(([, v]) => new Set(v.map((x) => x.q.a)).size >= 3).sort((a, b) => b[1].length - a[1].length);
        // no plain facts to pair: an ordinary question instead. Never «card picture — card title»: that is guessing by the drawing
        if (!kinds.length) return null;
        const [k, v] = kinds[0], seen = new Set(), got = [];
        shuffle(v).forEach((x) => { if (got.length < 4 && !seen.has(x.q.a)) { seen.add(x.q.a); got.push(x); } });
        return { kind: 'pairs', title: _t('Соедини пары'), sub: { year: _t('что — в каком году'), where: _t('что — где'), who: _t('что — кто') }[k], lv: Math.max(...got.map((x) => x.q.lv || 2)), pairs: got.map((x) => ({ l: esc(F(x.id).name), r: esc(x.q.a) })) };
      },
    };
  }

  // ---------- math deck: procedural tasks by topic ----------
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const ROMAN = (n) => { const m = [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']]; let s = ''; for (const [v, r] of m) while (n >= v) { s += r; n -= v; } return s; };
  const isPrime = (n) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
  // each topic: gen() -> { q, a, w:[3 wrong] } with numeric answers turned to strings
  function near(a, spread, n) { const s = new Set(); let g = 0; while (s.size < n && g++ < 200) { const v = a + R(-spread, spread); if (v !== a && v >= 0) s.add(v); } return [...s].map(String); }
  const MATH = [
    { id: 'add20', e: '➕', name: _t('Сложение до 20'), learn: [_t('Складывай через десяток: 8 + 5 = 8 + 2 + 3 = 13.'), _t('От перестановки слагаемых сумма не меняется: 3 + 9 = 9 + 3.')], gen: () => { const a = R(2, 12), b = R(2, 20 - a); return { q: a + ' + ' + b, a: a + b }; } },
    { id: 'sub20', e: '➖', name: _t('Вычитание до 20'), learn: [_t('Вычитай через десяток: 14 − 6 = 14 − 4 − 2 = 8.'), _t('Проверка: 8 + 6 = 14, значит, ответ верный.')], gen: () => { const a = R(8, 20), b = R(2, a - 1); return { q: a + ' − ' + b, a: a - b }; } },
    { id: 'add100', e: '💯', name: _t('Сложение и вычитание до 100'), learn: [_t('Считай отдельно десятки и единицы: 47 + 25 = 60 + 12 = 72.'), _t('Вычитание: 83 − 27 = 83 − 30 + 3 = 56.')], gen: () => { if (Math.random() < 0.5) { const a = R(11, 70), b = R(11, 99 - a); return { q: a + ' + ' + b, a: a + b }; } const a = R(30, 99), b = R(11, a - 5); return { q: a + ' − ' + b, a: a - b }; } },
    { id: 'mul25', e: '✖️', name: _t('Таблица умножения на 2–5'), learn: [_t('Умножение — это сложение одинаковых чисел: 4 × 3 = 4 + 4 + 4 = 12.'), _t('Умножение на 5 — половина умножения на 10: 5 × 7 = 70 : 2 = 35.')], gen: () => { const a = R(2, 5), b = R(2, 10); return { q: a + ' × ' + b, a: a * b, spread: a }; } },
    { id: 'mul69', e: '🔢', name: _t('Таблица умножения на 6–9'), learn: [_t('Умножение на 9: 9 × 7 = 70 − 7 = 63.'), _t('Знай пары: 6 × 7 = 42, 7 × 8 = 56, 8 × 8 = 64.')], gen: () => { const a = R(6, 9), b = R(2, 10); return { q: a + ' × ' + b, a: a * b, spread: a }; } },
    { id: 'div', e: '➗', name: _t('Деление'), learn: [_t('Деление — обратное умножению: 56 : 8 = 7, потому что 7 × 8 = 56.'), _t('На ноль делить нельзя!')], gen: () => { const b = R(2, 9), c = R(2, 10); return { q: b * c + L10N.div + b, a: c, spread: 3 }; } },
    { id: 'order', e: '🧮', name: _t('Порядок действий'), learn: [_t('Сначала умножение и деление, потом сложение и вычитание.'), _t('Скобки решаются первыми: (2 + 3) × 4 = 20, а 2 + 3 × 4 = 14.')], gen: () => { const a = R(2, 9), b = R(2, 9), c = R(2, 9); if (Math.random() < 0.5) return { q: a + ' + ' + b + ' × ' + c, a: a + b * c, w: [String((a + b) * c)] }; return { q: '(' + a + ' + ' + b + ') × ' + c, a: (a + b) * c, w: [String(a + b * c)] }; } },
    { id: 'seq', e: '🔁', name: _t('Продолжи ряд'), learn: [_t('Найди правило: на сколько или во сколько раз меняется каждое число.'), _t('2, 4, 8, 16… каждое вдвое больше, дальше 32.')], gen: () => { const t = R(0, 2); if (t === 0) { const s = R(1, 20), d = R(2, 9); return { q: [0, 1, 2, 3].map((i) => s + d * i).join(', ') + ', …', a: s + d * 4, spread: d }; } if (t === 1) { const s = R(1, 4), k = R(2, 3); return { q: [0, 1, 2, 3].map((i) => s * Math.pow(k, i)).join(', ') + ', …', a: s * Math.pow(k, 4), spread: s * k * 2 }; } const s = R(60, 99), d = R(3, 9); return { q: [0, 1, 2, 3].map((i) => s - d * i).join(', ') + ', …', a: s - d * 4, spread: d }; } },
    { id: 'roman', e: '🏛️', name: _t('Римские цифры'), learn: ['I = 1, V = 5, X = 10, L = 50, C = 100, D = 500, M = 1000.', _t('Меньшая цифра перед большей вычитается: IV = 4, IX = 9, XL = 40.')], gen: () => { const n = R(4, 120); if (Math.random() < 0.5) return { q: _t('Сколько это: ') + ROMAN(n) + '?', a: n, spread: 6, raw: true }; const w = near(n, 4, 3).map((x) => ROMAN(+x)); return { q: _t('Запиши римскими: ') + n, a: ROMAN(n), w, raw: true }; } },
    { id: 'pct', e: '％', name: _t('Проценты'), learn: [_t('Процент — сотая часть: 1% от 300 = 3.'), _t('50% — половина, 25% — четверть, 10% — десятая часть.')], gen: () => { const p = [10, 20, 25, 50, 75][R(0, 4)], base = [40, 60, 80, 100, 120, 200, 400][R(0, 6)]; return { q: p + _t('% от ') + base, a: base * p / 100, spread: 10 }; } },
    { id: 'sq', e: '²', name: _t('Квадраты и степени'), learn: [_t('Квадрат числа — число, умноженное на себя: 7² = 49.'), _t('Степень: 2³ = 2 × 2 × 2 = 8.')], gen: () => { if (Math.random() < 0.6) { const a = R(2, 15); return { q: a + '²', a: a * a, spread: a }; } const a = R(2, 3), n = R(2, 5); return { q: a + (n === 2 ? '²' : n === 3 ? '³' : n === 4 ? '⁴' : '⁵'), a: Math.pow(a, n), spread: 5 }; } },
    { id: 'prime', e: '🔍', name: _t('Простые числа'), learn: [_t('Простое число делится только на 1 и на себя: 2, 3, 5, 7, 11, 13…'), _t('1 — не простое число. 2 — единственное чётное простое.')], gen: () => { const pr = []; for (let i = 2; i < 60; i++) if (isPrime(i)) pr.push(i); const np = []; for (let i = 4; i < 60; i++) if (!isPrime(i)) np.push(i); const a = one(pr); return { q: _t('Какое из чисел простое?'), a: String(a), w: pick(np.filter((x) => x % 2 === 1 || Math.random() < 0.3), 3).map(String), raw: true }; } },
    { id: 'geom', e: '📐', name: _t('Геометрия'), learn: [_t('Сумма углов треугольника — 180°.'), _t('Периметр прямоугольника: (a + b) × 2. Площадь: a × b.')], gen: () => { const t = R(0, 2); if (t === 0) { const a = R(30, 90), b = R(20, 150 - a); return { q: _t('Два угла треугольника: ') + a + _t('° и ') + b + _t('°. Чему равен третий?'), a: 180 - a - b, spread: 15, unit: '°', raw: true }; } const a = R(2, 12), b = R(2, 12); if (t === 1) return { q: _t('Периметр прямоугольника ') + a + ' × ' + b, a: 2 * (a + b), w: [String(a * b), String(a + b)], raw: true }; return { q: _t('Площадь прямоугольника ') + a + ' × ' + b, a: a * b, w: [String(2 * (a + b)), String(a + b)], raw: true }; } },
  ];
  // math deck: topics are cards, every question is generated (never runs out)
  const MT = {}; MATH.forEach((m) => (MT[m.id] = m));
  function mathQ(id) {
    const m = MT[id];
    for (let g = 0; g < 20; g++) {
      const r = m.gen();
      const unit = r.unit || '';
      const a = String(r.a) + unit;
      const wrong = [];
      (r.w || []).concat(near(+r.a, r.spread || 5, 8)).forEach((w) => { w = String(w); if (!/°$/.test(w) && unit) w += unit; if (w !== a && !w.startsWith('NaN') && !wrong.includes(w)) wrong.push(w); });
      if (wrong.length >= 3) return { q: r.raw ? r.q : r.q + ' = ?', a, w: wrong.slice(0, 3), expr: r.raw ? null : r.q };
    }
    return { q: '2 + 2 = ?', a: '4', w: ['3', '5', '22'] };
  }
  const mathQhtml = (id, q) => '<div class="big-emoji sm">' + MT[id].e + '</div><div class="sub">' + esc(MT[id].name) + '</div><div class="q-text math' + (q.q.length > 26 ? ' long' : '') + '">' + esc(q.q) + '</div>';
  T.math = {
    learn: (id) => { const ex = mathQ(id); return { img: '<div class="big-emoji">' + MT[id].e + '</div>', title: MT[id].name, lines: MT[id].learn.map(esc).concat([_t('Пример: ') + esc(ex.q.replace(' = ?', '')) + (ex.q.endsWith('?') && !ex.q.endsWith(' = ?') ? _t(' Ответ: ') : ' = ') + '<b>' + esc(ex.a) + '</b>']) }; },
    icon: (id) => '<span class="emo">' + MT[id].e + '</span>',
    q1: (id) => { const q = mathQ(id); return choice('math:' + id, mathQhtml(id, q), q.a, q.w); },
    q2: (id) => { const q = mathQ(id); return choice('math:' + id, mathQhtml(id, q), q.a, q.w); },
    tf: (id) => {
      const q = mathQ(id); const truth = Math.random() < 0.5; const shown = truth ? q.a : q.w[0];
      const text = q.expr ? q.expr + ' = ' + shown : q.q + ' — ' + shown;
      return { kind: 'tf', item: 'math:' + id, q: '<div class="big-emoji sm">' + MT[id].e + '</div><div class="q-text math' + (text.length > 26 ? ' long' : '') + '">' + esc(text) + '</div>', truth, right: q.a };
    },
    pairs: (ids) => {
      const used = new Set(), pairs = [];
      for (let g = 0; g < 40 && pairs.length < 4; g++) {
        const id = ids[g % ids.length]; const q = mathQ(id);
        if (!q.expr || used.has(q.a) || used.has(q.expr)) continue;
        used.add(q.a); used.add(q.expr); pairs.push({ l: esc(q.expr), r: '<b>' + esc(q.a) + '</b>' });
      }
      return pairs.length >= 3 ? { kind: 'pairs', title: _t('Соедини пары'), sub: _t('пример — ответ'), pairs } : null;
    },
    build: (ids) => {
      const out = [];
      for (let i = 0; i < 7; i++) out.push(T.math.q1(ids[i % ids.length]));
      pick(ids, 1).forEach((id) => out.push(T.math.tf(id)));
      out.push(T.math.tf(one(ids)));
      const p = T.math.pairs(ids); if (p) out.push(p);
      return shuffle(out);
    },
  };
  const MATH_LESSONS = [
    [_t('Сложение до 20'), ['add20']], [_t('Вычитание до 20'), ['sub20', 'add20']], [_t('До ста'), ['add100']],
    [_t('Умножение на 2–5'), ['mul25']], [_t('Умножение на 6–9'), ['mul69']], [_t('Деление'), ['div', 'mul25']],
    [_t('Вся таблица'), ['mul25', 'mul69', 'div']], [_t('Порядок действий'), ['order']], [_t('Ряды чисел'), ['seq']],
    [_t('Римские цифры'), ['roman']], [_t('Проценты'), ['pct']], [_t('Степени'), ['sq']],
    [_t('Простые числа'), ['prime']], [_t('Геометрия'), ['geom']], [_t('Экзамен'), ['order', 'pct', 'sq', 'geom']],
  ];

  function buildTasks(deck, ids, hardLesson) {
    const D = T[deck];
    if (D.build) return byLevel(D.build(ids));
    const out = [];
    shuffle(ids).forEach((id) => out.push(D.q1(id)));
    pick(ids, 2).forEach((id) => out.push(D.q2(id)));
    pick(ids, 2).forEach((id) => out.push(D.tf(id)));
    if (D.hasHard && hardLesson) pick(ids.filter(D.hasHard), 1).forEach((id) => out.push(D.q3(id)));
    if (D.pairs) { const p = D.pairs(FACTS[deck + ':' + ids[0]] ? shuffle(ids) : pick(ids, 4)); out.push(p || D.q2(one(ids))); }
    else pick(ids, 1).forEach((id) => out.push(D.q2(id)));
    // lesson goes from easy to hard: tasks sorted by question level (same level keeps the random order)
    const first = out.shift();
    return spreadTasks(byLevel(uniqTasks([first].concat(shuffle(out)), out.length + 1, () => one([D.q1, D.q2, D.tf].filter(Boolean))(one(ids)))));
  }
  // one test never asks the same question twice: tf of a question counts as that question; pairs only once
  function qBase(t) {
    if (!t) return '';
    if (t.kind === 'pairs') return 'pairs';
    if (t.qk) return t.qk.replace(/tf$/, '');
    return (t.item || '') + '|' + (t.right || '') + '|' + String(t.q || '').replace(/<[^>]*>/g, '').replace(/^\s+|\s+$/g, '');
  }
  // drop repeats; with more() the set is topped up to n with new questions (a few tries), otherwise it gets shorter
  function uniqTasks(tasks, n, more) {
    const seen = new Set(), out = [];
    const add = (t) => { const b = qBase(t); if (!t || seen.has(b)) return false; seen.add(b); out.push(t); return true; };
    tasks.forEach(add);
    if (more) for (let g = 0; g < 40 && out.length < n; g++) add(more());
    return out;
  }
  // questions about the same card never stand next to each other. Tasks of one level are reordered; when a level
  // has nothing but that card left, one task of the next level steps in between (a lesson still goes easy to hard)
  function spreadTasks(tasks) {
    const card = (t) => (t && t.item) || qBase(t), lv = (t) => (t && t.lv) || 1, src = tasks.slice(), out = [];
    while (src.length) {
      let j = 0; while (j < src.length && lv(src[j]) === lv(src[0])) j++;
      const prev = out.length ? card(out[out.length - 1]) : null, cnt = {};
      for (let x = 0; x < j; x++) cnt[card(src[x])] = (cnt[card(src[x])] || 0) + 1;
      // the card with most tasks left that differs from the previous one (keeps the rest spreadable)
      let k = -1;
      for (let x = 0; x < j; x++) if (card(src[x]) !== prev && (k < 0 || cnt[card(src[x])] > cnt[card(src[k])])) k = x;
      if (k < 0 && prev !== null && out.length && lv(out[out.length - 1]) <= lv(src[0])) for (let x = j; x < src.length; x++) if (card(src[x]) !== prev) { k = x; break; }
      out.push(src.splice(k < 0 ? 0 : k, 1)[0]);
    }
    // nothing else left to put between them: the test gets one question shorter (math examples are all different)
    return out.filter((t, i) => !i || card(t) !== card(out[i - 1]) || /^math:/.test(card(t)) || out.length < 4);
  }
  const cleanTasks = (tasks) => spreadTasks(uniqTasks(tasks.filter(Boolean)));
  function anyTask(key) {
    const [deck, id] = splitKey(key);
    if (keyLv(key)) return taskLv(key, keyLv(key), keyLv(key)) || T[deck].q1(id);
    const D = T[deck];
    if (!CORE && D.vars) { const v = freshPick(D.vars(id), 1, (x) => x.k)[0]; if (v) return v.make(); }
    if (D.hasHard && D.hasHard(id) && Math.random() < 0.5) return D.q3(id);
    return one([D.q1, D.q2, D.q1])(id);
  }

  // ---------- question levels (1 лёгкий, 2 средний, 3 сложный, 4 ультра; criteria in LEVELS.md) ----------
  // Fact decks: lv on every question in data/<deck>.json. Country decks: lv/clv of the country in countries.json.
  // Math: level of the topic. A key may carry a level: «space:sun@3» means «the question of level 3 about the Sun».
  const LV_NAMES = ['', _t('Лёгкий'), _t('Средний'), _t('Сложный'), _t('Ультра')];
  const MATH_LV = { add20: 1, sub20: 1, add100: 1, mul25: 1, mul69: 2, div: 2, order: 2, seq: 2, pct: 2, roman: 3, sq: 3, prime: 3, geom: 3 };
  const EURO = (id) => (COUNTRIES[id].currency || {}).code === 'EUR';
  const up = (n) => Math.min(4, n + 1);
  // level of a generated question: deck, card id and variant (q1, q2, tf)
  function genLv(deck, id, v) {
    if (deck === 'math') return MATH_LV[id] || 2;
    const c = COUNTRIES[id]; if (!c) return 2;
    const lv = c.lv || 3;
    if (v === 'q3') return deck === 'flags' ? up(Math.max(lv, c.clv || lv)) : deck === 'capitals' ? c.clv || lv : deck === 'bigger' ? lv : up(lv);
    if (deck === 'capitals') return c.clv || lv;
    if (deck === 'geo') return v === 'q1' ? Math.max(1, lv - 1) : v === 'q2' ? up(lv) : lv;
    if (deck === 'money') return id === 'us' || id === 'ru' || id === 'ua' ? 1 : EURO(id) ? lv : up(lv);
    return lv; // flags, bigger
  }
  // wrap q1/q2/tf of generated decks: every task gets lv and qk
  function stampLevels(deck) {
    const D = T[deck];
    ['q1', 'q2', 'q3', 'tf'].forEach((v) => {
      const f = D[v]; if (!f || f.stamped) return;
      D[v] = (id) => { const t = f(id); if (t && t.lv == null) { t.lv = genLv(deck, id, v); t.qk = deck + '|' + id + '|' + v; } return t; };
      D[v].stamped = true;
    });
    // variants a mode can ask at a chosen level (geo q2 needs land neighbours, otherwise it falls back to q1);
    // q3 came after the first release (n: 1) and is asked only where the country suits it (D.has3)
    if (!D.vars) D.vars = (id) => (deck === 'math' || (deck === 'geo' && !(COUNTRIES[id] && COUNTRIES[id].borders.length)) || (!CORE && D.has2 && !D.has2(id)) ? ['q1'] : ['q1', 'q2']).concat(!CORE && D.q3 && D.has3(id) ? ['q3'] : []).map((v) => ({ lv: genLv(deck, id, v), n: v === 'q3' ? 1 : 0, k: deck + '|' + id + '|' + v, make: () => D[v](id) }));
  }
  function splitKey(k) { const [d, rest] = String(k).split(':'); return [d, String(rest || '').split('@')[0]]; }
  const keyLv = (k) => { const m = String(k).match(/@(\d)$/); return m ? +m[1] : 0; };
  const baseKey = (k) => String(k).split('@')[0];
  // levels available for a card
  function cardLvs(key) { const [d, id] = splitKey(key); const D = T[d]; return D && D.vars ? [...new Set(D.vars(id).map((x) => x.lv))].sort() : []; }
  // when the least recent question of level lo..hi of this card was shown (0: there is one never shown)
  function keySeen(key, lo, hi) { const [d, id] = splitKey(key); const a = T[d].vars(id).filter((x) => x.lv >= lo && x.lv <= hi).map((x) => seenAt(x.k)); return a.length ? Math.min(...a) : 0; }
  // keys of cards, the ones with a question the player has not seen (or saw longest ago) first
  function freshKeys(keys, lo, hi) { return shuffle(keys).map((k) => [k, keySeen(k, lo, hi)]).sort((a, b) => a[1] - b[1]).map((x) => x[0]); }
  // a choice/grid task of level lo..hi for this card, or null; the question shown longest ago comes first
  function taskLv(key, lo, hi) {
    const [d, id] = splitKey(key); const D = T[d];
    if (!D || !D.vars) return null;
    let vs = D.vars(id).filter((x) => x.lv >= lo && x.lv <= hi);
    if (!CORE) vs = freshFirst(vs, (x) => x.k);
    for (let g = 0; g < 4 && vs.length; g++) { const t = (CORE ? one(vs) : vs[g % vs.length]).make(); if (t && (t.kind === 'choice' || t.kind === 'grid') && t.lv >= lo && t.lv <= hi) return t; }
    return null;
  }
  // all keys of the given decks that have a question of level lo..hi
  function keysLv(decks, lo, hi) {
    const out = [];
    decks.forEach((d) => { if (!LESSONS[d] || !T[d]) return; new Set([].concat(...LESSONS[d].map((l) => l.items))).forEach((id) => { const k = d + ':' + id; if (validKey(k) && !(CORE && FACTS[k] && FACTS[k].n) && cardLvs(k).some((x) => x >= lo && x <= hi)) out.push(k); }); });
    return out;
  }
  // stable sort of tasks by level, easy first (tasks without a level count as easy)
  const byLevel = (tasks) => tasks.map((t, i) => [t, i]).sort((a, b) => ((a[0] && a[0].lv) || 1) - ((b[0] && b[0].lv) || 1) || a[1] - b[1]).map((x) => x[0]);
  // tasks of levels lvs[i] from the given decks, no card twice. A missing level is taken from the next level up,
  // then (only if the deck has nothing higher) from lower levels, but never below floor.
  function tasksAt(lvs, decks, used, floor) {
    used = used || new Set();
    return lvs.map((lv) => {
      const order = [];
      for (let x = lv; x <= 4; x++) order.push(x);
      for (let x = lv - 1; x >= (floor || lv); x--) order.push(x);
      // first new cards only; if the decks ran out of them (math has few topics), a card may come again
      for (const fresh of [true, false]) for (const want of order) {
        const ks = freshKeys(keysLv(decks, want, want).filter((k) => !fresh || !used.has(k)), want, want);
        for (const k of ks.slice(0, 8)) { const t = taskLv(k, want, want); if (t) { used.add(k); return t; } }
      }
      return null;
    }).filter(Boolean);
  }
  // answer stats for recalculating levels from real players (net.js queues and sends them, no personal data)
  function statHit(t, ok) {
    if (!t || !t.qk || t.statDone || t.retry) return;
    t.statDone = true;
    if (ok) lpHit(t);
    try { if (window.IslandsNet && window.IslandsNet.stat) window.IslandsNet.stat({ k: (XL ? LANG + '/' : '') + t.qk, ok: ok ? 1 : 0, lv: t.lv || 0 }); } catch (e) { /* stats never break the game */ }
  }

  // ---------- map ----------
  // how big an island is drawn: a new island is small and grows with the lessons passed; a finished one gets a pennant
  function islandGrowth(isl, open) {
    if (!open) return { s: 0.8, locked: true };
    if (isl.mode === 'review') return { s: 1 };
    if (isl.mode) {
      const b = isl.mode === 'ladder' ? state.ladderBest : isl.mode === 'gallery' ? Math.max(0, ...galBest()) : isl.mode === 'truth' ? state.truthBest : (isl.mode === 'riddle' || isl.mode === 'chrono' || isl.mode === 'quote') ? state[isl.mode + 'Best'] : MODES[isl.mode] ? MODES[isl.mode].best() : 0;
      return { s: b ? 1 : 0.88 };
    }
    const L = LESSONS[isl.id] || [], n = L.filter((_, i) => (state.stars[isl.id + ':' + i] || 0) > 0).length, p = L.length ? n / L.length : 0;
    return { s: Math.round((0.84 + 0.16 * p) * 100) / 100, done: p >= 1 };
  }
  // rope bridges between neighbouring islands, drawn apart from the island pictures so they always reach from rim
  // to rim, whatever size the islands are. Pages overlap by 10% of their height, so a bridge between two pages is
  // drawn on both. Painter's order: an upper island, the bridge from it, the island below (the bridge lies on the
  // upper rim and goes behind the lower one).
  function mapBridges(map, placed) {
    const H = 1600, top = (k) => -(k - 1) * 1440, gy = (p) => p.ry + top(p.page);
    const order = placed.slice().sort((p, q) => gy(p) - gy(q));
    order.forEach((p, i) => (p.el.style.zIndex = 2 * i + 2));
    const end = (p, q) => {
      // point on the rim ellipse facing the other island, a little inside so the bridge rests on the grass
      const dx = q.rx - p.rx, dy = gy(q) - gy(p), th = Math.atan2(dy / p.b, dx / p.a);
      return [p.rx + p.a * 0.84 * Math.cos(th), gy(p) + p.b * 0.84 * Math.sin(th)];
    };
    for (let i = 0; i + 1 < order.length; i++) {
      const A = order[i], B = order[i + 1], P = end(A, B), Q = end(B, A);
      const len = Math.hypot(Q[0] - P[0], Q[1] - P[1]); if (len < 20) continue;
      const nx = -(Q[1] - P[1]) / len, ny = (Q[0] - P[0]) / len, sag = Math.min(70, len * 0.12);
      const C = [(P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2 + sag];
      const at = (t) => [(1 - t) * (1 - t) * P[0] + 2 * t * (1 - t) * C[0] + t * t * Q[0], (1 - t) * (1 - t) * P[1] + 2 * t * (1 - t) * C[1] + t * t * Q[1]];
      const n = Math.max(4, Math.round(len / 19)), W = 15;
      let planks = '';
      for (let j = 1; j < n; j++) { const [x, y] = at(j / n); planks += 'M' + (x - nx * W).toFixed(1) + ' ' + (y - ny * W).toFixed(1) + 'L' + (x + nx * W).toFixed(1) + ' ' + (y + ny * W).toFixed(1); }
      const rope = (k) => 'M' + (P[0] + nx * k).toFixed(1) + ' ' + (P[1] + ny * k).toFixed(1) + 'Q' + (C[0] + nx * k).toFixed(1) + ' ' + (C[1] + ny * k - 6).toFixed(1) + ' ' + (Q[0] + nx * k).toFixed(1) + ' ' + (Q[1] + ny * k).toFixed(1);
      const post = (x, y) => '<path d="M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'v-22" stroke="#5b3a22" stroke-width="6" stroke-linecap="round"/>';
      const lo = Math.min(P[1], Q[1], C[1]) - 40, hi = Math.max(P[1], Q[1], C[1]) + 10;
      [A.page, B.page].filter((k, j, a) => a.indexOf(k) === j).forEach((k) => {
        const pg = map.querySelector('.p' + k); if (!pg || hi < top(k) || lo > top(k) + H) return;
        const svg = $('<svg class="isl-bridge' + (A.locked || B.locked ? ' locked' : '') + '" viewBox="0 ' + top(k) + ' 900 ' + H + '" preserveAspectRatio="none" style="z-index:' + (2 * i + 3) + '">'
          + '<path d="' + planks + '" stroke="#6b4426" stroke-width="13" opacity=".35" transform="translate(0 4)"/>'
          + '<path d="' + planks + '" stroke="#b07a48" stroke-width="10"/>'
          + '<path d="' + rope(W + 3) + rope(-W - 3) + '" fill="none" stroke="#5b3a22" stroke-width="3"/>'
          + post(P[0] + nx * (W + 3), P[1] + ny * (W + 3)) + post(P[0] - nx * (W + 3), P[1] - ny * (W + 3)) + post(Q[0] + nx * (W + 3), Q[1] + ny * (W + 3)) + post(Q[0] - nx * (W + 3), Q[1] - ny * (W + 3))
          + '</svg>');
        pg.appendChild(svg);
      });
    }
  }
  function renderMap() {
    const lv = level(state.xp);
    stopArena();
    const SPR9 = !!(ART.map_sky && ART.map_isl && ART.map_isl2) && ISLANDS.some((i) => i.page === 9 && LESSONS[i.id]);
    const map = $('<div class="map"><div class="map-col">' + (SPR9 ? '<div class="map-inner p9"></div>' : '') + (ART.map8 && ISLANDS.some((i) => i.page === 8 && LESSONS[i.id]) ? '<div class="map-inner p8"></div>' : '') + '<div class="map-inner p7"></div><div class="map-inner p6"></div><div class="map-inner p5"></div><div class="map-inner p4"></div><div class="map-inner p3"></div><div class="map-inner p2"></div><div class="map-inner p1"></div></div></div>');
    const SPR = !!(ART.map_sky && ART.map_isl);
    if (SPR) {
      map.classList.add('sprites');
      map.querySelectorAll('.map-inner').forEach((el) => { const n = Math.min(8, +el.className.match(/p(\d)/)[1]); el.style.background = 'url(' + ART.map_sky + ') 0 ' + ((n - 1) / 7 * 100) + '% / 100% 800% no-repeat'; });
    } else {
      if (map.querySelector('.p8')) map.querySelector('.p8').style.backgroundImage = 'url(' + ART.map8 + ')';
      map.querySelector('.p7').style.backgroundImage = 'url(' + (ART.map7 || ART.map6) + ')';
      map.querySelector('.p6').style.backgroundImage = 'url(' + (ART.map6 || ART.map5) + ')';
      map.querySelector('.p5').style.backgroundImage = 'url(' + ART.map5 + ')';
      map.querySelector('.p4').style.backgroundImage = 'url(' + ART.map4 + ')';
      map.querySelector('.p3').style.backgroundImage = 'url(' + ART.map3 + ')';
      map.querySelector('.p2').style.backgroundImage = 'url(' + ART.map2 + ')';
      map.querySelector('.p1').style.backgroundImage = 'url(' + ART.map + ')';
    }
    const grow0 = (() => { try { return JSON.parse(localStorage.getItem('islands.grow') || '{}'); } catch (e) { return {}; } })(), grow1 = {}, growing = [];
    const placed = [];
    ISLANDS.filter((isl) => isl.mode || LESSONS[isl.id]).forEach((isl) => {
      const open = isOpen(isl.id);
      let label = esc(isl.name);
      if (isl.mode === 'review') { const due = dueReview().length; label += due ? ' <small class="badge">' + due + '</small>' : ''; }
      else if (isl.mode === 'ladder') label += state.ladderBest ? ' <small>' + state.ladderBest + '/15</small>' : '';
      else if (isl.mode === 'gallery') { const b = Math.max(...galBest()); label = '🖼️ ' + label + (b ? ' <small>' + b + '</small>' : ''); }
      else if (isl.mode === 'truth') { const b = state.truthBest; label = '🎭 ' + label + (b ? ' <small>' + b + '</small>' : ''); }
      else if (isl.mode === 'riddle' || isl.mode === 'chrono' || isl.mode === 'quote') { const b = state[isl.mode + 'Best']; label = ({ riddle: '🦉 ', chrono: '⏳ ', quote: '💬 ' })[isl.mode] + label + (b ? ' <small>' + b + '</small>' : ''); }
      else if (MODES[isl.mode]) { const b = MODES[isl.mode].best(); label = MODES[isl.mode].e + ' ' + label + (b ? ' <small>' + (isl.mode === 'duel' ? (state.duelRank || 0) + '/' + RIVALS.length : b) + '</small>' : ''); }
      else if (!open) label = '🔒 ' + label + _t(' <small>ур. ') + isl.unlock + '</small>';
      else label = ((state.crowns || {})[isl.id] ? '👑 ' : '') + label + ' <small>' + islandStars(isl.id) + '★</small>';
      if (!open && isl.mode) label = '🔒 ' + esc(isl.name) + _t(' <small>ур. ') + isl.unlock + '</small>';
      if (isl.page === 9 && !SPR9) return;
      const SP = SPR && ISL_SPRITE[isl.id], page = !SP && isl.old ? isl.old[0] : isl.page;
      let hx = !SP && isl.old ? isl.old[1] : isl.x, hy = !SP && isl.old ? isl.old[2] : isl.y;
      const sp = SPR && ISL_SPRITE[isl.id], pl = ISL_PLACE[isl.id];
      if (sp && pl) {
        const g = islandGrowth(isl, open), [cx, cy, w] = pl, h = w * 9 / 16 * sp[3] / sp[2];
        // the label hangs on the lower part of the island, whatever its size
        hx = cx + (isl.x - cx) * g.s; hy = cy + h * 0.12 * g.s;
        const [AW, AH] = sp[7] === 2 ? ISL_ATLAS2 : ISL_ATLAS;
        const el = $('<div class="isl-spr' + (g.locked ? ' locked' : '') + '" style="left:' + (cx - w / 2) + '%;top:' + (cy - h / 2) + '%;width:' + w + '%;height:' + h + '%;background-image:url(' + (sp[7] === 2 ? ART.map_isl2 : ART.map_isl) + ');background-size:' + (AW / sp[2] * 100) + '% ' + (AH / sp[3] * 100) + '%;background-position:' + (sp[0] / (AW - sp[2]) * 100) + '% ' + (sp[1] / (AH - sp[3]) * 100) + '%">' + (g.done && ART.map_pen ? '<img class="isl-pen" alt="" src="' + ART.map_pen + '">' : '') + '</div>');
        const from = grow0[isl.id] || g.s;
        el.style.transform = 'scale(' + from + ')';
        grow1[isl.id] = g.s;
        if (from !== g.s) growing.push([el, g.s]);
        // rim of the island on the page, in page units (900 × 1600), at its final size: bridges start there
        const X = (v) => v * 9, Y = (v) => v * 16, l = cx - w / 2, t = cy - h / 2;
        const rx = X(cx) + (X(l + w * (sp[5] + sp[6]) / 2) - X(cx)) * g.s, ry = Y(cy) + (Y(t + h * sp[4]) - Y(cy)) * g.s, a = X(w) * (sp[6] - sp[5]) / 2 * g.s;
        placed.push({ isl, el, page: isl.page, rx, ry, a, b: a * 0.3, locked: !!g.locked });
        const pg = map.querySelector('.p' + isl.page); if (pg) pg.appendChild(el);
      }
      const b = $('<button class="hotspot ' + (open ? 'open' : 'locked') + '" data-isl="' + isl.id + '" style="left:' + hx + '%;top:' + hy + '%"><span class="hit"></span><span class="label">' + label + '</span></button>');
      b.onclick = () => {
        if (!open) return toast(_t('Откроется на уровне ') + isl.unlock);
        if (isl.mode === 'review') return startReview();
        if (isl.mode === 'ladder') return renderLadderIntro();
        if (MODES[isl.mode]) return renderArenaIntro(isl.mode);
        if (isl.mode === 'riddle' || isl.mode === 'chrono' || isl.mode === 'quote') return renderModeIntro(isl.mode);
        if (isl.mode === 'gallery') return renderGalleryIntro();
        if (isl.mode === 'truth') return renderTruthIntro();
        renderIsland(isl);
      };
      const pg = map.querySelector('.p' + page); if (pg) pg.appendChild(b);
    });
    if (placed.length) mapBridges(map, placed);
    show(map);
    if (SPR) {
      try { localStorage.setItem('islands.grow', JSON.stringify(grow1)); } catch (e) { /* private mode */ }
      if (growing.length) setTimeout(() => growing.forEach(([el, v]) => { el.classList.add('grow'); el.style.transform = 'scale(' + v + ')'; }), 450);
    }
    app.appendChild(hud());
    towerIcon();
    const ev = eventNow();
    if (ev) {
      const done = islandDone(ev.id), got = (state.ach || {})[ev.ach];
      const eb = $('<button class="ev-banner"><span class="ev-e">' + ev.e + '</span><span><b>' + esc(ev.name) + '</b><small>' + (got ? _t('Образ получен ✓ · ') : '') + _t('ещё ') + eventDaysLeft(ev) + (L10N.yr ? '' : ' ') + plural(eventDaysLeft(ev), _t('день'), _t('дня'), _t('дней')) + '</small></span><i>›</i></button>');
      eb.onclick = () => renderIsland(EVENT_ISL(ev));
      if (!done && !got) eb.classList.add('pulse');
      const hd = app.querySelector('.hud'); hd.classList.add('with-ev'); hd.appendChild(eb);
    }
    app.appendChild(navbar('map'));
    const tip = nextTip();
    if (tip) {
      const t = $('<div class="owl-tip"><img alt="" src="' + ART.owl + '"><div class="bubble">' + esc(tip) + '</div></div>');
      app.appendChild(t);
      setTimeout(() => t.classList.add('gone'), state.lessonsDone ? 6000 : 15000);
    }
    requestAnimationFrame(() => {
      map.scrollTop = mapScroll === null ? map.scrollHeight : mapScroll;
      // a long label near the edge of a narrow screen moves inside it
      const W = map.clientWidth;
      map.querySelectorAll('.hotspot .label').forEach((lb) => { const r = lb.getBoundingClientRect(), d = r.right > W - 6 ? W - 6 - r.right : r.left < 6 ? 6 - r.left : 0; if (d) lb.style.marginLeft = 2 * d + 'px'; });
    });
    map.addEventListener('scroll', () => (mapScroll = map.scrollTop), { passive: true });
  }

  function hud() {
    const lv = level(state.xp);
    const g = Math.min(1, todayXp() / state.goal);
    const ring = '<svg viewBox="0 0 36 36" class="ring"><circle cx="18" cy="18" r="15" class="bg"/><circle cx="18" cy="18" r="15" class="fg" stroke-dasharray="' + Math.round(94 * g) + ' 94"/></svg>';
    const el = $('<div class="hud"><div class="pill" style="flex:1"><span class="lvl">' + lv.l + '</span><div class="xpbar"><i style="width:' + Math.round(100 * lv.cur / lv.need) + '%"></i></div><span class="xpnum">' + lv.cur + '/' + lv.need + '</span></div><button class="pill goal">' + ring + '<span>🔥 ' + streak() + '</span></button></div>');
    const nx = nextUnlock();
    if (nx) {
      const nu = $('<button class="next-un"><span>🔒 ' + _t('Ур. ') + nx.l + '</span>' + esc(nx.names.join(', ')) + '</button>');
      nu.onclick = () => toast(_t('На уровне ') + nx.l + _t(' откроется: ') + nx.names.map((n) => '«' + n + '»').join(', ') + _t('. Осталось ') + (lv.need - lv.cur + (function () { let x = 0; for (let l = lv.l + 1; l < nx.l; l++) x += 100 + (l - 1) * 50; return x; })()) + _t(' опыта.'), 2600);
      el.appendChild(nu);
    }
    el.querySelector('.goal').onclick = () => toast(_t('Цель дня: ') + todayXp() + _t(' из ') + state.goal + _t(' опыта. Серия: ') + streak() + _t(' дн.'), 2200);
    return el;
  }

  function navbar(active) {
    const items = [['map', '🗺️', _t('Карта')], ['daily', '🎯', _t('Задание')], ['words', '📚', _t('Знания')], ['league', '🏆', window.Compete ? _t('Турниры') : _t('Лига')], ['profile', '🦉', _t('Профиль')]];
    const dailyDone = state.daily[today()];
    const el = $('<nav class="nav">' + items.map(([k, i, t]) => '<button data-k="' + k + '" class="' + (k === active ? 'on' : '') + '"><span class="ni">' + i + (k === 'daily' && (!dailyDone || questsLeft()) ? '<i class="dot"></i>' : '') + '</span>' + t + '</button>').join('') + '</nav>');
    el.querySelectorAll('button').forEach((b) => (b.onclick = () => ({ map: renderMap, daily: renderDailyIntro, words: renderWords, league: () => (window.Compete ? window.Compete.hub() : renderLeague()), profile: renderProfile })[b.dataset.k]()));
    return el;
  }

  function nextTip() {
    const lv = level(state.xp).l;
    if (!state.lessonsDone) return _t('Привет! Я Филя. Начнём с острова «Флаги»: нажми на него!');
    const ev = eventNow(); if (ev && !state.stars[ev.id + ':0']) return _t('Открылся ') + ev.name + _t('! Он будет до ') + ev.until + _t('. Пройди его и получи образ «') + ev.rewardName + '».';
    if (dueReview().length >= 3) return _t('На острове «Повторение» ждут ') + dueReview().length + _t(' карточек. Повторять полезно!');
    if (!state.daily[today()] && state.lessonsDone >= 2) return _t('Загляни в «Задание дня»: 10 вопросов и бонус опыта!');
    if (lv < 2) return _t('Ещё немного, и откроются «Столицы» и «Животные».');
    if (lv === unlockLv('math') && !(state.kept || {}).math && !state.stars['math:0']) return _t('Наверху открылся остров «Математика». Задачи там не кончаются!');
    if (isOpen('blitz') && !state.blitzBest) return _t('На самом верху карты открылась Арена! Попробуй «Блиц»: сколько ответов успеешь за 60 секунд?');
    if (isOpen('duel') && !state.duelWins) return _t('На Арене тебя ждёт Дуэль. Сможешь обыграть Ёжика Тима?');
    if (!Object.keys(state.crowns || {}).length) { const d = ISLANDS.find((i) => LESSONS[i.id] && !i.mode && islandDone(i.id)); if (d) return _t('Ты прошёл все уроки острова «') + d.name + _t('»! Теперь там открылось Испытание. Получи золотую корону!'); }
    if (isOpen('ladder') && !state.ladderBest) return _t('Наверху карты открылась башня «Лестница». Сможешь подняться на 15 ступеней?');
    const nx = nextUnlock();
    if (nx) return _t('На уровне ') + nx.l + _t(' откроется: ') + nx.names.map((n) => '«' + n + '»').join(', ') + '.';
    return null;
  }

  function islandStars(id) { return (LESSONS[id] || []).reduce((s, _, i) => s + (state.stars[id + ':' + i] || 0), 0); }
  function totalStars() { return Object.values(state.stars).reduce((a, b) => a + b, 0); }

  // ---------- island ----------
  function renderIsland(isl) {
    const lessons = LESSONS[isl.id];
    const scr = sky($('<div class="screen"><div class="topbar"><button class="iconbtn">‹</button><div class="title" style="flex:1;margin:0">' + esc(isl.name) + '</div><div class="pill">★ ' + islandStars(isl.id) + '/' + lessons.length * 3 + '</div></div><div class="lessons"></div></div>'));
    scr.querySelector('.iconbtn').onclick = renderMap;
    const list = scr.querySelector('.lessons');
    if (isl.event) {
      const ev = isl.event, got = (state.ach || {})[ev.ach], doneN = lessons.filter((_, i) => (state.stars[isl.id + ':' + i] || 0) > 0).length;
      list.appendChild($('<div class="card ev-head">' + (ART[ev.art] ? '<img alt="" src="' + ART[ev.art] + '">' : '<div class="big-emoji">' + ev.e + '</div>') + '<div class="sub">' + (eventNow() ? _t('Событие до ') + esc(ev.until) + '. ' : _t('Событие закончилось, но уроки остались. ')) + (got ? _t('Образ «') + esc(ev.rewardName) + _t('» уже в твоей коллекции ✓') : _t('Пройди все ') + lessons.length + (lessons.length < 5 ? _t(' урока') : _t(' уроков')) + _t(' и получи образ «') + esc(ev.rewardName) + _t('» в коллекцию. Пройдено: ') + doneN + _t(' из ') + lessons.length + '.') + '</div>' + (ARCH_ART[ev.reward] ? '<img class="ev-reward' + (got ? ' on' : '') + '" alt="" src="' + ARCH_ART[ev.reward] + '">' : '') + '</div>'));
    }
    let firstOpen = null;
    lessons.forEach((les, i) => {
      const done = state.stars[isl.id + ':' + i] || 0;
      const unlocked = i === 0 || done > 0 || (state.stars[isl.id + ':' + (i - 1)] || 0) > 0;
      const icons = les.items.map((id) => T[isl.id].icon(id)).join('');
      const title = les.title ? '<span class="ltitle">' + esc(les.title) + '</span>' : '';
      const row = $('<button class="lesson-row ' + (unlocked ? '' : 'locked') + '"><span class="num">' + (unlocked ? i + 1 : '🔒') + '</span><span class="flags">' + title + icons + '</span><span class="stars">' + starsHtml(done) + '</span></button>');
      if (unlocked) { row.onclick = () => startLesson(isl, i); if (!done && firstOpen === null) firstOpen = row; }
      list.appendChild(row);
    });
    const ready = islandDone(isl.id), crowned = crowns()[isl.id];
    const tr = $('<button class="lesson-row trial ' + (ready ? '' : 'locked') + (crowned ? ' crowned' : '') + '"><span class="num">' + (ready ? '👑' : '🔒') + _t('</span><span class="flags"><span class="ltitle">Испытание острова</span><small>') + (crowned ? _t('Корона получена ✓') : ready ? _t('12 вопросов на время, 3 жизни') : _t('Пройди все уроки, чтобы открыть')) + '</small></span></button>');
    tr.onclick = () => (ready ? renderTrialIntro(isl) : toast(_t('Сначала пройди все уроки острова')));
    list.appendChild(tr);
    show(scr);
    if (firstOpen) firstOpen.scrollIntoView({ block: 'center' });
  }

  // ---------- lesson flow ----------
  function newRun(o) { if (o.tasks && o.tasks.length) o.tasks = cleanTasks(o.tasks); return Object.assign({ pos: 0, firstTry: 0, total: 0, combo: 0, xp: 0, mistakes: new Set() }, o); }
  function startLesson(isl, idx) {
    const ids = LESSONS[isl.id][idx].items;
    const isReplay = (state.stars[isl.id + ':' + idx] || 0) > 0;
    const run = newRun({ isl, idx, ids, deck: isl.id, tasks: buildTasks(isl.id, ids, LESSONS[isl.id][idx].difficulty >= 3), hard: isReplay, back: () => renderIsland(isl) });
    if (isReplay) {
      run.tasks = masterTasks(isl.id, ids, run.tasks);
      return renderMasterIntro(run);
    }
    renderLearn(run, 0);
  }

  // master lesson: harder questions; a card's hard question is asked once, nothing repeats
  function masterTasks(deck, ids, tasks) {
    const D = T[deck];
    if (D.hasHard && ids.some(D.hasHard)) {
      // fact deck: every card is asked first with a question not seen yet (the hardest of them), otherwise with the
      // one seen longest ago; then a few more questions the same way
      const next = [];
      ids.forEach((id) => D.vars(id).slice().sort((a, b) => seenAt(a.k) - seenAt(b.k) || b.lv - a.lv).forEach((v, i) => next.push([i, seenAt(v.k), -v.lv, v])));
      const list = next.filter((x) => !x[0]).concat(shuffle(next.filter((x) => x[0] === 1)).sort((a, b) => a[1] - b[1] || a[2] - b[2]).slice(0, 5));
      tasks = list.map((x) => x[3].make()).concat(tasks.filter((t) => t.kind === 'pairs' || t.kind === 'tf'));
    } else if (D.q2) freshPick(ids.flatMap((id) => D.vars(id)), 3, (v) => v.k).forEach((v) => tasks.push(v.make()));
    return spreadTasks(byLevel(uniqTasks(tasks).map(harden)));
  }
  // ---------- progression: master replays, island trials, ranks ----------
  const FACT_DECKS = FACT_FILES;
  // harder choice: 6 options instead of 4 (country decks and math)
  function harden(t) {
    if (t.kind !== 'choice' || t.opts.length !== 4 || !t.item) return t;
    const deck = t.item.split(':')[0], have = new Set(t.opts.map((o) => o.text)), extra = [];
    if (deck === 'math') { if (/^\d+$/.test(t.right)) near(+t.right, Math.max(4, Math.round(+t.right * 0.2)), 6).forEach((x) => { if (!have.has(x) && extra.length < 2) { have.add(x); extra.push(x); } }); }
    else if (!FACT_DECKS.includes(deck) && T[deck] && LESSONS[deck]) {
      const ids = [].concat(...LESSONS[deck].map((l) => l.items));
      for (let g = 0; g < 12 && extra.length < 2; g++) { const o = T[deck].q1(one(ids)); if (o.kind !== 'choice') continue; o.opts.forEach((x) => { if (!have.has(x.text) && extra.length < 2) { have.add(x.text); extra.push(x.text); } }); }
    }
    if (extra.length < 2) return t;
    const texts = shuffle(t.opts.map((o) => o.text).concat(extra));
    return Object.assign({}, t, { opts: texts.map((x) => ({ text: x })), ok: texts.indexOf(t.right) });
  }
  function renderMasterIntro(run) {
    const m = $(_t('<div class="modal-bg"><div class="modal"><div class="title" style="font-size:22px">⭐ Мастер-урок</div><div class="sub">Урок стал сложнее: больше вопросов') + (FACT_DECKS.includes(run.deck) ? '' : _t(', 6 вариантов ответа')) + _t(' и без подсказок. Ответь верно на 90%, и получишь третью звезду.</div><button class="btn primary">Начать</button><button class="btn">Назад</button></div></div>'));
    const [ok, no] = m.querySelectorAll('.btn');
    ok.onclick = () => { m.remove(); renderTask(run); };
    no.onclick = () => m.remove();
    app.appendChild(m);
  }
  const RANKS = [[1, _t('Юнга')], [3, _t('Ученик')], [5, _t('Следопыт')], [8, _t('Знаток')], [12, _t('Эрудит')], [16, _t('Мудрец')], [20, _t('Профессор')], [25, _t('Академик')], [30, _t('Великий мудрец')]];
  function rank(l) { let r = RANKS[0], n = null; RANKS.forEach((x, i) => { if (l >= x[0]) { r = x; n = RANKS[i + 1] || null; } }); return { name: r[1], next: n }; }
  const crowns = () => state.crowns || (state.crowns = {});
  // island trial: 12 questions from medium to ultra, never easy ones
  const TRIAL_LVS = [2, 2, 2, 3, 3, 3, 3, 3, 4, 4, 4, 4];
  function renderTrialIntro(isl) {
    const got = crowns()[isl.id];
    const m = $(_t('<div class="modal-bg"><div class="modal"><div class="title" style="font-size:22px">👑 Испытание острова</div><div class="sub">12 вопросов по всему острову «') + esc(isl.name) + _t('», от средних до самых сложных. На каждый 15 секунд, подсказок нет. Можно ошибиться только 2 раза: третья ошибка заканчивает испытание.<br><br>Награда: ') + (got ? _t('50 опыта (корона уже твоя)') : _t('золотая корона на карте и 150 опыта')) + _t('.</div><button class="btn primary">Начать</button><button class="btn">Назад</button></div></div>'));
    const [ok, no] = m.querySelectorAll('.btn');
    ok.onclick = () => { m.remove(); startTrial(isl); };
    no.onclick = () => m.remove();
    app.appendChild(m);
  }
  function startTrial(isl) {
    const tasks = byLevel(tasksAt(TRIAL_LVS, [isl.id], null, 2).map(harden));
    renderTask(newRun({ isl, idx: -1, ids: [], deck: isl.id, tasks, trial: true, lives: 3, back: () => renderIsland(isl) }));
  }
  function trialTop(run) {
    const pct = Math.round(100 * run.pos / run.tasks.length);
    return '<div class="progress"><i style="width:' + pct + '%"></i></div><div class="pill lives">' + '❤️'.repeat(Math.max(0, run.lives)) + '🤍'.repeat(3 - Math.max(0, run.lives)) + '</div>';
  }
  function trialTimer(run, t) {
    clearTimeout(run.tm);
    const pos = run.pos;
    const scr = app.querySelector('.screen');
    const bar = $('<div class="tclock"><i></i></div>');
    scr.querySelector('.topbar').after(bar);
    run.tm = setTimeout(() => {
      if (run.quit || run.pos !== pos || run.lock === pos) return;
      scr.querySelectorAll('.task button').forEach((b) => (b.disabled = true));
      if (t.kind === 'choice' && t.ok >= 0) { const bs = scr.querySelectorAll('.answers .btn'); if (bs[t.ok]) bs[t.ok].classList.add('good'); }
      answered(run, t, false, scr, _t('Время вышло!'));
    }, TRIAL_SEC * 1000);
  }
  const TRIAL_SEC = 15;
  function trialAnswered(run, t, correct, scr, why) {
    if (run.lock === run.pos) return;
    run.lock = run.pos; clearTimeout(run.tm);
    run.total++;
    if (correct) run.firstTry++; else run.lives--;
    const lv = scr.querySelector('.lives'); if (lv) lv.textContent = '❤️'.repeat(Math.max(0, run.lives)) + '🤍'.repeat(3 - Math.max(0, run.lives));
    const fb = scr.querySelector('.feedback');
    const next = () => { if (run.quit) return; if (run.lives <= 0) return trialEnd(run, false); run.pos++; renderTask(run); };
    if (correct) { fb.className = 'feedback show ok'; fb.textContent = one([_t('Верно!'), _t('Отлично!'), _t('Так держать!')]); setTimeout(next, 700); }
    else whySheet(fb, 'no', (why ? why + ' ' : '') + _t('Правильно: <b>') + esc(t.right || '') + '</b>', t, run.lives > 0 ? _t('Дальше') : _t('Итоги'), next);
  }
  function trialEnd(run, win) {
    clearTimeout(run.tm); run.quit = true;
    const id = run.isl.id, first = win && !crowns()[id];
    if (win && first) crowns()[id] = Date.now();
    const xp = win ? (first ? 150 : 50) : run.firstTry * 3;
    const lv = addXp(xp);
    dayStat('', id);
    const newAch = checkAchievements();
    const scr = sky($('<div class="screen"><div class="result"><img class="owl" alt="" src="' + ART.owl + '"><div class="title">' + (win ? (first ? _t('Корона твоя! 👑') : _t('Испытание пройдено!')) : _t('Испытание не пройдено')) + '</div>' + (win ? '<div class="crown-big">👑</div>' : '') + '<div class="card statrow"><div><b>' + run.firstTry + '/' + run.tasks.length + _t('</b>верно</div><div><b>+') + xp + _t('</b>опыта</div></div><div class="sub">') + (win ? (first ? _t('Остров «') + esc(run.isl.name) + _t('» покорён. Корона теперь горит на карте.') : _t('Ты снова доказал, что знаешь этот остров.')) : _t('Повтори уроки острова и попробуй ещё раз. У тебя получится!')) + _t('</div><button class="btn c2" data-again>Ещё раз</button><button class="btn primary">К острову</button></div></div>')));
    scr.querySelector('[data-again]').onclick = () => startTrial(run.isl);
    scr.querySelector('.btn.primary').onclick = () => maybeInterstitial(() => renderIsland(run.isl));
    show(scr);
    let delay = 400;
    if (lv.after > lv.before) { setTimeout(() => levelUp(lv.after), delay); delay += 2400; }
    newAch.forEach((a) => { setTimeout(() => toast(_t('🏆 Достижение: ') + a.name, 2000), delay); delay += 2200; });
  }

  function learnCard(deck, id) {
    const L = T[deck].learn(id);
    return '<div class="card">' + L.img + '<div class="title">' + esc(L.title) + '</div><div class="facts">' + L.lines.map((l) => '<p style="margin:6px 0">' + l + '</p>').join('') + '</div></div>';
  }

  function renderLearn(run, i) {
    const id = run.ids[i];
    qref({ item: run.deck + ':' + id, kind: 'learn' });
    const dots = run.ids.map((_, k) => '<i class="' + (k === i ? 'on' : '') + '"></i>').join('');
    const scr = sky($(_t('<div class="screen"><div class="topbar"><button class="iconbtn">✕</button><div class="sub" style="flex:1">Узнай · ') + (i + 1) + _t(' из ') + run.ids.length + '</div></div><div class="learn">' + learnCard(run.deck, id) + '<div class="dots">' + dots + '</div></div><button class="btn primary">' + (i + 1 < run.ids.length ? _t('Дальше') : _t('Проверим себя!')) + '</button></div>'));
    scr.querySelector('.iconbtn').onclick = run.back;
    scr.querySelector('.btn').onclick = () => (i + 1 < run.ids.length ? renderLearn(run, i + 1) : renderTask(run));
    show(scr);
  }

  function taskScreen(run, inner) {
    const pct = Math.round(100 * run.pos / run.tasks.length);
    const top = run.ladder ? ladderTop(run) : run.arena ? arenaTop(run) : run.trial ? trialTop(run) : run.tourn ? tournTop(run) : '<div class="progress"><i style="width:' + pct + '%"></i></div>';
    const scr = sky($('<div class="screen"><div class="topbar"><button class="iconbtn">✕</button>' + top + '</div><div class="task"></div><div class="feedback"></div></div>'));
    scr.querySelector('.iconbtn').onclick = () => { if (run.trial || run.tourn) { run.quit = true; clearTimeout(run.tm); } (run.ladder ? ladderQuit(run) : run.arena ? arenaQuit(run) : run.back()); };
    const task = scr.querySelector('.task');
    task.appendChild(inner);
    const ans = task.querySelector('.answers,.flaggrid,.tf,.pairs');
    if (ans && !run.ladder) ans.parentNode.insertBefore($('<img class="owl-mid" alt="" src="' + ART.owl + '">'), ans);
    show(scr);
    return scr;
  }

  function renderTask(run) {
    if (run.arena) { if (run.done) return; arenaPrepare(run); arenaQStart(run); }
    if (run.pos >= run.tasks.length) return run.ladder ? ladderWin(run) : run.trial ? trialEnd(run, true) : run.tourn ? tournEnd(run) : finish(run);
    const t = run.tasks[run.pos];
    seenTask(t);
    qref({ item: t.item || '', kind: t.kind, ans: t.right, opts: t.kind === 'choice' ? t.opts.map((o) => o.text) : null, why: whyOf(t) });
    ({ choice: tChoice, grid: tGrid, tf: tTrueFalse, pairs: tPairs })[t.kind](run, t);
    if (run.trial) trialTimer(run, t);
    if (run.tourn) tournTimer(run, t);
  }

  function answered(run, t, correct, scr, why) {
    statHit(t, correct);
    if (run.trial) return trialAnswered(run, t, correct, scr, why);
    if (run.tourn) return tournAnswered(run, t, correct, scr, why);
    if (run.ladder) return ladderAnswered(run, t, correct, scr);
    if (run.arena) return arenaAnswered(run, t, correct);
    if (!t.retry) run.total++;
    if (correct) {
      if (!t.retry && !t.missed) { run.firstTry++; run.combo++; run.xp += XP_CORRECT + (run.combo >= 3 ? XP_COMBO : 0); }
      if (!t.retry && run.review && t.item) srsHit(t.item, true);
    } else {
      run.combo = 0;
      t.missed = true;
      if (t.item) { run.mistakes.add(t.item); srsHit(t.item, false); }
    }
    const fb = scr.querySelector('.feedback');
    const head = correct ? (run.combo >= 3 ? _t('Верно! Серия ') + run.combo + ' 🔥' : one([_t('Верно!'), _t('Отлично!'), _t('Так держать!'), _t('Супер!')])) : '';
    const next = () => { run.pos++; renderTask(run); };
    if (correct && t.deep && !t.retry) {
      whySheet(fb, 'ok', head, t, _t('Дальше'), next);
    } else if (correct) {
      fb.className = 'feedback show ok';
      fb.textContent = head;
      setTimeout(next, 750);
    } else {
      if (!run.daily) run.tasks.push(Object.assign({}, t, { retry: true, missed: false, opts: t.opts, ok: t.ok }));
      whySheet(fb, 'no', _t('Правильно: <b>') + esc(t.right) + '</b>', t, _t('Понятно'), next, run.daily ? '' : _t('Вернёмся к этому в конце урока.'));
    }
  }

  function tChoice(run, t) {
    const box = $('<div style="display:contents"><div class="card q-card">' + t.q + '</div><div class="answers"></div></div>');
    const ans = box.querySelector('.answers');
    let locked = false;
    const btns = t.opts.map((o, k) => {
      const b = $('<button class="btn c' + k + '"' + (TEST && k === t.ok ? ' data-ok' : '') + '>' + esc(o.text) + '</button>');
      b.onclick = () => {
        if (locked) return; locked = true;
        const ok = k === t.ok;
        b.classList.add(ok ? 'good' : 'bad');
        if (!ok) btns[t.ok].classList.add('good');
        answered(run, t, ok, scr);
      };
      ans.appendChild(b);
      return b;
    });
    const scr = taskScreen(run, box);
    if (run.ladder) return ladderLifelines(run, t, btns, scr);
    if (run.arena || run.hard || run.trial || run.tourn) return;
    const h = $(_t('<button class="hintbtn" aria-label="Подсказка">💡<small>AD</small></button>'));
    h.onclick = () => rewarded(_t('Подсказка: убираем два неверных ответа'), () => { removeTwo(t, btns); h.remove(); });
    scr.querySelector('.topbar').appendChild(h);
  }
  function removeTwo(t, btns) { let n = 0; shuffle(btns.map((_, j) => j)).forEach((j) => { if (j !== t.ok && n < 2 && !btns[j].disabled) { btns[j].classList.add('dim'); btns[j].disabled = true; n++; } }); }

  function tGrid(run, t) {
    const box = $('<div style="display:contents"><div class="card q-card">' + t.q + '</div><div class="flaggrid' + (t.opts.length === 2 ? ' two' : '') + '"></div></div>');
    const grid = box.querySelector('.flaggrid');
    let locked = false;
    const btns = t.opts.map((id, k) => {
      const b = $('<button class="flagbtn"' + (TEST && k === t.ok ? ' data-ok' : '') + '><img alt="" src="' + flag(id) + '">' + (t.labels ? '<span class="cap">' + esc(nm(id)) + '</span>' : '') + '</button>');
      b.onclick = () => {
        if (locked) return; locked = true;
        const ok = k === t.ok;
        b.classList.add(ok ? 'good' : 'bad');
        if (!ok) btns[t.ok].classList.add('good');
        answered(run, t, ok, scr);
      };
      grid.appendChild(b);
      return b;
    });
    const scr = taskScreen(run, box);
  }

  function tTrueFalse(run, t) {
    const box = $(_t('<div style="display:contents"><div class="card q-card"><div class="sub">Верно или нет?</div>') + t.q + _t('</div><div class="tf"><button class="btn c1">Неверно</button><button class="btn c2">Верно</button></div></div>'));
    const [no, yes] = box.querySelectorAll('.tf .btn');
    if (TEST) (t.truth ? yes : no).setAttribute('data-ok', '');
    let locked = false;
    const go = (say) => { if (locked) return; locked = true; const ok = say === t.truth; (say ? yes : no).classList.add(ok ? 'good' : 'bad'); answered(run, t, ok, scr); };
    no.onclick = () => go(false); yes.onclick = () => go(true);
    const scr = taskScreen(run, box);
  }

  function tPairs(run, t) {
    const n = t.pairs.length;
    const L = shuffle(t.pairs.map((_, i) => i)), R = shuffle(t.pairs.map((_, i) => i));
    const box = $('<div style="display:contents"><div class="card q-card"><div class="q-text">' + esc(t.title) + '</div><div class="sub">' + esc(t.sub) + '</div></div><div class="pairs"></div></div>');
    const grid = box.querySelector('.pairs');
    let sel = null, left = n, errors = 0;
    const cells = [];
    for (let i = 0; i < n; i++) {
      const a = $('<button class="pair" data-side="L" data-id="' + L[i] + '">' + t.pairs[L[i]].l + '</button>');
      const b = $('<button class="pair" data-side="R" data-id="' + R[i] + '">' + t.pairs[R[i]].r + '</button>');
      grid.appendChild(a); grid.appendChild(b); cells.push(a, b);
    }
    cells.forEach((c) => (c.onclick = () => {
      if (c.classList.contains('done')) return;
      if (!sel || sel.dataset.side === c.dataset.side) { cells.forEach((x) => x.classList.remove('sel')); sel = c; c.classList.add('sel'); return; }
      if (sel.dataset.id === c.dataset.id) {
        sel.classList.add('done'); c.classList.add('done'); sel = null; left--;
        if (!left) {
          if (!errors) answered(run, t, true, scr);
          else { run.total++; run.combo = 0; const fb = scr.querySelector('.feedback'); fb.className = 'feedback show ok'; fb.textContent = _t('Все пары найдены!'); setTimeout(() => { run.pos++; renderTask(run); }, 800); }
        }
      } else {
        errors++; [sel, c].forEach((x) => { x.classList.remove('sel'); x.classList.add('bad'); setTimeout(() => x.classList.remove('bad'), 350); });
        sel = null;
      }
    }));
    const scr = taskScreen(run, box);
  }

  function finish(run) {
    const acc = run.total ? run.firstTry / run.total : 1;
    const stars = acc >= 0.9 ? (run.hard || run.review || run.daily ? 3 : 2) : acc >= 0.7 ? 2 : 1;
    const key = run.isl ? run.isl.id + ':' + run.idx : '';
    if (!run.review && !run.daily) {
      state.stars[key] = Math.max(state.stars[key] || 0, stars);
      run.ids.forEach((id) => learned(run.deck + ':' + id));
    }
    if (run.review) state.reviewed += run.tasks.filter((t) => !t.retry).length;
    if (acc === 1 && !run.review) state.perfect++;
    run.xp += run.daily ? XP_DAILY : XP_LESSON;
    if (run.daily) state.daily[today()] = Math.round(acc * 100);
    state.lessonsDone += run.review || run.daily ? 0 : 1;
    if (!run.review && !run.daily) dayStat('l', run.isl && run.isl.id);
    if (!run.review && !run.daily) questEvent('lessons', 1);
    if (acc === 1 && !run.review) questEvent('perfect', 1);
    if (run.review) questEvent('review', run.tasks.filter((t) => !t.retry).length);
    if (run.daily) questEvent('daily', 1);
    const lv = addXp(run.xp);
    const newAch = checkAchievements();
    const title = run.review ? _t('Повторение пройдено!') : run.daily ? _t('Задание дня выполнено!') : run.hard ? _t('Мастер-урок пройден!') : _t('Урок пройден!');
    const msg = !run.review && !run.daily && !run.hard && stars === 2 && acc >= 0.9 ? _t('Отлично! Третья звезда ждёт в мастер-уроке: пройди этот урок ещё раз.') : run.mistakes.size ? _t('Ошибки (') + run.mistakes.size + _t(') я отправил на остров «Повторение».') : _t('Ни одной ошибки, ты молодец!');
    const goalLine = todayXp() >= state.goal && todayXp() - run.xp < state.goal ? _t('<div class="goalhit">🎉 Цель дня выполнена! Серия: ') + streak() + _t(' дн.</div>') : '';
    const scr = sky($('<div class="screen"><div class="result"><img class="owl" alt="" src="' + ART.owl + '"><div class="title">' + title + '</div>' + (run.review || run.daily ? '' : '<div class="big-stars">' + starsHtml(stars) + '</div>') + '<div class="card statrow"><div><b>' + Math.round(acc * 100) + _t('%</b>точность</div><div><b>+') + run.xp + _t('</b>опыта</div></div>') + goalLine + '<div class="sub">' + esc(msg) + _t('</div><button class="btn c2" data-x2>x2 опыта за рекламу <small>(AD)</small></button><button class="btn primary">Дальше</button></div></div>')));
    const x2 = scr.querySelector('[data-x2]');
    x2.onclick = () => rewarded(_t('Удваиваем опыт'), () => { const l2 = addXp(run.xp); x2.remove(); toast('+' + run.xp + _t(' опыта')); if (l2.after > l2.before) levelUp(l2.after); });
    const tw = !run.review && !run.daily && towerCard();
    if (tw) { const box = scr.querySelector('.result'); box.classList.add('has-tw'); box.appendChild(tw); }
    scr.querySelector('.btn.primary').onclick = () => { lessonExit = true; maybeInterstitial(() => (run.isl && !run.review ? renderIsland(run.isl) : renderMap())); };
    show(scr);
    let delay = 400;
    if (lv.after > lv.before) { setTimeout(() => levelUp(lv.after), delay); delay += 2400; }
    newAch.forEach((a) => { setTimeout(() => toast(_t('🏆 Достижение: ') + a.name, 2000), delay); delay += 2200; });
  }

  function levelUp(l) {
    const unlocked = opensAt(l).map((n) => '«' + n + '»');
    const r = RANKS.find((x) => x[0] === l);
    toast(_t('Новый уровень: ') + l + '!' + (r ? _t(' Звание: «') + r[1] + '».' : '') + (unlocked.length ? _t(' Открыто: ') + unlocked.join(', ') : ''), 2600);
  }

  // ---------- spaced repetition ----------
  function learned(key) { if (!state.srs[key]) { state.srs[key] = { box: 0, due: Date.now() + SRS_DAYS[0] * DAY }; dayStat('f'); } }
  function srsHit(key, good) {
    const r = state.srs[key] || { box: 0, due: 0 };
    if (good) { r.box = Math.min(r.box + 1, SRS_DAYS.length - 1); r.due = Date.now() + SRS_DAYS[r.box] * DAY; }
    else { r.box = 0; r.due = Date.now(); }
    state.srs[key] = r;
    save();
  }
  function validKey(k) { k = baseKey(k); const [d, id] = k.split(':'); if (d === 'math') return !!MT[id]; return T[d] && (FACTS[k] || (COUNTRIES[id] && (d !== 'capitals' || cap(id)) && (d !== 'money' || curw(id)))); }
  function dueReview() { const now = Date.now(); return Object.keys(state.srs).filter((k) => state.srs[k].due <= now && validKey(k)); }
  function startReview() {
    const due = dueReview().sort((a, b) => state.srs[a].due - state.srs[b].due);
    if (!due.length) return toast(_t('Повторять пока нечего. Пройденные карточки вернутся сюда завтра.'), 2400);
    const keys = due.slice(0, 10);
    const run = newRun({ isl: ISL.review, idx: 0, ids: [], tasks: shuffle(keys.map(anyTask)), review: true, back: renderMap });
    renderTask(run);
  }

  // ---------- daily task ----------
  function openDecks() { return DECKS.filter((d) => ISL[d] && LESSONS[d] && isOpen(d)); }
  function randomKeys(n, maxDiff) {
    const keys = [];
    const decks = openDecks();
    let guard = 0;
    while (keys.length < n && guard++ < 500) {
      const d = one(decks);
      const les = LESSONS[d].filter((l) => !maxDiff || (l.difficulty || 1) <= maxDiff);
      const id = one(one(les.length ? les : LESSONS[d]).items);
      const k = d + ':' + id;
      if (!keys.includes(k) && validKey(k)) keys.push(k);
    }
    return keys;
  }
  // ---------- daily quests ----------
  const QUESTS = [
    { id: 'lessons', t: (n) => _t('Пройди ') + n + ' ' + (n < 5 ? _t('урока') : _t('уроков')), n: [2, 3], lv: 1, e: '📘' },
    { id: 'xp', t: (n) => _t('Набери ') + n + _t(' опыта'), n: [80, 120, 160], lv: 1, e: '⭐' },
    { id: 'perfect', t: () => _t('Пройди урок без ошибок'), n: [1], lv: 1, e: '💯' },
    { id: 'review', t: (n) => _t('Повтори ') + n + _t(' карточек'), n: [5, 10], lv: 2, e: '🔁', need: () => dueReview().length >= 5 },
    { id: 'daily', t: () => _t('Выполни задание дня'), n: [1], lv: 1, e: '🎯' },
    { id: 'blitz', t: (n) => _t('Дай ') + n + _t(' ответов в Блице'), n: [8, 12, 15], lv: 2, e: '⏱️' },
    { id: 'duel', t: () => _t('Выиграй дуэль'), n: [1], lv: 3, e: '⚔️' },
    { id: 'surv', t: (n) => _t('Ответь верно ') + n + _t(' раз в Выживании'), n: [5, 8], lv: 4, e: '❤️' },
    { id: 'riddle', t: (n) => _t('Набери ') + n + _t(' очков в Загадках Фили'), n: [120, 160], lv: 2, e: '🦉' },
    { id: 'chrono', t: (n) => _t('Набери ') + n + _t(' очков в Машине времени'), n: [100, 150], lv: 5, e: '⏳' },
    { id: 'ladder', t: (n) => _t('Поднимись на ') + n + _t(' ступеней Лестницы'), n: [5, 7], lv: 3, e: '🪜' },
    { id: 'truth', t: (n) => _t('Набери ') + n + _t(' очков в «Правде или выдумке»'), n: [80, 120, 180], lv: 3, e: '🎭' },
    { id: 'gallery', t: (n) => _t('Набери ') + n + _t(' очков в Галерее'), n: [60, 80], lv: 4, e: '🖼️' },
    { id: 'quote', t: (n) => _t('Набери ') + n + _t(' очков в «Кто сказал?»'), n: [70, 100], lv: 2, e: '💬' },
    { id: 'year', t: (n) => _t('Набери ') + n + _t(' очков в «Угадай год»'), n: [400, 500], lv: 5, e: '🎯' },
  ];
  const QUEST_XP = 30, CHEST_XP = 100;
  function quests() {
    const d = today();
    if (!state.quests || state.quests.day !== d) {
      const r = seeded('q' + d);
      const lv = level(state.xp).l;
      // a quest about a mode appears once that mode is open (year: the «Угадай год» game lives on the chrono island)
      const pool = QUESTS.filter((q) => { const m = q.id === 'year' ? 'chrono' : q.id; return (ISL[m] ? isOpen(m) : lv >= q.lv) && (!q.need || q.need()); }).sort(() => r() - 0.5);
      const pickQ = pool.slice(0, 3).map((q) => ({ id: q.id, goal: q.n[Math.floor(r() * q.n.length)], prog: 0, done: false }));
      state.quests = { day: d, list: pickQ, chest: false };
      save();
    }
    return state.quests;
  }
  function questEvent(id, v, max) {
    if (!state.quests || state.quests.day !== today()) quests();
    let gained = 0;
    state.quests.list.forEach((q) => {
      if (q.id !== id || q.done) return;
      q.prog = max ? Math.max(q.prog, v) : q.prog + v;
      if (q.prog >= q.goal) { q.prog = q.goal; q.done = true; gained++; }
    });
    if (gained) {
      save();
      const before = level(state.xp).l;
      state.xp += QUEST_XP * gained; state.days[today()] = (state.days[today()] || 0) + QUEST_XP * gained; save();
      setTimeout(() => toast(_t('✅ Квест выполнен! +') + QUEST_XP * gained + _t(' опыта'), 2000), 1200);
      if (level(state.xp).l > before) setTimeout(() => levelUp(level(state.xp).l), 3400);
    }
  }
  function questsLeft() { const Q = quests(); return Q.list.filter((q) => !q.done).length + (Q.chest ? 0 : 1); }
  function questsCard() {
    const Q = quests();
    const rows = Q.list.map((q) => {
      const def = QUESTS.find((x) => x.id === q.id);
      return '<button class="quest ' + (q.done ? 'done' : '') + '" data-quest="' + q.id + '"><span class="qe">' + def.e + '</span><span class="qb"><b>' + esc(def.t(q.goal)) + '</b><span class="qbar"><i style="width:' + Math.round(100 * q.prog / q.goal) + '%"></i></span></span><small>' + (q.done ? '✓' : q.prog + '/' + q.goal) + '</small>' + (q.done ? '' : '<i class="qgo">›</i>') + '</button>';
    }).join('');
    const all = Q.list.every((q) => q.done);
    const chest = Q.chest ? _t('<div class="chest open">🎁 Сундук открыт. Новые квесты завтра!</div>') : '<button class="chest ' + (all ? 'ready' : '') + '" data-chest>' + (all ? _t('🎁 Открыть сундук: +') + CHEST_XP + _t(' опыта') : _t('🔒 Сундук откроется, когда выполнишь все три')) + '</button>';
    return _t('<div class="card quests"><div class="sub" style="text-align:left">Квесты дня · +') + QUEST_XP + _t(' опыта за каждый</div>') + rows + chest + '</div>';
  }
  // a tap on a quest opens the island or mode where it is done
  function questGo(id) {
    const isl = { blitz: 'blitz', duel: 'duel', surv: 'surv', riddle: 'riddle', chrono: 'chrono', ladder: 'ladder', truth: 'truth', gallery: 'gallery', quote: 'quote', year: 'chrono' }[id];
    if (isl && ISL[isl] && !isOpen(isl)) return toast(_t('Откроется на уровне ') + ISL[isl].unlock);
    if (id === 'review') return startReview();
    if (id === 'daily') { if (state.daily[today()] !== undefined) return toast(_t('Задание дня уже выполнено')); return startDaily(); }
    if (id === 'ladder') return renderLadderIntro();
    if (MODES[id]) return renderArenaIntro(id);
    if (id === 'riddle' || id === 'chrono' || id === 'quote') return renderModeIntro(id);
    if (id === 'year') return startYear();
    if (id === 'truth') return renderTruthIntro();
    if (id === 'gallery') return renderGalleryIntro();
    // lessons, xp, a perfect lesson: the next lesson on the map
    renderMap(); goNextIsland();
  }
  function goNextIsland() {
    const isl = ISLANDS.slice().reverse().find((i) => !i.mode && LESSONS[i.id] && isOpen(i.id) && !islandDone(i.id)) || ISLANDS.slice().reverse().find((i) => !i.mode && LESSONS[i.id] && isOpen(i.id));
    if (!isl) return;
    setTimeout(() => {
      const map = app.querySelector('.map'), h = map && map.querySelector('[data-isl="' + isl.id + '"]');
      if (!h) return;
      const r = h.getBoundingClientRect(), m = map.getBoundingClientRect();
      map.scrollTop += r.top - m.top - m.height * 0.45;
      h.classList.add('hint'); setTimeout(() => h.classList.remove('hint'), 3000);
    }, 120);
  }
  function bindQuests(scr) { scr.querySelectorAll('[data-quest]').forEach((b) => (b.onclick = () => questGo(b.dataset.quest))); }
  function bindChest(scr, rerender) {
    bindQuests(scr);
    const b = scr.querySelector('[data-chest]');
    if (!b) return;
    b.onclick = () => {
      const Q = quests();
      if (!Q.list.every((q) => q.done)) return toast(_t('Сначала выполни все три квеста'), 1800);
      Q.chest = true; save();
      const lv = addXp(CHEST_XP);
      const m = $('<div class="modal-bg"><div class="modal"><div class="big-emoji">🎁</div><div class="title" style="font-size:22px">+' + CHEST_XP + _t(' опыта!</div><div class="sub">Все квесты дня выполнены. Так держать!</div><button class="btn c2">Удвоить за рекламу (AD)</button><button class="btn primary">Забрать</button></div></div>'));
      const [x2, ok] = m.querySelectorAll('.btn');
      x2.onclick = () => { m.remove(); rewarded(_t('Удваиваем сундук'), () => { const l2 = addXp(CHEST_XP); toast('+' + CHEST_XP + _t(' опыта'), 1600); if (l2.after > l2.before) levelUp(l2.after); rerender(); }); };
      ok.onclick = () => { m.remove(); rerender(); };
      app.appendChild(m);
      if (lv.after > lv.before) setTimeout(() => levelUp(lv.after), 600);
    };
  }

  const DAILY_LVS = [1, 1, 2, 2, 2, 2, 3, 3, 3, 4];
  function startDaily() { const run = newRun({ isl: null, tasks: byLevel(tasksAt(DAILY_LVS, openDecks())), daily: true, back: renderMap }); renderTask(run); }
  function renderDailyIntro() {
    const done = state.daily[today()];
    const scr = sky($(_t('<div class="screen with-nav"><div class="title">Задание дня</div><div class="daily-col"><div class="card daily-card"><div class="big-emoji sm">🎯</div><div class="facts" style="text-align:center">') + (done !== undefined ? _t('Сегодня уже выполнено, точность ') + done + _t('%.<br>Новое задание будет завтра.') : _t('10 вопросов со всех открытых островов.<br>Награда: <b>+') + XP_DAILY + _t(' опыта</b> сверху.')) + '</div>' + (done === undefined ? _t('<button class="btn primary" data-start>Начать</button>') : '') + _t('<div class="sub">Серия дней: 🔥 ') + streak() + '</div></div>' + questsCard() + '</div></div>'));
    const b = scr.querySelector('[data-start]');
    if (b) b.onclick = startDaily;
    bindChest(scr, renderDailyIntro);
    show(scr);
    app.appendChild(navbar('daily'));
  }

  // ---------- ladder ----------
  function renderLadderIntro() {
    const steps = LADDER_XP.map((x, i) => '<div class="lstep' + (LADDER_SAFE.includes(i) ? ' safe' : '') + '"><span>' + (i + 1) + '</span><b>' + x + '</b></div>').reverse().join('');
    const scr = sky($(_t('<div class="screen"><div class="topbar"><button class="iconbtn">‹</button><div class="title" style="flex:1;margin:0">Лестница</div><div class="pill">рекорд ') + state.ladderBest + '/15</div></div><div class="ladder-intro"><div class="steps">' + steps + _t('</div><div class="card facts" style="font-size:15px">15 вопросов, каждый сложнее предыдущего. Одна ошибка, и подъём окончен. Ступени 5 и 10 — <b>несгораемые</b>: их опыт останется. Можно забрать опыт и уйти в любой момент.<br>Подсказки: <b>½</b> убрать два, <b>👥</b> мнение зала, <b>🦉</b> совет Фили.</div><button class="btn primary">Подняться</button></div></div>')));
    scr.querySelector('.iconbtn').onclick = renderMap;
    scr.querySelector('.btn.primary').onclick = startLadder;
    show(scr);
  }
  const LADDER_LVS = [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4];
  function startLadder() {
    const tasks = [];
    // 15 steps, each not easier than the previous one: levels 1 → 4
    const used = new Set();
    LADDER_LVS.forEach((lv) => {
      let t = null, guard = 0;
      while (!t && guard++ < 30) {
        const cand = tasksAt([lv], openDecks(), used)[0];
        if (cand && cand.kind === 'choice' && cand.opts.length === 4) t = cand;
      }
      tasks.push(t || choice('', _t('<div class="q-text">Сколько планет в Солнечной системе?</div>'), _t('Восемь'), [_t('Семь'), _t('Девять'), _t('Десять')]));
    });
    const run = newRun({ ladder: true, tasks, life: { half: true, hall: true, owl: true }, second: true, back: renderMap });
    renderTask(run);
  }
  function ladderTop(run) {
    return _t('<div class="ladder-top"><span>Ступень ') + (run.pos + 1) + _t(' из 15</span><b>') + LADDER_XP[run.pos] + _t(' опыта</b></div>');
  }
  function ladderLifelines(run, t, btns, scr) {
    const bar = $('<div class="lifelines"><button data-l="half">½</button><button data-l="hall">👥</button><button data-l="owl">🦉</button></div>');
    const step = run.pos;
    bar.querySelectorAll('button').forEach((b) => {
      const k = b.dataset.l;
      if (!run.life[k]) { b.classList.add('used'); b.innerHTML += '<small>AD</small>'; }
      b.onclick = () => {
        const use = () => {
          run.life[k] = false; b.classList.add('used');
          if (k === 'half') removeTwo(t, btns);
          if (k === 'hall') hallVote(t, btns, step, scr);
          if (k === 'owl') owlAdvice(t, btns, step, scr);
        };
        if (run.life[k]) use(); else rewarded(_t('Ещё одна подсказка'), use);
      };
    });
    const ans = scr.querySelector('.answers'); ans.parentNode.insertBefore(bar, ans);
  }
  function hallVote(t, btns, step, scr) {
    const alive = btns.map((b, j) => (b.disabled ? -1 : j)).filter((j) => j >= 0);
    const p = 0.75 - step * 0.025;
    const pct = {}; let rest = 100;
    const okShare = Math.round(100 * (p + Math.random() * 0.15));
    pct[t.ok] = Math.min(okShare, 92); rest -= pct[t.ok];
    const others = alive.filter((j) => j !== t.ok);
    others.forEach((j, i) => { const v = i === others.length - 1 ? rest : Math.floor(Math.random() * rest); pct[j] = v; rest -= v; });
    btns.forEach((b, j) => { if (pct[j] !== undefined) b.insertAdjacentHTML('beforeend', '<span class="vote" style="width:' + pct[j] + '%"></span><span class="vpct">' + pct[j] + '%</span>'); });
  }
  function owlAdvice(t, btns, step, scr) {
    const right = Math.random() < 0.95 - step * 0.02;
    const alive = btns.map((b, j) => (b.disabled ? -1 : j)).filter((j) => j >= 0 && j !== t.ok);
    const j = right || !alive.length ? t.ok : one(alive);
    const fb = scr.querySelector('.feedback');
    fb.className = 'feedback show ok';
    fb.innerHTML = loc(_t('🦉 Филя: «Я думаю, это <b>') + esc(t.opts[j].text) + '</b>' + (step > 9 ? _t(', но я не уверен') : '') + '»');
  }
  function ladderAnswered(run, t, correct, scr) {
    const fb = scr.querySelector('.feedback');
    if (correct) {
      if (t.item) srsHit(t.item, true);
      fb.className = 'feedback show ok';
      fb.textContent = _t('Верно! +') + LADDER_XP[run.pos] + _t(' опыта');
      state.ladderBest = Math.max(state.ladderBest, run.pos + 1); save(); questEvent('ladder', run.pos + 1, true);
      setTimeout(() => { run.pos++; if (run.pos >= 15) return ladderWin(run); ladderBetween(run); }, 900);
    } else {
      if (t.item) srsHit(t.item, false);
      whySheet(fb, 'no', _t('Правильно: <b>') + esc(t.right) + '</b>', t, _t('Дальше'), () => ladderFail(run));
    }
  }
  function safeXp(pos) { let x = 0; LADDER_SAFE.forEach((s) => { if (pos > s) x = LADDER_XP[s]; }); return x; }
  function ladderBetween(run) {
    if (!LADDER_SAFE.includes(run.pos - 1) && run.pos % 3 !== 0) return renderTask(run);
    const got = LADDER_XP[run.pos - 1];
    const scr = sky($('<div class="screen"><div class="result"><img class="owl" alt="" src="' + ART.owl + _t('"><div class="title">Ступень ') + run.pos + _t(' пройдена!</div><div class="card statrow"><div><b>') + got + _t('</b>опыта сейчас</div><div><b>') + safeXp(run.pos) + _t('</b>несгораемо</div></div><button class="btn c2">Забрать ') + got + _t(' и уйти</button><button class="btn primary">Дальше вверх</button></div></div>')));
    const [take, go] = scr.querySelectorAll('.btn');
    take.onclick = () => ladderEnd(run, got, _t('Ты забрал ') + got + _t(' опыта на ступени ') + run.pos + '.');
    go.onclick = () => renderTask(run);
    show(scr);
  }
  function ladderQuit(run) {
    const got = run.pos ? LADDER_XP[run.pos - 1] : 0;
    ladderEnd(run, got, run.pos ? _t('Ты забрал ') + got + _t(' опыта на ступени ') + run.pos + '.' : _t('Подъём отменён.'));
  }
  function ladderFail(run) {
    if (run.second) {
      const m = $(_t('<div class="modal-bg"><div class="modal"><div class="title" style="font-size:20px">Второй шанс?</div><div class="sub">Посмотри рекламу и продолжи с этой же ступени с новым вопросом.</div><button class="btn primary">Второй шанс (AD)</button><button class="btn">Нет, закончить</button></div></div>'));
      const [ok, no] = m.querySelectorAll('.btn');
      ok.onclick = () => { m.remove(); run.second = false; rewardedFake(() => { const t = tasksAt([run.tasks[run.pos].lv || LADDER_LVS[run.pos] || 3], openDecks())[0]; run.tasks[run.pos] = t && t.kind === 'choice' && t.opts.length === 4 ? t : run.tasks[run.pos]; renderTask(run); }); };
      no.onclick = () => { m.remove(); const x = safeXp(run.pos); ladderEnd(run, x, _t('Подъём окончен на ступени ') + (run.pos + 1) + _t('. Несгораемый опыт: ') + x + '.'); };
      app.appendChild(m);
      return;
    }
    const x = safeXp(run.pos);
    ladderEnd(run, x, _t('Подъём окончен на ступени ') + (run.pos + 1) + _t('. Несгораемый опыт: ') + x + '.');
  }
  function ladderWin(run) { ladderEnd(run, LADDER_XP[14], _t('Ты поднялся на самую вершину! 🌟')); }
  function ladderEnd(run, xp, msg) {
    const lv = addXp(xp);
    const newAch = checkAchievements();
    const scr = sky($('<div class="screen"><div class="result"><img class="owl" alt="" src="' + ART.owl + _t('"><div class="title">Лестница</div><div class="card statrow"><div><b>') + run.pos + _t('/15</b>ступеней</div><div><b>+') + xp + _t('</b>опыта</div></div><div class="sub">') + esc(msg) + _t('</div><button class="btn c2">Ещё раз</button><button class="btn primary">На карту</button></div></div>')));
    const [again, home] = scr.querySelectorAll('.btn');
    again.onclick = () => maybeInterstitial(startLadder);
    home.onclick = () => maybeInterstitial(renderMap);
    show(scr);
    let delay = 400;
    if (lv.after > lv.before) { setTimeout(() => levelUp(lv.after), delay); delay += 2400; }
    newAch.forEach((a) => { setTimeout(() => toast(_t('🏆 Достижение: ') + a.name, 2000), delay); delay += 2200; });
  }

  // ---------- arena: blitz, duel, survival ----------
  const RIVALS = [
    { e: '🦔', name: _t('Ёжик Тим'), p: 0.55, spd: 0.7 },
    { e: '🐿️', name: _t('Белка Зоя'), p: 0.62, spd: 0.85 },
    { e: '🦝', name: _t('Енот Бо'), p: 0.68, spd: 0.95 },
    { e: '🦫', name: _t('Бобр Бруно'), p: 0.74, spd: 1.05 },
    { e: '🐼', name: _t('Панда Пин'), p: 0.8, spd: 1.15 },
    { e: '🦊', name: _t('Лис Финик'), p: 0.85, spd: 1.3 },
    { e: '🦅', name: _t('Орёл Гром'), p: 0.9, spd: 1.45 },
  ];
  const MODES = {
    blitz: { name: _t('Блиц'), e: '⏱️', best: () => state.blitzBest || 0,
      rules: _t('У тебя <b>60 секунд</b>. Отвечай как можно быстрее: каждый верный ответ — очко. Серия из 5 верных подряд даёт <b>+3 секунды</b>. Ошибка не отнимает очки, но тратит время.') },
    duel: { name: _t('Дуэль'), e: '⚔️', best: () => state.duelWins || 0,
      rules: _t('<b>10 вопросов</b> против соперника. За верный ответ 10 очков и до 10 за скорость. На каждый вопрос 10 секунд. Победишь — откроется следующий, более сильный соперник.') },
    surv: { name: _t('Выживание'), e: '❤️', best: () => state.survBest || 0,
      rules: _t('У тебя <b>3 жизни</b>. Вопросы не кончаются и становятся всё сложнее, а времени на ответ всё меньше. Ошибка или конец времени — минус жизнь.') },
  };
  let arenaTimer = null;
  function stopArena() { if (arenaTimer) clearInterval(arenaTimer); arenaTimer = null; }
  // arena question of exactly level lv (a card is not repeated within a run)
  function arenaTask(run, lv) {
    for (let g = 0; g < 30; g++) {
      if (g === 25) run.used.clear();
      const t = tasksAt([lv], openDecks(), run.used)[0];
      if (t && (t.kind === 'choice' || t.kind === 'grid')) return t;
    }
    return choice('', _t('<div class="q-text">Сколько планет в Солнечной системе?</div>'), _t('Восемь'), [_t('Семь'), _t('Девять'), _t('Десять')]);
  }
  function survDiff(run) { return run.score < 6 ? 1 : run.score < 14 ? 2 : run.score < 24 ? 3 : 4; }
  function survTime(run) { return run.score < 8 ? 15 : run.score < 18 ? 12 : run.score < 30 ? 10 : 8; }

  function renderArenaIntro(mode) {
    stopArena();
    const M = MODES[mode];
    let extra = '';
    if (mode === 'duel') {
      const r = state.duelRank || 0;
      extra = '<div class="rivals">' + RIVALS.map((x, i) => '<div class="rival ' + (i < r ? 'won' : i === r ? 'cur' : 'lock') + '"><span>' + x.e + '</span><small>' + esc(x.name.split(' ')[1]) + '</small>' + (i < r ? '<i>✓</i>' : '') + '</div>').join('') + '</div>';
      const rv = RIVALS[Math.min(r, RIVALS.length - 1)];
      extra += '<div class="card vs"><div>' + avatar('vsa') + _t('<b>Ты</b></div><div class="vsx">VS</div><div><span class="re">') + rv.e + '</span><b>' + esc(rv.name) + '</b></div></div>';
    }
    const bestLine = mode === 'duel' ? _t('побед ') + M.best() : _t('рекорд ') + M.best();
    const scr = sky($('<div class="screen"><div class="topbar"><button class="iconbtn">‹</button><div class="title" style="flex:1;margin:0">' + M.e + ' ' + M.name + '</div><div class="pill">' + bestLine + '</div></div><div class="arena-intro">' + extra + '<div class="card facts" style="font-size:15px">' + M.rules + '</div>' + leagueMini() + '<button class="btn primary">' + (mode === 'duel' ? _t('В бой!') : _t('Начать')) + '</button></div></div>'));
    scr.querySelector('.iconbtn').onclick = renderMap;
    scr.querySelector('.btn.primary').onclick = () => startArena(mode);
    const lm = scr.querySelector('.league-mini'); if (lm) lm.onclick = renderLeague;
    show(scr);
  }

  function startArena(mode) {
    stopArena();
    const run = newRun({ arena: mode, tasks: [], used: new Set(), score: 0, combo: 0, back: renderMap });
    if (mode === 'blitz') { run.end = Date.now() + 60000; }
    if (mode === 'duel') { run.rival = RIVALS[Math.min(state.duelRank || 0, RIVALS.length - 1)]; run.bot = 0; run.n = 10; }
    if (mode === 'surv') { run.lives = 3; run.cont = true; }
    arenaTimer = setInterval(() => arenaTick(run), 100);
    renderTask(run);
  }
  function arenaPrepare(run) {
    // called by renderTask before a question is shown
    if (run.pos < run.tasks.length) return;
    const d = run.arena === 'surv' ? survDiff(run) : run.arena === 'duel' ? (run.pos < 3 ? 1 : run.pos < 6 ? 2 : run.pos < 9 ? 3 : 4) : (run.score < 10 ? 1 : run.score < 20 ? 2 : 3);
    run.tasks.push(arenaTask(run, d));
  }
  function arenaQStart(run) {
    run.locked = false;
    run.qStart = Date.now();
    if (run.arena === 'duel') {
      run.qEnd = run.qStart + 10000;
      const r = run.rival;
      run.botOk = Math.random() < r.p;
      run.botAt = run.qStart + Math.min(9500, (2200 + Math.random() * 5200) / r.spd);
      run.botDone = false;
    }
    if (run.arena === 'surv') run.qEnd = run.qStart + survTime(run) * 1000;
  }
  function arenaTop(run) {
    if (run.arena === 'blitz') return '<div class="arena-top"><span class="ascore">⭐ ' + run.score + '</span><div class="abar"><i class="atime"></i></div><b class="asec">60</b></div>';
    if (run.arena === 'duel') return _t('<div class="arena-top duel"><span>Ты <b class="ame">') + run.score + '</b></span><div class="abar"><i class="atime"></i></div><span class="abot">' + run.rival.e + ' <b>' + run.bot + '</b><i class="bstat"></i></span></div>';
    return '<div class="arena-top"><span class="alives">' + '❤️'.repeat(run.lives) + '<span class="off">' + '🤍'.repeat(Math.max(0, 3 - run.lives)) + '</span></span><div class="abar"><i class="atime"></i></div><span class="ascore">⭐ ' + run.score + '</span></div>';
  }
  function arenaTick(run) {
    if (run.done) return stopArena();
    const now = Date.now();
    const bar = app.querySelector('.atime');
    if (run.arena === 'blitz') {
      const left = Math.max(0, run.end - now);
      if (bar) { bar.style.width = (100 * left / 60000) + '%'; bar.classList.toggle('hurry', left < 10000); }
      const s = app.querySelector('.asec'); if (s) s.textContent = Math.ceil(left / 1000);
      if (!left) { run.done = true; stopArena(); setTimeout(() => arenaEnd(run), 300); }
      return;
    }
    if (run.locked || !run.qEnd) return;
    const left = Math.max(0, run.qEnd - now), tot = run.qEnd - run.qStart;
    if (bar) { bar.style.width = (100 * left / tot) + '%'; bar.classList.toggle('hurry', left < 3000); }
    if (run.arena === 'duel' && !run.botDone && now >= run.botAt) botAnswer(run, true);
    if (!left) arenaTimeout(run);
  }
  function botAnswer(run, live) {
    run.botDone = true;
    let pts = 0;
    if (run.botOk) pts = 10 + Math.round(10 * Math.max(0, run.qEnd - run.botAt) / 10000);
    run.botPts = pts; run.bot += pts;
    if (live) { const b = app.querySelector('.bstat'); if (b) { b.textContent = _t('ответил'); b.classList.add('on'); } }
  }
  function arenaTimeout(run) {
    if (run.locked) return;
    run.locked = true;
    const t = run.tasks[run.pos];
    app.querySelectorAll('.answers .btn,.flaggrid .flagbtn').forEach((b, k) => { b.disabled = true; if (k === t.ok) b.classList.add('good'); });
    arenaResolve(run, t, false, true);
  }
  function arenaAnswered(run, t, correct) {
    if (run.locked && run.arena !== 'blitz') return;
    run.locked = true;
    arenaResolve(run, t, correct, false);
  }
  function arenaResolve(run, t, correct, timeout) {
    statHit(t, correct);
    const fb = app.querySelector('.feedback');
    const now = Date.now();
    if (t.item) srsHit(t.item, correct);
    if (run.arena === 'blitz') {
      if (run.done) return;
      if (correct) {
        run.score++; run.combo++;
        if (run.combo % 5 === 0) { run.end += 3000; fb.className = 'feedback show ok'; fb.textContent = _t('Серия ') + run.combo + _t('! +3 секунды'); }
      } else { run.combo = 0; fb.className = 'feedback show no'; fb.innerHTML = loc(_t('Правильно: <b>') + esc(t.right) + '</b>'); }
      setTimeout(() => { if (run.done) return; run.pos++; renderTask(run); }, correct ? (run.combo % 5 === 0 ? 500 : 220) : 900);
      return;
    }
    if (run.arena === 'duel') {
      if (!run.botDone) botAnswer(run, false);
      let pts = 0;
      if (correct) pts = 10 + Math.round(10 * Math.max(0, run.qEnd - now) / 10000);
      run.score += pts; if (correct) run.firstTry++;
      fb.className = 'feedback show ' + (correct ? 'ok' : 'no');
      fb.innerHTML = loc((correct ? _t('Верно! +') + pts : timeout ? _t('Время вышло. Правильно: <b>') + esc(t.right) + '</b>' : _t('Правильно: <b>') + esc(t.right) + '</b>') + '<br><small>' + run.rival.e + ' ' + esc(run.rival.name) + ': ' + (run.botPts ? '+' + run.botPts : _t('ошибся')) + '</small>');
      const me = app.querySelector('.ame'); if (me) me.textContent = run.score;
      const ab = app.querySelector('.abot b'); if (ab) ab.textContent = run.bot;
      setTimeout(() => { run.pos++; if (run.pos >= run.n) { run.done = true; stopArena(); return arenaEnd(run); } renderTask(run); }, correct ? 1100 : 1700);
      return;
    }
    // survival
    if (correct) { run.score++; fb.className = 'feedback show ok'; fb.textContent = one([_t('Верно!'), _t('Отлично!'), _t('Держишься!')]); }
    else {
      run.lives--;
      fb.className = 'feedback show no';
      fb.innerHTML = loc((timeout ? _t('Время вышло. ') : '') + _t('Правильно: <b>') + esc(t.right) + _t('</b>. Минус жизнь.'));
      const lv = app.querySelector('.alives'); if (lv) lv.innerHTML = '❤️'.repeat(Math.max(0, run.lives)) + '<span class="off">' + '🤍'.repeat(Math.max(0, 3 - run.lives)) + '</span>';
    }
    setTimeout(() => {
      if (run.lives > 0) { run.pos++; return renderTask(run); }
      if (run.cont) {
        const m = $(_t('<div class="modal-bg"><div class="modal"><div class="title" style="font-size:20px">Ещё одна жизнь?</div><div class="sub">Счёт: ') + run.score + _t('. Посмотри рекламу и продолжай.</div><button class="btn primary">+1 жизнь (AD)</button><button class="btn">Закончить</button></div></div>'));
        const [ok, no] = m.querySelectorAll('.btn');
        ok.onclick = () => { m.remove(); run.cont = false; rewardedFake(() => { run.lives = 1; run.pos++; renderTask(run); }); };
        no.onclick = () => { m.remove(); run.done = true; stopArena(); arenaEnd(run); };
        app.appendChild(m);
        return;
      }
      run.done = true; stopArena(); arenaEnd(run);
    }, correct ? 650 : 1700);
  }
  function arenaQuit(run) {
    if (run.arena === 'duel' && run.pos > 0 && !run.done) {
      const m = $(_t('<div class="modal-bg"><div class="modal"><div class="title" style="font-size:20px">Сдаться?</div><div class="sub">Дуэль засчитается как поражение.</div><button class="btn c1">Сдаться</button><button class="btn">Продолжить</button></div></div>'));
      const [ok, no] = m.querySelectorAll('.btn');
      ok.onclick = () => { m.remove(); run.done = true; stopArena(); run.bot = Math.max(run.bot, run.score + 1); arenaEnd(run); };
      no.onclick = () => m.remove();
      app.appendChild(m);
      return;
    }
    run.done = true; stopArena();
    if (run.score > 0 && run.arena !== 'duel') return arenaEnd(run);
    renderArenaIntro(run.arena);
  }
  function arenaEnd(run) {
    const M = MODES[run.arena];
    let title = M.name, xp = 0, big = '', msg = '', rec = false;
    if (run.arena === 'blitz') {
      rec = run.score > (state.blitzBest || 0); state.blitzBest = Math.max(state.blitzBest || 0, run.score);
      xp = Math.min(150, run.score * 5); big = '<div><b>' + run.score + _t('</b>ответов</div><div><b>') + state.blitzBest + _t('</b>рекорд</div>');
      msg = rec ? _t('Новый рекорд! 🎉') : _t('Рекорд: ') + state.blitzBest + _t('. Попробуй побить!');
    } else if (run.arena === 'duel') {
      const win = run.score > run.bot, tie = run.score === run.bot;
      title = win ? _t('Победа!') : tie ? _t('Ничья') : _t('Поражение');
      xp = win ? 60 : tie ? 30 : 15;
      big = '<div><b>' + run.score + _t('</b>ты</div><div><b>') + run.bot + '</b>' + esc(run.rival.name) + '</div>';
      if (win) {
        state.duelWins = (state.duelWins || 0) + 1;
        const idx = RIVALS.indexOf(run.rival);
        if (idx === (state.duelRank || 0) && idx < RIVALS.length - 1) { state.duelRank = idx + 1; msg = _t('Открыт новый соперник: ') + RIVALS[idx + 1].e + ' ' + RIVALS[idx + 1].name + '!'; }
        else if (idx === RIVALS.length - 1) { state.duelRank = RIVALS.length; msg = _t('Ты победил самого сильного соперника! 👑'); }
        else msg = _t('Отличная игра!');
      } else msg = tie ? _t('Почти! Ещё раз?') : _t('Не сдавайся, ') + run.rival.name.split(' ')[0].toLowerCase() + _t(' не так уж силён!');
    } else {
      rec = run.score > (state.survBest || 0); state.survBest = Math.max(state.survBest || 0, run.score);
      xp = Math.min(160, run.score * 4); big = '<div><b>' + run.score + _t('</b>верных</div><div><b>') + state.survBest + _t('</b>рекорд</div>');
      msg = rec ? _t('Новый рекорд! 🎉') : _t('Рекорд: ') + state.survBest + '.';
    }
    state.arenaGames = (state.arenaGames || 0) + 1;
    if (run.arena === 'blitz') questEvent('blitz', run.score, true);
    if (run.arena === 'surv') questEvent('surv', run.score, true);
    if (run.arena === 'duel' && run.score > run.bot) questEvent('duel', 1);
    save();
    const lv = addXp(xp);
    const newAch = checkAchievements();
    const scr = sky($('<div class="screen"><div class="result"><img class="owl" alt="" src="' + ART.owl + '"><div class="title">' + M.e + ' ' + esc(title) + '</div><div class="card statrow">' + big + '<div><b>+' + xp + _t('</b>опыта</div></div><div class="sub">') + esc(msg) + '</div>' + leagueMini() + _t('<button class="btn c2">Ещё раз</button><button class="btn primary">На карту</button></div></div>')));
    const [again, home] = scr.querySelectorAll('.btn');
    again.onclick = () => maybeInterstitial(() => startArena(run.arena));
    home.onclick = () => maybeInterstitial(renderMap);
    const lm = scr.querySelector('.league-mini'); if (lm) lm.onclick = renderLeague;
    show(scr);
    let delay = 400;
    if (lv.after > lv.before) { setTimeout(() => levelUp(lv.after), delay); delay += 2400; }
    newAch.forEach((a) => { setTimeout(() => toast(_t('🏆 Достижение: ') + a.name, 2000), delay); delay += 2200; });
  }

  // ---------- weekly league (bots, offline) ----------
  // League points come from knowledge, not from time spent: a right first answer to a question of the league's level
  // or harder gives points (league level +10, each level above +5), easier questions give nothing.
  // Rewards grow with the league; promotions pay; a shield saves from one demotion a month.
  const TIERS = [[_t('Бронзовая'), '🥉'], [_t('Серебряная'), '🥈'], [_t('Золотая'), '🥇'], [_t('Сапфировая'), '💎'], [_t('Рубиновая'), '♦️'], [_t('Изумрудная'), '💚'], [_t('Алмазная'), '👑']];
  const TIER_LV = [1, 2, 2, 3, 3, 3, 4];
  const TIER_PTS = [120, 200, 300, 420, 560, 720, 900];
  const LV_NAME = [_t('лёгкие'), _t('средние'), _t('сложные'), _t('ультра')];
  const LEAGUE_PRIZE = [120, 90, 70, 40, 30, 25, 20, 10, 10, 10];
  const tierMult = (t) => 1 + 0.4 * (t || 0);
  const leaguePrize = (place, t) => Math.round(LEAGUE_PRIZE[place - 1] * tierMult(t));
  const promoXp = (t) => 50 + 50 * t;
  const firstXp = (t) => 100 * t;
  const lvPts = (lv, t) => (lv >= TIER_LV[t || 0] ? 10 + 5 * (lv - TIER_LV[t || 0]) : 0);
  const BOT_NAMES = [_t('Ёжик Тим'), _t('Белка Зоя'), _t('Енот Бо'), _t('Бобр Бруно'), _t('Панда Пин'), _t('Лис Финик'), _t('Заяц Скок'), _t('Кот Мурзик'), _t('Пингвин Пуф'), _t('Сова Сима'), _t('Мишка Тоша'), _t('Выдра Ола'), _t('Тюлень Бип'), _t('Лама Лу'), _t('Хомяк Хома'), _t('Черепаха Тиша'), _t('Кенгуру Ру'), _t('Слонёнок Бим')];
  function weekStartDate(off) { const d = new Date(); d.setHours(0, 0, 0, 0); const wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd - 7 * (off || 0)); return d; }
  const dkey = (d) => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  const keyDate = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const monthKey = (d) => d.getFullYear() + '-' + (d.getMonth() + 1);
  function weekLp(start) { const lp = state.lp || {}; let s = 0; for (let i = 0; i < 7; i++) { const d = new Date(start); d.setDate(d.getDate() + i); s += lp[dkey(d)] || 0; } return s; }
  function seeded(seed) { let x = 0; for (const c of seed) x = (x * 31 + c.charCodeAt(0)) >>> 0; return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; }; }
  function leagueBots(week, tier) {
    const r = seeded(week + ':' + tier);
    const names = BOT_NAMES.slice().sort(() => r() - 0.5).slice(0, 9);
    return names.map((n) => ({ name: n, target: Math.round(TIER_PTS[tier] * (0.35 + r() * 1.3)), curve: 0.7 + r() * 0.6 }));
  }
  function botNow(b, frac) { return Math.round(b.target * Math.pow(Math.min(1, frac), b.curve)); }
  // a right answer: league points (called from statHit, so only the first try of a real question counts)
  function lpHit(t) {
    if (!t || !t.lv) return;
    const tier = (state.league || {}).tier || 0, p = lvPts(t.lv, tier);
    if (!p) return;
    state.lp = state.lp || {};
    state.lp[today()] = (state.lp[today()] || 0) + p;
    save();
    if (level(state.xp).l < 2) return;
    const chip = $('<div class="lp-pop">+' + p + ' ' + TIERS[tier][1] + '</div>');
    app.appendChild(chip); setTimeout(() => chip.remove(), 1100);
  }
  const shieldReady = (L, d) => L.shield !== monthKey(d || new Date());
  function settleWeek(L, wk, N) {
    const start = keyDate(wk), me = weekLp(start);
    const bots = leagueBots(wk, L.tier).map((b) => b.target);
    const place = 1 + bots.filter((x) => x >= me).length; // a tie goes to the bot: to move up you have to beat it
    const old = L.tier;
    if (me > 0 && place <= 3 && L.tier < TIERS.length - 1) L.tier++;
    else if (place >= 8 && L.tier > 0) { if (shieldReady(L, start)) { L.shield = monthKey(start); N.shield = true; } else L.tier--; }
    if (me > 0 && place === 1 && old === TIERS.length - 1) L.crowns = (L.crowns || 0) + 1;
    let xp = me > 0 ? leaguePrize(place, old) : 0;
    if (L.tier > old) { N.promo += promoXp(L.tier); if (L.tier > (L.best || 0)) { N.promo += firstXp(L.tier); N.first = true; } }
    L.best = Math.max(L.best || 0, L.tier);
    N.xp += xp; N.weeks++;
    if (N.weeks === 1) { N.place = place; N.pts = me; N.chest = me > 0 && place <= 3; N.chestXp = xp; }
  }
  function league() {
    const ws = weekStartDate(0), week = dkey(ws);
    if (!state.league) state.league = { week, tier: 0, best: 0, v: 2 };
    const L = state.league;
    if (!L.v) { L.v = 2; L.week = week; save(); } // switched from weekly XP to league points: start fresh, nobody drops
    if (L.week !== week) {
      // settle every week since the stored one (a missed week counts too; the shield covers one a month)
      const N = { from: L.tier, xp: 0, promo: 0, weeks: 0, first: false, shield: false };
      let wk = L.week;
      while (wk !== week && N.weeks < 12) { settleWeek(L, wk, N); const d = keyDate(wk); d.setDate(d.getDate() + 7); wk = dkey(d); if (d > ws) break; }
      N.to = L.tier;
      if (N.xp + N.promo) addXp(N.xp + N.promo);
      L.news = N; L.week = week;
      const old = keyDate(week); old.setDate(old.getDate() - 70);
      Object.keys(state.lp || {}).forEach((k) => { if (keyDate(k) < old) delete state.lp[k]; });
      save();
    }
    const frac = (Date.now() - ws.getTime()) / (7 * DAY);
    const rows = leagueBots(week, L.tier).map((b) => ({ name: b.name, xp: botNow(b, frac) }));
    rows.push({ name: _t('Ты'), xp: weekLp(ws), me: true });
    rows.sort((a, b) => b.xp - a.xp || (a.me ? 1 : -1));
    const daysLeft = Math.max(1, Math.ceil(7 - frac * 7));
    return { L, rows, place: rows.findIndex((r) => r.me) + 1, daysLeft };
  }
  const leagueTier = () => ((state.league || {}).tier || 0);
  // owl in a league frame (best league ever) with the current league's badge
  function avatar(cls, tier, frame) {
    const t = tier == null ? leagueTier() : tier, f = frame == null ? (tier == null ? Math.max(t, (state.league || {}).best || 0) : t) : frame;
    const on = tier != null || level(state.xp).l >= 2;
    return '<span class="lav ' + (cls || '') + (on ? ' lf' + f : '') + '"><img alt="" src="' + ART.owl + '">' + (on ? '<i>' + TIERS[t][1] + '</i>' : '') + '</span>';
  }
  function leagueMini() {
    if (level(state.xp).l < 2) return '';
    const g = league();
    return '<button class="league-mini"><span>' + TIERS[g.L.tier][1] + '</span><b>' + TIERS[g.L.tier][0] + _t(' лига</b><small>место ') + g.place + _t(' из 10 ›</small></button>');
  }
  const lvLine = (t) => [1, 2, 3, 4].filter((lv) => lv >= TIER_LV[t]).map((lv) => LV_NAME[lv - 1] + ' +' + lvPts(lv, t)).join(', ');
  // results of the past week(s): chest, promotion, shield
  function leagueNews(then) {
    const L = (state.league || {}), N = L.news;
    if (!N) return then && then();
    delete L.news; save();
    const up = N.to > N.from, down = N.to < N.from;
    const head = up ? _t('Повышение!') : down ? _t('Лига понижена') : N.shield ? _t('Щит сработал!') : _t('Итоги недели');
    const big = up ? TIERS[N.to][1] : N.shield ? '🛡️' : N.chest ? '🎁' : TIERS[N.to][1];
    let txt = N.pts > 0 ? _t('Прошлая неделя: ') + N.place + _t(' место, ') + N.pts + _t(' очков лиги.') : _t('На прошлой неделе не было очков лиги.');
    if (N.weeks > 1) txt += ' ' + _t('Пропущено недель: ') + (N.weeks - 1) + '.';
    if (N.chest) txt += ' ' + _t('Сундук лиги: +') + N.chestXp + _t(' опыта.');
    else if (N.xp) txt += ' ' + _t('Награда: +') + N.xp + _t(' опыта.');
    if (up) txt += ' ' + _t('Теперь ты в лиге «') + TIERS[N.to][0] + '». ' + (N.first ? _t('Впервые здесь: +') : _t('За повышение: +')) + N.promo + _t(' опыта, новая рамка аватара.');
    if (down) txt += ' ' + _t('Теперь ты в лиге «') + TIERS[N.to][0] + _t('». Вернёшь своё!');
    if (N.shield) txt += ' ' + _t('Щит спас тебя от понижения. Новый щит будет в следующем месяце.');
    const m = $('<div class="modal-bg"><div class="modal"><div class="title" style="font-size:22px">' + head + '</div>' + (up ? avatar('big', N.to) : '<div class="big-emoji">' + big + '</div>') + '<div class="sub">' + esc(txt) + '</div><button class="btn primary">' + _t('Отлично') + '</button></div></div>');
    m.querySelector('.btn').onclick = () => { m.remove(); const a = checkAchievements(); a.forEach((x, i) => setTimeout(() => toast(_t('🏆 Достижение: ') + x.name, 2000), 300 + i * 2200)); if (then) then(); };
    app.appendChild(m);
  }
  function renderLeague() {
    stopArena();
    const g = league();
    const t = TIERS[g.L.tier], top = g.L.tier === TIERS.length - 1;
    const rows = g.rows.map((r, i) => '<div class="lrow ' + (r.me ? 'me ' : '') + (i < 3 && !top ? 'up' : i >= 7 && g.L.tier > 0 ? 'down' : '') + '"><span class="lp">' + (i + 1) + '</span><span class="ln">' + (r.me ? avatar('sm') : '') + esc(r.name) + '</span><b>' + r.xp + '</b></div>').join('');
    const tiers = TIERS.map((x, i) => '<span class="' + (i === g.L.tier ? 'on' : i < g.L.tier ? 'past' : '') + '">' + x[1] + '</span>').join('');
    const prize = [1, 2, 3].map((p) => ['🏆', '🥈', '🥉'][p - 1] + ' ' + leaguePrize(p, g.L.tier)).join(' · ');
    const shield = g.L.tier === 0 ? '' : shieldReady(g.L) ? _t('🛡️ Щит готов: спасёт от одного понижения в этом месяце.') : _t('🛡️ Щит уже сработал в этом месяце. Новый будет в следующем.');
    const how = _t('Очки лиги дают верные ответы с первой попытки. В этой лиге считаются: ') + lvLine(g.L.tier) + '.' + (TIER_LV[g.L.tier] > 1 ? ' ' + _t('Вопросы проще не считаются.') : '');
    const rew = _t('Награды недели: ') + prize + _t(' опыта и сундук, остальным от ') + leaguePrize(10, g.L.tier) + '.' + (top ? '' : ' ' + _t('Повышение: +') + (promoXp(g.L.tier + 1) + (g.L.tier + 1 > (g.L.best || 0) ? firstXp(g.L.tier + 1) : 0)) + _t(' опыта и новая рамка.'));
    const scr = sky($('<div class="screen with-nav"><div class="league-head lt' + g.L.tier + '">' + avatar('md') + '<div><div class="title" style="margin:0">' + t[0] + _t(' лига</div><div class="sub" style="text-align:left">Награды ×') + tierMult(g.L.tier).toFixed(1).replace('.0', '') + _t(' · до конца недели ') + g.daysLeft + _t(' дн.</div></div></div><div class="league">') + tournCard() + '<div class="tiers">' + tiers + '</div><div class="card facts lrules">' + esc(how) + '<br><small>' + esc(rew) + (shield ? '<br>' + esc(shield) : '') + '</small></div><div class="sub">' + (top ? _t('Это высшая лига. Удержись в ней!') : _t('Первые три поднимутся в следующую лигу')) + (g.L.tier > 0 ? _t(', последние три опустятся') : '') + '.</div><div class="card ltable">' + rows + _t('</div><div class="sub">Очки идут за вопросы островов, задания дня, Лестницы, Арены и турниров.</div></div></div>')));
    const tc = scr.querySelector('.tourn-mini'); if (tc) tc.onclick = renderTourn;
    show(scr);
    app.appendChild(navbar('league'));
    if (g.L.news) setTimeout(() => leagueNews(), 300);
  }
  function leagueCard() {
    if (level(state.xp).l < 2) return '';
    const g = league(), L = g.L;
    return '<button class="card rank lcard">' + avatar('md') + '<div><div class="sub" style="text-align:left">' + _t('Лига') + '</div><div class="arch-name">' + TIERS[L.tier][1] + ' ' + TIERS[L.tier][0] + '</div><div class="sub" style="text-align:left;font-size:13px">' + _t('Место ') + g.place + _t(' из 10. Лучшая лига: ') + TIERS[L.best || 0][0] + '.' + (L.tier > 0 ? ' 🛡️ ' + (shieldReady(L) ? _t('щит готов') : _t('щит в следующем месяце')) : '') + '</div></div></button>';
  }


  // ---------- seasonal events (by calendar, every year) ----------
  const SEASON_EVENTS = [
    { id: 'newyear', name: _t('Новогодний остров'), e: '🎄', from: XL ? [12, 1] : [12, 15], to: L10N.to || (XL ? [1, 6] : [1, 14]), get until() { return L10N.untilOf ? L10N.untilOf(eventEnd(this, new Date())) : L10N.until; }, art: 'ev_newyear', reward: 'frost', rewardName: _t('Дед Мороз'), ach: 'nyAll' },
  ];
  const FORCE_EVENT = /event/.test(location.hash);
  // the end may differ from year to year (Seollal follows the Moon): ev.to is then a function of the year.
  // eventEnd: last day of the event that is on, or comes next, on the date d
  const evTo = (ev, y) => (typeof ev.to === 'function' ? ev.to(y) : ev.to);
  function eventEnd(ev, d) {
    const at = (y) => { const [m, n] = evTo(ev, y); return new Date(y, m - 1, n, 23, 59, 59); };
    const end = at(d.getFullYear());
    return end < d ? at(d.getFullYear() + 1) : end;
  }
  function eventAt(d) {
    const v = (d.getMonth() + 1) * 100 + d.getDate();
    return SEASON_EVENTS.find((ev) => {
      if (!LESSONS[ev.id]) return false;
      const to = evTo(ev, d.getFullYear()), a = ev.from[0] * 100 + ev.from[1], b = to[0] * 100 + to[1];
      return a <= b ? v >= a && v <= b : v >= a || v <= b;
    }) || null;
  }
  const eventNow = () => eventAt(new Date()) || (FORCE_EVENT ? SEASON_EVENTS.find((ev) => LESSONS[ev.id]) || null : null);
  function eventDaysLeft(ev) {
    const now = new Date();
    return Math.max(1, Math.ceil((eventEnd(ev, now) - now) / DAY));
  }
  const EVENT_ISL = (ev) => ({ id: ev.id, name: ev.name, unlock: 1, event: ev });

  // ---------- weekly tournament (bots, offline) ----------
  const TOURN_THEMES = ['cinema', 'music', 'hist', 'space', 'capitals', 'animals', 'lit', 'sport', 'art', 'science', 'flags', 'ocean', 'inv', 'dino', 'body', 'geo', 'cook', 'myth', 'plants', 'earth', 'words', 'travel'];
  const TOURN_N = 10, TOURN_SEC = 12, TOURN_TRIES = 3, TOURN_MAX = TOURN_N * (50 + TOURN_SEC * 5);
  // level of the weekly tournament follows the league: bronze/silver medium, gold/sapphire hard, higher ultra.
  // floor: no question below this level gets into the tournament.
  const TOURN_LEVELS = [
    { name: _t('средний'), lvs: [2, 2, 2, 2, 2, 3, 3, 3, 3, 3], floor: 2 },
    { name: _t('сложный'), lvs: [3, 3, 3, 3, 3, 3, 3, 4, 4, 4], floor: 3 },
    { name: _t('ультрасложный'), lvs: [4, 4, 4, 4, 4, 4, 4, 4, 4, 4], floor: 3 },
  ];
  const tournLevel = (tier) => TOURN_LEVELS[(tier || 0) < 2 ? 0 : (tier || 0) < 4 ? 1 : 2];
  const TOURN_PRIZE = [300, 200, 120, 60, 60, 30, 30, 30, 30, 30];
  const tournPrize = (place, tier) => Math.round(TOURN_PRIZE[place - 1] * tierMult(tier));
  const SEASON_PTS = [10, 7, 5, 3, 3, 1, 1, 1, 1, 1];
  const SEASON_TIERS = [[4, _t('Участник сезона'), '🎗️', 100], [12, _t('Звезда сезона'), '🌟', 250], [25, _t('Легенда сезона'), '🏅', 500]];
  const MONTHS = [_t('Январь'), _t('Февраль'), _t('Март'), _t('Апрель'), _t('Май'), _t('Июнь'), _t('Июль'), _t('Август'), _t('Сентябрь'), _t('Октябрь'), _t('Ноябрь'), _t('Декабрь')];
  const weekNo = (ws) => Math.round((ws.getTime() - new Date(2024, 0, 1).getTime()) / (7 * DAY));
  const seasonKey = (ws) => { const d = new Date(ws); d.setDate(d.getDate() + 3); return d.getFullYear() + '-' + (d.getMonth() + 1); };
  const seasonName = (k) => { const [y, m] = k.split('-').map(Number); return MONTHS[m - 1] + ' ' + y; };
  function tournTheme(ws) {
    const mid = new Date(ws); mid.setDate(mid.getDate() + 3);
    const ev = eventAt(mid) || (FORCE_EVENT ? eventNow() : null);
    if (ev && weekNo(ws) % 2 === 0) return ev.id;
    const list = TOURN_THEMES.filter((d) => LESSONS[d] && T[d]);
    return list[((weekNo(ws) % list.length) + list.length) % list.length];
  }
  const themeName = (d) => (ISL[d] ? ISL[d].name : (SEASON_EVENTS.find((e) => e.id === d) || {}).name || d);
  const tournCups = () => ((state.tourn || {}).cups || [0, 0, 0]);
  function tournBots(week, tier) {
    const r = seeded('t' + week + ':' + tier);
    const names = BOT_NAMES.slice().sort(() => r() - 0.5).slice(0, 9);
    return names.map((n) => ({ name: n, final: Math.round(TOURN_MAX * Math.min(0.97, 0.28 + 0.06 * tier + r() * 0.5) * (0.9 + r() * 0.1)), at: 0.05 + r() * 0.85 }));
  }
  const botShown = (b, frac) => (frac < b.at * 0.5 ? 0 : frac < b.at ? Math.round(b.final * 0.8) : b.final);
  function tourn() {
    if (state.league) league(); // settle the league first: the new week's tournament level follows the new league
    const ws = weekStartDate(0), week = dkey(ws);
    const tier = (state.league || {}).tier || 0;
    if (!state.tourn) state.tourn = { week, tier, best: 0, tries: {}, cups: [0, 0, 0], seasons: {}, paid: {} };
    const S = state.tourn;
    if (S.week !== week) {
      // settle the stored week: place against the bots' final scores
      if (S.best > 0) {
        const table = tournBots(S.week, S.tier).map((b) => b.final).concat([S.best]).sort((a, b) => b - a);
        const place = table.indexOf(S.best) + 1, prize = tournPrize(place, S.tier);
        if (place <= 3) S.cups[place - 1]++;
        const [y, m, d] = S.week.split('-').map(Number), sk = seasonKey(new Date(y, m - 1, d));
        S.seasons[sk] = (S.seasons[sk] || 0) + SEASON_PTS[place - 1];
        S.last = { place, prize, theme: S.theme, best: S.best };
        addXp(prize);
      }
      // season reward once the month is over
      const cur = seasonKey(ws);
      Object.keys(S.seasons).forEach((k) => {
        if (k === cur || S.paid[k]) return;
        const t = SEASON_TIERS.filter((x) => S.seasons[k] >= x[0]).pop();
        S.paid[k] = t ? t[1] : '-';
        if (t) { addXp(t[3]); S.seasonMsg = _t('Сезон «') + seasonName(k) + _t('» окончен: ты ') + t[1].toLowerCase() + ' ' + t[2] + ' +' + t[3] + _t(' опыта'); }
      });
      Object.assign(S, { week, tier, best: 0, tries: {}, theme: null });
      save();
    }
    S.theme = S.theme || tournTheme(ws);
    const frac = (Date.now() - ws.getTime()) / (7 * DAY);
    const rows = tournBots(week, S.tier).map((b) => ({ name: b.name, xp: botShown(b, frac) }));
    rows.push({ name: _t('Ты'), xp: S.best, me: true });
    rows.sort((a, b) => b.xp - a.xp || (a.me ? -1 : 1));
    const triesLeft = TOURN_TRIES + (S.extra === today() ? 1 : 0) - (S.tries[today()] || 0);
    return { S, rows, place: rows.findIndex((r) => r.me) + 1, theme: S.theme, triesLeft, daysLeft: Math.max(1, Math.ceil(7 - frac * 7)), season: cur(ws) };
    function cur(w) { const k = seasonKey(w); return { k, pts: S.seasons[k] || 0 }; }
  }
  function tournRow() {
    const g = tourn();
    return { name: _t('Турнир недели: ') + themeName(g.theme), sub: g.S.best ? _t('рекорд ') + g.S.best + _t(', место ') + g.place + _t(' из 10') : _t('10 вопросов на скорость · приз ') + tournPrize(1, g.S.tier) + _t(' опыта'), dot: !g.S.best };
  }
  function tournCard() {
    if (level(state.xp).l < 2) return '';
    const g = tourn();
    return _t('<button class="card tourn-mini"><span class="tm-e">🏟️</span><span><b>Турнир недели: ') + esc(themeName(g.theme)) + '</b><small>' + (g.S.best ? _t('Твой рекорд ') + g.S.best + _t(', место ') + g.place + _t(' из 10') : _t('10 вопросов на скорость · приз 🏆 и ') + tournPrize(1, g.S.tier) + _t(' опыта')) + '</small></span><i>›</i></button>';
  }
  function renderTourn() {
    stopArena();
    const g = tourn(), S = g.S;
    if (S.last && !S.last.shown) { S.last.shown = true; save(); const L = S.last; setTimeout(() => toast(_t('Итоги прошлого турнира: ') + L.place + _t(' место') + (L.place <= 3 ? ' ' + ['🏆', '🥈', '🥉'][L.place - 1] : '') + '. +' + L.prize + _t(' опыта'), 2800), 300); }
    if (S.seasonMsg) { const m = S.seasonMsg; delete S.seasonMsg; save(); setTimeout(() => toast(m, 3000), 3300); }
    const rows = g.rows.map((r, i) => '<div class="lrow ' + (r.me ? 'me ' : '') + (i < 3 ? 'up' : '') + '"><span class="lp">' + (i < 3 && r.xp ? ['🏆', '🥈', '🥉'][i] : i + 1) + '</span><span class="ln">' + (r.me ? '<img alt="" src="' + ART.owl + '">' : '') + esc(r.name) + '</span><b>' + (r.xp || '—') + '</b></div>').join('');
    const st = SEASON_TIERS.map((x) => '<span class="' + (g.season.pts >= x[0] ? 'on' : '') + '">' + x[2] + ' ' + x[0] + '</span>').join('');
    const cups = tournCups();
    const play = g.triesLeft > 0 ? _t('<button class="btn primary" data-play>Играть · попыток сегодня: ') + g.triesLeft + '</button>' : (S.extra === today() ? _t('<div class="sub">Попытки на сегодня кончились. Возвращайся завтра!</div>') : _t('<button class="btn c2" data-extra>Ещё попытка за рекламу <small>(AD)</small></button>'));
    const scr = sky($(_t('<div class="screen"><div class="topbar"><button class="iconbtn">‹</button><div class="title" style="flex:1;margin:0">🏟️ Турнир недели</div></div><div class="league"><div class="card facts" style="font-size:15px">Тема недели: <b>') + esc(themeName(g.theme)) + _t('</b>. Уровень: <b>') + tournLevel(g.S.tier).name + _t('</b> (по твоей лиге). ') + TOURN_N + _t(' вопросов, на каждый ') + TOURN_SEC + _t(' секунд: чем быстрее верный ответ, тем больше очков. В зачёт идёт лучшая попытка. До конца недели: ') + g.daysLeft + (L10N.yr ? '' : ' ') + plural(g.daysLeft, _t('день'), _t('дня'), _t('дней')) + '.<br><small>' + _t('Призы (по твоей лиге): 🏆 ') + tournPrize(1, S.tier) + _t(' опыта, 🥈 ') + tournPrize(2, S.tier) + ', 🥉 ' + tournPrize(3, S.tier) + _t(', 4–5 место ') + tournPrize(4, S.tier) + _t(', остальным ') + tournPrize(10, S.tier) + '.</small></div>' + play + '<div class="card ltable">' + rows + _t('</div><div class="card season"><div class="sub" style="text-align:left">Сезон «') + esc(seasonName(g.season.k)) + '»: <b>' + g.season.pts + _t('</b> очков</div><div class="tiers">') + st + _t('</div><div class="sub" style="text-align:left;font-size:12px">Очки сезона дают места в турнирах: 1 место 10, 2 место 7, 3 место 5. В конце месяца — звание сезона и опыт.<br>Твои кубки: 🏆 ') + cups[0] + ' · 🥈 ' + cups[1] + ' · 🥉 ' + cups[2] + '</div></div></div></div>'));
    scr.querySelector('.iconbtn').onclick = () => (window.Compete ? window.Compete.hub() : renderLeague());
    const pb = scr.querySelector('[data-play]'); if (pb) pb.onclick = startTourn;
    const xb = scr.querySelector('[data-extra]'); if (xb) xb.onclick = () => rewarded(_t('Ещё одна попытка в турнире'), () => { S.extra = today(); save(); renderTourn(); });
    show(scr);
  }
  function startTourn() {
    const g = tourn(), d = g.theme;
    const L = tournLevel(g.S.tier);
    const tasks = byLevel(tasksAt(L.lvs, [d], null, L.floor).map(harden));
    g.S.tries[today()] = (g.S.tries[today()] || 0) + 1; save();
    renderTask(newRun({ tourn: true, deck: d, ids: [], tasks, score: 0, back: renderTourn }));
  }
  function tournTop(run) { return '<div class="ladder-top"><span>' + (run.pos + 1) + _t(' из ') + run.tasks.length + '</span><b>⭐ ' + run.score + '</b></div>'; }
  function tournTimer(run, t) {
    clearTimeout(run.tm);
    const pos = run.pos, scr = app.querySelector('.screen');
    run.qStart = Date.now();
    const bar = $('<div class="tclock"><i style="animation-duration:' + TOURN_SEC + 's"></i></div>');
    scr.querySelector('.topbar').after(bar);
    run.tm = setTimeout(() => {
      if (run.quit || run.pos !== pos || run.lock === pos) return;
      scr.querySelectorAll('.task button').forEach((b) => (b.disabled = true));
      if (t.kind === 'choice' && t.ok >= 0) { const bs = scr.querySelectorAll('.answers .btn'); if (bs[t.ok]) bs[t.ok].classList.add('good'); }
      tournAnswered(run, t, false, scr, _t('Время вышло!'));
    }, TOURN_SEC * 1000);
  }
  function tournAnswered(run, t, correct, scr, why) {
    statHit(t, correct);
    if (run.lock === run.pos) return;
    run.lock = run.pos; clearTimeout(run.tm);
    run.total++;
    const fb = scr.querySelector('.feedback');
    const next = () => { if (run.quit) return; run.pos++; renderTask(run); };
    if (t.item) srsHit(t.item, correct);
    if (correct) {
      const left = Math.max(0, TOURN_SEC - (Date.now() - run.qStart) / 1000), pts = 50 + Math.round(left * 5);
      run.score += pts; run.firstTry++;
      const sb = scr.querySelector('.ladder-top b'); if (sb) sb.textContent = '⭐ ' + run.score;
      fb.className = 'feedback show ok'; fb.textContent = _t('Верно! +') + pts;
      setTimeout(next, 700);
    } else whySheet(fb, 'no', (why ? why + ' ' : '') + _t('Правильно: <b>') + esc(t.right || '') + '</b>', t, run.pos + 1 < run.tasks.length ? _t('Дальше') : _t('Итоги'), next);
  }
  function tournEnd(run) {
    clearTimeout(run.tm); run.quit = true;
    const g = tourn(), rec = run.score > g.S.best;
    g.S.best = Math.max(g.S.best, run.score); save();
    const xp = Math.round(run.score / 10), lv = addXp(xp);
    const g2 = tourn(), newAch = checkAchievements();
    const scr = sky($('<div class="screen"><div class="result"><img class="owl" alt="" src="' + ART.owl + _t('"><div class="title">🏟️ Турнир: ') + esc(themeName(g2.theme)) + '</div><div class="card statrow"><div><b>' + run.firstTry + '/' + run.tasks.length + _t('</b>верно</div><div><b>') + run.score + _t('</b>очков</div><div><b>+') + xp + _t('</b>опыта</div></div><div class="sub">') + (rec ? _t('Новый рекорд недели! Ты на ') + g2.place + _t(' месте из 10.') : _t('Рекорд недели: ') + g2.S.best + _t('. Место: ') + g2.place + _t(' из 10.')) + _t('</div><button class="btn primary">К таблице турнира</button></div></div>')));
    scr.querySelector('.btn.primary').onclick = () => maybeInterstitial(renderTourn);
    show(scr);
    let delay = 400;
    if (lv.after > lv.before) { setTimeout(() => levelUp(lv.after), delay); delay += 2400; }
    newAch.forEach((a) => { setTimeout(() => toast(_t('🏆 Достижение: ') + a.name, 2000), delay); delay += 2200; });
  }

  // ---------- riddles («Загадки Фили») & chronology («Машина времени») ----------
  let RIDDLES = [], EVENTS = [], TRUTH = [], QUOTES = [];
  const yearStr = (y) => (y < 0 ? (L10N.bc ? L10N.bc + -y : -y + _t(' до н. э.')) : y + '') + (L10N.yr || '');
  const CHRONO_LV = [
    { name: _t('Новичок'), e: '🕰️', d: _t('события разных эпох'), gap: 80, span: 99999 },
    { name: _t('Знаток'), e: '🏺', d: _t('события в пределах трёх веков'), gap: 8, span: 300 },
    { name: _t('Эксперт'), e: '🎓', d: _t('события в пределах 60 лет'), gap: 1, span: 60 },
  ];
  const CHRONO_NEED = 150;
  const chronoLv = () => state.chronoLv || (state.chronoLv = [state.chronoBest || 0, 0, 0]);
  function renderModeIntro(mode) {
    const M = mode === 'quote'
      ? { e: '💬', name: _t('Кто сказал?'), best: state.quoteBest || 0, rules: _t('Знаменитая фраза и четыре имени: угадай, <b>кто это сказал или написал</b>. За верный ответ — <b>10 очков</b>, с третьего верного подряд — ещё 5 за каждый. В раунде 10 фраз, после ответа — короткая история цитаты.') }
      : mode === 'riddle'
      ? { e: '🦉', name: _t('Загадки Фили'), best: state.riddleBest || 0, rules: _t('Филя загадывает загадку и даёт <b>подсказки по одной</b>. Угадал с первой — <b>30 очков</b>, со второй — 20, с третьей — 10. В раунде 8 загадок.') }
      : { e: '⏳', name: _t('Машина времени'), best: state.chronoBest || 0, rules: _t('Расставь 4 события <b>по порядку</b>: нажимай от самого древнего к самому новому. За каждое событие на своём месте — 10 очков, за все четыре — ещё 10. В раунде 6 заданий. В базе ') + EVENTS.length + _t(' событий.') };
    let rows = '';
    if (mode === 'chrono') {
      const b = chronoLv();
      rows = '<div class="lessons chrono-lv">' + CHRONO_LV.map((L, i) => {
        const open = i === 0 || b[i - 1] >= CHRONO_NEED;
        return '<button class="lesson-row ' + (open ? '' : 'locked') + '" data-l="' + i + '"><span class="num">' + (open ? L.e : '🔒') + '</span><span class="flags"><span class="ltitle">' + L.name + '</span><small>' + (open ? L.d + (b[i] ? _t(' · рекорд ') + b[i] : '') : _t('нужно ') + CHRONO_NEED + _t(' очков на уровне «') + CHRONO_LV[i - 1].name + '»') + '</small></span></button>';
      }).join('') + _t('<button class="lesson-row" data-y="1"><span class="num">🎯</span><span class="flags"><span class="ltitle">Угадай год</span><small>двигай ползунок: чем ближе, тем больше очков') + (state.yearBest ? _t(' · рекорд ') + state.yearBest : '') + '</small></span></button></div>';
    }
    const scr = sky($('<div class="screen"><div class="topbar"><button class="iconbtn">‹</button><div class="title" style="flex:1;margin:0">' + M.e + ' ' + M.name + _t('</div><div class="pill">рекорд ') + M.best + '</div></div><div class="arena-intro"><div class="card facts" style="font-size:15px">' + M.rules + '</div>' + (mode === 'chrono' ? rows : leagueMini() + _t('<button class="btn primary">Начать</button>') + (mode === 'riddle' && QUOTES.length && !(ART.map_sky && ART.map_isl) ? _t('<div class="lessons"><button class="lesson-row" data-q="1"><span class="num">💬</span><span class="flags"><span class="ltitle">Кто сказал?</span><small>угадай автора знаменитой фразы') + (state.quoteBest ? _t(' · рекорд ') + state.quoteBest : '') + '</small></span></button></div>' : '')) + '</div></div>'));
    scr.querySelector('.iconbtn').onclick = renderMap;
    if (mode === 'riddle') scr.querySelector('.btn.primary').onclick = startRiddles;
    if (mode === 'quote') scr.querySelector('.btn.primary').onclick = startQuotes;
    scr.querySelectorAll('[data-l]').forEach((el) => (el.onclick = () => { if (el.classList.contains('locked')) return toast(_t('Сначала набери ') + CHRONO_NEED + _t(' очков на предыдущем уровне')); startChrono(+el.dataset.l); }));
    const yb = scr.querySelector('[data-y]'); if (yb) yb.onclick = startYear;
    const qb = scr.querySelector('[data-q]'); if (qb) qb.onclick = startQuotes;
    const lm = scr.querySelector('.league-mini'); if (lm) lm.onclick = renderLeague;
    show(scr);
  }
  function modeTop(run, n) { return '<div class="ladder-top"><span>' + (run.pos + 1) + _t(' из ') + n + '</span><b>⭐ ' + run.score + '</b></div>'; }

  // mini-games: a round goes from easy to hard by the lv of the item
  const easyFirst = (list) => list.slice().sort((a, b) => (a.lv || 2) - (b.lv || 2));
  function startRiddles() { renderRiddle({ pos: 0, score: 0, list: easyFirst(freshPick(RIDDLES, 8, SK.riddle)) }); }
  function renderRiddle(run) {
    if (run.pos >= run.list.length) return modeEnd('riddle', run);
    const r = run.list[run.pos];
    let shown = 1, locked = false;
    const others = pick(RIDDLES.filter((x) => x.cat === r.cat && x.a !== r.a), 3).map((x) => x.a);
    const opts = shuffle([r.a].concat(others));
    seenHit(SK.riddle(r));
    qref({ item: 'riddle:' + r.a, kind: 'riddle', ans: r.a, opts, why: r.clues.join(' / ') });
    const scr = sky($('<div class="screen"><div class="topbar"><button class="iconbtn">✕</button>' + modeTop(run, run.list.length) + _t('</div><div class="task"><div class="card q-card riddle"><div class="sub">Загадка · ') + esc(r.cat.toLowerCase()) + _t('</div><div class="clues"></div><button class="btn c3 more">Ещё подсказка (−10)</button></div><div class="answers"></div><div class="feedback"></div></div></div>')));
    scr.querySelector('.iconbtn').onclick = renderMap;
    const clues = scr.querySelector('.clues'), more = scr.querySelector('.more');
    const draw = () => { const i = clues.children.length; if (i < shown) clues.appendChild($('<p class="clue"><b>' + (i + 1) + '.</b> ' + esc(r.clues[i]) + '</p>')); if (shown >= 3) more.remove(); };
    draw();
    more.onclick = () => { if (locked) return; shown++; draw(); };
    const ans = scr.querySelector('.answers');
    const btns = opts.map((o, k) => {
      const b = $('<button class="btn c' + k + '"' + (TEST && o === r.a ? ' data-ok' : '') + '>' + esc(o) + '</button>');
      b.onclick = () => {
        if (locked) return; locked = true;
        const ok = o === r.a, fb = scr.querySelector('.feedback');
        b.classList.add(ok ? 'good' : 'bad');
        if (!ok) btns[opts.indexOf(r.a)].classList.add('good');
        const pts = ok ? 40 - shown * 10 : 0;
        run.score += pts;
        fb.className = 'feedback show ' + (ok ? 'ok' : 'no');
        fb.innerHTML = loc(ok ? r.e + _t(' Верно! +') + pts : _t('Это ') + r.e + ' <b>' + esc(r.a) + '</b>');
        setTimeout(() => { run.pos++; renderRiddle(run); }, ok ? 1000 : 1800);
      };
      ans.appendChild(b);
      return b;
    });
    show(scr);
  }

  function startChrono(lv) { renderChrono({ pos: 0, score: 0, n: 6, lv: lv || 0, used: new Set() }); }
  function chronoSet(run) {
    const L = CHRONO_LV[run.lv || 0];
    for (let g = 0; g < 300; g++) {
      // start from an event not shown for the longest time, then take its neighbours in time the same way
      const a = one(freshPick(EVENTS.filter((e) => !run.used.has(e.t)), 12, SK.chrono));
      const win = EVENTS.filter((e) => e !== a && e.y >= a.y - L.span / 2 && e.y <= a.y + L.span / 2 && !run.used.has(e.t));
      if (win.length < 3) continue;
      const set = [a].concat(pick(freshPick(win, 10, SK.chrono), 3)).sort((x, y) => x.y - y.y);
      if (set.every((e, i) => !i || e.y - set[i - 1].y >= L.gap)) { set.forEach((e) => run.used.add(e.t)); return set; }
    }
    return pick(EVENTS, 4);
  }
  function renderChrono(run) {
    if (run.pos >= run.n) return modeEnd('chrono', run);
    const set = chronoSet(run), order = set.slice().sort((a, b) => a.y - b.y), cards = shuffle(set);
    const picked = [];
    set.forEach((e) => seenHit(SK.chrono(e)));
    qref({ item: 'chrono', kind: 'chrono', ans: order.map((e) => e.t + ' — ' + yearStr(e.y)).join('; ') });
    const scr = sky($('<div class="screen"><div class="topbar"><button class="iconbtn">✕</button>' + modeTop(run, run.n) + _t('</div><div class="task"><div class="card q-card"><div class="q-text" style="font-size:20px">Нажимай по порядку:<br>от самого древнего к новому</div></div><div class="chrono"></div><div class="feedback"></div></div></div>')));
    scr.querySelector('.iconbtn').onclick = renderMap;
    const box = scr.querySelector('.chrono');
    const els = cards.map((ev) => {
      const b = $('<button class="cev"' + (TEST ? ' data-y="' + ev.y + '"' : '') + '><span class="ce">' + ev.e + '</span><span class="ct">' + esc(ev.t) + '</span><span class="cn"></span></button>');
      b.onclick = () => {
        if (picked.length >= 4) return;
        const i = picked.indexOf(ev);
        if (i >= 0) { if (i === picked.length - 1) { picked.pop(); b.querySelector('.cn').textContent = ''; b.classList.remove('on'); } return; }
        picked.push(ev); b.classList.add('on'); b.querySelector('.cn').textContent = picked.length;
        if (picked.length === 4) setTimeout(check, 300);
      };
      box.appendChild(b);
      return b;
    });
    function check() {
      let right = 0;
      cards.forEach((ev, k) => {
        const ok = picked.indexOf(ev) === order.indexOf(ev);
        if (ok) right++;
        const b = els[k];
        b.classList.add(ok ? 'good' : 'bad');
        b.querySelector('.cn').innerHTML = (order.indexOf(ev) + 1) + '<small>' + yearStr(ev.y) + '</small>';
      });
      const pts = right * 10 + (right === 4 ? 10 : 0);
      run.score += pts;
      const fb = scr.querySelector('.feedback');
      fb.className = 'feedback show ' + (right === 4 ? 'ok' : right >= 2 ? 'ok' : 'no');
      fb.innerHTML = loc((right === 4 ? _t('Идеально! ') : _t('На своём месте: ') + right + _t(' из 4. ')) + '+' + pts + _t('<br><small>Цифра на карточке — правильное место.</small>'));
      const nx = $(_t('<button class="btn primary">Дальше</button>'));
      nx.onclick = () => { run.pos++; renderChrono(run); };
      scr.querySelector('.task').appendChild(nx);
    }
    show(scr);
  }

  function modeEnd(mode, run) {
    const key = mode === 'riddle' ? 'riddleBest' : 'chronoBest';
    let rec = run.score > (state[key] || 0), unlocked = '';
    if (mode === 'chrono') {
      const b = chronoLv(); rec = run.score > b[run.lv];
      if (run.lv < 2 && b[run.lv] < CHRONO_NEED && run.score >= CHRONO_NEED) unlocked = _t('Открыт уровень «') + CHRONO_LV[run.lv + 1].name + '»! 🎉';
      b[run.lv] = Math.max(b[run.lv], run.score);
    }
    state[key] = Math.max(state[key] || 0, run.score); save();
    questEvent(mode, run.score, true);
    const xp = Math.round(run.score / (mode === 'riddle' ? 2.5 : 2.4)) + (mode === 'chrono' ? run.lv * 10 : 0);
    const lv = addXp(xp);
    const newAch = checkAchievements();
    const name = mode === 'riddle' ? _t('🦉 Загадки Фили') : '⏳ ' + CHRONO_LV[run.lv].name;
    const scr = sky($('<div class="screen"><div class="result"><img class="owl" alt="" src="' + ART.owl + '"><div class="title">' + name + '</div><div class="card statrow"><div><b>' + run.score + _t('</b>очков</div><div><b>') + state[key] + _t('</b>рекорд</div><div><b>+') + xp + _t('</b>опыта</div></div><div class="sub">') + (unlocked || (rec ? _t('Новый рекорд! 🎉') : _t('Попробуй побить рекорд!'))) + _t('</div><button class="btn c2">Ещё раз</button><button class="btn primary">На карту</button></div></div>')));
    const [again, home] = scr.querySelectorAll('.btn');
    again.onclick = () => maybeInterstitial(() => (mode === 'riddle' ? startRiddles() : startChrono(run.lv)));
    home.onclick = () => maybeInterstitial(renderMap);
    show(scr);
    let delay = 400;
    if (lv.after > lv.before) { setTimeout(() => levelUp(lv.after), delay); delay += 2400; }
    newAch.forEach((a) => { setTimeout(() => toast(_t('🏆 Достижение: ') + a.name, 2000), delay); delay += 2200; });
  }



  // ---------- «Угадай год»: slider estimate ----------
  const YEAR_ERA = (y) => (y >= 1800 ? { lo: 1750, hi: 2025, tol: 40 } : y >= 1400 ? { lo: 1350, hi: 1850, tol: 120 } : y >= 0 ? { lo: 0, hi: 1500, tol: 300 } : { lo: -3500, hi: 500, tol: 1000 });
  function startYear() { renderYear({ pos: 0, score: 0, n: 8, exact: 0, list: easyFirst(freshPick(EVENTS, 8, SK.year)) }); }
  function renderYear(run) {
    if (run.pos >= run.n) return yearEnd(run);
    const ev = run.list[run.pos], E = YEAR_ERA(ev.y);
    let v = Math.round((E.lo + E.hi) / 2);
    seenHit(SK.year(ev));
    qref({ item: 'timeline:' + ev.t, kind: 'year', ans: yearStr(ev.y) });
    const scr = sky($('<div class="screen"><div class="topbar"><button class="iconbtn">✕</button>' + modeTop(run, run.n) + _t('</div><div class="task"><div class="card q-card"><div class="sub">В каком году?</div><div class="q-text" style="font-size:20px">') + ev.e + ' ' + esc(ev.t) + '</div></div><div class="card yg"><div class="yg-val"></div><input type="range" min="' + E.lo + '" max="' + E.hi + '" step="1" value="' + v + '"' + (TEST ? ' data-y="' + ev.y + '"' : '') + '><div class="yg-ends"><span>' + yearStr(E.lo) + '</span><span>' + yearStr(E.hi) + _t('</span></div><div class="yg-steps"><button class="btn c3" data-d="-10">−10</button><button class="btn c3" data-d="-1">−1</button><button class="btn c3" data-d="1">+1</button><button class="btn c3" data-d="10">+10</button></div></div><button class="btn primary yg-go">Ответить</button><div class="feedback"></div></div></div>')));
    scr.querySelector('.iconbtn').onclick = () => renderModeIntro('chrono');
    const rng = scr.querySelector('input'), val = scr.querySelector('.yg-val');
    const draw = () => (val.textContent = yearStr(v));
    rng.oninput = () => { v = +rng.value; draw(); };
    scr.querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => { v = Math.max(E.lo, Math.min(E.hi, v + +b.dataset.d)); rng.value = v; draw(); }));
    draw();
    let locked = false;
    scr.querySelector('.yg-go').onclick = (e) => {
      if (locked) return; locked = true;
      const diff = Math.abs(v - ev.y), pts = diff === 0 ? 120 : Math.max(0, Math.round(100 - diff * 100 / E.tol));
      if (diff === 0) run.exact++;
      run.score += pts;
      const fb = scr.querySelector('.feedback');
      fb.className = 'feedback show ' + (pts >= 50 ? 'ok' : 'no');
      fb.innerHTML = loc((diff === 0 ? _t('🎯 Точно в год! ') : diff <= E.tol / 8 ? _t('Очень близко! ') : '') + _t('Правильно: <b>') + yearStr(ev.y) + '</b>' + (diff ? _t(', ты ошибся на ') + diff + ' ' + plural(diff, _t('год'), _t('года'), _t('лет')) : '') + '. +' + pts);
      rng.disabled = true; scr.querySelectorAll('.yg-steps .btn').forEach((b) => (b.disabled = true));
      e.target.textContent = _t('Дальше'); e.target.onclick = () => { run.pos++; renderYear(run); };
      scr.querySelector('.ladder-top b').textContent = '⭐ ' + run.score;
    };
    show(scr);
  }
  function plural(n, a, b, c) { if (XL) return n === 1 ? a : c; const m = n % 100, k = n % 10; return m >= 11 && m <= 14 ? c : k === 1 ? a : k >= 2 && k <= 4 ? b : c; }
  function yearEnd(run) {
    const rec = run.score > (state.yearBest || 0);
    state.yearBest = Math.max(state.yearBest || 0, run.score); state.yearExact = (state.yearExact || 0) + run.exact; save();
    questEvent('year', run.score, true);
    const xp = Math.round(run.score / 6);
    const lv = addXp(xp);
    const newAch = checkAchievements();
    const scr = sky($('<div class="screen"><div class="result"><img class="owl" alt="" src="' + ART.owl + _t('"><div class="title">🎯 Угадай год</div><div class="card statrow"><div><b>') + run.score + _t('</b>очков</div><div><b>') + run.exact + _t('</b>в точку</div><div><b>+') + xp + _t('</b>опыта</div></div><div class="sub">') + (rec ? _t('Новый рекорд! 🎉') : _t('Рекорд: ') + state.yearBest) + _t('</div><button class="btn c2">Ещё раз</button><button class="btn primary">Назад</button></div></div>')));
    const [again, home] = scr.querySelectorAll('.btn');
    again.onclick = () => maybeInterstitial(startYear);
    home.onclick = () => maybeInterstitial(() => renderModeIntro('chrono'));
    show(scr);
    let delay = 400;
    if (lv.after > lv.before) { setTimeout(() => levelUp(lv.after), delay); delay += 2400; }
    newAch.forEach((a) => { setTimeout(() => toast(_t('🏆 Достижение: ') + a.name, 2000), delay); delay += 2200; });
  }


  // ---------- «Кто сказал?»: famous quotes ----------
  function startQuotes() { renderQuote({ pos: 0, score: 0, streak: 0, right: 0, list: easyFirst(freshPick(QUOTES, 10, SK.quote)) }); }
  function renderQuote(run) {
    if (run.pos >= run.list.length) return quoteEnd(run);
    const q = run.list[run.pos];
    const fam = (g) => (g === 'hist' || g === 'phil' ? 'hp' : g);
    let pool = [...new Set(QUOTES.filter((x) => fam(x.g) === fam(q.g) && x.a !== q.a).map((x) => x.a))];
    if (pool.length < 3) pool = [...new Set(QUOTES.filter((x) => x.a !== q.a).map((x) => x.a))];
    const opts = shuffle([q.a].concat(pick(pool, 3)));
    seenHit(SK.quote(q));
    qref({ item: 'quotes:' + q.a, kind: 'quote', ans: q.a, opts, why: q.s });
    const scr = sky($('<div class="screen"><div class="topbar"><button class="iconbtn">✕</button>' + modeTop(run, run.list.length) + _t('</div><div class="task"><div class="card q-card tf-card"><div class="sub">Кто сказал или написал?</div><div class="q-text">«') + esc(q.q.replace(/[.]$/, '')) + '»</div></div><div class="answers"></div><div class="tf-out"></div></div></div>'));
    scr.querySelector('.iconbtn').onclick = () => renderModeIntro('quote');
    let locked = false;
    const ans = scr.querySelector('.answers');
    const btns = opts.map((o, k) => {
      const b = $('<button class="btn c' + k + '"' + (TEST && o === q.a ? ' data-ok' : '') + '>' + esc(o) + '</button>');
      b.onclick = () => {
        if (locked) return; locked = true;
        const ok = o === q.a;
        b.classList.add(ok ? 'good' : 'bad');
        if (!ok) btns[opts.indexOf(q.a)].classList.add('good');
        if (ok) { run.streak++; run.right++; run.score += 10 + (run.streak >= 3 ? 5 : 0); } else run.streak = 0;
        const out = scr.querySelector('.tf-out');
        out.innerHTML = loc('<div class="card tf-why"><b>' + (ok ? '✓ ' : '✗ ') + esc(q.a) + '</b><p>' + esc(q.s) + _t('</p><button class="btn primary">Дальше</button></div>'));
        ans.style.display = 'none';
        out.querySelector('.btn').onclick = () => { run.pos++; renderQuote(run); };
        scr.querySelector('.ladder-top b').textContent = '⭐ ' + run.score;
      };
      ans.appendChild(b);
      return b;
    });
    show(scr);
  }
  function quoteEnd(run) {
    const rec = run.score > (state.quoteBest || 0);
    state.quoteBest = Math.max(state.quoteBest || 0, run.score); save();
    questEvent('quote', run.score, true);
    const xp = Math.round(run.score / 2);
    const lv = addXp(xp);
    const newAch = checkAchievements();
    const scr = sky($('<div class="screen"><div class="result"><img class="owl" alt="" src="' + ART.owl + _t('"><div class="title">💬 Кто сказал?</div><div class="card statrow"><div><b>') + run.right + _t('/10</b>верно</div><div><b>') + run.score + _t('</b>очков</div><div><b>+') + xp + _t('</b>опыта</div></div><div class="sub">') + (rec ? _t('Новый рекорд! 🎉') : _t('Рекорд: ') + state.quoteBest) + _t('</div><button class="btn c2">Ещё раз</button><button class="btn primary">Назад</button></div></div>')));
    const [again, home] = scr.querySelectorAll('.btn');
    again.onclick = () => maybeInterstitial(startQuotes);
    home.onclick = () => maybeInterstitial(() => renderModeIntro('quote'));
    show(scr);
    let delay = 400;
    if (lv.after > lv.before) { setTimeout(() => levelUp(lv.after), delay); delay += 2400; }
    newAch.forEach((a) => { setTimeout(() => toast(_t('🏆 Достижение: ') + a.name, 2000), delay); delay += 2200; });
  }

  // ---------- «Правда или выдумка»: survival with 3 lives ----------
  function renderTruthIntro() {
    const seen = Object.keys(state.truthSeen || {}).length;
    const scr = sky($(_t('<div class="screen"><div class="topbar"><button class="iconbtn">‹</button><div class="title" style="flex:1;margin:0">🎭 Правда или выдумка</div><div class="pill">рекорд ') + (state.truthBest || 0) + _t('</div></div><div class="arena-intro"><div class="card facts" style="font-size:15px">Филя рассказывает удивительные факты и популярные мифы. Реши, <b>правда это или выдумка</b>. У тебя <b>3 жизни</b>. Каждый верный ответ даёт 10 очков, а серия поднимает множитель: с 3 подряд ×2, с 6 подряд ×3.<br><small>Изучено: ') + seen + _t(' из ') + TRUTH.length + '</small></div>' + leagueMini() + _t('<button class="btn primary">Начать</button></div></div>')));
    scr.querySelector('.iconbtn').onclick = renderMap;
    scr.querySelector('.btn.primary').onclick = startTruth;
    const lm = scr.querySelector('.league-mini'); if (lm) lm.onclick = renderLeague;
    show(scr);
  }
  function startTruth() {
    renderTruth({ pos: 0, score: 0, streak: 0, lives: 3, right: 0, list: freshFirst(TRUTH, SK.truth) });
  }
  function renderTruth(run) {
    if (run.lives <= 0 || run.pos >= run.list.length) return truthEnd(run);
    const f = run.list[run.pos];
    const mult = run.streak >= 6 ? 3 : run.streak >= 3 ? 2 : 1;
    seenHit(SK.truth(f));
    qref({ item: 'truth:' + f.t.slice(0, 60), kind: 'truth', ans: f.ok ? _t('правда') : _t('выдумка'), why: f.w });
    const hearts = '❤️'.repeat(run.lives) + '🤍'.repeat(3 - run.lives);
    const scr = sky($('<div class="screen"><div class="topbar"><button class="iconbtn">✕</button><div class="ladder-top"><span class="pill lives">' + hearts + '</span><span>' + (mult > 1 ? '🔥 ×' + mult : '№ ' + (run.pos + 1)) + '</span><b>⭐ ' + run.score + '</b></div></div><div class="task"><div class="card q-card tf-card"><div class="sub">' + esc(f.c) + '</div><div class="q-text">' + esc(f.t) + '</div></div><div class="tf-btns"><button class="btn c2"' + (TEST && f.ok ? ' data-ok' : '') + _t('>✅ Правда</button><button class="btn c0"') + (TEST && !f.ok ? ' data-ok' : '') + _t('>🎭 Выдумка</button></div><div class="tf-out"></div></div></div>')));
    scr.querySelector('.iconbtn').onclick = () => { run.lives = 0; truthEnd(run); };
    let locked = false;
    const btns = scr.querySelectorAll('.tf-btns .btn');
    btns.forEach((b, k) => (b.onclick = () => {
      if (locked) return; locked = true;
      const said = k === 0, ok = said === f.ok;
      b.classList.add(ok ? 'good' : 'bad');
      if (!ok) btns[f.ok ? 0 : 1].classList.add('good');
      if (ok) { run.right++; run.score += 10 * mult; run.streak++; } else { run.lives--; run.streak = 0; }
      state.truthSeen = state.truthSeen || {}; state.truthSeen[f.t] = 1; save();
      const out = scr.querySelector('.tf-out');
      out.innerHTML = loc('<div class="card tf-why"><b>' + (ok ? _t('✓ Верно! ') + (f.ok ? _t('Это правда.') : _t('Это выдумка.')) : '✗ ' + (f.ok ? _t('А это правда!') : _t('Это выдумка!'))) + '</b><p>' + esc(f.w) + '</p><button class="btn primary">' + (run.lives > 0 ? _t('Дальше') : _t('Итоги')) + '</button></div>');
      scr.querySelector('.tf-btns').style.display = 'none';
      out.querySelector('.btn').onclick = () => { run.pos++; renderTruth(run); };
    }));
    show(scr);
  }
  function truthEnd(run) {
    const rec = run.score > (state.truthBest || 0);
    state.truthBest = Math.max(state.truthBest || 0, run.score); save();
    questEvent('truth', run.score, true);
    const xp = Math.min(150, Math.round(run.score / 3));
    const lv = addXp(xp);
    const newAch = checkAchievements();
    const scr = sky($('<div class="screen"><div class="result"><img class="owl" alt="" src="' + ART.owl + _t('"><div class="title">🎭 Правда или выдумка</div><div class="card statrow"><div><b>') + run.right + _t('</b>верно</div><div><b>') + run.score + _t('</b>очков</div><div><b>+') + xp + _t('</b>опыта</div></div><div class="sub">') + (rec ? _t('Новый рекорд! 🎉') : _t('Рекорд: ') + state.truthBest) + _t('</div><button class="btn c2">Ещё раз</button><button class="btn primary">На карту</button></div></div>')));
    const [again, home] = scr.querySelectorAll('.btn');
    again.onclick = () => maybeInterstitial(startTruth);
    home.onclick = () => maybeInterstitial(renderMap);
    show(scr);
    let delay = 400;
    if (lv.after > lv.before) { setTimeout(() => levelUp(lv.after), delay); delay += 2400; }
    newAch.forEach((a) => { setTimeout(() => toast(_t('🏆 Достижение: ') + a.name, 2000), delay); delay += 2200; });
  }

  // ---------- «Галерея»: real public-domain paintings ----------
  const GAL_OLD = 68; // paintings on the first two sheets
  let GALLERY = [];
  const GAL_LV = [
    { name: _t('Знакомые картины'), e: '🖼️', tiers: [1], types: { author: 6, title: 4 } },
    { name: _t('Знаток'), e: '🎨', tiers: [1, 2, 2, 2], types: { author: 5, title: 2, style: 3 } },
    { name: _t('Эксперт'), e: '🏛️', tiers: [2, 3, 3, 3], types: { author: 4, title: 1, style: 3, year: 2 } },
  ];
  const GAL_NEED = 70;
  const galBest = () => state.galBest || (state.galBest = [0, 0, 0]);
  // sheet and cell (6 x 6) of a painting: the first ones are on gal_a and gal_b, those with "n":1 on gal_c and gal_d
  function galCell(p) { const j = p.n ? p.idx - GAL_OLD + 72 : p.idx; return [ART['gal_' + 'abcd'[Math.floor(j / 36)]], j % 36]; }
  function galPic(i) {
    const p = GALLERY[i], [sheet, k] = galCell(p);
    const x = (k % 6) / 5 * 100, y = Math.floor(k / 6) / 5 * 100;
    return '<div class="gpic" style="background-image:url(' + sheet + ');background-position:' + x + '% ' + y + '%"></div>';
  }
  function renderGalleryIntro() {
    const b = galBest();
    const lv = GAL_LV.map((L, i) => {
      const open = i === 0 || b[i - 1] >= GAL_NEED;
      return '<button class="lesson-row ' + (open ? '' : 'locked') + '" data-l="' + i + '"><span class="num">' + (open ? L.e : '🔒') + '</span><span class="flags"><span class="ltitle">' + L.name + '</span><small>' + (open ? (b[i] ? _t('рекорд ') + b[i] : _t('ещё не играл')) : _t('нужно ') + GAL_NEED + _t(' очков на уровне «') + GAL_LV[i - 1].name + '»') + '</small></span></button>';
    }).join('');
    const scr = sky($(_t('<div class="screen"><div class="topbar"><button class="iconbtn">‹</button><div class="title" style="flex:1;margin:0">🖼️ Галерея</div><div class="pill">') + GALLERY.length + _t(' картин</div></div><div class="arena-intro"><div class="card facts" style="font-size:15px">Настоящие шедевры из музеев мира. Угадай <b>автора</b>, <b>название</b>, <b>направление</b> и даже <b>год</b>. В раунде 10 картин, за верный ответ 10 очков, за серию из трёх и больше ещё 5.</div><div class="lessons gal-levels">') + lv + '</div></div></div>'));
    scr.querySelector('.iconbtn').onclick = renderMap;
    scr.querySelectorAll('[data-l]').forEach((el) => (el.onclick = () => { const i = +el.dataset.l; if (el.classList.contains('locked')) return toast(_t('Сначала набери ') + GAL_NEED + _t(' очков на предыдущем уровне')); startGallery(i); }));
    show(scr);
  }
  function galQuestion(i, L) {
    const p = GALLERY[i];
    const bag = []; Object.entries(L.types).forEach(([t, w]) => { for (let k = 0; k < w; k++) bag.push(t); });
    const type = one(bag);
    const uniq = (arr, right) => shuffle([...new Set(arr.filter((x) => x !== right))]);
    if (type === 'author') {
      let pool = GALLERY.filter((x) => x.a !== p.a && (L === GAL_LV[2] ? Math.abs(x.y - p.y) < 150 || x.s === p.s : true)).map((x) => x.a);
      if (new Set(pool).size < 3) pool = GALLERY.map((x) => x.a);
      return { q: _t('Кто написал эту картину?'), right: p.a, opts: [p.a].concat(uniq(pool, p.a).slice(0, 3)) };
    }
    if (type === 'title') {
      const pool = GALLERY.filter((x) => L.tiers.includes(x.tier) && x.id !== p.id).map((x) => x.t);
      return { q: _t('Как называется эта картина?'), right: p.t, opts: [p.t].concat(uniq(pool, p.t).slice(0, 3)) };
    }
    if (type === 'style') {
      const pool = GALLERY.map((x) => x.s);
      return { q: _t('К какому направлению относится картина?'), right: p.s, opts: [p.s].concat(uniq(pool, p.s).slice(0, 3)) };
    }
    const offs = shuffle([-70, -45, -25, 25, 45, 70]).slice(0, 3);
    return { q: _t('В каком году написана картина?'), right: String(p.y), opts: [String(p.y)].concat(offs.map((o) => String(p.y + o))) };
  }
  function startGallery(lv) {
    const L = GAL_LV[lv];
    const used = new Set(), list = [];
    for (let g = 0; g < 400 && list.length < 10; g++) {
      const t = one(L.tiers), cand = GALLERY.map((x, i) => i).filter((i) => GALLERY[i].tier === t && !used.has(i));
      if (!cand.length) continue;
      const i = freshPick(cand, 1, (x) => SK.gallery(GALLERY[x]))[0]; used.add(i); list.push(i);
    }
    renderGallery({ lv, pos: 0, score: 0, streak: 0, right: 0, list });
  }
  function renderGallery(run) {
    if (run.pos >= run.list.length) return galleryEnd(run);
    const L = GAL_LV[run.lv], i = run.list[run.pos], p = GALLERY[i], Q = galQuestion(i, L);
    const opts = shuffle(Q.opts);
    seenHit(SK.gallery(p));
    qref({ item: 'gallery:' + (p.id || p.t), kind: 'gallery', ans: Q.right, opts: Q.opts, why: p.f });
    const scr = sky($('<div class="screen"><div class="topbar"><button class="iconbtn">✕</button>' + modeTop(run, run.list.length) + '</div><div class="task gal-task"><div class="card q-card">' + galPic(i) + '<div class="q-text">' + esc(Q.q) + '</div></div><div class="answers"></div><div class="gal-fact"></div></div></div>'));
    scr.querySelector('.iconbtn').onclick = renderGalleryIntro;
    let locked = false;
    const ans = scr.querySelector('.answers');
    const btns = opts.map((o, k) => {
      const b = $('<button class="btn c' + k + '"' + (TEST && o === Q.right ? ' data-ok' : '') + '>' + esc(o) + '</button>');
      b.onclick = () => {
        if (locked) return; locked = true;
        const ok = o === Q.right;
        b.classList.add(ok ? 'good' : 'bad');
        if (!ok) btns[opts.indexOf(Q.right)].classList.add('good');
        if (ok) { run.streak++; run.right++; run.score += 10 + (run.streak >= 3 ? 5 : 0); } else run.streak = 0;
        const f = scr.querySelector('.gal-fact');
        f.innerHTML = loc('<div class="card"><b>' + (ok ? '✓ ' : '✗ ') + '«' + esc(p.t) + '»</b>, ' + esc(p.a) + ', ' + p.y + ' · ' + esc(p.s.toLowerCase()) + '<p>' + esc(p.f) + _t('</p><button class="btn primary">Дальше</button></div>'));
        ans.style.display = 'none';
        f.querySelector('.btn').onclick = () => { run.pos++; renderGallery(run); };
        scr.querySelector('.ladder-top b').textContent = '⭐ ' + run.score;
        state.galSeen = state.galSeen || {}; state.galSeen[p.id] = 1; save();
      };
      ans.appendChild(b);
      return b;
    });
    show(scr);
  }
  function galleryEnd(run) {
    const b = galBest(), rec = run.score > b[run.lv];
    b[run.lv] = Math.max(b[run.lv], run.score); save();
    questEvent('gallery', run.score, true);
    const xp = Math.round(run.score / 2) + run.lv * 10;
    const lv = addXp(xp);
    const newAch = checkAchievements();
    const unlockedNext = run.lv < 2 && run.score >= GAL_NEED && b[run.lv] - run.score <= 0 && rec;
    const scr = sky($('<div class="screen"><div class="result"><img class="owl" alt="" src="' + ART.owl + '"><div class="title">🖼️ ' + GAL_LV[run.lv].name + '</div><div class="card statrow"><div><b>' + run.right + _t('/10</b>верно</div><div><b>') + run.score + _t('</b>очков</div><div><b>+') + xp + _t('</b>опыта</div></div><div class="sub">') + (unlockedNext ? _t('Открыт уровень «') + GAL_LV[run.lv + 1].name + '»! 🎉' : rec ? _t('Новый рекорд! 🎉') : _t('Рекорд: ') + b[run.lv]) + _t('</div><button class="btn c2">Ещё раз</button><button class="btn primary">К уровням</button></div></div>')));
    const [again, home] = scr.querySelectorAll('.btn');
    again.onclick = () => maybeInterstitial(() => startGallery(run.lv));
    home.onclick = () => maybeInterstitial(renderGalleryIntro);
    show(scr);
    let delay = 400;
    if (lv.after > lv.before) { setTimeout(() => levelUp(lv.after), delay); delay += 2400; }
    newAch.forEach((a) => { setTimeout(() => toast(_t('🏆 Достижение: ') + a.name, 2000), delay); delay += 2200; });
  }

  // ---------- my knowledge ----------
  function deckTotal(d) { return new Set([].concat(...LESSONS[d].map((l) => l.items))).size; }
  function deckLearned(d) { return Object.keys(state.srs).filter((k) => k.startsWith(d + ':')); }
  function renderWords(deckSel) {
    const decks = DECKS.filter((d) => LESSONS[d] && ISL[d]);
    const d = deckSel || decks.find((x) => deckLearned(x).length) || 'flags';
    const tabs = decks.map((x) => '<button data-d="' + x + '" class="' + (x === d ? 'on' : '') + '">' + esc(ISL[x].name) + ' <small>' + deckLearned(x).length + '</small></button>').join('');
    const keys = deckLearned(d).sort((a, b) => state.srs[b].box - state.srs[a].box);
    const lvl = (b) => '<span class="mast">' + [0, 1, 2, 3, 4].map((i) => '<i class="' + (i <= b ? 'on' : '') + '"></i>').join('') + '</span>';
    const rows = keys.map((k) => { const id = k.split(':')[1]; const L = T[d].learn(id); return '<button class="wrow" data-id="' + id + '">' + T[d].icon(id) + '<span class="wt">' + esc(L.title) + '</span>' + lvl(state.srs[k].box) + '</button>'; }).join('');
    const total = Object.keys(state.srs).filter(validKey).length;
    const mastered = Object.keys(state.srs).filter((k) => validKey(k) && state.srs[k].box >= 3).length;
    const scr = sky($(_t('<div class="screen with-nav"><div class="title">Мои знания</div><div class="card statrow"><div><b>') + total + _t('</b>изучено</div><div><b>') + mastered + _t('</b>выучено прочно</div><div><b>') + dueReview().length + _t('</b>повторить</div></div><div class="tabs">') + tabs + '</div><div class="wprog sub">' + esc(ISL[d].name) + ': ' + keys.length + _t(' из ') + deckTotal(d) + '</div><div class="words">' + (rows || _t('<div class="sub" style="padding:20px">Пройди первый урок на острове «') + esc(ISL[d].name) + _t('», и карточки появятся здесь.</div>')) + '</div>' + (dueReview().length ? _t('<button class="btn primary">Повторить ') + Math.min(10, dueReview().length) + _t(' карточек</button>') : '') + '</div>'));
    scr.querySelectorAll('.tabs button').forEach((b) => (b.onclick = () => renderWords(b.dataset.d)));
    scr.querySelectorAll('.wrow').forEach((b) => (b.onclick = () => {
      const m = $('<div class="modal-bg"><div class="modal">' + learnCard(d, b.dataset.id) + _t('<button class="btn primary">Закрыть</button></div></div>'));
      m.querySelector('.btn').onclick = () => m.remove();
      app.appendChild(m);
    }));
    const rb = scr.querySelector('.btn.primary'); if (rb) rb.onclick = startReview;
    show(scr);
    app.appendChild(navbar('words'));
  }


  // ---------- knowledge spheres & archetypes ----------
  const SPHERES = [
    { id: 'geo', w: 1, name: _t('География'), decks: ['flags', 'capitals', 'geo', 'money', 'bigger', 'cook', 'earth', 'travel'], who: _t('Магеллан'), e: '🧭' },
    { id: 'nature', w: 2.5, name: _t('Природа'), decks: ['animals', 'dino', 'ocean', 'plants'], who: _t('Дарвин'), e: '🦜' },
    { id: 'space', w: 3, name: _t('Космос'), decks: ['space'], who: _t('Коперник'), e: '🔭' },
    { id: 'math', w: 8, name: _t('Математика'), decks: ['math'], who: _t('Пифагор'), e: '📐' },
    { id: 'lit', w: 3, name: _t('Литература'), decks: ['lit', 'myth', 'words'], who: _t('Пушкин'), e: '🪶' },
    { id: 'hist', w: 3, name: _t('История'), decks: ['hist'], who: _t('Геродот'), e: '🏛️' },
    { id: 'art', w: 3, name: _t('Искусство'), decks: ['art', 'cinema', 'music'], who: _t('Леонардо'), e: '🎨' },
    { id: 'science', w: 3, name: _t('Наука'), decks: ['science', 'body', 'inv'], who: _t('Ломоносов'), e: '⚗️' },
  ];
  const ARCH_ART = {}; // archetype id -> image url, filled from ART at boot
  function sphereScore(sp) {
    // learned cards count 1, each SRS box adds 0.5 (so mastered cards weigh 3x)
    // smaller spheres weigh more (sp.w), so every sphere can reach the top tier
    return Object.keys(state.srs).filter((k) => sp.decks.includes(k.split(':')[0]) && validKey(k)).reduce((s, k) => s + 1 + state.srs[k].box * 0.5, 0) * sphereWeight(sp);
  }
  function sphereTotal(sp) { return sp.decks.filter((d) => LESSONS[d]).reduce((s, d) => s + (d === 'math' ? MATH.length : deckTotal(d)), 0); }
  function sphereWeight(sp) { return sphereTotal(sp) ? sp.w : 0; }
  function archetype() {
    const sc = SPHERES.map((sp) => ({ sp, v: sphereScore(sp) })).sort((a, b) => b.v - a.v);
    const top = sc[0];
    if (!top.v) return null;
    const tier = top.v >= 200 ? 2 : top.v >= 60 ? 1 : 0;
    let who = top.sp.who, id = top.sp.id;
    const ids = [sc[0].sp.id, sc[1].sp.id].sort().join('+');
    if (sc[1].v >= 20 && sc[1].v >= top.v * 0.7 && ids === 'geo+nature') { who = _t('Гумбольдт'); id = 'humboldt'; }
    const name = [_t('Юный '), '', _t('Великий ')][tier] + who;
    const next = tier < 2 ? Math.ceil([60, 200][tier] - top.v) : 0;
    return { id, name, sphere: top.sp, tier, next, e: top.sp.e };
  }
  function radarSvg() {
    const n = SPHERES.length, R = 70, cx = 100, cy = 92;
    const pt = (i, r) => { const a = -Math.PI / 2 + (2 * Math.PI * i) / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
    let grid = '';
    [0.33, 0.66, 1].forEach((f) => { grid += '<polygon class="rg" points="' + SPHERES.map((_, i) => pt(i, R * f).join(',')).join(' ') + '"/>'; });
    const vals = SPHERES.map((sp) => (sphereTotal(sp) ? Math.max(0.04, Math.min(1, Math.sqrt(sphereScore(sp) / 300))) : 0));
    const poly = '<polygon class="rv" points="' + vals.map((v, i) => pt(i, R * v).join(',')).join(' ') + '"/>';
    const labels = SPHERES.map((sp, i) => { const c = Math.cos(-Math.PI / 2 + (2 * Math.PI * i) / n), [x, y] = pt(i, R + 9), anc = Math.abs(c) < 0.3 ? 'middle' : c > 0 ? 'start' : 'end'; return '<text x="' + x + '" y="' + (y + 3) + '" text-anchor="' + anc + '" class="' + (sphereTotal(sp) ? '' : 'off') + '">' + esc(sp.name) + '</text>'; }).join('');
    return '<svg viewBox="-42 0 284 190" class="radar">' + grid + poly + labels + '</svg>';
  }

  // ---------- achievements & profile ----------
  const ACH = [
    { id: 'l1', e: '🎓', name: _t('Первый урок'), d: _t('Пройди первый урок'), ok: () => state.lessonsDone >= 1 },
    { id: 'l10', e: '📘', name: _t('Ученик'), d: _t('Пройди 10 уроков'), ok: () => state.lessonsDone >= 10 },
    { id: 'l50', e: '📚', name: _t('Знаток'), d: _t('Пройди 50 уроков'), ok: () => state.lessonsDone >= 50 },
    { id: 'p1', e: '💯', name: _t('Без единой ошибки'), d: _t('Пройди урок на 100%'), ok: () => state.perfect >= 1 },
    { id: 'p10', e: '🎯', name: _t('Снайпер'), d: _t('10 уроков без ошибок'), ok: () => state.perfect >= 10 },
    { id: 's3', e: '🔥', name: _t('Три дня подряд'), d: _t('Выполни цель дня 3 дня подряд'), ok: () => streak() >= 3 },
    { id: 's7', e: '🌟', name: _t('Неделя знаний'), d: _t('Выполни цель дня 7 дней подряд'), ok: () => streak() >= 7 },
    { id: 'lv5', e: '🦉', name: _t('Уровень 5'), d: _t('Достигни 5 уровня'), ok: () => level(state.xp).l >= 5 },
    { id: 'lv10', e: '🏅', name: _t('Уровень 10'), d: _t('Достигни 10 уровня'), ok: () => level(state.xp).l >= 10 },
    { id: 'w50', e: '🗂️', name: _t('50 карточек'), d: _t('Изучи 50 карточек'), ok: () => Object.keys(state.srs).length >= 50 },
    { id: 'w200', e: '🧠', name: _t('200 карточек'), d: _t('Изучи 200 карточек'), ok: () => Object.keys(state.srs).length >= 200 },
    { id: 'r30', e: '🔁', name: _t('Повторение — мать учения'), d: _t('Повтори 30 карточек'), ok: () => state.reviewed >= 30 },
    { id: 'd1', e: '🎯', name: _t('Задание дня'), d: _t('Выполни задание дня'), ok: () => Object.keys(state.daily).length >= 1 },
    { id: 'lad5', e: '🪜', name: _t('Пять ступеней'), d: _t('Поднимись на 5 ступеней Лестницы'), ok: () => state.ladderBest >= 5 },
    { id: 'lad10', e: '🗼', name: _t('Десять ступеней'), d: _t('Поднимись на 10 ступеней'), ok: () => state.ladderBest >= 10 },
    { id: 'lad15', e: '👑', name: _t('Вершина'), d: _t('Пройди всю Лестницу'), ok: () => state.ladderBest >= 15 },
    { id: 'flagsAll', e: '🚩', name: _t('Все флаги мира'), d: _t('Пройди все уроки острова «Флаги»'), ok: () => islandDone('flags') },
    { id: 'capsAll', e: '🏛️', name: _t('Все столицы'), d: _t('Пройди все уроки острова «Столицы»'), ok: () => islandDone('capitals') },
    { id: 'spaceAll', e: '🚀', name: _t('Космонавт'), d: _t('Пройди весь остров «Космос»'), ok: () => islandDone('space') },
    { id: 'animalsAll', e: '🦁', name: _t('Натуралист'), d: _t('Пройди весь остров «Животные»'), ok: () => islandDone('animals') },
    { id: 'mathAll', e: '📐', name: _t('Математик'), d: _t('Пройди весь остров «Математика»'), ok: () => islandDone('math') },
    { id: 'litAll', e: '🪶', name: _t('Книгочей'), d: _t('Пройди весь остров «Литература»'), ok: () => islandDone('lit') },
    { id: 'blitz15', e: '⚡', name: _t('Молния'), d: _t('Дай 15 ответов в Блице'), ok: () => (state.blitzBest || 0) >= 15 },
    { id: 'blitz30', e: '🌩️', name: _t('Гром и молния'), d: _t('Дай 30 ответов в Блице'), ok: () => (state.blitzBest || 0) >= 30 },
    { id: 'duel1', e: '⚔️', name: _t('Первая победа'), d: _t('Выиграй дуэль'), ok: () => (state.duelWins || 0) >= 1 },
    { id: 'duelAll', e: '🦅', name: _t('Гроза Арены'), d: _t('Победи всех соперников в Дуэли'), ok: () => (state.duelRank || 0) >= RIVALS.length },
    { id: 'surv10', e: '❤️', name: _t('Живучий'), d: _t('Ответь верно 10 раз в Выживании'), ok: () => (state.survBest || 0) >= 10 },
    { id: 'surv25', e: '🛡️', name: _t('Несокрушимый'), d: _t('25 верных ответов в Выживании'), ok: () => (state.survBest || 0) >= 25 },
    { id: 'league1', e: '🥈', name: _t('Повышение'), d: _t('Поднимись в Серебряную лигу'), ok: () => ((state.league || {}).best || 0) >= 1 },
    { id: 'league2', e: '🥇', name: _t('Золотой стандарт'), d: _t('Дойди до Золотой лиги'), ok: () => ((state.league || {}).best || 0) >= 2 },
    { id: 'league3', e: '💎', name: _t('Сапфир'), d: _t('Дойди до Сапфировой лиги'), ok: () => ((state.league || {}).best || 0) >= 3 },
    { id: 'league4', e: '♦️', name: _t('Рубиновое сердце'), d: _t('Дойди до Рубиновой лиги'), ok: () => ((state.league || {}).best || 0) >= 4 },
    { id: 'league5', e: '💚', name: _t('Изумрудный город'), d: _t('Дойди до Изумрудной лиги'), ok: () => ((state.league || {}).best || 0) >= 5 },
    { id: 'league6', e: '👑', name: _t('Алмазный венец'), d: _t('Дойди до Алмазной лиги'), ok: () => ((state.league || {}).best || 0) >= 6 },
    { id: 'leagueTop', e: '🌠', name: _t('Король лиги'), d: _t('Займи первое место в Алмазной лиге'), ok: () => ((state.league || {}).crowns || 0) >= 1 },
    { id: 'artAll', e: '🎨', name: _t('Ценитель прекрасного'), d: _t('Пройди весь остров «Искусство»'), ok: () => islandDone('art') },
    { id: 'sciAll', e: '⚗️', name: _t('Юный учёный'), d: _t('Пройди весь остров «Человек и наука»'), ok: () => islandDone('science') },
    { id: 'riddle200', e: '🦉', name: _t('Разгадчик'), d: _t('Набери 200 очков в Загадках Фили'), ok: () => (state.riddleBest || 0) >= 200 },
    { id: 'chrono250', e: '⏳', name: _t('Хранитель времени'), d: _t('Набери 250 очков в Машине времени'), ok: () => (state.chronoBest || 0) >= 250 },
    { id: 'dinoAll', e: '🦖', name: _t('Палеонтолог'), d: _t('Пройди весь остров «Динозавры»'), ok: () => islandDone('dino') },
    { id: 'sportAll', e: '🏅', name: _t('Чемпион'), d: _t('Пройди весь остров «Спорт»'), ok: () => islandDone('sport') },
    { id: 'crown1', e: '👑', name: _t('Покоритель острова'), d: _t('Пройди Испытание острова'), ok: () => Object.keys(state.crowns || {}).length >= 1 },
    { id: 'crown5', e: '🏰', name: _t('Пять корон'), d: _t('Получи 5 корон'), ok: () => Object.keys(state.crowns || {}).length >= 5 },
    { id: 'master10', e: '⭐', name: _t('Мастер'), d: _t('Получи три звезды в 10 уроках'), ok: () => Object.values(state.stars).filter((x) => x >= 3).length >= 10 },
    { id: 'histAll', e: '🏛️', name: _t('Летописец'), d: _t('Пройди весь остров «История»'), ok: () => islandDone('hist') },
    { id: 'oceanAll', e: '🐋', name: _t('Океанолог'), d: _t('Пройди весь остров «Океан»'), ok: () => islandDone('ocean') },
    { id: 'bodyAll', e: '🫀', name: _t('Анатом'), d: _t('Пройди весь остров «Тело человека»'), ok: () => islandDone('body') },
    { id: 'invAll', e: '💡', name: _t('Изобретатель'), d: _t('Пройди весь остров «Изобретения»'), ok: () => islandDone('inv') },
    { id: 'truth200', e: '🎭', name: _t('Разоблачитель мифов'), d: _t('Набери 200 очков в «Правде или выдумке»'), ok: () => (state.truthBest || 0) >= 200 },
    { id: 'truthAll', e: '🧐', name: _t('Ходячая энциклопедия'), d: _t('Узнай все факты «Правды или выдумки»'), ok: () => TRUTH.length > 0 && Object.keys(state.truthSeen || {}).length >= TRUTH.length },
    { id: 'quote120', e: '💬', name: _t('Цитатник'), d: _t('Набери 120 очков в «Кто сказал?»'), ok: () => (state.quoteBest || 0) >= 120 },
    { id: 'year1', e: '🎯', name: _t('Снайпер истории'), d: _t('Угадай год события точно'), ok: () => (state.yearExact || 0) >= 1 },
    { id: 'year600', e: '⏳', name: _t('Живой календарь'), d: _t('Набери 600 очков в «Угадай год»'), ok: () => (state.yearBest || 0) >= 600 },
    { id: 'gal1', e: '🖼️', name: _t('Ценитель'), d: _t('Открой уровень «Знаток» в Галерее'), ok: () => galBest()[0] >= GAL_NEED },
    { id: 'cinemaAll', e: '🎬', name: _t('Киноман'), d: _t('Пройди весь остров «Кино»'), ok: () => islandDone('cinema') },
    { id: 'musicAll', e: '🎼', name: _t('Меломан'), d: _t('Пройди весь остров «Музыка»'), ok: () => islandDone('music') },
    { id: 'cookAll', e: '🍲', name: _t('Гурман'), d: _t('Пройди весь остров «Кухня мира»'), ok: () => islandDone('cook') },
    { id: 'mythAll', e: '🔱', name: _t('Знаток мифов'), d: _t('Пройди весь остров «Мифология»'), ok: () => islandDone('myth') },
    { id: 'plantsAll', e: '🌻', name: _t('Ботаник'), d: _t('Пройди весь остров «Растения»'), ok: () => islandDone('plants') },
    { id: 'earthAll', e: '🌋', name: _t('Геолог'), d: _t('Пройди весь остров «Планета Земля»'), ok: () => islandDone('earth') },
    { id: 'wordsAll', e: '🗣️', name: _t('Полиглот'), d: _t('Пройди весь остров «Языки мира»'), ok: () => islandDone('words') },
    { id: 'travelAll', e: '🧭', name: _t('Первопроходец'), d: _t('Пройди весь остров «Путешественники»'), ok: () => islandDone('travel') },
    { id: 'nyAll', e: '🎄', name: _t('Новогоднее чудо'), d: _t('Пройди все уроки Новогоднего острова'), ok: () => islandDone('newyear') },
    { id: 'tourn3', e: '🥉', name: _t('Призёр турнира'), d: _t('Займи место в тройке Турнира недели'), ok: () => tournCups().some((c) => c > 0) },
    { id: 'tourn1', e: '🏆', name: _t('Чемпион недели'), d: _t('Выиграй Турнир недели'), ok: () => tournCups()[0] > 0 },
    { id: 'gal3', e: '🏛️', name: _t('Искусствовед'), d: _t('Набери 100 очков на уровне «Эксперт» в Галерее'), ok: () => galBest()[2] >= 100 },
  ];
  function islandDone(d) { return LESSONS[d] && LESSONS[d].every((_, i) => (state.stars[d + ':' + i] || 0) > 0); }
  function checkAchievements() {
    const got = [];
    ACH.forEach((a) => { if (!state.ach[a.id] && a.ok()) { state.ach[a.id] = Date.now(); got.push(a); } });
    if (got.length) save();
    got.forEach((a) => { const ev = SEASON_EVENTS.find((x) => x.ach === a.id); if (ev) setTimeout(() => eventRewardModal(ev), 900); });
    return got;
  }
  function eventRewardModal(ev) {
    const m = $(_t('<div class="modal-bg"><div class="modal"><div class="title" style="font-size:22px">🎁 Новый образ!</div>') + (ARCH_ART[ev.reward] ? '<img class="ev-reward on big" alt="" src="' + ARCH_ART[ev.reward] + '">' : '<div class="big-emoji">' + ev.e + '</div>') + _t('<div class="sub">Ты прошёл ') + esc(ev.name) + _t(' и получил образ «') + esc(ev.rewardName) + _t('». Он уже в Коллекции образов в профиле.</div><button class="btn primary">Ура!</button></div></div>'));
    m.querySelector('.btn').onclick = () => m.remove();
    app.appendChild(m);
  }
  function archCard() {
    const a = archetype();
    if (!a) return _t('<div class="card arch"><div class="arch-img empty">🦉</div><div><div class="arch-name">Кто ты?</div><div class="sub" style="text-align:left">Пройди пару уроков, и Филя покажет, на кого из великих ты похож.</div></div></div>') + '<div class="card">' + radarSvg() + '</div>';
    const img = ARCH_ART[a.id] ? '<img class="arch-img" alt="" src="' + ARCH_ART[a.id] + '">' : '<div class="arch-img empty">' + a.e + '</div>';
    const nextName = (a.tier === 0 ? '' : _t('Великий ')) + (a.id === 'humboldt' ? _t('Гумбольдт') : a.sphere.who);
    const nxt = a.next ? _t('До образа «') + esc(nextName) + _t('» осталось ') + a.next + _t(' очков знаний.') : _t('Это высшая ступень!');
    const coll = [['geo', _t('Магеллан')], ['nature', _t('Дарвин')], ['space', _t('Коперник')], ['math', _t('Пифагор')], ['lit', _t('Пушкин')], ['hist', _t('Геродот')], ['art', _t('Леонардо')], ['science', _t('Ломоносов')], ['humboldt', _t('Гумбольдт')]].concat(SEASON_EVENTS.filter((ev) => state.ach[ev.ach] || eventNow() === ev).map((ev) => [ev.reward, ev.rewardName])).map(([k, n]) => {
      const ev = SEASON_EVENTS.find((x) => x.reward === k);
      if (ev) return '<div class="coll ' + (state.ach[ev.ach] ? 'on' : '') + '">' + (ARCH_ART[k] ? '<img alt="" src="' + ARCH_ART[k] + '">' : '<span>' + ev.e + '</span>') + '<small>' + esc(n) + '</small></div>';
      const sp = SPHERES.find((x) => x.id === k);
      const got = k === 'humboldt' ? a.id === 'humboldt' || state.humb : sphereScore(sp) >= 10;
      if (got && k === 'humboldt') state.humb = state.humb || Date.now();
      return '<div class="coll ' + (got ? 'on' : '') + '"><img alt="" src="' + ARCH_ART[k] + '"><small>' + n + '</small></div>';
    }).join('');
    return '<div class="card arch">' + img + _t('<div><div class="sub" style="text-align:left">Твой образ</div><div class="arch-name">') + esc(a.name) + _t('</div><div class="sub" style="text-align:left;font-size:13px">Сильнее всего: ') + esc(a.sphere.name.toLowerCase()) + '. ' + nxt + _t('</div></div></div><div class="card"><div class="sub" style="text-align:left">Коллекция образов</div><div class="colls">') + coll + '</div></div><div class="card">' + radarSvg() + '</div>';
  }
  function rankCard(l) {
    const r = rank(l), n = Object.keys(state.crowns || {}).length, m = Object.values(state.stars).filter((x) => x >= 3).length;
    return _t('<div class="card rank"><div class="rank-badge">🎖️</div><div><div class="sub" style="text-align:left">Звание</div><div class="arch-name">') + r.name + '</div><div class="sub" style="text-align:left;font-size:13px">' + (r.next ? _t('Следующее, «') + r.next[1] + _t('», на ') + r.next[0] + _t(' уровне.') : _t('Это высшее звание!')) + _t(' Корон: 👑 ') + n + _t('. Мастер-уроков: ') + m + '.</div></div></div>';
  }
  // streak calendar of this week (Mon to Sun) and what was done in it
  function weekCard() {
    const g = state.goal, dow = (new Date().getDay() + 6) % 7, s = streak(), best = Math.max(bestStreak(), s);
    const ru = (n) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'день' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'дня' : 'дней'; };
    const DN = [_t('Пн'), _t('Вт'), _t('Ср'), _t('Чт'), _t('Пт'), _t('Сб'), _t('Вс')];
    const cal = DN.map((n, i) => {
      const off = dow - i, x = off >= 0 ? state.days[dayKey(off)] || 0 : 0, hit = off >= 0 && x >= g;
      const cls = hit ? 'hit' : off === 0 ? 'now' : off < 0 ? 'later' : '';
      const fill = off === 0 && !hit ? ' style="--p:' + Math.round(100 * x / Math.max(g, 1)) + '%"' : '';
      return '<div class="wd' + (off === 0 ? ' t' : '') + '"><div class="wc ' + cls + '"' + fill + '>' + (hit ? '🔥' : '') + '</div>' + (off === 0 ? _t('Сегодня') : n) + '</div>';
    }).join('');
    const tot = { l: 0, g: 0, f: 0 }, isl = new Set();
    for (let i = 0; i <= dow; i++) { const d = (state.st || {})[dayKey(i)]; if (d) { tot.l += d.l; tot.g += d.g; tot.f += d.f; d.i.forEach((x) => isl.add(x)); } }
    const x = todayXp();
    const line = x >= g ? _t('Цель дня выполнена: ') + x + _t(' опыта') : _t('Сегодня ') + x + _t(' из ') + g + _t(' опыта, ещё ') + (g - x) + _t(' до огонька');
    const head = s ? '🔥 ' + _t('Серия: ') + s + ' ' + _t(ru(s)) : _t('Начни серию сегодня');
    const num = (n, t) => '<div><b>' + n + '</b>' + t + '</div>';
    return '<div class="wkhead"><b>' + head + '</b>' + (best ? '<span>' + _t('рекорд ') + best + '</span>' : '') + '</div><div class="wcal">' + cal + '</div><div class="wline">' + line + '</div>' +
      '<div class="wsum"><small>' + _t('За эту неделю') + '</small>' + num(tot.l, _t('уроки')) + num(tot.g, _t('игры')) + num(tot.f, _t('факты')) + num(isl.size, _t('острова')) + '</div>';
  }
  function renderProfile() {
    const lv = level(state.xp);
    const goals = [30, 50, 100, 150];
    const ach = ACH.map((a) => '<div class="ach ' + (state.ach[a.id] ? 'on' : '') + '" title="' + esc(a.d) + '"><span>' + a.e + '</span><b>' + esc(a.name) + '</b><small>' + esc(a.d) + '</small></div>').join('');
    const week = weekCard();
    const scr = sky($(_t('<div class="screen with-nav"><div class="title">Профиль</div><div class="profile"><div class="card statrow"><div><b>') + lv.l + _t('</b>уровень</div><div><b>') + state.xp + _t('</b>опыта</div><div><b>🔥 ') + streak() + _t('</b>серия</div><div><b>★ ') + totalStars() + _t('</b>звёзд</div></div>') + rankCard(lv.l) + leagueCard() + archCard() + '<div class="card wk">' + week + _t('<div class="sub" style="text-align:left;margin-top:14px">Цель дня</div><div class="goals">') + goals.map((g) => '<button data-g="' + g + '" class="' + (g === state.goal ? 'on' : '') + '">' + g + '</button>').join('') + _t('</div></div><div class="sub" style="text-align:left;margin:4px 4px 0">Достижения: ') + Object.keys(state.ach).length + _t(' из ') + ACH.length + '</div><div class="achs">' + ach + '</div><button class="btn c3" data-noads>' + (state.noAds ? _t('Реклама отключена ✓') : _t('Убрать рекламу')) + '</button><button class="btn" data-lang>🌐 ' + _t('Язык: ') + '<u>' + LANG_NAMES[LANG] + '</u>' + _t('</button><button class="btn" data-reset>Сбросить прогресс</button><div class="sub credits">Флаги: flag-icons (MIT). Данные стран: world-countries (ODbL).</div></div></div>')));
    const lc = scr.querySelector('.lcard'); if (lc) lc.onclick = renderLeague;
    scr.querySelectorAll('.goals button').forEach((b) => (b.onclick = () => { state.goal = +b.dataset.g; save(); renderProfile(); }));
    scr.querySelector('[data-noads]').onclick = () => {
      if (state.noAds) return;
      const m = $(_t('<div class="modal-bg"><div class="modal"><div class="title" style="font-size:20px">Убрать рекламу</div><div class="sub">') + (NATIVE_ADS ? _t('Одна покупка навсегда: без межстраничной рекламы. Видео за награду останутся по желанию.') : _t('В игре здесь будет покупка через App Store. В прототипе — сразу.')) + _t('</div><button class="btn primary">Купить</button>') + (NATIVE_ADS ? _t('<button class="btn">Восстановить покупки</button>') : '') + _t('<button class="btn">Не сейчас</button></div></div>'));
      const btns = m.querySelectorAll('.btn'), ok = btns[0], no = btns[btns.length - 1], rs = NATIVE_ADS ? btns[1] : null;
      const done = (owned, msg) => { btns.forEach((b) => (b.disabled = false)); if (msg) toast(msg, 2200); if (owned) { state.noAds = true; save(); m.remove(); renderProfile(); } };
      ok.onclick = () => { if (!NATIVE_ADS) return done(true, ''); btns.forEach((b) => (b.disabled = true)); callNative('buyNoAds', done); };
      if (rs) rs.onclick = () => { btns.forEach((b) => (b.disabled = true)); callNative('restore', done); };
      // local App Store price: ready from launch; if it has not come yet, it fills in on the same line
      const label = ok.textContent.trim(), setPrice = (p) => { if (p) { noAdsPrice = p; ok.textContent = label + ' · ' + p; } };
      if (NATIVE_ADS) { if (noAdsPrice) setPrice(noAdsPrice); else callNative('price', setPrice); }
      no.onclick = () => m.remove();
      app.appendChild(m);
    };
    // switch the content set: Russian (Pushkin, New Year till Jan 14) or American (Mark Twain, Thanksgiving, Christmas). Progress of each set is kept apart
    scr.querySelector('[data-lang]').onclick = () => {
      const m = $('<div class="modal-bg"><div class="modal"><div class="title" style="font-size:20px">' + _t('Язык и острова') + '</div><div class="sub">' + _t('У каждого языка свои острова о своей стране. Прогресс каждого языка сохраняется отдельно.') + '</div>' + Object.keys(LANG_NAMES).filter((l) => l !== LANG).map((l) => '<button class="btn lang-opt" data-to="' + l + '"><b>' + LANG_NAMES[l] + '</b><small>' + LANG_DESC[l] + '</small></button>').join('') + '<button class="btn" data-no>' + _t('Отмена') + '</button></div></div>');
      m.querySelectorAll('[data-to]').forEach((b) => { b.onclick = () => window.setLang(b.dataset.to); });
      m.querySelector('[data-no]').onclick = () => m.remove();
      app.appendChild(m);
    };
    // privacy policy + support (App Store requires the policy to be reachable inside the app)
    const legal = document.createElement('div'); legal.className = 'sub credits';
    legal.innerHTML = '<a href="#" data-site="privacy">' + _t('Политика конфиденциальности') + '</a> · <a href="#" data-site="support">' + _t('Поддержка') + '</a>' + (window.ISLANDS_APP_VERSION ? ' · ' + esc(window.ISLANDS_APP_VERSION) : '');
    legal.querySelectorAll('a').forEach((a) => (a.onclick = (e) => { e.preventDefault(); openSite(a.dataset.site); }));
    scr.querySelector('.profile').appendChild(legal);
    scr.querySelector('[data-reset]').onclick = () => { const m = $(_t('<div class="modal-bg"><div class="modal"><div class="title" style="font-size:20px">Сбросить прогресс?</div><div class="sub">Уровень, звёзды и карточки удалятся.</div><button class="btn c1">Сбросить</button><button class="btn">Отмена</button></div></div>')); const [ok, no] = m.querySelectorAll('.btn'); ok.onclick = () => { state = fresh(); save(); m.remove(); mapScroll = null; renderMap(); }; no.onclick = () => m.remove(); app.appendChild(m); };
    const tw = towerCard(); if (tw) scr.querySelector('[data-noads]').before(tw);
    show(scr);
    app.appendChild(navbar('profile'));
  }

  function openSite(page) {
    openUrl('https://dmorozov-collab.github.io/knowledge-islands/' + (['ru', 'ja', 'ko'].includes(LANG) ? LANG : 'en') + '/' + page + '/');
  }
  function openUrl(url) {
    const h = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.islands;
    if (window.ISLANDS_NATIVE && h) h.postMessage({ cmd: 'open', id: '', url: url }); else window.open(url, '_blank', 'noopener');
  }

  // ---------- our other game: «Башня логики» / Logic Tower ----------
  // TOWER_LIVE is the only switch: turn it on after Logic Tower is out in the App Store, before that the link leads nowhere.
  // iPhone only (there is no Android version). The country of the player's App Store comes from the iOS shell
  // (window.ISLANDS_STORE); Logic Tower is not sold in mainland China and Vietnam. While the country is unknown, nothing is shown.
  // No reward for opening the link: App Store rules.
  const TOWER_LIVE = false;
  const TOWER_URL = 'https://apps.apple.com/app/id6852063108';
  const towerOn = () => TOWER_LIVE && /^iOS /.test(window.ISLANDS_APP_VERSION || '') && !!window.ISLANDS_STORE && !['CHN', 'VNM'].includes(window.ISLANDS_STORE);
  function towerCard() { // null when the card must not be shown
    if (!towerOn()) return null;
    const el = $('<button class="twcard"><img alt="" src="img/tower.jpg"><span><small>' + _t('Ещё одна наша игра') + '</small><b>' + _t('Башня логики') + '</b><span>' + _t('IQ-тест и пять минут логики в день. Бесплатно в App Store.') + '</span></span></button>');
    el.onclick = () => openUrl(TOWER_URL);
    return el;
  }
  function towerIcon() { // small icon in the top row of the map
    const hd = app.querySelector('.hud');
    if (!hd || !towerOn() || hd.querySelector('.twicon')) return;
    const el = $('<button class="twicon" aria-label="' + _t('Башня логики') + '. ' + _t('Ещё одна наша игра') + '"><img alt="" src="img/tower.jpg"></button>');
    el.onclick = () => openUrl(TOWER_URL);
    hd.querySelector('.goal').after(el);
    hd.classList.add('with-tw');
  }

  // ---------- ads: AppLovin MAX via the iOS shell (window.ISLANDS_ADS), stubs on the web ----------
  const NATIVE_ADS = !!(window.ISLANDS_ADS && window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.islands);
  const nativeCb = {}; let nativeSeq = 0;
  function callNative(cmd, cb) { const id = 'n' + (++nativeSeq); nativeCb[id] = cb; window.webkit.messageHandlers.islands.postMessage({ cmd: cmd, id: id }); }
  function takeCb(id) { const cb = nativeCb[id]; delete nativeCb[id]; return cb; }
  window.islandsNative = {
    onRewarded: (id, ok) => { const cb = takeCb(id); if (cb) cb(ok); },
    onInterDone: (id, shown) => { const cb = takeCb(id); if (cb) cb(shown); }, // shown === false: no ad was ready
    onStore: (code) => { window.ISLANDS_STORE = code; towerIcon(); }, // country of the player's App Store, three letters
    onPrice: (id, price) => { const cb = takeCb(id); if (cb) cb(price); },
    onNoAds: (id, owned, msg) => {
      if (owned && !state.noAds) { state.noAds = true; save(); }
      const cb = takeCb(id); if (cb) cb(owned, msg && _t(msg)); // native texts are Russian; the English set translates them
    },
  };
  if (TOWER_LIVE && NATIVE_ADS) window.webkit.messageHandlers.islands.postMessage({ cmd: 'store', id: '' }); // the answer comes to onStore
  // App Store price of «Убрать рекламу», asked once at launch so the Buy button shows it at once
  let noAdsPrice = '';
  if (NATIVE_ADS) setTimeout(() => callNative('price', (p) => { if (p) noAdsPrice = p; }), 0);
  if (window.ISLANDS_NOADS) setTimeout(() => { if (state && !state.noAds) { state.noAds = true; save(); } }, 0);
  const sessionStart = Date.now();
  let lastFullAd = 0;
  function showRewarded(cb) {
    if (!NATIVE_ADS) return cb();
    callNative('rewarded', (ok) => { if (ok) { lastFullAd = Date.now(); cb(); } else toast(_t('Видео пока не загрузилось. Попробуй чуть позже.'), 2200); });
  }
  function rewarded(what, cb) {
    if (NATIVE_ADS) return showRewarded(cb); // the button already says it is a video (AD mark): play it at once
    const m = $(_t('<div class="modal-bg"><div class="modal"><div class="title" style="font-size:20px">Видео за награду</div><div class="sub">') + esc(what) + '.<br>' + (NATIVE_ADS ? _t('Посмотри короткое видео и получи награду.') : _t('В игре здесь будет короткий ролик. В прототипе — сразу награда.')) + _t('</div><button class="btn primary">Смотреть</button><button class="btn">Не сейчас</button></div></div>'));
    const [ok, no] = m.querySelectorAll('.btn');
    ok.onclick = () => { m.remove(); showRewarded(cb); };
    no.onclick = () => m.remove();
    app.appendChild(m);
  }
  function rewardedFake(cb) { showRewarded(cb); }
  let lessonExit = false; // a lesson is counted as a lesson in the week card, not as a game
  function maybeInterstitial(next) {
    if (!lessonExit) dayStat('g'); lessonExit = false;
    // games finished since the last full-screen ad; kept in the save, so closing the app does not reset it
    // every finished thing counts: a lesson, a test, a tournament, a game in any mode
    state.sinceAd = (state.sinceAd || 0) + 1; state.gamesDone = (state.gamesDone || 0) + 1; save();
    const now = Date.now();
    // rules: never for no-ads buyers, not in the first 3 finished games or the first minute, every 3rd game, ≥90 s apart
    if (state.noAds || Math.max(state.gamesDone, state.lessonsDone || 0) <= 3 || state.sinceAd < 3 || now - sessionStart < 60000 || now - lastFullAd < 90000) return next();
    if (NATIVE_ADS) {
      const before = lastFullAd;
      lastFullAd = now;
      return callNative('inter', (shown) => {
        // no ad was ready: keep the count, so the next finished game tries again instead of waiting 3 more
        if (shown === false) lastFullAd = before; else { lastFullAd = Date.now(); state.sinceAd = 0; save(); }
        next();
      });
    }
    state.sinceAd = 0; save();
    const m = $(_t('<div class="modal-bg"><div class="modal"><div class="sub">Здесь будет межстраничная реклама (не чаще раза в 3 урока, первые 3 урока без неё).</div><button class="btn primary">Закрыть</button></div></div>'));
    m.querySelector('.btn').onclick = () => { m.remove(); next(); };
    app.appendChild(m);
  }

  // ---------- boot ----------
  async function boot() {
    app.innerHTML = _t('<div class="screen" style="justify-content:center;align-items:center"><div class="title">Острова знаний</div><div class="sub">загрузка…</div></div>');
    const get = (u) => fetch(u).then((r) => r.json());
    const [c, l, sp, an, li, hi, ar, sc, dn, spo, rd, tl, gl, oc, bo, iv, tr, qu] = await Promise.all([get('data/countries.json'), get('data/islands.json'), get(dataPath('space')).catch(() => null), get(dataPath('animals')).catch(() => null), get(dataPath('lit')).catch(() => null), get(dataPath('hist')).catch(() => null), get(dataPath('art')).catch(() => null), get(dataPath('science')).catch(() => null), get(dataPath('dino')).catch(() => null), get(dataPath('sport')).catch(() => null), get(dataPath('riddles')).catch(() => ({ riddles: [] })), get(dataPath('timeline')).catch(() => ({ events: [] })), get(dataPath('gallery')).catch(() => ({ paintings: [] })), get(dataPath('ocean')).catch(() => null), get(dataPath('body')).catch(() => null), get(dataPath('inv')).catch(() => null), get(dataPath('truth')).catch(() => ({ facts: [] })), get(dataPath('quotes')).catch(() => ({ quotes: [] })), get(dataPath('why')).then((w) => (WHY = w.why || {})).catch(() => null), (window.XL ? get(dataPath('real')).then((r) => (REAL_EN = r)).catch(() => null) : null), resolveArt(), get('data/common.json').then((r) => (COMMON = r)).catch(() => null)]);
    RIDDLES = rd.riddles; TRUTH = tr.facts; QUOTES = qu.quotes; EVENTS = tl.events; GALLERY = gl.paintings.map((x, i) => Object.assign(x, { idx: i })).filter((x) => !x.n || galCell(x)[0]);
    LIST = c.countries; LIST.forEach((x) => (COUNTRIES[x.id] = x));
    // English set: same countries, same questions; disputed capitals stay out as in the Russian set
    if (XL) LIST.forEach((x) => { x.continent = _t(x.continent); x.sub = _t(x.sub); if (!x.capital.ru) x.capital[LANG] = null; });
    l.islands.forEach((i) => (LESSONS[i.id] = i.lessons.map((x) => ({ items: x.countries, difficulty: x.difficulty, title: x.title && _t(x.title) }))));
    const extra = await Promise.all(FACT_FILES.slice(11).map((d) => get(dataPath(d)).catch(() => null)));
    [['space', sp], ['animals', an], ['lit', li], ['hist', hi], ['art', ar], ['science', sc], ['dino', dn], ['sport', spo], ['ocean', oc], ['body', bo], ['inv', iv]].concat(FACT_FILES.slice(11).map((d, i) => [d, extra[i]])).forEach(([d, data]) => {
      if (!data) return;
      LESSONS[d] = data.lessons.map((les, i) => ({ title: les.title, items: les.items.map((it) => it.id), difficulty: i < 2 ? 1 : i < 4 ? 2 : 3 }));
      let n = 0; data.lessons.forEach((les) => les.items.forEach((it) => { FACTS[d + ':' + it.id] = it; FIDX[d + ':' + it.id] = XL ? it.pi : n; n++; }));
      T[d] = factDeck(d);
    });
    LESSONS.math = MATH_LESSONS.map(([title, items], i) => ({ title, items, difficulty: i < 5 ? 1 : i < 10 ? 2 : 3 }));
    ['flags', 'capitals', 'geo', 'money', 'bigger', 'math'].forEach((d) => T[d] && stampLevels(d));
    // old saves (iteration 1) used bare country ids as SRS keys
    Object.keys(state.srs).forEach((k) => { if (!k.includes(':')) { state.srs['flags:' + k] = state.srs[k]; delete state.srs[k]; } });
    if (/reset/.test(location.hash)) { state = fresh(); save(); }
    applyCarry();
    keepOpened();
    if (!SEEN.n && state.truthSeen) TRUTH.forEach((f) => { if (state.truthSeen[f.t]) seenHit(SK.truth(f)); });
    const m = location.hash.match(/lvl(\d+)/);
    if (m) { let xp = 0; for (let i = 1; i < +m[1]; i++) xp += 100 + (i - 1) * 50; state.xp = Math.max(state.xp, xp); save(); }
    Object.keys(ART).forEach((k) => { if (k.startsWith('arch_')) ARCH_ART[k.slice(5)] = ART[k]; });
    checkAchievements();
    renderMap();
    if (window.Compete) window.Compete.boot();
  }

  // API for compete.js (competition modes live in a separate file)
  window.ISL = {
    get state() { return state; }, save, addXp, level, checkAchievements, levelUp, toast, $, esc, shuffle, pick, one, show, sky, navbar,
    renderMap, renderLeague, leagueMini, leagueNews, leagueTier, avatar, TIERS, anyTask, harden, choice, validKey, srsHit, questEvent, plural, stopArena, seeded, today, dayKey,
    seenAt, seenHit, seenTask, resetSeen: () => { SEEN.n = 0; SEEN.m = {}; }, taskKey, freshFirst, freshPick, freshKeys, keySeen, SK, withCore, get CORE() { return CORE; },
    taskLv, keysLv, tasksAt, byLevel, cardLvs, keyLv, baseKey, splitKey, statHit, genLv, LV_NAMES, TOURN_LEVELS, TRIAL_LVS, DAILY_LVS, LADDER_LVS, buildTasks, masterTasks, qBase, cleanTasks, openDecks,
    FLAG_SAME, get COUNTRIES() { return COUNTRIES; }, weekStartDate, dkey, maybeInterstitial, whyOf, renderTourn, tournRow, rewarded, flag, nm, TEST, LESSONS, DECKS, ISL, T, FACTS, RIVALS, ACH, MT,
    isOpen, unlockLv, HUB_UNLOCK, yearStr, loc, towerCard,
    // content of the mini-game islands, for mixed games with friends (compete.js)
    get MIXDATA() { return { RIDDLES, EVENTS, TRUTH, QUOTES }; },
    get ART() { return ART; },
  };
  boot();
})();
