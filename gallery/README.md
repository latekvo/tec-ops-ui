# instrument-ui gallery

Artboards built with the `instrument-ui` skill, on a pannable canvas. Open `index.html` directly (works from file://, no server).

- `designs/<slug>.html` - one standalone artboard each; `?theme=paper|phosphor` rethemes it. New ones start from `designs/_template.html` and get a row in `boards.js`.
- `kit/` - a snapshot of the skill: `instrument.css`, `viz.classic.js` (viz.js with `export` stripped, exposed as `window.viz`), `gallery.js` (`iuLoop`, theme param, `?capture` stepping for `tools/capture.mjs`), bundled fonts.
