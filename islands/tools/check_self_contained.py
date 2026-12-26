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
# checked by hand: films, books, songs in general, or the pointing word refers to something named in the same question
GENERAL = {'cinema:foley:1', 'cinema:color:h', 'hist:printing:h', 'music:kino:h', 'cinema:train:0', 'music:longest:0', 'music:longest:1', 'music:longest:h', 'ocean:diving:1',
           'art:repin:2', 'art:botticelli:2', 'body:thyroid:h', 'cinema:bollywood:1', 'cinema:stopmotion:0', 'cinema:stopmotion:h', 'cook:kasha:2', 'earth:lava:2', 'hist:war1812:2', 'music:orchestra:2', 'sport:volleyball:2', 'travel:gjoa:2', 'words:sandwich:h'}
# set phrases where the pointing word refers to nothing outside the question
OK = re.compile(r'кто так(ой|ая|ое)|что так(ой|ая|ое)|— это|до того,? как|тем,? что|за это|и ныне там|так, что|хотя (он|она|оно)|чтобы (он|она|оно)', re.I)

def stems(name):
    words = re.findall(r'[А-Яа-яЁёA-Za-z]+', name)
    # short names (Тот, Ра) must stand as a whole word; longer ones may change their ending
    return [w.lower()[:min(6, max(4, len(w) - 2))] for w in words if len(w) >= 4] + [' ' + w.lower() + ' ' for w in words if len(w) < 4 and w[0].isupper()]

# English set (data/en): the same rule with English pointing words and kinds of work
POINT_EN = re.compile(r"(?<![A-Za-z'])(this|that|these|those|he|she|it|they|him|her|his|its|their|them|here|there)(?![A-Za-z'])", re.I)
GENERIC_EN = re.compile(r"(?<![A-Za-z])(the (film|movie|painting|picture|song|book|novel|play|poem|statue|monument|battle|story|cartoon|opera|ballet))(?![A-Za-z])", re.I)
OK_EN = re.compile(r"\b(what is it|is it|it is|it's|that is|there is|there are|there was|there were|that's)\b", re.I)

# checked by hand: the pointing word refers to something named in the same question
GENERAL_EN = set('''en/animals:bee:2 en/animals:ant:2 en/body:eyes:2 en/body:thyroid:h en/body:ecg:h en/cinema:melies:2 en/cinema:dubbing:2 en/cinema:miyazaki:1 en/cinema:stopmotion:h en/cinema:trailer:1 en/cook:popcorn:2 en/dino:extinct:2 en/dino:paleo:2 en/dino:ctscan:h en/earth:stalactite:2 en/earth:sinkhole:1 en/inv:compass2:2 en/inv:zipper:2 en/inv:internet:2 en/inv:robot:2 en/inv:toilet:1 en/inv:gps:0 en/lit:hoffmann:0 en/sport:ski:2 en/sport:climbing:1 en/sport:christmastruce:0 en/sport:christmastruce:h en/travel:papanin:2 en/travel:sextant:h en/travel:guidebook:h en/travel:timezones_travel:h en/words:english:2 en/words:hangul:2 en/words:japanese:2 en/words:chocolate:2 en/words:algebra:2 en/words:kangaroo:2 en/words:shampoo:2 en/words:longword:2 en/animals:bat:1 en/animals:mole:h en/body:hemispheres:1 en/body:stomach:0 en/body:sneeze:h en/cinema:princessbride:0 en/dino:extinct:h en/dino:megatherium:h en/inv:x1:h en/inv:icecream:h en/lit:uncletom:h en/lit:miserables:0 en/lit:miserables:h en/lit:dante:1 en/music:yankee:h en/music:mussorgsky:0 en/myth:zeus:h en/myth:hades:0 en/myth:hades:h en/myth:theseus:h en/ocean:bioluminescence:0 en/science:pasteur:1 en/science:states:0 en/science:celsius:h en/science:helium:0 en/space:uranus:0 en/space:meteor:1 en/space:redgiant:0 en/sport:bolt:0 en/sport:pele:0 en/earth:plates:0 en/earth:plates:1 en/earth:lava:0 en/plants:sundew:h en/plants:mimosa:1 en/plants:flax:h en/words:english:0 en/words:rongorongo:0 en/words:runes:1'''.split())

# Spanish, Portuguese (Brazil) and German sets: the same rule with their own pointing words and kinds of work
LX = {
    'es': (r"este|esta|esto|estos|estas|ese|esa|eso|esos|esas|aquel|aquella|aquello|él|ella|ellos|ellas|aquí|allí|allá|ahí",
           r"(la|esta|esa) (película|pintura|canción|novela|obra|estatua|batalla|ópera)|(el|este|ese) (cuadro|libro|poema|monumento|cuento|ballet)",
           r"qué es esto|eso es|esto es"),
    'pt': (r"este|esta|isto|estes|estas|esse|essa|isso|esses|essas|aquele|aquela|aquilo|ele|ela|eles|elas|dele|dela|nele|nela|aqui|ali|lá",
           r"(a|esta|essa) (pintura|canção|música|peça|estátua|batalha|ópera)|(o|este|esse) (filme|quadro|livro|romance|poema|monumento|conto|balé)",
           r"o que é isso|isso é|isto é"),
    'de': (r"dieser|diese|dieses|diesen|diesem|er|ihm|ihn|sein|seine|seinen|seinem|seiner|hier|dort",
           r"(der|dieser) (film|roman)|(das|dieses) (bild|gemälde|lied|buch|gedicht|denkmal|märchen|ballett)|(die|diese) (oper|statue|schlacht)",
           r"gibt es|ist es|es ist|es gibt"),
}
GENERAL_X = set('''es/cinema:trailer:1 es/inv:compass2:2 es/words:algebra:2 pt/body:thyroid:h pt/cinema:threed:1 pt/hist:independencia:2 pt/inv:compass2:2 pt/music:orchestra:2 pt/words:sahara_name:2 de/body:fever:2 de/cinema:stopmotion:h de/cook:plov:2 de/dino:paleo:2 de/earth:deathvalley:2 de/earth:greenwich:h de/inv:compass2:2 de/inv:printing:2 de/inv:gps:0 de/science:periodic:1 de/sport:var:2 de/travel:camino:h de/travel:guidebook:h de/words:algebra:2 de/words:kangaroo:2 de/words:shampoo:2 es/music:longest:0 es/music:longest:1 es/music:longest:h es/music:mussorgsky:0 es/hist:cuneiform:h pt/art:carlosgomes:1 pt/art:carlosgomes:h pt/lit:joaocabral:h pt/lit:miserables:h pt/music:octave:h pt/music:silence:h pt/music:mussorgsky:0 pt/myth:theseus:h pt/science:pasteur:1 pt/science:rust:1 de/art:poet:h de/art:piano:h de/hist:printing:1 de/inv:radio:1 de/inv:telescope:0 de/inv:duebel:h de/inv:rubik:1 de/inv:icecream:h de/lit:metamorfosis:h de/lit:grass:1 de/lit:miserables:0 de/lit:miserables:h de/music:silence:h de/music:mussorgsky:0 de/myth:zeus:h de/myth:hades:h de/science:celsius:h de/science:car:1 de/space:uranus:0 de/space:solareclipse:h es/words:syllabary:1 pt/plants:sundew:h de/plants:flax:h'''.split())
def stems_x(name):
    words = re.findall(r'[^\W\d_]+', name)
    return [w.lower()[:min(6, max(4, len(w) - 2))] for w in words if len(w) >= 4] + [' ' + w.lower() + ' ' for w in words if len(w) < 4 and w[0].isupper()]

bad = []
for f in sorted(glob.glob(os.path.join(ROOT, 'data', 'en', '*.json'))):
    d = json.load(open(f, encoding='utf-8'))
    if not isinstance(d, dict) or 'lessons' not in d:
        continue
    deck = 'en/' + os.path.basename(f)[:-5]
    for L in d['lessons']:
        for it in L.get('items', []):
            qs = [(str(i), q) for i, q in enumerate(it['qs'])] + ([('h', it['qh'])] if it.get('qh') else [])
            for k, q in qs:
                text = OK_EN.sub(' ', q['q'])
                if not POINT_EN.search(text) and not GENERIC_EN.search(q['q']):
                    continue
                low = ' ' + re.sub(r'[^\w\s]', ' ', q['q'].lower()) + ' '
                if any(s in low for s in stems(it['name'])) or f'{deck}:{it["id"]}:{k}' in GENERAL_EN:
                    continue
                bad.append(f'{deck}:{it["id"]}:{k}  [{it["name"]}]  {q["q"]}')
for lang, (pw, gw, okw) in LX.items():
    P = re.compile(r'(?<!\w)(' + pw + r')(?!\w)', re.I)
    G = re.compile(r'(?<!\w)(' + gw + r')(?!\w)', re.I)
    O = re.compile(r'(?<!\w)(' + okw + r')(?!\w)', re.I)
    for f in sorted(glob.glob(os.path.join(ROOT, 'data', lang, '*.json'))):
        d = json.load(open(f, encoding='utf-8'))
        if not isinstance(d, dict) or 'lessons' not in d:
            continue
        deck = lang + '/' + os.path.basename(f)[:-5]
        for L in d['lessons']:
            for it in L.get('items', []):
                if not isinstance(it, dict) or 'qs' not in it:
                    continue
                qs = [(str(i), q) for i, q in enumerate(it['qs'])] + ([('h', it['qh'])] if it.get('qh') else [])
                for k, q in qs:
                    text = O.sub(' ', q['q'])
                    if not P.search(text) and not (G.search(q['q']) and '«' not in q['q'] and '„' not in q['q'] and '“' not in q['q']):
                        continue
                    low = ' ' + re.sub(r'[^\w\s]', ' ', q['q'].lower()) + ' '
                    if any(s in low for s in stems_x(it['name'])) or f'{deck}:{it["id"]}:{k}' in GENERAL_X:
                        continue
                    bad.append(f'{deck}:{it["id"]}:{k}  [{it["name"]}]  {q["q"]}')
# Japanese and Korean have no spaces to split on, so the rule looks for the pointing word anywhere in the question
LCJK = {
    'ja': r"(?<!ど)この|その(?!ほか|まま|年)|あの|これ(?!ら?まで|から)|それ(?!ぞれ)|あれ|ここ(?!ろ)|(?<!あ)そこ(?!なし)|あそこ|彼女|彼(?!岸)|かれら",
    'ko': r"(?<![가-힣])(이|그|저)(?= )|이것|그것|저것|이곳|그곳|저곳|여기|거기|저기|그녀|그는|그가|그의|그를|이들|그들",
}
GENERAL_CJK = set('''ja/art:mikaeri:h ja/body:reflex:1 ja/body:cochlear:h ja/cook:miso:0 ja/cook:natto:h ja/dino:birds:h ja/earth:mohs:h ja/hist:heian:h ja/lit:ise:2 ja/lit:issa:1 ja/myth:sphinx_gr:1 ja/plants:banyan:2 ja/science:rainbow:h ja/science:mouse:1 ja/science:yukawa:2 ja/science:kitasato:h ja/space:andromeda:h ja/space:blackhole:h ja/sport:olympia:h ja/sport:basketball:h ja/words:languages:h ja/words:cyrillic:2 ja/words:drums:2 ja/words:drums:h ja/words:latin:1 ja/words:palindrome:0 ja/words:palindrome:2 ja/words:vandal:h ko/animals:raccoon:1 ko/animals:prairiedog:0 ko/animals:prairiedog:h ko/art:malevich:2 ko/art:parksookeun:h ko/art:botticelli:h ko/body:vitamins:1 ko/cinema:arirangfilm:1 ko/cinema:titanic:0 ko/cinema:gisaengchung:1 ko/cinema:gisaengchung:h ko/cinema:shrek:1 ko/cinema:lotr:h ko/cook:kimchi:h ko/cook:cinnamon:1 ko/dino:birds:h ko/dino:amber:2 ko/dino:bonewars:1 ko/earth:mohs:h ko/hist:seodang:1 ko/hist:hague:0 ko/hist:leetaeseok:1 ko/inv:www:0 ko/inv:jeans:1 ko/lit:gureumppang:1 ko/lit:jeongjiyong:0 ko/lit:seodongyo:1 ko/lit:shakespeare:1 ko/lit:verne:1 ko/lit:singa:0 ko/music:tchaikovsky:2 ko/myth:zeus:h ko/myth:laocoon:h ko/myth:kraken:1 ko/newyear:yagwang:1 ko/newyear:silentnight:0 ko/ocean:anglerfish:0 ko/plants:saguaro:h ko/plants:banyan:2 ko/plants:banyan:h ko/science:eye:h ko/science:mouse:1 ko/sport:karate:1 ko/travel:dias:2 ko/travel:lindbergh:0 ko/travel:lindbergh:1 ko/travel:lindbergh:2 ko/travel:lindbergh:h ko/travel:livingstone:h ko/travel:franklin:2 ko/words:cyrillic:2 ko/words:arabic:2 ko/words:sahara_name:1 ko/words:latin:1 ko/words:palindrome:0 ko/words:palindrome:2 ko/words:vandal:h'''.split())
for lang, pw in LCJK.items():
    P = re.compile(pw)
    for f in sorted(glob.glob(os.path.join(ROOT, 'data', lang, '*.json'))):
        d = json.load(open(f, encoding='utf-8'))
        if not isinstance(d, dict) or 'lessons' not in d:
            continue
        deck = lang + '/' + os.path.basename(f)[:-5]
        for L in d['lessons']:
            for it in L.get('items', []):
                qs = [(str(i), q) for i, q in enumerate(it['qs'])] + ([('h', it['qh'])] if it.get('qh') else [])
                for k, q in qs:
                    if P.search(q['q']) and f'{deck}:{it["id"]}:{k}' not in GENERAL_CJK:
                        bad.append(f'{deck}:{it["id"]}:{k}  [{it["name"]}]  {q["q"]}')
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
                if not POINT.search(text) and not (GENERIC.search(q['q']) and '«' not in q['q']):
                    continue
                if f'{deck}:{it["id"]}:{k}' in GENERAL:
                    continue
                low = ' ' + re.sub(r'[^\w\s]', ' ', q['q'].lower()) + ' '
                if any(s in low for s in stems(it['name'])):
                    continue
                bad.append(f'{deck}:{it["id"]}:{k}  [{it["name"]}]  {q["q"]}')
for b in bad:
    print(b)
print(('Непонятны без карточки: ' + str(len(bad))) if bad else 'Все вопросы понятны без карточки.')
sys.exit(1 if bad else 0)
