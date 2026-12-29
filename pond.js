/* Spring and autumn. Loaded by script.js from March to May, and in October and November.
   The page is still water seen from above, with the bank mirrored along its upper edge.
   Spring: cherry petals drift on it and gather in rafts, and part for the pointer; by night
   the moon lies in the water. Autumn: the water rests. Maple leaves come down one at a time,
   and every one that lands sends out rings. The goldfish swims underneath in both. */
(() => {
  'use strict';
  const root = document.documentElement, season = root.dataset.season, spring = season === 'spring';
  if (!spring && season !== 'autumn') return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const base = new URL('.', document.currentScript?.src || location.href);
  const sky = document.querySelector('.sky'), main = document.querySelector('main');
  const TAU = Math.PI * 2;
  const isDay = () => root.dataset.theme === 'day';
  let soft = false;                            // no graphics hardware: one still picture instead of a stuttering film
  const still = () => soft || reduced.matches || root.classList.contains('is-still') || root.classList.contains('is-covered');
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const bell = (x) => Math.exp(-x * x);
  // Nothing here may hold up the page: scenes start after the first paint, programs compile in the
  // background, and what lies further down the page is laid out while nobody scrolls or clicks.
  const afterPaint = (fn) => requestAnimationFrame(() => window.setTimeout(fn, 0));
  let touched = 0; for (const type of ['scroll', 'wheel', 'touchmove', 'pointerdown', 'keydown']) window.addEventListener(type, () => { touched = performance.now(); }, { passive: true });
  const quietly = (fn, wait = 0) => { const look = () => { if (performance.now() - touched < 450 || document.hidden) window.setTimeout(look, 300); else (window.requestIdleCallback || ((go) => go()))(fn, { timeout: 1500 }); }; window.setTimeout(look, wait); };
  // Without WebGL there is no water to paint; the page keeps its ordinary look then.
  const plain = () => { root.dataset.season = 'plain'; window.dispatchEvent(new Event('resize')); };
  if (!sky || !main || !window.WebGL2RenderingContext) { plain(); return; }
  const random = (seed) => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let n = Math.imul(seed ^ seed >>> 15, 1 | seed); n ^= n + Math.imul(n ^ n >>> 7, 61 | n); return ((n ^ n >>> 14) >>> 0) / 4294967296; };

  /* ---------- The water ---------- */
  const DROPS = 8;
  // Rings: a short train of waves that widens and dies away. The same in the water and for what floats on it.
  const RINGS = `
  uniform vec4 drops[${DROPS}]; uniform float rings;
  vec3 ring(vec2 p) {
    vec3 sum = vec3(0.); if (rings < .5) return sum;
    for (int i = 0; i < ${DROPS}; i++) {
      vec4 d = drops[i]; if (d.w <= 0.) continue;
      vec2 q = p - d.xy; float r = length(q) + .001, front = 6. + 62. * d.z, wide = 9. + 15. * d.z, away = (r - front) / wide; if (abs(away) > 3.) continue;
      float wave = cos((r - front) * .30 / (1. + .32 * d.z)) * exp(-away * away) * smoothstep(0., 9., r) * d.w * exp(-d.z * .92);
      sum += vec3(q / r * wave, wave);
    }
    return sum;
  }`;
  const WHOLE = `#version 300 es
  void main() { gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1., 0., 1.); }`;
  const WATER = `#version 300 es
  precision highp float;
  uniform sampler2D grain; uniform vec2 view; uniform float dpr, time, slide, bank, night;
  out vec4 color;
  ${RINGS}
  vec4 noise4(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return textureLod(grain, (i + f + .5) / 256., 0.); }
  float fbm(vec2 p) { return (noise4(p).x + .5 * noise4(p * 2.03 + 3.7).y + .25 * noise4(p * 4.1 + 9.2).z) / 1.75; }
  vec3 stops(vec3 a, vec3 b, vec3 c, vec3 d, float m, float n, float v) { return v < m ? mix(a, b, v / m) : v < n ? mix(b, c, (v - m) / (n - m)) : mix(c, d, clamp((v - n) / (1. - n), 0., 1.)); }
  // Slow, long ripples, seen at a slant. They breathe rather than travel.
  float swell(vec2 p) {
    vec4 a = noise4(p / vec2(420., 122.) + vec2(time * .011, time * .006)), b = noise4(p / vec2(168., 44.) - vec2(time * .017, time * .010) + 7.);
    float s = .5 + .5 * sin(time * .16); return mix(a.x, a.y, s) + .34 * mix(b.x, b.z, 1. - s);
  }
  void main() {
    vec2 p = vec2(gl_FragCoord.x, view.y * dpr - gl_FragCoord.y) / dpr, u = p + vec2(0., slide);
    float h = swell(u); vec2 g = clamp(vec2(swell(u + vec2(6., 0.)) - h, swell(u + vec2(0., 5.)) - h) * vec2(4.6, 5.6), -1., 1.) * .5;
    vec3 r = ring(p); vec2 b = g + r.xy * .34;
    float v = p.y / view.y + g.y * .15; vec3 c;
    float x = p.x + 1440. - view.x;            // measured from the right edge, on whatever screen
#ifdef SPRING
    // blossoms on the bank, upside down: soft clouds of them
    vec2 w = u + b * vec2(46., 64.);
    float m = w.y > 400. ? 0. : smoothstep(.46, .74, fbm(w / vec2(236., 150.) + 21.3) + .40 * smoothstep(330., -40., w.y) - .10 * bank * exp(-pow((w.x - view.x * .39) / 330., 2.))) * smoothstep(400., 110., w.y);
    float tuft = m > 0. ? .96 + .16 * (fbm(w / 38. + 5.) - .5) : 1.;
    if (night < .5) {
      c = stops(vec3(.875, .914, .918), vec3(.827, .878, .882), vec3(.765, .831, .839), vec3(.710, .788, .800), .4, .75, v);
      c = mix(c, vec3(.953, .812, .847) * tuft, m * .62);
    } else {
      c = stops(vec3(.043, .102, .169), vec3(.039, .090, .149), vec3(.031, .075, .125), vec3(.024, .059, .102), .35, .75, v);
      c = mix(c, vec3(.435, .392, .502) * tuft, m * .30);
      // the moon in the water, its light broken by the ripples further down
      if (u.y < 1000.) {
      vec2 o = vec2(view.x * .785, 132.); float way = p.x - o.x;
      float wob = b.x * 150. + 30. * (noise4(vec2(3., u.y / 19. - time * .05)).x - .5) * smoothstep(150., 420., u.y), beam = exp(-pow((way + wob) / (30. + u.y * .055), 2.));
      float broken = smoothstep(.36, .66, noise4(vec2(p.x / 150. + time * .02, u.y / 8.2 - time * .10)).x * .72 + .28 * noise4(vec2(p.x / 60., u.y / 4.1 + time * .16)).y);
      float lane = beam * (.18 + .82 * broken) * smoothstep(560., 150., u.y) * smoothstep(60., 170., u.y);
      float edge = b.x * 9. + 4.6 * (noise4(vec2(1., u.y / 5.5 - time * .12)).z - .5) * smoothstep(118., 166., u.y), away = length(vec2(way + edge, (u.y - o.y) * 1.02 + b.y * 9.));
      float disk = smoothstep(38.6, 36., away), halo = exp(-pow(length(vec2(way, u.y - o.y)) / 150., 1.3));
      c = 1. - (1. - c) * (1. - vec3(.561, .690, .800) * halo * .30);
      c = 1. - (1. - c) * (1. - vec3(.875, .914, .941) * max(disk > 0. ? disk * (.80 + .16 * fbm(p / 26.)) : 0., lane * .42));
      }
    }
    float glint = mix(.105, .045, night), shade = mix(.035, .016, night); vec3 shine = night > .5 ? vec3(.369, .525, .651) : vec3(1.);
#else
    // maples on the bank, upside down: long soft hangings of colour
    vec2 w = u + b * vec2(60., 150.); float at = w.x / view.x;
    float reach = (72. + 265. * (1. - smoothstep(0., .36, at)) + 540. * pow(smoothstep(.50, 1.04, at), 1.15)) * (.75 + .5 * noise4(vec2(w.x / 130., 12.)).x) * bank;
    float crown = 0., fine = 0., m = 0., hue = 0.;
    if (w.y < reach * 1.64) {
    crown = fbm(w / vec2(120., 180.) + 21.); fine = fbm(w / vec2(27., 62.) + 4.);
    m = smoothstep(1.16, .16, w.y / max(reach, 1.) + .78 * (crown - .5) + .16 * (fine - .5)) * smoothstep(-100., 110., u.y);
    hue = smoothstep(.30, .72, noise4(w / vec2(230., 270.) + 33.).x * .8 + .2 * crown);
    }
    if (night < .5) {
      c = stops(vec3(.851, .894, .918), vec3(.804, .859, .886), vec3(.737, .804, .839), vec3(.667, .749, .792), .4, .75, v);
      c = mix(c, stops(vec3(.760, .250, .250), vec3(.820, .325, .270), vec3(.865, .420, .315), vec3(.885, .490, .360), .4, .75, hue) * (.86 + .30 * fine), m * .50);
    } else {
      c = stops(vec3(.039, .078, .125), vec3(.034, .070, .112), vec3(.027, .055, .090), vec3(.020, .043, .075), .4, .75, v);
      float lamp = .34 + .74 * smoothstep(.34, .74, noise4(w / vec2(280., 260.) + 55.).y);
      c = mix(c, stops(vec3(.420, .070, .095), vec3(.600, .125, .105), vec3(.730, .205, .120), vec3(.790, .290, .145), .4, .75, hue) * (.78 + .5 * fine) * lamp, m * .74);
      // stars, broken by the ripples; none where the trees stand
      vec2 s = (u + b * vec2(26., 40.)) / 84., cell = floor(s); vec4 k = texelFetch(grain, ivec2(mod(cell, 256.)), 0);
      if (k.x > .52) { vec2 q = (s - cell - .15 - .7 * k.yz) * 84.; float size = mix(.75, 1.5, k.w * k.w); c += vec3(.78, .87, 1.) * exp(-dot(q, q) / (size * size)) * (.20 + .62 * k.w) * (.55 + .45 * sin(time * (.5 + k.y) + k.z * 40.)) * (1. - m) * (1. - .55 * smoothstep(.2, 1., p.y / view.y)); }
    }
    float glint = mix(.095, .022, night), shade = mix(.035, .012, night); vec3 shine = night > .5 ? vec3(.62, .60, .62) : vec3(1.);
#endif
    c += shine * smoothstep(.05, .95, -g.y * 2.) * glint - smoothstep(.05, .95, g.y * 2.) * shade;
    c += r.z > 0. ? shine * r.z * mix(.125, .115, night) : vec3(r.z * mix(.065, .026, night));
    c += vec3(.012, .014, .016) * night + (texelFetch(grain, ivec2(gl_FragCoord.xy) & 255, 0).x - .5) / 200.;      // hides the steps between so few tones
    color = vec4(c, 1.);
  }`;

  /* ---------- What floats ---------- */
  // Twelve numbers for each: place, size, angle; tilt, picture, height above the water; tone, opacity.
  const FLOATS = `#version 300 es
  precision highp float;
  layout(location = 0) in vec4 a; layout(location = 1) in vec4 b; layout(location = 2) in vec4 c;
  uniform vec2 view, shift; uniform float time, scroll, shadow, night, sway;
  out vec2 uv; out vec2 spot; out vec4 tone; flat out vec4 frame; flat out float lod;
  ${RINGS}
  void main() {
    vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1., p = a.xy, q = p + vec2(0., scroll);
    float rest = 1. - min(b.w * 6., 1.), seed = fract(b.x * 91.7 + b.y * 53.3) * 6.2832;
    // the current carries neighbours along together, so a raft bends but holds
    p += rest * sway * vec2(sin(q.y * .0061 + time * .13) + .6 * sin(q.x * .0043 - time * .17 + 2.), .7 * sin(q.x * .0052 + time * .11) + .4 * sin(q.y * .009 - time * .19));
    p += ring(p).xy * rest * 9.;
    float turn = a.w + rest * .055 * sin(time * (.5 + .4 * fract(seed)) + seed);
    vec2 tilt = b.xy * (1. + rest * .035 * sin(time * .9 + seed * 2.));
    float co = cos(turn), si = sin(turn), grow = 1. + b.w * .62 + shadow * (.05 + b.w * .9);
    vec2 o = corner * a.z * .5 * grow * tilt; o = vec2(o.x * co - o.y * si, o.x * si + o.y * co);
    p += o + shift + (shadow > .5 ? vec2(0.) : -b.w * vec2(58., 132.));
    gl_Position = vec4(p / view * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
    #ifdef SPRING
      float flower = step(15.5, b.z), n = b.z - flower * 16., wide = mix(8., 4., flower);
      frame = vec4(mod(n, wide) / wide, flower > .5 ? .5 : floor(n / 8.) * .25, 1. / wide, mix(.25, .5, flower));
      float near = exp(-pow((a.x - view.x * .785) / 170., 2.) - pow((q.y - 150.) / 330., 2.));
      vec3 dark = vec3(.735, .785, .855) * (1. + .36 * near);
    #else
      frame = vec4(mod(b.z, 4.) * .25, floor(b.z / 4.) * .25, .25, .25);
      float near = exp(-pow((a.x - view.x + 110.) / 330., 2.) - pow((a.y - 330.) / 420., 2.));
      vec3 dark = vec3(1.08, .90, .84) * (.66 + .34 * near);
    #endif
    uv = corner * .5 + .5; spot = corner; lod = shadow > .5 ? 1.5 : b.w * 1.5;
    tone = vec4(c.rgb * mix(vec3(1.), dark, night), c.a);
    if (shadow > .5) tone = vec4(b.w, 0., 0., c.a * mix(1., .5, min(b.w * 2., 1.)));
  }`;
  const INK = `#version 300 es
  precision highp float;
  in vec2 uv; in vec2 spot; in vec4 tone; flat in vec4 frame; flat in float lod;
  uniform sampler2D sheet; uniform float shadow; uniform vec4 dusk;
  out vec4 color;
  void main() {
    vec4 t = texture(sheet, frame.xy + clamp(uv, .008, .992) * frame.zw, lod);
    if (shadow > .5) {                         // sharp under what lies on the water, a soft spot under what is still in the air
      float al = mix(t.a, .8 * exp(-dot(spot, spot) * 3.4) * smoothstep(1., .7, length(spot)), min(tone.x * 5., 1.)) * tone.a * dusk.a; color = vec4(dusk.rgb * al, al);
    } else color = vec4(t.rgb * tone.rgb, t.a) * tone.a;
  }`;

  const compile = (gl, vertex, fragment, done) => {
    const mark = (text) => text.replace('#version 300 es', `#version 300 es\n#define ${spring ? 'SPRING' : 'AUTUMN'}`);
    const program = gl.createProgram(), parts = [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].map(([type, text]) => { const part = gl.createShader(type); gl.shaderSource(part, mark(text)); gl.compileShader(part); gl.attachShader(program, part); return part; });
    gl.linkProgram(program);
    const later = gl.getExtension('KHR_parallel_shader_compile'), names = {};
    const look = () => {                       // asking for the result early would make the page wait for the driver
      if (gl.isContextLost()) return;
      if (later && !gl.getProgramParameter(program, later.COMPLETION_STATUS_KHR)) { window.setTimeout(look, 24); return; }
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.warn('Pond:', gl.getProgramInfoLog(program), parts.map((part) => gl.getShaderInfoLog(part)).join(' ')); return; }
      gl.useProgram(program); done((name) => (names[name] ??= gl.getUniformLocation(program, name)));
    };
    window.setTimeout(look, later ? 24 : 0);
  };
  const software = (gl) => { const info = gl.getExtension('WEBGL_debug_renderer_info'); return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))); };
  const context = (canvas, alpha) => canvas.getContext('webgl2', { alpha, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'low-power' });

  const s = { time: 40, drops: Array.from({ length: DROPS }, () => [0, 0, 9, 0]), next: 0, rings: false, quality: 1 };
  const at = { W: 0, H: 0, scroll: 0, sea: 1e6 }; let stale = true;
  function measure() {
    stale = false; at.W = root.clientWidth || window.innerWidth; at.H = window.innerHeight; at.scroll = window.scrollY;
    const sea = document.querySelector('.sea'); at.sea = sea ? sea.getBoundingClientRect().top + at.scroll : 1e6;
  }
  // Rings are kept in page coordinates, so they stay where they fell while the page moves.
  const circles = new Float32Array(DROPS * 4);
  const spread = () => { s.drops.forEach(([x, y, age, force], i) => { circles.set([x, y - at.scroll, age, force], i * 4); }); return circles; };
  function drop(x, y, force) { s.drops[s.next] = [x, y, 0, force]; s.next = (s.next + 1) % DROPS; s.rings = true; }

  function surface() {
    const canvas = document.createElement('canvas'); canvas.className = 'pond-water';
    const gl = context(canvas, false); if (!gl) return null;
    if (software(gl)) { soft = true; s.quality = .6; }
    let u = null, W = 0, H = 0, q = 0, dpr = 1, lit = null;
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    let seed = 90121; const table = new Uint8Array(256 * 256 * 4); for (let i = 0; i < table.length; i++) { seed = Math.imul(seed ^ seed >>> 15, 1 | seed) + 0x6D2B79F5 | 0; table[i] = (seed ^ seed >>> 13) >>> 24; }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, table);
    for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, key, gl.LINEAR);
    compile(gl, WHOLE, WATER, (it) => { u = it; wake(); });
    sky.append(canvas); canvas.addEventListener('webglcontextlost', () => canvas.remove());
    const home = document.querySelector('.hero') ? 1 : .74;
    return {
      draw() {
        if (!u) return false;
        const day = isDay();
        if (W !== at.W || H !== at.H || q !== s.quality || lit !== day) {      // by day there are soft edges only; the moon and the stars want more
          W = at.W; H = at.H; q = s.quality; lit = day; dpr = Math.min(window.devicePixelRatio || 1, day ? .8 : 1.25, Math.sqrt(1.5e6 / (W * H))) * q;
          canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); gl.viewport(0, 0, canvas.width, canvas.height);
        }
        gl.uniform2f(u('view'), W, H); gl.uniform1f(u('dpr'), dpr); gl.uniform1f(u('time'), s.time); gl.uniform1f(u('slide'), Math.min(at.scroll * .5, 1600)); gl.uniform1f(u('bank'), home);
        gl.uniform1f(u('night'), day ? 0 : 1); gl.uniform1f(u('rings'), s.rings ? 1 : 0); if (s.rings) gl.uniform4fv(u('drops'), spread());
        gl.drawArrays(gl.TRIANGLES, 0, 3); canvas.classList.add('is-ready'); return true;
      },
    };
  }

  /* ---------- Where things gather ---------- */
  const lattice = new Float32Array(65536); { const r = random(4711); for (let i = 0; i < 65536; i++) lattice[i] = r(); }
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), k = (m, n) => lattice[(n & 255) << 8 | m & 255], t = k(i, j), l = k(i, j + 1); return (t + (k(i + 1, j) - t) * a) * (1 - b) + (l + (k(i + 1, j + 1) - l) * a) * b; };
  const cloud = (x, y) => (noise(x, y) + .5 * noise(x * 2.03 + 5.2, y * 2.03 + 1.3) + .25 * noise(x * 4.1 + 9.7, y * 4.1 + 7.1)) / 1.75;
  const FIELDS = 15, MAX = 9000;
  // x, y at rest; how far it has been moved, and how fast; angle, spin; size, tilt, tilt, picture; tone.
  const X = 0, Y = 1, OX = 2, OY = 3, VX = 4, VY = 5, AN = 6, VA = 7, SIZE = 8, TX = 9, TY = 10, PIC = 11, RED = 12, GREEN = 13, BLUE = 14;
  const things = new Float32Array(MAX * FIELDS); let count = 0, laid = 0, job = 0, plan = null;
  // Text stays clear: everything readable on the first screen, and the footer, is measured and left open.
  function survey() {
    const hero = document.querySelector('.hero'), head = hero || document.querySelector('.page-hero') || document.querySelector('main section, main header, main article'), wrap = document.querySelector('.wrap') || main;
    const box = (node, pad) => { const r = node.getBoundingClientRect(); return r.width ? [r.left - pad, r.top + at.scroll - pad * .7, r.right + pad, r.bottom + at.scroll + pad * .7] : null; };
    const words = [...document.querySelectorAll('.hero h1, .hero-lead, .hero-actions, .avatar-orbit, .hero-down, .hero-note, .page-hero h1, .page-hero p, .page-hero .creature-toggle, .footer p, .footer a')].map((node) => box(node, node.matches('.footer *') ? 10 : 15)).filter(Boolean);
    const { left, right } = wrap.getBoundingClientRect(), inset = Math.max(0, parseFloat(getComputedStyle(wrap).paddingLeft) || 0), contents = document.querySelector('.article-toc')?.getBoundingClientRect(), stage = document.querySelector('.page-stage');
    return { words, top: (document.querySelector('.nav-shell')?.offsetHeight || 76) + 8, inner: 1440 - Math.min(205, at.W * .22), hero: Boolean(hero), end: head ? head.getBoundingClientRect().bottom + at.scroll : at.H, left: Math.min(left + inset, contents?.width ? contents.left : Infinity), right: right - inset, long: root.scrollHeight, sea: at.sea, W: at.W, stage: stage ? box(stage, 0) : null };
  }
  const clear = (x, y, near = 0) => { let k = 1; for (const [l, t, r, b] of plan.words) { const d = Math.hypot(Math.max(l - x, 0, x - r), Math.max(t - y, 0, y - b)); if (d < 26 + near) k = Math.min(k, ease(near * .4, 26 + near, d)); } return k; };
  function density(x, y) {
    const { W, end, left, right, sea, hero, stage, top, inner } = plan;
    const fx = x + 90 * (cloud(x / 330 + 41, y / 330) - .5) * 2, fy = y + 60 * (cloud(x / 260 + 7, y / 260 + 42) - .5) * 2, px = fx + 1440 - W, py = fy - end + 900;      // as on a screen of 1440 × 900
    const clump = ease(.40, .62, cloud(x / 150 + 61, y / (spring ? 63 : 85) + 11));
    let edge = 0, band = 0;
    if (hero) {
      const below = ease(end + 50, end - 30, y);
      edge = Math.max(ease(spring ? 690 : 735, spring ? 905 : 925, py + (spring ? .10 : -.12) * (fx - W / 2)) * below, ease(inner, 1450, px + .10 * (450 - fy) * (1450 - inner) / 215) * ease(end + 260, end - 140, y), spring ? ease(150, -20, fx + .42 * fy) * .9 : 0);
      if (spring) band = bell((py - (790 - .26 * (px - 300))) / 62) * .62 * below * ease(420, 760, px);
    } else {
      edge = ease(inner, 1450, px + .10 * (450 - fy) * (1450 - inner) / 215) * ease(end + 260, end - 60, y) * ease(right + 4, right + 44, x);      // the text keeps its column
      if (stage) band = bell((fy - stage[3] + 70) / 46) * .55 * ease(stage[0] - 60, stage[0] + 110, fx);
    }
    // along both margins of the page, away from the text
    const side = Math.max(ease(left - 34, left - 150, x), ease(right + 34, right + 150, x)) * ease(top - 8, top + 120, y); edge = Math.max(edge, side * (spring ? .50 : .42) * ease(.44, .62, cloud(x / 300 + 3, y / 420 + 77)));
    // at the end they lie against the line of the hours, as against a bank
    if (sea < 1e6) { const d = y - sea - 84; edge = Math.max(edge, d > 0 ? ease(0, 12, d) * ease(spring ? 190 : 230, 40, d + 46 * Math.cos((x / W - .5) * 4.4)) * .96 : 0); if (d < 0 && d > -70) edge *= ease(-14, -70, d); }
    if (y < top) return 0;
    const thin = y < end && (hero || stage && x > stage[0] + 60) ? .006 : 0;
    return Math.max(clamp((edge * 1.12 + band) * (.10 + .95 * clump)) ** 1.35, thin) * clear(x, y);
  }
  const CELL = 24, PER = spring ? 9.3 : 1.05;
  let dice = random(11);
  function add(x, y) {
    if (count >= MAX) return;
    const r = dice, i = count++ * FIELDS, t = things, bloom = spring && r() < .008, p = r();
    t[i + X] = x; t[i + Y] = y; t[i + OX] = t[i + OY] = t[i + VX] = t[i + VY] = t[i + VA] = 0; t[i + AN] = r() * TAU;
    const lum = .91 + .14 * r(), blush = spring && r() < .18;
    if (spring) { t[i + SIZE] = bloom ? 30 + 10 * r() : p < .35 ? 9 + 4 * r() : p < .85 ? 12 + 7 * r() : 18 + 5 * r(); t[i + TX] = bloom ? 1 : .55 + .45 * r(); t[i + TY] = bloom ? .95 : 1; t[i + PIC] = bloom ? 16 + Math.floor(r() * 4) : Math.floor(r() * 16); }
    else { t[i + SIZE] = (p < .42 ? 20 + 8 * r() : p < .84 ? 28 + 14 * r() : 42 + 16 * r()) * (at.W < 700 ? .86 : 1); t[i + TX] = .74 + .26 * r(); t[i + TY] = .8 + .2 * r(); t[i + PIC] = Math.floor(r() * 16); }
    t[i + RED] = lum; t[i + GREEN] = lum * (blush ? .90 : 1); t[i + BLUE] = lum * (blush ? .93 : 1);
  }
  // A strip of the page at a time, from the top down, so that things stay in order of height.
  function lay(until) {
    const { W } = plan;
    for (; laid < until && laid < plan.long; laid += CELL) for (let x = 0; x < W; x += CELL) {
      const q = density(x + CELL / 2, laid + CELL / 2); if (q < .001) continue;
      dice = random(Math.imul(x + 7, 73856093) ^ Math.imul(laid + 3, 19349663));      // every spot keeps its petals when the page below changes
      let n = 0; for (let l = Math.exp(-q * PER), k = dice(); k > l; k *= dice()) n++;
      for (; n > 0; n--) {
        const px = x + dice() * CELL, py = laid + dice() * CELL;
        if (!spring) { let near = 0; for (let j = count - 1; j >= 0 && j > count - 90; j--) { const o = j * FIELDS; if (Math.hypot(things[o] - px, things[o + 1] - py) < things[o + SIZE] * .62) near++; } if (near > (q > .6 ? 1 : 0)) continue; }
        add(px, py);
      }
    }
  }
  function arrange() {
    const turn = ++job; measure(); plan = survey(); count = 0; laid = 0;
    lay(at.scroll + at.H + 160);
    const more = () => { if (turn !== job) return; const from = performance.now(); while (laid < plan.long && performance.now() - from < 6) lay(laid + CELL); if (laid < plan.long) quietly(more, 30); };
    quietly(more, 300);
  }
  const first = (y) => { let a = 0, b = count; while (a < b) { const m = a + b >> 1; if (things[m * FIELDS + Y] < y) a = m + 1; else b = m; } return a; };

  /* ---------- Falling ---------- */
  const COVERED = 'a, button, input, summary, p, h1, h2, h3, li, img, figure, pre, table, dl, .card, .pet-dock, .article-toc';
  const air = []; let nextFall = 1.4;
  function fall() {
    const { W, H } = at;
    for (let k = 0; k < 18; k++) {
      const x = 14 + Math.random() * (W - 28), py = plan.top + 26 + Math.random() * (H - plan.top - 80), y = at.scroll + py;
      if (y > at.sea + 60 || clear(x, y, 20) < .99) continue;
      if ([[0, 0], [-26, -14], [30, 14]].some(([a, b]) => document.elementFromPoint(clamp(x + a, 1, W - 2), clamp(py + b, 1, H - 2))?.closest(COVERED))) continue;      // never onto text
      const i = count; if (i >= MAX) return; add(x, y); count = i;                 // borrows the way things are made
      const o = things.subarray(i * FIELDS, (i + 1) * FIELDS).slice(); if (!spring) o[SIZE] = Math.max(o[SIZE], 27);
      air.push({ o, age: 0, last: spring ? 6 + Math.random() * 2.5 : 5.2 + Math.random() * 1.8, stay: spring ? 34 : 46, spin: (Math.random() - .5) * (spring ? 2.2 : 1.5), phase: Math.random() * TAU, landed: false }); return;
    }
  }
  function drift(dt) {
    if ((nextFall -= dt) < 0) { nextFall = spring ? 1.5 + Math.random() * 1.9 : 3.4 + Math.random() * 3.4; if (air.length < 26) fall(); }
    for (let i = air.length - 1; i >= 0; i--) {
      const f = air[i]; f.age += dt;
      if (!f.landed && f.age >= f.last) { f.landed = true; if (Math.abs(f.o[Y] - at.scroll - at.H / 2) < at.H) drop(f.o[X], f.o[Y], spring ? .26 : .74); }
      if (f.landed) { f.o[X] += (spring ? 5.5 : 1.1) * dt; f.o[Y] += (spring ? 1.6 : .5) * dt; }
      else f.o[AN] += f.spin * dt * clamp((f.last - f.age) * 1.4);
      if (f.age > f.last + f.stay) air.splice(i, 1);
    }
  }

  function floating() {
    const canvas = document.createElement('canvas'); canvas.className = 'pond-floats'; canvas.setAttribute('aria-hidden', 'true');
    const gl = context(canvas, true); if (!gl) return null;
    let u = null, hung = false, W = 0, H = 0, q = 0, bare = false;
    const NUM = 12, data = new Float32Array((MAX >> 1) * NUM), buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, NUM * 4, i * 16); gl.vertexAttribDivisor(i, 1); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
    compile(gl, FLOATS, INK, (it) => { u = it; wake(); });
    (async () => {
      const url = new URL(`assets/pond/${season}.webp`, base); let image;
      if (navigator.userAgentData && window.createImageBitmap) image = await createImageBitmap(await (await fetch(url)).blob(), { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' });
      else { image = new Image(); image.src = url; await image.decode(); }
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image); gl.generateMipmap(gl.TEXTURE_2D); image.close?.();
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); hung = true; wake();
    })().catch(() => {});
    main.before(canvas); canvas.addEventListener('webglcontextlost', () => canvas.remove());
    const put = (n, t, i, x, y, height, alpha) => { const o = n * NUM; data[o] = x; data[o + 1] = y; data[o + 2] = t[i + SIZE]; data[o + 3] = t[i + AN]; data[o + 4] = t[i + TX]; data[o + 5] = t[i + TY]; data[o + 6] = t[i + PIC]; data[o + 7] = height; data[o + 8] = t[i + RED]; data[o + 9] = t[i + GREEN]; data[o + 10] = t[i + BLUE]; data[o + 11] = alpha; };
    return {
      draw(dt) {
        if (!u || !hung || !plan) return false;
        if (W !== at.W || H !== at.H || q !== s.quality) {
          W = at.W; H = at.H; q = s.quality; const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2.9e6 / (W * H))) * (q < .8 ? .75 : 1);
          canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); gl.viewport(0, 0, canvas.width, canvas.height);
        }
        let n = 0; const t = things, end = count, room = (MAX >> 1) - 40, { scroll } = at;
        for (let k = first(scroll - 180); k < end && n < room; k++) {
          const i = k * FIELDS; if (t[i + Y] > scroll + H + 180) break;
          if (dt > 0) move(i, dt);
          const x = t[i + X] + t[i + OX], y = t[i + Y] + t[i + OY] - scroll; if (y < -50 || y > H + 50) continue;
          put(n++, t, i, x, y, 0, 1);
        }
        for (const f of air) {
          const y = f.o[Y] - scroll; if (y < -160 || y > H + 160) continue;
          // comes down in slow swings; the swings narrow towards the water
          const height = f.landed ? 0 : 1 - f.age / f.last, swing = Math.sin(f.age * (spring ? 1.5 : 1.9) + f.phase) * Math.min(1, height * 2.4) * (spring ? 22 : 34), tilt = Math.cos(f.age * (spring ? 1.5 : 1.9) + f.phase) * Math.min(1, height * 3), was = f.o[TX];
          f.o[TX] = was * (1 - .42 * tilt * tilt); put(n++, f.o, 0, f.o[X] + swing, y, height, Math.min(1, f.age * .9, (f.last + f.stay - f.age) / 6)); f.o[TX] = was;
        }
        // With nothing on the screen there is no layer for the browser to put on top of the page.
        if (!n) { if (!bare) { bare = true; canvas.style.visibility = 'hidden'; } return true; }
        if (bare) { bare = false; canvas.style.visibility = ''; }
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * NUM);
        const day = isDay();
        gl.uniform2f(u('view'), W, H); gl.uniform1f(u('time'), s.time); gl.uniform1f(u('scroll'), scroll); gl.uniform1f(u('night'), day ? 0 : 1); gl.uniform1f(u('sway'), spring ? 8 : 2.2);
        gl.uniform1f(u('rings'), s.rings ? 1 : 0); if (s.rings) gl.uniform4fv(u('drops'), spread());
        if (spring) gl.uniform4f(u('dusk'), ...(day ? [.27, .39, .42, .20] : [.004, .02, .04, .40])); else gl.uniform4f(u('dusk'), ...(day ? [.20, .28, .33, .30] : [.002, .008, .02, .55]));
        gl.uniform1f(u('shadow'), 1); gl.uniform2f(u('shift'), spring ? 1.4 : 2.2, spring ? 3.2 : 5.2); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
        gl.uniform1f(u('shadow'), 0); gl.uniform2f(u('shift'), 0, 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
        canvas.classList.add('is-ready'); return true;
      },
    };
  }

  /* ---------- The pointer is a hand in the water ---------- */
  const hand = { x: -9999, y: -9999, vx: 0, vy: 0, near: 0, live: 0 };      // live: fades once it rests, and the petals come back
  const REACH = spring ? 96 : 84, BACK = spring ? .42 : .20, DRAG = spring ? 1.5 : 1.7, LIGHT = spring ? 1 : .62;
  function move(i, dt) {
    const t = things; let ox = t[i + OX], oy = t[i + OY], vx = t[i + VX], vy = t[i + VY];
    if (hand.near) {
      const dx = t[i + X] + ox - hand.x, dy = t[i + Y] + oy - at.scroll - hand.y;
      if (dx < REACH && dx > -REACH && dy < REACH && dy > -REACH) {
        const r = Math.hypot(dx, dy) + .01, own = REACH * (.62 + .38 * Math.sin(i * 1.7) ** 2);      // no two give way at the same distance
        if (r < own) {
          const f = (1 - r / own) ** 2 * LIGHT, speed = Math.hypot(hand.vx, hand.vy), out = f * (speed * 5.2 + 130 * hand.live) * dt;
          vx += dx / r * out + hand.vx * f * 2.6 * dt; vy += dy / r * out + hand.vy * f * 2.6 * dt; t[i + VA] += (dx * hand.vy - dy * hand.vx) / r * f * .032 * dt * 10;
        }
      }
    }
    if (vx || vy || ox || oy) {
      vx -= (ox * BACK + vx * DRAG) * dt; vy -= (oy * BACK + vy * DRAG) * dt; ox += vx * dt; oy += vy * dt;
      if (Math.abs(vx) + Math.abs(vy) < .02 && Math.abs(ox) + Math.abs(oy) < .05) vx = vy = ox = oy = 0;
      t[i + OX] = ox; t[i + OY] = oy; t[i + VX] = vx; t[i + VY] = vy;
    }
    if (t[i + VA]) { t[i + VA] = clamp(t[i + VA], -5, 5) * Math.exp(-1.5 * dt); t[i + AN] += t[i + VA] * dt; if (Math.abs(t[i + VA]) < .004) t[i + VA] = 0; }
  }
  // A touch or a click: the water springs away from it, and everything near goes along.
  function splash(x, y, force) {
    drop(x, y + at.scroll, force);
    for (let k = first(at.scroll + y - 230); k < count; k++) {
      const i = k * FIELDS, dx = things[i + X] + things[i + OX] - x, dy = things[i + Y] + things[i + OY] - at.scroll - y; if (things[i + Y] > at.scroll + y + 230) break;
      const r = Math.hypot(dx, dy) + .01; if (r > 170) continue; const f = (1 - r / 170) ** 1.5 * 210 * LIGHT * force;
      things[i + VX] += dx / r * f; things[i + VY] += dy / r * f; things[i + VA] += (dice() - .5) * 5 * (1 - r / 170);
    }
    wake();
  }

  /* ---------- Frames ---------- */
  let water = null, floats = null, raf = 0, last = 0, painted = 0, floated = 0, drawn = null, held = 0;
  // Fewer pixels where a machine is slow. If even the fewest do not help (a browser that allows only
  // thirty pictures a second, as phones do to save power), the pixels come back and stay.
  const pace = { sum: 0, n: 0, first: 0, done: false };
  function judge(gone) {
    if (pace.done || gone > .4) return;
    pace.sum += gone; if (++pace.n < 40) return;
    const mean = pace.sum / pace.n; pace.sum = pace.n = 0;
    if (mean < .027) { pace.first = 0; return; }
    pace.first ||= mean;
    if (s.quality > .45) s.quality *= .75; else { pace.done = true; if (mean > pace.first * .88) s.quality = 1; }
  }
  function frame(now) {
    raf = 0; if (document.hidden) return;
    if (now - last < 12) { next(); return; }                   // sixty a second are plenty on faster screens too
    const gone = (now - last) / 1000 || .016, dt = Math.min(.05, gone), quiet = still(), moving = window.scrollY !== at.scroll; last = now;
    if (stale || moving) measure();
    if (!quiet) {
      s.time += dt; hand.vx *= Math.exp(-7 * dt); hand.vy *= Math.exp(-7 * dt); hand.live *= Math.exp(-1.1 * dt); if (plan) drift(dt);
      if (s.rings) { s.rings = false; for (const d of s.drops) { d[2] += dt; if (d[3] * Math.exp(-.92 * d[2]) < .03) d[3] = 0; if (d[3] > 0) s.rings = true; } }
      judge(gone);
    }
    // Every new picture makes the browser put the whole screen together again. So both layers keep one
    // beat: at full speed under a hand or a scroll, half of it while something falls, a third at rest.
    const theme = root.dataset.theme, turned = drawn !== theme, size = at.W * 1e4 + at.H; held += quiet ? 0 : dt;
    const beat = quiet || moving || turned || hand.live > .3 ? 0 : s.rings || air.some((one) => !one.landed) ? 28 : 44;
    if (now - floated >= beat) {
      const wet = moving || s.rings ? 28 : at.scroll > at.H ? 120 : 60;                       // the water itself moves slowly, and further down there is little to see in it
      if (turned || (quiet ? moving && !soft || painted < 2 || water.drawnAt !== size : now - painted >= wet)) { if (water.draw()) { painted = now; water.drawnAt = size; } }
      floats.draw(held); held = 0; floated = now; if (painted) drawn = theme;
    }
    if (!quiet) next();
  }
  function next() { if (!raf && !document.hidden) raf = requestAnimationFrame(frame); }
  function wake() { if (!water || !floats) return; if (!raf) last = performance.now() - 16; next(); }

  let far = 0;
  window.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch' || still()) return;
    const { clientX: x, clientY: y } = event;
    if (hand.near) {
      const dx = x - hand.x, dy = y - hand.y; hand.vx = clamp(hand.vx * .6 + dx * 7, -900, 900); hand.vy = clamp(hand.vy * .6 + dy * 7, -900, 900); far += Math.hypot(dx, dy);
      if (far > 130) { far = 0; if (!event.target.closest?.(COVERED)) drop(x, y + at.scroll, clamp(Math.hypot(dx, dy) / 70, .10, .30)); }
    }
    hand.x = x; hand.y = y; hand.near = hand.live = 1;
  }, { passive: true });
  root.addEventListener('pointerleave', () => { hand.near = 0; });
  document.addEventListener('click', (event) => { if (!still() && plan && !event.target.closest(COVERED)) splash(event.clientX, event.clientY, 1); });
  window.addEventListener('scroll', wake, { passive: true });
  let width = 0, tall = 0, resizing = 0;
  const reflow = () => { stale = true; wake(); window.clearTimeout(resizing); resizing = window.setTimeout(() => {
    measure(); const long = root.scrollHeight;      // the lie of things is worked out again when the page has another shape
    if (width !== at.W || Math.abs(long - tall) > 2) { width = at.W; tall = long; arrange(); wake(); }
  }, 260); };
  window.addEventListener('resize', reflow, { passive: true });
  document.addEventListener('visibilitychange', wake); window.addEventListener('pageshow', wake); reduced.addEventListener?.('change', wake);
  new MutationObserver(wake).observe(root, { attributes: true, attributeFilter: ['data-theme', 'class'] });

  afterPaint(() => {
    measure(); water = surface(); floats = water && floating();
    if (!floats) { document.querySelector('.pond-water')?.remove(); water = null; plain(); return; }
    const begin = () => { arrange(); width = at.W; tall = root.scrollHeight; wake(); if (window.ResizeObserver) new ResizeObserver(reflow).observe(document.body); };
    // Text is measured with its own typeface, or petals would lie under the last words of a line.
    Promise.race([document.fonts?.ready ?? 0, new Promise((go) => window.setTimeout(go, 700))]).then(begin);
  });
})();
