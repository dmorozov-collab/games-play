#!/usr/bin/env python3
"""Builds the real pictures of local cards of a content set from Wikimedia Commons.

Sets: us (default, English set: tools/real_us.tsv -> img/cards_us.webp, data/en/real.json),
es, pt, de, ja, ko (tools/real_<set>.tsv -> img/cards_<set>.webp, data/<set>/real.json). Pass the set as the first argument.

Reads tools/real_us.tsv (cell, card key, what to show, Commons search). For every row it searches Commons files,
takes the first image whose licence is public domain, CC0, CC BY or CC BY-SA, crops it to a square and puts it into
its cell of img/cards_us.webp (cells of 256 px, 12 columns, more when the set has over 144 rows). Then it writes data/en/real.json (only the cells that got a
picture) and tools/real_us_credits.md (file, author, licence of every picture, for CREDITS.md).

A row can name the exact Commons file instead of a search: put "File:Name.jpg" in the search column.
Picked files are cached in tools/.real_us/ (not committed): run again after changing rows, only new rows download.
Review the result: open tools/.real_us/contact.jpg and replace any wrong picture with an exact File: name.

Usage: pip install pillow && python3 islands/tools/build_real_us.py [us|es|pt|de|ja|ko]
"""
import json, math, os, re, sys, io, time, urllib.parse, urllib.request
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..')
SET = sys.argv[1] if len(sys.argv) > 1 else 'us'
LANGDIR = 'en' if SET == 'us' else SET
CACHE = os.path.join(HERE, '.real_' + SET)
COLS, CELL = 12, 256
UA = 'KnowledgeIslandsQuiz/1.0 (educational quiz build script)'
API = 'https://commons.wikimedia.org/w/api.php'
OK = re.compile(r'^(public domain|no restrictions|pd\b|pd-|cc0|cc[ -]by(-sa)?[ -]?\d|cc[ -]by(-sa)?$)', re.I)
BAD = re.compile(r'(non-?commercial|\bnc\b|\bnd\b|fair use|logo|trademark)', re.I)


def api(**p):
    p.update(format='json', formatversion=2)
    req = urllib.request.Request(API + '?' + urllib.parse.urlencode(p), headers={'User-Agent': UA})
    for i in range(6):
        try:
            d = json.load(urllib.request.urlopen(req, timeout=40))
            if 'error' in d:  # e.g. cirrussearch-too-busy-error: wait and retry
                raise RuntimeError(d['error'].get('code', 'api error'))
            return d
        except Exception as e:  # rate limit, busy search or network hiccup
            time.sleep((30 if '429' in str(e) else 5) * (i + 1)); err = e
    raise err


def info(titles):
    if not titles:
        return []
    d = api(action='query', titles='|'.join(titles), prop='imageinfo', iiprop='url|extmetadata|mime', iiurlwidth=640)
    out = []
    for pg in d.get('query', {}).get('pages', []):
        ii = (pg.get('imageinfo') or [None])[0]
        if not ii or not ii.get('mime', '').startswith('image/'):
            continue
        m = ii.get('extmetadata', {})
        lic = re.sub('<[^>]+>', '', (m.get('LicenseShortName') or {}).get('value', '')).strip()
        artist = re.sub('<[^>]+>', '', (m.get('Artist') or {}).get('value', '')).strip()
        out.append({'title': pg['title'], 'lic': lic, 'artist': artist[:120], 'thumb': ii.get('thumburl') or ii['url'], 'page': ii.get('descriptionurl', '')})
    order = {t: i for i, t in enumerate(titles)}
    return sorted(out, key=lambda x: order.get(x['title'], 99))


def wiki_images(search):
    """Lead images (hosted on Commons) of the top English Wikipedia search results; local non-free files drop out in info()."""
    p = dict(action='query', generator='search', gsrsearch=search, gsrlimit=4, prop='pageimages', piprop='name', format='json', formatversion=2)
    req = urllib.request.Request('https://en.wikipedia.org/w/api.php?' + urllib.parse.urlencode(p), headers={'User-Agent': UA})
    for i in range(6):
        try:
            d = json.load(urllib.request.urlopen(req, timeout=40)); break
        except Exception:  # 429 Too Many Requests: back off
            time.sleep(15 * (i + 1))
    else:
        return []
    pages = sorted(d.get('query', {}).get('pages', []), key=lambda x: x.get('index', 99))
    return ['File:' + x['pageimage'].replace('_', ' ') for x in pages if x.get('pageimage')]


def pick(search):
    if search.startswith('File:'):
        c = info([search])
    else:
        try:
            d = api(action='query', list='search', srsearch=search + ' filetype:bitmap', srnamespace=6, srlimit=15)
            c = info([x['title'] for x in d['query']['search']]) if d['query']['search'] else []
        except Exception:  # Commons search busy: take the lead images of the top English Wikipedia articles
            c = info(wiki_images(search)) or []
    for x in c:
        if OK.search(x['lic']) and not BAD.search(x['lic']):
            return x
    return None


def square(img, portrait_bias):
    w, h = img.size
    s = min(w, h)
    x = (w - s) // 2
    y = 0 if (portrait_bias and h > w) else (h - s) // 2  # people: keep the head
    if portrait_bias and h > w:
        y = min(int(h * 0.05), h - s)
    return img.crop((x, y, x + s, y + s)).resize((CELL, CELL), Image.LANCZOS)


def main():
    os.makedirs(CACHE, exist_ok=True)
    rows = [l.rstrip('\n').split('\t') for l in open(os.path.join(HERE, 'real_' + SET + '.tsv'), encoding='utf-8') if l.strip() and not l.startswith('#')]
    picked_path = os.path.join(CACHE, 'picked.json')
    picked = json.load(open(picked_path)) if os.path.exists(picked_path) else {}
    n = max(int(r[0]) for r in rows) + 1
    cols = max(COLS, math.ceil(math.sqrt(n)))
    sheet = Image.new('RGB', (cols * CELL, cols * CELL), (245, 236, 220))  # square: app.js scales by cols both ways
    items, credits, missing = {}, [], []
    for cell, key, what, search in rows:
        cell = int(cell)
        p = picked.get(key)
        if not p or p.get('search') != search:
            x = pick(search)
            if not x:
                missing.append(key + '  (' + search + ')'); continue
            f = os.path.join(CACHE, re.sub(r'[^\w.-]', '_', key) + '.jpg')
            req = urllib.request.Request(x['thumb'], headers={'User-Agent': UA})
            for i in range(6):
                try:
                    raw = urllib.request.urlopen(req, timeout=60).read(); break
                except Exception:  # 429 from upload.wikimedia.org: back off
                    time.sleep(15 * (i + 1))
            else:
                missing.append(key + '  (download failed, run again)'); continue
            Image.open(io.BytesIO(raw)).convert('RGB').save(f, quality=92)
            p = dict(x, file=f, search=search); picked[key] = p
            json.dump(picked, open(picked_path, 'w'), ensure_ascii=False, indent=1)
            time.sleep(1.5)
        img = Image.open(p['file']).convert('RGB')
        person = bool(re.search(r'photo of|portrait|daguerreotype|publicity', what, re.I))
        sheet.paste(square(img, person), ((cell % cols) * CELL, (cell // cols) * CELL))
        items[key] = cell
        credits.append('%d %s: %s, %s, %s' % (cell, key, p['title'].replace('File:', ''), p['artist'] or 'unknown author', p['lic']))
    os.makedirs(os.path.join(ROOT, 'img'), exist_ok=True)
    sheet.save(os.path.join(ROOT, 'img', 'cards_' + SET + '.webp'), quality=82, method=6)
    sheet.resize((sheet.width // 3, sheet.height // 3)).save(os.path.join(CACHE, 'contact.jpg'), quality=85)
    json.dump({'sheet': 'img/cards_' + SET + '.webp', 'cols': cols, 'items': items}, open(os.path.join(ROOT, 'data', LANGDIR, 'real.json'), 'w'), ensure_ascii=False, indent=1)
    open(os.path.join(HERE, 'real_' + SET + '_credits.md'), 'w', encoding='utf-8').write(
        '# Real pictures of local cards (set ' + SET + '), sheet img/cards_' + SET + '.webp, Wikimedia Commons\n\n' + '\n'.join('- ' + c for c in credits) + '\n')
    print('pictures: %d of %d' % (len(items), len(rows)))
    if missing:
        print('no free picture found (card keeps its emoji, or set an exact File: name):')
        for m in missing:
            print(' -', m)


if __name__ == '__main__':
    main()
