// Generated from the instrument-ui skill's viz.js as a classic script (loads from file://); exposes window.viz.
(() => {
// viz.js - canvas primitives for the black instrument-panel look.
// Every draw fn is (canvas, data, opts): sizes the backing store to the CSS box * devicePixelRatio,
// clears to transparent and draws once, as a pure function of its inputs (re-call per frame to animate).
// Colors come only from palette(canvas); textures are Bayer-dithered so everything reads grainy.
// Playheads draw in ink; pass playheadAccent: true to draw one in the accent.
// For a new primitive, start from setup() and reuse the exported blocks (raster/put/bayer/quant, line, text, playhead).

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const TAU = Math.PI * 2;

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


window.viz = { seeded, palette, rgb, setup, snap, bayer, quant, raster, put, line, text, playhead, linePlot, heatmap, halftone, bars };
})();
