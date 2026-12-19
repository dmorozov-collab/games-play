#!/usr/bin/env python3
"""Every question must be clear on its own: review, tournaments, competitions and questions of the day show it
without its card. A question with a pointing word (этот, эта, он, её, здесь, там…) or a bare kind of work
(«фильм», «картина», «песня»…) must also name its subject:
at least one word of the card name (a stem of 4+ letters) has to be in the question text.
Usage: python3 islands/tools/check_self_contained.py   (exit 1 when something is unclear)"""
import json, glob, os, re, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
POINT = re.compile(r'(?<![А-Яа-яЁё])(этот|эта|это|этого|этой|этим|этих|эту|этом|эти|он|она|оно|они|его|её|ее|их|ему|ей|им|ими|нему|неё|нее|него|здесь|тут|там|тот|та|той|того|тем|такой|такая|такое)(?![А-Яа-яЁё])', re.I)
# a work named only by its kind («фильм», «картина», «песня»…) is as unclear as «этот фильм»
GENERIC = re.compile(r'(?<![А-Яа-яЁё])(фильм|фильма|фильме|картин[аеуы]|мультфильм[аеу]?|песн[яиюе]|книг[аеуи]|роман[аеу]?|пьес[аеуы]|памятник[аеу]?|битв[аеуы]|стихотворени[еяю]|сказк[аеуи]|опер[аеуы]|балет[аеу]?)(?![А-Яа-яЁё])', re.I)
# questions about films, books, songs in general, checked by hand
GENERAL = {'cinema:foley:1', 'cinema:color:h', 'hist:printing:h', 'music:kino:h', 'cinema:train:0', 'music:longest:0', 'music:longest:1', 'music:longest:h', 'ocean:diving:1'}
# set phrases where the pointing word refers to nothing outside the question
OK = re.compile(r'кто так(ой|ая|ое)|что так(ой|ая|ое)|— это|до того,? как|тем,? что|за это|и ныне там|так, что|хотя (он|она|оно)|чтобы (он|она|оно)', re.I)

def stems(name):
    words = re.findall(r'[А-Яа-яЁёA-Za-z]+', name)
    # short names (Тот, Ра) must stand as a whole word; longer ones may change their ending
    return [w.lower()[:min(6, max(4, len(w) - 2))] for w in words if len(w) >= 4] + [' ' + w.lower() + ' ' for w in words if len(w) < 4 and w[0].isupper()]

bad = []
for f in sorted(glob.glob(os.path.join(ROOT, 'data', '*.json'))):
    d = json.load(open(f, encoding='utf-8'))
    if not isinstance(d, dict) or 'lessons' not in d:
        continue
    deck = os.path.basename(f)[:-5]
    for L in d['lessons']:
        for it in L.get('items', []):
            if not isinstance(it, dict) or 'qs' not in it:
                continue
            qs = [(str(i), q) for i, q in enumerate(it['qs'])] + ([('h', it['qh'])] if it.get('qh') else [])
            for k, q in qs:
                text = OK.sub(' ', q['q'])
                if not POINT.search(text) and not (GENERIC.search(q['q']) and '«' not in q['q'] and f'{deck}:{it["id"]}:{k}' not in GENERAL):
                    continue
                low = ' ' + re.sub(r'[^\w\s]', ' ', q['q'].lower()) + ' '
                if any(s in low for s in stems(it['name'])):
                    continue
                bad.append(f'{deck}:{it["id"]}:{k}  [{it["name"]}]  {q["q"]}')
for b in bad:
    print(b)
print(('Непонятны без карточки: ' + str(len(bad))) if bad else 'Все вопросы понятны без карточки.')
sys.exit(1 if bad else 0)
