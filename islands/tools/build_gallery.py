#!/usr/bin/env python3
"""Builds the picture sheets of the newer Gallery paintings (data/gallery.json entries with "n":1) from Wikimedia Commons.

Reads tools/real_gallery.tsv (painting id, Commons search or an exact "File:Name.jpg"). The cell of a painting is its place among
the "n":1 entries: 36 on img/gal_c.webp, the rest on img/gal_d.webp (6 x 6 cells). The whole painting fits into the cell.
Only public domain and CC0 files are taken. Files, authors and licences go to tools/real_gallery_credits.md.
Review tools/.real_gallery/contact_c.jpg and contact_d.jpg; if a picture is wrong or a detail, set an exact File: name and run again.

Usage: pip install pillow && python3 islands/tools/build_gallery.py
"""
import io, json, os, re, sys, time, urllib.request
from PIL import Image
import build_real_us as B

FREE = re.compile(r'^(public domain|no restrictions|pd\b|pd-|cc0)', re.I)
CACHE = os.path.join(B.HERE, '.real_gallery')
CELL, BG = 320, (58, 47, 40)


def pick(search):
    if search.startswith('File:'):
        c = B.info([search])
    else:
        try:
            found = B.api(action='query', list='search', srsearch=search + ' filetype:bitmap', srnamespace=6, srlimit=15)['query']['search']
            c = B.info([x['title'] for x in found])
        except Exception:  # Commons search busy: the lead image of the painting's English Wikipedia article
            c = B.info(B.wiki_images(search))
    return next((x for x in c if FREE.search(x['lic'])), None)


def main():
    os.makedirs(CACHE, exist_ok=True)
    rows = dict(l.rstrip('\n').split('\t') for l in open(os.path.join(B.HERE, 'real_gallery.tsv'), encoding='utf-8') if l.strip())
    ids = [p['id'] for p in json.load(open(os.path.join(B.ROOT, 'data', 'gallery.json'), encoding='utf-8'))['paintings'] if p.get('n')]
    path = os.path.join(CACHE, 'picked.json')
    picked = json.load(open(path)) if os.path.exists(path) else {}
    sheets, credits, missing = {}, [], []
    for i, pid in enumerate(ids):
        p = picked.get(pid)
        if not p or p['search'] != rows[pid]:
            x = pick(rows[pid])
            if not x:
                missing.append(pid); continue
            req = urllib.request.Request(x['thumb'], headers={'User-Agent': B.UA})
            for t in range(6):
                try:
                    raw = urllib.request.urlopen(req, timeout=60).read(); break
                except Exception:
                    time.sleep(15 * (t + 1))
            else:
                missing.append(pid); continue
            f = os.path.join(CACHE, pid + '.jpg')
            Image.open(io.BytesIO(raw)).convert('RGB').save(f, quality=93)
            p = picked[pid] = dict(x, file=f, search=rows[pid])
            json.dump(picked, open(path, 'w'), ensure_ascii=False, indent=1)
            time.sleep(1.5)
        img = Image.open(p['file'])
        k = CELL / max(img.size)
        img = img.resize((round(img.width * k), round(img.height * k)), Image.LANCZOS)
        sheet = sheets.setdefault('cd'[i // 36], Image.new('RGB', (6 * CELL, 6 * CELL), BG))
        x, y = i % 36 % 6 * CELL, i % 36 // 6 * CELL
        sheet.paste(img, (x + (CELL - img.width) // 2, y + (CELL - img.height) // 2))
        credits.append('- %s: %s, %s, %s' % (pid, p['title'].replace('File:', ''), p['artist'] or 'unknown author', p['lic']))
    for s, sheet in sheets.items():
        sheet.save(os.path.join(B.ROOT, 'img', 'gal_' + s + '.webp'), quality=84, method=6)
        sheet.resize((1200, 1200)).save(os.path.join(CACHE, 'contact_' + s + '.jpg'), quality=85)
    open(os.path.join(B.HERE, 'real_gallery_credits.md'), 'w', encoding='utf-8').write('# Gallery sheets gal_c and gal_d, Wikimedia Commons\n\n' + '\n'.join(credits) + '\n')
    print('pictures: %d of %d' % (len(credits), len(ids)))
    if missing:
        sys.exit('no picture (set an exact File: name in real_gallery.tsv or run again): ' + ', '.join(missing))


if __name__ == '__main__':
    main()
