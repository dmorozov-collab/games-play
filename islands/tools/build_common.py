#!/usr/bin/env python3
"""Real pictures for the shared cards that had only an emoji, in every content set (ru, en, es, pt, de, ja, ko).

Reads tools/common/<deck>.tsv (card key, what to show, source) for every deck given (all decks when none) and builds
img/common/<deck>.webp (cells of 200 px, square sheet) and data/common.json ({ deck: { sheet, cols, items: { 'deck:id': cell } } }).
app.js uses a common picture only for a card that would otherwise show its emoji.

Source column:
  File:Name.jpg      that Commons file
  W:Article title    the lead image of that English Wikipedia article (only if the file is on Commons and free)
  ?text, ?xx:text    lead image of the first article a search of that Wikipedia finds
  anything else      a Commons search; the first free file wins
  -                  no picture, the card keeps its emoji
Only public domain, CC0, CC BY and CC BY-SA. Picked files are cached in tools/.common/ (not committed).
Review tools/.common/<deck>_review.jpg (every cell with its key and file) after each run.
Credits go to tools/common/credits_<deck>.md.

Usage: python3 islands/tools/build_common.py [deck ...]
"""
import glob, json, math, os, re, sys, io, time, urllib.parse, urllib.request
from PIL import Image, ImageDraw, ImageFont
sys.argv = sys.argv[:1] + ['us'] + sys.argv[1:]
import build_real_us as B
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..')
CELL = 200
# Wikimedia serves only standard thumbnail widths (https://w.wiki/GHai): ask for 500 px
_info = B.info
B.info = lambda titles: [dict(x, thumb=x['thumb'].replace('/640px-', '/500px-')) for x in _info(titles)]
CACHE = os.path.join(HERE, '.common')


LEADS = {}


def wiki_get(p, wiki='en'):
    req = urllib.request.Request('https://' + wiki + '.wikipedia.org/w/api.php?' + urllib.parse.urlencode(p), headers={'User-Agent': B.UA})
    for i in range(8):
        try:
            time.sleep(1.5)  # stay well under the API rate limit
            return json.load(urllib.request.urlopen(req, timeout=40))
        except Exception as e:
            print('   wait', e, flush=True); time.sleep(30 * (i + 1))
    return {}


def prefetch(titles):
    """Lead image names of many English Wikipedia articles, 50 per request."""
    titles = [t for t in dict.fromkeys(titles) if t not in LEADS]
    for i in range(0, len(titles), 50):
        chunk = titles[i:i + 50]
        d = wiki_get(dict(action='query', titles='|'.join(chunk), redirects=1, prop='pageimages', piprop='name', format='json', formatversion=2))
        q = d.get('query', {})
        alias = {}
        for kind in ('normalized', 'redirects'):
            for x in q.get(kind, []):
                alias[x['from']] = x['to']
        img = {pg['title']: pg.get('pageimage') for pg in q.get('pages', [])}
        for t in chunk:
            u = t
            while u in alias:
                u = alias[u]
            LEADS[t] = img.get(u)


def lead(title):
    if title in LEADS:
        name = LEADS[title]
        if not name:
            return None
        c = B.info(['File:' + name.replace('_', ' ')])
        return next((x for x in c if B.OK.search(x['lic']) and not B.BAD.search(x['lic'])), None)
    p = dict(action='query', titles=title, redirects=1, prop='pageimages', piprop='name', format='json', formatversion=2)
    req = urllib.request.Request('https://en.wikipedia.org/w/api.php?' + urllib.parse.urlencode(p), headers={'User-Agent': B.UA})
    for i in range(6):
        try:
            d = json.load(urllib.request.urlopen(req, timeout=40)); break
        except Exception as e:
            print('   wait', title, e, flush=True); time.sleep(15 * (i + 1))
    else:
        return None
    pg = (d.get('query', {}).get('pages') or [{}])[0]
    if not pg.get('pageimage'):
        return None
    c = B.info(['File:' + pg['pageimage'].replace('_', ' ')])
    return next((x for x in c if B.OK.search(x['lic']) and not B.BAD.search(x['lic'])), None)


def search_lead(text, wiki='en'):
    d = wiki_get(dict(action='query', generator='search', gsrsearch=text, gsrlimit=3, prop='pageimages', piprop='name', format='json', formatversion=2), wiki)
    pages = sorted(d.get('query', {}).get('pages', []), key=lambda x: x.get('index', 99))
    for pg in pages:
        if pg.get('pageimage'):
            c = B.info(['File:' + pg['pageimage'].replace('_', ' ')])
            x = next((x for x in c if B.OK.search(x['lic']) and not B.BAD.search(x['lic'])), None)
            if x:
                return x
    return None


def get(src):
    if src.startswith('W:'):
        return lead(src[2:].strip())
    if src.startswith('?'):  # ?text or ?xx:text: lead image of the first article found in that Wikipedia (en by default)
        m = re.match(r'\?([a-z]{2}):(.*)', src)
        return search_lead(m.group(2), m.group(1)) if m else search_lead(src[1:])
    return B.pick(src)


def flat(im):
    """Transparent drawings (flags, letters) on white, not on black."""
    if im.mode in ('RGBA', 'LA', 'P'):
        im = im.convert('RGBA'); bg = Image.new('RGBA', im.size, (255, 255, 255, 255)); bg.alpha_composite(im); return bg.convert('RGB')
    return im.convert('RGB')


def build(deck):
    rows = [l.rstrip('\n').split('\t') for l in open(os.path.join(HERE, 'common', deck + '.tsv'), encoding='utf-8') if l.strip() and not l.startswith('#')]
    os.makedirs(CACHE, exist_ok=True)
    pp = os.path.join(CACHE, deck + '.json')
    picked = json.load(open(pp)) if os.path.exists(pp) else {}
    got, missing = [], []
    prefetch([src[2:].strip() for key, what, src in rows if src.startswith('W:') and (picked.get(key) or {}).get('src') != src])
    for key, what, src in rows:
        if src.strip() == '-':
            continue
        p = picked.get(key)
        if p and not p.get('white') and re.search(r'\.(svg|png|gif|tif)$', p['title'], re.I):
            p = None  # cached before transparent pictures were put on white
        if src.startswith('draw:') and (not p or p.get('src') != src):  # our own drawing of a sign, for cards about a character
            f = os.path.join(CACHE, re.sub(r'[^\w.-]', '_', key) + '.jpg')
            im = Image.new('RGB', (400, 400), (250, 246, 238)); d = ImageDraw.Draw(im)
            g = src[5:]; ft = ImageFont.truetype('/System/Library/Fonts/Supplemental/Georgia Bold.ttf', 300)
            b = d.textbbox((0, 0), g, font=ft); d.text(((400 - b[2] - b[0]) / 2, (400 - b[3] - b[1]) / 2), g, font=ft, fill=(52, 84, 140))
            im.save(f, quality=92)
            p = picked[key] = dict(title='File:own drawing ' + g, artist='Knowledge Islands', lic='CC0', src=src, file=f, white=1, thumb='')
            json.dump(picked, open(pp, 'w'), ensure_ascii=False, indent=1)
        if not p or p.get('src') != src or not os.path.exists(p.get('file', '')):
            x = get(src)
            if not x:
                missing.append(key + '  (' + src + ')'); continue
            f = os.path.join(CACHE, re.sub(r'[^\w.-]', '_', key) + '.jpg')
            for i in range(6):
                try:
                    raw = urllib.request.urlopen(urllib.request.Request(x['thumb'], headers={'User-Agent': B.UA}), timeout=60).read(); break
                except Exception as e:
                    print('   wait download', key, e, flush=True); time.sleep(15 * (i + 1))
            else:
                missing.append(key + '  (download failed, run again)'); continue
            flat(Image.open(io.BytesIO(raw))).save(f, quality=92)
            p = dict(x, file=f, src=src, white=1); picked[key] = p
            json.dump(picked, open(pp, 'w'), ensure_ascii=False, indent=1)
            time.sleep(1)
        got.append((key, what, p))
    cols = max(1, math.ceil(math.sqrt(len(got))))
    sheet = Image.new('RGB', (cols * CELL, cols * CELL), (245, 236, 220))
    S = 180; rev = Image.new('RGB', (min(len(got), 8) * S, math.ceil(len(got) / 8) * (S + 30)), 'white'); dr = ImageDraw.Draw(rev)
    fnt = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 11)
    items, credits = {}, []
    for i, (key, what, p) in enumerate(got):
        img = Image.open(p['file']).convert('RGB')
        person = bool(re.search(r'portrait|photo of', what, re.I))
        B.CELL = CELL; sq = B.square(img, person)
        sheet.paste(sq, ((i % cols) * CELL, (i // cols) * CELL))
        rev.paste(sq.resize((S, S)), ((i % 8) * S, (i // 8) * (S + 30)))
        dr.text(((i % 8) * S + 2, (i // 8) * (S + 30) + S + 1), key.split(':')[1][:28], fill='black', font=fnt)
        dr.text(((i % 8) * S + 2, (i // 8) * (S + 30) + S + 14), p['title'][5:33], fill='gray', font=fnt)
        items[key] = i
        credits.append('%d %s: %s, %s, %s' % (i, key, p['title'].replace('File:', ''), p['artist'] or 'unknown author', p['lic']))
    os.makedirs(os.path.join(ROOT, 'img', 'common'), exist_ok=True)
    sheet.save(os.path.join(ROOT, 'img', 'common', deck + '.webp'), quality=78, method=6)
    rev.save(os.path.join(CACHE, deck + '_review.jpg'), quality=85)
    open(os.path.join(HERE, 'common', 'credits_' + deck + '.md'), 'w', encoding='utf-8').write(
        '# Pictures of shared cards, deck ' + deck + ' (img/common/' + deck + '.webp)\n\n' + '\n'.join('- ' + c for c in credits) + '\n')
    print(deck, 'pictures:', len(got), 'of', len(rows), '| sheet KB:', os.path.getsize(os.path.join(ROOT, 'img', 'common', deck + '.webp')) // 1024)
    for m in missing:
        print('  missing', m)
    return {'sheet': 'img/common/' + deck + '.webp', 'cols': cols, 'items': items}


decks = sys.argv[2:] or sorted(os.path.basename(f)[:-4] for f in glob.glob(os.path.join(HERE, 'common', '*.tsv')))
jp = os.path.join(ROOT, 'data', 'common.json')
out = json.load(open(jp)) if os.path.exists(jp) else {}
for d in decks:
    out[d] = build(d)
if not os.environ.get('COMMON_NOJSON'):  # a second worker only fills the cache
    json.dump(out, open(jp, 'w'), ensure_ascii=False, indent=1)
