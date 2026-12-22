/* Star-dust sea creatures. One set of particles, five forms: a koi, a school of
   small fish, a nautilus, a manta ray and a jellyfish. All geometry is generated
   here and animated in one vertex shader; no libraries, images or requests.

   Markup: any element with data-stage="koi|school|nautilus|manta|jelly|stray"
   reserves the space. The creature rests on the stage nearest the middle of the
   screen and swims across when that changes. Elements with data-form="..." inside
   a [data-forms-for] list change the form while they are hovered or focused. */
(() => {
  'use strict';
  const stages = [...document.querySelectorAll('[data-stage]')];
  if (!stages.length) return;

  const root = document.documentElement;
  const TAU = Math.PI * 2;
  const COUNT = window.matchMedia('(max-width: 680px)').matches ? 15000 : 26000;
  const KINDS = { koi: 0, school: 1, nautilus: 2, manta: 3, jelly: 4, stray: 1 };

  function random(seed) {
    return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let n = Math.imul(seed ^ seed >>> 15, 1 | seed); n ^= n + Math.imul(n ^ n >>> 7, 61 | n); return ((n ^ n >>> 14) >>> 0) / 4294967296; };
  }

  /* ---------- Forms: four numbers, a tint and a size for every particle ---------- */
  // tint: 0 cool, 1 warm accent, 2 bright detail. The shader gives the numbers their meaning.
  const FORMS = {
    koi(rng, put, n) {
      const patches = [[.07, .0, .075, .9], [.33, .5, .13, 1.15], [.36, -.7, .07, .6], [.62, -.35, .1, .95], [.86, .3, .07, .9]];
      const warm = (s, a) => {
        if (Math.sin(a) < -.15) return 0;
        const side = Math.cos(a), wob = .22 * Math.sin(s * 41 + side * 5) + .16 * Math.sin(s * 23 - side * 9);
        return patches.some(([ps, pa, rs, ra]) => ((s - ps) / rs) ** 2 + ((side - pa) / ra) ** 2 < 1 + wob) ? 1 : 0;
      };
      // Scales: rows of small arcs, each opening toward the tail.
      const rows = 44, cols = 26, perArc = Math.max(5, Math.round(n * .36 / (rows * cols)));
      for (let i = 0; i < rows; i++) {
        const s0 = .2 + .77 * i / rows, ds = .77 / rows;
        for (let j = 0; j < cols; j++) {
          const a0 = (j + (i % 2) * .5) / cols * TAU, tint = warm(s0, a0);
          for (let k = 0; k < perArc; k++) {
            const f = (k + rng() * .7) / perArc * 2 - 1;
            put(0, s0 + ds * 1.15 * (1 - f * f), a0 + f * TAU / cols * .5, 0, tint, .8 + rng() * .5);
          }
        }
      }
      for (let i = 0; i < n * .1; i++) { const s = rng() ** 1.15 * .235, a = rng() * TAU; put(0, s, a, 0, warm(s, a), .7 + rng() * .6); } // head
      for (let i = 0; i < n * .018; i++) { const a = (rng() - .5) * 2.6 + (rng() < .5 ? 0 : Math.PI); put(0, .2 + .022 * Math.cos(a * 2.2), a, 0, 0, 1.05); } // gill covers
      for (let i = 0; i < n * .05; i++) { const s = rng() * .98, a = rng() * TAU; put(0, s, a, 0, warm(s, a), .5 + rng() * .5); } // soft fill
      const rays = (count, part, w, share, tint) => {
        for (let i = 0; i < n * share; i++) {
          const u = (Math.floor(rng() * count) + .5 + (rng() - .5) * .16) / count;
          const v = rng() ** .62;
          put(part, u, v, w, tint && v < .42 + .3 * Math.sin(u * 11) && rng() < .75 ? 1 : 0, .95 - v * .4 + rng() * .4);
        }
      };
      rays(58, 1, 0, .26, 1);                       // tail
      rays(22, 2, 1, .075, 0); rays(22, 2, -1, .075, 0); // pectoral fins
      rays(13, 3, 1, .02, 0); rays(13, 3, -1, .02, 0); // pelvic fins
      rays(30, 4, 0, .035, 1);                      // dorsal fin
      for (const side of [1, -1]) {
        for (let i = 0; i < 34; i++) put(5, i / 34, side, 0, 0, .8);              // barbels
        for (let i = 0; i < 26; i++) put(6, rng() * TAU, side, Math.sqrt(rng()), 2, 1.2); // eyes
      }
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
    const key = name === 'stray' ? 'school' : name;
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
  uniform vec2 view, center, pointer, look; uniform float turn;
  varying vec4 color;
  const float TAU = 6.2831853;
  mat2 rot(float r) { float c = cos(r), s = sin(r); return mat2(c, s, -s, c); }

  float koiW(float s) { return .158 * pow(max(sin(3.1416 * pow(clamp(s, 0., 1.), .54)), 0.), .82) + .026 * smoothstep(.0, .9, s); }
  vec2 spine(float s) {
    float e = min(s, 1.) + .42 * max(s - 1., 0.), amp = .014 + .105 * e * e, q = e - .3;
    return vec2(.6 - s, amp * sin(s * 4.1 - beat) + bend * q * abs(q));
  }
  vec3 koi(vec4 p, vec4 sd, out float glow) {
    glow = 1.;
    if (p.x < .5) {
      vec2 c = spine(p.y), d = normalize(spine(p.y + .02) - c), n = vec2(-d.y, d.x);
      float w = koiW(p.y), up = sin(p.z);
      glow = .24 + .95 * pow(1. - abs(up), 1.7) + .62 * smoothstep(.1, .9, up);
      return vec3(c + n * w * cos(p.z), w * .82 * up);
    }
    if (p.x < 1.5) {
      float u = p.y * 2. - 1., v = p.z, m = abs(u), len = .25 + .5 * pow(m, .9) * (1.12 - .3 * m) + .018 * sin(u * 31.);
      float s = .965 + v * len, side = u * (.03 + v * len * (.74 - .16 * v));
      vec2 c = spine(s), d = normalize(spine(s + .02) - c), n = vec2(-d.y, d.x);
      side += .032 * v * v * sin(v * 6. - beat * 1.1 + u * 2.4);
      glow = (1. - v * .62) * (.72 + .5 * m) + .35 * smoothstep(.93, 1., m);
      vec2 dust = (sd.xy - .5) * pow(v, 6.) * .15;
      return vec3(c + n * side + dust, .09 * v * sin(v * 5. - beat * .9 + u * 2.6));
    }
    if (p.x < 3.5) {
      float big = p.x < 2.5 ? 1. : 0., root = mix(.6, .225, big), v = p.z;
      vec2 c = spine(root), d = normalize(spine(root + .02) - c), n = vec2(-d.y, d.x) * p.w;
      float stroke = sin(time * mix(1.3, 1.7, big) + p.w * .6) * mix(.12, .2, big);
      float ang = mix(.25, 1.32, p.y) + stroke, len = mix(.15, .36, big) * (.7 + .4 * sin(p.y * 2.5 + .5));
      ang -= v * v * .42;
      vec2 o = (d * cos(ang) + n * sin(ang)) * v * len;
      glow = (1. - v * .5) * 1.3 + .5 * smoothstep(.94, 1., p.y) + .3 * smoothstep(.9, 1., v);
      return vec3(c + n * koiW(root) * .88 + o + (sd.xy - .5) * pow(v, 8.) * .05, -.03 + .05 * v * sin(time * 1.6 + p.y * 3.));
    }
    if (p.x < 4.5) {
      float s = .3 + p.y * .42, h = (.12 - .06 * p.y) * (.6 + .4 * sin(p.y * 3.1));
      vec2 c = spine(s + p.z * .1), d = normalize(spine(s + .02) - spine(s)), n = vec2(-d.y, d.x);
      glow = 1. - p.z * .5;
      return vec3(c + n * p.z * h * (.75 + .3 * sin(time * .9 + p.y * 3.)), koiW(s) * .8 + p.z * h * .7);
    }
    if (p.x < 5.5) { vec2 c = spine(.012); return vec3(c + vec2(p.y * .05, p.z * (.022 + p.y * .05 + .012 * sin(time * 1.4 + p.y * 3.))), .0); }
    vec2 c = spine(.075); float w = koiW(.075); glow = 2.2;
    return vec3(c + vec2(cos(p.y) * .011 * p.w, p.z * w * .78 + sin(p.y) * .008 * p.w), w * .5);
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
    vec3 q; mat2 m;
    if (kind < .5) { q = koi(p, sd, glow); q.yz = rot(-.5) * q.yz; q *= 1.0; }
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
    q.xy = rot(turn) * q.xy;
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
    float al = clamp(glow * (tint > .5 && tint < 1.5 ? mix(1.55, 1., day) : 1.), .0, 1.7) * mix(.44, .62, day) * alpha * mix(.5, 1., arrive);
    al *= (1. + near * .8) * mix(.5, 1., smoothstep(110., 330., scale));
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
  const compile = (type, source) => { const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  let program;
  try {
    if (!gl) throw new Error('WebGL unavailable');
    program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  } catch (error) {
    root.classList.add('no-creatures');
    if (gl) console.warn('Creatures are off:', error.message);
    return;
  }
  document.body.prepend(canvas);
  gl.useProgram(program);
  const uniform = {};
  for (const name of ['kindA', 'kindB', 'morph', 'form', 'time', 'beat', 'bend', 'day', 'dpr', 'scale', 'burst', 'alpha', 'view', 'center', 'pointer', 'look', 'turn']) uniform[name] = gl.getUniformLocation(program, name);
  const attribute = {};
  for (const name of ['a', 'b', 'ai', 'bi', 'seed']) attribute[name] = gl.getAttribLocation(program, name);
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
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const store = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch { /* optional */ } } };
  let paused = store.get('creature-paused') === '1' || (reduced.matches && store.get('creature-paused') !== '0');
  let width = 0, height = 0, dpr = 1;
  let current = stages[0].dataset.stage, next = null, morph = 0, wanted = current;
  let form = paused ? 1 : 0, time = 12, beat = 9, burst = 0, last = 0, raf = 0;
  const pointer = { x: -9999, y: -9999, tx: 0, ty: 0 };
  const body = { x: 0, y: 0, vx: 0, vy: 0, scale: 0, turn: 0, bend: .3, lx: 0, ly: 0, alpha: 1, placed: false };
  let rush = 0, quality = 1, slow = 0;

  function measure() {
    width = window.innerWidth; height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(5.2e6 / (width * height))) * (quality < 1 ? .75 : 1);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  // The stage closest to the middle of the screen is where the creature wants to be.
  function goal() {
    let best = null, distance = Infinity;
    for (const stage of stages) {
      const rect = stage.getBoundingClientRect();
      if (!rect.width) continue;
      const d = Math.max(0, rect.top - height * .55, height * .45 - rect.bottom);
      if (d < distance) { distance = d; best = { stage, rect }; }
    }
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
      if ((current === 'koi' || next === 'koi') && speed > 260 && far > 160) heading = Math.atan2(-body.vy, body.vx);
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
    form = Math.min(1, form + dt / 2.6);
    burst = Math.max(0, burst - dt * (.35 + burst * 1.5));
    return rect.bottom > -height * .6 && rect.top < height * 1.6;
  }

  function draw() {
    const day = root.dataset.theme === 'day' ? 1 : 0;
    gl.clear(gl.COLOR_BUFFER_BIT);
    point(current, attribute.a, attribute.ai);
    point(next || current, attribute.b, attribute.bi);
    gl.uniform1f(uniform.kindA, KINDS[current]); gl.uniform1f(uniform.kindB, KINDS[next || current]);
    gl.uniform1f(uniform.morph, next ? morph : 0); gl.uniform1f(uniform.form, form < 1 ? 1 - (1 - form) ** 2 : 1);
    gl.uniform1f(uniform.time, time); gl.uniform1f(uniform.beat, beat); gl.uniform1f(uniform.bend, body.bend);
    gl.uniform1f(uniform.day, day); gl.uniform1f(uniform.dpr, dpr); gl.uniform1f(uniform.scale, body.scale);
    gl.uniform1f(uniform.burst, burst * burst * (3 - 2 * burst)); gl.uniform1f(uniform.alpha, body.alpha);
    gl.uniform2f(uniform.view, width, height); gl.uniform2f(uniform.center, body.x, body.y);
    gl.uniform2f(uniform.pointer, pointer.x, pointer.y); gl.uniform2f(uniform.look, body.lx, body.ly);
    gl.uniform1f(uniform.turn, body.turn);
    gl.drawArrays(gl.POINTS, 0, Math.round(COUNT * quality)); // shuffled, so any prefix keeps the shape
  }

  let blank = false;
  function frame(now) {
    raf = 0;
    if (document.hidden) return;
    const dt = Math.min(.05, last ? (now - last) / 1000 : .016);
    // On slow machines draw fewer particles rather than dropping frames.
    slow = last && now - last > 34 ? slow + 1 : Math.max(0, slow - 2);
    if (slow > 50 && quality > .45) { quality *= .7; slow = 0; measure(); }
    last = now;
    const visible = step(dt);
    if (!paused) { time += dt * (1 + rush * .8); beat += dt * (2.1 + rush * 7); }
    if (visible) { draw(); blank = false; } else if (!blank) { gl.clear(gl.COLOR_BUFFER_BIT); blank = true; }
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
  root.classList.toggle('is-still', paused);
  label();

  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', () => { measure(); wake(); }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  window.addEventListener('pageshow', wake);
  new MutationObserver(wake).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  canvas.addEventListener('webglcontextlost', (event) => { event.preventDefault(); canvas.remove(); root.classList.add('no-creatures'); });

  measure();
  request();
  // Prepare the other forms while the browser is idle, so a hover never waits.
  const others = [...new Set([...document.querySelectorAll('[data-form]')].map((item) => item.dataset.form))];
  const idle = window.requestIdleCallback || ((fn) => window.setTimeout(fn, 400));
  const prepare = () => { const name = others.shift(); if (!name) return; bufferFor(name); idle(prepare); };
  idle(prepare);
})();
