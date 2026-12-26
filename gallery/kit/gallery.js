// gallery.js - shared runtime for gallery artboards (classic script, load after viz.classic.js at the end of <body>).
// ?theme=paper|phosphor|night applies a kit theme. ?fill lays the artboard out at the window's size. iuLoop(draw) calls draw(frame, seconds) at up to 30 fps,
// paused while the artboard is off screen and slowed when the gallery canvas is zoomed out, so time motion
// by seconds, never by frame. Inside draw, iuEvery(s) counts the multiples of s seconds crossed since the
// previous draw (1 on the first draw; a gap over 0.25 s, e.g. while off screen, counts as 0.25 s):
// `if (iuEvery(0.2))` runs five times a second at any frame rate.
// With ?capture, nothing runs on its own: the recorder calls iuStep() once per frame.
(() => {
  const q = new URLSearchParams(location.search), theme = q.get("theme");
  if (theme) document.body.dataset.theme = theme;
  if (q.has("fill")) for (const el of [document.documentElement, document.body]) { el.style.width = "100vw"; el.style.height = "100vh"; }

  let fps = 30, visible = true;
  addEventListener("message", (e) => {
    if (e.data?.type === "iu-zoom") fps = e.data.z < 0.35 ? 6 : e.data.z < 0.7 ? 15 : 30;
  });
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(document.body);

  let cur = -Infinity, prev = -Infinity;
  window.iuEvery = (s) => (prev === -Infinity ? 1 : Math.floor(cur / s) - Math.floor(Math.max(prev, cur - 0.25) / s));

  window.iuLoop = (draw) => {
    let frame = 0, last = 0;
    const run = (sec) => { prev = cur; cur = sec; draw(frame++, sec); };
    run(performance.now() / 1000);
    if (q.has("capture")) {
      window.iuStep = () => {
        const ms = performance.now();
        for (const a of document.getAnimations()) { a.pause(); a.currentTime = ms; } // CSS animations run on real time
        run(ms / 1000);
      };
      return;
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tick = (now) => {
      requestAnimationFrame(tick);
      if (!visible || now - last < 1000 / fps - 2) return; // 2 ms: two 60 Hz frames can come just under 1/30 s
      last = now;
      run(now / 1000);
    };
    requestAnimationFrame(tick);
  };
})();