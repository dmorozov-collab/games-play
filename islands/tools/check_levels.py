"""Checks that every question of «Острова знаний» has a difficulty level (see islands/LEVELS.md).

Usage: python3 -I islands/tools/check_levels.py [islands dir]
Exit code 1 if any question has no level or a level outside 1..4.
Prints how many questions of each level every deck has.
"""
import json, os, sys, glob

root = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
data = os.path.join(root, 'data')
LV = (1, 2, 3, 4)
errors, rows = [], []


def ok(v):
    return isinstance(v, int) and not isinstance(v, bool) and v in LV


def count(lvs):
    return [sum(1 for x in lvs if x == n) for n in LV]


for path in sorted(glob.glob(os.path.join(data, '*.json'))) + sorted(glob.glob(os.path.join(data, 'en', '*.json'))):
    name = ('en/' if os.sep + 'en' + os.sep in path else '') + os.path.basename(path)[:-5]
    d = json.load(open(path, encoding='utf-8'))
    lvs = []
    if 'lessons' in d:  # fact decks: qs[] and qh of every card
        for li, les in enumerate(d['lessons']):
            for it in les['items']:
                qs = [(str(i), q) for i, q in enumerate(it.get('qs', []))] + ([('h', it['qh'])] if it.get('qh') else [])
                for qi, q in qs:
                    if not ok(q.get('lv')):
                        errors.append('%s: %s.%s нет уровня: %s' % (name, it['id'], qi, q.get('q')))
                    else:
                        lvs.append(q['lv'])
    elif name == 'countries':
        for c in d['countries']:
            for k in ('lv', 'clv'):
                if not ok(c.get(k)):
                    errors.append('countries: %s нет %s' % (c['id'], k))
            lvs.append(c.get('lv'))
    else:
        key = {'quotes': 'quotes', 'riddles': 'riddles', 'truth': 'facts', 'timeline': 'events', 'gallery': 'paintings'}.get(name.split('/')[-1])
        if not key:
            continue  # islands.json (lesson lists), why.json (explanations)
        for i, x in enumerate(d[key]):
            if not ok(x.get('lv')):
                errors.append('%s: #%d нет уровня: %s' % (name, i, x.get('q') or x.get('t') or x.get('a')))
            else:
                lvs.append(x['lv'])
    rows.append((name, len(lvs), count(lvs)))

print('%-10s %5s   %s' % ('колода', 'всего', '  1лёг  2сред 3слож 4ультра'))
tot = [0, 0, 0, 0]
for name, n, c in rows:
    print('%-10s %5d   %s' % (name, n, ' '.join('%5d' % x for x in c)))
    tot = [a + b for a, b in zip(tot, c)]
print('%-10s %5d   %s' % ('итого', sum(tot), ' '.join('%5d' % x for x in tot)))
if errors:
    print('\nОшибки (%d):' % len(errors))
    for e in errors[:200]:
        print(' -', e)
    sys.exit(1)
print('\nУ всех вопросов есть уровень 1–4.')
