(() => {
  const W = 805;
  const H = 805;

  // Deterministic PRNG (Mulberry32, seeded like np.random.default_rng(7))
  function createRng(seed) {
    let s = seed >>> 0;
    function random() {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    function uniform(min, max) {
      return min + random() * (max - min);
    }
    function normal() {
      let u = 0;
      let v = 0;
      while (u === 0) u = random();
      while (v === 0) v = random();
      return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
    }
    function choiceWeighted(probs) {
      const r = random();
      let acc = 0;
      for (let i = 0; i < probs.length; i++) {
        acc += probs[i];
        if (r < acc) return i;
      }
      return probs.length - 1;
    }
    return { random, uniform, normal, choiceWeighted };
  }

  const rng = createRng(7);

  // ---------------------------------------------------------------- geometry --
  const TREE_H = 2.5;
  const TREE_R = 1.15;
  const BASE_Y = -1.2;
  const TIERS = 5;
  const CAM_DIST = 9.0;
  const FOCAL = (2250.0 * 805) / 900;
  const TILT = 0.22;

  const GOLD = [255, 205, 70];
  const RED = [230, 45, 50];
  const BAUBLES = [
    RED,
    GOLD,
    [70, 130, 255],
    [255, 125, 190],
    [255, 150, 40],
    [170, 90, 230],
  ];

  // angle(deg), distance from trunk, [sx, sy, sz], yaw(deg), box color, ribbon color, delay
  const GIFTS = [
    [200, 1.20, [0.55, 0.42, 0.50], 25, [150, 100, 210], GOLD, 0.00],
    [250, 1.05, [0.42, 0.55, 0.42], -15, [60, 170, 90], RED, 0.25],
    [320, 1.30, [0.60, 0.40, 0.50], 40, RED, GOLD, 0.50],
    [10, 1.20, [0.45, 0.35, 0.45], 10, [60, 100, 230], RED, 0.75],
    [80, 1.25, [0.50, 0.45, 0.50], -30, [235, 120, 40], GOLD, 1.00],
    [140, 1.10, [0.38, 0.30, 0.38], 20, RED, GOLD, 1.25],
  ];

  function degToRad(deg) {
    return (deg * Math.PI) / 180;
  }

  function clamp(val, min, max) {
    return val < min ? min : val > max ? max : val;
  }

  function rotYPoint(x, y, z, a) {
    const c = Math.cos(a);
    const s = Math.sin(a);
    return [x * c + z * s, y, -x * s + z * c];
  }

  function treeRadius(h) {
    const frac = (h * TIERS) % 1.0;
    return TREE_R * (1 - h) * (0.62 + 0.38 * (1 - frac));
  }

  function sphere(center, radius, n) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      let x = rng.normal();
      let y = rng.normal();
      let z = rng.normal();
      const len = Math.hypot(x, y, z) || 1;
      x = center[0] + (x / len) * radius;
      y = center[1] + (y / len) * radius;
      z = center[2] + (z / len) * radius;
      pts.push([x, y, z]);
    }
    return pts;
  }

  function boxSurface(size, n) {
    const [sx, sy, sz] = size;
    const areas = [sy * sz, sy * sz, sx * sz, sx * sz, sx * sy, sx * sy];
    const totalArea = areas.reduce((a, b) => a + b, 0);
    const probs = areas.map((a) => a / totalArea);

    const pts = [];
    const nrm = [];
    for (let i = 0; i < n; i++) {
      const f = rng.choiceWeighted(probs);
      const p = [
        rng.uniform(-0.5, 0.5) * sx,
        rng.uniform(-0.5, 0.5) * sy,
        rng.uniform(-0.5, 0.5) * sz,
      ];
      const norm = [0, 0, 0];
      const axis = Math.floor(f / 2);
      const sign = f % 2 === 1 ? 1 : -1;
      p[axis] = (sign * size[axis]) / 2;
      norm[axis] = sign;
      pts.push(p);
      nrm.push(norm);
    }
    return { pts, nrm };
  }

  class Cloud {
    constructor() {
      this._p = [];
      this._c = [];
      this._t = [];
    }

    addPoint(x, y, z, r, g, b, t0) {
      this._p.push(x, y, z);
      this._c.push(clamp(r, 0, 255), clamp(g, 0, 255), clamp(b, 0, 255));
      this._t.push(t0);
    }

    addPoints(pts, color, t0) {
      const isColPerPoint = Array.isArray(color[0]);
      const isTimePerPoint = Array.isArray(t0);
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const c = isColPerPoint ? color[i] : color;
        const t = isTimePerPoint ? t0[i] : t0;
        this.addPoint(p[0], p[1], p[2], c[0], c[1], c[2], t);
      }
    }

    finish() {
      return {
        count: this._t.length,
        pos: new Float32Array(this._p),
        col: new Float32Array(this._c),
        t0: new Float32Array(this._t),
      };
    }
  }

  function buildScene() {
    const cloud = new Cloud();

    // ground disc (snowy white)
    {
      const n = 34000;
      for (let i = 0; i < n; i++) {
        const r = 1.8 * Math.sqrt(rng.random());
        const a = rng.random() * 2 * Math.PI;
        const shade = 190 + rng.random() * 60;
        cloud.addPoint(
          r * Math.cos(a),
          BASE_Y - 0.02,
          r * Math.sin(a),
          shade * 0.85,
          shade * 0.93,
          shade,
          r * 0.35
        );
      }
    }

    // trunk
    {
      const n = 120;
      for (let i = 0; i < n; i++) {
        const a = rng.random() * 2 * Math.PI;
        cloud.addPoint(
          0.13 * Math.cos(a),
          BASE_Y + rng.random() * 0.3,
          0.13 * Math.sin(a),
          110,
          70,
          40,
          0.2
        );
      }
    }

    // tree body: mostly on the surface, grows from the bottom up
    {
      const n = 22000;
      for (let i = 0; i < n; i++) {
        const h = Math.pow(rng.random(), 0.85);
        const a = rng.random() * 2 * Math.PI;
        const r = treeRadius(h) * (1 - Math.pow(rng.random(), 3) * 0.85);
        const k = rng.random();
        cloud.addPoint(
          r * Math.cos(a),
          BASE_Y + h * TREE_H,
          r * Math.sin(a),
          15 + 35 * k,
          105 + 125 * k,
          25 + 40 * k,
          0.4 + h * 2.8 + rng.random() * 0.25
        );
      }
    }

    // garland spiral
    {
      const n = 3500;
      const hs = [];
      for (let i = 0; i < n; i++) hs.push(rng.uniform(0.07, 0.9));
      hs.sort((a, b) => a - b);
      for (let i = 0; i < n; i++) {
        const h = hs[i];
        const ang = h * 5.5 * 2 * Math.PI;
        const r = treeRadius(h) * 1.04;
        const mul = rng.uniform(0.8, 1.1);
        cloud.addPoint(
          r * Math.cos(ang),
          BASE_Y + h * TREE_H + rng.uniform(-0.02, 0.02),
          r * Math.sin(ang),
          RED[0] * mul,
          RED[1] * mul,
          RED[2] * mul,
          3.4 + (h - 0.07) * 2.2
        );
      }
    }

    // baubles
    for (let i = 0; i < 20; i++) {
      const h = rng.uniform(0.08, 0.85);
      const a = rng.uniform(0, 2 * Math.PI);
      const r = treeRadius(h) * 0.97;
      const c = [r * Math.cos(a), BASE_Y + h * TREE_H - 0.03, r * Math.sin(a)];
      cloud.addPoints(
        sphere(c, 0.1, 260),
        BAUBLES[i % BAUBLES.length],
        4.6 + i * 0.12
      );
    }

    // star on top
    {
      const n = 800;
      const cy = BASE_Y + TREE_H + 0.13;
      let count = 0;
      const step = (2 * Math.PI) / 5;
      while (count < n) {
        const x = rng.uniform(-1, 1);
        const y = rng.uniform(-1, 1);
        const ang = Math.atan2(y, x);
        const rad = Math.hypot(x, y);
        const mod = (((ang - Math.PI / 2 + Math.PI / 5) % step) + step) % step;
        const d = Math.abs(mod - Math.PI / 5);
        if (rad <= 1.0 + ((0.42 - 1.0) * d) / (Math.PI / 5)) {
          cloud.addPoint(
            x * 0.19,
            cy + y * 0.19,
            rng.uniform(-0.04, 0.04),
            255,
            215,
            80,
            4.2
          );
          count++;
        }
      }
    }

    // gifts: boxes, crossed ribbons and a bow
    for (const [deg, dist, size, yaw, color, rib, delay] of GIFTS) {
      const a = degToRad(deg);
      const yAngle = degToRad(yaw);
      const [sx, sy, sz] = size;
      const base = [dist * Math.cos(a), BASE_Y + sy / 2, dist * Math.sin(a)];
      const { pts, nrm } = boxSurface(size, 3200);
      const w = (0.06 * (sx + sz)) / 1.0;

      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const nm = nrm[i];
        const isRib =
          (Math.abs(p[0]) < w && nm[0] === 0) ||
          (Math.abs(p[2]) < w && nm[2] === 0);
        const baseCol = isRib ? rib : color;
        const mul = rng.uniform(0.85, 1.1);
        const rp = rotYPoint(p[0], p[1], p[2], yAngle);
        const t0 =
          5.4 + delay + (p[1] / sy + 0.5) * 0.4 + (isRib ? 0.35 : 0);
        cloud.addPoint(
          rp[0] + base[0],
          rp[1] + base[1],
          rp[2] + base[2],
          baseCol[0] * mul,
          baseCol[1] * mul,
          baseCol[2] * mul,
          t0
        );
      }

      for (const sgn of [-1, 1]) {
        const bow = sphere([sgn * 0.07, sy / 2 + 0.03, 0], 0.055, 40);
        for (const p of bow) {
          const rp = rotYPoint(p[0], p[1], p[2], yAngle);
          cloud.addPoint(
            rp[0] + base[0],
            rp[1] + base[1],
            rp[2] + base[2],
            rib[0],
            rib[1],
            rib[2],
            6.6 + delay
          );
        }
      }
    }

    return cloud.finish();
  }

  // ----------------------------------------------------------- rendering ------
  const CW = 5;
  const CH = 7;
  const COLS = Math.floor(W / CW); // 161
  const ROWS = Math.floor(H / CH); // 115
  const NUM_CELLS = ROWS * COLS;

  const GLYPH_ROWS = {
    0: [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."],
    1: ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
    "#": [".#.#.", ".#.#.", "#####", ".#.#.", "#####", ".#.#.", ".#.#."],
    $: ["..#..", ".####", "#.#..", ".###.", "..#.#", "####.", "..#.."],
    "%": ["##..#", "##..#", "...#.", "..#..", ".#...", "#..##", "#..##"],
    "&": [".##..", "#..#.", "#.#..", ".#...", "#.#.#", "#..#.", ".##.#"],
    "*": [".....", "#.#.#", ".###.", "#####", ".###.", "#.#.#", "....."],
    "+": [".....", "..#..", "..#..", "#####", "..#..", "..#..", "....."],
    "=": [".....", ".....", "#####", ".....", "#####", ".....", "....."],
    "@": [".###.", "#...#", "#.###", "#.#.#", "#.###", "#....", ".###."],
  };

  const GLYPH_CHARS = ["0", "1", "#", "$", "%", "&", "*", "+", "=", "@"];
  // Pre-flattened 11 x (CH*CW) boolean masks (last entry = empty cell)
  const GL = new Uint8Array(11 * CH * CW);
  for (let g = 0; g < GLYPH_CHARS.length; g++) {
    const rows = GLYPH_ROWS[GLYPH_CHARS[g]];
    for (let r = 0; r < CH; r++) {
      for (let c = 0; c < CW; c++) {
        GL[g * CH * CW + r * CW + c] = rows[r][c] === "#" ? 1 : 0;
      }
    }
  }

  const NSNOW = 380;

  // Reusable cell buffers to avoid per-frame allocations
  const zBuf = new Float32Array(NUM_CELLS);
  const gid = new Int8Array(NUM_CELLS);
  const cellCol = new Uint8Array(NUM_CELLS * 3);

  function render(scene, snow, t, angle, imgData) {
    zBuf.fill(-Infinity);
    gid.fill(-1);
    cellCol.fill(0);

    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const cosT = Math.cos(TILT);
    const sinT = Math.sin(TILT);

    const pos = scene.pos;
    const col = scene.col;
    const t0 = scene.t0;
    const count = scene.count;

    // Project and z-buffer into character cells (nearest point wins)
    for (let i = 0; i < count; i++) {
      if (t0[i] > t) continue;

      const idx3 = i * 3;
      const px = pos[idx3];
      const py = pos[idx3 + 1];
      const pz = pos[idx3 + 2];

      // rot_y
      const rx = px * cosA + pz * sinA;
      const rz = -px * sinA + pz * cosA;

      // tilt + perspective
      const ty = py * cosT - rz * sinT;
      const tz = py * sinT + rz * cosT;
      const k = FOCAL / (CAM_DIST - tz);

      const sx = W / 2 + rx * k;
      const sy = H / 2 - ty * k;

      const cx = Math.floor(sx / CW);
      const cy = Math.floor(sy / CH);
      if (cx < 0 || cx >= COLS || cy < 0 || cy >= ROWS) continue;

      const cell = cy * COLS + cx;
      if (tz >= zBuf[cell]) {
        zBuf[cell] = tz;
        gid[cell] = i % 10;
        const shade = clamp(0.45 + (0.55 * (tz + 2.2)) / 4.4, 0.45, 1.0);
        const cIdx = cell * 3;
        cellCol[cIdx] = (col[idx3] * shade) | 0;
        cellCol[cIdx + 1] = (col[idx3 + 1] * shade) | 0;
        cellCol[cIdx + 2] = (col[idx3 + 2] * shade) | 0;
      }
    }

    // Expand cells -> pixels: strokes at full brightness, background darker
    const pixels = imgData.data;
    for (let cy = 0; cy < ROWS; cy++) {
      const basePy = cy * CH;
      for (let cx = 0; cx < COLS; cx++) {
        const cell = cy * COLS + cx;
        const g = gid[cell];
        const cIdx = cell * 3;
        const r = cellCol[cIdx];
        const gr = cellCol[cIdx + 1];
        const b = cellCol[cIdx + 2];
        const gOffset = (g === -1 ? 10 : g) * CH * CW;
        const basePx = cx * CW;

        for (let dy = 0; dy < CH; dy++) {
          const rowOff = (basePy + dy) * W;
          const gRow = gOffset + dy * CW;
          for (let dx = 0; dx < CW; dx++) {
            const pIdx = (rowOff + basePx + dx) * 4;
            const mul = GL[gRow + dx] ? 256 : 97;
            pixels[pIdx] = (r * mul) >> 8;
            pixels[pIdx + 1] = (gr * mul) >> 8;
            pixels[pIdx + 2] = (b * mul) >> 8;
            pixels[pIdx + 3] = 255;
          }
        }
      }
    }

    // Snow: small 2x2 white dots drawn on top
    for (let i = 0; i < NSNOW; i++) {
      const idx3 = i * 3;
      const px = snow.pos[idx3];
      const py = snow.pos[idx3 + 1];
      const pz = snow.pos[idx3 + 2];

      const rx = px * cosA + pz * sinA;
      const rz = -px * sinA + pz * cosA;
      const ty = py * cosT - rz * sinT;
      const tz = py * sinT + rz * cosT;
      const k = FOCAL / (CAM_DIST - tz);

      const sx = Math.floor(W / 2 + rx * k);
      const sy = Math.floor(H / 2 - ty * k);
      const v = (255 * clamp(0.5 + (0.5 * (tz + 2.2)) / 4.4, 0.5, 1.0)) | 0;

      for (let dy = 0; dy < 2; dy++) {
        const py2 = sy + dy;
        if (py2 < 0 || py2 >= H) continue;
        for (let dx = 0; dx < 2; dx++) {
          const px2 = sx + dx;
          if (px2 < 0 || px2 >= W) continue;
          const pIdx = (py2 * W + px2) * 4;
          pixels[pIdx] = v;
          pixels[pIdx + 1] = v;
          pixels[pIdx + 2] = v;
          pixels[pIdx + 3] = 255;
        }
      }
    }
  }

  function main() {
    let canvas = document.getElementById("christmas-tree");
    if (!canvas) {
      document.body.style.margin = "0";
      document.body.style.background = "#000";
      document.body.style.display = "flex";
      document.body.style.justifyContent = "center";
      document.body.style.alignItems = "center";
      document.body.style.minHeight = "100dvh";
      document.body.style.overflow = "hidden";

      canvas = document.createElement("canvas");
      canvas.id = "christmas-tree";
      document.body.appendChild(canvas);
    }

    canvas.width = W;
    canvas.height = H;
    canvas.style.width = "min(96vw, 92dvh, 805px)";
    canvas.style.height = "auto";
    canvas.style.aspectRatio = "1 / 1";
    canvas.style.display = "block";
    const ctx = canvas.getContext("2d");
    const imgData = ctx.createImageData(W, H);

    const scene = buildScene();
    const snow = {
      pos: new Float32Array(NSNOW * 3),
      fall: new Float32Array(NSNOW),
      phase: new Float32Array(NSNOW),
    };
    for (let i = 0; i < NSNOW; i++) {
      snow.pos[i * 3] = rng.uniform(-3, 3);
      snow.pos[i * 3 + 1] = rng.uniform(BASE_Y, 2.4);
      snow.pos[i * 3 + 2] = rng.uniform(-3, 3);
      snow.fall[i] = rng.uniform(0.25, 0.7);
      snow.phase[i] = rng.uniform(0, 6.28);
    }

    const state = {
      t: 0.0,
      angle: 0.0,
      paused: false,
      last: performance.now(),
    };

    window.addEventListener("keydown", (e) => {
      if (e.code === "Space") {
        e.preventDefault();
        state.paused = !state.paused;
      } else if (e.key.toLowerCase() === "r") {
        state.t = 0.0;
      } else if (e.key === "Escape") {
        state.paused = true;
      }
    });

    function frame(now) {
      let dt = (now - state.last) / 1000;
      state.last = now;
      if (state.paused) dt = 0.0;
      // Clamp dt to avoid large jumps when switching browser tabs
      if (dt > 0.1) dt = 0.1;

      state.t += dt;
      state.angle += dt * 0.5;

      for (let i = 0; i < NSNOW; i++) {
        const idx3 = i * 3;
        snow.pos[idx3 + 1] -= snow.fall[i] * dt;
        snow.pos[idx3] += Math.sin(state.t * 1.3 + snow.phase[i]) * 0.15 * dt;
        if (snow.pos[idx3 + 1] < BASE_Y) {
          snow.pos[idx3 + 1] = 2.4;
          snow.pos[idx3] = rng.uniform(-3, 3);
        }
      }

      render(scene, snow, state.t, state.angle, imgData);
      ctx.putImageData(imgData, 0, 0);
      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", main);
  } else {
    main();
  }
})();