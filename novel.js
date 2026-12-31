/* 2000. The site as a visual novel of that year, whatever the season outside.
   Everything on the screen is made of sixteen colours, chosen for each scene out of 4096, and
   a four by four dither, as on the machines those novels were written for. It is worked out
   live: the creatures of the site are constellations in the sky of each scene, Pearlfin
   stands in front of it, the sea moves line by line. Every page is a scene of its own. */
(() => {
  'use strict';
  const root = document.documentElement; if (root.dataset.season !== 'novel') return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const base = new URL('.', document.currentScript?.src || location.href), sky = document.querySelector('.sky'), main = document.querySelector('main');
  const still = () => reduced.matches || root.classList.contains('is-still') || root.classList.contains('is-covered');
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const when = () => (root.dataset.hour === 'day' ? 'dusk' : 'night');
  // Without WebGL there is no picture; the page keeps its ordinary look then.
  const plain = () => { root.dataset.theme = root.dataset.hour || root.dataset.theme; delete root.dataset.hour; root.dataset.season = 'plain'; window.dispatchEvent(new Event('resize')); };
  if (!sky || !main || !window.WebGL2RenderingContext) { plain(); return; }

  /* ---------- The scenes ---------- */
  // Sixteen colours each, three hexadecimal digits a colour. `focus`: what a narrow screen must not lose.
  const SCENES = {
    sea: { id: 0, focus: .70, tall: .55, dusk: '226ebc759112fd9cbbedeeaaa694381148ae222c89000fff', night: 'bab11212468d333dcd357fd9dab0012369bf967579000fff' },
    hill: { id: 1, focus: .70, dusk: '225959fd99bf113b79548114eef68d768648436337000fff', night: '236012fd99bf11400135711312568d446247eef679000fff' },
    room: { id: 2, focus: .74, dusk: '436b79ec8a9a8ef2246689be858124def68db76537000fff', night: '458dff1239be644fd96698ef66613511223535768d000fff' },
    train: { id: 3, focus: .52, dusk: '867edd5368352139bfe99c68958fc968d648435a89000fff', night: '346abd11212565978afc932635868d124478eef9bf000fff' },
    classroom: { id: 4, focus: .52, dusk: '646eba966c8921366bfdcd984349bf97ad97fdaeef000fff', night: '113589347fd94698aceef11222468d68b2361259bf000fff' },
    nagoya: { id: 5, focus: .47, dusk: 'a69213fda22468deef5369bed89747958757a88425000fff', night: '112eef8763469be68d011fd9124568235224545113000fff' },
    crossing: { id: 6, focus: .22, dusk: '747db5f32325eef96822343553668dfd99bff75b99000fff', night: '124f32fd968d112f7588aeef3451139bf001db5643000fff' },
  };
  const LIVES = { goldfish: 'sea', school: 'hill', nautilus: 'room', manta: 'train', jelly: 'classroom', stray: 'crossing' };
  const stage = document.querySelector('.hero-stage, .page-stage'), scene = document.querySelector('.about') ? 'nagoya' : document.querySelector('.latent-article') ? 'classroom' : LIVES[stage?.dataset.stage] || 'crossing', { id, focus } = SCENES[scene];

  /* ---------- The machine ---------- */
  const VERTEX = `#version 300 es
  void main() { gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1., 0., 1.); }`;
  const FRAGMENT = `#version 300 es
  precision highp float; precision highp int;
  #define SCENE ${id}
  uniform sampler2D cg, outside, fish, pearl; uniform vec2 res, off; uniform float scale, time, fade, night; uniform vec4 fishBox, pearlBox; uniform vec3 lab[16], rgb[16];
  out vec4 color;
  const int BAYER[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float lum(vec3 c) { return dot(c, vec3(.299, .587, .114)); }
  vec3 toLab(vec3 c) {
    c = mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c));
    vec3 x = vec3(dot(c, vec3(.412453, .357580, .180423)) / .950456, dot(c, vec3(.212671, .715160, .072169)), dot(c, vec3(.019334, .119193, .950227)) / 1.088754);
    x = mix(7.787 * x + 16. / 116., pow(max(x, 1e-5), vec3(1. / 3.)), step(.008856, x)); return vec3(116. * x.y - 16., 500. * (x.x - x.y), 200. * (x.y - x.z));
  }
  vec3 at(vec2 p) { return texture(cg, p / vec2(720., 450.)).rgb; }
  vec3 screen(vec3 a, vec3 b) { return 1. - (1. - a) * (1. - clamp(b, 0., 1.)); }
  // Lines of the picture pushed sideways one by one: how those machines made water.
  float raster(float y, float deep) { return floor(sin(y * .92 + time * 1.9) * (.5 + 2.4 * deep) + sin(y * .37 - time * 1.3) * 1.6 * deep + .5); }
  // A few stars take turns to be bright.
  vec3 twinkle(vec3 c, vec2 p, float low) {
    vec2 g = floor(p / 21.), f = p - g * 21. - 2. - 17. * vec2(hash(g + 3.), hash(g + 9.)); float turn = floor(time * .5 + hash(g) * 9.), on = step(.80, hash(g + turn * 1.7)) * step(p.y, low) * step(lum(c), .42);
    vec2 d = abs(f); float s = step(max(d.x, d.y), .75) + .62 * step(min(d.x, d.y), .6) * step(max(d.x, d.y), 1.9) * step(.55, hash(g + 5.)); return screen(c, vec3(.96, .95, 1.) * on * s);
  }
  // Behind some windows the light goes out for a while. A window is bright, with a dark wall beside it.
  vec3 lights(vec3 c, vec2 p, float beat) { return lum(c) > .5 && hash(floor(p / vec2(5.2, 6.2)) + floor(time * beat)) > .94 && min(lum(at(p - vec2(3.1, 0.))), lum(at(p + vec2(3.1, 0.)))) < .34 && lum(at(p + vec2(0., 7.))) < .75 ? c * .3 : c; }
  void main() {
    vec2 q = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y), p = (q - off) / scale; ivec2 cell = ivec2(q) & 3; vec3 c; float open = 1.;      // open: where a creature can be seen
  #if SCENE == 0
    float deep = clamp((p.y - 262.) / 90., 0., 1.), pole = step(min(abs(p.x - 560.), abs(p.x - 664.) - 2.), 9.); c = at(p + vec2(p.y > 264. && p.y < 356. ? raster(p.y, deep * smoothstep(356., 336., p.y)) * (1. - pole) : 0., 0.)); c = twinkle(c, p, 214.);
  #elif SCENE == 1
    c = twinkle(at(p), p, 280.);
    float run = mod(time, 19.) - 15.; if (run > 0. && run < 1.) { vec2 a = vec2(120. + 260. * run, 40. + 92. * run), d = p - a; float along = dot(d, vec2(-.943, -.333)), side = abs(dot(d, vec2(.333, -.943))); c = screen(c, vec3(1.) * step(0., along) * smoothstep(70., 0., along) * step(side, .8)); }
    open = step(p.y, 330.);
  #elif SCENE == 2
    c = at(p); vec2 t = (p - vec2(430., 176.)) / vec2(186., 132.); bool glass = t.x > 0. && t.x < 1. && t.y > 0. && t.y < 1.; open = glass ? 1. : 0.;
    if (glass) c += vec3(.02, .10, .14) * (.5 + .5 * sin(p.y * 1.9 - time * 3.)) * (1. - t.y * .5);
    if (p.x > 90. && p.x < 292. && p.y > 180. && p.y < 250.) c = lights(c, p, .31);
  #elif SCENE == 3
    vec4 f = texture(cg, p / vec2(720., 450.)); float jolt = step(.93, sin(time * 2.3)) * 1.; vec2 v = vec2((p.x + time * 44.) / 1440., (p.y - 52. + jolt) / 215.); vec3 o = texture(outside, v).rgb;
    float near = 860. - mod(time * 640., 3100.); o = mix(o, night > .5 ? vec3(.02, .03, .08) : vec3(.12, .07, .19), step(abs(p.x - near), 5.) + step(abs(p.y - 74. + (p.x - near) * .02), 1.)*0.); c = o * (1. - f.a) + f.rgb * f.a; open = step(f.a, .5) * step(p.y, 236.);
  #elif SCENE == 4
    float hang = smoothstep(26., 150., p.y) * step(p.y, 324.), w = 0.; w = max(w, smoothstep(118., 60., p.x)); w = max(w, smoothstep(166., 196., p.x) * smoothstep(252., 234., p.x)); w = max(w, smoothstep(460., 476., p.x) * smoothstep(548., 516., p.x)); w = max(w, smoothstep(628., 664., p.x));
    c = at(p + vec2(floor((sin(time * .8 + p.y * .011) * 3.4 + sin(time * 1.7 + p.y * .021) * 1.4) * hang * w + .5), 0.));
    vec2 g = floor((p + vec2(time * 3., -time * 2.)) / 38.), m = p + vec2(time * 3., -time * 2.) - g * 38. - 4. - 30. * vec2(hash(g), hash(g + 7.)); c = screen(c, (night > .5 ? vec3(.6, .7, 1.) : vec3(1., .92, .7)) * step(max(abs(m.x), abs(m.y)), .75) * step(.62, hash(g + 2.)) * step(96., p.y) * (.4 + .4 * sin(time + hash(g) * 20.)));
    vec2 k = mod(p - vec2(28., 40.), vec2(232., 900.)); open = step(k.x, 200.) * step(k.y, 262.) * (1. - step(.5, w)) * step(3., abs(k.x - 100.)) * step(2.4, abs(k.y - 82.));
  #elif SCENE == 5
    float deep = clamp((p.y - 312.) / 60., 0., 1.); c = at(p + vec2(p.y > 312. && p.y < 370. ? raster(p.y, .3 + .7 * deep) : 0., 0.)); c = twinkle(c, p, 150.); float r = length(p - vec2(346., 26.)); c = screen(c, vec3(1., .34, .28) * (step(r, 3.) + exp(-r / 7.) * .7) * step(0., sin(time * 2.4)));
    if (p.y > 170. && p.y < 300. && abs(p.x - 346.) > 60.) c = lights(c, p, .27);
  #else
    c = at(p); float turn = step(.5, fract(time / 1.12)); vec2 L[4] = vec2[4](vec2(104.3, 200.6), vec2(135.7, 200.6), vec2(421.3, 225.6), vec2(438.7, 225.6));
    for (int i = 0; i < 4; i++) { float on = (i & 1) == 0 ? turn : 1. - turn, big = i < 2 ? 1. : .56, r = length(p - L[i]); c = mix(c, r < 5.4 * big ? vec3(1., .52, .40) : vec3(1., .20, .15), on * step(r, 10. * big)); c = screen(c, vec3(1., .16, .12) * on * exp(-r / (17. * big)) * .8 * step(10. * big, r)); c = screen(c, vec3(1., .18, .14) * on * big * exp(-pow((p.x - L[i].x + raster(p.y, .6)) / 7., 2.)) * smoothstep(352., 372., p.y) * .5); }
    vec2 d = vec2(p.x + p.y * .22, p.y - time * 430.), g = floor(d / vec2(9., 64.)); float drop = step(.72, hash(g)) * step(abs(d.x - g.x * 9. - 4.), .6) * step(fract(d.y / 64.), .16 + .16 * hash(g + 4.)); c = screen(c, vec3(.62, .70, .86) * drop * .34); open = step(p.y, 200.);
  #endif
    vec2 u = (q - fishBox.xy) / fishBox.zw; if (u.x > 0. && u.y > 0. && u.x < 1. && u.y < 1.) c = screen(c, texture(fish, u).rgb * open * ${id === 2 ? 'vec3(.9, 1.6, 1.7)' : '1.7'});
    // Pearlfin, with the light of the scene on the side it comes from
    u = (q - pearlBox.xy) / pearlBox.zw; if (u.x > 0. && u.y > 0. && u.x < 1. && u.y < 1.) { vec4 a = texture(pearl, u); if (a.a > .5) { vec3 b = a.rgb / a.a * mix(vec3(.97, .92, 1.), vec3(.80, .88, 1.04), night) * mix(1.03, .80, smoothstep(.35, .95, u.y)); float rim = 1. - texture(pearl, u - vec2(3.2, 1.2) / pearlBox.zw).a; c = mix(b, mix(vec3(1., .87, .72), vec3(.88, .96, 1.), night), rim * .62); } }
    float push = float(BAYER[cell.y * 4 + cell.x]) / 16. - .47; if (lum(c) < .023) { c = vec3(0.); push = 0.; }      // the darkest things are plain black, not black with a pattern on it
    // The nearest of sixteen colours, after a push from the dither.
    vec3 want = toLab(clamp(c, 0., 1.)) + push * vec3(26., 15., 15.); float least = 1e9; int best = 0;
    for (int i = 0; i < 16; i++) { vec3 d = want - lab[i]; float e = dot(d * d, vec3(1.25, 1., 1.)); if (e < least) { least = e; best = i; } }
    color = vec4(floor(rgb[best] * fade * 15. + .5) / 15., 1.);
  }`;
  const canvas = document.createElement('canvas'); canvas.className = 'novel-scene';
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' }); if (!gl) { plain(); return; }
  const program = gl.createProgram(), parts = [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]].map(([type, text]) => { const part = gl.createShader(type); gl.shaderSource(part, text); gl.compileShader(part); gl.attachShader(program, part); return part; }); gl.linkProgram(program);
  const later = gl.getExtension('KHR_parallel_shader_compile'), names = {}, u = (name) => (names[name] ??= gl.getUniformLocation(program, name));
  const texture = (unit, linear, wrap) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, key, linear ? gl.LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); };
  texture(0, true); texture(1, true, true); texture(2, false); texture(3, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  const fill = (unit, source) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); };

  // Where the creature lives in each picture: left, top, size, in the points of the picture.
  const PLACE = { sea: [60, -22, 318], hill: [34, 8, 300], room: [436, 176, 132], train: [190, 34, 250], classroom: [270, 44, 220], crossing: [190, -6, 270], nagoya: [0, 0, 0] };
  const TALL = { train: .17, classroom: .20, crossing: .36 };                // and on a narrow screen: left, in widths of the screen
  const s = { scroll: 0, time: 20, fade: 0, want: 1, shown: '', dot: 2, w: 0, h: 0, scale: 1, off: [0, 0], fish: [0, 0, 0, 0], pearl: [0, 0, 0, 0] };
  let ready = false, raf = 0, last = 0, drawn = 0, stale = true;
  // One dot of the picture, in points of the screen. Everything drawn elsewhere for it keeps to the same dots.
  const dot = () => Math.max(2, Math.round(Math.min(window.innerWidth / 720, window.innerHeight / 450)));
  function measure() {
    stale = false; const W = root.clientWidth, H = window.innerHeight, k = s.dot = dot(), w = Math.ceil(W / k), h = Math.ceil(H / k); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); canvas.style.width = `${w * k}px`; canvas.style.height = `${h * k}px`; }
    s.w = w; s.h = h; const tall = w / h < 1.05, room = tall ? h * (W < 640 ? .62 : .84) : h; s.scale = Math.max(w / 720, room / 450); const spareX = w - 720 * s.scale, spareY = room - 450 * s.scale; s.off = [Math.round(clamp(w / 2 - (tall && SCENES[scene].tall || focus) * 720 * s.scale, spareX, 0)), Math.round(spareY * .5)];
    // Letters are made of whole dots of the screen, and no larger than the lines at the top and the bottom have room for.
    const ratio = window.devicePixelRatio || 1, phone = W < 640, whole = (size, how = Math.round) => Math.max(1, how(size * ratio) / ratio), letter = phone ? whole(1.1) : Math.min(k, whole(W / 590, Math.floor)); root.style.setProperty('--m', k); root.style.setProperty('--k', letter); root.style.setProperty('--d', phone ? letter : whole(letter * .7));
    if (stage) { const [x, y, size] = PLACE[scene], fixed = scene === 'room' || !tall, big = fixed ? size * s.scale * k : Math.min(W * .66, H * .34), left = fixed ? (s.off[0] + x * s.scale) * k : W * (TALL[scene] ?? .02), top = fixed ? (s.off[1] + y * s.scale) * k : H * .05, was = stage.style.cssText; stage.style.cssText = `left:${left.toFixed(0)}px;top:${top.toFixed(0)}px;width:${big.toFixed(0)}px;height:${big.toFixed(0)}px`; if (was !== stage.style.cssText) window.setTimeout(() => window.dispatchEvent(new Event('resize')), 0); }
  }
  const hexes = (text) => Array.from({ length: 16 }, (_, i) => [0, 1, 2].map((k) => parseInt(text[i * 3 + k], 16) / 15));
  const lab = (c) => { const l = c.map((v) => (v > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92)), f = (v) => (v > .008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116), x = f((l[0] * .412453 + l[1] * .357580 + l[2] * .180423) / .950456), y = f(l[0] * .212671 + l[1] * .715160 + l[2] * .072169), z = f((l[0] * .019334 + l[1] * .119193 + l[2] * .950227) / 1.088754); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
  const picture = async (name) => { const url = new URL(`assets/novel/${name}.webp`, base); if (navigator.userAgentData && window.createImageBitmap) return createImageBitmap(await (await fetch(url)).blob(), { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' }); const image = new Image(); image.src = url; await image.decode(); return image; };
  async function dress() {                    // the picture and the colours of the hour
    const name = when(); if (s.dressing === name) return; s.dressing = name; const [front, back] = await Promise.all([picture(`${scene}-${name}`), scene === 'train' ? picture(`${scene}-${name}-outside`) : null]).catch(() => []); if (!front || s.dressing !== name) return;
    fill(0, front); if (back) fill(1, back); const colours = hexes(SCENES[scene][name]); gl.useProgram(program); gl.uniform3fv(u('rgb'), colours.flat()); gl.uniform3fv(u('lab'), colours.map(lab).flat()); s.shown = name; wake();
  }
  function draw() {
    if (stale) measure(); gl.useProgram(program); gl.uniform2f(u('res'), s.w, s.h); gl.uniform2f(u('off'), ...s.off); gl.uniform1f(u('scale'), s.scale); gl.uniform1f(u('time'), s.time); gl.uniform1f(u('fade'), Math.round(s.fade * 6) / 6); gl.uniform1f(u('night'), s.shown === 'night' ? 1 : 0); gl.uniform4f(u('fishBox'), ...s.fish);
    const dock = document.querySelector('.pet-dock'), front = dock?.classList.contains('is-out') && root.clientWidth < 640, body = !front && dock?.querySelector('.pet-play')?.getBoundingClientRect();      // singing on a phone, she is in front of the words, and not in the picture
    if (body?.width) { const k = s.dot; s.pearl = [Math.round((body.left - body.width * .1875) / k), Math.round((body.top - body.height * .21154) / k), Math.round(body.width * 1.33333 / k), Math.round(body.height * 1.26923 / k)]; } else s.pearl = [0, 0, 0, 0];
    gl.uniform4f(u('pearlBox'), ...s.pearl); gl.drawArrays(gl.TRIANGLES, 0, 3); canvas.classList.add('is-ready');
  }
  function frame(now) {
    raf = 0; if (document.hidden || !ready || !s.shown) return; const quiet = still(), gone = now - last, fading = s.fade !== s.want;
    const along = window.scrollY !== s.scroll && s.pearl[2] && s.w < 330;      // on a phone she is part of the page, and has to keep up with it
    if (along) s.scroll = window.scrollY; else if (!quiet || fading ? gone < (fading ? 50 : window.scrollY > window.innerHeight ? 120 : 62) : false) { next(); return; }
    last = now; if (!quiet) s.time += Math.min(.2, gone / 1000); if (fading) s.fade = reduced.matches ? s.want : clamp(s.fade + Math.sign(s.want - s.fade) / 6); if (Math.abs(s.fade - s.want) < .01) s.fade = s.want; draw(); drawn = now;
    if (!quiet || s.fade !== s.want) next();
  }
  function next() { if (!raf && !document.hidden) raf = requestAnimationFrame(frame); }
  function wake() { stale = true; next(); }
  // What others draw for this picture: the creature (creatures.js) and Pearlfin (pet-sprite.js), each right after it is drawn.
  let taken = 0;
  window.novel = {
    dot, calm: 62,
    fish(source, zone) { if (!source) { s.fish = [0, 0, 0, 0]; } else { fill(2, source); const k = s.dot || dot(); s.fish = [Math.round(zone.x / k), Math.round(zone.y / k), Math.round(zone.cw / k), Math.round(zone.ch / k)]; } if (still()) next(); },
    pearl(source) { const now = performance.now(); if (now - taken < 55 || root.classList.contains('is-covered')) return; taken = now; fill(3, source); if (still()) next(); },
  };
  const start = () => {
    if (gl.isContextLost()) return; if (later && !gl.getProgramParameter(program, later.COMPLETION_STATUS_KHR)) { window.setTimeout(start, 20); return; }
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.warn('Novel:', gl.getProgramInfoLog(program), parts.map((part) => gl.getShaderInfoLog(part)).join(' ')); plain(); return; }
    gl.useProgram(program); ['cg', 'outside', 'fish', 'pearl'].forEach((name, i) => gl.uniform1i(u(name), i)); ready = true; const first = document.querySelector('.pet-fallback'); first?.decode?.().then(() => { if (!taken) { const roomy = document.createElement('canvas'), W = first.naturalWidth, H = first.naturalHeight; roomy.width = Math.round(W * 1.33333); roomy.height = Math.round(H * 1.26923); roomy.getContext('2d').drawImage(first, W * .1875, H * .21154); fill(3, roomy); } wake(); }, () => {}); wake();
  };
  /* ---------- Pictures of the projects, in sixteen colours of their own ---------- */
  function print(image) {
    const box = image.getBoundingClientRect(), k = s.dot, w = Math.round(box.width / k), h = Math.round(box.height / k); if (w < 8 || h < 8) return; const sheet = image.parentElement.querySelector('.novel-print') || document.createElement('canvas'); if (sheet.width === w && sheet.height === h && sheet.isConnected) return;
    sheet.className = 'novel-print'; sheet.setAttribute('aria-hidden', 'true'); sheet.width = w; sheet.height = h; const g = sheet.getContext('2d', { willReadFrequently: true }), grow = Math.max(w / image.naturalWidth, h / image.naturalHeight), [px, py] = getComputedStyle(image).objectPosition.split(' ').map((part) => parseFloat(part) / 100); g.imageSmoothingQuality = 'high'; g.drawImage(image, (w - image.naturalWidth * grow) * px, (h - image.naturalHeight * grow) * py, image.naturalWidth * grow, image.naturalHeight * grow);
    const data = g.getImageData(0, 0, w, h), d = data.data, n = w * h, labs = new Float32Array(n * 3); for (let i = 0; i < n; i++) labs.set(lab([d[i * 4] / 255, d[i * 4 + 1] / 255, d[i * 4 + 2] / 255]), i * 3);
    // Fourteen colours the picture is really made of, then black and white.
    const some = 1800, count = 14, mid = new Float32Array(48), sums = new Float32Array(count * 4), pick = (i) => Math.floor((i * .61803398875 % 1) * n) * 3; { const far = new Float32Array(some).fill(1e9); for (let c = 0, from = pick(1); c < count; c++) { mid.set(labs.subarray(from, from + 3), c * 3); let most = -1; for (let i = 0; i < some; i++) { const at = pick(i + 1), e = (labs[at] - mid[c * 3]) ** 2 + (labs[at + 1] - mid[c * 3 + 1]) ** 2 + (labs[at + 2] - mid[c * 3 + 2]) ** 2; if (e < far[i]) far[i] = e; if (far[i] > most) { most = far[i]; from = at; } } } } const near = (l, a, b, all) => { let best = 0, least = 1e9; for (let c = 0; c < all; c++) { const x = l - mid[c * 3], y = a - mid[c * 3 + 1], z = b - mid[c * 3 + 2], e = x * x * 1.25 + y * y + z * z; if (e < least) { least = e; best = c; } } return best; };
    for (let round = 0; round < 9; round++) { sums.fill(0); for (let i = 0; i < some; i++) { const at = pick(i + 1), c = near(labs[at], labs[at + 1], labs[at + 2], count) * 4; sums[c] += labs[at]; sums[c + 1] += labs[at + 1]; sums[c + 2] += labs[at + 2]; sums[c + 3]++; } for (let c = 0; c < count; c++) if (sums[c * 4 + 3]) for (let q = 0; q < 3; q++) mid[c * 3 + q] = sums[c * 4 + q] / sums[c * 4 + 3]; }
    mid.set([0, 0, 0, 100, 0, 0], 42); const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], colour = Array.from({ length: 16 }, (_, c) => { const y = (mid[c * 3] + 16) / 116, x = y + mid[c * 3 + 1] / 500, z = y - mid[c * 3 + 2] / 200, un = (t) => (t > .2069 ? t * t * t : (t - 16 / 116) / 7.787), X = un(x) * .950456, Y = un(y), Z = un(z) * 1.088754; return [3.240479 * X - 1.53715 * Y - .498535 * Z, -.969256 * X + 1.875991 * Y + .041556 * Z, .055648 * X - .204043 * Y + 1.057311 * Z].map((v) => Math.round(clamp(v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055) * 15) * 17); });
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, push = B[(y & 3) * 4 + (x & 3)] / 16 - .47, c = colour[near(labs[i * 3] + push * 20, labs[i * 3 + 1] + push * 11, labs[i * 3 + 2] + push * 11, 16)]; d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; } g.putImageData(data, 0, 0); if (!sheet.isConnected) image.after(sheet);
  }
  const prints = [...document.querySelectorAll('.showcase-media:not(.showcase-media--figure) img')], develop = (image) => { if (image.dataset.near && image.complete && image.naturalWidth) print(image); };
  if (prints.length) { const watch = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => { if (isIntersecting) { target.dataset.near = 'yes'; develop(target); } }), { rootMargin: '300px' }); let settle = 0; for (const image of prints) { watch.observe(image); image.addEventListener('load', () => develop(image)); } window.addEventListener('resize', () => { window.clearTimeout(settle); settle = window.setTimeout(() => prints.forEach(develop), 300); }, { passive: true }); }

  /* ---------- The words ---------- */
  const el = (tag, name, text) => { const node = document.createElement(tag); if (name) node.className = name; if (text) node.textContent = text; return node; };
  const store = (box, key, value) => { try { if (value === undefined) return JSON.parse(box.getItem(key)); box.setItem(key, JSON.stringify(value)); } catch { return null; } return null; };
  const COVERED = 'a, button, input, summary, .hero-links, h2, h3, li, img, figure, pre, table, dl, .card, .pet-dock, .season-panel, .novel-file, .novel-menu', here = location.pathname;
  const said = document.querySelector('.hero-copy, .page-hero, .about-head, .article-head'), words = said ? [said.querySelector('h1'), said.querySelector('.hero-lead, .page-lead, .about-big, .dek')].filter(Boolean) : [];
  const more = el('i', 'novel-more'); more.setAttribute('aria-hidden', 'true'); (words[words.length - 1] || document.body).append(more);
  // Said letter by letter, once. The words themselves are there from the start, for whoever does not look at them.
  let typing = 0;
  function finish() { if (typing) { cancelAnimationFrame(typing); typing = 0; } window.CSS?.highlights?.delete('said'); for (const word of words) word.classList.remove('is-typing'); more.classList.add('is-here'); }
  function speak() {
    const read = store(sessionStorage, 'novel-read') || []; if (still() || !window.Highlight || !words.length || window.scrollY > 40 || read.includes(here)) { finish(); return; }
    const nodes = []; for (const word of words) { const walk = document.createTreeWalker(word, NodeFilter.SHOW_TEXT); while (walk.nextNode()) nodes.push(walk.currentNode); } const total = nodes.reduce((sum, node) => sum + node.length, 0), range = new Range(); range.setStart(nodes[0], 0); range.setEnd(nodes[0], 0); for (const word of words) word.classList.add('is-typing'); window.CSS.highlights.set('said', new window.Highlight(range));
    const from = performance.now() + 420, step = (now) => { let n = Math.max(0, Math.floor((now - from) / 1000 * 62)); if (n >= total) { store(sessionStorage, 'novel-read', [...read, here]); finish(); return; } for (const node of nodes) { if (n < node.length) { range.setEnd(node, n); break; } n -= node.length; } typing = requestAnimationFrame(step); };
    typing = requestAnimationFrame(step);
  }

  /* ---------- The system: every word in the top line does something ---------- */
  const header = document.querySelector('.nav-shell'), menu = el('div', 'novel-menu'), clock = el('time', 'novel-clock'); menu.setAttribute('role', 'group'); menu.setAttribute('aria-label', 'Reading');
  const command = (text, help, act) => { const button = el('button', '', text); button.type = 'button'; button.title = help; button.addEventListener('click', act); menu.append(button); return button; };
  const places = () => { const top = window.innerHeight * .06 + 60; return [...document.querySelectorAll('main :is(h2, h3[id], .paper-card, .showcase-card, .org)')].filter((node) => node.offsetParent).map((node) => node.getBoundingClientRect().top + window.scrollY - top).filter((y, i, all) => !i || y - all[i - 1] > 90); };
  const go = (y) => { read(false); window.scrollTo({ top: Math.max(0, y), behavior: still() ? 'instant' : 'smooth' }); };
  const onward = () => { if (typing) { finish(); return; } const next = places().find((y) => y > window.scrollY + 40), end = root.scrollHeight - window.innerHeight; go(next === undefined ? (window.scrollY < end - 8 ? end : 0) : next); };
  let auto = null, exact = 0, rolling = 0;
  function read(on) { if (auto) { auto.classList.toggle('is-on', on); auto.setAttribute('aria-pressed', String(on)); } cancelAnimationFrame(rolling); rolling = 0; if (!on) return; exact = window.scrollY; let before = performance.now(), wait = window.scrollY < 40 ? (typing ? 0 : 1.2) : .2; const roll = (now) => { const dt = Math.min(.1, (now - before) / 1000); before = now; if (typing) wait = 2.6; else if ((wait -= dt) < 0) { exact += dt * 21 * (parseFloat(getComputedStyle(document.body).fontSize) / 12); window.scrollTo({ top: exact, behavior: 'instant' }); if (exact > root.scrollHeight - window.innerHeight + 4) { read(false); return; } } rolling = requestAnimationFrame(roll); }; rolling = requestAnimationFrame(roll); }
  for (const type of ['wheel', 'touchmove', 'keydown', 'pointerdown']) window.addEventListener(type, (event) => { if (rolling && !(/^(key|pointer)/.test(type) && menu.contains(event.target))) read(false); }, { passive: true });
  const bare = (on) => { root.classList.toggle('is-bare', on); if (on) read(false); };

  // Save and Load keep places in the site, with a piece of the picture, in this browser.
  const SLOTS = 6, file = el('div', 'novel-file'); file.hidden = true; file.setAttribute('role', 'dialog'); file.setAttribute('aria-modal', 'true'); let opener = null;
  const stamp = (at) => { const day = new Date(at), two = (n) => String(n).padStart(2, '0'); return `${day.getFullYear()}/${two(day.getMonth() + 1)}/${two(day.getDate())} ${two(day.getHours())}:${two(day.getMinutes())}`; };
  const cut = () => { draw(); const w = Math.min(160, s.w), h = 96, small = el('canvas'), g = small.getContext('2d'); small.width = w; small.height = h; g.drawImage(canvas, clamp(Math.round(s.off[0] + focus * 720 * s.scale - w * .62), 0, s.w - w), clamp(Math.round(s.off[1] + 205 * s.scale - h * .5), 0, s.h - h), w, h, 0, 0, w, h); return small.toDataURL(); };
  function shut() { file.hidden = true; root.classList.remove('is-filing'); opener?.focus({ preventScroll: true }); }
  function files(saving, from) {
    opener = from; const kept = store(localStorage, 'novel-slots') || []; file.setAttribute('aria-label', saving ? 'Save' : 'Load'); file.replaceChildren(); const head = el('div', 'novel-file-head'), close = el('button', '', 'Back'); close.type = 'button'; close.addEventListener('click', shut); head.append(el('strong', '', saving ? 'Save' : 'Load'), el('span', '', saving ? 'Choose a slot for this page.' : kept.some(Boolean) ? 'Choose a place to go back to.' : 'Nothing has been saved yet.'), close); const list = el('div', 'novel-slots');
    for (let i = 0; i < SLOTS; i++) {
      const slot = el('button', 'novel-slot'), one = kept[i]; slot.type = 'button'; slot.disabled = !saving && !one; const picture = one ? el('img') : el('span', 'novel-empty'); if (one) { picture.src = one.picture; picture.alt = ''; } slot.append(picture, el('b', '', one ? one.title : `Slot ${i + 1}`), el('span', '', one ? stamp(one.at) : 'Empty'));
      slot.addEventListener('click', () => { if (saving) { kept[i] = { title: (document.querySelector('main h1')?.textContent || document.title).trim().slice(0, 40), path: here, y: Math.round(window.scrollY), at: Date.now(), picture: cut() }; store(localStorage, 'novel-slots', Array.from(kept, (k) => k ?? null)); files(true, from); file.querySelectorAll('.novel-slot')[i].focus(); return; } shut(); if (one.path === here) { finish(); go(one.y); } else { store(sessionStorage, 'novel-at', { path: one.path, y: one.y }); leave(one.path); } });
      list.append(slot);
    }
    file.append(head, list); file.hidden = false; root.classList.add('is-filing'); (list.querySelector('button:not(:disabled)') || close).focus({ preventScroll: true });
  }
  // From one scene to the next the colours go down to black, step by step.
  function leave(href) { const to = () => { let whole = window; try { if (window.top.location.origin === location.origin) whole = window.top; } catch { /* framed by another site */ } whole.location.href = href; }; if (reduced.matches) { to(); return; } s.want = 0; root.classList.add('is-leaving'); next(); window.setTimeout(to, 430); }
  document.addEventListener('click', (event) => {
    const link = event.target.closest?.('a[href]'); if (!link) { if (!event.target.closest?.(COVERED) && !root.classList.contains('is-filing')) { if (root.classList.contains('is-bare')) bare(false); else if (window.scrollY < window.innerHeight * .5) onward(); } return; }
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target || link.hasAttribute('download') || link.origin !== location.origin || /\/assets\//.test(link.pathname) || link.pathname === here || window.parent !== window || document.querySelector('.music-card')) return; event.preventDefault(); leave(link.href);
  });
  document.addEventListener('keydown', (event) => {
    if (root.classList.contains('is-bare')) { bare(false); event.preventDefault(); return; } if (event.key === 'Escape' && !file.hidden) { shut(); return; } if (event.altKey || event.metaKey || event.ctrlKey || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { const all = file.hidden ? [...document.querySelectorAll('.nav-shell nav a')] : [...file.querySelectorAll('.novel-slot:not(:disabled)')], now = all.indexOf(document.activeElement), from = now < 0 ? all.findIndex((one) => one.matches('.active')) : now; if (all.length) { all[(from + (event.key === 'ArrowLeft' ? -1 : 1) + all.length) % all.length].focus({ preventScroll: true }); event.preventDefault(); } }
  });
  if (header) {
    const save = command('Save', 'Keep this place', () => files(true, save)), load = command('Load', 'Go back to a place you kept', () => files(false, load)); auto = command('Auto', 'Read on by itself', () => read(!rolling)); auto.setAttribute('aria-pressed', 'false'); command('Skip', 'On to the next part', onward); command('Hide', 'Only the picture', () => bare(true)); header.prepend(menu); header.append(clock); document.body.append(file);
    const tick = () => { const now = new Date(); clock.textContent = `${now.getMonth() + 1}/${now.getDate()} (${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][now.getDay()]}) ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`; }; tick(); window.setInterval(tick, 10000);
    const stop = document.querySelector('.creature-toggle'); if (stop) { const pause = command('Pause', 'Stop everything that moves', () => stop.click()),  name = () => { pause.className = 'novel-pause'; pause.textContent = root.classList.contains('is-still') ? 'Play' : 'Pause'; }; new MutationObserver(name).observe(root, { attributes: true, attributeFilter: ['class'] }); name(); }
  }
  const far = () => { root.classList.toggle('is-reading', window.scrollY > window.innerHeight * .35); }; window.addEventListener('scroll', far, { passive: true }); far();
  const back = store(sessionStorage, 'novel-at'); if (back?.path === here) { store(sessionStorage, 'novel-at', null); window.scrollTo({ top: back.y, behavior: 'instant' }); }
  Promise.race([document.fonts?.ready ?? 0, new Promise((done) => window.setTimeout(done, 900))]).then(speak);

  sky.append(canvas); canvas.addEventListener('webglcontextlost', () => canvas.remove()); dress(); window.setTimeout(start, later ? 20 : 0);
  window.addEventListener('resize', wake, { passive: true }); window.addEventListener('scroll', next, { passive: true }); document.addEventListener('visibilitychange', wake); window.addEventListener('pageshow', () => { s.want = 1; root.classList.remove('is-leaving'); wake(); }); window.addEventListener('pet:move', next);
  new MutationObserver(() => { dress(); wake(); }).observe(root, { attributes: true, attributeFilter: ['data-hour', 'class'] });
})();
