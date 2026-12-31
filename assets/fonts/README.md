# Self-hosted fonts

All families are licensed under the SIL Open Font License 1.1 (see the matching
`LICENSE-*.txt`).

Latin, from the Fontsource files via jsDelivr, trimmed with fontTools. Each face is split in
two by `unicode-range` in `site.css`: `-core` has what English text needs (ASCII and common
punctuation), `-rest` the accented letters and rarer signs of Latin-1, which the browser only
fetches for a page that uses them. Hints are dropped and the outlines' variation data is
rounded to well under a tenth of a pixel at the largest size.

- `newsreader-core.woff2`, `newsreader-rest.woff2`: Newsreader (Production Type), weights 300 to 500, optical sizes 16 to 72. Headings and running text.
- `newsreader-italic-core.woff2`, `newsreader-italic-rest.woff2`: its italic, one weight, optical sizes 16 to 36. Paper titles and captions.
- `hanken-grotesk-core.woff2`, `hanken-grotesk-rest.woff2`: Hanken Grotesk (Hanken Design Co.), weights 400 to 600. Navigation, buttons and labels.

From Google Fonts, cut down to single characters with the `text=` parameter of its CSS API:

- `song-sc-few.woff2`: Noto Serif SC, only the Chinese characters that appear in titles. A new Chinese title may need new characters; until they are added it falls back to the reader's own Song typeface.
- `arrows.woff2`: six arrows from Inter (Rasmus Andersson), so they look the same on every device.

- `dotgothic16-latin.woff2`: DotGothic16 (Fontworks), Latin only, as packaged by Fontsource. Every letter of the theme "2000", always at whole multiples of 16 dots; no other theme loads it.
