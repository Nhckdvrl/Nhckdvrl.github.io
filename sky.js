/* The sky at the top of every page and the sea at the bottom.
   At night the stars are the real ones over Nagoya at nine this evening, painted
   once from a small catalogue (assets/stars); point at the open sky and the
   constellation there draws itself. The footer shows the
   sea with a 24-hour scale on the horizon; the light stands at the current hour in
   Nagoya. */
(() => {
  'use strict';
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const random = (seed) => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let n = Math.imul(seed ^ seed >>> 15, 1 | seed); n ^= n + Math.imul(n ^ n >>> 7, 61 | n); return ((n ^ n >>> 14) >>> 0) / 4294967296; };
  const isDay = () => root.dataset.theme === 'day';
  const pond = () => root.dataset.season === 'spring' || root.dataset.season === 'autumn' || root.dataset.season === 'novel';      // one looks down on water then, and not up (pond.js), or into a picture (novel.js)

  /* ---------- Stars ---------- */
  // The sky over Nagoya at nine this evening: catalogue stars in their true places,
  // a Milky Way along the real galactic plane, and fainter stars to fill the gaps.
  // Every page looks in its own direction.
  const sky = document.querySelector('.sky');
  const base = new URL('.', document.currentScript?.src || location.href);
  const MARGIN = 180, RAD = Math.PI / 180, LAT = 35.18 * RAD;
  let far, near, glow, depth, lens = null, painted = 0, catalogue = null;
  const sidereal = () => {
    const now = new Date(), day = Math.floor((now.getTime() / 36e5 + 9) / 24); // calendar day in Nagoya
    const days = (day * 24 + 12) / 24 + 2440587.5 - 2451545;                  // 21:00 JST is 12:00 UT
    return ((18.697374558 + 24.06570982441908 * days + 136.9 / 15) % 24) * 15 * RAD;
  };
  const tone = (bv) => {
    const stops = [[-.3, 158, 184, 255], [0, 204, 219, 255], [.4, 247, 248, 255], [.8, 255, 241, 218], [1.2, 255, 220, 176], [1.7, 255, 196, 138]];
    let k = 0; while (k < stops.length - 2 && bv > stops[k + 1][0]) k++;
    const a = stops[k], b = stops[k + 1], t = Math.min(1, Math.max(0, (bv - a[0]) / (b[0] - a[0])));
    return `rgb(${[1, 2, 3].map((c) => Math.round(a[c] + (b[c] - a[c]) * t)).join()})`;
  };
  // Painted in portions of a few milliseconds, so that the page answers in between.
  let turn = 0;
  function paint() {
    if (!sky || isDay() || !catalogue || painted === window.innerWidth) return;
    painted = window.innerWidth;
    const mine = ++turn, work = firmament(painted, window.innerHeight + MARGIN);
    const go = () => { if (mine !== turn) return; const until = performance.now() + 6; do { if (work.next().done) return; } while (performance.now() < until); window.setTimeout(go, 0); };
    go();
  }
  function* firmament(w, h) {
    if (!far) {
      glow = document.createElement('canvas'); far = document.createElement('canvas'); near = document.createElement('div');
      glow.className = 'sky-layer sky-glow'; far.className = 'sky-layer'; near.className = 'sky-layer sky-near';
      sky.prepend(glow, far, near);
    }
    const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4.2e6 / (w * h)));
    const canvas = document.createElement('canvas');
    near.replaceChildren(canvas); near.style.height = `${h}px`;
    const [g, n] = [[far, ratio], [canvas, Math.min(ratio, 1.5, Math.sqrt(2.4e6 / (w * h)))]].map(([c, k]) => { c.width = w * k; c.height = h * k; c.style.height = `${h}px`; const x = c.getContext('2d'); x.scale(c.width / w, c.height / h); return x; });
    glow.style.height = `${h}px`;

    // Camera: azimuth and altitude at the middle of the screen, stereographic lens.
    const [az, alt] = (sky.dataset.look || '118,40').split(',').map((v) => v * RAD), f = Math.min(860, Math.max(480, w * .5));
    const F = [Math.sin(az) * Math.cos(alt), Math.cos(az) * Math.cos(alt), Math.sin(alt)];
    const R = [Math.cos(az), -Math.sin(az), 0], U = [-Math.sin(az) * Math.sin(alt), -Math.cos(az) * Math.sin(alt), Math.cos(alt)];
    const lst = sidereal(), sl = Math.sin(LAT), cl = Math.cos(LAT), cx = w / 2, cy = (h - MARGIN) * .5;
    const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const project = (ra, dec) => {
      const H = lst - ra, cd = Math.cos(dec), sd = Math.sin(dec);
      const v = [-cd * Math.sin(H), sd * cl - cd * Math.cos(H) * sl, sd * sl + cd * Math.cos(H) * cl], z = dot3(v, F);
      if (z < -.2) return null;
      const k = 2 * f / (1 + z); return [cx + k * dot3(v, R), cy - k * dot3(v, U)];
    };
    // Brightness of the Milky Way at a screen point, from galactic coordinates.
    const milky = (x, y) => {
      const X = (x - cx) / f, Y = (cy - y) / f, q = X * X + Y * Y, a = (4 - q) / (4 + q), b = 4 / (4 + q);
      const v = [0, 1, 2].map((i) => F[i] * a + (R[i] * X + U[i] * Y) * b);
      const dec = Math.asin(Math.max(-1, Math.min(1, v[2] * sl + v[1] * cl))), ra = lst - Math.atan2(-v[0], v[2] * cl - v[1] * sl) - 192.86 * RAD;
      const sg = Math.sin(27.13 * RAD), cg = Math.cos(27.13 * RAD);
      const lat = Math.asin(Math.sin(dec) * sg + Math.cos(dec) * cg * Math.cos(ra)) / RAD;
      const lon = 122.93 * RAD - Math.atan2(Math.cos(dec) * Math.sin(ra), Math.sin(dec) * cg - Math.cos(dec) * sg * Math.cos(ra));
      const wave = .5 * Math.sin(lon * 7 + lat * .21) + .3 * Math.sin(lon * 17 - lat * .34 + 1.3) + .2 * Math.sin(lon * 31 + lat * .52);
      const body = Math.exp(-((lat - 1.5 * wave) ** 2) / 150) * (.72 + .28 * Math.cos(lon)) * (.8 + .32 * wave);
      const rift = .3 * Math.exp(-((lat - 1.2 - 2.2 * Math.sin(lon * 5)) ** 2) / 16) * (.6 + .4 * Math.sin(lon * 4 + .8)); // dark lane
      return Math.max(0, body - rift);
    };
    const rng = random(4128), column = Math.min(w > 1719 ? 680 : 600, w * .46);
    // Bright stars that would stand right behind the opening words step back.
    const words = [...document.querySelectorAll('.hero h1, .hero-lead, .page-hero h1, .page-lead, .about h1, .about-big')].map((node) => node.getBoundingClientRect());
    const behind = (x, y) => words.some((r) => x > r.left - 4 && x < r.right + 4 && y > r.top + window.scrollY - 4 && y < r.bottom + window.scrollY + 4);
    // Behind the text column stars stay, but softer.
    const low = w < 700 ? .36 : .56;
    const quiet = (x) => { const d = Math.abs(x - w / 2) / column; return d > 1 ? 1 : low + (1 - low) * d * d; };
    const dot = (b, x, y, r, color, alpha) => { b.globalAlpha = Math.min(1, alpha); b.fillStyle = color; b.beginPath(); b.arc(x, y, r, 0, 6.2832); b.fill(); };

    // Soft light of the Milky Way, painted small and scaled up.
    glow.width = 220; glow.height = Math.round(220 * h / w);
    const lit = glow.getContext('2d'), image = lit.createImageData(glow.width, glow.height);
    for (let y = 0; y < glow.height; y++) { if (y % 4 === 0) yield; for (let x = 0; x < glow.width; x++) {
      const px = x / glow.width * w, m = milky(px, y / glow.height * h), i = (y * glow.width + x) * 4, warm = Math.min(1, m * .9);
      image.data[i] = 150 + 52 * warm; image.data[i + 1] = 176 + 14 * warm; image.data[i + 2] = 222 - 14 * warm;
      image.data[i + 3] = m * 62 * (.55 + .45 * quiet(px)) + rng();
    } }
    lit.putImageData(image, 0, 0);

    const area = w * h / 1e6;
    for (let i = 0; i < area * 9000; i++) {   // star dust in the band
      if (i % 256 === 0) yield;
      const x = rng() * w, y = rng() * h, m = milky(x, y);
      if (rng() > m * 1.05) continue;
      dot(g, x, y, .3 + rng() * .34, tone(rng() * 1.3 - .1), (.14 + rng() * .42) * quiet(x));
    }
    for (let i = 0; i < area * 900; i++) {    // stars too faint for the catalogue
      const x = rng() * w, y = rng() * h, u = rng();
      dot(g, x, y, .34 + u * u * .3, tone(rng() * 1.5 - .2), (.2 + u * u * .4) * quiet(x));
    }
    let twinkles = 0;
    for (let i = 0; i < catalogue.byteLength / 6; i++) {
      if (i % 256 === 0) yield;
      const o = i * 6, at = project(catalogue.getUint16(o, true) / 65535 * 2 * Math.PI, catalogue.getInt16(o + 2, true) / 32767 * Math.PI / 2);
      if (!at || at[0] < -20 || at[0] > w + 20 || at[1] < -20 || at[1] > h + 20) continue;
      const mag = catalogue.getUint8(o + 4) / 25 - 2, color = tone(catalogue.getUint8(o + 5) / 80 - .5), hushed = mag < 3.4 && behind(at[0], at[1]), q = quiet(at[0]) * (hushed ? .34 : 1);
      const r = Math.max(.62, 2.35 - mag * .33) * (w < 700 ? .82 : 1), bright = mag < 3.4, b = bright ? n : g;
      if (bright) {
        const reach = r * (mag < 1.6 ? 9 : 6), halo = n.createRadialGradient(at[0], at[1], 0, at[0], at[1], reach);
        halo.addColorStop(0, color); halo.addColorStop(.12, color); halo.addColorStop(.35, color.replace('rgb', 'rgba').replace(')', ',.22)')); halo.addColorStop(1, 'rgba(0,0,0,0)');
        n.globalAlpha = (mag < 1.6 ? .42 : .26) * q; n.fillStyle = halo; n.fillRect(at[0] - reach, at[1] - reach, reach * 2, reach * 2);
      }
      dot(b, at[0], at[1], r, color, (1.08 - mag * .085) * q);
      if (mag < 2) dot(b, at[0], at[1], r * .62, '#fff', q);
      if (mag < 3 && twinkles < 26 && !hushed) {
        twinkles++;
        const star = document.createElement('i'); star.className = 'glint';
        star.style.cssText = `left:${at[0].toFixed(1)}px;top:${at[1].toFixed(1)}px;--s:${(r / 1.5).toFixed(2)}`; star.dataset.light = q.toFixed(2);
        near.append(star);
      }
    }
    requestAnimationFrame(() => sky.classList.add('is-painted'));
    yield; lens = { project, w, h, quiet }; chart();
  }

  /* ---------- Constellations ---------- */
  // They stay hidden until the pointer rests on open sky near one; now and then one shows by itself.
  const COVERED = 'a, button, p, h1, h2, h3, li, figure, svg, header, footer, .card, .pet-dock';
  let charts = null, chartsAsked = false, figures = [], lit = null, hold = 0;
  const drift = () => { const total = root.scrollHeight - window.innerHeight; return reduced || total <= 60 ? 0 : Math.min(1, Math.max(0, window.scrollY / total)) * (MARGIN - 4); };
  function chart() {
    if (!lens || !near) return;
    if (!charts) {
      if (!chartsAsked) { chartsAsked = true; fetch(new URL('assets/stars/constellations.json', base)).then((r) => (r.ok ? r.json() : [])).then((data) => { charts = data; chart(); }).catch(() => {}); }
      return;
    }
    const { project, w, h, quiet } = lens, inside = (at) => at && at[0] > 12 && at[0] < w - 12 && at[1] > 12 && at[1] < h - 12;
    const make = (tag, attributes) => { const node = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const key in attributes) node.setAttribute(key, attributes[key]); return node; };
    const svg = make('svg', { class: 'figures', width: w, height: h });
    figures = []; lit = null;
    for (const [name, ra, dec, lines] of charts) {
      const segments = []; let seen = 0, all = 0;
      for (const line of lines) for (let i = 0, last = null; i < line.length; i += 2) {
        const at = project(line[i] * RAD, line[i + 1] * RAD);
        all++; if (inside(at)) seen++;
        if (at && last) segments.push([...last, ...at]);
        last = at;
      }
      if (seen / all < .75) continue;
      const figure = { segments, places: null, group: null, text: null, dress() {
        const group = this.group = make('g', {}), text = this.text = make('text', {});
        segments.forEach(([a, b, c, d], i) => {
          const length = Math.hypot(c - a, d - b), gap = Math.min(8, length * .22) / (length || 1), X = (c - a) * gap, Y = (d - b) * gap;
          const path = make('path', { d: `M${(a + X).toFixed(1)} ${(b + Y).toFixed(1)}L${(c - X).toFixed(1)} ${(d - Y).toFixed(1)}`, pathLength: 1 });
          path.style.cssText = `--d:${Math.min(i * 45, 900)}ms;--o:${(.68 * quiet((a + c) / 2)).toFixed(2)}`; group.append(path);
        });
        text.textContent = name.replace(/\s/g, ' ').replace('Maior', 'Major'); group.append(text); svg.append(group); void group.getBoundingClientRect();
      } };
      // The name stands where star charts put it, or beside the figure when that place is taken.
      const xs = segments.flatMap((q) => [q[0], q[2]]), ys = segments.flatMap((q) => [q[1], q[3]]);
      const l = Math.min(...xs), r = Math.max(...xs), t = Math.min(...ys), m = Math.max(...ys), x = (l + r) / 2, y = (t + m) / 2;
      figure.places = [project(ra * RAD, dec * RAD), [x, m + 28], [x, t - 18], [r + 64, y], [l - 64, y]].filter((at) => at && at[0] > 70 && at[0] < w - 70 && at[1] > 30 && at[1] < h - 20);
      figures.push(figure);
    }
    near.querySelector('.figures')?.remove(); near.append(svg);
  }
  const open = (x, y) => { const under = document.elementFromPoint(x, y); return Boolean(under) && !under.closest(COVERED); };
  // Where the creature swims, neither names nor figures that show by themselves get in its way.
  const taken = () => { const rects = [...document.querySelectorAll('.stage')].map((stage) => stage.getBoundingClientRect()); return (x, y) => rects.some((r) => ((x - r.left - r.width / 2) / (r.width * .42)) ** 2 + ((y - r.top - r.height / 2) / (r.height * .46)) ** 2 < 1); };
  function light(figure) {
    if (figure === lit) return;
    lit?.group?.classList.remove('is-lit'); lit = figure;
    if (!lit) return;
    if (!lit.group) lit.dress();
    const y = drift(), swims = taken(), place = lit.places.find((at) => [-34, 0, 34].every((dx) => open(at[0] + dx, at[1] - 5 - y) && !swims(at[0] + dx, at[1] - 5 - y)));
    lit.text.style.display = place ? '' : 'none';
    if (place) { lit.text.setAttribute('x', place[0].toFixed(1)); lit.text.setAttribute('y', place[1].toFixed(1)); }
    lit.group.classList.add('is-lit');
  }
  const distance = (x, y, [a, b, c, d]) => { const X = c - a, Y = d - b, t = Math.min(1, Math.max(0, ((x - a) * X + (y - b) * Y) / (X * X + Y * Y || 1))); return Math.hypot(x - a - X * t, y - b - Y * t); };
  function point(event) {
    if (isDay() || pond() || !figures.length) return;
    let best = null, reach = 54;
    if (!(event.target instanceof Element && event.target.closest(COVERED))) {
      const y = event.clientY + drift();
      for (const figure of figures) for (const segment of figure.segments) { const away = distance(event.clientX, y, segment) - (figure === lit ? 18 : 0); if (away < reach) { reach = away; best = figure; } }
    }
    if (!best && hold) return;                // leave one that is showing by itself alone
    window.clearTimeout(hold); hold = 0; light(best);
    if (best && event.pointerType === 'touch') hold = window.setTimeout(() => { hold = 0; light(null); }, 4200);
  }
  if (sky) {
    let queued = null;
    window.addEventListener('pointermove', (event) => { if (event.pointerType === 'touch') return; if (!queued) requestAnimationFrame(() => { const e = queued; queued = null; point(e); }); queued = event; }, { passive: true });
    window.addEventListener('pointerdown', (event) => { if (event.pointerType === 'touch' && root.dataset.season !== 'summer') point(event); }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { if (!hold) light(null); });
    // A figure whose lines are mostly free of text shows for a few seconds.
    const free = (figure) => {
      const y = drift(), swims = taken();
      const clear = figure.segments.filter(([a, b, c, d]) => open((a + c) / 2, (b + d) / 2 - y) && !swims((a + c) / 2, (b + d) / 2 - y));
      return clear.length >= figure.segments.length * .8;
    };
    const glance = () => {
      const ashore = root.dataset.season === 'summer' && root.scrollHeight - window.innerHeight - window.scrollY < 420; // fireworks have that stage
      if (!ashore && !isDay() && !document.hidden && !lit && !reduced && !root.classList.contains('is-still')) {
        const choices = figures.filter((figure) => figure.segments.length > 3 && free(figure)), figure = choices[Math.floor(Math.random() * choices.length)];
        if (figure) { light(figure); hold = window.setTimeout(() => { hold = 0; light(null); }, 6500); }
      }
      window.setTimeout(glance, 15000 + Math.random() * 9000);
    };
    window.setTimeout(glance, 4200);
  }
  // The catalogue is only needed at night.
  let asked = false;
  function stars() {
    if (!sky || isDay() || pond()) return;
    if (catalogue) { paint(); return; }
    if (asked) return;
    asked = true;
    const done = (buffer) => { catalogue = new DataView(buffer); paint(); descend(); };
    fetch(new URL('assets/stars/stars.bin', base)).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status)))).then(done).catch(() => done(new ArrayBuffer(0)));
  }
  // The brightest stars twinkle, a few at a time: one after another glows up for some seconds.
  if (sky && !reduced) window.setInterval(() => {
    if (isDay() || !near || document.hidden || root.classList.contains('is-still')) return;
    const stars = near.querySelectorAll('.glint'), star = stars[Math.floor(Math.random() * stars.length)];
    if (star && star.animate && !star.getAnimations().length) star.animate([{ opacity: 0 }, { opacity: Number(star.dataset.light) }, { opacity: 0 }], { duration: 3600 + Math.random() * 2600, easing: 'ease-in-out' });
  }, 560);
  // Now and then a meteor.
  if (sky && !reduced) {
    const meteor = document.createElement('i'); meteor.className = 'meteor'; sky.append(meteor);
    const fall = () => {
      if (!isDay() && !pond() && !document.hidden && !root.classList.contains('is-still')) {
        meteor.style.cssText = `left:${15 + Math.random() * 75}%;top:${4 + Math.random() * 34}%;--a:${(148 + Math.random() * 22).toFixed(0)}deg`;
        meteor.classList.remove('is-falling'); void meteor.offsetWidth; meteor.classList.add('is-falling');
      }
      window.setTimeout(fall, 11000 + Math.random() * 16000);
    };
    window.setTimeout(fall, 5200);
  }

  /* ---------- Descent: the page moves from open sky to deep water ---------- */
  if (sky) { depth = document.createElement('div'); depth.className = 'sky-depth'; sky.append(depth); }
  let ticking = false;
  const descend = () => {
    ticking = false;
    const total = root.scrollHeight - window.innerHeight, p = total > 60 ? Math.min(1, Math.max(0, window.scrollY / total)) : 0;
    if (depth) depth.style.opacity = p.toFixed(3);
    if (far && !reduced) { far.style.transform = glow.style.transform = `translate3d(0,${(-p * 70).toFixed(1)}px,0)`; near.style.transform = `translate3d(0,${(-p * (MARGIN - 4)).toFixed(1)}px,0)`; }
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(descend); } }, { passive: true });

  /* ---------- The sea ---------- */
  const footer = document.querySelector('.footer');
  let sea, g2, sw = 0, span = 1120, visible = false, raf = 0, last = 0, clock = 8;
  const SEA = 250, LINE = 78;
  const nagoya = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tokyo', hour: 'numeric', minute: 'numeric', hour12: false });
  const hour = () => {
    const parts = Object.fromEntries(nagoya.formatToParts(new Date()).map((part) => [part.type, part.value]));
    return (Number(parts.hour) % 24) + Number(parts.minute) / 60;
  };
  function size() {
    if (!sea) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    sw = sea.clientWidth || window.innerWidth;
    span = footer.clientWidth || 1120;        // the scale is as wide as the text above it
    sea.width = sw * ratio; sea.height = SEA * ratio; g2.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  function drawSea() {
    const day = isDay(), frozen = root.dataset.season !== 'plain', g = g2, wrap = Math.min(sw - 40, span), left = (sw - wrap) / 2;
    const ink = day ? '33,70,99' : '176,206,232', light = day ? '43,90,125' : '242,214,164';
    const mx = left + wrap * hour() / 24;
    g.clearRect(0, 0, sw, SEA);
    // Glow above and on the horizon
    const halo = g.createRadialGradient(mx, LINE - 9, 0, mx, LINE - 9, 66);
    halo.addColorStop(0, `rgba(${light},${day ? .16 : .3})`); halo.addColorStop(.3, `rgba(${light},${day ? .06 : .1})`); halo.addColorStop(1, `rgba(${light},0)`);
    g.fillStyle = halo; g.fillRect(mx - 66, 0, 132, LINE + 60);
    // 24-hour scale: a tick every 15 minutes
    g.lineWidth = 1;
    for (let i = 0; i <= 96; i++) {
      const x = Math.round(left + wrap * i / 96) + .5, major = i % 24 === 0, hourly = i % 4 === 0;
      const close = Math.max(0, 1 - Math.abs(x - mx) / 90);
      g.strokeStyle = `rgba(${ink},${(major ? .62 : hourly ? .34 : .17) + close * .3})`;
      g.beginPath(); g.moveTo(x, LINE); g.lineTo(x, LINE - (major ? 11 : hourly ? 7 : 4)); g.stroke();
    }
    g.fillStyle = `rgba(${ink},.72)`; g.font = '500 10.5px "Hanken Grotesk", sans-serif'; g.textAlign = 'center';
    for (let i = 0; i <= 4; i++) {
      const x = left + wrap * i / 4;
      if (Math.abs(x - mx) > 26) g.fillText(String(i * 6).padStart(2, '0'), Math.min(sw - 14, Math.max(14, x)), LINE - 20);
    }
    const line = g.createLinearGradient(0, 0, sw, 0);
    line.addColorStop(0, `rgba(${ink},0)`); line.addColorStop(.18, `rgba(${ink},.42)`); line.addColorStop(.82, `rgba(${ink},.42)`); line.addColorStop(1, `rgba(${ink},0)`);
    g.strokeStyle = line; g.beginPath(); g.moveTo(0, LINE + .5); g.lineTo(sw, LINE + .5); g.stroke();
    // Waves, wider apart as they come closer; broken light under the marker. The seasons bring their own water.
    const step = 6;
    for (let i = 1; i < 17 && !frozen; i++) {
      const base = LINE + 3.2 * Math.pow(i, 1.42), amp = .5 + i * .24, k = .021 / (1 + i * .1), fade = 1 - i / 18;
      const lift = (x) => base + amp * (Math.sin(x * k + clock * .5 + i * 1.7) + .6 * Math.sin(x * k * 2.3 - clock * .36 + i * 3.1) + .35 * Math.sin(x * k * 5.1 + clock * .8 + i));
      const tone = g.createLinearGradient(0, 0, sw, 0), a = (day ? .3 : .24) * fade;
      tone.addColorStop(0, `rgba(${ink},0)`); tone.addColorStop(.3, `rgba(${ink},${a})`); tone.addColorStop(.7, `rgba(${ink},${a})`); tone.addColorStop(1, `rgba(${ink},0)`);
      g.strokeStyle = tone; g.lineWidth = .8; g.beginPath();
      for (let x = 0; x <= sw + step; x += step) x ? g.lineTo(x, lift(x)) : g.moveTo(x, lift(x));
      g.stroke();
      const reach = 12 + i * 6.4; g.lineWidth = 1.1;
      for (let x = mx - reach; x < mx + reach; x += 5) {
        const shine = Math.sin(x * .13 + i * 2.6 + clock * 1.1) + Math.sin(x * .071 - clock * .8 + i * 4.4), edge = 1 - Math.abs(x - mx) / reach;
        if (shine < .35) continue;
        g.strokeStyle = `rgba(${light},${Math.min(.95, shine * .55) * edge * (.45 + fade * .6)})`;
        g.beginPath(); g.moveTo(x, lift(x)); g.lineTo(x + 5, lift(x + 5)); g.stroke();
      }
    }
    // Stars near the horizon leave short glints on the water.
    if (!day && !frozen) for (let i = 0; i < 46; i++) {
      const x = ((i * 0.6180339 + .13) % 1) * sw, k = (i * 0.3819 + .2) % 1, y = LINE + 8 + k * k * 120, a = .5 + .5 * Math.sin(clock * (.7 + k) + i * 2.4);
      g.strokeStyle = `rgba(206,226,250,${(a * a * .5 * (1 - k * .7)).toFixed(3)})`; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3 + k * 7, y); g.stroke();
    }
    // The light itself
    g.beginPath(); g.arc(mx, LINE - 9, 4.6, 0, 6.2832);
    if (day) { g.fillStyle = '#f7f9fa'; g.fill(); g.lineWidth = 1.4; g.strokeStyle = 'rgb(43,90,125)'; g.stroke(); }
    else { g.shadowColor = 'rgba(242,214,164,.9)'; g.shadowBlur = 16; g.fillStyle = '#fbeed4'; g.fill(); g.shadowBlur = 0; }
  }
  const still = () => reduced || root.classList.contains('is-still');
  function roll(now) {
    raf = 0;
    if (!visible || document.hidden) return;
    if (now - last > 40) { clock += Math.min(.1, (now - last) / 1000); last = now; drawSea(); }
    if (!still() && root.dataset.season === 'plain') raf = requestAnimationFrame(roll);      // with a scene in front, only the hours are drawn here
  }
  const wake = () => { if (!raf && visible) raf = requestAnimationFrame(roll); };
  if (footer) {
    const holder = document.createElement('div');
    holder.className = 'sea'; holder.setAttribute('aria-hidden', 'true');
    sea = document.createElement('canvas'); holder.append(sea);
    if (root.dataset.season === 'winter' || pond() && root.dataset.season !== 'novel') {      // the goldfish is under the ice, or under what floats there
      const den = document.createElement('div'); den.className = 'stage ice-stage'; den.dataset.stage = 'goldfish'; den.dataset.fit = '1.02'; den.dataset.turn = '.5'; den.dataset.pull = '90'; holder.append(den);
    }
    g2 = sea.getContext('2d');
    footer.before(holder);
    size(); drawSea();
    document.fonts?.ready.then(drawSea);
    if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); }).observe(holder);
    window.setInterval(() => { if (visible && (still() || root.dataset.season !== 'plain')) drawSea(); }, 60000);
  }

  stars(); descend();
  let resizing = 0;
  window.addEventListener('resize', () => { window.clearTimeout(resizing); resizing = window.setTimeout(() => { stars(); size(); if (sea) drawSea(); descend(); }, 160); }, { passive: true });
  document.addEventListener('visibilitychange', wake);
  new MutationObserver(() => { stars(); if (sea) drawSea(); wake(); }).observe(root, { attributes: true, attributeFilter: ['data-theme', 'class'] });
})();
