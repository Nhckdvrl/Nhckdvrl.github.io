"""Rebuild the Chinese web fonts (and the handful of arrows). Run this after editing Chinese
text on the site:

    pip install fonttools brotli
    python3 assets/fonts/subset-zh.py

It collects the characters each typeface has to show, asks Google Fonts for exactly those
characters of Noto Serif SC and Noto Sans SC, and trims the range of weights. A character
that is missing from a file falls back to the reader's system font, so nothing breaks if
this step is forgotten; it only looks uneven.
"""
import io
import json
import re
import urllib.parse
import urllib.request
from html.parser import HTMLParser
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

HERE = Path(__file__).resolve().parent
SITE = HERE.parent.parent
ARTICLES = [SITE / 'blog/how-models-read-latent-messages.html']
PAGES = [*SITE.glob('*.html'), SITE / 'blog/index.html', *ARTICLES]
# Elements set in the Hei face; everything else is Song. Keep in step with site.css.
HEI = {'nav', 'pill', 'badge', 'badges', 'tags', 'hero-links', 'fact', 'blog-meta', 'footer', 'exp-date',
       'copy-bib', 'year', 'skip-link', 'back-link', 'latent-article'}
VOID = {'br', 'img', 'meta', 'link', 'path', 'circle', 'rect', 'line', 'input', 'hr', 'source', 'ellipse', 'polyline', 'polygon'}
UA = {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36'}


def chinese(text):
    return {c for c in text if ord(c) > 0x2E7F or c in '“”‘’—…·'}


class Reader(HTMLParser):
    def __init__(self, article):
        super().__init__()
        self.stack, self.article = [], article
        self.song, self.hei, self.body, self.english = set(), set(), set(), set()

    def handle_starttag(self, tag, attrs):
        if tag not in VOID:
            a = dict(attrs)
            self.stack.append((tag, {tag, *(a.get('class') or '').split()}, a))

    def handle_endtag(self, tag):
        while self.stack and self.stack.pop()[0] != tag:
            pass

    def handle_data(self, data):
        chars = chinese(data)
        if not chars or any(t in ('script', 'style', 'title') for t, _, _ in self.stack):
            return
        names = set().union(*(n for _, n, _ in self.stack)) if self.stack else set()
        heading = bool(names & {'h1', 'h2', 'h3'})
        if self.article and 'latent-article' in names:
            (self.song if heading else self.body).update(chars)
        elif names & HEI and not heading or ('blog-row' in names and 'p' in names):
            self.hei.update(chars)
        else:
            self.song.update(chars)
            if 'zh' not in names:       # also shows in the English edition
                self.english.update(chars)


def fetch(family, chars, weights, out):
    query = urllib.parse.urlencode({'family': f'{family}:wght@{weights[0]}..{weights[1]}', 'text': ''.join(sorted(chars))})
    get = lambda url: urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()
    url = re.search(r"url\((https:[^)]+)\) format\('woff2'\)", get('https://fonts.googleapis.com/css2?' + query).decode()).group(1)
    font = TTFont(io.BytesIO(get(url)))
    missing = [c for c in sorted(chars) if ord(c) not in font.getBestCmap()]
    font = instancer.instantiateVariableFont(font, {'wght': (weights[0], 400, weights[1])})
    font.flavor = 'woff2'
    font.save(HERE / out)
    print(f'{out}: {len(chars)} characters, {(HERE / out).stat().st_size // 1024} KB' + (f', missing {"".join(missing)}' if missing else ''))


song, hei, body, english = set(), set(), set(), set()
for page in PAGES:
    reader = Reader(page in ARTICLES)
    reader.feed(page.read_text())
    song |= reader.song; hei |= reader.hei; body |= reader.body; english |= reader.english
song |= chinese(''.join(row[1] for row in json.loads((SITE / 'assets/stars/constellations.json').read_text())))
hei |= chinese('已复制请手动复制')                       # written by script.js
marks = set('，。、；：？！（）《》“”‘’—…·')
if __name__ == '__main__':
    fetch('Noto Serif SC', song | marks, (300, 600), 'song-sc.woff2')
    fetch('Noto Sans SC', hei | marks, (400, 600), 'hei-sc.woff2')
    fetch('Noto Sans SC', body - hei - marks, (400, 600), 'hei-sc-article.woff2')
    fetch('Noto Serif SC', english | set('，。？'), (300, 600), 'song-sc-few.woff2')
    fetch('Inter', set('←↑→↓↗↩'), (400, 600), 'arrows.woff2')
