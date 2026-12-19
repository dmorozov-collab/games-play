#!/usr/bin/env python3
"""Острова знаний: выгрузка и разбор жалоб игроков на вопросы.

Жалобы лежат в Google Таблице (приёмник tools/reports_apps_script.gs).
Настройки: переменные ISLANDS_REPORTS_URL и ISLANDS_REPORTS_KEY или файл ~/.islands-reports
с двумя строками: URL веб-приложения (…/exec) и ключ чтения (READ_KEY из setup()).

  python3 tools/reports.py                 # новые жалобы, сгруппированные по вопросу, со ссылкой на файл данных
  python3 tools/reports.py --all           # все жалобы
  python3 tools/reports.py --json out.json # сырая выгрузка
  python3 tools/reports.py --set fixed RID [RID…] [--note "что сделали"]
     статусы: new, fixed (исправили), removed (удалили вопрос), rejected (ошибки нет), dup (повтор)
"""
import argparse
import json
import os
import sys
import urllib.parse
import urllib.request
from collections import OrderedDict
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / 'data'
REASONS = {'answer': 'ошибка в ответе', 'wording': 'неточная формулировка',
           'offensive': 'обидное/некорректное', 'other': 'другое'}


def config():
    url, key = os.environ.get('ISLANDS_REPORTS_URL'), os.environ.get('ISLANDS_REPORTS_KEY')
    f = Path.home() / '.islands-reports'
    if (not url or not key) and f.exists():
        lines = [x.strip() for x in f.read_text().splitlines() if x.strip()]
        url, key = url or lines[0], key or lines[1]
    if not url or not key:
        sys.exit('Нет настроек: ISLANDS_REPORTS_URL / ISLANDS_REPORTS_KEY или файл ~/.islands-reports (URL и ключ)')
    return url, key


def fetch(url, key, status=None):
    q = {'key': key}
    if status:
        q['status'] = status
    with urllib.request.urlopen(url + '?' + urllib.parse.urlencode(q), timeout=60) as r:
        d = json.load(r)
    if not d.get('ok'):
        sys.exit('Ошибка приёмника: %s' % d)
    return d['reports']


def set_status(url, key, rids, status, note):
    body = json.dumps({'action': 'status', 'key': key, 'rids': rids, 'status': status, 'note': note or ''}).encode()
    req = urllib.request.Request(url, data=body, headers={'Content-Type': 'text/plain;charset=utf-8'})
    with urllib.request.urlopen(req, timeout=60) as r:
        print(json.load(r))


def locate(qid, qtext):
    """Где лежит вопрос: файл данных и поле."""
    deck, _, item = str(qid).partition(':')
    f = DATA / (deck + '.json')
    if deck in ('flags', 'capitals', 'geo', 'money', 'bigger'):
        return 'data/countries.json → страна %s (вопрос собирается кодом T.%s в app.js)' % (item, deck)
    if deck == 'math':
        return 'app.js → математика, тема %s' % item
    if deck in ('riddle',):
        return 'data/riddles.json → ответ «%s»' % item
    if deck == 'truth':
        return 'data/truth.json → факт, начинается «%s»' % item
    if deck == 'quotes':
        return 'data/quotes.json → автор «%s»' % item
    if deck == 'gallery':
        return 'data/gallery.json → картина %s' % item
    if deck in ('timeline', 'chrono'):
        return 'data/timeline.json' + (' → «%s»' % item if item else '')
    if f.exists() and item:
        try:
            d = json.loads(f.read_text())
            for les in d.get('lessons', []):
                for it in les.get('items', []):
                    if it.get('id') != item:
                        continue
                    where = 'карточка'
                    for i, q in enumerate(it.get('qs', [])):
                        if q.get('q') and q['q'] in qtext:
                            where = 'qs[%d]' % i
                    if it.get('qh') and it['qh'].get('q') and it['qh']['q'] in qtext:
                        where = 'qh (сложный)'
                    return 'data/%s.json → id %s, %s' % (deck, item, where)
        except Exception as e:  # noqa
            return 'data/%s.json (%s)' % (deck, e)
    return 'data/%s.json → %s' % (deck, item) if item else '?'


def report(rows):
    groups = OrderedDict()
    for r in sorted(rows, key=lambda r: str(r.get('received'))):
        groups.setdefault((r.get('qid'), r.get('q')), []).append(r)
    order = sorted(groups.items(), key=lambda kv: (-sum(x['reason'] == 'offensive' for x in kv[1]), -len(kv[1])))
    print('# Жалобы: %d на %d вопросов\n' % (len(rows), len(groups)))
    for (qid, q), lst in order:
        reasons = {}
        for x in lst:
            reasons[x['reason']] = reasons.get(x['reason'], 0) + 1
        print('## %s · %s · %d жал.' % (lst[0].get('island') or '?', qid or '?', len(lst)))
        print('Где: ' + locate(qid, q or ''))
        print('Вопрос: ' + (q or ''))
        if lst[0].get('ans'):
            print('Ответ в игре: ' + str(lst[0]['ans']))
        if lst[0].get('opts'):
            print('Варианты: ' + str(lst[0]['opts']))
        if lst[0].get('why'):
            print('Объяснение: ' + str(lst[0]['why']))
        print('Причины: ' + ', '.join('%s ×%d' % (REASONS.get(k, k), v) for k, v in reasons.items()))
        for x in lst:
            c = (' — «%s»' % x['comment']) if x.get('comment') else ''
            print('- %s [%s] %s%s (%s, %s) rid=%s' % (str(x.get('received'))[:10], x.get('status'), REASONS.get(x['reason'], x['reason']), c, x.get('ver'), x.get('platform'), x.get('rid')))
        print()


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--all', action='store_true')
    ap.add_argument('--json')
    ap.add_argument('--set', nargs='+', metavar=('STATUS', 'RID'))
    ap.add_argument('--note')
    a = ap.parse_args()
    url, key = config()
    if a.set:
        if len(a.set) < 2:
            sys.exit('--set STATUS RID [RID…]')
        return set_status(url, key, a.set[1:], a.set[0], a.note)
    rows = fetch(url, key, None if a.all else 'new')
    if a.json:
        Path(a.json).write_text(json.dumps(rows, ensure_ascii=False, indent=1))
        print('Сохранено %d жалоб в %s' % (len(rows), a.json))
        return
    report(rows)


if __name__ == '__main__':
    main()
