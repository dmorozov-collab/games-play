#!/usr/bin/env python3
"""Острова знаний: пересчёт уровней вопросов по ответам реальных игроков.

Игра анонимно считает, сколько раз ответили на каждый вопрос и сколько раз верно (net.js → лист «Статистика»).
Скрипт берёт эти счётчики и предлагает уровень по доле верных ответов (пороги в LEVELS.md):
  ≥ 85% — 1 лёгкий, 65–85% — 2 средний, 45–65% — 3 сложный, < 45% — 4 ультра.
Учитываются вопросы с выбором из 4 вариантов, на которые ответили не меньше --min раз
(«правда/неправда» угадывается в половине случаев, её не считаем).

Настройки те же, что у reports.py: ISLANDS_REPORTS_URL и ISLANDS_REPORTS_KEY или файл ~/.islands-reports.

  python3 tools/relevel.py                  # таблица расхождений: где уровень по игрокам не совпал с размеченным
  python3 tools/relevel.py --min 100        # строже: только вопросы со 100+ ответами
  python3 tools/relevel.py --json stats.json  # взять счётчики из файла (выгрузка ?what=stats)
  python3 tools/relevel.py --apply          # записать новые уровни в data/*.json (только колоды с вопросами)
После --apply: python3 -I tools/check_levels.py и node tools/check_levels_modes.mjs.
"""
import argparse
import json
import sys
import urllib.parse
import urllib.request
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
DATA = Path(__file__).resolve().parent.parent / 'data'
BANDS = [(0.85, 1), (0.65, 2), (0.45, 3), (0.0, 4)]


def level_for(p):
    for lo, lv in BANDS:
        if p >= lo:
            return lv
    return 4


def fetch_stats(path):
    if path:
        d = json.load(open(path, encoding='utf-8'))
    else:
        from reports import config
        url, key = config()
        with urllib.request.urlopen(url + '?' + urllib.parse.urlencode({'key': key, 'what': 'stats'}), timeout=60) as r:
            d = json.load(r)
    if isinstance(d, dict) and not d.get('ok', True):
        sys.exit('Ошибка приёмника: %s' % d)
    return d['stats'] if isinstance(d, dict) else d


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--min', type=int, default=40, help='минимум ответов на вопрос (по умолчанию 40)')
    ap.add_argument('--json', help='файл со счётчиками вместо запроса к приёмнику')
    ap.add_argument('--apply', action='store_true', help='записать новые уровни в data/*.json')
    a = ap.parse_args()

    # one question can be counted under several levels if its level changed between versions: sum them
    tot = defaultdict(lambda: [0, 0])
    for r in fetch_stats(a.json):
        k = str(r.get('key', ''))
        if k.endswith('tf'):
            continue
        tot[k][0] += int(r.get('n') or 0)
        tot[k][1] += int(r.get('ok') or 0)

    decks, changes, generated = {}, [], []
    for k, (n, ok) in sorted(tot.items()):
        if n < a.min:
            continue
        deck, _, rest = k.partition('|')
        cid, _, qi = rest.partition('|')
        p = ok / n if n else 0
        new = level_for(p)
        f = DATA / (deck + '.json')
        if deck not in decks:
            decks[deck] = json.load(open(f, encoding='utf-8')) if f.exists() else None
        d = decks[deck]
        if not d or 'lessons' not in d:
            generated.append((k, n, p, new))  # flags, capitals, math…: the level comes from the country/topic
            continue
        it = next((x for les in d['lessons'] for x in les['items'] if x['id'] == cid), None)
        if not it:
            continue
        q = it.get('qh') if qi == 'h' else (it['qs'][int(qi)] if qi.isdigit() and int(qi) < len(it['qs']) else None)
        if not q:
            continue
        if q.get('lv') != new:
            changes.append((deck, cid, qi, q.get('lv'), new, n, p, q['q']))
            if a.apply:
                q['lv'] = new

    print('Вопросов с ответами ≥ %d: %d. Уровень расходится у %d.' % (a.min, sum(1 for v in tot.values() if v[0] >= a.min), len(changes)))
    for deck, cid, qi, old, new, n, p, text in changes:
        print('%-8s %-12s %-2s  %s → %s  (%3.0f%% верно из %d)  %s' % (deck, cid, qi, old, new, p * 100, n, text[:70]))
    if generated:
        print('\nСгенерированные вопросы (уровень задаёт страна или тема, правится в countries.json / MATH_LV):')
        for k, n, p, new in generated:
            print('  %-24s уровень по игрокам %d  (%3.0f%% верно из %d)' % (k, new, p * 100, n))
    if a.apply and changes:
        for deck, d in decks.items():
            if d and 'lessons' in d:
                f = DATA / (deck + '.json')
                ends = f.read_text(encoding='utf-8').endswith('\n')
                f.write_text(json.dumps(d, ensure_ascii=False, indent=1) + ('\n' if ends else ''), encoding='utf-8')
        print('\nЗаписано. Проверь: python3 -I tools/check_levels.py')


if __name__ == '__main__':
    main()
