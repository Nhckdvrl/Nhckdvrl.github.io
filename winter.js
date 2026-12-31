/* Winter. Loaded by script.js from December to February only.
   By day it snows: the fall swells from a light snow to a heavy one and back, and in the
   lulls the sun comes through. By night the last flakes fall, the clouds part and only then
   the stars come out: snow in the air and stars are never on the screen together. What has
   settled stays, on the name, on the edges of things and on the frozen lake in the footer.
   Hold still under the open sky, and a snowflake comes down to the hand. */
(() => {
  'use strict';
  const root = document.documentElement;
  if (root.dataset.season !== 'winter') return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const small = window.matchMedia('(max-width: 680px)').matches;
  const base = new URL('.', document.currentScript?.src || location.href);
  const sky = document.querySelector('.sky');
  const TAU = Math.PI * 2;
  const isDay = () => root.dataset.theme === 'day';
  // Nothing here may hold up the page: snow starts after the first paint, programs compile in the
  // background, and the lake at the far end is painted in strips when it comes near.
  const afterPaint = (fn) => requestAnimationFrame(() => window.setTimeout(fn, 0));
  const idle = window.requestIdleCallback ? (fn) => window.requestIdleCallback(fn, { timeout: 1500 }) : (fn) => window.setTimeout(fn, 60);
  // Work that can wait is done while nobody scrolls or clicks.
  let touched = 0; for (const type of ['scroll', 'wheel', 'touchmove', 'pointerdown', 'keydown']) window.addEventListener(type, () => { touched = performance.now(); }, { passive: true });
  const busy = () => performance.now() - touched < 450;
  const quietly = (fn, wait = 0) => { const look = () => { if (busy() || document.hidden) window.setTimeout(look, 300); else idle(fn); }; window.setTimeout(look, wait); };
  let soft = false;                                 // no graphics hardware: still snow instead of a stuttering fall
  // Without WebGL there is no lake to paint; the page keeps its ordinary look then.
  const plain = () => { root.dataset.season = 'plain'; root.classList.remove('is-clearing'); window.dispatchEvent(new Event('resize')); };
  if (!window.WebGLRenderingContext) { plain(); return; }
  const software = (gl) => { const info = gl.getExtension('WEBGL_debug_renderer_info'); return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))); };
  const compile = (gl, vertex, fragment, done) => {
    const program = gl.createProgram(), parts = [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].map(([type, text]) => { const part = gl.createShader(type); gl.shaderSource(part, text); gl.compileShader(part); gl.attachShader(program, part); return part; });
    ['a', 'b'].forEach((name, i) => gl.bindAttribLocation(program, i, name)); gl.linkProgram(program);
    const later = gl.getExtension('KHR_parallel_shader_compile'), names = {};
    const look = () => {                            // asking for the result early would make the page wait for the driver
      if (gl.isContextLost()) return;
      if (later && !gl.getProgramParameter(program, later.COMPLETION_STATUS_KHR)) { window.setTimeout(look, 24); return; }
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.warn('Winter:', parts.map((part) => gl.getShaderInfoLog(part)).join(' ')); return; }
      gl.useProgram(program); done((name) => (names[name] ??= gl.getUniformLocation(program, name)));
    };
    window.setTimeout(look, later ? 24 : 0);
  };
  const random = (seed) => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let n = Math.imul(seed ^ seed >>> 15, 1 | seed); n ^= n + Math.imul(n ^ n >>> 7, 61 | n); return ((n ^ n >>> 14) >>> 0) / 4294967296; };

  /* ---------- Weather ---------- */
  // Heavy and light spells follow each other over about two minutes. Gusts ride on top.
  const began = performance.now();
  const wave = (t, p, q) => Math.sin(t / p * TAU + q);
  const heavy = (t) => Math.min(1, Math.max(.16, .6 + .4 * wave(t, 108, -.25) + .07 * wave(t, 23, 1)));
  const gust = (t) => { const g = wave(t, 17, .6) + .8 * wave(t, 9.7, 2.1) + .6 * wave(t, 5.3, .2); return Math.max(0, g - .55) / 1.85; };

  /* ---------- Falling snow ---------- */
  const VERTEX = `
  precision highp float;
  attribute vec4 a;            // place across, place down, depth (0 far, 1 near), chance
  attribute vec4 b;            // kind (0 grain, 1 flake, 2 crystal, 3 out of focus), size, order, crystal
  uniform vec2 view, push; uniform vec3 pointer, light; uniform vec4 beam;
  uniform float dpr, time, drift, fall, amount, blow, scroll, ground, lit;
  varying vec4 shape; varying vec4 tone; varying vec3 hue; varying vec2 axis;
  vec3 spectrum(float u) { return clamp(vec3(abs(u * 6. - 3.) - 1., 2. - abs(u * 6. - 2.), 2. - abs(u * 6. - 4.)), 0., 1.); }
  void main() {
    float z = a.z, kind = b.x, phase = a.w * 6.2832;
    float w = .7 + a.w * 1.3, sway = mix(5., 15., z);
    vec2 span = view + 180.;
    float y = a.y * span.y + fall * mix(.34, 1., z) * (.82 + .36 * a.w) - scroll * mix(.05, .4, z) + 2.6 * sin(time * w * 1.9 + phase);
    float x = a.x * span.x + drift * mix(.4, 1.12, z) + sway * sin(time * w + phase) + (6. + 34. * blow) * sin(y * .0062 - time * .85 + z * 2.6);
    vec2 p = mod(vec2(x, y), span) - 90.;
    vec2 d = p - pointer.xy; float reach = exp(-dot(d, d) / 15000.);
    p += (push * mix(.5, 1.5, z) + normalize(d + .01) * 16. * pointer.z) * reach;
    float land = ground + pow(z, 1.5) * max(view.y - ground, 0.) * .92;
    float seen = smoothstep(amount + .03, amount - .03, b.z) * smoothstep(0., .04, amount) * smoothstep(land + 3., land - 9., p.y);

    float stretch = kind < 1.5 ? 1. + blow * mix(.5, 1.7, z) : 1.;
    if (kind > 3.5) {                          // drifting snow keeps to the ground, in streams
      float gx = mod(a.x * span.x + drift * mix(1.1, 2.9, z) * (.8 + .4 * a.w), span.x) - 90., gy = ground + 4. + pow(z, 1.25) * max(view.y - ground, 0.) * .74;
      float stream = sin(gx * .006 + time * 1.3 + z * 9.) + .6 * sin(gx * .017 - time * 2.1 + a.w * 3.);
      p = vec2(gx, gy + stream * mix(1.5, 9., z) - a.y * a.y * mix(5., 34., z));
      seen = smoothstep(.1, .5, blow + .25 * stream * blow) * smoothstep(1., .5, a.y) * .9; stretch = 1.7 + 2.6 * z; kind = 0.;
    }
    gl_Position = vec4(p / view * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
    gl_PointSize = seen < .01 ? 0. : b.y * stretch * dpr * 1.3;
    vec2 v = vec2(-(26. + 210. * blow) * mix(.4, 1.12, z), b.x > 3.5 ? 3. : 46. + 60. * z);
    axis = normalize(v);

    // Where a flake crosses the beam of light it brightens and takes a little of its colour.
    float c = cos(beam.w), s = sin(beam.w); vec2 r = p - beam.xy; float u = (r.x * c + r.y * s) / beam.z + .5;
    float inside = (smoothstep(.12, .24, u) * smoothstep(.5, .4, u) + .7 * smoothstep(.6, .67, u) * smoothstep(.8, .74, u)) * lit * smoothstep(view.y * 1.1, view.y * .2, p.y);
    float band = smoothstep(.32, .36, u) * smoothstep(.48, .44, u) * lit;
    hue = mix(vec3(1.), mix(vec3(1.), spectrum(clamp((u - .33) / .14, 0., 1.)), .1), band);
    float flicker = kind > 1.5 && kind < 2.5 ? abs(cos(time * w * .8 + phase)) : .5 + .5 * sin(time * w * 2.3 + phase);
    shape = vec4(kind, stretch, kind < 2.5 && kind > 1.5 ? max(.16, flicker) : a.w * 40., time * (a.w - .5) * .9 + phase);
    tone = vec4(z, seen, inside * (.6 + .4 * flicker), b.w);
  }`;
  const FRAGMENT = `
  precision mediump float;
  varying vec4 shape; varying vec4 tone; varying vec3 hue; varying vec2 axis;
  uniform sampler2D crystals; uniform float day;
  void main() {
    vec2 q = (gl_PointCoord - .5) * 2.6; float z = tone.x, body; vec3 col = vec3(1.);
    if (shape.x < 1.5) {
      q = vec2(dot(q, vec2(-axis.y, axis.x)), dot(q, axis)); q *= shape.y; q.y /= shape.y;   // drawn out along the wind
      float r = length(q), an = atan(q.y, q.x), s = shape.z, big = step(.5, shape.x);
      float edge = .96 + big * day * (.05 * sin(an * 3. + s + shape.w) + .035 * sin(an * 5. - s * 2.) + .02 * sin(an * 11. + s * 3.));
      body = smoothstep(edge, edge - mix(.85, mix(.9, .5, day), big), r) * mix(.62, 1., smoothstep(.05, .5, z));
      col = mix(vec3(.80, .87, .93), vec3(1.), big > .5 ? clamp(.8 + .42 * dot(q, vec2(.45, -.9)), 0., 1.) : .55 + .45 * z);
    } else if (shape.x < 2.5) {
      float c = cos(shape.w), s = sin(shape.w); q = vec2(q.x * c - q.y * s, q.x * s + q.y * c); q.x /= shape.z;
      vec2 cell = vec2(mod(tone.w, 4.), floor(tone.w / 4.)), uv = q * .5 + .5;
      body = max(abs(q.x), abs(q.y)) > .98 ? 0. : texture2D(crystals, (cell + clamp(uv, .01, .99)) / vec2(4., 2.)).a;
    } else body = pow(max(0., 1. - length(q) / 1.28), 1.5) * .5;
    col = min(col * hue + tone.z * .3, 1.); col = mix(col * vec3(.80, .87, .96), col, day); body *= mix(shape.x > 2.5 ? .3 : .3 + .5 * z, 1., day);
    float al = clamp(body * (1. + tone.z * .4), 0., 1.) * tone.y;
    gl_FragColor = vec4(col * al, al);
  }`;

  function falling() {
    const canvas = document.createElement('canvas');
    canvas.className = 'snowfall'; canvas.setAttribute('aria-hidden', 'true');
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'low-power' }); let u = null;
    if (!gl) return null;
    soft = software(gl);
    compile(gl, VERTEX, FRAGMENT, (it) => { u = it; wake(); });

    const rng = random(1207), MOST = small ? 1700 : Math.round(Math.min(11000, Math.max(4600, 5200 * window.innerWidth * window.innerHeight / 1.3e6))), data = new Float32Array(MOST * 8);
    for (let i = 0; i < MOST; i++) {
      const u = i / MOST, kind = u < .16 ? 4 : u < .72 ? 0 : u < .992 ? 1 : u < .9955 ? 2 : 3, near = rng();
      const z = kind === 4 ? near ** .8 : kind === 0 ? near ** 1.3 * .5 : kind === 1 ? .3 + near ** 1.9 * .65 : kind === 2 ? .6 + near * .3 : .96 + near * .1;
      const size = kind === 4 ? 1.6 + z * 2.6 : kind === 0 ? 2 + z * 4 + rng() * .8 : kind === 1 ? 4 + z ** 2 * 9.5 + rng() * 1.6 : kind === 2 ? 17 + near * 15 : 30 + near * 40;
      data.set([rng(), rng(), z, rng(), kind, size, kind > 1 && kind < 4 ? rng() * .8 : rng(), Math.floor(rng() * 8)], i * 8);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    [0, 16].forEach((offset, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, offset); });
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    const image = new Image();
    image.onload = () => { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); wake(); };
    image.src = new URL('assets/snow/crystals.webp', base).href;
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);

    let W = 0, H = 0, dpr = 1, area = 1, share = 1, late = 0;
    const size = () => {
      W = window.innerWidth; H = window.innerHeight; dpr = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(2.6e6 / (W * H)));
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); gl.viewport(0, 0, canvas.width, canvas.height);
      area = Math.min(1, Math.max(.42, W * H / (small ? 3.3e5 : 1.5e6)));
    };
    size(); window.addEventListener('resize', () => { size(); wake(); }, { passive: true });
    canvas.addEventListener('webglcontextlost', (event) => { event.preventDefault(); canvas.remove(); });
    const creature = document.querySelector('.creature-canvas');
    if (creature) creature.after(canvas); else document.body.prepend(canvas);
    return {
      draw(s, dt) {
        if (!u) return;
        late = dt > .034 ? late + 1 : Math.max(0, late - 2); if (late > 40 && share > .3) { share *= .7; late = 0; }
        gl.uniform2f(u('view'), W, H); gl.uniform2f(u('push'), s.px, s.py); gl.uniform3f(u('pointer'), s.x, s.y, s.near);
        const w = Math.min(980, W * .82); gl.uniform4f(u('beam'), W * 1.08 - w / 2, -.3 * H, w, 28 * Math.PI / 180);
        gl.uniform1f(u('dpr'), dpr); gl.uniform1f(u('time'), s.time); gl.uniform1f(u('drift'), s.drift); gl.uniform1f(u('fall'), s.fall); gl.uniform1f(u('amount'), s.amount * area * share); gl.uniform1f(u('blow'), s.blow);
        gl.uniform1f(u('scroll'), window.scrollY); gl.uniform1f(u('ground'), s.ground); gl.uniform1f(u('lit'), s.sun); gl.uniform1f(u('day'), isDay() ? 1 : 0);
        gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, MOST);
      },
      show(on) { if (canvas.hidden !== on) return; canvas.hidden = !on; if (on) size(); else canvas.width = canvas.height = 1; },      // a clear sky needs no memory for snow
    };
  }

  /* ---------- Settled snow ---------- */
  // Snow lies where it could lie. Letters are measured from their own outline: it rests on the
  // serifs, fills the fork of the X, sits on the dot of an i. The pointer brushes it off.
  const STEP = 2;                                   // columns per CSS pixel
  const noise = (seed) => { const rng = random(seed), v = Array.from({ length: 512 }, rng); return (x) => { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return v[i & 511] * (1 - k) + v[(i + 1) & 511] * k; }; };
  const letters = (host) => (w, h) => {
    const canvas = document.createElement('canvas'), k = STEP; canvas.width = w * k; canvas.height = h * k;
    const g = canvas.getContext('2d', { willReadFrequently: true }), style = getComputedStyle(host), box = host.getBoundingClientRect();
    g.scale(k, k); g.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`; g.fontKerning = 'none'; g.textBaseline = 'alphabetic';
    const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT), range = document.createRange(), ascent = g.measureText('x').fontBoundingBoxAscent;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) for (let i = 0; i < node.length; i++) {
      if (!node.data[i].trim()) continue;
      range.setStart(node, i); range.setEnd(node, i + 1);
      const r = range.getBoundingClientRect(); if (r.width) g.fillText(node.data[i], r.left - box.left, r.top - box.top + ascent);
    }
    const data = g.getImageData(0, 0, w * k, h * k).data, top = new Float32Array(w * k).fill(NaN);
    for (let x = 0; x < w * k; x++) for (let y = 0; y < h * k; y++) { const al = data[(y * w * k + x) * 4 + 3]; if (al > 90) { top[x] = (y + 1 - al / 255) / k; break; } }
    return top;
  };
  const rounded = (radius) => Object.assign((w, h) => Float32Array.from({ length: w * STEP }, (_, i) => { const x = (i + .5) / STEP, r = Math.min(radius, w / 2, h / 2), d = Math.min(x, w - x); return d >= r ? 0 : r - Math.sqrt(Math.max(0, r * r - (r - d) ** 2)); }), { wide: true });

  class Settled {
    constructor(host, surface, least, most, seed, reach = 0) {
      Object.assign(this, { host, surface, least, most, seed, reach, bits: [], dirty: true, depth: 0 });
      this.canvas = document.createElement('canvas'); this.canvas.className = 'settled'; this.canvas.setAttribute('aria-hidden', 'true');
      host.append(this.canvas); this.measure();
    }
    measure() {
      const w = Math.round(this.host.offsetWidth), h = Math.round(this.host.offsetHeight); if (!w) return;
      this.w = w; this.h = h; this.top = this.surface(w, h); const n = this.top.length;
      this.rub = this.rub?.length === n ? this.rub : new Float32Array(n).fill(1);
      const a = noise(this.seed), b = noise(this.seed + 9); const long = w > 300 && this.surface.wide ? 4 : 1; this.grain = Float32Array.from({ length: n }, (_, i) => .72 + .36 * a(i / 46 / long) + .2 * b(i / 17 / long));
      this.lift = Math.ceil(this.most * 1.7 + 6); this.fall = 70; this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      const deep = Math.max(...Array.from(this.top).filter((v) => v === v), 0); this.tall = Math.ceil(this.lift + deep + this.fall);
      this.canvas.width = w * this.dpr; this.canvas.height = this.tall * this.dpr;
      this.canvas.style.cssText = `width:${w}px;height:${this.tall}px;top:${-this.lift}px`;
      this.ledges(); this.dirty = true;
    }
    // Find the ledges: runs of surface without a drop in them. Slivers hold no snow.
    ledges() {
      const { top } = this, n = top.length, cliff = 2.6, edge = new Float32Array(n), share = new Float32Array(n);
      for (let i = 0; i < n;) {
        if (top[i] !== top[i]) { i++; continue; }
        let j = i; while (j + 1 < n && top[j + 1] === top[j + 1] && Math.abs(top[j + 1] - top[j]) < cliff) j++;
        const width = (j - i + 1) / STEP;
        // An end that meets a wall may be full; an end over a drop is rounded.
        const wallL = i > 0 && top[i - 1] === top[i - 1] && top[i - 1] < top[i], wallR = j < n - 1 && top[j + 1] === top[j + 1] && top[j + 1] < top[j];
        for (let k = i; k <= j; k++) { edge[k] = Math.min(wallL ? 1e3 : (k - i + .5) / STEP, wallR ? 1e3 : (j - k + .5) / STEP); share[k] = width < 5 ? 0 : Math.min(1, .35 + width / 26); }
        i = j + 1;
      }
      this.edge = edge; this.share = share;
    }
    // Spread a layer over the surface, let it slide to a slope it can hold, round off the ends.
    pile() {
      const { top, rub, grain, edge, share } = this, n = top.length, H = new Float32Array(n), hold = 1.05 / STEP;
      const same = (i, j) => j >= 0 && j < n && top[j] === top[j] && Math.abs(top[j] - top[i]) < 2.6;
      for (let i = 0; i < n; i++) H[i] = top[i] === top[i] ? this.depth * grain[i] * share[i] : 0;
      for (let pass = 0; pass < 120; pass++) {
        const from = pass % 2 ? n - 1 : 0, step = pass % 2 ? -1 : 1;
        for (let c = 0, i = from; c < n; c++, i += step) {
          if (!(H[i] > 0)) continue;
          for (const j of [i - 1, i + 1]) {
            if (!same(i, j)) continue;
            const over = (H[i] - top[i]) - (H[j] - top[j]) - hold;
            if (over > 0) { const m = Math.min(H[i], over * .5); H[i] -= m; H[j] += m; }
          }
        }
      }
      for (let i = 0; i < n; i++) {                     // a quarter circle at each open end
        if (!(H[i] > 0)) continue;
        const R = Math.max(2.5, this.depth * 1.25), d = edge[i]; if (d < R) H[i] *= Math.sqrt(1 - (1 - d / R) ** 2);
        H[i] *= rub[i];
      }
      let out = H;
      for (let round = 0; round < 3; round++) {
        const next = new Float32Array(n);
        for (let i = 0; i < n; i++) { if (!(out[i] > 0)) continue; let sum = 0, weight = 0; for (let j = i - 5; j <= i + 5; j++) { if (j < 0 || j >= n || !same(i, j) && j !== i || top[j] !== top[j]) continue; const k = 6 - Math.abs(i - j); sum += (out[j] - top[j]) * k; weight += k; } next[i] = Math.max(0, sum / weight + top[i]); }
        out = next;
      }
      for (let i = 0; i < n; i++) if (out[i] < 1) out[i] = Math.max(0, out[i] - .45) * 1.8;
      this.H = out;
      // The lie of the land, smoothed, for the light.
      const tilt = new Float32Array(n), crest = (i) => (top[i] === top[i] ? top[i] - out[i] : NaN);
      for (let i = 0; i < n; i++) { let l = i, r = i; while (r < i + 9 && same(r, r + 1)) r++; while (l > i - 9 && same(l, l - 1)) l--; tilt[i] = r > l ? (crest(r) - crest(l)) / ((r - l) / STEP) : 0; }
      this.tilt = tilt.map((_, i) => { let sum = 0, c = 0; for (let j = i - 4; j <= i + 4; j++) if (j >= 0 && j < n && tilt[j] === tilt[j] && (j === i || same(i, j))) { sum += tilt[j]; c++; } return c ? sum / c : 0; });
    }
    draw() {
      const { canvas, dpr, top, lift } = this, g = canvas.getContext('2d'), W = canvas.width, T = canvas.height, image = g.createImageData(W, T), px = image.data, day = isDay();
      const lo = day ? [146, 175, 202] : [70, 90, 118], hi = day ? [255, 255, 255] : [190, 205, 224], H = this.H, n = top.length;
      const mix = (list, c) => { const i = Math.max(0, Math.min(n - 1, Math.floor(c))), j = Math.min(n - 1, i + 1), f = c - i; const u = list[i], v = list[j]; return u !== u ? v : v !== v || Math.abs(v - u) > 2.6 ? u : u + (v - u) * f; };
      for (let x = 0; x < W; x++) {
        const c = (x + .5) / dpr * STEP - .5, deep = mix(H, c), ground = mix(top, c); if (!(deep > .2)) continue;
        const crest = (ground - deep + lift) * dpr, floor = (ground + lift + .7) * dpr, lit = Math.max(.12, Math.min(1, .82 + .34 * mix(this.tilt, c)));   // light from the upper right
        for (let y = Math.floor(crest); y < floor; y++) {
          const cover = Math.min(1, y + 1 - crest, floor - y); if (cover <= 0) continue;
          const t = Math.min(1, Math.max(0, (y - crest) / dpr / Math.max(4.5, deep))), speck = (Math.imul(x * 374761393 + y * 668265263, 1274126177) >>> 24) / 255;
          const k = Math.max(0, Math.min(1, lit * (1.05 - .58 * t ** 1.7) + (speck - .5) * .045)), o = (y * W + x) * 4;
          px[o] = lo[0] + (hi[0] - lo[0]) * k; px[o + 1] = lo[1] + (hi[1] - lo[1]) * k; px[o + 2] = lo[2] + (hi[2] - lo[2]) * k; px[o + 3] = 255 * cover;
        }
      }
      g.putImageData(image, 0, 0);
      if (this.bits.length) { g.save(); g.scale(dpr, dpr); g.fillStyle = day ? '#fff' : '#cfdcec'; for (const b of this.bits) { g.globalAlpha = Math.min(1, b.life * 1.6); g.beginPath(); g.arc(b.x, b.y + lift, b.r, 0, TAU); g.fill(); } g.restore(); }
    }
    // A few grains taken by the wind.
    shed() {
      if (!this.H) return false;
      const c = Math.random() * this.top.length, reach = 26 * STEP; let any = false;
      for (let k = 0; k < 26; k++) { const i = Math.round(c + (Math.random() - .5) * reach); if (!(this.H[i] > 1.5)) continue; any = true; this.bits.push({ x: i / STEP, y: this.top[i] - this.H[i], vx: -26 - Math.random() * 46, vy: -10 - Math.random() * 16, r: .4 + Math.random() * .7, life: .8 + Math.random() * .8, light: true }); }
      return any;
    }
    // Brushed by the pointer at (x, y), in the host's own coordinates.
    brush(x, y, force) {
      if (!this.H || y < -30 || y > this.h + 10 || x < -30 || x > this.w + 30) return;
      const c = x * STEP, R = 17 * STEP;
      for (let i = Math.max(0, Math.floor(c - R)); i < Math.min(this.top.length, c + R); i++) {
        if (this.top[i] !== this.top[i] || Math.abs(this.top[i] - this.H[i] / 2 - y) > 20) continue;
        const k = 1 - ((i - c) / R) ** 2, cut = Math.min(this.rub[i], k * force); if (cut < .02) continue;
        this.rub[i] -= cut; this.dirty = true;
        if (Math.random() < cut * this.H[i] * .1 && this.bits.length < 160) this.bits.push({ x: i / STEP, y: this.top[i] - this.H[i] * Math.random(), vx: (Math.random() - .5) * 40 + s.px * .7, vy: -Math.random() * 30, r: .7 + Math.random() * 1.7, life: 1 });
      }
    }
    step(dt, amount) {
      const box = this.host.getBoundingClientRect(); this.seen = box.width > 0 && box.bottom > -40 && box.top < window.innerHeight + 40; if (!this.seen) return;
      if (!this.top) { this.measure(); if (!this.top) return; }      // made while the page was out of sight
      const depth = this.least + (this.most - this.least) * amount;
      if (Math.abs(depth - this.depth) > .25) { this.depth = depth; this.dirty = true; }
      this.wait = (this.wait || 0) - dt;
      if (this.wait <= 0) { this.wait = .8; let healed = false; for (let i = 0; i < this.rub.length; i++) if (this.rub[i] < 1) { this.rub[i] = Math.min(1, this.rub[i] + .018); healed = true; } this.dirty = this.dirty || healed; }
      const moving = this.bits.length;
      if (moving) { for (const b of this.bits) { b.vy += (b.light ? 26 : 420) * dt; b.vx *= 1 - 1.5 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt * 1.7; } this.bits = this.bits.filter((b) => b.life > 0); }
      if (this.dirty && spare > 0) { spare -= 1; this.pile(); this.draw(); this.dirty = false; } else if (moving) this.draw();      // one a frame, so that no frame is long
    }
  }
  // Pages without a creature of their own still have the goldfish under the ice.
  if (!document.querySelector('script[src*="creatures.js"]')) { const script = document.createElement('script'); script.src = (document.currentScript?.src || new URL('winter.js', base).href).replace('winter.js', 'creatures.js'); document.head.append(script); }
  const settled = []; let spare = 1;
  function settle() {
    const hosts = [], add = (selector, surface, least, most) => document.querySelectorAll(selector).forEach((host) => { if (!host.closest('[hidden]')) hosts.push([host, surface, least, most, 31 * hosts.length + 7]); });
    const lay = () => { const one = hosts.shift(); if (!one) return; const [host, surface, least, most, seed] = one; settled.push(new Settled(host, surface(host), least(host), most(host), seed)); wake(); idle(lay); };
    const em = (k) => (host) => parseFloat(getComputedStyle(host).fontSize) * k, px = (v) => () => v, corner = (host) => rounded(parseFloat(getComputedStyle(host).borderTopLeftRadius) || 0);
    add('main h1', letters, em(.045), em(.082));
    add('.avatar-orbit', (host) => rounded(host.offsetWidth / 2), (host) => host.offsetWidth * .05, (host) => host.offsetWidth * .095);
    add('.hero-actions .pill', () => rounded(999), px(3), px(6.5));
    add('.card, .paper-figure', corner, px(5), px(12));
    lay();
  }

  /* ---------- The frozen lake ---------- */
  // Painted once by a shader: ice in perspective with cracks that reach down into it, frozen
  // bubbles, snow blown into drifts, and a bank of snow in front. Bare ice is partly clear, so
  // the goldfish can be seen underneath.
  const ICE = `
  precision highp float;
  uniform vec2 size, fish; uniform float dpr, line, bank, night, light, part;
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  vec2 hash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), u.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), u.x), u.y); }
  float fbm(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; } return v; }
  // distance to the nearest border between cells, after Quilez
  float border(vec2 x) {
    vec2 n = floor(x), f = fract(x), mg, mr; float md = 8.;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), r = g + hash2(n + g) - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = g; } }
    md = 8.;
    for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec2 g = mg + vec2(float(i), float(j)), r = g + hash2(n + g) - f; vec2 e = r - mr; if (dot(e, e) > 1e-5) md = min(md, dot(.5 * (mr + r), normalize(e))); }
    return md;
  }
  float crack(vec2 p, float w) { vec2 q = p + .22 * vec2(noise(p * 1.7), noise(p * 1.7 + 9.)) + .05 * vec2(noise(p * 7.), noise(p * 7. + 3.)); return smoothstep(w, w * .15, border(q)); }
  float ridge(float x, float s) { float v = 0., a = .56; for (int i = 0; i < 6; i++) { v += a * (1. - abs(2. * noise(vec2(x, s)) - 1.)); x = x * 2.03 + 4.7; s += 3.1; a *= .47; } return v; }
  float crag(vec2 p) { float v = 0., a = .5; p += .35 * vec2(noise(p * 1.3 + 3.), noise(p * 1.3 + 8.)); for (int i = 0; i < 5; i++) { float n = 1. - abs(2. * noise(p) - 1.); v += a * n * n; p = mat2(1.7, 1.1, -1.1, 1.7) * p + 5.1; a *= .46; } return v; }
  // Two ranges of mountains across the lake, snow on them, their feet in the mist.
  vec4 mountains(vec2 px) {
    float up = line - px.y; vec4 c = vec4(0.);
    for (int i = 0; i < 2; i++) {
      float n = float(i), x = px.x * mix(.0019, .0034, n) + 17.2 + 11. * n, top = mix(18., 6., n) + mix(150., 74., n) * pow(ridge(x, 2. + n * 7.), mix(2.5, 2.2, n)), d = top - up;
      float body = smoothstep(-.6, .6, d);
      vec2 g = vec2(px.x * mix(.0105, .015, n) + 5. * n, d * mix(.0135, .02, n)), e = vec2(.09, -.05);
      float relief = crag(g) - crag(g + e), sun = smoothstep(-.05, .075, relief + .02 * sin(px.x * .004)), rock = smoothstep(.02, -.13, relief) * smoothstep(6., 46., d) * smoothstep(.35, .7, noise(g * 5.3)) * .62;
      vec3 shade = mix(vec3(.62, .73, .83), vec3(.085, .14, .215), night), lit = mix(vec3(.965, .985, 1.), vec3(.30, .41, .55), night);
      vec3 col = mix(shade, lit, sun); col = mix(col, shade * .86, rock); col = mix(col, mix(vec3(.775, .845, .90), vec3(.06, .11, .175), night), mix(.46, .24, n));
      float al = body * smoothstep(-2., mix(56., 30., n), up) * mix(.9, .96, n);
      c = vec4(col * al, al) + c * (1. - al);
    }
    return c;
  }
  void main() {
    vec2 px = vec2(gl_FragCoord.x, size.y * dpr - gl_FragCoord.y) / dpr; float y = px.y - line;
    if (part > .5) { gl_FragColor = y < 0. ? mountains(px) : vec4(0.); return; }
    if (y < 0.) { gl_FragColor = vec4(0.); return; }
    float near = y / (bank - line), far = 1. - smoothstep(18., 74., y), dither = hash(floor(px * dpr));
    vec2 P = vec2(px.x - size.x * .5, 640.) / (y + 9.); float reach = length(P);
    vec2 seed = vec2(4.2, 1.7);

    // Bare ice
    float cloud = fbm(P * 1.1 + 3.), veins = fbm(P * vec2(2.6, 4.) + 11.);
    vec3 deep = mix(vec3(.24, .47, .59), vec3(.03, .10, .17), night), pale = mix(vec3(.60, .79, .87), vec3(.13, .27, .38), night);
    vec3 ice = mix(deep, pale, smoothstep(.3, .8, cloud) * .75 + .12 * veins);
    float sheets = 0., fine = 0., bubbles = 0.;
    for (int k = 0; k < 16; k++) {              // the same crack, seen ever deeper, makes a curtain
      float f = k == 0 ? 0. : (float(k) - dither) / 15.; vec2 Q = P * (1. + f * .1) + seed;
      float w = .011 * (1. + reach * .16);
      sheets += crack(Q * .52, w) * pow(1. - f, 1.6) * (k == 0 ? 1. : .2);
      if (k < 8) fine += crack(Q * 1.7 + 5., w * 1.3) * smoothstep(.4, .66, noise(Q * .7 + 2.)) * pow(1. - f, 2.) * (k == 0 ? .62 : .1);
    }
    for (int k = 0; k < 4; k++) {               // bubbles froze in stacks, one above the other
      float f = float(k) / 3.; vec2 Q = (P * (1. + f * .075) + seed) * 6., c = floor(Q), h = hash2(c); float r = .07 + .3 * h.x * h.x;
      float on = step(.55, hash(c + 17.)) * smoothstep(.5, .64, noise(c * .16 + 5.)), d = length(fract(Q) - .5 - (h - .5) * .4) / r;
      bubbles += on * (smoothstep(1., .8, d) * .42 + smoothstep(.7, .9, d) * smoothstep(1.03, .94, d) * .55) * (1. - .55 * f);
    }
    float detail = 1. - far * .85;
    ice += (vec3(1.) - ice) * clamp((sheets * .8 + fine * .7) * detail, 0., 1.) * mix(.92, .5, night);
    ice += (vec3(1.) - ice) * clamp(bubbles * detail, 0., 1.) * mix(.6, .34, night) * smoothstep(.12, .4, near);
    vec3 sky = mix(vec3(.79, .865, .92), vec3(.09, .17, .26), night); float mirror = pow(1. - clamp(near, 0., 1.), 2.2);
    ice = mix(ice, sky, mirror * .72);

    // On a clear night the ice holds the stars
    vec2 cell = vec2(px.x / 26., y / mix(10., 30., near)), id = floor(cell), jit = hash2(id + 31.); vec2 o = (fract(cell) - .2 - .6 * jit) * vec2(26., mix(10., 30., near));
    float star = night * step(.62, hash(id + 5.)) * exp(-dot(o * vec2(1., .42), o * vec2(1., .42)) / mix(.5, 1.5, hash(id + 9.))) * mix(.35, .9, hash(id + 2.)) * smoothstep(1.05, .5, near);
    ice += vec3(.62, .74, .92) * star;

    // Snow blown over it, in long drifts along the wind
    vec2 D = vec2(P.x * .46 + P.y * .16, P.y * 1.12); float lie = fbm(D + 1.3) + .26 * fbm(D * 3.3) - .13;
    vec2 clear = (px - fish) / vec2(330., 78.); float window = exp(-dot(clear, clear));
    float cover = lie + .42 * far + .24 * smoothstep(.78, 1.04, near) - .26 * window, snow = smoothstep(.55, .60, cover);
    float lee = fbm(D + 1.3 + vec2(.05, -.05)) + .26 * fbm((D + vec2(.05, -.05)) * 3.3) - .13;
    float relief = clamp(.7 + (lie - lee) * 4.6 + .1 * (noise(vec2(P.x * 7., P.y * 24.)) - .5) * detail - .1 * far * noise(vec2(px.x * .004, y * .06)), 0., 1.);
    vec3 snowLow = mix(vec3(.70, .81, .895), vec3(.085, .155, .245), night), snowHigh = mix(vec3(.99, 1., 1.), vec3(.31, .43, .57), night);
    float shadow = smoothstep(.47, .56, cover) * (1. - snow);
    ice = mix(ice, ice * mix(vec3(.72, .82, .88), vec3(.55), night), shadow * .7);
    vec3 col = mix(ice, mix(snowLow, snowHigh, relief), snow);
    float al = mix(mix(mix(.86, .97, mirror), mix(.36, .5, night), window) + .4 * clamp(sheets + bubbles, 0., 1.), 1., max(snow, far));

    // The light above the horizon lies on the ice as a column
    float width = 10. + y * .2, glare = exp(-pow((px.x - light) / width, 2.)) * (1. - smoothstep(0., 1.1, near) * .6);
    col += mix(vec3(.24, .22, .2), vec3(.62, .46, .24), night) * glare * mix(1., .45, snow);

    // The near bank
    float rim = bank + 13. * sin(px.x * .0043 + 1.) + 20. * (fbm(vec2(px.x * .0062, 3.)) - .5) + 3. * (noise(vec2(px.x * .05, 8.)) - .5) - line;
    float on = smoothstep(-1.2, 1.2, y - rim), back = (y - rim);
    vec2 B = vec2(px.x * .0042, back * .013); float slope = fbm(B) - fbm(B + vec2(.03, -.05));
    vec3 heapCol = mix(snowLow, snowHigh * mix(1., .74, night), clamp(.8 + slope * 3.2 + .26 * exp(-back / 14.) - .2 * smoothstep(0., 170., back), 0., 1.));
    heapCol += (hash(floor(px * dpr * .5)) - .5) * .014 + step(.9988, hash(floor(px * .8) + 3.)) * mix(.0, .3, night);
    col = mix(col * mix(vec3(1.), vec3(.70, .82, .91), exp(-max(-back, 0.) / 13.) * (1. - on) * .8), heapCol, on); al = mix(al, 1., on);
    // Far away the lake melts into the air
    vec3 haze = mix(vec3(.80, .868, .915), vec3(.055, .115, .185), night); col = mix(col, haze, exp(-y / 20.) * .85);
    gl_FragColor = vec4(clamp(col, 0., 1.) * al, al);
  }`;
  function freeze(holder) {
    const layers = ['range', 'ice'].map((name) => { const canvas = document.createElement('canvas'); canvas.className = name; canvas.setAttribute('aria-hidden', 'true'); return canvas; });
    holder.prepend(...layers);
    const LINE = 78, SKY = 110, paint = document.createElement('canvas'); let key = '', job = 0, gl = null, u = null, asked = false, waiting = false; // SKY: room above the holder for the mountains
    const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tokyo', hour: 'numeric', minute: 'numeric', hour12: false });
    const hourX = (w, span) => { const parts = Object.fromEntries(clock.formatToParts(new Date()).map((part) => [part.type, part.value])); return (w - span) / 2 + span * ((Number(parts.hour) % 24) + Number(parts.minute) / 60) / 24; };
    // The painter's tools: got ready in a quiet moment, long before the lake is in sight, and kept for the next time.
    const prepare = () => {
      if (asked) return; asked = true; paint.width = paint.height = 1;
      gl = paint.getContext('webgl', { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false, depth: false, powerPreference: 'low-power' }); if (!gl) return;
      compile(gl, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }', ICE, (it) => {
        u = it; gl.enable(gl.SCISSOR_TEST); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.scissor(0, 0, 1, 1); gl.drawArrays(gl.TRIANGLES, 0, 3);                          // the first stroke is the slow one
        if (waiting) paintLake();
      });
    };
    const inSight = () => holder.getBoundingClientRect().top < window.innerHeight * 1.15;
    function paintLake() {
      const w = holder.clientWidth, footer = document.querySelector('.footer'), from = holder.getBoundingClientRect().top, h = Math.ceil(root.getBoundingClientRect().bottom - from) + SKY, bank = footer.getBoundingClientRect().top - from - 34 + SKY, day = isDay();
      const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3.2e6 / (w * h))), light = hourX(w, Math.min(w - 40, footer.clientWidth || 1120)), now = [w, h, day, Math.round(light / 10)].join();
      if (!w || now === key) return;
      if (!u) { waiting = true; prepare(); return; }
      waiting = false; const mine = ++job; if (key && key.split(',')[2] !== String(day)) holder.classList.remove('is-painted'); key = now;
      const den = holder.querySelector('.stage')?.getBoundingClientRect(), fish = den ? [den.left + den.width / 2, den.top - from + SKY + den.height / 2] : [-999, -999];
      paint.width = Math.round(w * dpr); paint.height = Math.round(h * dpr); gl.viewport(0, 0, paint.width, paint.height);
      const set = (name, ...v) => gl[`uniform${v.length}f`](u(name), ...v);
      set('size', w, h); set('dpr', dpr); set('line', LINE + SKY); set('bank', bank); set('night', day ? 0 : 1); set('light', light); set('fish', ...fish);
      // Mountains first, then the ice, a strip to a frame, and none while someone scrolls elsewhere. The old picture stays until the new one is whole.
      const top = Math.round((LINE + SKY) * dpr), strips = []; for (let y = 0; y < top; y += 64) strips.push([1, y, Math.min(64, top - y)]);
      const deep = Math.max(12, Math.round(26000 / w)); for (let y = top; y < paint.height; y += deep) strips.push([0, y, Math.min(deep, paint.height - y)]);
      const kept = layers.map((canvas, i) => { const it = document.createElement('canvas'); it.width = paint.width; it.height = i ? paint.height : top; return it.getContext('2d'); });
      const go = () => {
        if (mine !== job) return;
        if (busy() && !inSight()) { window.setTimeout(go, 200); return; }
        const one = strips.shift();
        if (one) { const [part, y, tall] = one; set('part', part); gl.scissor(0, paint.height - y - tall, paint.width, tall); gl.drawArrays(gl.TRIANGLES, 0, 3); kept[1 - part].drawImage(paint, 0, y, paint.width, tall, 0, y, paint.width, tall); requestAnimationFrame(go); return; }
        layers.forEach((canvas, i) => { const whole = kept[i].canvas; canvas.width = whole.width; canvas.height = whole.height; canvas.style.cssText = `top:${-SKY}px;height:${i ? h : LINE + SKY}px`; canvas.getContext('2d').drawImage(whole, 0, 0); whole.width = whole.height = 1; });
        paint.width = paint.height = 1; holder.classList.add('is-painted');
      };
      requestAnimationFrame(go);
    }
    return { prepare, paint: paintLake };
  }

  // Strike the ice and it cracks: rays that wander and fork, joined by broken rings. After a while it heals.
  function fractures(holder) {
    const canvas = document.createElement('canvas'); canvas.className = 'fracture'; canvas.setAttribute('aria-hidden', 'true'); holder.append(canvas);
    const LINE = 78, FAR = 640, blows = []; let w = 0, h = 0, dpr = 1;
    const world = (x, y) => { const k = y - LINE + 9; return [(x - w / 2) / k, FAR / k]; };
    const view = ([X, Z]) => { const k = FAR / Z; return [w / 2 + X * k, k + LINE - 9, k / 300]; };
    const strike = (x, y) => {
      const at = world(x, y), rng = random(Math.round(x * 7 + y * 131)), lines = [], count = 7 + Math.floor(rng() * 4), rays = [];
      const walk = (from, angle, length, reach, depth) => {
        const points = [[...from, reach]]; let [X, Z] = from, a = angle, gone = 0;
        while (gone < length) { const d = .025 + rng() * .05; a += (rng() - .5) * .62; a += (angle - a) * .25; X += Math.cos(a) * d; Z += Math.sin(a) * d; gone += d; points.push([X, Z, reach + gone]); if (depth < 2 && rng() < .11) walk([X, Z], a + (rng() < .5 ? -1 : 1) * (.45 + rng() * .5), (length - gone) * (.35 + rng() * .4), reach + gone, depth + 1); }
        lines.push({ points, weight: 1 / (1 + depth * .7) }); return points;
      };
      for (let i = 0; i < count; i++) rays.push(walk(at, (i + rng() * .7) / count * TAU, .35 + rng() * .85, 0, 0));
      for (const r of [.1, .22, .4]) for (let i = 0; i < count; i++) {
        if (rng() < .38) continue;
        const near = (ray) => ray.find((p) => p[2] >= r), p = near(rays[i]), q = near(rays[(i + 1) % count]); if (!p || !q) continue;
        const points = []; for (let k = 0; k <= 6; k++) { const f = k / 6, m = 1 + .1 * Math.sin(f * Math.PI) + (k % 6 ? (rng() - .5) * .05 : 0); points.push([at[0] + ((p[0] - at[0]) * (1 - f) + (q[0] - at[0]) * f) * m, at[1] + ((p[1] - at[1]) * (1 - f) + (q[1] - at[1]) * f) * m, r + f * .08]); }
        lines.push({ points, weight: .6 });
      }
      blows.push({ lines, age: 0 }); if (blows.length > 5) blows.shift();
    };
    return {
      size() { w = holder.clientWidth; h = holder.clientHeight; dpr = Math.min(window.devicePixelRatio || 1, 2); canvas.width = w * dpr; canvas.height = h * dpr; canvas.style.cssText = `width:${w}px;height:${h}px;top:0`; },
      hit(x, y, bank) { if (y < LINE + 24 || y > bank) return false; if (!w || w !== holder.clientWidth) this.size(); strike(x, y); return true; },
      busy: () => blows.length > 0,
      step(dt) {
        if (!blows.length) return;
        const g = canvas.getContext('2d'), day = isDay(); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); g.lineCap = g.lineJoin = 'round';
        for (const blow of blows) {
          blow.age += dt; const front = 1.5 * (1 - Math.exp(-blow.age * 2.3)), fade = Math.min(1, Math.max(0, (13 - blow.age) / 4));
          for (const [colour, width, dy, alpha] of day ? [['30,78,104', 2.1, 1.6, .42], ['236,248,255', 10, -2, .15], ['255,255,255', 2.4, 0, .97]] : [['2,8,16', 2.1, 1.6, .6], ['150,196,232', 10, -2, .12], ['214,234,252', 2, 0, .82]]) for (const line of blow.lines) {
            g.strokeStyle = `rgba(${colour},${alpha * fade * (.45 + .55 * line.weight)})`; g.beginPath(); let started = false, k = 1;
            for (const p of line.points) { if (p[2] > front) break; const [x, y, scale] = view(p); k = scale; if (started) g.lineTo(x, y + dy * scale); else { g.moveTo(x, y + dy * scale); started = true; } }
            g.lineWidth = Math.max(.5, width * k * line.weight); g.stroke();
          }
        }
        while (blows.length && blows[0].age > 13) blows.shift();
        if (!blows.length) g.clearRect(0, 0, w, h);
      },
    };
  }

  /* ---------- One loop for everything that moves ---------- */
  const s = { x: -999, y: -999, px: 0, py: 0, near: 0, time: 40, drift: 0, fall: 0, amount: .5, blow: 0, sun: 0, ground: 1e5 };
  let raf = 0, last = 0, told = 0, kept = 0, lain = .12, ice = null, hush = 0, puff = 14;
  const session = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch { /* optional */ } } };
  lain = Math.max(lain, Number(session.get('snow-lain')) || 0);
  const still = () => soft || reduced.matches || root.classList.contains('is-still') || root.classList.contains('is-covered');
  let snow = null, shown = ['', ''], lakeTop = 1e6, measuredAt = -1, stale = true;
  // Night: hush runs from 1 (the last flakes, no stars) to 0 (clear sky).
  const clearing = () => { root.classList.toggle('is-clearing', !isDay() && (hush > .3 || s.amount > .012)); };
  function nightfall(first) {
    if (isDay()) { hush = 0; clearing(); return; }
    lain = Math.max(lain, .5);
    hush = still() || (first && session.get('snow-cleared')) ? 0 : 1; session.set('snow-cleared', '1');
    if (!hush) s.amount = 0;                  // already clear: nothing falls
    clearing();
  }
  function frame(now) {
    if (now - last < 12) { raf = requestAnimationFrame(frame); return; }      // sixty a second are plenty on faster screens too
    raf = 0; spare = 1;
    const dt = Math.min(.05, (now - last) / 1000 || .016), day = isDay(); last = now;
    const t = (now - began) / 1000 + 6;
    let h = still() ? .78 : heavy(t), g = still() ? .12 : gust(t) * (.25 + .75 * h);
    if (!day) { hush = Math.max(0, hush - dt / 9); h = .3 * Math.min(1, Math.max(0, (hush - .42) / .4)); g = 0; clearing(); }
    // Calmer while someone reads further down, full at the top and by the lake.
    const read = Math.min(1, Math.max(0, (window.scrollY - window.innerHeight * .5) / (window.innerHeight * .5)));
    if (stale || measuredAt !== window.scrollY) { stale = false; measuredAt = window.scrollY; lakeTop = document.querySelector('.sea')?.getBoundingClientRect().top ?? 1e6; }
    const nearLake = Math.min(1, Math.max(0, (window.innerHeight - lakeTop) / 220));
    s.amount += (h * (1 - .62 * read * (1 - nearLake)) - s.amount) * Math.min(1, dt * (day ? 1.4 : 3));
    s.blow += (g - s.blow) * Math.min(1, dt * 1.8);
    s.sun = day ? Math.min(1, Math.max(0, (.62 - h) / .36)) : 0;
    s.ground = lakeTop < 1e6 ? lakeTop + 78 : 1e5;
    if (!still()) { s.time += dt; s.drift -= dt * (20 + 240 * s.blow); s.fall += dt * (58 + 46 * h + 60 * s.blow); }
    s.px *= Math.exp(-dt * 2.6); s.py *= Math.exp(-dt * 2.6); s.near *= Math.exp(-dt * 1.6);
    const falls = day || hush > 0 || s.amount > .004;
    if (snow) { snow.show(falls); if (falls) snow.draw(s, dt); }
    // It keeps piling up while someone is here, also from page to page.
    if (!still() && day) lain = Math.min(1, lain + dt * h / 150);
    for (const layer of settled) layer.step(dt, lain);
    ice?.step(dt);
    if (now - kept > 4000) { kept = now; session.set('snow-lain', lain.toFixed(3)); }
    if (now - told > 400) { told = now; const sun = (Math.round((day ? s.sun : .7) * 25) / 25).toFixed(2); if (sun !== shown[0]) { shown[0] = sun; for (const node of [sky, document.querySelector('.sea')]) node?.style.setProperty('--sun', sun); } }
    const busy = ice?.busy() || settled.some((layer) => layer.seen && (layer.bits.length || layer.dirty));
    if (!document.hidden && (busy || !still() && (day || falls))) raf = requestAnimationFrame(frame);
  }
  function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  // At night the stars wait from the start, not from the moment the snow is ready.
  if (!isDay() && !still() && !session.get('snow-cleared')) root.classList.add('is-clearing');
  /* ---------- A crystal for the hand ---------- */
  // Grown while the page is idle, on a hexagonal lattice after C. A. Reiter's model (see assets/snow).
  // The air it falls through changes on the way down, so each has a shape of its own.
  function* grow(rng) {
    const R = 62, N = 2 * R + 5, mid = R + 2, near = [1, -1, N, -N, N - 1, 1 - N], cells = [], rim = [];
    const away = (i) => { const r = Math.floor(i / N) - mid, q = i % N - mid; return Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)); };
    for (let i = 0; i < N * N; i++) { const d = away(i); if (d <= R) cells.push(i); else if (d === R + 1) rim.push(i); }
    cells.sort((p, q) => away(p) - away(q));
    const damp = .35 + rng() * .24, air = Array.from({ length: 9 }, () => 10 ** (rng() < .45 ? -4 + rng() * 1.2 : -2.9 + rng() * 1.1));
    let a = new Float32Array(N * N).fill(damp), b = new Float32Array(N * N).fill(damp), far = 0; const ice = new Float32Array(N * N), wet = new Uint8Array(N * N);
    const freeze = (i) => { ice[i] = 1; wet[i] = 1; for (const d of near) wet[i + d] = 1; far = Math.max(far, away(i)); };
    a[mid * N + mid] = 1; freeze(mid * N + mid);
    for (let step = 0; far < R - 5 && step < 2400; step++) {
      const more = air[Math.min(8, Math.floor(far / R * 9))], edge = Math.min(R, far + 14), until = 3 * edge * (edge + 1) + 1;      // further out the air has not noticed yet
      for (let k = 0; k < until; k++) { const i = cells[k], w = wet[i], u = w ? 0 : a[i]; let sum = 0; for (let n = 0; n < 6; n++) { const j = i + near[n]; if (!wet[j]) sum += a[j]; } b[i] = u + .5 * (sum / 6 - u) + (w ? a[i] + more : 0); }
      for (let k = 0; k < until; k++) { const i = cells[k]; if (!ice[i] && b[i] >= 1) freeze(i); }
      [a, b] = [b, a]; if (step % 4 === 3) yield;
    }
    // Drawn as clear ice: a rounded relief, bright where it faces the light and blue where it turns away.
    const soften = (from) => { const to = new Float32Array(N * N); for (const i of cells) { let sum = from[i] * 3; for (const d of near) sum += from[i + d]; to[i] = sum / 9; } return to; };
    const thick = soften(soften(a.map((v, i) => (ice[i] ? Math.min(1.3, Math.max(0, v - 1)) : 0)))), body = soften(ice); yield;
    const canvas = document.createElement('canvas'), S = canvas.width = canvas.height = Math.round(116 * Math.min(2, window.devicePixelRatio || 1)), g = canvas.getContext('2d'), out = g.createImageData(S, S), turn = rng() * 1.05, c = Math.cos(turn), z = Math.sin(turn);
    const ease = (p, q, v) => { const t = Math.min(1, Math.max(0, (v - p) / (q - p))); return t * t * (3 - 2 * t); }, H = new Float32Array(S * S), K = new Float32Array(S * S), T = new Float32Array(S * S);
    const read = (field, q, r) => { const i = Math.floor(q), j = Math.floor(r), f = q - i, h = r - j, at = j * N + i; return (field[at] * (1 - f) + field[at + 1] * f) * (1 - h) + (field[at + N] * (1 - f) + field[at + N + 1] * f) * h; };
    for (let y = 0; y < S; y++) { for (let x = 0; x < S; x++) {
      const u = (x / S * 2 - 1) * 1.04 * R * .95, v = (y / S * 2 - 1) * 1.04 * R * .95, X = u * c + v * z, r = (v * c - u * z) / .8660254, q = X - r / 2; if (Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) > R) continue;
      const i = y * S + x; K[i] = read(body, q + mid, r + mid); T[i] = read(thick, q + mid, r + mid); H[i] = ease(.28, .92, K[i]) * .62 + T[i] * .75;
    } if (y % 24 === 23) yield; }
    for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) {
      const i = y * S + x, al = ease(.36, .58, K[i]); if (!al) continue;
      const light = ((H[i + 1] - H[i - 1]) * .62 + (H[i + S] - H[i - S]) * .78) * S / 26, hi = ease(.05, .75, light), lo = ease(.05, .75, -light) * .62, o = i * 4;
      const tone = (p, d) => ((p * (1 - lo) + d * lo) * (1 - hi) + hi) * 255;
      out.data[o] = tone(.88, .30); out.data[o + 1] = tone(.94, .44); out.data[o + 2] = tone(.99, .60); out.data[o + 3] = al * Math.min(.97, .32 + .30 * Math.min(1, T[i]) + hi * .70 + lo * .64 + .18 * Math.exp(-(((K[i] - .48) / .1) ** 2))) * 255;
    }
    g.putImageData(out, 0, 0); return canvas;
  }
  function catching() {
    const COVERED = 'a, button, input, summary, p, h1, h2, h3, li, img, figure, .card, .pet-dock, .season-panel';
    let next = null, growing = false, wanted = false, held = null, timer = 0, x = 0, y = 0, from = [0, 0];
    const prepare = () => {
      if (growing || next || !isDay()) return; growing = true; const work = grow(Math.random);
      // In the idle moments of the page, but not for ever: a busy one has few of them. And at once when a hand is already waiting.
      const soon = () => { if (wanted) window.setTimeout(go, 4); else if (window.requestIdleCallback) window.requestIdleCallback(go, { timeout: 160 }); else window.setTimeout(go, 40); };
      const go = (rest) => { if (document.hidden) { window.setTimeout(go, 1500); return; } const until = performance.now() + (wanted ? 9 : Math.min(7, Math.max(4, rest?.timeRemaining?.() ?? 4))); do { const one = work.next(); if (one.done) { next = one.value; growing = false; if (wanted) { wanted = false; come(); } return; } } while (performance.now() < until); soon(); };
      soon();
    };
    const lose = (blown) => {
      window.clearTimeout(timer); if (!held) return; const { box, flake, coming } = held; held = null; root.style.cursor = '';
      if (blown) { coming.cancel(); const [dx, dy] = blown; box.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translate(${dx * 5}px, ${dy * 5 + 60}px) rotate(${dx > 0 ? 90 : -90}deg) scale(.5)` }], { duration: 620, easing: 'cubic-bezier(.2, .6, .4, 1)', fill: 'forwards' }).finished.then(() => box.remove(), () => box.remove()); return; }
      // It melts in the warmth of the hand and leaves a drop, for a moment.
      const drop = document.createElement('i'); box.append(drop);
      flake.animate([{ opacity: 1, transform: 'none', filter: 'blur(0)' }, { opacity: .7, transform: 'scale(.86)', filter: 'blur(.4px)', offset: .5 }, { opacity: 0, transform: 'scale(.34)', filter: 'blur(2px)' }], { duration: 1700, easing: 'ease-in', fill: 'forwards' });
      drop.animate([{ opacity: 0, transform: 'scale(.2)' }, { opacity: 1, transform: 'none', offset: .5 }, { opacity: 1, transform: 'none', offset: .72 }, { opacity: 0, transform: 'translateY(26px) scale(.8, 1.15)' }], { duration: 3000, delay: 500, easing: 'ease-in-out', fill: 'both' }).finished.then(() => box.remove(), () => box.remove());
    };
    const come = () => {
      if (held || !isDay() || still() || busy()) return; if (!next) { wanted = true; prepare(); return; }      // it comes as soon as it has grown
      if (document.elementFromPoint(x, y)?.closest(COVERED)) return;
      const box = document.createElement('div'); box.className = 'in-hand'; box.setAttribute('aria-hidden', 'true'); box.style.left = `${x}px`; box.style.top = `${y}px`; const flake = next; next = null; box.append(flake); document.body.append(box); from = [x, y];
      const coming = flake.animate([{ opacity: 0, transform: 'translate(-84px, -210px) rotate(-120deg) scale(.08)' }, { opacity: 1, transform: 'translate(-20px, -112px) rotate(-64deg) scale(.24)', offset: .42 }, { opacity: 1, transform: 'translate(-26px, -34px) rotate(-22deg) scale(.66)', offset: .76 }, { opacity: 1, transform: 'none' }], { duration: 2300, easing: 'cubic-bezier(.3, .1, .3, 1)' });
      const mine = held = { box, flake, coming }; coming.finished.then(() => { if (held !== mine) return; root.style.cursor = 'none'; timer = window.setTimeout(lose, 5200); }, () => {}); quietly(prepare, 1200);
    };
    const wait = (ms) => { window.clearTimeout(timer); timer = window.setTimeout(come, ms); };
    window.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch') return; const dx = event.clientX - x, dy = event.clientY - y; x = event.clientX; y = event.clientY;
      if (held) { if (Math.hypot(x - from[0], y - from[1]) > 16) { lose([dx, dy]); wait(1500); } return; }
      wanted = false; if (Math.hypot(dx, dy) > 1.5) wait(900);
    }, { passive: true });
    root.addEventListener('pointerleave', () => { window.clearTimeout(timer); }); window.addEventListener('scroll', () => { if (held) lose([0, -8]); else window.clearTimeout(timer); }, { passive: true });
    document.addEventListener('click', (event) => { if (event.target.closest(COVERED) || held) return; const sea = document.querySelector('.sea')?.getBoundingClientRect().top ?? 1e6; if (event.clientY > sea + 60) return; x = event.clientX; y = event.clientY; window.setTimeout(come, 460); });
    new MutationObserver(() => { if (!isDay()) lose([0, 6]); else prepare(); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    quietly(prepare, 2600);
  }

  afterPaint(() => {
    snow = falling(); if (!snow) { plain(); return; }
    if (!soft && !reduced.matches) catching();
    let theme = root.dataset.theme;
    const turn = () => { if (theme !== root.dataset.theme) { theme = root.dataset.theme; for (const layer of settled) layer.dirty = true; nightfall(false); } wake(); };
    window.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch') return;
      if (s.x > -900) { s.px = Math.max(-90, Math.min(90, s.px + (event.clientX - s.x) * .5)); s.py = Math.max(-90, Math.min(90, s.py + (event.clientY - s.y) * .5)); }
      const force = Math.min(1, Math.hypot(event.clientX - s.x, event.clientY - s.y) / 26);
      s.x = event.clientX; s.y = event.clientY; s.near = 1;
      if (still()) return;
      for (const layer of settled) { const r = layer.host.getBoundingClientRect(); if (event.clientY > r.top - 30 && event.clientY < r.bottom + 10) { layer.brush(event.clientX - r.left, event.clientY - r.top, force); if (layer.dirty) wake(); } }
    }, { passive: true });
    window.addEventListener('scroll', () => { if (!raf) wake(); }, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(() => { stale = true; if (!raf) wake(); }).observe(document.body);
    document.addEventListener('visibilitychange', wake);
    new MutationObserver(turn).observe(root, { attributes: true, attributeFilter: ['data-theme', 'class'] });
    // At night a breath of wind now and then lifts a little snow off the letters.
    window.setInterval(() => { if (isDay() || still() || hush > 0 || document.hidden || !settled.length) return; const layer = settled[Math.floor(Math.random() * Math.min(3, settled.length))]; if (layer.shed()) wake(); }, 9000);
    nightfall(true); turn();
    const holder = document.querySelector('.sea');
    if (holder) {
      ice = fractures(holder);
      document.addEventListener('click', (event) => {
        if (event.target.closest('a, button, input, .pet-dock')) return;
        const r = holder.getBoundingClientRect(), foot = document.querySelector('.footer').getBoundingClientRect().top - 40;
        if (event.clientY > r.top && ice.hit(event.clientX - r.left, event.clientY - r.top, foot - r.top)) wake();
      });
      // The lake is painted when it comes near, or once the page has long been quiet.
      const lake = freeze(holder); let near = false, soon = 0; const again = () => { window.clearTimeout(soon); soon = window.setTimeout(() => { if (near) lake.paint(); }, 120); };
      new IntersectionObserver((seen) => { if (seen.some((one) => one.isIntersecting)) { near = true; again(); } }, { rootMargin: '60% 0px' }).observe(holder);
      quietly(lake.prepare, 2200); quietly(() => { near = true; lake.paint(); }, 6500); window.setInterval(again, 60000);
      window.addEventListener('resize', again, { passive: true }); new MutationObserver(again).observe(root, { attributes: true, attributeFilter: ['data-theme'] }); }
    // Letters can only be measured once their typeface is there.
    (document.fonts?.ready || Promise.resolve()).then(() => quietly(settle));
    let resizing = 0;
    window.addEventListener('resize', () => { window.clearTimeout(resizing); resizing = window.setTimeout(() => { settled.forEach((layer) => layer.measure()); wake(); }, 180); }, { passive: true });
  });
})();
