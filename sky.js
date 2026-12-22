/* The sky at the top of every page and the sea at the bottom.
   Stars are painted once: many faint ones, few bright ones, colours from cool to
   warm, and a soft Milky Way. The text column is kept quiet. The footer shows the
   sea with a 24-hour scale on the horizon; the light stands at the current hour in
   Nagoya. No libraries, images or requests. */
(() => {
  'use strict';
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const random = (seed) => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let n = Math.imul(seed ^ seed >>> 15, 1 | seed); n ^= n + Math.imul(n ^ n >>> 7, 61 | n); return ((n ^ n >>> 14) >>> 0) / 4294967296; };
  const isDay = () => root.dataset.theme === 'day';

  /* ---------- Stars ---------- */
  const sky = document.querySelector('.sky');
  const MARGIN = 180;
  let far, near, depth, painted = 0;
  function paint() {
    if (!sky || isDay()) return;
    const w = window.innerWidth, h = window.innerHeight + MARGIN;
    if (painted === w) return;
    painted = w;
    if (!far) {
      far = document.createElement('canvas'); near = document.createElement('canvas');
      far.className = 'sky-layer'; near.className = 'sky-layer sky-layer--near';
      sky.prepend(far, near);
    }
    const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(6e6 / (w * h)));
    const brush = [far, near].map((canvas) => {
      canvas.width = w * ratio; canvas.height = h * ratio; canvas.style.height = `${h}px`;
      const g = canvas.getContext('2d'); g.scale(ratio, ratio); g.globalCompositeOperation = 'lighter'; return g;
    });
    const rng = random(4128), gauss = () => rng() + rng() + rng() + rng() - 2;
    const area = w * h / 1e6, column = Math.min(620, w * .46);
    // Text sits in the middle, so stars there are fewer and softer.
    const quiet = (x) => { const d = Math.abs(x - w / 2) / column; return d > 1 ? 1 : .3 + .7 * d * d * d; };
    const tones = ['#a9c8ff', '#c9dcff', '#eef4ff', '#ffffff', '#fff1da', '#ffdcb0', '#ffc791'];
    const tone = () => tones[Math.min(6, Math.max(0, Math.round(2.4 + gauss() * 2.4)))];
    // Milky Way: a diagonal band from the upper right.
    const band = (t, spread) => {
      const x = w * (1.08 - 1.05 * t), y = h * (-.08 + 1.08 * t);
      return [x + spread * .72, y + spread * .7];
    };
    const g = brush[0];
    const dot = (b, x, y, r, color, alpha) => { b.globalAlpha = alpha; b.fillStyle = color; b.beginPath(); b.arc(x, y, r, 0, 6.2832); b.fill(); };
    for (let i = 0; i < area * 1900; i++) {
      const [x, y] = band(rng(), gauss() * w * .06), q = quiet(x);
      dot(g, x, y, .28 + rng() * .3, tone(), (.08 + rng() * .3) * q);
    }
    for (let i = 0; i < area * 560; i++) {
      const x = rng() * w, y = rng() * h, q = quiet(x), flux = Math.min(9, Math.pow(1 - rng(), -.62));
      dot(g, x, y, .3 + flux * .09, tone(), Math.min(.72, .12 + flux * .1) * q);
    }
    const n = brush[1];
    for (let i = 0; i < area * 26; i++) {
      const x = rng() * w, y = rng() * h, q = quiet(x);
      if (q < .55 && rng() < .8) continue;
      const flux = Math.min(5, Math.pow(1 - rng(), -.5)), r = .55 + flux * .22, color = tone();
      const halo = n.createRadialGradient(x, y, 0, x, y, r * 6.5);
      halo.addColorStop(0, color); halo.addColorStop(.18, color); halo.addColorStop(1, 'rgba(0,0,0,0)');
      n.globalAlpha = (.05 + flux * .03) * q; n.fillStyle = halo; n.beginPath(); n.arc(x, y, r * 6.5, 0, 6.2832); n.fill();
      dot(n, x, y, r, '#fff', Math.min(.95, .5 + flux * .12) * q);
    }
    // A handful of stars that breathe.
    sky.querySelectorAll('.glint').forEach((star) => star.remove());
    const small = w < 900;
    for (let i = 0; i < (small ? 4 : 9); i++) {
      const reach = small ? .02 : .15, x = i % 2 ? .012 + rng() * reach : .985 - rng() * reach, star = document.createElement('i');
      star.className = 'glint';
      star.style.cssText = `left:${(x * 100).toFixed(1)}%;top:${(4 + rng() * 80).toFixed(1)}%;--d:${(rng() * 9).toFixed(1)}s;--s:${(.7 + rng() * .6).toFixed(2)}`;
      sky.append(star);
    }
    requestAnimationFrame(() => sky.classList.add('is-painted'));
  }

  /* ---------- Descent: the page moves from open sky to deep water ---------- */
  if (sky) { depth = document.createElement('div'); depth.className = 'sky-depth'; sky.append(depth); }
  let ticking = false;
  const descend = () => {
    ticking = false;
    const total = root.scrollHeight - window.innerHeight, p = total > 60 ? Math.min(1, Math.max(0, window.scrollY / total)) : 0;
    if (depth) depth.style.opacity = p.toFixed(3);
    if (far && !reduced) { far.style.transform = `translate3d(0,${(-p * 70).toFixed(1)}px,0)`; near.style.transform = `translate3d(0,${(-p * (MARGIN - 4)).toFixed(1)}px,0)`; }
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(descend); } }, { passive: true });

  /* ---------- The sea ---------- */
  const footer = document.querySelector('.footer');
  let sea, g2, sw = 0, visible = false, raf = 0, last = 0, clock = 8;
  const SEA = 250, LINE = 78;
  const hour = () => {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tokyo', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date()).map((part) => [part.type, part.value]));
    return (Number(parts.hour) % 24) + Number(parts.minute) / 60;
  };
  function size() {
    if (!sea) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    sw = sea.clientWidth || window.innerWidth;
    sea.width = sw * ratio; sea.height = SEA * ratio; g2.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  function drawSea() {
    const day = isDay(), g = g2, wrap = Math.min(sw - 40, 1120), left = (sw - wrap) / 2;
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
    g.fillStyle = `rgba(${ink},.72)`; g.font = '500 10px Inter, sans-serif'; g.textAlign = 'center';
    for (let i = 0; i <= 4; i++) {
      const x = left + wrap * i / 4;
      if (Math.abs(x - mx) > 26) g.fillText(String(i * 6).padStart(2, '0'), Math.min(sw - 14, Math.max(14, x)), LINE - 20);
    }
    const line = g.createLinearGradient(0, 0, sw, 0);
    line.addColorStop(0, `rgba(${ink},0)`); line.addColorStop(.18, `rgba(${ink},.42)`); line.addColorStop(.82, `rgba(${ink},.42)`); line.addColorStop(1, `rgba(${ink},0)`);
    g.strokeStyle = line; g.beginPath(); g.moveTo(0, LINE + .5); g.lineTo(sw, LINE + .5); g.stroke();
    // Waves, wider apart as they come closer; broken light under the marker
    const step = 6;
    for (let i = 1; i < 17; i++) {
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
    if (!still()) raf = requestAnimationFrame(roll);
  }
  const wake = () => { if (!raf && visible) raf = requestAnimationFrame(roll); };
  if (footer) {
    const holder = document.createElement('div');
    holder.className = 'sea'; holder.setAttribute('aria-hidden', 'true');
    sea = document.createElement('canvas'); holder.append(sea);
    g2 = sea.getContext('2d');
    footer.before(holder);
    size(); drawSea();
    document.fonts?.ready.then(drawSea);
    if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); }).observe(holder);
    window.setInterval(() => { if (visible && still()) drawSea(); }, 60000);
  }

  paint(); descend();
  let resizing = 0;
  window.addEventListener('resize', () => { window.clearTimeout(resizing); resizing = window.setTimeout(() => { paint(); size(); if (sea) drawSea(); descend(); }, 160); }, { passive: true });
  document.addEventListener('visibilitychange', wake);
  new MutationObserver(() => { paint(); if (sea) drawSea(); wake(); }).observe(root, { attributes: true, attributeFilter: ['data-theme', 'class'] });
})();
