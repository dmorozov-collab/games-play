#!/usr/bin/env python3
"""Real pictures for the shared cards that had only an emoji, in every content set (ru, en, es, pt, de, ja, ko).

Reads tools/common/<deck>.tsv (card key, what to show, source) for every deck given (all decks when none) and builds
img/common/<deck>.webp (cells of 200 px, square sheet) and data/common.json ({ deck: { sheet, cols, items: { 'deck:id': cell } } }).
app.js uses a common picture only for a card that would otherwise show its emoji.

Source column:
  File:Name.jpg      that Commons file
  W:Article title    the lead image of that English Wikipedia article (only if the file is on Commons and free)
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
CACHE = os.path.join(HERE, '.common')


def lead(title):
    p = dict(action='query', titles=title, redirects=1, prop='pageimages', piprop='name', format='json', formatversion=2)
    req = urllib.request.Request('https://en.wikipedia.org/w/api.php?' + urllib.parse.urlencode(p), headers={'User-Agent': B.UA})
    for i in range(6):
        try:
            d = json.load(urllib.request.urlopen(req, timeout=40)); break
        except Exception:
            time.sleep(15 * (i + 1))
    else:
        return None
    pg = (d.get('query', {}).get('pages') or [{}])[0]
    if not pg.get('pageimage'):
        return None
    c = B.info(['File:' + pg['pageimage'].replace('_', ' ')])
    return next((x for x in c if B.OK.search(x['lic']) and not B.BAD.search(x['lic'])), None)


def get(src):
    if src.startswith('W:'):
        return lead(src[2:].strip())
    return B.pick(src)


def build(deck):
    rows = [l.rstrip('\n').split('\t') for l in open(os.path.join(HERE, 'common', deck + '.tsv'), encoding='utf-8') if l.strip() and not l.startswith('#')]
    os.makedirs(CACHE, exist_ok=True)
    pp = os.path.join(CACHE, deck + '.json')
    picked = json.load(open(pp)) if os.path.exists(pp) else {}
    got, missing = [], []
    for key, what, src in rows:
        if src.strip() == '-':
            continue
        p = picked.get(key)
        if not p or p.get('src') != src or not os.path.exists(p.get('file', '')):
            x = get(src)
            if not x:
                missing.append(key + '  (' + src + ')'); continue
            f = os.path.join(CACHE, re.sub(r'[^\w.-]', '_', key) + '.jpg')
            for i in range(6):
                try:
                    raw = urllib.request.urlopen(urllib.request.Request(x['thumb'], headers={'User-Agent': B.UA}), timeout=60).read(); break
                except Exception:
                    time.sleep(15 * (i + 1))
            else:
                missing.append(key + '  (download failed, run again)'); continue
            Image.open(io.BytesIO(raw)).convert('RGB').save(f, quality=92)
            p = dict(x, file=f, src=src); picked[key] = p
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
json.dump(out, open(jp, 'w'), ensure_ascii=False, indent=1)
