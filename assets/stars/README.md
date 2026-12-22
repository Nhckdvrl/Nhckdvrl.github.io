# Star catalogue

Both files are packed for `sky.js` from [d3-celestial](https://github.com/ofrohn/d3-celestial)
0.7.35 (Olaf Frohn, BSD 3-Clause, see `LICENSE.txt`).

- `stars.bin`: the 5,044 stars down to magnitude 6. Six bytes per star, brightest
  first, little endian: right ascension (uint16, 0 to 360 degrees), declination
  (int16, -90 to 90 degrees), magnitude (uint8, `(m + 2) * 25`) and B-V colour
  index (uint8, `(bv + 0.5) * 80`).
- `constellations.json`: the larger constellations as `[Latin name, Chinese name, ra, dec, lines]`,
  where `ra` and `dec` place the name and every line is a flat list of
  `ra, dec` pairs in degrees.
