# Snow crystals

`crystals.webp` holds eight snow crystals (4 by 2, 128 px each, white with the shape in the
alpha channel). They were grown for this site with the cellular model in C. A. Reiter,
"A local cellular model for snow crystal growth", Chaos, Solitons & Fractals 23 (2005),
with a different vapour level and growth rate for each, and are used by `winter.js`.

The large crystal that lands on a resting pointer is not one of these eight. `winter.js` grows
it in the visitor's browser with the same model while the page is idle, with vapour that
changes on the way down, so no two are alike.
