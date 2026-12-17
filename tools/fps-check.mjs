// Checks that a design runs at the same speed at any frame rate: renders it on a paused clock at 6, 30 and
// 50 fps for the same number of seconds and stacks the final frames into one image (top to bottom).
//   node tools/fps-check.mjs <slug> [seconds=8] [theme]
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import { mkdtemp, readFile } from "node:fs/promises";
import vm from "node:vm";

const ROOT = path.resolve(import.meta.dirname, "..");
const [slug, seconds = "8", theme] = process.argv.slice(2);
const RATES = [6, 30, 50];
const ctx = {};
vm.runInNewContext(await readFile(path.join(ROOT, "gallery/boards.js"), "utf8"), ctx);
const [, w, h] = ctx.GROUPS.flatMap(([, , items]) => items).find(([s]) => s === slug);
const dir = await mkdtemp(path.join(tmpdir(), `fps-${slug}-`));
const browser = await chromium.launch({ channel: "chrome" });
const errors = [];
for (const fps of RATES) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on("pageerror", (e) => errors.push(`${fps} fps: ${e.message}`));
  const start = new Date("2026-12-17T14:07:00+01:00");
  await page.clock.install({ time: start });
  await page.clock.pauseAt(new Date(start.getTime() + 1000));
  await page.goto(`file://${ROOT}/gallery/designs/${slug}.html?capture${theme ? `&theme=${theme}` : ""}`);
  await page.evaluate(() => document.fonts.ready);
  for (let i = 0; i < Number(seconds) * fps; i++) {
    await page.clock.runFor(Math.round(((i + 1) * 1000) / fps) - Math.round((i * 1000) / fps)); // runFor rounds up to whole ms
    await page.evaluate(() => window.iuStep());
  }
  await page.screenshot({ path: path.join(dir, `${fps}.png`) });
  await page.close();
}
await browser.close();
const out = path.join(dir, `${slug}-6-30-50fps.png`);
execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...RATES.flatMap((f) => ["-i", path.join(dir, `${f}.png`)]),
  "-filter_complex", `${RATES.map((_, i) => `[${i}]pad=iw:ih+12:0:0:red[p${i}]`).join(";")};${RATES.map((_, i) => `[p${i}]`).join("")}vstack=${RATES.length}`, out]);
console.log(JSON.stringify({ image: out, seconds: Number(seconds), errors }));