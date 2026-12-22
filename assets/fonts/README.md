# Self-hosted fonts

All families are licensed under the SIL Open Font License 1.1 (see the matching
`LICENSE-*.txt`).

Latin, from the Fontsource files via jsDelivr, trimmed with fontTools to Latin, Latin-1
and common punctuation:

- `newsreader-latin-opsz-normal.woff2`: Newsreader (Production Type), weights 300 to 500, optical sizes 16 to 72. Headings and running text.
- `newsreader-latin-opsz-italic.woff2`: its italic, one weight, optical sizes 16 to 36. Paper titles and captions.
- `hanken-grotesk-latin-wght-normal.woff2`: Hanken Grotesk (Hanken Design Co.), weights 400 to 600. Navigation, buttons and labels.

Chinese, from Google Fonts, cut down to the characters this site uses. After editing any
Chinese text, run `python3 assets/fonts/subset-zh.py` to rebuild them:

- `song-sc.woff2`: Noto Serif SC, weights 300 to 600. Headings and running text of the Chinese edition.
- `song-sc-few.woff2`: the few characters of it that also show in the English edition.
- `hei-sc.woff2`: Noto Sans SC, weights 400 to 600. Navigation, buttons and labels.
- `hei-sc-article.woff2`: the further characters the long article needs.
- `arrows.woff2`: six arrows from Inter (Rasmus Andersson), so they look the same on every device.
