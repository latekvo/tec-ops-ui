// Generated from the instrument-ui skill's viz.js as a classic script (loads from file://); exposes window.viz.
(() => {
// viz.js - canvas primitives for the black instrument-panel look.
// Every draw fn is (canvas, data, opts), or (canvas, opts) for globe, shadedBody and quiver:
// sizes the backing store to the CSS box * devicePixelRatio, clears to transparent and draws once,
// as a pure function of its inputs (re-call per frame to animate).
// Colors come only from palette(canvas); textures are Bayer-dithered so everything reads grainy.
// Playheads draw in ink; pass playheadAccent: true to draw one in the accent.
// For a new primitive, start from setup() and reuse the exported blocks (raster/put/bayer/quant, line, text, playhead).

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const TAU = Math.PI * 2, D = Math.PI / 180;

function seeded(seed = 1) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function palette(el) {
  const cs = getComputedStyle(el), v = (name, fb) => cs.getPropertyValue(name).trim() || fb;
  return {
    hi: v('--hi', '#fff'), ink: v('--ink', '#e8e8e8'), dim: v('--dim', '#8a8a8a'), faint: v('--faint', '#3a3a3a'), raise: v('--raise', '#0e0e0e'),
    line: v('--line', '#262626'), bg: v('--bg', '#000'), accent: v('--accent', '#fa2a1e'),
    mono: v('--font-mono', '"JetBrains Mono", "SF Mono", Menlo, monospace'),
  };
}

// ---------- building blocks ----------

let probe;
function rgb(color) { // any CSS color -> [r, g, b]
  probe ||= document.createElement('canvas').getContext('2d');
  probe.fillStyle = '#000';
  probe.fillStyle = color;
  const s = probe.fillStyle;
  return s[0] === '#' ? [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)) : s.match(/[\d.]+/g).slice(0, 3).map(Number);
}
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

function setup(canvas) {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth || canvas.width / dpr, h = canvas.clientHeight || canvas.height / dpr;
  const W = Math.round(w * dpr), H = Math.round(h * dpr);
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.setLineDash([]);
  ctx.lineJoin = 'round';
  const p = palette(canvas);
  ctx.font = `9px ${p.mono}`;
  // cell = one CSS px in device px: the dither grain stays visible at any dpr
  return { ctx, w, h, W, H, dpr, p, hair: 1 / dpr, cell: Math.max(1, Math.round(dpr)) };
}

const snap = (g, v) => (Math.floor(v * g.dpr) + 0.5) / g.dpr; // centre of a device pixel: crisp hairlines
const bayer = (g, x, y) => (BAYER[(((y / g.cell) | 0) & 3) * 4 + (((x / g.cell) | 0) & 3)] + 0.5) / 16;
function quant(v, t, levels) { // ordered dither of v (0..1) to `levels` steps, threshold t
  const s = clamp01(v) * (levels - 1), b = Math.floor(s);
  return Math.min(levels - 1, b + (s - b > t ? 1 : 0)) / (levels - 1);
}

function raster(g, fn) { // per-device-pixel fill; putImageData ignores compositing, so call it before any vector drawing
  const img = g.ctx.createImageData(g.W, g.H);
  fn(img.data);
  g.ctx.putImageData(img, 0, 0);
}
function put(d, g, x, y, c, a) { // fills one dither cell; raster loops step by g.cell
  for (let j = y; j < Math.min(y + g.cell, g.H); j++) for (let i = x; i < Math.min(x + g.cell, g.W); i++) {
    const k = (j * g.W + i) * 4;
    d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = a;
  }
}

function line(g, x0, y0, x1, y1, color, dashed = false) {
  const { ctx } = g;
  ctx.strokeStyle = color;
  ctx.lineWidth = g.hair;
  ctx.setLineDash(dashed ? [2, 2] : []);
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.setLineDash([]);
}

function text(g, s, x, y, color, align = 'left', base = 'middle', chip = false, upper = true) {
  const { ctx } = g;
  s = upper ? String(s).replace(/[a-z]+/g, (w) => w.toUpperCase()) : String(s); // ASCII only: µ must not become Greek Μ
  if (chip) { // translucent bg backing so labels stay legible over textures
    const tw = ctx.measureText(s).width, lx = align === 'left' ? x : align === 'right' ? x - tw : x - tw / 2;
    ctx.globalAlpha = 0.7; ctx.fillStyle = g.p.bg;
    ctx.fillRect(lx - 1.5, base === 'middle' ? y - 5 : base === 'bottom' ? y - 10 : y, tw + 3, 10);
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = base;
  ctx.fillText(s, x, y);
}

function playhead(g, x, accent) {
  const { ctx } = g, c = accent ? g.p.accent : g.p.ink;
  x = snap(g, x);
  line(g, x, 0, x, g.h, c);
  ctx.fillStyle = c;
  ctx.beginPath(); ctx.moveTo(x - 4, 0); ctx.lineTo(x + 4, 0); ctx.lineTo(x, 6); ctx.fill();
}

// linear interpolation of an array at fractional position f (0..n-1)
function sample(arr, f) {
  const n = arr.length;
  if (n < 2) return arr[0] ?? 0;
  const i = Math.min(n - 2, Math.max(0, Math.floor(f)));
  return arr[i] + (arr[i + 1] - arr[i]) * (f - i);
}

// ---------- primitives ----------

function linePlot(canvas, series, opts = {}) {
  const g = setup(canvas), { ctx, w, h, p, dpr } = g;
  const all = series.flat();
  const min = opts.min ?? Math.min(...all), max = opts.max ?? Math.max(...all);
  const pad = 6, Y = (v) => pad + (1 - (v - min) / (max - min || 1)) * (h - 2 * pad);
  const X = (i, n) => (n > 1 ? (i / (n - 1)) * w : w / 2);

  if (opts.fill && series[0]?.length) { // dither under the first series, densest right below the line
    const s = series[0], c = rgb(p.ink);
    raster(g, (d) => {
      for (let x = 0; x < g.W; x += g.cell) {
        const top = Math.max(0, Y(sample(s, (x / (g.W - 1)) * (s.length - 1))) * dpr);
        for (let y = Math.ceil(top / g.cell) * g.cell; y < g.H; y += g.cell) {
          const dens = 0.1 + 0.4 * (1 - (y - top) / (g.H - top + 1));
          if (dens > bayer(g, x, y)) put(d, g, x, y, c, 120);
        }
      }
    });
  }
  for (const v of opts.yTicks ?? []) {
    const y = snap(g, Y(v)), s = (opts.format ?? String)(v);
    line(g, ctx.measureText(s).width + 6, y, w, y, p.line);
    text(g, s, 2, y, p.dim, 'left', 'middle', true);
  }
  for (const { at, label } of opts.xTicks ?? []) {
    const x = snap(g, at * w);
    line(g, x, h - 15, x, h - 11, p.dim);
    text(g, label, x, h - 1, p.dim, at < 0.03 ? 'left' : at > 0.97 ? 'right' : 'center', 'bottom', true);
  }
  series.forEach((s, k) => {
    ctx.strokeStyle = k === opts.accentSeries ? p.accent : k === 0 ? p.ink : p.dim;
    ctx.lineWidth = k === 0 || k === opts.accentSeries ? 1 : g.hair;
    ctx.beginPath();
    s.forEach((v, i) => ctx.lineTo(X(i, s.length), Y(v)));
    ctx.stroke();
  });
  for (const r of opts.refLines ?? []) {
    const y = snap(g, Y(r.value));
    line(g, 0, y, w, y, p.dim, r.dashed !== false);
    if (r.label) text(g, r.label, w - 2, y - 2, p.ink, 'right', 'bottom', true);
  }
  if (opts.playhead != null) playhead(g, opts.playhead * w, opts.playheadAccent);
}

// grid: rows of 0..1 values as gapped cells, dither density = value; accent: [[row, col], ...]
function heatmap(canvas, grid, opts = {}) {
  const g = setup(canvas), { gap = 1, accent = [] } = opts, R = grid.length, C = grid[0]?.length ?? 0;
  if (!R || !C) return;
  const ink = rgb(g.p.ink), acc = rgb(g.p.accent), off = rgb(g.p.line), hot = new Set(accent.map(([r, c]) => r * C + c));
  const cw = g.W / C, ch = g.H / R, gp = gap * g.dpr;
  raster(g, (d) => {
    for (let y = 0; y < g.H; y += g.cell) for (let x = 0; x < g.W; x += g.cell) {
      const c = Math.floor(x / cw), r = Math.floor(y / ch);
      if (x - c * cw >= cw - gp || y - r * ch >= ch - gp) continue;
      const on = hot.has(r * C + c), val = clamp01(grid[r][c]);
      put(d, g, x, y, quant(on ? Math.max(val, 0.6) : val, bayer(g, x, y), 2) ? (on ? acc : ink) : off, 255);
    }
  });
}

function halftone(canvas, fn, opts = {}) {
  const g = setup(canvas), { ctx, w, h, p } = g, { cell = 3, accentFn } = opts;
  const ink = new Path2D(), acc = new Path2D();
  for (let y = cell / 2; y < h; y += cell) for (let x = cell / 2; x < w; x += cell) {
    const u = x / w, v = y / h, val = clamp01(fn(u, v));
    if (val < 0.03) continue;
    const r = Math.sqrt(val) * cell * 0.62, P = accentFn?.(u, v) ? acc : ink; // area tracks value; dots touch near 0.8
    P.moveTo(x + r, y); P.arc(x, y, r, 0, TAU);
  }
  ctx.fillStyle = p.ink; ctx.fill(ink);
  ctx.fillStyle = p.accent; ctx.fill(acc);
}

function bars(canvas, values, opts = {}) {
  const g = setup(canvas), { ctx, w, h, p, dpr } = g, { accentIndex = -1, gap = 1 } = opts;
  const n = values.length, pitch = w / n, px = (v) => Math.round(v * dpr) / dpr;
  line(g, 0, snap(g, h - g.hair), w, snap(g, h - g.hair), p.faint);
  values.forEach((v, i) => {
    const x0 = px(i * pitch), bw = Math.max(g.hair, px((i + 1) * pitch - gap) - x0), bh = px(clamp01(v) * (h - 1));
    if (bh <= 0) return;
    ctx.fillStyle = i === accentIndex ? p.accent : p.dim;
    ctx.fillRect(x0, h - bh, bw, bh);
    if (i !== accentIndex) { ctx.fillStyle = p.ink; ctx.fillRect(x0, h - bh, bw, g.hair); }
  });
}

// geographic (deg) -> view unit vector [x right, y up, z toward viewer], centre meridian lon, north pole tipped toward viewer by tilt
function view(lon, tilt) {
  const c = Math.cos(tilt * D), s = Math.sin(tilt * D);
  return (la, lo) => {
    const cl = Math.cos(la * D), dl = (lo - lon) * D, gx = cl * Math.sin(dl), gy = Math.sin(la * D), gz = cl * Math.cos(dl);
    return [gx, c * gy - s * gz, s * gy + c * gz];
  };
}
function marks(g, cx, cy, R, ry, P, points) { // small squares with labels; accent fills
  const { ctx, p } = g;
  for (const m of points) {
    const [x, y, z] = P(m.lat, m.lon);
    if (z <= 0) continue;
    const X = Math.round(cx + x * R) + 0.5, Y = Math.round(cy - y * ry) + 0.5, col = m.accent ? p.accent : p.ink;
    ctx.lineWidth = g.hair; ctx.strokeStyle = col; ctx.strokeRect(X - 2, Y - 2, 4, 4);
    if (m.accent) { ctx.fillStyle = col; ctx.fillRect(X - 2, Y - 2, 4, 4); }
    if (!m.label) continue;
    const flip = X + 8 + ctx.measureText(m.label.toUpperCase()).width > g.w;
    text(g, m.label, flip ? X - 6 : X + 6, Y, col, flip ? 'right' : 'left', 'middle', true);
  }
}

// line-art globe: graticule every `step` deg, night side hatched, cross-hatched twilight band, terminator in ink.
// sun: subsolar point {lat, lon}; points: [{lat, lon, label, accent}]; track: [[lat, lon], ...] dashed path.
function globe(canvas, opts = {}) {
  const g = setup(canvas), { ctx, w, h, p, dpr } = g;
  const { lon = 0, tilt = 20, sun = { lat: 0, lon: 70 }, step = 15, points = [], track = [], twilight = 0.18 } = opts;
  const R = Math.min(w, h) / 2 - 2, cx = w / 2, cy = h / 2, P = view(lon, tilt), S = P(sun.lat, sun.lon);
  const dim = rgb(p.dim), faint = rgb(p.faint), pitch = 3;
  raster(g, (d) => {
    for (let y = 0; y < g.H; y += g.cell) {
      const ny = -(y / dpr - cy) / R, j = (y / g.cell) | 0;
      for (let x = 0; x < g.W; x += g.cell) {
        const nx = (x / dpr - cx) / R, r2 = nx * nx + ny * ny;
        if (r2 > 1) continue;
        const k = nx * S[0] + ny * S[1] + Math.sqrt(1 - r2) * S[2], i = (x / g.cell) | 0;
        if (k >= 0) continue;
        if ((((i + j) % pitch) + pitch) % pitch === 0) put(d, g, x, y, k > -twilight ? dim : faint, 255);
        else if (k > -twilight && (((i - j) % pitch) + pitch) % pitch === 0) put(d, g, x, y, faint, 255);
      }
    }
  });
  const poly = (pts, color, dashed = false) => { // visible runs of a sampled curve on the sphere
    ctx.strokeStyle = color; ctx.lineWidth = g.hair; ctx.setLineDash(dashed ? [2, 2] : []);
    ctx.beginPath();
    let on = false;
    for (const [x, y, z] of pts) {
      if (z <= 0) { on = false; continue; }
      const X = cx + x * R, Y = cy - y * R;
      on ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); on = true;
    }
    ctx.stroke(); ctx.setLineDash([]);
  };
  const range = (a, b, s) => Array.from({ length: Math.floor((b - a) / s) + 1 }, (_, i) => a + i * s);
  for (let la = -90 + step; la < 90; la += step) poly(range(0, 360, 3).map((lo) => P(la, lo)), la === 0 ? p.dim : p.faint);
  for (let lo = 0; lo < 360; lo += step) poly(range(-90, 90, 3).map((la) => P(la, lo)), lo % 90 === 0 ? p.dim : p.faint);
  // terminator: great circle normal to S
  const q = Math.hypot(S[0], S[1]), U = q > 1e-6 ? [-S[1] / q, S[0] / q, 0] : [1, 0, 0];
  const V = [S[1] * U[2] - S[2] * U[1], S[2] * U[0] - S[0] * U[2], S[0] * U[1] - S[1] * U[0]];
  poly(range(0, 360, 2).map((a) => { const c = Math.cos(a * D), s = Math.sin(a * D); return [0, 1, 2].map((n) => c * U[n] + s * V[n]); }), p.ink);
  if (track.length) poly(track.map(([la, lo]) => P(la, lo)), p.ink, true);
  ctx.strokeStyle = p.dim; ctx.lineWidth = g.hair;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();
  marks(g, cx, cy, R, R, P, points);
}

// shaded sphere: illumination posterised into `levels` flat dither terraces with an ink contour at every step.
// flatten: oblateness 0..0.3; field(lat, lon) -> 0..1 optional albedo (e.g. zonal bands); points as in globe.
function shadedBody(canvas, opts = {}) {
  const g = setup(canvas), { w, h, p, dpr } = g;
  const { lon = 0, tilt = 20, sun = { lat: 0, lon: 70 }, levels = 6, flatten = 0, field, points = [] } = opts;
  const R = Math.min(w, h) / 2 - 2, ry = R * (1 - flatten), cx = w / 2, cy = h / 2, P = view(lon, tilt), S = P(sun.lat, sun.lon);
  const c = Math.cos(tilt * D), s = Math.sin(tilt * D), dim = rgb(p.dim), ink = rgb(p.ink), faint = rgb(p.faint);
  const cw = Math.ceil(g.W / g.cell), ch = Math.ceil(g.H / g.cell), band = new Int8Array(cw * ch).fill(-1);
  for (let j = 0; j < ch; j++) {
    const ny = -((j + 0.5) * g.cell / dpr - cy) / ry;
    for (let i = 0; i < cw; i++) {
      const nx = ((i + 0.5) * g.cell / dpr - cx) / R, r2 = nx * nx + ny * ny;
      if (r2 > 1) continue;
      const nz = Math.sqrt(1 - r2);
      let v = Math.max(0, nx * S[0] + ny * S[1] + nz * S[2]);
      if (field && v > 0) {
        const gy = c * ny + s * nz, gz = -s * ny + c * nz;
        v *= 0.35 + 0.65 * clamp01(field(Math.asin(Math.max(-1, Math.min(1, gy))) / D, lon + Math.atan2(nx, gz) / D));
      }
      band[j * cw + i] = v <= 0 ? 0 : Math.min(levels - 1, 1 + Math.floor(v * (levels - 1)));
    }
  }
  raster(g, (d) => {
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
      const b = band[j * cw + i];
      if (b < 0) continue;
      const r = i + 1 < cw ? band[j * cw + i + 1] : -1, dn = j + 1 < ch ? band[(j + 1) * cw + i] : -1;
      const x = i * g.cell, y = j * g.cell;
      if ((r >= 0 && r !== b) || (dn >= 0 && dn !== b)) put(d, g, x, y, ink, 255);
      else if (b ? quant((b / (levels - 1)) * 0.8, bayer(g, x, y), 2) : bayer(g, x, y) < 0.07) put(d, g, x, y, b ? dim : faint, 255);
    }
  });
  const { ctx } = g;
  ctx.strokeStyle = p.dim; ctx.lineWidth = g.hair;
  ctx.beginPath(); ctx.ellipse(cx, cy, R, ry, 0, 0, TAU); ctx.stroke();
  marks(g, cx, cy, R, ry, P, points);
}

function hash(x, y, s) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
// default field: drift to +x plus divergence-free eddies (curl of drifting noise); x, y in widths, t in seconds
const eddies = (seed = 1, drift = 0.5) => (x, y, t) => {
  const e = 0.02, f = (X, Y) => noise(X * 3 + t * 0.05, Y * 3, seed) + 0.5 * noise(X * 6.3, Y * 6.3 - t * 0.08, seed + 1);
  return [drift + (f(x, y + e) - f(x, y - e)) / (2 * e) * 0.25, -(f(x + e, y) - f(x - e, y)) / (2 * e) * 0.25];
};
function sampler(g, field, t, st) { // field on a st-px grid, bilinear lookup in CSS px; returns [lookup, max speed]
  const nx = Math.ceil(g.w / st) + 2, ny = Math.ceil(g.h / st) + 2, U = new Float32Array(nx * ny), V = new Float32Array(nx * ny);
  let max = 1e-9;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const [u, v] = field((i * st) / g.w, (j * st) / g.w, t), k = j * nx + i;
    U[k] = u; V[k] = v; max = Math.max(max, Math.hypot(u, v));
  }
  const at = (x, y) => {
    const fx = Math.min(nx - 1.001, Math.max(0, x / st)), fy = Math.min(ny - 1.001, Math.max(0, y / st));
    const i = fx | 0, j = fy | 0, a = fx - i, b = fy - j, k = j * nx + i;
    const l = (A) => (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + nx] * (1 - a) + A[k + nx + 1] * a) * b;
    return [l(U), l(V)];
  };
  return [at, max];
}

// one hairline arrow per `step` px, length by speed, over a dithered speed map.
// field(x, y, t) -> [u, v] in canvas widths (y down); the fastest arrow (or those accentFn(x, y) picks) in accent.
function quiver(canvas, opts = {}) {
  const g = setup(canvas), { ctx, w, h, p } = g, { t = 0, step = 14, field = eddies(), speedMap = true, accentFn } = opts;
  const [at, max] = sampler(g, field, t, 6), faint = rgb(p.faint);
  if (speedMap) raster(g, (d) => {
    for (let y = 0; y < g.H; y += g.cell) for (let x = 0; x < g.W; x += g.cell) {
      const [u, v] = at(x / g.dpr, y / g.dpr);
      if (quant((Math.hypot(u, v) / max) ** 2 * 0.45, bayer(g, x, y), 2)) put(d, g, x, y, faint, 255);
    }
  });
  const arrows = { [p.dim]: new Path2D(), [p.ink]: new Path2D(), [p.accent]: new Path2D() };
  let best = null;
  for (let y = step / 2; y < h; y += step) for (let x = step / 2; x < w; x += step) {
    const [u, v] = at(x, y), m = Math.hypot(u, v) / max;
    if (!best || m > best.m) best = { x, y, u, v, m };
  }
  for (let y = step / 2; y < h; y += step) for (let x = step / 2; x < w; x += step) {
    const [u, v] = at(x, y), sp = Math.hypot(u, v), m = sp / max, L = Math.max(1.5, m * step * 0.9);
    const ux = u / (sp || 1), uy = v / (sp || 1), x0 = x - (ux * L) / 2, y0 = y - (uy * L) / 2, x1 = x0 + ux * L, y1 = y0 + uy * L;
    const hot = accentFn ? accentFn(x / w, y / h) : best.x === x && best.y === y;
    const P = arrows[hot ? p.accent : m > 0.45 ? p.ink : p.dim], hl = Math.min(3, L * 0.45);
    P.moveTo(x0, y0); P.lineTo(x1, y1);
    P.moveTo(x1 - hl * (ux - uy * 0.5), y1 - hl * (uy + ux * 0.5)); P.lineTo(x1, y1);
    P.lineTo(x1 - hl * (ux + uy * 0.5), y1 - hl * (uy - ux * 0.5));
  }
  ctx.lineWidth = Math.max(g.hair, 0.75);
  for (const [c, P] of Object.entries(arrows)) { ctx.strokeStyle = c; ctx.stroke(P); }
}

window.viz = { seeded, palette, rgb, setup, snap, bayer, quant, raster, put, line, text, playhead, linePlot, heatmap, halftone, bars, globe, shadedBody, eddies, quiver };
})();
