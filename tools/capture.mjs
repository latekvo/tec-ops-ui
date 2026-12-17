// Records every gallery artboard as a 50 fps GIF (the fastest delay browsers honour) into gifs/.
// A paused fake clock advances exactly 20 ms per frame and the page draws once per step (gallery.js ?capture),
// so frames never drop or repeat and play back at real speed. Needs Google Chrome and ffmpeg.
//   node tools/capture.mjs              all artboards
//   node tools/capture.mjs icu-monitor  only those slugs (any theme)
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import vm from "node:vm";

const ROOT = path.resolve(import.meta.dirname, "..");
const FPS = 50, SECONDS = 4, WARMUP_SECONDS = 3, PARALLEL = 4;
const STEP = 1000 / FPS;

const ctx = {};
vm.runInNewContext(await readFile(path.join(ROOT, "gallery/boards.js"), "utf8"), ctx);
const only = new Set(process.argv.slice(2));
const seen = new Set();
const boards = ctx.GROUPS.flatMap(([, , items]) => items)
  .map(([slug, w, h, , theme]) => ({ slug, w, h, theme, name: theme ? `${slug}-${theme}` : slug }))
  .filter((b) => !seen.has(b.name) && seen.add(b.name) && (!only.size || only.has(b.slug)));

const browser = await chromium.launch({ channel: "chrome" });

async function record(b) {
  const dir = await mkdtemp(path.join(tmpdir(), `gif-${b.name}-`));
  const page = await browser.newPage({ viewport: { width: b.w, height: b.h }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const start = new Date("2026-12-17T14:07:00+01:00");
  await page.clock.install({ time: start });
  // an installed clock keeps running while screenshots are taken; pause it a moment later (pauseAt can't go back)
  await page.clock.pauseAt(new Date(start.getTime() + 1000));
  const url = `file://${ROOT}/gallery/designs/${b.slug}.html?capture${b.theme ? `&theme=${b.theme}` : ""}`;
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  const step = async () => { await page.clock.runFor(STEP); await page.evaluate(() => window.iuStep()); };
  for (let i = 0; i < WARMUP_SECONDS * FPS; i++) await step();
  const now = () => page.evaluate(() => performance.now());
  const t0 = await now();
  for (let i = 0; i < SECONDS * FPS; i++) {
    await step();
    await page.screenshot({ path: path.join(dir, `${String(i).padStart(4, "0")}.png`) });
  }
  const recorded = (await now()) - t0;
  if (Math.abs(recorded - SECONDS * 1000) > 1) errors.push(`clock advanced ${recorded} ms over ${SECONDS * 1000} ms of frames`);
  await page.close();
  const out = path.join(ROOT, "gifs", `${b.name}.gif`);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", path.join(dir, "%04d.png"),
    "-vf", "split[a][b];[a]palettegen=max_colors=256:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle",
    "-loop", "0", out]);
  await rm(dir, { recursive: true });
  if (errors.length) throw new Error(`${b.name}: ${errors.join("; ")}`);
  console.log(`${b.name}.gif`);
}

const queue = [...boards];
await Promise.all(Array.from({ length: PARALLEL }, async () => { for (let b; (b = queue.shift()); ) await record(b); }));
await browser.close();