/* Star-dust sea creatures. One set of particles, five forms: a butterfly-tail
   goldfish, a school of small fish, a nautilus, a manta ray and a jellyfish. All geometry is generated
   here and animated in one vertex shader; no libraries, images or requests.

   Markup: any element with data-stage="goldfish|school|nautilus|manta|jelly|stray"
   reserves the space. The creature rests on the stage nearest the middle of the
   screen and swims across when that changes. Elements with data-form="..." inside
   a [data-forms-for] list change the form while they are hovered or focused.
   data-turn is the heading of the goldfish at rest, in radians. */
(() => {
  'use strict';
  const stages = [...document.querySelectorAll('[data-stage]')];
  if (!stages.length) return;

  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const store = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch { /* optional */ } } };
  let paused = store.get('creature-paused') === '1' || (reduced.matches && store.get('creature-paused') !== '0');
  root.classList.toggle('is-still', paused);

  // The words come first: everything below waits until the page has been painted once.
  requestAnimationFrame(() => window.setTimeout(() => {
  const TAU = Math.PI * 2;
  const COUNT = window.matchMedia('(max-width: 680px)').matches ? 15000 : 26000;
  const KINDS = { goldfish: 0, school: 1, nautilus: 2, manta: 3, jelly: 4, stray: 1 };

  function random(seed) {
    return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let n = Math.imul(seed ^ seed >>> 15, 1 | seed); n ^= n + Math.imul(n ^ n >>> 7, 61 | n); return ((n ^ n >>> 14) >>> 0) / 4294967296; };
  }

  /* ---------- Forms: four numbers, a tint and a size for every particle ---------- */
  // tint: 0 cool, 1 warm accent, 2 bright detail, 3 drawn only by day. The shader gives the numbers their meaning.
  const FORMS = {
    goldfish(rng, put, n) {
      // Seen from above, with a short round body and a tail that opens like a butterfly.
      // s runs from the nose (0) to the root of the tail (1); a is the angle around the body.
      const patches = [[.13, .1, .13, 1.0], [.5, .55, .2, 1.0], [.56, -.75, .12, .5], [.86, -.2, .12, 1.1]];
      const warm = (s, a) => {
        if (Math.sin(a) < -.1) return 0;
        const side = Math.cos(a), wob = .22 * Math.sin(s * 31 + side * 5) + .16 * Math.sin(s * 17 - side * 9);
        return patches.some(([ps, pa, rs, ra]) => ((s - ps) / rs) ** 2 + ((side - pa) / ra) ** 2 < 1 + wob) ? 1 : 0;
      };
      const eye = (s, a) => { const f = Math.cos(a) < 0 ? Math.PI - a : a; return ((s - .185) * .68 / .0095) ** 2 + (Math.atan2(Math.sin(f - .62), Math.cos(f - .62)) * .125 / .0095) ** 2 < 1.4; };
      const skin = (s, a, size) => { if (!eye(s, a)) put(0, s, a, 0, warm(s, a), size); };
      const rows = 25, cols = 24, perArc = Math.max(5, Math.round(n * .27 / (rows * cols)));
      for (let i = 0; i < rows; i++) {              // scales, each opening toward the tail
        const s0 = .31 + .67 * i / rows, ds = .67 / rows;
        for (let j = 0; j < cols; j++) {
          const a0 = (j + (i % 2) * .5) / cols * TAU;
          for (let k = 0; k < perArc; k++) { const f = (k + rng() * .7) / perArc * 2 - 1; skin(s0 + ds * 1.14 * (1 - f * f), a0 + f * TAU / cols * .5, .8 + rng() * .45); }
        }
      }
      const rings = 26, dots = n * .1;               // head: an even stipple
      for (let i = 0; i < rings; i++) {
        const s = .006 + .3 * ((i + .5) / rings) ** 1.2, around = Math.round(dots / rings * 1.5 * Math.sin(Math.PI / 2 * Math.min(1, s / .28)) ** .7);
        for (let k = 0; k < around; k++) skin(s + (rng() - .5) * .006, (k + (i % 2) * .5 + (rng() - .5) * .3) / around * TAU, .7 + rng() * .4);
      }
      for (let i = 0; i < n * .012; i++) { const t = (rng() * 2 - 1) * 1.15; put(0, .295 + .024 * Math.cos(t * 1.5), rng() < .5 ? t : Math.PI - t, 0, 0, .9); } // gill covers
      for (let i = 0; i < n * .035; i++) skin(.28 + rng() * .7, rng() * TAU, .5 + rng() * .5);
      const rays = (count, part, w, share, tint, keep = .6) => {
        for (let i = 0; i < n * share; i++) {
          const u = (Math.floor(rng() * count) + .5 + (rng() - .5) * .14) / count, v = rng() ** keep;
          put(part, u, v, w, tint && v < .34 + .2 * Math.sin(u * 9 + w) && rng() < .8 ? 1 : 0, .92 - v * .34 + rng() * .36);
        }
      };
      for (const side of [1, -1]) {
        rays(44, 1, side, .185, 1, .56);            // the tail opens like two wings
        for (let i = 0; i < n * .02; i++) put(1, rng(), .99 + rng() * .012, side, 0, .8);     // its hem
        for (let i = 0; i < n * .008; i++) put(1, rng() < .5 ? .006 : .994, rng() ** .7, side, 0, .85);
        rays(16, 2, side, .034, 0);                 // pectoral fins
        rays(10, 3, side, .014, 0);                 // pelvic fins
        for (let i = 0; i < 30; i++) put(6, i / 30 * TAU, side, 1, 2, .56);          // small, quiet eyes
        put(6, 2.1, side, .3, 2, 1.8);              // with a glint that shows by night
        for (let i = 1; i < 46; i++) put(6, i * 2.399963, side, Math.sqrt(i / 46) * .82, 3, .8);
      }
      rays(24, 4, 0, .018, 1);                       // dorsal fin
    },
    school(rng, put, n, stray) {
      const body = 44, fish = Math.floor(n * .97 / body);
      for (let i = 0; i < fish; i++) {
        const lost = stray && i === 0;
        const phase = rng(), ring = lost ? 2.35 : (rng() + rng() + rng()) / 3 * 2 - 1, lift = lost ? -.9 : (rng() + rng()) - 1;
        const tint = lost || (!stray && rng() < .07) ? 1 : 0;
        for (let k = 0; k < body; k++) {
          const l = k / body, side = rng() * 2 - 1;
          put(phase + (lost ? 10 : 0), ring, l, lift + Math.round(side * 40) * 10, tint, (lost ? 1.6 : 1.05) - l * .5);
        }
      }
    },
    nautilus(rng, put, n) {
      const turns = 2.62 * TAU, b = .1759;
      const from = turns * .24, pick = () => { const lo = Math.exp(1.5 * b * from), hi = Math.exp(1.5 * b * turns); return Math.log(lo + rng() * (hi - lo)) / (1.5 * b); };
      for (let i = 0; i < n * .66; i++) {            // growth lines on the shell
        const rib = 210, t = rng() < .62 ? Math.round(pick() / turns * rib) / rib * turns : pick(), a = rng() * TAU;
        const stripe = Math.sin(t * 5.2 + Math.cos(a) * 1.7) > .45 && Math.cos(a) > -.1 && t > turns * .52 && t < turns * .93;
        put(0, t, a, 0, stripe ? 1 : 0, .7 + rng() * .5);
      }
      for (let i = 0; i < n * .07; i++) put(0, pick(), (rng() < .72 ? 0 : Math.PI) + (rng() - .5) * .12, 0, 0, 1); // rim
      for (let i = 0; i < n * .2; i++) {            // chamber walls
        const wall = Math.floor(Math.pow(rng(), .72) * 36), t = turns * .3 + wall / 36 * turns * .52;
        put(1, t, rng() * 2 - 1, (rng() - .5) * .7, rng() < .5 ? 1 : 0, .8 + rng() * .4);
      }
      for (let i = 0; i < n * .035; i++) put(2, turns * .3 + rng() * turns * .53, rng(), 0, 2, .8); // siphuncle
      for (let i = 0; i < n * .035; i++) put(0, turns, rng() * TAU, 0, 0, 1.15); // aperture
    },
    manta(rng, put, n) {
      for (let i = 0; i < n * .8; i++) {
        let u = rng() * 2 - 1, c = rng();
        const mode = rng();
        if (mode < .42) c = Math.round(c * 22) / 22; else if (mode < .72) u = Math.round(u * 46) / 46;
        const a = Math.abs(u), mark = (a > .1 && a < .34 && c < .3 + a * .4 && c > .1) || c < .02;
        put(rng() < .7 ? 0 : 1, u, c, 0, mark ? 1 : 0, .7 + rng() * .5);
      }
      for (let i = 0; i < n * .075; i++) { const u = rng() * 2 - 1; put(0, u, rng() < .6 ? 0 : 1, 0, 0, 1); } // edges
      for (let i = 0; i < n * .035; i++) put(2, rng(), rng() < .5 ? 1 : -1, rng(), 0, .95); // head fins
      for (let i = 0; i < n * .045; i++) put(3, rng() ** .8, rng() - .5, 0, 0, .9);         // tail
      for (const s of [1, -1]) for (let i = 0; i < 5 * 60; i++) { const k = i % 5; put(4, k, s, rng(), 2, .8); } // gills
    },
    jelly(rng, put, n) {
      for (let i = 0; i < n * .42; i++) {
        const mode = rng(); let a = rng() * TAU, v = Math.sqrt(rng());
        if (mode < .5) a = Math.round(a / TAU * 40) / 40 * TAU; else if (mode < .7) v = Math.round(v * 16) / 16;
        put(0, a, v, rng() < .75 ? 1 : .8, 0, .7 + rng() * .5);
      }
      for (let i = 0; i < n * .05; i++) put(0, rng() * TAU, .985 + rng() * .02, 1, rng() < .5 ? 1 : 0, 1.1); // rim
      for (let i = 0; i < n * .04; i++) { const k = Math.floor(rng() * 4), a = rng() * TAU; put(3, k, a, rng(), 1, .9); } // inner rings
      for (let i = 0; i < n * .27; i++) put(1, Math.floor(rng() * 34) / 34 * TAU, rng() ** .85, rng(), 0, .75 + rng() * .3); // tentacles
      for (let i = 0; i < n * .2; i++) put(2, Math.floor(rng() * 5) / 5 * TAU, rng() ** .8, rng(), rng() < .28 ? 1 : 0, .7 + rng() * .4); // arms
    },
  };

  function build(name) {
    const rng = random(20261222), data = new Float32Array(COUNT * 6);
    let i = 0;
    const put = (a, b, c, d, tint, size) => { if (i < COUNT) data.set([a, b, c, d, tint, size], i++ * 6); };
    const key = name === 'stray' ? 'school' : FORMS[name] ? name : 'goldfish';
    FORMS[key](rng, put, COUNT * .985, name === 'stray');
    const drawn = i;
    // Whatever is left repeats existing points as loose dust (negative size marks it).
    while (i < COUNT) { const s = Math.floor(rng() * drawn) * 6; data.set(data.subarray(s, s + 5), i * 6); data[i * 6 + 5] = -(.5 + rng() * .9); i++; }
    // Shuffle so neighbours in one form scatter in the next.
    for (let k = COUNT - 1; k > 0; k--) {
      const j = Math.floor(rng() * (k + 1)) * 6, m = k * 6;
      for (let q = 0; q < 6; q++) { const t = data[m + q]; data[m + q] = data[j + q]; data[j + q] = t; }
    }
    return data;
  }

  /* ---------- Shaders ---------- */
  const VERTEX = `
  precision highp float;
  attribute vec4 a, b; attribute vec2 ai, bi; attribute vec4 seed;
  uniform float kindA, kindB, morph, form, time, beat, bend, day, dpr, scale, burst, alpha, travel;
  uniform vec2 view, center, pointer, look; uniform float turn, summer, snug;
  varying vec4 color;
  const float TAU = 6.2831853;
  mat2 rot(float r) { float c = cos(r), s = sin(r); return mat2(c, s, -s, c); }

  // Goldfish seen from above: a short round body and a tail that opens like a butterfly.
  float swell(float s, float peak, float blunt, float taper) {
    float k = 1. - min(s / peak, 1.); return s < peak ? pow(max(1. - k * k, 0.), blunt) : pow(max(cos(1.5708 * min(1., (s - peak) / (1. - peak))), 0.), taper);
  }
  float bodyW(float s) { s = clamp(s, 0., 1.); return .192 * swell(s, .44, .56, 1.) + .02 * smoothstep(.3, 1., s); }
  vec2 spine(float s) {
    float e = min(s, 1.) + .4 * max(s - 1., 0.), amp = .008 + .058 * e * e, q = e - .3;
    return vec2(.44 - .68 * s, amp * sin(s * 3.1 - beat) + bend * .62 * q * abs(q));
  }
  vec3 goldfish(vec4 p, vec4 sd, out float glow) {
    glow = 1.;
    if (p.x < .5) {
      vec2 c = spine(p.y), d = normalize(spine(p.y + .02) - c), n = vec2(-d.y, d.x);
      float w = bodyW(p.y), up = sin(p.z);
      glow = .24 + .95 * pow(1. - abs(up), 1.8) + .6 * smoothstep(.1, .9, up);
      if (up < -.05) glow *= .5;
      return vec3(c + n * w * cos(p.z), w * .8 * up);
    }
    if (p.x < 1.5) {
      float u = p.y, v = p.z, open = (1. + .07 * sin(beat * .5)) * (1. - .6 * travel);
      vec2 c = spine(.97), d = normalize(spine(1.) - spine(.9)), n = vec2(-d.y, d.x) * p.w;
      float a0 = mix(1.46, -.035, pow(u, .92)) * open, len = (.6 + .05 * sin(u * 9.) * (1. - u) - .13 * exp(-pow((u - .52) / .17, 2.)) - .27 * smoothstep(.74, 1.02, u) + .01 * abs(sin(u * 20.4))) * (1. + .1 * travel);
      float ang = a0 - (.24 + .4 * (1. - u)) * v * v + (.12 - .085 * u) * v * sin(v * 3.4 - beat + u * 1.6);
      vec2 q = c + n * .006 + (d * cos(ang) + n * sin(ang)) * v * len;
      float fold = sin(u * 15. + v * 4.5 - beat * .8 + p.w);
      glow = (1. - v * .46) * (1.3 + .42 * fold) + .5 * smoothstep(.955, 1., v) + .3 * smoothstep(.02, .0, u) + .15 * smoothstep(.98, 1., u);
      return vec3(q + (sd.xy - .5) * pow(v, 9.) * .016, .012 + (.075 - .035 * u) * v * sin(v * 4.2 - beat * .9 + u * 5. + p.w * .7) - .07 * v * v);
    }
    if (p.x < 3.5) {
      float big = p.x < 2.5 ? 1. : 0., root = mix(.66, .335, big), v = p.z;
      vec2 c = spine(root), d = normalize(spine(root + .02) - c), n = vec2(-d.y, d.x) * p.w;
      float stroke = sin(time * mix(1.5, 2.1, big) + p.w * .7) * mix(.12, .24, big);
      float ang = mix(.3, 1.4, p.y) + stroke, len = mix(.13, .235, big) * (.72 + .38 * sin(p.y * 2.5 + .45));
      ang -= v * v * .4;
      vec2 o = (d * cos(ang) + n * sin(ang)) * v * len;
      glow = (1. - v * .5) * 1.25 + .45 * smoothstep(.94, 1., v) + .3 * smoothstep(.94, 1., p.y);
      return vec3(c + n * bodyW(root) * .9 + o + (sd.xy - .5) * pow(v, 8.) * .03, -.04 + .04 * v * sin(time * 1.8 + p.y * 3.));
    }
    if (p.x < 4.5) {
      float s = .36 + p.y * .44, h = (.1 - .045 * p.y) * (.55 + .45 * sin(p.y * 2.9 + .2));
      vec2 c = spine(s + p.z * .12), d = normalize(spine(s + .02) - spine(s)), n = vec2(-d.y, d.x);
      glow = 1.05 - p.z * .4;
      return vec3(c + n * p.z * h * (.5 + .45 * sin(time * .9 + p.y * 2.6)), bodyW(s) * .78 + p.z * h);
    }
    vec2 c = spine(.185); float w = bodyW(.185); glow = p.w > .95 ? 1.2 : (p.w < .31 ? 1.7 : 1.3);
    return vec3(c + vec2(cos(p.y) * .0105 * p.w, p.z * w * cos(.62) + sin(p.y) * .0092 * p.w), w * .8 * sin(.62));
  }

  vec3 school(vec4 p, vec4 sd, out float glow) {
    float lost = step(5., p.x), ring = p.y;
    float side = floor(p.w / 10. + .5) / 40., lift = p.w - floor(p.w / 10. + .5) * 10.;
    float R = .66 + .3 * ring;
    float wob = sin(time * .5 + p.x * 40.) * .03;
    float an = p.x * TAU + time * mix(.34 / (R + .15), -.12, lost) - p.z * mix(.11, .2, lost) / R * mix(1., -1., lost);
    float w = mix(.0088, .024, lost) * sin(3.1416 * pow(p.z, .55)) + .009 * smoothstep(.82, 1., p.z);
    float swim = .012 * p.z * sin(time * 9. + p.x * 90. - p.z * 5.);
    vec3 q = vec3(cos(an) * (R + wob + side * w + swim), sin(an) * (R + wob + side * w + swim), 0.);
    q.z = lift * .3 * (1. - .4 * abs(ring)) + .07 * sin(an * 2. + time * .4) + side * w;
    glow = .75 + .75 * (1. - p.z);
    glow *= .74 + .3 * sin(an + 1.2);
    return q;
  }

  vec3 nautilus(vec4 p, vec4 sd, out float glow) {
    float b = .1759, g = .0345 * exp(b * p.y), t = p.y + 2.2; vec2 off = vec2(.12, .1);
    vec2 dir = vec2(cos(t), -sin(t));
    if (p.x < .5) {
      float flat_ = sin(p.z); glow = .3 + .95 * pow(1. - abs(flat_), 1.7);
      return vec3(dir * g * (1. + .53 * cos(p.z)) + off, g * .5 * flat_);
    }
    if (p.x < 1.5) {
      float r = 1. + .53 * p.z, bow = .2 * (1. - p.z * p.z);
      vec2 d2 = vec2(cos(t - bow), -sin(t - bow)); glow = .85;
      return vec3(d2 * g * r + off, g * p.w * sqrt(max(0., 1. - p.z * p.z)) * .9);
    }
    glow = 1.2; return vec3(dir * g * (1. + .03 * sin(p.y * 12.)) + off, 0.);
  }

  vec3 manta(vec4 p, vec4 sd, out float glow) {
    glow = 1.;
    float flap = time * 1.05;
    if (p.x < 1.5) {
      float u = p.y, m = abs(u);
      float le = .36 - .04 * smoothstep(0., .12, m) - .62 * pow(m, 1.75), te = -.36 + .34 * m * (1. - m) + .1 * m * m;
      float x = mix(le, te, p.z), y = u * (1. - .1 * abs(sin(flap - m * 1.6)) * m);
      float thick = .1 * pow(1. - m, 2.2) * sqrt(max(0., sin(3.1416 * clamp(p.z, 0., 1.))));
      float z = .4 * pow(m, 1.55) * sin(flap - m * 1.75) + (p.x < .5 ? thick : -thick);
      glow = .42 + .5 * m + .55 * step(p.z, .001) + (p.x < .5 ? .1 : -.12);
      return vec3(x - .1 * m * m * cos(flap - m), y, z) * vec3(1.05);
    }
    if (p.x < 2.5) { float l = p.y; return vec3(.32 + l * .17, p.z * (.115 - .055 * l * l) + (p.w - .5) * .035 * (1. - l), -.02 - .05 * l * l) * 1.05; }
    if (p.x < 3.5) { float l = p.y; glow = 1. - l * .8; return vec3(-.36 - l * .92, .05 * l * sin(l * 5. - time * 1.2) + p.z * .012 * (1. - l), .06 * l * sin(l * 4. - time) + .03 * (1. - l)) * 1.05; }
    glow = .9; return vec3(.17 - p.y * .035, p.z * (.075 + p.w * .055), .1 - .02 * p.w) * 1.05;
  }

  vec3 jelly(vec4 p, vec4 sd, out float glow) {
    float pulse = sin(time * 1.5), rim = 1. + .085 * pulse;
    if (p.x < .5) {
      float v = p.z, open = mix(1., rim, v * v);
      float r = .5 * sin(v * 1.72) * open * p.w, y = .43 * cos(v * 1.58) - .015 - .03 * pulse * v;
      glow = .28 + .75 * pow(v, 3.) + .3 * pow(abs(sin(p.y + .6)), 3.) + .25 * (1. - p.w);
      r *= 1. + .022 * v * sin(p.y * 16.);
      return vec3(r * cos(p.y), r * sin(p.y), y * mix(1., .86, 1. - p.w) + .32);
    }
    if (p.x < 1.5) {
      float l = p.z, len = .85 + .5 * fract(sin(p.y * 91.) * 7.), sway = l * (.07 + .1 * l);
      vec2 d = vec2(cos(p.y), sin(p.y)) * (.49 * rim * (1. - .3 * l));
      d += sway * vec2(sin(l * 6. - time * 1.25 + p.y * 2.), cos(l * 5. - time * 1.05 + p.y));
      glow = 1.05 * (1. - l * .8);
      return vec3(d + (sd.xy - .5) * .012, .3 - l * len);
    }
    if (p.x < 2.5) {
      float l = p.z, w = (.055 + .05 * sin(l * 3.)) * (1. - l * .75);
      float fr = (p.w * 2. - 1.) * w + .022 * sin(l * 46. + p.w * 5. + p.y) * (1. - l);
      float an = p.y + l * 1.6 + .25 * sin(time * .7 + l * 4.);
      vec2 d = vec2(cos(an), sin(an)) * (.1 + .05 * sin(l * 5. - time * 1.1)) + vec2(-sin(an), cos(an)) * fr;
      glow = 1.05 * (1. - l * .8);
      return vec3(d, .42 - l * 1.02);
    }
    float k = p.y / 4. * TAU + .4; glow = .95;
    return vec3(vec2(cos(k), sin(k)) * .17 + vec2(cos(p.z), sin(p.z)) * .085 * (.86 + .14 * p.w), .5 + .02 * pulse);
  }

  vec3 shape(float kind, vec4 p, vec4 sd, out float glow) {
    vec3 q;
    if (kind < .5) { q = goldfish(p, sd, glow); q.x += .19; q.yz = rot(-.15 + .07 * sin(time * .55)) * q.yz; q *= 1.2; q.xy = rot(turn) * q.xy; }
    else if (kind < 1.5) { q = school(p, sd, glow); q.yz = rot(-1.0) * q.yz; q.xy = rot(-.24) * q.xy; }
    else if (kind < 2.5) { q = nautilus(p, sd, glow); q.xz = rot(.35 * sin(time * .32) + .25) * q.xz; q.xy = rot(.09 * sin(time * .5)) * q.xy; q.y += .03 * sin(time * .7); }
    else if (kind < 3.5) { q = manta(p, sd, glow); q.xy = rot(2.05) * q.xy; q.yz = rot(-.82 + .06 * sin(time * .3)) * q.yz; q *= .98; }
    else { q = jelly(p, sd, glow).xzy; q.y = q.y - .02 + .03 * sin(time * 1.5 - .8); q.yz = rot(.3) * q.yz; q.xy = rot(.2) * q.xy; q *= .92; }
    return q;
  }

  void main() {
    float ga, gb; vec3 pa = shape(kindA, a, seed, ga), pb = pa; gb = ga; vec2 info = ai;
    float k = 0.;
    if (morph > .001) {
      pb = shape(kindB, b, seed, gb);
      k = smoothstep(seed.w * .42, seed.w * .42 + .58, morph);
      info = k < .5 ? ai : bi;
    }
    vec3 q = mix(pa, pb, k); float glow = mix(ga, gb, k);
    vec3 cloud = normalize(seed.xyz - .5 + 1e-4);
    q += cloud * sin(3.1416 * k) * (.16 + .5 * seed.w);
    q.xz = rot(look.x) * q.xz; q.yz = rot(look.y) * q.yz;
    float loose = step(info.y, 0.), size = abs(info.y);
    if (loose > .5) { q += cloud * (.12 + .5 * seed.w) + .03 * vec3(sin(time * .3 + seed.x * 40.), cos(time * .24 + seed.y * 40.), 0.); glow = .55 + .45 * sin(time * (.6 + seed.z) + seed.x * 60.); }

    float arrive = smoothstep(seed.x * .5, seed.x * .5 + .5, form);
    float persp = 1. / (1. - q.z * .22);
    vec2 px = center + q.xy * vec2(1., -1.) * scale * persp;
    vec2 far = (seed.yz * 1.5 - .25) * view;
    px = mix(mix(far, center + (seed.yz - .5) * scale * 4.2, .55), px, arrive);
    px += cloud.xy * vec2(1., -1.) * burst * scale * (.25 + seed.w * 1.1);
    vec2 d = px - pointer; float near = exp(-dot(d, d) / 5200.);
    px += normalize(d + .001) * near * (14. + 22. * seed.w);

    gl_Position = vec4(px / view * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
    float s = size * (.7 + .55 * seed.w) * (scale / 360. * .72 + .52) * persp;
    gl_PointSize = max(1., s * dpr * mix(2.7, 1.75, day));

    float tint = info.x;
    vec3 cool = mix(vec3(.36, .60, .86), vec3(.86, .94, 1.), clamp(glow * .62 + seed.w * .3 - .12, 0., 1.));
    vec3 warmc = mix(vec3(1., .66, .42), vec3(1., .90, .74), seed.w);
    vec3 ink = mix(vec3(.10, .24, .38), vec3(.20, .47, .66), seed.w);
    vec3 coral = mix(vec3(.76, .28, .20), vec3(.90, .47, .35), seed.w);
    vec3 nightC = tint < .5 ? cool : (tint < 1.5 ? warmc : vec3(1.));
    vec3 dayC = tint < .5 ? ink : (tint < 1.5 ? coral : vec3(.05, .12, .2));
    if (summer > .5) {                         // red and white in the sun, a lit paper lantern at night
      float tip = smoothstep(.98, .62, info.y / 1.);
      vec3 red = mix(mix(vec3(.78, .06, .05), vec3(.93, .20, .10), seed.w), vec3(.99, .47, .36), tip * .75);
      dayC = tint < .5 ? red : (tint < 1.5 ? mix(vec3(1., .66, .52), vec3(1., .82, .72), seed.w) : vec3(.07, .08, .13));
      nightC = tint < .5 ? mix(vec3(1., .20, .09), vec3(1., .46, .20), seed.w) : (tint < 1.5 ? mix(vec3(1., .74, .42), vec3(1., .90, .70), seed.w) : vec3(1., .95, .86));
    }
    float al = clamp(glow * (tint > .5 && tint < 1.5 ? mix(1.55, 1., day) : 1.), .0, 1.7) * mix(.44, .62, day) * alpha * mix(.5, 1., arrive);
    al *= (1. + near * .8) * mix(.5, 1., smoothstep(110., 330., scale));
    if (tint > 2.5) al *= day;
    if (loose > .5) { vec2 off = abs(px - center) / scale; al *= 1. - snug * smoothstep(.84, .98, max(off.x, off.y)); }
    if (summer > .5) al *= mix(.92, 1.42, day);
    color = vec4(mix(nightC, dayC, day), al);
  }`;

  const FRAGMENT = `
  precision mediump float;
  varying vec4 color; uniform highp float day;
  void main() {
    float r = length(gl_PointCoord - .5) * 2.;
    float soft = exp(-r * r * 4.2) * smoothstep(1., .7, r), crisp = smoothstep(1., .55, r);
    float m = mix(soft, crisp, day) * color.a;
    gl_FragColor = vec4(color.rgb * m, m * mix(.12, 1., day)); // premultiplied: glows by night, inks by day
  }`;

  /* ---------- Canvas ---------- */
  const canvas = document.createElement('canvas');
  canvas.className = 'creature-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'low-power' });
  const software = (gl) => { const info = gl.getExtension('WEBGL_debug_renderer_info'); return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))); };
  // Without graphics hardware the creature is there but rests; the button still wakes it.
  if (gl && software(gl) && store.get('creature-paused') !== '0') { paused = true; root.classList.add('is-still'); }
  if (!gl) { root.classList.add('no-creatures'); root.classList.remove('is-still'); return; }
  document.body.prepend(canvas);
  const program = gl.createProgram(), attribute = { a: 0, b: 1, ai: 2, bi: 3, seed: 4 }, uniform = {};
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) { const shader = gl.createShader(type); gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader); }
  for (const name in attribute) gl.bindAttribLocation(program, attribute[name], name);
  gl.linkProgram(program);
  // The driver compiles in the background; asking too early would make the page wait for it.
  let ready = false; const later = gl.getExtension('KHR_parallel_shader_compile');
  const look = () => {
    if (gl.isContextLost()) return;
    if (later && !gl.getProgramParameter(program, later.COMPLETION_STATUS_KHR)) { window.setTimeout(look, 16); return; }
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.warn('Creatures are off:', gl.getProgramInfoLog(program)); canvas.remove(); root.classList.add('no-creatures'); return; }
    gl.useProgram(program);
    for (const name of names) uniform[name] = gl.getUniformLocation(program, name);
    // The points are worked out in a task of their own.
    window.setTimeout(() => { bufferFor(wanted); ready = true; wake(); }, 0);
  };
  const names = ['kindA', 'kindB', 'morph', 'form', 'time', 'beat', 'bend', 'day', 'dpr', 'scale', 'burst', 'alpha', 'view', 'center', 'pointer', 'look', 'turn', 'travel', 'summer', 'snug'];
  const seeds = new Float32Array(COUNT * 4), srng = random(7);
  for (let i = 0; i < seeds.length; i++) seeds[i] = srng();
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(attribute.seed);
  gl.vertexAttribPointer(attribute.seed, 4, gl.FLOAT, false, 0, 0);
  const buffers = new Map();
  const bufferFor = (name) => {
    if (!buffers.has(name)) {
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, build(name), gl.STATIC_DRAW);
      buffers.set(name, buffer);
    }
    return buffers.get(name);
  };
  const point = (name, position, info) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, bufferFor(name));
    gl.enableVertexAttribArray(position); gl.vertexAttribPointer(position, 4, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(info); gl.vertexAttribPointer(info, 2, gl.FLOAT, false, 24, 16);
  };
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  /* ---------- Motion ---------- */
  let width = 0, height = 0, dpr = 1;
  let current = stages[0].dataset.stage, next = null, morph = 0, wanted = current;
  let form = paused ? 1 : 0, time = 12, beat = 9, burst = 0, last = 0, raf = 0;
  const pointer = { x: -9999, y: -9999, tx: 0, ty: 0 };
  const body = { x: 0, y: 0, vx: 0, vy: 0, scale: 0, turn: 0, bend: .3, lx: 0, ly: 0, alpha: 1, placed: false };
  let rush = 0, quality = 1, slow = 0, snug = 0;
  // In the visual novel it is a constellation: drawn dot for dot in the grid of the picture, and handed over to it.
  const novel = root.dataset.season === 'novel', told = (shown) => { if (novel) window.novel?.fish(shown ? canvas : null, zone); };
  // On a summer night a firework comes first; the creature gathers from what falls out of it.
  let waits = !paused && root.dataset.season === 'summer' && root.dataset.theme !== 'day' && !store.get('summer-opened');
  if (root.dataset.season === 'summer') {
    window.addEventListener('summer:dusk', () => { if (!paused) { waits = true; form = 0; } });
    window.addEventListener('summer:embers', () => { waits = false; wake(); });
    if (waits) window.setTimeout(() => { waits = false; wake(); }, 9000);
  }

  function measure() {
    width = window.innerWidth; height = window.innerHeight; stale = true;
    dpr = novel ? 1 / Math.max(2, Math.round(Math.min(width / 720, height / 450))) : Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4e6 / (width * height))) * (quality < 1 ? .75 : 1);
    zone.cw = 0;
  }
  // The canvas covers the creature, not the screen. Only while its points fly together, or scatter, is it larger.
  const zone = { x: 0, y: 0, w: 0, h: 0, cw: 0, ch: 0 };
  function cover() {
    // At rest the goldfish needs little more than its own outline: its furthest dust fades first (snug), then the canvas closes in.
    const whole = form < 1 || burst > 0, close = !whole && snug >= 1, half = body.scale * (close ? 1 : 1.46) + 44, unit = close ? 16 : 96;
    const l = whole ? 0 : Math.max(0, Math.floor(body.x - half)), t = whole ? 0 : Math.max(0, Math.floor(body.y - half));
    const w = (whole ? width : Math.min(width, Math.ceil(body.x + half))) - l, h = (whole ? height : Math.min(height, Math.ceil(body.y + half))) - t;
    if (w < 8 || h < 8) return false;
    // Rounded up, and kept while it still fits, so that it is not allocated anew all the time.
    if (w > zone.cw || h > zone.ch || w * h * (close ? 1.2 : 1.7) < zone.cw * zone.ch) {
      zone.cw = Math.min(width, Math.ceil(w / unit) * unit); zone.ch = Math.min(height, Math.ceil(h / unit) * unit);
      canvas.width = Math.round(zone.cw * dpr); canvas.height = Math.round(zone.ch * dpr); canvas.style.width = `${zone.cw}px`; canvas.style.height = `${zone.ch}px`;
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    const x = Math.min(l, width - zone.cw), y = Math.min(t, height - zone.ch);
    if (x !== zone.x || y !== zone.y) { zone.x = x; zone.y = y; canvas.style.transform = `translate(${x}px, ${y}px)`; }
    return true;
  }

  // Where the stages are, measured when the page has moved and not on every frame.
  let stale = true, seenAt = -1, rects = [];
  // The stage closest to the middle of the screen is where the creature wants to be.
  function goal() {
    if (stale || window.scrollY !== seenAt) { stale = false; seenAt = window.scrollY; rects = stages.map((stage) => { const { left, top, width: w, height: h } = stage.getBoundingClientRect(); return { left, top, width: w, height: h, bottom: top + h }; }); }
    let best = null, distance = Infinity;
    stages.forEach((stage, i) => {
      const rect = rects[i];
      if (!rect.width) return;
      const d = Math.max(0, rect.top - height * .55, height * .45 - rect.bottom) - (Number(stage.dataset.pull) || 0);
      if (d < distance) { distance = d; best = { stage, rect }; }
    });
    return best;
  }

  function step(dt) {
    const target = goal();
    if (!target) return false;
    const { stage, rect } = target;
    const fit = parseFloat(stage.dataset.fit || '1'), rest = parseFloat(stage.dataset.turn || '0');
    const size = Math.min(rect.width, rect.height * 1.02) * .5 * fit;
    const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
    if (stage.dataset.active && stage.dataset.active !== wanted) wanted = stage.dataset.active;
    else if (!stage.dataset.active && stage.dataset.stage !== wanted) wanted = stage.dataset.stage;

    if (!body.placed) Object.assign(body, { x, y, scale: size, turn: rest, placed: true });
    const far = Math.hypot(x - body.x, y - body.y);
    if (paused) Object.assign(body, { x, y, vx: 0, vy: 0, scale: size, turn: rest });
    else {
      // A soft spring: it drifts after the page instead of being glued to it.
      const k = 26, c = 9.2;
      body.vx += ((x - body.x) * k - body.vx * c) * dt; body.vy += ((y - body.y) * k - body.vy * c) * dt;
      body.x += body.vx * dt; body.y += body.vy * dt;
      body.scale += (size - body.scale) * Math.min(1, dt * 3.2);
      const speed = Math.hypot(body.vx, body.vy);
      let heading = rest;
      if ((current === 'goldfish' || next === 'goldfish') && speed > 260 && far > 160) heading = Math.atan2(-body.vy, body.vx);
      let diff = (heading - body.turn + Math.PI * 3) % TAU - Math.PI;
      body.turn += diff * Math.min(1, dt * (speed > 260 ? 5 : 2.2));
      body.bend += ((.3 + Math.max(-.9, Math.min(.9, -diff)) * .55) - body.bend) * Math.min(1, dt * 3);
      rush += (Math.min(1, speed / 900) - rush) * Math.min(1, dt * 4);
      body.alpha += ((speed > 420 && far > 200 ? .55 : 1) - body.alpha) * Math.min(1, dt * 5);
    }
    body.lx += (pointer.tx - body.lx) * Math.min(1, dt * 2.6);
    body.ly += (pointer.ty - body.ly) * Math.min(1, dt * 2.6);

    if (!next && wanted !== current) { next = wanted; morph = paused ? 1 : 0; bufferFor(next); }
    if (next) {
      morph = Math.min(1, morph + dt / 1.15);
      if (morph >= 1) { current = next; next = null; morph = 0; }
    }
    form = paused ? 1 : waits || !ready ? 0 : Math.min(1, form + dt / 2.6);
    burst = Math.max(0, burst - dt * (.35 + burst * 1.5));
    const easy = form >= 1 && burst === 0 && !next && current === 'goldfish' && (paused || rush < .3 && Math.hypot(body.vx, body.vy) < 240);
    snug = easy ? (paused ? 1 : Math.min(1, snug + dt / 1.2)) : 0;
    return rect.bottom > -height * .6 && rect.top < height * 1.6;
  }

  function draw() {
    const day = root.dataset.theme === 'day' ? 1 : 0;
    if (!cover()) return false;                // wholly off the screen
    gl.clear(gl.COLOR_BUFFER_BIT);
    point(current, attribute.a, attribute.ai);
    point(next || current, attribute.b, attribute.bi);
    gl.uniform1f(uniform.kindA, KINDS[current] || 0); gl.uniform1f(uniform.kindB, KINDS[next || current] || 0);
    gl.uniform1f(uniform.morph, next ? morph : 0); gl.uniform1f(uniform.form, form < 1 ? 1 - (1 - form) ** 2 : 1);
    gl.uniform1f(uniform.time, time); gl.uniform1f(uniform.beat, beat); gl.uniform1f(uniform.bend, body.bend);
    gl.uniform1f(uniform.day, day); gl.uniform1f(uniform.summer, root.dataset.season === 'summer' && (current === 'goldfish' || next === 'goldfish') ? 1 : 0); gl.uniform1f(uniform.dpr, dpr); gl.uniform1f(uniform.scale, body.scale);
    gl.uniform1f(uniform.burst, burst * burst * (3 - 2 * burst)); const share = Math.min(1, .5 + Math.max(0, body.scale - 120) / 300); gl.uniform1f(uniform.alpha, body.alpha * (1 + (1 - share) * .55));
    gl.uniform2f(uniform.view, zone.cw, zone.ch); gl.uniform2f(uniform.center, body.x - zone.x, body.y - zone.y);
    gl.uniform2f(uniform.pointer, pointer.x - zone.x, pointer.y - zone.y); gl.uniform2f(uniform.look, body.lx, body.ly);
    gl.uniform1f(uniform.turn, body.turn); gl.uniform1f(uniform.travel, rush); gl.uniform1f(uniform.snug, snug);
    // Shuffled, so any prefix keeps the shape. A small creature needs fewer points, each a little stronger.
    gl.drawArrays(gl.POINTS, 0, Math.round(COUNT * quality * share * (novel ? .8 : 1)));
    return true;
  }

  let odd = false, drawnAt = -1, blank = false;                            // off the screen: the canvas costs nothing then
  function frame(now) {
    raf = 0;
    if (document.hidden) return;
    if (last && now - last < 12 && window.scrollY === drawnAt) { request(); return; }      // sixty a second are plenty on faster screens too
    if (novel && last && now - last < 60) { request(); return; }
    const dt = Math.min(novel ? .09 : .05, last ? (now - last) / 1000 : .016);
    // On slow machines draw fewer particles rather than dropping frames.
    slow = !novel && last && now - last > 34 ? slow + 1 : Math.max(0, slow - 2);
    if (slow > 50 && quality > .45) { quality *= .7; slow = 0; measure(); }
    last = now;
    const visible = step(dt);
    if (!paused) { time += dt * (1 + rush * .8); beat += dt * (1.85 + rush * 7); }
    const shows = visible && !waits && ready;
    // Beside the text it is small and slow: half the pictures do.
    odd = !odd; const rests = odd && !novel && !paused && body.scale < 190 && form >= 1 && !next && burst === 0 && Math.hypot(body.vx, body.vy) < 30;
    if (shows && rests && !blank && window.scrollY === drawnAt) { /* keeps the last picture */ } else if (shows && draw()) { drawnAt = window.scrollY; if (blank) canvas.hidden = blank = false; told(true); } else if (!blank) { canvas.hidden = blank = true; told(false); }
    // Paused or off screen: wait for a scroll, resize or theme change instead of spinning.
    if (visible ? !paused || next : false) request();
  }
  function request() { if (!raf && !document.hidden) raf = requestAnimationFrame(frame); }
  function wake() { if (!raf) last = 0; request(); }

  /* ---------- Input ---------- */
  window.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    pointer.x = event.clientX; pointer.y = event.clientY;
    pointer.tx = (event.clientX / width - .5) * .34; pointer.ty = (event.clientY / height - .5) * .22;
  }, { passive: true });
  document.addEventListener('pointerleave', () => { pointer.x = pointer.y = -9999; });
  // A click on open water startles the creature: it scatters, then gathers again.
  document.addEventListener('click', (event) => {
    if (paused || event.target.closest('a, button, input, summary, p, h1, h2, h3, li, img')) return;
    if (Math.hypot(event.clientX - body.x, event.clientY - body.y) < body.scale * 1.05) burst = Math.min(1, burst + .85);
  });
  document.querySelectorAll('[data-forms-for]').forEach((list) => {
    const stage = document.querySelector(list.dataset.formsFor);
    if (!stage) return;
    const items = [...list.querySelectorAll('[data-form]')];
    const show = (item) => {
      items.forEach((other) => other.classList.toggle('is-shown', other === item));
      stage.dataset.active = item.dataset.form; wake();
    };
    items.forEach((item) => {
      item.addEventListener('pointerenter', () => show(item));
      item.addEventListener('focusin', () => show(item));
    });
    if (items[0]) { items[0].classList.add('is-shown'); stage.dataset.active = items[0].dataset.form; }
    // Touch screens have no hover, so the forms take turns while the list is on screen.
    if (window.matchMedia('(hover: none)').matches) {
      window.setInterval(() => {
        const rect = stage.getBoundingClientRect();
        if (paused || document.hidden || rect.bottom < 80 || rect.top > height * .8) return;
        show(items[(items.findIndex((item) => item.classList.contains('is-shown')) + 1) % items.length]);
      }, 5200);
    }
  });

  const buttons = document.querySelectorAll('.creature-toggle');
  const label = () => buttons.forEach((button) => {
    button.hidden = false;
    button.dataset.state = paused ? 'paused' : 'playing';
    button.setAttribute('aria-label', paused ? 'Play the animation' : 'Pause the animation');
    button.title = paused ? 'Play' : 'Pause';
  });
  buttons.forEach((button) => button.addEventListener('click', () => {
    paused = !paused; store.set('creature-paused', paused ? '1' : '0');
    root.classList.toggle('is-still', paused); label(); wake();
  }));
  label();

  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', () => { measure(); wake(); }, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(() => { stale = true; wake(); }).observe(document.body);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  window.addEventListener('pageshow', wake);
  new MutationObserver(wake).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  canvas.addEventListener('webglcontextlost', (event) => { event.preventDefault(); canvas.remove(); root.classList.add('no-creatures'); });

  measure();
  window.setTimeout(look, later ? 16 : 0);
  request();
  // Prepare the other forms while the browser is idle, so a hover never waits.
  const others = [...new Set([...document.querySelectorAll('[data-form]')].map((item) => item.dataset.form))];
  const idle = window.requestIdleCallback || ((fn) => window.setTimeout(fn, 400));
  const prepare = () => { const name = others.shift(); if (!name) return; bufferFor(name); idle(prepare); };
  idle(prepare);
  }, 0));
})();
