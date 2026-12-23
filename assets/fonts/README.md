# Self-hosted fonts

All families are licensed under the SIL Open Font License 1.1 (see the matching
`LICENSE-*.txt`).

Latin, from the Fontsource files via jsDelivr, trimmed with fontTools to Latin, Latin-1
and common punctuation:

- `newsreader-latin-opsz-normal.woff2`: Newsreader (Production Type), weights 300 to 500, optical sizes 16 to 72. Headings and running text.
- `newsreader-latin-opsz-italic.woff2`: its italic, one weight, optical sizes 16 to 36. Paper titles and captions.
- `hanken-grotesk-latin-wght-normal.woff2`: Hanken Grotesk (Hanken Design Co.), weights 400 to 600. Navigation, buttons and labels.

From Google Fonts, cut down to single characters with the `text=` parameter of its CSS API:

- `song-sc-few.woff2`: Noto Serif SC, only the Chinese characters that appear in titles. A new Chinese title may need new characters; until they are added it falls back to the reader's own Song typeface.
- `arrows.woff2`: six arrows from Inter (Rasmus Andersson), so they look the same on every device.
