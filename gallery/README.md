# instrument-ui gallery

Artboards built with the `instrument-ui` skill, on a pannable canvas. Open `index.html` directly (works from file://, no server).

- `designs/<slug>.html` - one standalone artboard each; `?theme=paper|phosphor|night` rethemes it. New ones start from `designs/_template.html`, get a row in `boards.js`, and should pass `node tools/fps-check.mjs <slug>` (same speed at any frame rate).
- `present.html` - every board as a scripted camera tour (`ROWS` and `SCRIPT` at the top): full-screen UIs fill the picture, the rest sits on the canvas. Plays live; `tools/present.mjs` records it.
- `kit/` - a snapshot of the skill: `instrument.css`, `viz.classic.js` (viz.js with `export` stripped, exposed as `window.viz`), `gallery.js` (`iuLoop`, theme param, `?capture` stepping for `tools/capture.mjs`), bundled fonts.
