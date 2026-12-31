// Pearlfin as a soft puppet. The pictures are the original frames; nothing is redrawn. Each frame
// hangs on 23 points (ear, beret, ribbon, tail, paws ...), and moving the points bends the frame
// smoothly between them. Turning takes one frame towards the next until the two agree, and only
// then changes over. At rest the picture is the original one.
const CELL = { width: 192, height: 208 };
const ASSETS = new URL('./assets/pearlfin/', import.meta.url);
const POINTS = 'ear earBase hatLeft hatTop hatRight flower cross eyeLeft eyeRight mouth ribbonEnd bow tailUp tailDown tailRoot footLeft footRight belly lockLeft lockRight paw sideLeft sideRight'.split(' ');
const P = Object.fromEntries(POINTS.map((name, i) => [name, i]));
const SIZE = POINTS.length;
// Per frame: scale and shift that make the frames one size, then x y of every
// point in the frame's own pixels ("- -": the tail is out of sight).
const FRAMES = [
  '1 0 48 32 39 82 73 39 111 24 158 48 162 62 150 76 104 109 147.5 107.5 130 117.5 181 130 185 96 9 98 11.5 157 30 129 51.5 171 136 170 94 178 71 135 165 136 56 151.5 38.5 145.2 152.5 145.2',   // N
  '1.084 2.4 41 46 35 73 64 48 98.5 31 136 50 138.5 62 121 67 71.5 92 115 91.5 93 99.5 160.5 124 164.5 96 26 113 27 170 33 136 47 176 135 175 94 182 45 127 142 130 46 152 42 158 143.3 152.2',   // P0
  '1.045 -0.1 60.5 42 48.5 80 77 47 109 34 146 56 153.5 70 144.5 79 110 102 144.5 103.5 131.5 112 170 129 173 101.5 16.5 106.5 19.5 166.5 36 136 56 174 138 174 97 182 74 135 160.5 142 63.5 153 42 151.1 149.5 151.1',   // P1
  '1.098 1.6 53.5 44 45 80 72 50 109 34 143 54.5 146 66.5 134 79.5 99 107 133.5 105 118.5 116 170 125 169.5 96 24 103 26 163.5 35 130 52 176 135 175 94 182 68 133 157.5 139 56 153 41.6 152.6 143.9 152.6',   // P2
  '1.066 2.4 60.5 35 50.5 77 83 41 110.5 31 151.5 57 150.5 71 139 80 97.5 98 132.5 104 116 109.5 164 134 170 104.5 26 96 19 154 32.5 120 45 164 125 176 94 177 65 129 150 142 50 144 38.9 146.8 144.1 146.8',   // P3
  '1.004 -4 60 36.5 51 83 77.5 39.5 112 24 144 45.5 151.5 57.5 157 73 133 104.5 157 98.5 153.5 111 166.5 127 168 112 12 103.5 15 163.5 38 133 73 176 149 163.5 106 176 101.5 138 166.5 139 85 153 46.4 143.9 158.1 143.9',   // P4
  '1.084 3 53 42 44.5 77 78 50 106 36 150 63.5 148 77 132 93 85 123 124 123.5 106 134 163 139.5 168.5 108 18 95.5 19.5 154.5 32 118 48.5 174 130 177 94 181 57.5 139.5 147 148.5 48.5 157 38.7 151.2 142.3 151.2',   // P5
  '1.100 4.2 48.5 44 42.5 79 73.5 53 100 40 153 86 137 85 118 106 69.5 136 109 137 87 146 155 142.5 161.5 112 35 92 33 140 37 116 45.5 173 124 177 88 178 48.5 148 135 151.5 42.5 160 40.2 150.2 132 164',   // P6
  '1.100 6.3 38 52 35 86 68 62 95.5 47 147 94 129.5 97 110.5 118 62.5 146.5 100 147.5 79.5 158.5 150 153 155.5 123 - - - - - - 42 176 122 178 86.5 179 42.5 155 129 160.5 37 165 37.1 151.5 132.8 151.5',   // P7
  '1.066 1.8 42.5 45.5 36.5 79 64 54.5 98.5 34 151 73 138 72 120 88 71.5 119 113 117 92.5 130 160 130 163.5 99.5 - - - - - - 44 174 133 174 91 182 42.5 140 144 145.5 41 157 39.9 151.8 145.1 151.8',   // P8
  '1.016 7.2 51.5 36 41 62 66 45.5 89 32 141 89.5 113 74 91 89.5 42 114.5 79.5 116.5 55.5 125 133 136.5 138.5 106 173 114.5 165 166 147 133 29 165 113.5 179 73 177 23 140 109 145.5 25 153 28.3 145.2 138.7 145.2',   // P9
  '1.024 8.7 52.5 35 42 56 66 45.5 83 32 138 90 105.5 74 82.5 89 36.5 112 72.5 116 49 123 126 136.5 131 106 169.5 113.5 162 166 144 133 29 162 109 179 73 177 21 138 100 145.5 24 151 26.2 145.5 135.8 145.5',   // P10
  '1.028 9.4 64 39 53 53 71 46 85 34 130 91 85 75 60 86.5 27 112 52.5 116 31 123.5 101.5 138 109.5 104.5 170 113.5 163.5 166.5 142.5 133 33 162 99 180 70 177 20 138 77 148.5 25 151 25.2 145.6 134.3 145.6',   // P11
  '1.053 10.3 59 48 45.5 53 66 47 80 34 128 88 74.5 74 49.5 86 22 110.5 43.5 115 24 123 88 138 98.5 104 166.5 113 159 166.5 139.5 133 29 163 90 180 66.5 177 18 138 66.5 147 24 152 25 146.4 131.5 146.4',   // P12
  '1.053 10 60.5 35 48.5 60.5 73.5 45.5 92.5 34 139 94 109 77 84 88 37.5 110.5 71 116 47.5 122 122 139 131 107.5 164 116.5 156 169.5 140 133 30 159 109 180 79 178 20 138 98.5 148.5 28 147 27 155 132 147.4',   // P13
  '1.049 8.4 50 39.5 40 65 67.5 50 88 36 139 94 113 76 90 88 42.5 112 79 116 56 123.5 129.5 137 136 106 168 114.5 160.5 166.5 143 133 32 165 112 180 79 179 24 140 106 148.5 27 154 28 148.2 135 148.2',   // P14
  '1.100 3.3 44 48.5 39.5 79 67 54.5 95.5 40 142.5 65 136.5 72 122.5 86.5 76.5 113.5 116 113 96.5 123 156 132 160.5 100 - - - - - - 48 175 130 176 89.5 182 48.5 139.5 139.5 138 47 160 39.5 153 140.5 153',   // P15
  '1 0 51.1 31.4 42 82.1 76.3 38.5 113.5 23.9 159.6 47.8 163.6 61.7 152.3 75.5 107.3 108.2 149.6 106.9 132.6 116.7 181.8 130 185.4 95.6 9.4 100.2 12.7 160.7 31.9 131.8 57.9 175.6 138.4 171.1 97.1 178.9 75.6 135.3 166.5 135.8 56.5 122 41.3 148 154.3 144.7',   // W1
  '1 0 53.9 28.8 43.6 78.6 78.3 36.8 114.8 22.8 160.3 45.9 164.3 59.9 152.7 73.9 108 106.3 150 105.3 132.9 115 182 128.3 186.9 95 8 115 16 167 33 140 64 170 147 168 98.3 182.3 75.2 131.8 167 134.1 60 149 44.7 145.9 155.6 143.3',   // J1
  '1.100 2.1 48 51.5 41.5 84 70 60 95 45 145 96 122.5 80.5 101.5 93 56 118 92 120 70 128 136 136 145 108 162 119 157 165 148 142 52 177 121 180 92 179 39 145 116 150 42.5 161 42 150.2 142 150.2',   // half way from the front to the left
  '1.075 1.5 50 50 43.5 91 72 56.5 102 41 144 61 145 72.5 135 84.5 97 111 133 111 117.5 120.5 165 129 168 100 31 114 33 157 33 136 51 179 135 179 93 182 67 144 153 144 57 155 40.8 152 145.2 152',   // half way from the front to the right
  '1.100 1.3 47 51 42 89.5 68 59.5 96.5 44 146 84 130 76 112 88.5 68 116.5 106 116.5 86 125 149 134 152.5 105.5 - - - - - - 50 176 128 177 91 181.5 47.5 145 134 144 48 159 43.4 152.9 143.1 152.9',   // a quarter of the way to the left
  '1.100 2.4 42.5 49 40 90 65.5 54 94.5 37 145 66 136.5 66.5 122 77.5 75.5 101.5 115.5 101.5 95.5 112 157.5 124.5 161 97.5 30 127 33 161 40 143 51 176 131 176.5 94.5 182 50 134 141 134 47 150 40.6 152.8 142.4 152.8',   // head half up
  '1.100 3.9 42.5 54 39 93.5 68.5 61 96 43 148 84 135 84 121.5 104.5 75.5 133 114.5 133 95 143.5 157 139 160 110.5 - - - - - - 47.5 175 130 175.5 90 182 47 150 140 150 48 160 42 155 136 155',   // head half down
  '1 0 48 32 39 82 73 39 111 24 158 48 162 62 150 76 104 109 147.5 107.5 130 117.5 181 130 185 96 9 98 11.5 157 30 129 51.5 171 136 170 94 178 71 135 165 136 54.5 139 38.5 145.2 152.5 145.2',   // the paw half up
].map((line) => {
  const [scale, shift, ...points] = line.split(' ').map((v) => (v === '-' ? NaN : Number(v)));
  return { scale, shift, points, tailless: Number.isNaN(points[P.tailUp * 2]) };
});
const NEUTRAL = 0, WAVE = 17, HOP = 18, LEFT = 19, RIGHT = 20, QUARTER = 21, HEAD_UP = 22, HEAD_DOWN = 23, PAW = 24, LEFT_UP = 25, QUARTER_UP = 26;
FRAMES[LEFT_UP] = FRAMES[LEFT]; FRAMES[QUARTER_UP] = FRAMES[QUARTER];      // the same two again, for the upper half of the ring
// Other faces, each a whole frame that stands in for the one it was drawn on: [frame, the one below].
const BLINK = [[27, NEUTRAL], [28, 16], [29, 15], [30, 3]], SMILE = [[31, NEUTRAL], [32, WAVE], [33, PAW]], SING = [[34, NEUTRAL]], PICKED = [[35, HOP]];
const MOODS = Object.entries({ blink: BLINK, smile: SMILE, sing: SING, picked: PICKED }).map(([name, faces]) => ({ name, on: Object.fromEntries(faces.map(([face, body]) => [body, face])) }));
const BODY = Object.fromEntries([...BLINK, ...SMILE, ...SING, ...PICKED]); for (const face in BODY) FRAMES[face] = FRAMES[BODY[face]];
const SHEETS = { neutral: [NEUTRAL], 'look-up': [1, 2, 3, 4, 5, 6, 7, 8], 'look-down': [9, 10, 11, 12, 13, 14, 15, 16], act: [WAVE, HOP, PAW, 27], mood: [31, 34, 35, 32, 33], turn: [LEFT, RIGHT, QUARTER, HEAD_UP, HEAD_DOWN, 28, 29, 30] };
// Which way a hidden tail comes out: on the right for the frames that look left.
const HIDDEN = { left: [36, 122, 36, 150, 33, 135], right: [147, 122, 147, 150, 150, 136] };
const tailRight = (index) => (index >= 10 && index <= 15) || index === LEFT || index === LEFT_UP, pose = (index) => index < WAVE || (index > HOP && index !== PAW);
// The canvas is larger than she is, for a hop, a wag or a lean.
const VIEW = { left: -36, top: -44, width: 256, height: 264 };
const COLS = 24, ROWS = 26, VERTICES = (COLS + 1) * (ROWS + 1);

const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
const ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// A frame's points, with a hidden tail tucked in on the side where the neighbour shows it.
function pointsOf(frame, side) {
  if (!Number.isNaN(frame.points[P.tailUp * 2])) return frame.points;
  const points = frame.points.slice(); HIDDEN[side].forEach((v, i) => { points[P.tailUp * 2 + i] = v; }); return points;
}
// Thin-plate spline: how much each grid corner follows each point. Solved once per frame. A tail
// that is out of sight pulls at nothing.
function follow(frame) {
  const free = frame.points, shown = POINTS.map((_, i) => i).filter((i) => !Number.isNaN(free[2 * i])), points = shown.flatMap((i) => [free[2 * i], free[2 * i + 1]]), count = shown.length;
  const n = count + 3, m = Array.from({ length: n }, () => new Float64Array(2 * n)), U = (x, y) => { const d = x * x + y * y; return d < 1e-9 ? 0 : d * Math.log(d); };
  for (let i = 0; i < count; i++) {
    for (let j = 0; j < count; j++) m[i][j] = U(points[2 * i] - points[2 * j], points[2 * i + 1] - points[2 * j + 1]);
    m[i][count] = m[count][i] = 1; m[i][count + 1] = m[count + 1][i] = points[2 * i]; m[i][count + 2] = m[count + 2][i] = points[2 * i + 1];
  }
  for (let i = 0; i < n; i++) m[i][n + i] = 1;
  for (let c = 0; c < n; c++) {
    let best = c; for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[best][c])) best = r;
    [m[c], m[best]] = [m[best], m[c]]; const pivot = m[c][c]; for (let k = c; k < 2 * n; k++) m[c][k] /= pivot;
    for (let r = 0; r < n; r++) { const f = m[r][c]; if (r !== c && f) for (let k = c; k < 2 * n; k++) m[r][k] -= f * m[c][k]; }
  }
  const weights = new Float32Array(VERTICES * SIZE), base = new Float64Array(n);
  for (let v = 0; v < VERTICES; v++) {
    const x = (v % (COLS + 1)) / COLS * CELL.width, y = Math.floor(v / (COLS + 1)) / ROWS * CELL.height;
    for (let j = 0; j < count; j++) base[j] = U(x - points[2 * j], y - points[2 * j + 1]);
    base[count] = 1; base[count + 1] = x; base[count + 2] = y;
    for (let i = 0; i < count; i++) { let s = 0; for (let j = 0; j < n; j++) s += base[j] * m[j][n + i]; weights[v * SIZE + shown[i]] = s; }
  }
  return weights;
}

const VERTEX = `attribute vec2 at; attribute vec2 cell; uniform vec4 view; varying vec2 p;
void main() { p = cell; vec2 q = (at - view.xy) / view.zw; gl_Position = vec4(q.x * 2. - 1., 1. - q.y * 2., 0., 1.); }`;
const FRAGMENT = `precision highp float; varying vec2 p; uniform sampler2D sheet; uniform vec2 size; uniform float column, amount;
void main() {
  vec4 c = texture2D(sheet, vec2(column * 192. + clamp(p.x, .5, 191.5), clamp(p.y, .5, 207.5)) / size); if (c.a < .012) discard;
  gl_FragColor = c * amount;
}`;

// Draws her: which frames, and where their points are now.
export function createPuppet(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: true, powerPreference: 'low-power' });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) { const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s); gl.attachShader(program, s); }
  gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program); const at = (name) => gl.getUniformLocation(program, name), u = Object.fromEntries(['view', 'size', 'column', 'amount'].map((n) => [n, at(n)]));
  const cells = new Float32Array(VERTICES * 2), corners = [];
  for (let v = 0; v < VERTICES; v++) { const c = v % (COLS + 1), r = Math.floor(v / (COLS + 1)); cells[2 * v] = c / COLS * CELL.width; cells[2 * v + 1] = r / ROWS * CELL.height; if (c < COLS && r < ROWS) corners.push(v, v + 1, v + COLS + 1, v + 1, v + COLS + 2, v + COLS + 1); }
  const attribute = (name, data, usage) => { const buffer = gl.createBuffer(), location = gl.getAttribLocation(program, name); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, data, usage); gl.enableVertexAttribArray(location); gl.vertexAttribPointer(location, 2, gl.FLOAT, false, 0, 0); return buffer; };
  attribute('cell', cells, gl.STATIC_DRAW); const mesh = new Float32Array(VERTICES * 2); attribute('at', mesh, gl.DYNAMIC_DRAW);      // stays bound
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(corners), gl.STATIC_DRAW);
  gl.uniform4f(u.view, VIEW.left, VIEW.top, VIEW.width, VIEW.height); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);
  const sheets = {}, place = {}, solved = {};
  for (const [name, frames] of Object.entries(SHEETS)) frames.forEach((frame, column) => { place[frame] = [name, column]; }); place[LEFT_UP] = place[LEFT]; place[QUARTER_UP] = place[QUARTER];
  const weigh = (index) => { const body = BODY[index] ?? { [LEFT_UP]: LEFT, [QUARTER_UP]: QUARTER }[index] ?? index; return solved[body] ??= follow(FRAMES[body]); };
  function layer(index, targets, amount) {
    const [name, column] = place[index], sheet = sheets[name], weights = weigh(index);
    for (let v = 0, w = 0; v < VERTICES; v++) { let x = 0, y = 0; for (let i = 0; i < SIZE; i++, w++) { x += weights[w] * targets[2 * i]; y += weights[w] * targets[2 * i + 1]; } mesh[2 * v] = x; mesh[2 * v + 1] = y; }
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, mesh); gl.clear(gl.DEPTH_BUFFER_BIT); gl.bindTexture(gl.TEXTURE_2D, sheet.texture);
    gl.uniform2f(u.size, sheet.width, sheet.height); gl.uniform1f(u.column, column); gl.uniform1f(u.amount, amount); gl.drawElements(gl.TRIANGLES, corners.length, gl.UNSIGNED_SHORT, 0);
  }
  return {
    gl,
    prepare: weigh,
    has: (index) => Boolean(sheets[place[index][0]]),
    add(name, image) {
      const texture = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texture); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      sheets[name] = { texture, width: image.naturalWidth, height: image.naturalHeight };
    },
    // Where the points are when she is t of the way from one frame to another.
    between(a, b, t, out, right = false) {
      const A = FRAMES[a], B = FRAMES[b], side = right || tailRight(a) || tailRight(b) ? 'right' : 'left', p = pointsOf(A, side), q = pointsOf(B, side);
      for (let i = 0; i < 2 * SIZE; i++) {
        const [c, da, db] = i % 2 ? [180, 0, 0] : [96, A.shift, B.shift], x = c + (p[i] - c) * A.scale + da, y = c + (q[i] - c) * B.scale + db;
        out[i] = x + (y - x) * t;
      }
      return out;
    },
    // Whole frames, [frame, share]; the shares make one. They all hang on the same points.
    draw(layers, targets) { gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.COLOR_BUFFER_BIT); for (const [frame, share] of layers) if (share > .004) layer(frame, targets, share); },
  };
}

/* ---------- Her life ---------- */
// The directions she looks in, by the angle of the pointer (0 is up, clockwise). What she looks at is on
// the page, between her and the reader, so she never turns her back: the frames in full profile stay out, and so
// does the one that looks straight down, whose look is stern.
const RING = [[1, 0], [2, 25], [3, 50], [4, 78], [6, 108], [7, 135], [HEAD_DOWN, 162], [9, 180], [QUARTER, 191], [LEFT, 203], [10, 217], [11, 248], [14, 288], [15, 312], [LEFT_UP, 325], [QUARTER_UP, 336], [16, 346], [HEAD_UP, 353]];
const order = RING.map(([frame]) => frame), SIDE = { [NEUTRAL]: [3, RIGHT, PAW, HOP], [PAW]: [NEUTRAL, WAVE], [RIGHT]: [NEUTRAL, 16, 9, 3, 6], [WAVE]: [PAW], [HOP]: [NEUTRAL] };
// Ways straight across, so that from left to right she need not look at the floor or the ceiling.
const SHORT = { 3: [NEUTRAL, RIGHT], 16: [RIGHT], 9: [RIGHT], 6: [RIGHT] };
const next = (frame) => { const i = order.indexOf(frame); return i < 0 ? SIDE[frame] : [order[(i + 1) % order.length], order.at(i - 1), ...(SHORT[frame] ?? [])]; };
// Between two frames, how far the first one bends well before the second takes over (else half way).
const SWAP = { '1>2': .4, '6>7': .58 };
const swapAt = (a, b) => SWAP[`${a}>${b}`] ?? (SWAP[`${b}>${a}`] === undefined ? .5 : 1 - SWAP[`${b}>${a}`]);
function place(angle) {
  const d = ((angle % 360) + 360) % 360, i = RING.findLastIndex(([, at]) => at <= d), [a, from] = RING[i], [b, to] = RING[i + 1] ?? [RING[0][0], 360], t = (d - from) / (to - from);
  return { a, b, t: t - .11 * Math.sin(2 * Math.PI * t) };      // a little closer to the original frames than to the middle
}
function route(from, to) {
  const before = new Map([[from, null]]), queue = [from];
  while (queue.length && !before.has(to)) { const frame = queue.shift(); for (const n of next(frame)) if (!before.has(n) && (n === to || pose(n) || (n === PAW && (to === WAVE || from === WAVE)))) { before.set(n, frame); queue.push(n); } }
  const path = []; for (let frame = to; frame !== null; frame = before.get(frame)) path.unshift(frame); return path;
}
// What trails behind when she moves: point, how stiff, how fast it settles, how much it lags, how far it may go.
const LOOSE = [['ear', 420, 17, .3, 7], ['flower', 420, 20, .18, 4], ['lockLeft', 210, 12, .36, 6], ['lockRight', 210, 12, .36, 6], ['hatTop', 380, 19, .2, 5], ['hatRight', 380, 19, .2, 5]];
// The tail and the ribbon swing round the point they hang on, so that they keep their shape: that point, the others with how much they take part, how stiff, how fast it settles, how far
// either way (the ribbon hardly inwards, where it would sweep over her face).
const HANGING = [['tailRoot', [['tailUp', 1], ['tailDown', 1]], 120, 8.5, [-.5, .5]], ['flower', [['ribbonEnd', 1], ['bow', .8]], 95, 8, [-.42, .1]]];
// How much each point goes along when only the face turns a little.
const FACE = { eyeLeft: 1, eyeRight: 1, mouth: 1.05, cross: .8, flower: .55, lockLeft: .45, lockRight: .45, hatTop: .3, hatLeft: .3, hatRight: .4, ear: .25, belly: .1 };

export function createLife(puppet) {
  let path = [NEUTRAL], at = 0, stop = 0, speed = 0, goal = NEUTRAL, shown = NEUTRAL, before = NEUTRAL, fade = 1, time = 0, greeting = -1, closed = 0, nextBlink = 1.6, smiling = 0, tune = 0, phrase = 0, twitch = 3, wake = 0, hop = 0, lift = 0, air = false, crouch = -1, bounces = 0, joy = 0, sway = 0, wag = 0, holding = false, held = 0, goneX = 0, goneY = 0, rush = 0;
  const base = new Float32Array(SIZE * 2), out = new Float32Array(SIZE * 2), old = new Float32Array(SIZE * 2);
  const spring = (stiffness, damping) => ({ x: 0, v: 0, step(goalX, dt) { this.v += ((goalX - this.x) * stiffness - this.v * damping) * dt; this.x += this.v * dt; return this.x; } });
  const squash = spring(320, 15), lean = spring(70, 11), gazeX = spring(150, 21), gazeY = spring(150, 21), loose = LOOSE.map(([name, k, c, lag, far]) => ({ i: P[name], lag, far, x: spring(k, c), y: spring(k, c) }));
  const hanging = HANGING.map(([root, parts, k, c, far]) => ({ root: P[root], parts: parts.map(([name, share]) => [P[name], share]), far, angle: spring(k, c) }));
  let eyeX = 0, eyeY = 0, started = false; const mood = MOODS.map(() => 0); let aim = null, turned = 0, eased = false;
  // Off to a frame, or to a place between two. Turning round half way is allowed: she goes on from where she is.
  function go(to) {
    const { a: A, b: B, t: T } = typeof to === 'number' ? { a: to, b: to, t: 0 } : to; goal = A === B ? A : -1;
    const i = Math.min(Math.floor(at), Math.max(0, path.length - 2)), a = path[i], b = path[i + 1] ?? a, t = a === b ? 0 : at - i;
    if (a !== b && ((a === A && b === B) || (a === B && b === A))) { path = [a, b]; at = t; stop = a === A ? T : 1 - T; return; }
    let best = null;
    for (const [head, gone, sign] of a === b ? [[[], 0, 1]] : [[[a], t, 1], [[b], 1 - t, -1]]) {
      const from = a === b ? a : (sign > 0 ? b : a);
      for (const [end, other, rest] of A === B ? [[A, null, 0]] : [[A, B, T], [B, A, 1 - T]]) {
        const way = [...head, ...route(from, end)]; let last = way.length - 1 + rest; if (other !== null) { if (way.at(-2) === other) last = way.length - 1 - rest; else way.push(other); }
        if (!best || last - gone < best.last - best.gone) best = { way, gone, last, sign };
      }
    }
    path = best.way; at = best.gone; stop = best.last; speed *= best.sign;
  }
  const jump = () => { if (!air && crouch < 0) { crouch = 0; bounces = 0; joy = 1; smiling = Math.max(smiling, time + .2); } };
  return {
    get goal() { return goal; }, get busy() { return greeting >= 0 || air || crouch >= 0 || holding; }, get settled() { return at === stop && !this.busy; },
    look(angle, x, y) {
      eyeX = x; eyeY = y; if (this.busy) return; if (angle === null || ![1, 9, LEFT].every(puppet.has)) { aim = null; eased = false; go(NEUTRAL); return; }
      const off = aim === null ? 180 : Math.abs((angle - aim + 540) % 360 - 180); if (eased && off < 9) return; if (off > 4) turned = time; aim = angle; eased = false; go(place(angle));
    },
    hello() { if (this.busy) { greeting = -1; if (goal === WAVE) go(NEUTRAL); jump(); return 'jump'; } joy = 1; if (!puppet.has(WAVE)) { jump(); return 'jump'; } greeting = 0; squash.v -= 1.3; smiling = time + 1.6; aim = null; if (goal !== NEUTRAL) go(NEUTRAL); return 'wave'; },
    // Stroked, she smiles and gives in a little.
    pet() { if (this.busy) return; smiling = time + 1.3; joy = 1; squash.v -= .5; loose[0].x.v -= 60; go(NEUTRAL); },
    // Picked up she hangs from the hand, feet in the air; put down she drops the last bit.
    hold() { greeting = crouch = -1; air = false; hop = 0; holding = true; joy = 1; go(puppet.has(HOP) ? HOP : NEUTRAL); },
    carry(dx, dy) { goneX += dx; goneY += dy; },
    release() { if (!holding) return; holding = false; hop = 9; lift = 0; bounces = 0; air = true; },
    perk() { loose[0].x.v -= 90; loose[0].y.v += 60; joy = Math.max(joy, .6); },
    step(dt, singing) {
      time += dt; wake = Math.min(1, wake + dt / 1.2); joy = Math.max(0, joy - dt / 2.6); sway += ((singing ? 1 : 0) - sway) * Math.min(1, dt * 2.5);
      // turning; when what she looks at rests for a while, she settles into the nearest pose in which she can blink
      if (aim !== null && !eased && !this.busy && Math.abs(stop - at) < .06 && time - turned > 1.1) { eased = true; const near = RING.filter(([f]) => [3, 15, 16].includes(f)).map(([f, a]) => [Math.abs((aim - a + 540) % 360 - 180), f]).sort((a, b) => a[0] - b[0])[0]; if (near[0] < 45) go(near[1]); }
      const left = stop - at, quick = greeting >= 0 || air || holding ? 150 : eased ? 20 : 62;
      speed += (left * quick - speed * 2 * Math.sqrt(quick)) * dt; speed = clamp(speed, -14, 14); at += speed * dt; if (Math.abs(stop - at) < .003 && Math.abs(speed) < .04) { at = stop; speed = 0; } at = clamp(at, 0, path.length - 1);
      const i = Math.min(Math.floor(at), Math.max(0, path.length - 2)), a = path[i], b = path[i + 1] ?? a, t = a === b ? 0 : at - i;
      const middle = a === b ? 0 : swapAt(a, b), best = a === b ? a : (t > middle + (shown === b ? -.06 : .06) ? b : a); if (best !== shown && fade > .55) { before = shown; shown = best; fade = 0; } fade = Math.min(1, fade + dt * (15 + Math.abs(speed) * 2.6));
      puppet.between(a, b, t, base, fade < 1 && tailRight(before) && FRAMES[a].tailless && FRAMES[b].tailless);
      // greeting: a smile, the paw goes up and waves, she opens her eyes, and it comes down
      if (greeting >= 0) { const was = greeting; greeting += dt; if (was < .24 && greeting >= .24) go(WAVE); if (greeting > 2.05) { greeting = -1; go(NEUTRAL); nextBlink = Math.min(nextBlink, time + .5); } }
      const waving = greeting < 0 ? 0 : ease(.62, .82, greeting) * (1 - ease(1.75, 2, greeting));
      base[P.paw * 2] += waving * 6.5 * Math.sin((greeting - .62) * 15.5); base[P.paw * 2 + 1] -= waving * (2.5 + 1.5 * Math.cos((greeting - .62) * 31));
      // hopping: down, off, and a soft landing
      if (crouch >= 0) { crouch += dt; if (crouch > .15) { crouch = -1; air = true; lift = 212; if (goal === NEUTRAL && puppet.has(HOP)) go(HOP); } }
      if (air) { lift -= 830 * dt; hop += lift * dt; if (lift < -60 && goal === HOP) go(NEUTRAL); if (hop <= 0) { hop = 0; squash.v -= bounces ? .8 : 2.5; if (bounces++) { air = false; smiling = time + 1; } else lift = 70; } }
      held += ((holding ? 1 : 0) - held) * Math.min(1, dt * 14); rush += (goneX / dt - rush) * Math.min(1, dt * 12);
      const breath = Math.sin(time * 1.68), beat = Math.sin(time * 2.17);
      const flat = squash.step((crouch >= 0 ? -.13 : 0) + held * .045 + (air ? clamp(Math.abs(lift) / 212, 0, 1) * .05 : 0) + wake * .0025 * breath - .04 * Math.min(1, Math.abs(speed) / 9) + sway * .013 * Math.cos(time * 4.34), dt);
      const wander = wake * (1 - .6 * sway), tilt = lean.step(wander * (1.1 * Math.sin(time * .47) + .6 * Math.sin(time * .83 + 1)) + sway * 3.4 * beat - waving * 3.2 + gazeX.x * 1.3 + clamp(rush * .022, -24, 24), dt) * Math.PI / 180;
      // the eyes go first, the body follows
      const ahead = .5 + Math.min(1.1, Math.abs(left)), rest = eyeX || eyeY ? 0 : wake; gazeX.step(eyeX * ahead + rest * .35 * Math.sin(time * .39), dt); gazeY.step(eyeY * ahead + rest * .35 * Math.sin(time * .31 + 2), dt);
      for (const name in FACE) { base[P[name] * 2] += gazeX.x * 3 * FACE[name]; base[P[name] * 2 + 1] += gazeY.x * 2.1 * FACE[name]; }
      // breathing: the sides widen and the head rises
      base[P.sideLeft * 2] -= wake * breath * 1.1; base[P.sideRight * 2] += wake * breath * 1.1; for (let k = 0; k < SIZE; k++) base[2 * k + 1] -= wake * breath * .95 * ease(165, 90, base[2 * k + 1]);
      // the tail swims from its root, the tips a little later
      const lively = joy + sway * .45; wag += dt * (2.4 + 6.5 * lively); const swing = wake * (.075 + .13 * lively) * (.62 + .38 * Math.sin(time * .53) * Math.sin(time * .21 + 1)), rx = base[P.tailRoot * 2], ry = base[P.tailRoot * 2 + 1];
      for (const [point, late] of [[P.tailUp, 0], [P.tailDown, .7]]) { const angle = swing * Math.sin(wag - late), x = base[point * 2] - rx, y = base[point * 2 + 1] - ry; base[point * 2] = rx + x * Math.cos(angle) - y * Math.sin(angle); base[point * 2 + 1] = ry + x * Math.sin(angle) + y * Math.cos(angle); }
      base[P.ribbonEnd * 2] += wake * 1.5 * Math.sin(time * 1.25); base[P.bow * 2] += wake * .6 * Math.sin(time * 1.25 + .6);
      // the whole body, about the ground it sits on, or about the hand that holds it
      // On the ground she bends like something soft, feet in place; in a hand or in the air she turns as a whole.
      const whole = Math.max(held, Math.min(1, hop / 8)), c = Math.cos(tilt * whole), s = Math.sin(tilt * whole), bend = Math.sin(tilt) * (1 - whole), high = 1 + flat, wide = 1 - flat * .62, pivot = 179 - 120 * held;
      for (let k = 0; k < SIZE; k++) {
        const x = (base[2 * k] - 95) * wide, y = (base[2 * k + 1] - pivot) * high, up = Math.max(0, 179 - base[2 * k + 1]) / 150;
        base[2 * k] = 95 + x * c - y * s + bend * 165 * up * Math.sqrt(up); base[2 * k + 1] = pivot + x * s + y * c - hop + bend * x * .35 * up;
      }
      if (time > twitch) { twitch = time + 4 + Math.random() * 6; loose[0].x.v += Math.random() < .5 ? -110 : 110; loose[0].y.v += 70; }
      if (!started) { old.set(base); started = true; }
      out.set(base); const trail = a !== b && pose(a) && pose(b) ? .3 : 1;      // turning moves the points by itself
      for (const part of loose) for (const [axis, one] of [[0, part.x], [1, part.y]]) { const k = part.i * 2 + axis; one.x = clamp(one.x - ((base[k] - old[k]) * trail + (axis ? goneY : goneX) * .4) * part.lag, -part.far, part.far); out[k] += one.step(0, dt); }
      for (const { root, parts, far, angle } of hanging) {
        const x = base[2 * root], y = base[2 * root + 1], [first] = parts[0], ux = base[2 * first] - x + (parts.length > 1 ? base[2 * parts[1][0]] - x : 0), uy = base[2 * first + 1] - y + (parts.length > 1 ? base[2 * parts[1][0] + 1] - y : 0), long = Math.hypot(ux, uy) || 1;
        const dx = (x - old[2 * root]) * trail + goneX * .5, dy = (y - old[2 * root + 1]) * trail + goneY * .5; angle.x = clamp(angle.x - (dy * ux - dx * uy) / long / 46, ...far); const turn = clamp(angle.step(0, dt), ...far);
        for (const [k, share] of parts) { const c1 = Math.cos(turn * share), s1 = Math.sin(turn * share), px = out[2 * k] - x, py = out[2 * k + 1] - y; out[2 * k] = x + px * c1 - py * s1; out[2 * k + 1] = y + px * s1 + py * c1; }
      }
      old.set(base); goneX = goneY = 0;
      // Her face. A whole drawing stands in for the one below it, only on the body it was drawn on; other poses keep their eyes open.
      if (time > nextBlink) { closed = time + .1; nextBlink = time + (Math.random() < .16 ? .34 : 2.6 + Math.random() * 3.6); }
      if (singing) { tune += dt; if (tune > phrase + 9) { phrase = tune; if (Math.random() < .5) smiling = Math.max(smiling, time + 1.4); } } else tune = phrase = 0;
      const mouth = singing && tune > phrase + 1.6 && Math.sin(time * 4.34) + .45 * Math.sin(time * 6.9) > .05, now = holding ? 'picked' : time < smiling ? 'smile' : time < closed ? 'blink' : mouth ? 'sing' : '';
      MOODS.forEach(({ name }, i) => { mood[i] = clamp(mood[i] + (name === now ? dt / .055 : -dt / .075), 0, 1); });
      this.layers = [];
      for (const [frame, share] of fade < 1 && before !== shown ? [[before, 1 - fade], [shown, fade]] : [[shown, 1]]) {
        const faces = MOODS.map(({ on }, i) => [on[frame], mood[i]]).filter(([f, much]) => f !== undefined && much > 0 && puppet.has(f)), most = Math.max(1, faces.reduce((sum, [, much]) => sum + much, 0));
        let left = 1; for (const [f, much] of faces) { const part = ease(0, 1, much / most); this.layers.push([f, share * part]); left -= part; } this.layers.push([frame, share * Math.max(0, left)]);
      }
    },
    draw() { puppet.draw(this.layers, out); },
  };
}

/* ---------- On the page ---------- */

export function createSpritePet(doc = document, win = window) {
  const dock = doc.querySelector('.pet-dock'), show = doc.querySelector('.pet-show');
  if (!dock || !show) return null;
  const [play, hide, motion, status] = ['play', 'hide', 'motion', 'status'].map((name) => dock.querySelector(`.pet-${name}`));
  const reduced = win.matchMedia('(prefers-reduced-motion: reduce)'), canvas = doc.createElement('canvas'), loading = {}, removers = [];
  canvas.setAttribute('aria-hidden', 'true'); let puppet = createPuppet(canvas), life = null, frame = 0, last = 0, owed = 0;
  let hidden = false, paused = reduced.matches, visible = !win.IntersectionObserver, destroyed = false, observer, direction = null, quiet = 0, greeted = -Infinity;
  let place = null, grip = null, glide = null, dragged = false; const stroke = { x: 0, y: 0, time: -1e4, way: 0 };      // where she was put, the hand on her, how she slides on
  try { hidden = win.sessionStorage.getItem('fishcat-hidden') === '1'; } catch { /* Private browsing. */ }
  const on = (target, event, handler, options) => { target.addEventListener(event, handler, options); removers.push(() => target.removeEventListener(event, handler, options)); };
  const announce = (text) => { status.textContent = text; };
  const allowed = () => !destroyed && !hidden && !paused && visible && !doc.hidden;

  const load = (name) => loading[name] ??= (async () => {
    let image = dock.querySelector('.pet-fallback'); if (name !== 'neutral') { image = new win.Image(); image.src = new URL(`${name}.webp?v=5`, ASSETS).href; } await image.decode(); if (!puppet) return;
    puppet.add(name, image);
    const rest = SHEETS[name].slice(), one = () => { if (!puppet || !rest.length) return; puppet.prepare(rest.shift()); (win.requestIdleCallback ?? win.setTimeout)(one); }; one();
  })().catch(() => {});
  const fit = () => { const scale = doc.documentElement.dataset.season === 'novel' ? play.clientWidth / CELL.width / (win.novel?.dot() || 2) : clamp(play.clientWidth * Math.min(win.devicePixelRatio || 1, 3) / CELL.width, 1, 2.5), w = Math.round(VIEW.width * scale), h = Math.round(VIEW.height * scale); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } };

  // She can be put anywhere in the window, and stays there for the visit. Near her own seat she sits down again.
  const PLACE = 'pet-place', room = () => [Math.max(8, doc.documentElement.clientWidth - dock.offsetWidth - 6), Math.max(8, win.innerHeight - dock.offsetHeight - 6)];
  function put(x, y) {
    const [w, h] = room(), was = place; dock.classList.add('is-free'); place = { x: clamp(x, 6, w), y: clamp(y, 6, h) }; dock.style.translate = `${place.x.toFixed(1)}px ${place.y.toFixed(1)}px`;
    dock.classList.toggle('is-left', place.x < 170); if (was && frame) { const unit = play.clientWidth / CELL.width; life.carry((place.x - was.x) / unit, (place.y - was.y) / unit); }
    win.dispatchEvent(new Event('pet:move'));
  }
  const pickUp = () => { if (!place) { const rect = dock.getBoundingClientRect(); put(rect.left, rect.top); } };
  // Away from her seat she belongs to the window, above everything on the page; `dock.seat` marks the seat (music.js uses it too).
  const move = (go) => { const held = dock.contains(doc.activeElement) ? doc.activeElement : null; go(); held?.focus({ preventScroll: true }); };
  const leave = () => { if (!dock.seat) move(() => { dock.seat = doc.createComment('Pearlfin'); dock.before(dock.seat); doc.body.append(dock); }); };
  function sit() {
    place = null; dock.classList.remove('is-free', 'is-left'); dock.style.translate = ''; if (dock.seat && !dock.classList.contains('is-out')) move(() => { dock.seat.replaceWith(dock); dock.seat = null; });
    try { win.sessionStorage.removeItem(PLACE); } catch { /* Optional. */ } win.dispatchEvent(new Event('pet:move'));
  }
  function seatNow() { const probe = doc.createElement('aside'); probe.className = dock.classList.contains('is-out') ? 'pet-dock is-out' : 'pet-dock'; probe.innerHTML = '<div class="pet-stage"></div>'; dock.seat.after(probe); const rect = probe.getBoundingClientRect(); probe.remove(); return rect; }
  function settle() {
    if (!place) return; leave(); const now = dock.getBoundingClientRect(), seat = seatNow(); if (Math.hypot(seat.left - now.left, seat.top - now.top) < 44) { sit(); return; }
    const [w, h] = room(); try { win.sessionStorage.setItem(PLACE, JSON.stringify([place.x / w, place.y / h])); } catch { /* Optional. */ }
  }
  const restore = () => { let at = null; try { at = JSON.parse(win.sessionStorage.getItem(PLACE)); } catch { /* Optional. */ } if (Array.isArray(at) && !hidden) { leave(); const [w, h] = room(); put(at[0] * w, at[1] * h); } };
  function slide(dt) {
    const [w, h] = room(), x = place.x + glide.x * dt, y = place.y + glide.y * dt; if (x < 6 || x > w) glide.x *= -.35; if (y < 6 || y > h) glide.y *= -.35;
    put(x, y); const slow = Math.exp(-dt * 6.5); glide.x *= slow; glide.y *= slow; if (Math.hypot(glide.x, glide.y) < 12) { glide = null; settle(); }
  }

  // Full speed while something happens, half of it while she only breathes.
  function tick(now) {
    frame = win.requestAnimationFrame(tick); const passed = Math.min(.1, (now - last) / 1000); last = now; owed += passed;
    const singing = dock.classList.contains('is-singing'), calm = life.settled && !glide && !singing && now - quiet > 1500; if (owed < (calm ? .031 : .0155)) return;
    if (glide) slide(owed);
    if (direction !== null && now - quiet > 7000) { direction = null; life.look(null, 0, 0); }      // nothing to look at any more
    for (const steps = Math.ceil(owed / .017), dt = owed / steps, i = { n: 0 }; i.n < steps; i.n++) life.step(dt, singing); owed = 0;
    life.draw(); win.novel?.pearl(canvas); if (dock.dataset.ready !== 'true') dock.dataset.ready = 'true';
  }
  function reconcile() {
    win.cancelAnimationFrame(frame); frame = 0; dock.hidden = hidden; show.hidden = !hidden;
    const run = allowed(); dock.dataset.motion = run ? 'allowed' : 'stopped'; dock.dataset.ready = 'false'; direction = null; if (glide) { glide = null; settle(); }
    motion.textContent = paused ? '▷' : 'Ⅱ'; motion.title = paused ? 'Resume animation' : 'Pause animation';
    motion.setAttribute('aria-label', paused ? 'Resume Pearlfin animation' : 'Pause Pearlfin animation');
    play.title = paused ? 'Say hello to Pearlfin · animation paused' : 'Click to say hello · drag to move';
    if (!run || !puppet) return;
    Promise.all([load('neutral'), load('act')]).then(() => { if (frame || !allowed() || !puppet?.has(NEUTRAL)) return; fit(); life = createLife(puppet); last = quiet = win.performance.now(); owed = 0; frame = win.requestAnimationFrame(tick); load('mood'); });
  }
  function setHidden(value) {
    hidden = value; dock.hidden = value; if (!value && !win.IntersectionObserver) visible = inViewport();
    try { win.sessionStorage.setItem('fishcat-hidden', value ? '1' : '0'); } catch { /* Optional preference. */ }
    reconcile(); if (!value && place) put(place.x, place.y);
  }
  function hello() {
    if (!frame) {
      // Without WebGL she is a still picture that hops as a whole.
      const now = win.performance.now(); if (allowed() && now - greeted > 900) { greeted = now; dock.dataset.state = 'jump'; win.setTimeout(() => { dock.dataset.state = 'idle'; }, 860); }
      announce(allowed() ? 'Pearlfin says hello!' : 'Pearlfin says hello! Animation is paused.'); return;
    }
    quiet = win.performance.now(); announce(life.hello() === 'jump' ? 'Pearlfin does a happy little jump!' : 'Pearlfin says hello!');
  }
  on(play, 'click', () => { if (!dragged) hello(); }); // Native button supports Enter, Space, and touch.
  on(play, 'dragstart', (event) => event.preventDefault());
  on(play, 'pointerdown', (event) => { dragged = false; if (event.button || !event.isPrimary) return; grip = { id: event.pointerId, x: event.clientX, y: event.clientY, vx: 0, vy: 0, time: event.timeStamp, held: false }; });
  on(win, 'pointermove', (event) => {
    if (!grip || event.pointerId !== grip.id) return; const dx = event.clientX - grip.x, dy = event.clientY - grip.y;
    if (!grip.held) { if (Math.hypot(dx, dy) < 6) return; grip.held = true; glide = null; try { play.setPointerCapture(grip.id); } catch { /* Followed through the window then. */ } dock.classList.add('is-held'); if (frame) life.hold(); pickUp(); }
    const past = Math.max(1, event.timeStamp - grip.time) / 1000, k = Math.min(1, past * 18); grip.vx += (dx / past - grip.vx) * k; grip.vy += (dy / past - grip.vy) * k;
    grip.x = event.clientX; grip.y = event.clientY; grip.time = event.timeStamp; quiet = win.performance.now(); direction = null; put(place.x + dx, place.y + dy);
  });
  const letGo = (event) => {
    if (!grip || event.pointerId !== grip.id) return; const { held, vx, vy, time } = grip; grip = null; if (!held) return;
    dragged = true; win.setTimeout(() => { dragged = false; }, 60); leave(); dock.classList.remove('is-held'); quiet = win.performance.now(); if (frame) life.release();
    const speed = Math.hypot(vx, vy); if (frame && speed > 160 && event.timeStamp - time < 80) { const k = Math.min(1, 1100 / speed); glide = { x: vx * k, y: vy * k }; } else settle();
  };
  for (const type of ['pointerup', 'pointercancel']) on(win, type, letGo);
  // The same by keyboard: the arrow keys move her, Home sends her back to her seat.
  on(play, 'keydown', (event) => {
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key]; if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (way) { event.preventDefault(); pickUp(); put(place.x + way[0] * 24, place.y + way[1] * 24); settle(); } else if (event.key === 'Home' && place) { event.preventDefault(); sit(); }
  });
  on(play, 'keydown', (event) => { if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault(); });
  on(play, 'pointerenter', (event) => { if (frame && event.pointerType === 'mouse') life.perk(); });
  on(hide, 'click', () => { setHidden(true); show.focus({ preventScroll: true }); });
  on(show, 'click', () => { setHidden(false); play.focus(); });
  on(motion, 'click', () => { paused = !paused; reconcile(); announce(paused ? 'Pearlfin animation paused.' : 'Pearlfin animation resumed.'); });
  on(doc, 'visibilitychange', reconcile);
  on(win, 'pagehide', () => { visible = false; reconcile(); });
  on(win, 'pageshow', (event) => { if (event.persisted) { visible = inViewport(); reconcile(); } });
  on(win, 'resize', () => { if (frame) fit(); if (place && !grip) restore(); }, { passive: true });
  on(reduced, 'change', (event) => { paused = event.matches; reconcile(); });
  on(canvas, 'webglcontextlost', () => { puppet = null; reconcile(); });
  function inViewport() { const rect = dock.getBoundingClientRect(); return rect.bottom > 0 && rect.top < win.innerHeight && rect.right > 0 && rect.left < win.innerWidth; }
  if (win.IntersectionObserver) {
    observer = new win.IntersectionObserver((entries) => { const now = entries.at(-1).isIntersecting; if (now !== visible) { visible = now; reconcile(); } }, { threshold: 0 }); observer.observe(dock);
  } else {
    visible = inViewport(); const check = () => { const now = inViewport(); if (now !== visible) { visible = now; reconcile(); } };
    on(win, 'scroll', check, { passive: true }); on(win, 'resize', check, { passive: true });
  }
  // She follows the pointer anywhere on the page, and looks up from it when it is on her.
  const lookAway = () => { if (direction !== null || quiet) { direction = null; if (frame) life.look(null, 0, 0); } };
  on(win, 'pointermove', (event) => {
    if (event.pointerType !== 'mouse' || !frame || grip?.held) return; for (const name of ['look-up', 'look-down', 'turn']) load(name);
    const rect = play.getBoundingClientRect(), dx = event.clientX - rect.left - rect.width / 2, dy = event.clientY - rect.top - rect.height / 2, far = Math.hypot(dx, dy); quiet = win.performance.now();
    if (far < rect.width * .42) {
      direction = null; life.look(null, dx / rect.width, dy / rect.width);
      // Moving about on her is stroking her.
      const past = event.timeStamp - stroke.time; stroke.way = past < 260 ? stroke.way * Math.exp(-past / 1100) + Math.hypot(event.clientX - stroke.x, event.clientY - stroke.y) : 0; Object.assign(stroke, { x: event.clientX, y: event.clientY, time: event.timeStamp });
      if (stroke.way > rect.width * 1.15) { stroke.way = 0; life.pet(); } return;
    }
    direction = Math.atan2(dx, -dy) * 180 / Math.PI;
    const reach = Math.min(1, far / 300) / far; life.look(direction, dx * reach, dy * reach);
  }, { passive: true });
  on(doc, 'pointerleave', lookAway); on(win, 'blur', lookAway);
  if (puppet) play.append(canvas); else dock.dataset.still = 'true';
  dock.dataset.state = 'idle'; motion.hidden = false; hide.hidden = false; play.disabled = false; dock.dataset.enhanced = 'true';
  restore(); reconcile();
  return { destroy() { destroyed = true; observer?.disconnect(); removers.forEach((remove) => remove()); reconcile(); canvas.remove(); } };
}

// The still picture is in the page from the start; the rest waits until everything else has arrived.
if (typeof document !== 'undefined' && typeof window !== 'undefined' && document.querySelector('.pet-dock')) {
  const begin = () => (window.requestIdleCallback ? window.requestIdleCallback(() => createSpritePet(), { timeout: 2500 }) : window.setTimeout(() => createSpritePet(), 200));
  if (document.readyState === 'complete') begin(); else window.addEventListener('load', begin, { once: true });
}
