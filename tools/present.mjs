// Records gallery/present.html, the camera tour of the gallery canvas, as an H.264 MP4. Like capture.mjs it
// runs on a paused clock: each frame advances it 1/FPS s, draws the boards on screen once and screenshots,
// so the video plays at real speed however slow the render. Needs Google Chrome and ffmpeg.
//   node tools/present.mjs [out=presentation.mp4] [--fps 60] [--dpr 1] [--from s] [--to s]
// --dpr renders at that device pixel ratio and downsamples to 1920 × 1080: crisper, slower.
// --from/--to cut a range out of the tour; the boards still run from 0 s, so they look as in the full video.
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import path from "node:path";
import { parseArgs } from "node:util";

const ROOT = path.resolve(import.meta.dirname, "..");
const { values: opt, positionals } = parseArgs({ allowPositionals: true, options: {
  fps: { type: "string", default: "60" }, dpr: { type: "string", default: "1" },
  from: { type: "string", default: "0" }, to: { type: "string" },
} });
const FPS = Number(opt.fps), DPR = Number(opt.dpr), W = 1920, H = 1080, WARMUP_SECONDS = 3;
const out = path.resolve(positionals[0] ?? path.join(ROOT, "presentation.mp4"));

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: DPR });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const start = new Date("2026-12-17T14:07:00+01:00");
await page.clock.install({ time: start });
await page.clock.pauseAt(new Date(start.getTime() + 1000));
await page.goto(`file://${ROOT}/gallery/present.html?capture`); // resolves on load, after every iframe
while (!(await page.evaluate(() => "present" in window))) await new Promise((r) => setTimeout(r, 50));
const boards = await Promise.all((await page.$$("iframe")).map((f) => f.contentFrame()));
await Promise.all(boards.map((f) => f.evaluate(() => document.fonts.ready)));

const draw = (which) => Promise.all(which.map((i) => boards[i].evaluate(() => window.iuStep())));
const all = boards.map((_, i) => i);
for (let i = 0; i < WARMUP_SECONDS * FPS; i++) {
  await page.clock.runFor(Math.round(((i + 1) * 1000) / FPS) - Math.round((i * 1000) / FPS)); // runFor rounds up to whole ms
  await draw(all);
}

const duration = await page.evaluate(() => present.duration);
const first = Math.round(Number(opt.from) * FPS), last = Math.round(Number(opt.to ?? duration) * FPS);
const ffmpeg = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-i", "-",
  ...(DPR === 1 ? [] : ["-vf", `scale=${W}:${H}:flags=lanczos`]),
  "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out], { stdio: ["pipe", "inherit", "inherit"] });
const done = once(ffmpeg, "close");
const t0 = Date.now();
for (let i = 0; i < last; i++) {
  if (i) await page.clock.runFor(Math.round((i * 1000) / FPS) - Math.round(((i - 1) * 1000) / FPS));
  await draw(await page.evaluate((t) => present.show(t), i / FPS));
  if (i < first) continue;
  if (!ffmpeg.stdin.write(await page.screenshot())) await once(ffmpeg.stdin, "drain");
  if ((i + 1) % FPS === 0) console.log(`${((i + 1) / FPS).toFixed(0)} / ${(last / FPS).toFixed(0)} s · ${((Date.now() - t0) / 1000).toFixed(0)} s elapsed`);
}
ffmpeg.stdin.end();
const [code] = await done;
await browser.close();
if (code) errors.push(`ffmpeg exited ${code}`);
if (errors.length) throw new Error(errors.join("; "));
console.log(out);