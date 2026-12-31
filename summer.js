/* Summer. Loaded by script.js from June to September only.
   By day the page is a photograph taken into the sun: a deep blue that bleaches towards the
   sea, a thunderhead on the horizon, and light that swells and sinks as clouds pass before
   the sun. The sun is the day and night switch in the header. By night the last firework
   goes out first, and only then the stars come out.
   Pressed, the day is a bottle of ramune: the marble goes in and the blue begins to fizz. At
   night a finger held down lights a sparkler, and letting go sends what is left of it up. */
(() => {
  'use strict';
  const root = document.documentElement;
  if (root.dataset.season !== 'summer') return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const base = new URL('.', document.currentScript?.src || location.href);
  const sky = document.querySelector('.sky');
  const isDay = () => root.dataset.theme === 'day';
  let soft = false;                            // no graphics hardware: one still picture instead of a stuttering film
  const still = () => soft || reduced.matches || root.classList.contains('is-still') || root.classList.contains('is-covered');
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  // Nothing here may hold up the page: scenes start after the first paint, programs compile in the
  // background, each only when it is needed, and what stands still is not drawn again.
  const afterPaint = (fn) => requestAnimationFrame(() => window.setTimeout(fn, 0));
  // Work that can wait is done while nobody scrolls or clicks.
  let touched = 0; for (const type of ['scroll', 'wheel', 'touchmove', 'pointerdown', 'keydown']) window.addEventListener(type, () => { touched = performance.now(); }, { passive: true });
  const busy = () => performance.now() - touched < 450;
  const quietly = (fn, wait = 0) => { const look = () => { if (busy() || document.hidden) window.setTimeout(look, 300); else (window.requestIdleCallback || ((go) => go()))(fn, { timeout: 1500 }); }; window.setTimeout(look, wait); };
  // Without WebGL there is no sky to paint; the page keeps its ordinary look then.
  const plain = () => { root.dataset.season = 'plain'; window.dispatchEvent(new Event('resize')); };
  if (!sky || !window.WebGL2RenderingContext) { plain(); return; }

  // Smooth noise from a table of random numbers: one lookup gives four, instead of sixteen hashes.
  const HEAD = `#version 300 es
  precision highp float;
  uniform sampler2D grain;
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  vec4 noise4(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return textureLod(grain, (i + f + .5) / 256., 0.); }
  float noise(vec2 p) { return noise4(p).x; }
  float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; a *= .5; } return s; }
  vec3 energy(vec3 c) { return -log(1. - c * .985); }`;
  const WHOLE = `#version 300 es
  void main() { gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1., 0., 1.); }`;

  /* ---------- The sky ---------- */
  // Everything is added up as light and only then exposed, so bright things burn out the way
  // they do on film: first the colour goes, then the edge.
  const SKY = `
  uniform vec2 view, sun, storm, lods; uniform vec3 far; uniform vec4 drops[10], burst; uniform vec3 tint;
  uniform float dpr, time, light, calm, trail, dusk, rings;
  uniform sampler2D tower, bank;
  out vec4 color;
  const vec3 HAZE = vec3(3.7, 3.55, 3.05);
  vec3 blue(float v) {
    vec3 c = mix(vec3(.985, .985, .945), vec3(.86, .955, .97), smoothstep(-.02, .11, v));
    c = mix(c, vec3(.615, .865, .968), smoothstep(.06, .30, v)); c = mix(c, vec3(.355, .72, .945), smoothstep(.24, .56, v));
    c = mix(c, vec3(.215, .615, .915), smoothstep(.48, .80, v)); return mix(c, vec3(.165, .545, .875), smoothstep(.74, 1.02, v));
  }
  // A cloud as painted: sunlight, skylight, light from inside, opacity. Its surface keeps rolling upwards.
  vec4 cloud(sampler2D map, vec2 uv, float roll, float lod) {
    vec2 w = noise4(uv * vec2(7., 6.) + vec2(3., time * .034)).xy - .5 + .45 * (noise4(uv * 17. + vec2(1., time * .06)).zw - .5);
    return textureLod(map, uv + w * roll, lod);
  }
  void main() {
    vec2 p = vec2(gl_FragCoord.x, view.y * dpr - gl_FragCoord.y) / dpr;
    // Touched, the sky moves like water.
    vec2 bend = vec2(0.);
    if (rings > .5) for (int i = 0; i < 10; i++) {
      vec4 d = drops[i]; if (d.w <= 0.) continue;
      vec2 q = p - d.xy; float r = length(q) + .001, front = 8. + 215. * d.z, wide = 26. + 60. * d.z;
      bend += q / r * sin((r - front) * .21 / (1. + .5 * d.z)) * exp(-(r - front) * (r - front) / (wide * wide)) * smoothstep(0., 26., r) * d.w * exp(-d.z * 1.15) * 7.5;
    }
    vec2 u = p + bend; float glance = dot(bend, normalize(sun - p));
    float v = (far.y - u.y) / view.y;
    // the thunderhead stands to the right, the long bank lies far behind it
    float high = far.z, wide = high * 1.25;
    vec2 a = vec2((u.x - (view.x * mix(.5, .73, smoothstep(500., 1100., view.x)) - wide * .56)) / wide, 1. - (far.x - u.y) / high);
    vec2 b = vec2(u.x / (view.y * 1.72) + time * .00016 + .12, 1. - (far.y - u.y) / (view.y * .28));
    vec4 A = a.x > 0. && a.x < 1. && a.y > 0. && a.y < 1. ? cloud(tower, a, .0085, lods.x) : vec4(0.);
    float footA = smoothstep(1., .72, a.y), footB = smoothstep(1., .62, b.y);
    vec4 B = b.y > 0. && b.y < 1. && A.a * footA < .985 ? cloud(bank, b, .004, lods.y) : vec4(0.);

#ifdef DAY
      vec3 e = energy(blue(v));
      // high thin cloud, combed by the wind
      if (A.a * footA < .985) {
      vec2 c = mat2(.93, .36, -.36, .93) * u * vec2(.0011, .0052) + vec2(time * .0021, 0.);
      if (v > .3) { vec2 k = c * 2.1; k = c + .8 * (.5 * noise(k) + .25 * noise4(k * 2.03 + 3.7).y + .11); e = mix(e, HAZE * .72, .26 * smoothstep(.46, .92, fbm(k)) * smoothstep(.3, .75, v)); }
      // a jet draws its line across the blue; the line widens and breaks up behind it
      vec2 A0 = vec2(-.03, view.x < 700. ? .31 : .285) * view, A1 = vec2(view.x < 700. ? .98 : .66, view.x < 700. ? .12 : .045) * view, dir = normalize(A1 - A0);
      float along = dot(u - A0, dir) / length(A1 - A0), age = trail - along, off = dot(u - A0, vec2(-dir.y, dir.x));
      if (age > 0. && along > 0.) {
        off += (noise(vec2(along * 26., 3.)) - .5) * 26. * age; float w = 1.1 + 13. * age;
        e = mix(e, HAZE, .9 * exp(-off * off / (w * w)) * smoothstep(0., .012, age) * smoothstep(1.25, .1, age) * (.45 + .55 * noise(vec2(along * 60., off * .12))) * smoothstep(0., .1, along));
      }
      }
      vec3 lit = vec3(4.5, 4.2, 3.75);
      if (B.a > .002) {
        float s = B.r / B.a, g = B.g / B.a;
        vec3 body = mix(mix(vec3(.72, 1.42, 2.7), vec3(1.25, 2.1, 3.3), g), lit, smoothstep(.12, .82, s));
        e = mix(e, mix(HAZE, body, .30 + .58 * footB), B.a * footB);
      }
      float glow = textureLod(tower, a, 4.6).r * step(abs(a.x - .5), .5) * step(abs(a.y - .5), .5);
      if (A.a > .002) {
        float s = A.r / A.a, g = A.g / A.a, al = A.a; if (al < .985) al = clamp(al + (noise(u * .42) - .5) * 1.4 * al * (1. - al), 0., 1.);
        vec3 body = mix(mix(vec3(.52, 1.10, 2.25), vec3(1.10, 1.95, 3.25), smoothstep(.2, .95, g)), lit, smoothstep(.10, .78, s));
        e = mix(e, mix(HAZE, body, .22 + .78 * footA), al * footA);
      }
      e += vec3(.62, .17, .05) * max(0., glow - A.r) * footA * .9;                  // halation: light creeping out of the brightest edges
      // the sun, burnt out
      float r = length(p - sun), star = 0.;
      if (r < 640.) { float ray = atan(p.y - sun.y, p.x - sun.x); star = pow(.5 + .5 * cos(ray * 7. + .6), 26.) + .6 * pow(.5 + .5 * cos(ray * 11. - 1.3), 40.); }
      e += vec3(1.12, 1.05, .92) * light * (5.5 * exp(-r * r / 2600.) + 1.75 / (1. + r * r / 15000.) + .62 / (1. + r * r / 210000.) + star * .8 / (1. + r * r / 5200.));
      e += vec3(.42, .12, .03) * light * exp(-pow((r - 172.) / 46., 2.)) * .55;        // the ring film adds around it
      e *= .80 + .24 * light; e *= exp(glance * .052) ; e += vec3(.9, 1., 1.) * max(0., glance - 1.4) * .13;
      vec3 col = 1. - exp(-e);
      col = mix(col, vec3(.905, .965, .985), calm * .42);
      color = vec4(col + (hash(gl_FragCoord.xy + fract(time) * 61.) - .5) * .018, 1.);
#else

    // Night: dark clouds in front of the stars, silent lightning inside them, and whatever a firework lends.
    vec3 col = vec3(0.); float al = 0.;
    float low = exp(-max(0., v) * 7.);
    if (B.a > .002) {
      float s = B.r / B.a, g = B.g / B.a; al = B.a * footB * .9;
      col = (mix(vec3(.030, .058, .098), vec3(.13, .19, .28), s * s) + vec3(.16, .075, .075) * low * s + vec3(.62, .70, 1.) * storm.y * (.35 * g * exp(-pow((b.x - floor(b.x) - .52) * 5., 2.)) + 1.6 * B.b / B.a)) * al;
    }
    if (A.a > .002) {
      float s = A.r / A.a, g = A.g / A.a, k = A.a * footA;
      vec3 body = mix(vec3(.020, .042, .078), vec3(.12, .18, .275), pow(s, 1.6)) + vec3(.15, .07, .07) * low * s * .8 + vec3(.66, .72, 1.) * storm.x * 1.5 * A.b / A.a;
      col = col * (1. - k) + body * k; al = al * (1. - k) + k;
    }
    float sunk = smoothstep(.012, -.06, v) * (1. - al); col += vec3(.050, .148, .232) * sunk; al += sunk;       // no stars below the horizon
    // what is left of the evening, low over the water and mostly behind the clouds
    float e1 = exp(-max(0., v) * 10.), e2 = exp(-max(0., v) * 3.6);
    vec3 after = mix(vec3(.030, .040, .060), vec3(.62, .33, .13), dusk) * e1 + mix(vec3(.006, .018, .030), vec3(.27, .10, .15), dusk) * e2 + vec3(.02, .035, .085) * dusk * exp(-max(0., v) * 1.7);
    col += after * (1. - al * .82);
    if (burst.z > .002) {
    float d = length(p - burst.xy), fa = A.a > .002 ? pow(A.g / A.a, 2.2) * (.45 + .55 * A.r / A.a) * A.a * footA : 0., fb = B.a > .002 ? pow(B.g / B.a, 2.2) * .7 * B.a * footB : 0.;
    col += tint * burst.z * ((fa + fb * (1. - A.a * footA)) * (.09 + .52 * exp(-d * d / (burst.w * burst.w * 2.))) + .075 * exp(-d * d / (burst.w * burst.w)));
    col += tint * burst.z * burst.z * (.55 * exp(-d * d / 420.) + .22 * exp(-d / 34.));
    }
    color = vec4(col + abs(glance) * vec3(.010, .014, .02), al);
#endif
  }`;

  const compile = (gl, vertex, fragment, done) => {
    const program = gl.createProgram(), parts = [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].map(([type, text]) => { const part = gl.createShader(type); gl.shaderSource(part, text); gl.compileShader(part); gl.attachShader(program, part); return part; });
    gl.linkProgram(program);
    const later = gl.getExtension('KHR_parallel_shader_compile'), names = {};
    const look = () => {                       // asking for the result early would make the page wait for the driver
      if (gl.isContextLost()) return;
      if (later && !gl.getProgramParameter(program, later.COMPLETION_STATUS_KHR)) { window.setTimeout(look, 24); return; }
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.warn('Summer:', parts.map((part) => gl.getShaderInfoLog(part)).join(' ')); return; }
      done({ program, u: (name) => (names[name] ??= gl.getUniformLocation(program, name)) });
    };
    window.setTimeout(look, later ? 24 : 0);
  };
  const software = (gl) => { const info = gl.getExtension('WEBGL_debug_renderer_info'); return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))); };
  const context = (canvas) => {
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'low-power' });
    if (gl && !soft && software(gl)) { soft = true; s.quality = .6; }
    return gl;
  };
  // The first stroke of a program is slow. It is made here, out of sight, and not in the middle of a scroll.
  const warm = (gl) => {
    const spot = gl.createTexture(), side = gl.createFramebuffer(), view = gl.getParameter(gl.VIEWPORT); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, spot); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, side); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, spot, 0); gl.viewport(0, 0, 1, 1); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.flush();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(side); gl.deleteTexture(spot); gl.viewport(...view);
  };
  // The same scene has a program for the day and one for the night. The second waits until the page is quiet.
  function scene(canvas, source, setup) {
    const gl = context(canvas); if (!gl) return null;
    const made = {}, asked = {};
    const want = (day) => { if (asked[day]) return; asked[day] = true; compile(gl, WHOLE, HEAD + (day ? '\n#define DAY\n' : '\n') + source, (it) => { gl.useProgram(it.program); gl.uniform1i(it.u('grain'), 7); setup(it.u); warm(gl); made[day] = it; wake(); }); };
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    let seed = 90121; const table = new Uint8Array(256 * 256 * 4); for (let i = 0; i < table.length; i++) { seed = Math.imul(seed ^ seed >>> 15, 1 | seed) + 0x6D2B79F5 | 0; table[i] = (seed ^ seed >>> 13) >>> 24; }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, table);
    for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, key, gl.LINEAR);
    want(isDay()); quietly(() => want(!isDay()), 5000);
    return { gl, program: () => { const day = isDay(); if (!made[day]) { want(day); return null; } gl.useProgram(made[day].program); return made[day].u; } };
  }
  // Pictures are decoded off the main thread where the browser can.
  const picture = async (file) => {
    const url = new URL(`assets/summer/${file}`, base);
    if (navigator.userAgentData && window.createImageBitmap) return createImageBitmap(await (await fetch(url)).blob(), { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' });
    const image = new Image(); image.src = url; await image.decode(); return image;
  };
  const skies = Promise.all([picture('thunderhead.webp'), picture('clouds.webp')]); skies.catch(() => {});      // on their way while the rest gets ready
  const hang = (gl, unit, image, wrap) => {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image); gl.generateMipmap(gl.TEXTURE_2D); image.close?.();
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };

  const LINE = 78;
  const s = { time: 100, light: 2.3, sun: [0, 0], drops: Array.from({ length: 10 }, () => [0, 0, 9, 0]), next: 0, rings: false, trail: .55, storm: [0, 0], burst: [0, 0, 0, 200], tint: [1, .8, .5], calm: 0, ashore: 0, dusk: 0, hush: 0, ember: 0, quality: 1 };
  const session = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch { /* optional */ } } };

  // Where things are on the page, measured when something moved and not on every frame.
  const at = { W: 0, H: 0, left: 0, sea: 1e6, scroll: 0, long: 1 }; let stale = true;
  function measure() {
    stale = false; at.W = window.innerWidth; at.H = window.innerHeight; at.scroll = window.scrollY; at.long = Math.max(1, root.scrollHeight - at.H); at.left = Math.max(0, at.long - at.scroll);
    const sea = document.querySelector('.sea'), button = document.querySelector('.theme-toggle')?.getBoundingClientRect(); at.sea = sea ? sea.getBoundingClientRect().top : 1e6;
    s.sun = button?.width ? [button.left + button.width / 2, button.top + button.height / 2] : [at.W * .86, 38];
  }
  const rings = new Float32Array(40);
  const ripples = (top) => { s.drops.forEach(([x, y, age, force], i) => { rings[i * 4] = x; rings[i * 4 + 1] = y - top; rings[i * 4 + 2] = age; rings[i * 4 + 3] = y >= top ? force : 0; }); return rings; };

  function heavens() {
    const canvas = document.createElement('canvas'); canvas.className = 'summer-sky';
    let W = 0, H = 0, dpr = 1, q = 1, hung = false, shown = null;
    const made = scene(canvas, SKY, (u) => { gl.uniform1i(u('tower'), 0); gl.uniform1i(u('bank'), 1); }); if (!made) return null;
    const { gl } = made; sky.append(canvas); canvas.addEventListener('webglcontextlost', () => canvas.remove());
    skies.then(([tower, bank]) => { hang(gl, 0, tower, false); hang(gl, 1, bank, true); hung = true; wake(); }).catch(() => {});
    return {
      draw() {
        const u = hung && made.program(), day = isDay(); if (shown !== null && shown !== day) { shown = null; canvas.classList.remove('is-ready'); }
        if (!u) return false;
        if (W !== at.W || H !== at.H || q !== s.quality) {
          W = at.W; H = at.H; q = s.quality; dpr = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1.7e6 / (W * H))) * q;
          canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); gl.viewport(0, 0, canvas.width, canvas.height);
        }
        // Down the page the camera pulls back until the clouds stand on the sea in the footer.
        const { left } = at, end = at.sea < 1e6 ? at.sea + LINE - left : H * .7, slide = (reach, slow) => end + reach * (1 - Math.exp(-left / reach)) + left * slow;
        const back = 1 - Math.exp(-left / 900), high = H * (day ? .56 + .48 * back : .40 + .16 * back) * (W < 700 ? .8 : 1);
        gl.uniform2f(u('view'), W, H); gl.uniform1f(u('dpr'), dpr); gl.uniform1f(u('time'), s.time);
        gl.uniform2f(u('lods'), Math.max(0, Math.log2(1200 / (high * 1.25 * dpr))), Math.max(0, Math.log2(2048 / (H * 1.72 * dpr))));
        gl.uniform3f(u('far'), Math.min(slide(H * .42, .03), end + H * (day ? .62 : .44)), Math.min(slide(H * .30, .012), end + H * .37), high);
        gl.uniform2f(u('sun'), s.sun[0], s.sun[1]); gl.uniform1f(u('light'), s.light); gl.uniform1f(u('calm'), s.calm); gl.uniform1f(u('trail'), s.trail); gl.uniform1f(u('dusk'), s.dusk);
        gl.uniform1f(u('rings'), s.rings ? 1 : 0); if (s.rings) gl.uniform4fv(u('drops'), ripples(0));
        gl.uniform2f(u('storm'), s.storm[0], s.storm[1]); gl.uniform4f(u('burst'), ...s.burst); gl.uniform3f(u('tint'), ...s.tint);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (shown === null) { shown = day; canvas.classList.add('is-ready'); }
        return true;
      },
    };
  }

  /* ---------- The shore ---------- */
  // From the horizon to the sand. Two trains of small waves take turns: each comes in as a
  // crest, runs up the beach and draws back. SWASH is written twice, for the shader and for
  // the script, which has to know where the water stands to wash away what is drawn in the sand.
  const SHORE = `
  uniform vec2 size, sunAt; uniform float dpr, time, light, marker, dusk, rings, written; uniform vec4 drops[10], burst; uniform vec3 tint; uniform sampler2D trace;
  out vec4 color;
  float beach(float x) { return size.y * (.60 + .020 * sin(x * .0041 + 1.) + .011 * sin(x * .0113 + 2.3)); }
  // phase of a train, and how far up the sand it stands
  vec2 swash(float x, float j) {
    float t = time / 10.5 + j * .5 + .055 * sin(x * .0019 + j * 2.) + .02 * sin(x * .0071 + j), p = fract(t), reach = size.y * (.055 + .050 * hash(vec2(floor(t), j)) + step(.70, hash(vec2(floor(t), j + 7.))) * (.13 + .12 * hash(vec2(floor(t), j + 13.))));
    float run = p < .30 ? 1. - pow(1. - p / .30, 2.4) : 1. - smoothstep(.30, 1., p);
    return vec2(p, run * reach);
  }
  float web(vec2 q, float t) {                // light gathered by ripples on the bottom
    vec2 w = noise4(q * .8 + t * .30).xy * 1.7;
    float a = 1. - abs(noise(q + w + vec2(t * .20, 0.)) * 2. - 1.), b = 1. - abs(noise(q * 1.35 - w.yx + vec2(0., t * .24) + 11.) * 2. - 1.);
    return pow(a, 9.) * .75 + pow(b, 11.) * .55 + pow(a * b, 3.) * .7;
  }
  // One wave on its way in: x its height on the face, y foam along the crest, z shadow under it, w how far it has come.
  vec4 crest(vec2 p, float phase, float edge, float j) {
    float q = (phase - .38) / .62; if (q <= 0.) return vec4(0.);
    float at = edge - size.y * .245 * pow(1. - q, 1.2) + 5. * sin(p.x * .009 + j * 3. + time * .15); if (abs(p.y - at) > 40.) return vec4(0., 0., 0., q);
    at += 7. * (noise(vec2(p.x * .021 + j * 5., time * .10)) - .5) + 3. * (noise(vec2(p.x * .075, time * .2 + j)) - .5);
    float off = p.y - at, tall = 3. + 10. * q, m = noise(vec2(p.x * .0062 + j * 17., time * .07)) * .62 + noise(vec2(p.x * .031 + j * 7., time * .22)) * .38, here = smoothstep(0., .3, q) * smoothstep(1., .9, q);
    float thick = tall * .52 * smoothstep(.60 - .34 * q, .80 - .2 * q, m), rough = noise(vec2(p.x * .16, off * .5 + time * 1.2)) - .5;
    float foam = thick < .3 ? 0. : smoothstep(thick, thick * .45, abs(off + rough * thick * 1.3)) * (.72 + .56 * noise(p * vec2(.32, .75) + vec2(0., time * 1.6)));
    return vec4(exp(-pow((off + tall * .55) / (tall * .8), 2.)) * smoothstep(.30, .62, m), min(1., foam), exp(-pow((off - tall * .75) / (tall * .55), 2.)), 1.) * vec4(here, here, here * smoothstep(.25, .6, m), q);
  }
  void main() {
    vec2 p = vec2(gl_FragCoord.x, size.y * dpr - gl_FragCoord.y) / dpr;
    float D = size.y, near = p.y / D, away = p.y + 10.;
    // Where on the water this is. Ripples keep one shape at every distance, wide and flat, and only shrink.
    vec2 g = vec2((p.x - size.x * .5) / away * 5.2, 24. * log(away));
    // rings from the pointer lie flat on the water
    vec2 bend = vec2(0.); float touched = 0.;
    if (rings > .5) for (int i = 0; i < 10; i++) {
      vec4 d = drops[i]; if (d.w <= 0.) continue;
      vec2 q = (p - d.xy) * vec2(1., 2.7) / (.35 + 1.1 * d.y / D); float r = length(q) + .001, front = 6. + 62. * d.z, wide = 9. + 15. * d.z;
      float ring = exp(-(r - front) * (r - front) / (wide * wide)) * d.w * exp(-d.z * 1.05);
      bend += q / r * sin((r - front) * .33) * ring; touched += ring;
    }
    float edge = beach(p.x); vec2 one = swash(p.x, 0.), two = swash(p.x, 1.);
    float line = edge + max(one.y, two.y) + 2.5 * (noise(vec2(p.x * .045, time * .3)) - .5), d = (line - p.y) / D, deep = max(0., (edge + D * .045 - p.y) / D) + .006;      // d > 0 under water
    float thin = d * D, slope = 0., a = 0., holes = 0.; vec4 first = vec4(0.), second = vec4(0.);
    if (d > 0.) {
      vec2 stir = g + bend * vec2(.5, 1.2);
      a = noise(stir + vec2(time * .16, -time * .62)) - .5; float b = noise(stir * 2.3 + vec2(-time * .27, -time * 1.05)) - .5, c = noise(stir * 5.2 + vec2(time * .5, -time * 1.7)) - .5;
      slope = a * 1.0 * smoothstep(.0, .05, near) + b * .95 * smoothstep(.015, .10, near) + c * .75 * smoothstep(.05, .22, near);
      first = crest(p, one.x, edge, 0.); second = crest(p, two.x, edge, 1.);
      if (thin < 48.) { vec2 f = vec2(p.x * .040, (p.y - line) * .085) + bend * .4; holes = noise(f * 1.5 + noise(f * 3.1 + time * .12) * 1.6); }
    }

    // sand: almost white, a breath of pink, faint ripples left by the wind
    float relief = 0., wet = 0.;
    if (deep < .30) {
      vec2 lie = vec2(p.x * .010, near * 15.);
      float dune = .60 * noise(lie) + .32 * noise4(lie * 2.1 + 3.7).y + .01, rip = sin(near * 150. + 6. * noise(vec2(p.x * .007, near * 7.)) + p.x * .006), grain = noise(p * 1.35) - .5, speck = smoothstep(.93, .99, noise4(p * vec2(.62, .95) + 40.).z);
      relief = (dune - .47) * .075 + rip * .0075 * smoothstep(edge / D + .06, edge / D + .20, near) + grain * .050 - speck * .10;
      if (written > .5) { vec2 one_px = vec2(1.7) / size; relief += (texture(trace, p / size + one_px * vec2(1., -1.)).a - texture(trace, p / size - one_px * vec2(1., -1.)).a) * .20 - texture(trace, p / size).a * .085; }
      float wetLine = edge + D * .078 + max(0., max(one.y, two.y) - D * .07) + D * .016 * sin(p.x * .0061 + 2.) + 9. * (noise(vec2(p.x * .02, 4.)) - .5);
      wet = smoothstep(wetLine + 12., wetLine - 14., p.y);
    }

#ifdef DAY
    vec3 e;
    if (d > 0.) {
      vec3 w = mix(vec3(.80, .955, .92), vec3(.42, .865, .87), smoothstep(.0, .10, deep)); w = mix(w, vec3(.14, .70, .84), smoothstep(.06, .22, deep));
      w = mix(w, vec3(.055, .525, .79), smoothstep(.18, .40, deep)); w = mix(w, vec3(.045, .42, .735), smoothstep(.36, .52, deep)); w = mix(w, vec3(.30, .64, .88), smoothstep(.075, .0, near));
      vec2 far4 = vec2(p.x * .0016, near * 5.2) + vec2(time * .012, 0.);
      w *= 1. + slope * .30 + (.62 * noise(far4) + .32 * noise4(far4 * 2.1 + 3.7).y - .47) * .30;
      float clear = exp(-deep * 11.);                                                           // how much of the bottom shows
      vec3 under = energy(clamp(mix(mix(vec3(.875, .935, .905), vec3(.79, .885, .855), smoothstep(.0, .06, deep)) + relief * .7, w, 1. - clear * .84), .02, .985));
      if (deep < .34) {
        vec2 bed = vec2((p.x - size.x * .5) / away * 3.3, 9. * log(away)) + bend * .5 + a * .3;
        under += vec3(1.05, 1.25, 1.10) * web(bed, time) * smoothstep(.004, .05, deep) * smoothstep(.34, .10, deep) * (.30 + .60 * light);
      }
      float far = pow(1. - clamp(near / .60, 0., 1.), 2.2);
      under = mix(under, energy(vec3(.66, .875, .965)), clamp(slope * (1.05 - .35 * far) + .10, 0., .7) * .55 * mix(.38, 1., smoothstep(.0, .10, deep)));    // sky on the slopes that face it
      if (near < .60) {                       // glitter: a blaze under the sun, a glint here and there elsewhere
        float path = exp(-pow((p.x - sunAt.x) / (90. + 300. * near), 2.));
        float spark = smoothstep(.70, .94, noise(g * vec2(5.2, 4.4) + vec2(time * 1.1, -time * 2.3))) * smoothstep(.34, .80, noise(g * vec2(1.6, 1.7) + vec2(-time * .5, -time * .8)));
        under += vec3(4.4, 4.3, 3.9) * light * spark * (1.35 * path + .16) * smoothstep(.60, .34, near) * smoothstep(0., .02, near);
        under += vec3(1.05, 1., .85) * light * path * exp(-near * 6.5) * .9;
        vec2 cell = vec2(86., 34.), id = floor(p / cell);
        if (near < .5 && hash(id + 21.) > .5) {
          vec2 o = (fract(p / cell) - .5 - (vec2(hash(id), hash(id + 9.)) - .5) * .62) * cell; o = mat2(.94, .34, -.34, .94) * o;
          float blink = pow(max(0., sin(time * (.6 + hash(id + 3.)) + hash(id + 5.) * 6.283)), 30.) * smoothstep(.50, .30, near) * smoothstep(.03, .08, near) * (.25 + path);
          under += vec3(5.) * blink * light * (exp(-abs(o.x) * .34 - o.y * o.y * 1.1) + exp(-abs(o.y) * .34 - o.x * o.x * 1.1) + exp(-dot(o, o) * .3));
        }
      }
      under += vec3(1.6) * max(0., dot(bend, vec2(.5, -.9))) * .8 - vec3(.35, .22, .1) * max(0., dot(bend, vec2(-.5, .9)));
      for (int j = 0; j < 2; j++) {
        vec4 k = j == 0 ? first : second;
        under += vec3(.16, .62, .56) * k.x * .75; under -= vec3(.30, .28, .20) * k.z * .85;
        under = mix(under, energy(vec3(.985, .985, .975)), k.y);
      }
      float foam = 0.;
      if (thin < 48.) foam = smoothstep(6. + 7. * noise(vec2(p.x * .06, time * .35)), 1., thin) * (.80 + .3 * noise(p * vec2(.4, .8))) + smoothstep(.085, .02, abs(holes - .5)) * smoothstep(46., 6., thin) * .75;
      e = mix(under, energy(vec3(.985, .985, .97)), clamp(foam, 0., 1.));
    } else {
      vec3 ground = mix(vec3(.988, .958, .918) + relief, vec3(.80, .745, .68) + relief * .7, wet * .80);
      ground = mix(ground, vec3(.78, .915, .97), wet * .42 * smoothstep(-.085, 0., d));             // the wet strip mirrors the sky
      e = energy(clamp(ground, .02, .985)) - vec3(.22, .25, .24) * smoothstep(7., 0., -thin) * .8;  // the water's edge darkens the sand
    }
    e = mix(e, vec3(1.55, 2.55, 3.35), exp(-near * 46.) * .80);                                 // haze on the horizon
    e *= .84 + .20 * light;
    color = vec4(1. - exp(-e) + (hash(gl_FragCoord.xy + fract(time) * 31.) - .5) * .016, 1.);
#else
    // Night. The water keeps the colour of the sky; whatever stirs it lights up blue.
    vec3 ground = mix(vec3(.112, .150, .215), vec3(.056, .088, .142), wet * .85) * (1. + relief * 2.6);
    vec3 col = ground; const vec3 BLUE = vec3(.09, .50, 1.);
    if (d > 0.) {
      vec3 w = mix(vec3(.056, .128, .188), vec3(.028, .076, .134), smoothstep(.02, .30, deep)); w = mix(w, vec3(.050, .092, .150), smoothstep(.36, .60, deep));
      w *= 1. + slope * .85;
      float marked = exp(-pow((p.x - marker) / (10. + 90. * near), 2.));
      if (marked > .004) w += vec3(1., .79, .50) * marked * (smoothstep(.42, .86, noise(g * vec2(3.4, 3.6) + vec2(time * .7, -time * 1.6))) * 1.05 + .09) * smoothstep(.62, .2, near) * smoothstep(0., .02, near);
      if (near < .55) w += vec3(.72, .83, 1.) * smoothstep(.88, .985, noise(g * vec2(6., 5.) + vec2(time * .8, -time * 1.5))) * smoothstep(.52, .84, noise(g * vec2(.9, 1.1) - time * .3)) * .42 * smoothstep(.55, .08, near) * smoothstep(0., .03, near);
      if (touched > .002) w += BLUE * (touched * .80 + max(0., dot(bend, vec2(.4, -.9))) * 1.1) * (.35 + 1.1 * noise(p * .24 + time));
      float lit = .35 + .9 * noise(vec2(p.x * .012 + time * .1, 3.));
      for (int j = 0; j < 2; j++) { vec4 k = j == 0 ? first : second; w += BLUE * (k.y * .86 + k.x * .30) * lit + vec3(.10, .14, .16) * k.y - w * k.z * .35; }
      col = mix(w, ground, exp(-deep * 40.) * .75);
      if (thin < 48.) col += (BLUE * (.22 + .78 * smoothstep(.30, .72, noise(vec2(p.x * .006 + time * .05, 2.)))) + vec3(.12, .15, .18)) * (smoothstep(7., 1., thin) * .50 + smoothstep(.085, .02, abs(holes - .5)) * smoothstep(42., 6., thin) * .17);
    } else col += vec3(.02, .10, .20) * smoothstep(16., 0., -thin) * .5;
    if (burst.z > .002) {
      float under = exp(-pow((p.x - burst.x) / (26. + 170. * near), 2.));
      col += tint * burst.z * (d > 0. ? under * (.10 + 1.3 * smoothstep(.40, .85, noise(g * vec2(2.6, 3.) + vec2(0., -time * 1.7)))) * smoothstep(.66, .1, near) + .045 : .05);
    }
    col += mix(vec3(.075, .060, .085), vec3(.60, .28, .15), dusk) * exp(-near * 13.) * .8 + vec3(.30, .13, .17) * dusk * exp(-near * 3.4) * (d > 0. ? .55 + 1.1 * max(0., slope) : .25);
    color = vec4(col + (hash(gl_FragCoord.xy + fract(time) * 31.) - .5) * .014, 1.);
#endif
  }`;

  function shore(holder) {
    const footer = document.querySelector('.footer'), canvas = document.createElement('canvas'); canvas.className = 'shore';
    const made = scene(canvas, SHORE, (u) => gl.uniform1i(u('trace'), 0)); if (!made) return null;
    const { gl } = made, sand = document.createElement('canvas'), pen = sand.getContext('2d', { willReadFrequently: false }); let w = 0, h = 0, dpr = 1, fine = 1, drawn = 0, sent = -1, prev = null;
    holder.prepend(canvas);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const hash = (x, y) => { const f = (v) => v - Math.floor(v); let a = f(x * .1031), b = f(y * .1031), c = f(x * .1031); const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return f((a + b) * c); };
    const waterline = (x, t) => {              // the same swash as in the shader
      const edge = h * (.60 + .020 * Math.sin(x * .0041 + 1) + .011 * Math.sin(x * .0113 + 2.3)); let far = 0;
      for (const j of [0, 1]) {
        const q = t / 10.5 + j * .5 + .055 * Math.sin(x * .0019 + j * 2) + .02 * Math.sin(x * .0071 + j), p = q - Math.floor(q), k = clamp((p - .3) / .7);
        far = Math.max(far, (p < .3 ? 1 - (1 - p / .3) ** 2.4 : 1 - k * k * (3 - 2 * k)) * h * (.055 + .050 * hash(Math.floor(q), j) + (hash(Math.floor(q), j + 7) >= .7 ? .13 + .12 * hash(Math.floor(q), j + 13) : 0)));
      }
      return edge + far;
    };
    let kept = '', hour = 0, wrap = 1120, checked = -1e9; const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit', hour12: false });
    const fit = () => {
      const now = `${at.W} ${at.long} ${s.quality}`; if (kept === now) return; kept = now;
      wrap = footer.clientWidth || 1120; const top = holder.getBoundingClientRect().top + LINE, H = Math.round(footer.getBoundingClientRect().bottom - top), Wide = holder.clientWidth;
      if (Wide === w && H === h && fine === s.quality) return;
      const moved = Wide !== w || H !== h; w = Wide; h = H; fine = s.quality; dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(1.35e6 / (w * h))) * fine;
      canvas.style.height = `${h}px`; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); gl.viewport(0, 0, canvas.width, canvas.height);
      if (moved) { sand.width = Math.round(w / 1.5); sand.height = Math.round(h / 1.5); pen.setTransform(1 / 1.5, 0, 0, 1 / 1.5, 0, 0); drawn = 0; sent = -1; }
    };
    return {
      inside: (y) => (y > at.sea + LINE + 4 ? y - at.sea - LINE : -1),
      dry: (x, y) => y > waterline(x, s.time) + 3,
      write(x, y, start) {                      // a finger in the sand
        const last = start || !prev ? [x - .1, y] : prev; prev = [x, y];
        const width = 5 + 9 * clamp(y / h - .5, 0, .5); pen.lineCap = 'round'; pen.lineWidth = width; pen.strokeStyle = 'rgba(0,0,0,.85)'; pen.beginPath(); pen.moveTo(...last); pen.lineTo(x, y); pen.stroke(); drawn = 1; sent = -1;
      },
      lift() { prev = null; },
      draw() {
        if (at.sea > at.H + 20) return;
        const u = made.program(); if (!u) return;
        fit();
        if (drawn) {                            // the water takes back what it reaches; the wind the rest, slowly
          pen.globalCompositeOperation = 'destination-out'; pen.fillStyle = 'rgba(0,0,0,.16)'; pen.beginPath(); pen.moveTo(0, 0);
          for (let x = 0; x <= w + 12; x += 12) pen.lineTo(x, waterline(x, s.time) + 2);
          pen.lineTo(w + 12, 0); pen.fill(); if (Math.random() < .12) { pen.fillStyle = 'rgba(0,0,0,.012)'; pen.fillRect(0, 0, w, h); } pen.globalCompositeOperation = 'source-over'; sent = -1;
          drawn += 1; if (drawn > 7200) { drawn = 0; pen.clearRect(0, 0, w, h); }        // long gone by then
        }
        if (sent < 0) { sent = 0; gl.activeTexture(gl.TEXTURE0); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sand); }
        const top = at.sea + LINE, now = performance.now(), span = Math.min(w - 40, wrap);
        if (now - checked > 20000) { checked = now; const parts = clock.format(new Date()).split(':'); hour = (Number(parts[0]) % 24 + Number(parts[1]) / 60) / 24; }
        gl.uniform2f(u('size'), w, h); gl.uniform1f(u('dpr'), dpr); gl.uniform1f(u('time'), s.time); gl.uniform1f(u('light'), s.light); gl.uniform1f(u('dusk'), s.dusk); gl.uniform1f(u('written'), drawn ? 1 : 0);
        gl.uniform2f(u('sunAt'), s.sun[0], s.sun[1] - top); gl.uniform1f(u('marker'), (w - span) / 2 + span * hour);
        gl.uniform1f(u('rings'), s.rings ? 1 : 0); if (s.rings) gl.uniform4fv(u('drops'), ripples(top));
        gl.uniform4f(u('burst'), ...s.burst); gl.uniform3f(u('tint'), ...s.tint);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
    };
  }

  /* ---------- Fireworks ---------- */
  // Each shell is one draw of points worked out from its age alone: stars slowed by the air and pulled down,
  // and the sparks each has left behind, cooling from white gold to amber to red.
  const HANABI = `#version 300 es
  precision highp float;
  layout(location = 0) in vec4 star; layout(location = 1) in vec2 part;     // direction and chance; place in the trail (0 the star itself), inner ball
  uniform vec2 view, from; uniform vec4 shell, kind; uniform vec3 tip, core; uniform float dpr, rise;
  out vec4 ink;
  float chance(float n) { return fract(sin(n * 78.233) * 43758.5453); }
  void main() {
    float age = shell.w, size, b; vec2 p; vec3 c;
    if (rise < 1.) {                          // the climb: one faint star, a thread of sparks
      float h = rise - part.x * .16 - star.w * .05, k = 1. - pow(1. - clamp(h, 0., 1.), 2.1);
      p = mix(from, shell.xy, k) + vec2(sin(h * 34.) * 2.6 * (1. - k), 0.) + (vec2(star.x * 5., 16.) * part.x);
      b = h < 0. ? 0. : (part.x < .01 ? .85 : .30 * (1. - part.x)) * smoothstep(1., .82, rise); c = vec3(1., .74, .42); size = part.x < .01 ? 1.7 : 1.;
    } else {
      float inner = part.y, life = kind.z * (.80 + .36 * star.w) * mix(1., .70, inner);
      // sparks lie evenly along the path while the star is fast, evenly in time once it hangs and falls
      float since = max(0., age - kind.x * (.75 + .5 * star.w)), g0 = exp(-1.75 * since), g1 = exp(-1.75 * age);
      float t = mix(-log(max(1e-4, mix(g1, g0, part.x))) / 1.75, mix(age, since, pow(part.x, 1.25)), smoothstep(.5, 2., age)), left = age - t;
      float go = 1. - exp(-1.75 * t), fall = kind.y * (t - go / 1.75);
      p = shell.xy + star.xy * vec2(1., -1.) * shell.z * go * mix(.90 + .16 * chance(star.w * 3.1), .44, inner) + vec2(7. * t + 9. * left, fall + kind.y * .28 * left * left);
      float heat = exp(-left * 2.4 / max(.6, kind.x)), dying = 1. - smoothstep(life * .62, life, t);
      c = mix(vec3(.86, .24, .07), mix(vec3(1., .62, .24), vec3(1., .93, .78), heat * heat), smoothstep(.0, .55, heat));
      vec3 own = inner > .5 ? core : tip;
      if (part.x < .22) c = mix(c, own, smoothstep(.12, .62, t) * step(.01, own.r + own.g + own.b));
      if (kind.x < .2) c = own;
      b = t < 0. || t > life ? 0. : dying * (part.x < .01 ? .80 : .42 * pow(1. - part.x, .85) * (.6 + .8 * chance(star.w * 5.3 + part.x * 7.7))) * (.55 + .7 * chance(star.w * 9.7));
      float flicker = step(.52, chance(floor(age * 15. + star.w * 17.) + star.w * 311.)) * 1.9;
      b *= mix(.10, 1., smoothstep(0., .34, age));          // the flash itself is light in the air, not a white disc
      b *= mix(1., flicker, kind.w * smoothstep(life * .36, life * .74, t)) * (1. + 1.1 * exp(-age * 5.)) * (.80 + .3 * star.z);
      size = (part.x < .01 ? 1.42 : 1.12 - .40 * part.x) * (.62 + shell.z / 620.) * (1. + .20 * star.z);
    }
    gl_Position = vec4(p / view * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
    gl_PointSize = b < .008 ? 0. : max(1., size * 2.7 * dpr);
    ink = vec4(c, min(b, 1.6));
  }`;
  const SPARK = `#version 300 es
  precision mediump float; in vec4 ink; out vec4 color;
  void main() { float r = length(gl_PointCoord - .5) * 2., m = (exp(-r * r * 9.) + .30 * exp(-r * r * 2.6)) * smoothstep(1., .6, r) * ink.a; color = vec4(ink.rgb * m, m * .10); }`;
  const KINDS = {                             // trail, pull, life, twinkle, colour of the tips, colour of the heart
    willow: { kind: [2.7, 40, 4.6, 1], tip: [0, 0, 0], core: [0, 0, 0], light: [1, .66, .38] },
    red: { kind: [.80, 25, 2.5, .3], tip: [1, .22, .13], core: [1, .84, .55], light: [1, .52, .32] },
    blue: { kind: [.80, 25, 2.5, .3], tip: [.40, .74, 1], core: [1, .30, .20], light: [.66, .78, 1] },
    gold: { kind: [1.1, 30, 3, .6], tip: [1, .82, .50], core: [.52, .80, 1], light: [1, .70, .44] },
  };
  function hanabi() {
    const canvas = document.createElement('canvas'), gl = context(canvas); if (!gl) return null;
    canvas.className = 'hanabi'; canvas.hidden = true;
    const STARS = 330, TRAIL = 58, data = new Float32Array(STARS * TRAIL * 6), shells = []; let u = null, W = 0, H = 0, dpr = 1;
    compile(gl, HANABI, SPARK, (it) => { gl.useProgram(it.program); u = it.u; });
    let seed = 71; const rng = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < STARS; i++) {
      const inner = i % 4 === 3 ? 1 : 0, z = 1 - 2 * (i + .5) / STARS, r = Math.sqrt(1 - z * z), a = i * 2.39996 + rng() * .22, w = rng();
      for (let k = 0, o = i * TRAIL * 6; k < TRAIL; k++, o += 6) { data[o] = Math.cos(a) * r; data[o + 1] = z; data[o + 2] = Math.sin(a) * r; data[o + 3] = w; data[o + 4] = k / TRAIL; data[o + 5] = inner; }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    [[4, 0], [2, 16]].forEach(([count, offset], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, count, gl.FLOAT, false, 24, offset); });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
    sky.append(canvas);
    return {
      launch(x, y, radius, name, fromY) { if (shells.length < 5) shells.push({ x, y, radius, ...KINDS[name], from: [x + (Math.random() - .5) * 26, fromY], climb: .7 + Math.min(1.1, Math.abs(fromY - y) / 620), age: 0 }); canvas.hidden = false; },
      busy: () => shells.length > 0,
      draw(dt) {
        s.burst[2] = s.hush = 0;
        if (!shells.length || !u) return;
        if (W !== at.W || H !== at.H) { W = at.W; H = at.H; dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3.4e6 / (W * H))); canvas.width = W * dpr; canvas.height = H * dpr; gl.viewport(0, 0, canvas.width, canvas.height); }
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform2f(u('view'), W, H); gl.uniform1f(u('dpr'), dpr);
        for (const one of shells) {
          one.age += dt; const age = one.age - one.climb;
          gl.uniform2f(u('from'), ...one.from); gl.uniform4f(u('shell'), one.x, one.y, one.radius, Math.max(0, age)); gl.uniform4f(u('kind'), ...one.kind);
          gl.uniform3f(u('tip'), ...one.tip); gl.uniform3f(u('core'), ...one.core); gl.uniform1f(u('rise'), Math.min(1, one.age / one.climb));
          gl.drawArrays(gl.POINTS, 0, age < 0 ? TRAIL * 5 : STARS * TRAIL);
          s.hush = Math.max(s.hush, clamp(1 + age / .8) * clamp(1 - age / 2));      // the stars step back before it opens
          if (age > 0) { const glow = (.95 * Math.exp(-age * 5) + .62 * Math.exp(-((age / (one.kind[2] * .62)) ** 2))) * Math.min(1, .45 + one.radius / 260); if (glow > s.burst[2]) { s.burst = [one.x, one.y, glow, one.radius * 1.7]; s.tint = one.light; } }
        }
        while (shells.length && shells[0].age - shells[0].climb > shells[0].kind[2] * 1.17 + shells[0].kind[0]) shells.shift();
        if (!shells.length) { canvas.hidden = true; canvas.width = canvas.height = 1; W = 0; }       // gives its memory back
      },
    };
  }

  /* ---------- What the lens adds ---------- */
  // Ghosts of the sun lie on the line from it through the middle of the picture, so they slide as the page moves.
  const lens = document.createElement('div'); lens.className = 'lens'; lens.setAttribute('aria-hidden', 'true'); lens.hidden = !isDay();
  const veil = document.createElement('b'), ghosts = []; lens.append(veil);
  {
    // Discs, not rings: brighter towards the rim, with the faintest fringe of colour.
    const disc = (c, a) => `radial-gradient(circle at 50% 50%, rgba(${c},${a * .55}) 0, rgba(${c},${a * .7}) 52%, rgba(${c},${a}) 64%, rgba(${c},${a * .35}) 68.5%, transparent 71%)`;
    for (const [t, d, c, a] of [[.40, 40, '255,255,255', .20], [.62, 118, '196,255,232', .085], [.80, 20, '255,232,214', .30], [1.24, 70, '214,240,255', .13], [1.52, 210, '206,250,255', .07], [1.72, 30, '255,218,236', .17]]) {
      const node = document.createElement('i'); node.style.cssText = `width:${d}px;height:${d}px;margin:${-d / 2}px;background:${disc(c, a)}`; lens.append(node); ghosts.push({ node, t });
    }
    document.body.append(lens);
  }
  // The date in the corner, as compact cameras used to burn it into the film.
  {
    const hero = document.querySelector('.hero');
    if (hero) {
      const LIT = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
      const BAR = { a: 'M1.4 1h5.2l-1 1.3H2.4z', g: 'M1.5 7l.7-.65h3.6l.7.65-.7.65H2.2z', d: 'M2.4 11.7h3.2l1 1.3H1.4z', f: 'M1 1.5l1.2 1.1v3.2L1 6.7z', b: 'M7 1.5v5.2l-1.2-.9V2.6z', e: 'M1 7.3l1.2.9v3.2L1 12.5z', c: 'M7 7.3v5.2l-1.2-1.1V8.2z' };
      const now = new Date(), stamp = document.createElement('div'); stamp.className = 'date-stamp'; stamp.setAttribute('aria-hidden', 'true');
      let x = 0, marks = ''; const put = (text) => { for (const one of text) { if (one === "'") { marks += `<path transform="translate(${x} 0)" d="M1.2 1h1.2l-.5 2.4H1z"/>`; x += 3.4; } else if (one === ' ') x += 6.6; else { marks += [...LIT[one]].map((bar) => `<path transform="translate(${x} 0)" d="${BAR[bar]}"/>`).join(''); x += 8.6; } } };
      put(`'${String(now.getFullYear()).slice(2)} ${String(now.getMonth() + 1).padStart(2, '0')} ${String(now.getDate()).padStart(2, '0')}`);
      stamp.innerHTML = `<svg viewBox="0 0 ${x.toFixed(1)} 14" width="${(x * 1.32).toFixed(0)}" height="18.5"><g transform="skewX(-5) translate(1.2 0)">${marks}</g></svg>`; hero.append(stamp);
    }
  }
  let leanX = 0, leanY = 0, wantX = 0, wantY = 0;
  let aimed = '', lit = '';
  function aim() {
    if (lens.hidden === isDay()) lens.hidden = !isDay();
    if (lens.hidden) return;
    const [x, y] = s.sun, p = at.scroll / at.long, dx = at.W * (.5 - .06 * leanX) - x, dy = at.H * (.60 - .05 * leanY - .34 * Math.sin(p * 3.6)) - y, now = `${x | 0} ${y | 0} ${Math.round(dx * 2)} ${Math.round(dy * 2)}`;
    if (now !== aimed) {
      aimed = now; veil.style.transform = `translate(${x}px, ${y}px) scale(${(Math.max(at.W, at.H) * 1.2 / 320).toFixed(2)})`;
      for (const { node, t } of ghosts) node.style.transform = `translate(${(x + dx * t).toFixed(1)}px, ${(y + dy * t).toFixed(1)}px)`;
    }
    const glare = Math.min(1, .25 + .75 * s.light), clear = 1 - Math.max(s.calm, s.ashore), level = `${glare.toFixed(2)} ${clear.toFixed(2)}`;
    if (level !== lit) { lit = level; veil.style.opacity = glare.toFixed(2); for (const { node } of ghosts) { node.style.opacity = (glare * clear).toFixed(2); node.hidden = clear < .02; } }
  }

  /* ---------- One loop for everything that moves ---------- */
  let raf = 0, timer = 0, last = 0, brisk = false, trial = 50, painted = 0, dusked = -1e9, dimmed = '1', heaven = null, strand = null, show = null;
  // Clouds pass before the sun: about two minutes from glare to shade and back.
  const shine = (t) => clamp(.80 + .30 * Math.sin(t / 97 * 6.2832 + .9) + .12 * Math.sin(t / 31 * 6.2832) + .05 * Math.sin(t / 11 * 6.2832 + 2), .34, 1.16);
  // On summer evenings the west stays light until about eight, and grows light again before six.
  const evening = () => { const now = new Date(), h = now.getHours() + now.getMinutes() / 60, hill = (at, before, after) => Math.exp(-(((h - at) / (h < at ? before : after)) ** 2)); return clamp(Math.max(hill(18.5, 2, 1.05), .55 * hill(5.4, .8, 1))); };
  const fireworks = () => (show ??= hanabi()), pick = (list) => list[Math.floor(Math.random() * list.length)];
  // The first night of a visit, and every time night is chosen, opens with the last firework of the evening.
  // The stars wait until it has burnt down.
  let opening = 0, nextFar = 3, nextStorm = 7, flash = null;
  function nightfall(first) {
    if (isDay()) { opening = 0; window.dispatchEvent(new Event('summer:embers')); } else if (!still() && !(first && session.get('summer-opened')) && fireworks()) {
      session.set('summer-opened', '1'); opening = 7.2; if (!first) window.dispatchEvent(new Event('summer:dusk'));
      const W = window.innerWidth, H = window.innerHeight, stage = document.querySelector('.stage')?.getBoundingClientRect(), shown = stage && stage.bottom > 80 && stage.top < H * .8;
      const x = shown ? stage.left + stage.width / 2 : W * .66, y = shown ? Math.max(H * .26, stage.top + stage.height * .40) : H * .34;
      window.setTimeout(() => { if (isDay() || still()) return; show.launch(x, y, Math.min(W * .46, H * .39), 'willow', H * 1.02); wake(); window.setTimeout(() => window.dispatchEvent(new Event('summer:embers')), 3300); }, 500);
    }
    root.classList.toggle('is-clearing', opening > 0);
  }
  function evenings(dt, quiet) {              // far fireworks over the water, and lightning that makes no sound
    if (opening > 0) { opening -= dt; if (opening <= 0) root.classList.remove('is-clearing'); }
    if (quiet) { s.storm = [0, 0]; return; }
    if (at.sea + LINE < at.H - 90 && opening <= 0 && (nextFar -= dt) < 0) {
      const W = at.W, y = at.sea + LINE; nextFar = 6 + Math.random() * 6;
      fireworks()?.launch(W * (.14 + .5 * Math.random()), Math.max(130, y - 120 - Math.random() * 110), 44 + Math.random() * 44, pick(['gold', 'red', 'blue', 'willow']), y);
    }
    if ((nextStorm -= dt) < 0) { nextStorm = 13 + Math.random() * 17; flash = { age: 0, which: Math.random() < .62 ? 0 : 1, beats: Array.from({ length: 2 + Math.floor(Math.random() * 3) }, (_, i) => [i * (.13 + Math.random() * .16), .35 + Math.random() * .65]) }; }
    s.storm = [0, 0];
    if (flash) { flash.age += dt; for (const [at, power] of flash.beats) if (flash.age > at) s.storm[flash.which] += power * Math.exp(-(flash.age - at) * 7); if (flash.age > 1.8) flash = null; }
  }
  function drop(x, y, force) { s.drops[s.next] = [x, y, 0, force]; s.next = (s.next + 1) % s.drops.length; s.rings = true; wake(); }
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
    if (brisk && now - last < 12) { raf = requestAnimationFrame(frame); return; }      // sixty a second are plenty on faster screens too
    const gone = (now - last) / 1000 || .016, dt = Math.min(.1, gone), quiet = still(), day = isDay(), moving = window.scrollY !== at.scroll; last = now;
    if (stale || moving) measure();
    if (!quiet) { s.time += dt; s.trail += dt / 58; if (s.trail > 2.6) s.trail = -.35; if (s.rings) { s.rings = false; for (const d of s.drops) { d[2] += dt; if (d[2] > 3.4) d[3] = 0; if (d[3] > 0) s.rings = true; } } }
    s.light = quiet ? 1 : s.light + (shine(s.time) - s.light) * Math.min(1, dt * 1.2);
    s.ashore = clamp((at.H - at.sea - 40) / 260); s.calm = clamp((at.scroll - at.H * .5) / (at.H * .5)) * (1 - s.ashore);
    leanX += (wantX - leanX) * Math.min(1, dt * 2.4); leanY += (wantY - leanY) * Math.min(1, dt * 2.4);
    if (now - dusked > 30000) { dusked = now; s.dusk = evening(); }
    aim(); if (!day) evenings(dt, quiet); show?.draw(day ? 99 : dt);
    // On a slow machine: fewer pixels rather than fewer frames.
    if (brisk) { trial -= 1; const was = s.quality; judge(gone); if (s.quality !== was) trial = 50; }
    // Clouds drift slowly: fifteen pictures a second are enough, fewer while someone reads, more when something stirs them.
    const stirred = s.rings || s.burst[2] > .01 || s.hush > 0 || s.storm[0] + s.storm[1] > .01 || s.light > 1.3, ashore = Boolean(strand) && at.sea < at.H;
    if (quiet ? !soft || !painted || !moving || ashore : stirred || now - painted > (moving ? 30 : s.calm > .9 ? 110 : 62)) { if (heaven?.draw()) painted = now; }
    if (ashore) strand.draw();
    const dim = (Math.round((1 - .82 * clamp(Math.max(s.burst[2] * 1.25, s.hush, s.ember))) * 16) / 16).toFixed(2); if (dim !== dimmed) { dimmed = dim; for (const layer of sky.querySelectorAll('.sky-layer')) layer.style.setProperty('--stars', dim); }
    if (!quiet) next(stirred || moving || ashore || trial > 0 && painted > 0 || show?.busy() || Math.abs(wantX - leanX) + Math.abs(wantY - leanY) > .02);
  }
  function next(soon) {
    brisk = Boolean(soon); if (raf) return; window.clearTimeout(timer);
    if (soon) raf = requestAnimationFrame(frame); else timer = window.setTimeout(() => { raf ||= requestAnimationFrame(frame); }, s.calm > .9 ? 100 : 50);
  }
  function wake() { window.clearTimeout(timer); brisk = false; if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  /* ---------- Ramune: the sky fizzes ---------- */
  const layer = (name, parent) => { const canvas = document.createElement('canvas'); canvas.className = name; canvas.setAttribute('aria-hidden', 'true'); canvas.hidden = true; parent.append(canvas); return canvas; };
  // Gas in water, or glass: hardly there in the middle, dark where light is turned away at the rim, bright where it gathers.
  function bead(size, glass) {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = size; const g = canvas.getContext('2d'), m = size / 2, R = size * .45;
    const paint = (q, stops) => { stops.forEach(([at, tone]) => q.addColorStop(at, `rgba(${tone})`)); g.fillStyle = q; };
    const spot = (x, y, w, h, turn, ...stops) => { g.save(); g.translate(m + x * R, m + y * R); g.rotate(turn); g.scale(w * R, h * R); paint(g.createRadialGradient(0, 0, 0, 0, 0, 1), stops); g.fillRect(-1, -1, 2, 2); g.restore(); };
    g.beginPath(); g.arc(m, m, R, 0, 7); g.clip();
    if (glass) {                               // a marble shows the sky upside down
      paint(g.createLinearGradient(0, m - R, 0, m + R), [[0, '236,250,250,.80'], [.26, '214,242,246,.62'], [.44, '150,214,236,.46'], [.70, '66,160,220,.52'], [1, '22,104,184,.70']]); g.fillRect(0, 0, size, size);
      spot(.10, .46, .62, .30, -.1, [0, '222,252,255,.80'], [.5, '176,238,250,.32'], [1, '176,238,250,0']); spot(-.05, -.08, .86, .13, -.16, [0, '255,255,255,.42'], [.6, '255,255,255,.14'], [1, '255,255,255,0']);
    }
    paint(g.createRadialGradient(m, m, 0, m, m, R), glass ? [[0, '8,74,146,0'], [.80, '8,74,146,.05'], [.93, '8,74,146,.34'], [.975, '8,74,146,.42'], [1, '236,250,255,.7']] : [[0, '255,255,255,.03'], [.55, '170,222,246,.09'], [.80, '110,194,238,.15'], [.91, '12,92,170,.34'], [.955, '12,86,160,.40'], [.98, '236,250,255,.62'], [1, '236,250,255,.25']]); g.fillRect(0, 0, size, size);
    g.globalCompositeOperation = 'lighter'; spot(-.30, -.62, .50, .17, -.42, [0, '255,255,255,.95'], [.45, '255,255,255,.55'], [1, '255,255,255,0']); spot(.34, .66, .46, .13, -.48, [0, '236,252,255,.60'], [1, '236,252,255,0']);
    return canvas;
  }
  function ramune() {
    const canvas = layer('fizz', sky), g = canvas.getContext('2d'), gas = [bead(24), bead(96)], glass = bead(128, true), rnd = Math.random;
    let bubbles = [], marbles = [], pops = [], raf = 0, last = 0, W = 0, H = 0, press = null, owed = 0;
    const add = (x, y, spread, kick) => { if (bubbles.length > 230) return; const r = 1.1 + rnd() ** 5.5 * 12; bubbles.push({ x: x + (rnd() - .5) * spread, y: y + (rnd() - .5) * spread * .5, r, vx: (rnd() - .5) * kick, vy: -rnd() * kick * .6, up: 58 + r * 11 + rnd() * 26, phase: rnd() * 7, age: 0, end: r > 4 && rnd() < .5 ? rnd() * H * .5 : -30 }); };
    const pop = (b) => { pops.push({ x: b.x, y: b.y, r: b.r, age: 0, turn: rnd() * 6 }); b.gone = true; };
    function draw(now) {
      raf = 0; const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
      if (W !== at.W || H !== at.H) { W = at.W; H = at.H; const k = Math.min(window.devicePixelRatio || 1, 1.5); canvas.width = W * k; canvas.height = H * k; g.setTransform(k, 0, 0, k, 0, 0); }
      g.clearRect(0, 0, W, H);
      if (press) { owed += dt * (press.age < .5 ? 130 : 46); press.age += dt; for (; owed > 1; owed--) add(press.x, press.y, 26, 90); }
      for (const m of marbles) {
        m.age += dt; if (press?.marble === m) { m.x += (press.x - m.x) * Math.min(1, dt * 16); m.y += (press.y - m.y) * Math.min(1, dt * 16); } else { m.v += (118 - m.v) * Math.min(1, dt * 1.6); m.y += m.v * dt; m.x += Math.sin(m.age * 2.1 + m.phase) * 13 * dt; if (rnd() < dt * 11) add(m.x, m.y - 10, 12, 14); }
        const grow = Math.min(1, m.age * 7), r = 15.5 * grow, jolt = press?.marble === m ? Math.sin(m.age * 46) * .5 : 0, low = clamp((H - m.y) / 90); g.globalAlpha = low; g.drawImage(glass, m.x - r * 1.11 + jolt, m.y - r * 1.11, r * 2.22, r * 2.22); m.gone = m.y > H + 20;
      }
      for (const b of bubbles) {
        b.age += dt; const swim = Math.min(1, b.age * 1.8); b.vx *= Math.exp(-2.4 * dt); b.vy += (-b.up - b.vy) * Math.min(1, dt * 2.6); b.x += (b.vx + Math.cos(b.age * (7 - Math.min(4, b.r * .4)) + b.phase) * (6 + b.r * 1.7) * swim) * dt; b.y += b.vy * dt; b.r += dt * b.r * .035;
        if (b.y < b.end) { if (b.r > 2.6) pop(b); else b.gone = true; continue; }
        const squash = 1 + Math.sin(b.age * 11 + b.phase) * .045 * Math.min(1, b.r / 6), w = b.r * 1.11 * squash, h = b.r * 1.11 / squash; g.globalAlpha = Math.min(.96, b.age * 9); g.drawImage(gas[b.r > 5 ? 1 : 0], b.x - w, b.y - h, w * 2, h * 2);
      }
      g.lineCap = 'round';
      for (const p of pops) { p.age += dt; const k = p.age / .24; if (k >= 1) { p.gone = true; continue; } g.globalAlpha = (1 - k) * .85; g.strokeStyle = '#fff'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i < 7; i++) { const a = p.turn + i * .9, from = p.r * (1 + k * .5), to = from + p.r * .42 * (1 - k); g.moveTo(p.x + Math.cos(a) * from, p.y + Math.sin(a) * from); g.lineTo(p.x + Math.cos(a) * to, p.y + Math.sin(a) * to); } g.stroke(); }
      const stay = (one) => !one.gone; bubbles = bubbles.filter(stay); marbles = marbles.filter(stay); pops = pops.filter(stay);
      if (!isDay() || still()) { bubbles = []; marbles = []; pops = []; press = null; }
      if (press || bubbles.length || marbles.length || pops.length) raf = requestAnimationFrame(draw); else canvas.hidden = true;
    }
    const run = () => { canvas.hidden = false; if (!raf) { last = performance.now(); raf = requestAnimationFrame(draw); } };
    return {
      press(x, y) { const marble = { x, y, v: 0, age: 0, phase: rnd() * 6 }; if (marbles.length < 5) marbles.push(marble); press = { x, y, age: 0, marble }; for (let i = 0; i < 22; i++) add(x, y, 20, 190); run(); },
      move(x, y) { if (press) { press.x = x; press.y = y; } for (const b of bubbles) if (b.r > 5 && !b.gone && Math.hypot(b.x - x, b.y - y) < b.r + 5) pop(b); },
      release() { press = null; },
    };
  }

  /* ---------- A sparkler for the hand ---------- */
  // Senko hanabi, held by its paper string: a bud, then peonies, then pine needles, and at the end falling chrysanthemums.
  function sparkler() {
    const SIZE = 440, STRING = 74, canvas = layer('sparkler', document.body), g = canvas.getContext('2d'), rnd = Math.random; let lit = null, raf = 0, last = 0, k = 0;
    const throwSpark = (list, x, y, a, length, width, order, fall, stage, start) => {
      const n = 7; let vx = Math.cos(a), vy = Math.sin(a), t = start; const pace = .10 / n * (.7 + length / 70);
      for (let i = 0; i < n; i++) { const X = x + vx * length / n, Y = y + vy * length / n; list.push([x, y, X, Y, width * (1 - i / n * .55), t, i / n, order]); t += pace; x = X; y = Y; vy += fall * .16; vx += (rnd() - .5) * .10; }
      if (order < 2 && (stage === 1 || stage === 2 && rnd() < .62)) for (let i = stage === 1 ? 5 + Math.floor(rnd() * 3) : 3 + Math.floor(rnd() * 2); i > 0; i--) throwSpark(list, x, y, a + (rnd() - .5) * (stage === 1 ? 5.2 : 2.1), length * (.22 + rnd() * .22), width * .72, order + (stage === 1 ? 2 : 1), fall, stage, t);
      return t;
    };
    const glow = (x, y, r, tone, alpha) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${tone},${alpha})`); q.addColorStop(.3, `rgba(${tone},${alpha * .34})`); q.addColorStop(1, `rgba(${tone},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
    function end() { lit = null; s.ember = 0; canvas.hidden = true; wake(); }
    function draw(now) {
      raf = 0; if (!lit) return; const f = lit, dt = Math.min(.05, (now - last) / 1000 || .016); last = now; f.t += dt; const { t } = f, stage = t < 1.1 ? 0 : t < 3.2 ? 1 : t < 7 ? 2 : 3, dim = t > 7 ? Math.max(0, 1 - (t - 7) / 3.4) : 1;
      if (isDay() || still()) { end(); return; }
      // The ember hangs from the string and swings after the hand. A jerk, or its time, and it drops.
      f.vx += ((f.x - f.ex) * 62 - f.vx * 3.4) * dt; f.ex += f.vx * dt; if (!f.falling) { f.vy += ((f.y + STRING - f.ey) * 170 - f.vy * 15) * dt; f.ey += f.vy * dt; if (t > 10.2 || Math.abs(f.vx) > 1150) { f.falling = .001; f.vy = 0; } } else { f.falling += dt; f.vy += 760 * dt; f.ey += f.vy * dt; if (f.falling > .75) { end(); return; } }
      const left = f.x - SIZE / 2, top = f.y + STRING - SIZE / 2; canvas.style.transform = `translate(${left}px, ${top}px)`; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, SIZE, SIZE); g.globalCompositeOperation = 'lighter';
      const x = f.ex - left, y = f.ey - top, hx = SIZE / 2, hy = SIZE / 2 - STRING, out = f.falling ? Math.max(0, 1 - f.falling / .7) : 1, size = (1.6 + 3.6 * Math.min(1, t / 1.1) * (.5 + .5 * dim)) * (1 + Math.sin(t * 38) * .05);
      if (!f.falling) { const q = g.createLinearGradient(hx, hy, x, y); q.addColorStop(0, 'rgba(214,176,190,.16)'); q.addColorStop(.7, 'rgba(222,160,150,.36)'); q.addColorStop(1, 'rgba(255,190,130,.9)'); g.strokeStyle = q; g.lineWidth = 1.3; g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo(hx + (x - hx) * .28, hy + (y - hy) * .55, x, y - size * .6); g.stroke();
        f.owed += dt * [2.4, 9, 62, 17][stage] * (.4 + .6 * dim); for (; f.owed > 1; f.owed--) { const list = [], a = rnd() * 6.283, stop = throwSpark(list, Math.cos(a) * size, Math.sin(a) * size, a, [12, 42, 54, 46][stage] * (.6 + .8 * rnd()), 1.5, 0, stage === 3 ? 1.5 : .18, stage, 0); f.sparks.push({ list, stop: stop + .3, age: 0, x: f.ex, y: f.ey, warm: stage === 3 }); } }
      const flicker = .82 + .18 * Math.sin(t * 31) * Math.sin(t * 17.3), light = [.10, .20, .30, .12][stage] * (.6 + .4 * dim) * flicker * out; glow(x, y, 170, '255,140,60', light); glow(x, y, 26, '255,120,40', (.55 * dim + .12) * out); s.ember = clamp(light * 1.9, 0, .6); wake();
      g.lineCap = 'round';
      for (const one of f.sparks) { one.age += dt; const ox = one.x - left, oy = one.y - top; for (const [x1, y1, x2, y2, w, from, far, order] of one.list) { const age = one.age - from; if (age < 0 || age > .24) continue; const a = (1 - age / .24) * (1 - far * .62) * (order ? .78 : .95) * (.35 + .65 * dim); g.strokeStyle = `rgba(255,${Math.round(238 - 90 * far - (one.warm ? 34 : 0))},${Math.round(196 - 140 * far)},${a.toFixed(3)})`; g.lineWidth = w; g.beginPath(); g.moveTo(ox + x1, oy + y1); g.lineTo(ox + x2, oy + y2); g.stroke(); } }
      f.sparks = f.sparks.filter((one) => one.age < one.stop);
      const q = g.createRadialGradient(x - size * .2, y - size * .2, 0, x, y, size); q.addColorStop(0, `rgba(255,243,214,${out})`); q.addColorStop(.5, `rgba(255,${Math.round(130 + 44 * dim)},84,${out})`); q.addColorStop(1, `rgba(255,88,20,${.9 * out})`); g.fillStyle = q; g.beginPath(); g.arc(x, y, size, 0, 7); g.fill();
      raf = requestAnimationFrame(draw);
    }
    return {
      light(x, y) { k = Math.min(window.devicePixelRatio || 1, 2); if (canvas.width !== SIZE * k) canvas.width = canvas.height = SIZE * k; canvas.hidden = false; lit = { x, y, ex: x, ey: y + STRING, vx: 0, vy: 0, t: 0, owed: 0, sparks: [], falling: 0 }; last = performance.now(); raf ||= requestAnimationFrame(draw); },
      move(x, y) { if (lit) { lit.x = x; lit.y = y; } },
      // How far it had burnt, and where the ember is, for the firework it turns into. Nothing, if it has dropped.
      let() { if (!lit) return null; const { t, ex, ey, falling } = lit; if (falling) return { t: 0 }; end(); return { t, x: ex, y: ey }; },
    };
  }
  let soda = null, stick = null, holding = 0, answered = false;
  function lay(x, y) {                          // a hand on the sky
    if (isDay()) { answered = true; (soda ??= ramune()).press(x, y); drop(x, y, .5); } else holding = window.setTimeout(() => { holding = 0; answered = true; (stick ??= sparkler()).light(x, y); }, 230);
  }
  function raise() {
    window.clearTimeout(holding); holding = 0; soda?.release(); const left = stick?.let(); if (!left || !left.t) return;
    const power = clamp(left.t / 5) * (left.t > 7 ? .7 : 1); opening = 0; root.classList.remove('is-clearing');
    fireworks()?.launch(left.x, Math.max(120, left.y - 130 - 170 * power), Math.min(84 + 170 * power, at.W * .42, at.H * .38), left.t < 1.1 ? 'gold' : left.t < 3.2 ? pick(['red', 'blue']) : 'willow', left.y); wake();
  }

  let px = -999, py = -999, moved = 0;
  window.addEventListener('pointermove', (event) => {
    if (still()) return; if (holding && Math.hypot(event.clientX - px, event.clientY - py) > 14 && event.pointerType === 'touch') { window.clearTimeout(holding); holding = 0; }
    soda?.move(event.clientX, event.clientY); stick?.move(event.clientX, event.clientY); if (event.pointerType === 'touch') return;
    wantX = event.clientX / at.W * 2 - 1; wantY = event.clientY / at.H * 2 - 1;
    const far = Math.hypot(event.clientX - px, event.clientY - py); moved += px < 0 ? 0 : far; px = event.clientX; py = event.clientY;
    // On the dry sand the pointer is a finger: it writes, until a wave takes it back.
    const down = strand ? strand.inside(py) : -1;
    if (down > 0 && strand.dry(px, down)) { strand.write(px, down); moved = 0; return; }
    strand?.lift();
    if (moved > 74) { moved = 0; drop(px, py, clamp(far / 60, .10, .34)); }
  }, { passive: true });
  // By day a press makes the sky fizz. By night a click on it sends a firework up; held, it lights a sparkler first.
  const COVERED = 'a, button, input, summary, p, h1, h2, h3, li, img, figure, .card, .pet-dock, .season-panel';
  document.addEventListener('pointerdown', (event) => {
    answered = false; if (still() || event.button || !event.target.closest || event.target.closest(COVERED)) return;
    const { clientX: x, clientY: y } = event, water = strand ? strand.inside(y) : -1; if (water >= 0) return; px = x; py = y;
    if (event.pointerType === 'touch' && isDay()) holding = window.setTimeout(() => { holding = 0; lay(x, y); }, 260); else lay(x, y);      // a finger may only want to scroll
  });
  for (const type of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(type, raise);
  document.addEventListener('click', (event) => {
    if (answered || still() || event.target.closest(COVERED)) { answered = false; return; }
    const { clientX: x, clientY: y } = event, water = strand ? strand.inside(y) : -1;
    if (water > 0 && strand.dry(x, water)) { strand.write(x, water, true); strand.lift(); return; }
    if (water >= 0) { drop(x, y, 1); return; }
    if (isDay()) { lay(x, y); window.setTimeout(raise, 260); answered = false; return; }
    if ([...document.querySelectorAll('.stage')].some((stage) => { const r = stage.getBoundingClientRect(); return ((x - r.left - r.width / 2) / (r.width * .36)) ** 2 + ((y - r.top - r.height / 2) / (r.height * .40)) ** 2 < 1; })) return;
    opening = 0; root.classList.remove('is-clearing');
    fireworks()?.launch(x, y, 88 + Math.random() * 62, pick(['gold', 'red', 'blue', 'willow']), Math.min(at.H * 1.02, at.sea + LINE)); wake();
  });
  window.addEventListener('scroll', () => { if (!raf) wake(); }, { passive: true }); window.addEventListener('resize', () => { stale = true; wake(); }, { passive: true });
  document.addEventListener('visibilitychange', wake); if (window.ResizeObserver) new ResizeObserver(() => { stale = true; if (!raf) wake(); }).observe(document.body);
  let theme = root.dataset.theme;
  new MutationObserver(() => { if (theme !== root.dataset.theme) { theme = root.dataset.theme; stale = true; nightfall(false); } wake(); }).observe(root, { attributes: true, attributeFilter: ['data-theme', 'class'] });
  if (!isDay() && !still() && !session.get('summer-opened')) root.classList.add('is-clearing');       // no stars before the firework
  afterPaint(() => {
    measure(); heaven = heavens(); if (!heaven) { lens.remove(); root.classList.remove('is-clearing'); plain(); return; }
    nightfall(true); wake();
    // The beach is at the end of the page: made when it comes near, or when nothing else is going on.
    const holder = document.querySelector('.sea'); if (!holder || !document.querySelector('.footer')) return;
    const arrive = () => { if (!strand) { strand = shore(holder); stale = true; wake(); } };
    new IntersectionObserver((seen, me) => { if (seen.some((one) => one.isIntersecting)) { me.disconnect(); arrive(); } }, { rootMargin: '50% 0px' }).observe(holder);
    quietly(arrive, 1800);
  });
})();
