# Star catalogue

`stars.bin` holds the 5,044 stars down to magnitude 6 from `stars.6.json` in
[d3-celestial](https://github.com/ofrohn/d3-celestial) 0.7.35 (Olaf Frohn, BSD
3-Clause, see `LICENSE.txt`), packed for `sky.js`. Six bytes per star, brightest
first, little endian: right ascension (uint16, 0 to 360 degrees), declination
(int16, -90 to 90 degrees), magnitude (uint8, `(m + 2) * 25`) and B-V colour
index (uint8, `(bv + 0.5) * 80`).
