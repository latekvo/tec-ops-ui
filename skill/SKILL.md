---
name: instrument-ui
description: Build interfaces in a dense black "scientific instrument panel" style - pure black, hairlines, small uppercase mono labels, large thin numerals, dithered grayscale visualizations, and a single red accent for whatever is active. Use when asked for this look or for an instrument / mission-control / telemetry UI.
---

# Instrument UI

Every pane is a working instrument: a titled panel packed with live readouts, grayscale data textures and compact controls. Black and gray carry everything; red marks only what is active, current or alarming.

![demo](demo.png)

## Files
- `instrument.css` - tokens and components, all classes `iu-*`. Put `class="iu"` on the root.
- `viz.js` - ES module of canvas primitives drawn in the palette tokens: `linePlot`, `heatmap`, `halftone`, `bars`, `globe`, `shadedBody`, `quiver` (vector field), plus `palette(el)` and `seeded(seed)` (stable fake data). Each takes the canvas first, is pure, and is cheap enough to re-call every frame; each function's first lines list its options. A new chart starts from the exported `setup()` and dither/line/text/playhead blocks, as the demo's seismogram, traffic scope and sky plot do.
- `demo.html` - every component in use; copy markup from it. Modules don't load over `file://`, so serve it (`python3 -m http.server -d <skill dir>`). Press `t` to cycle themes, or open `?theme=paper`.

Copy the two files into the project rather than linking here. In a framework, keep the class names and port the markup. The CSS names Inter (300, 400) and JetBrains Mono but doesn't load them: copy the font `<link>` from `demo.html` or use the project's own fonts.

## Panel anatomy (top to bottom)
1. `.iu-head` - a short plain title over a rule that meets the panel's border. Everything else about the panel goes in the title block.
2. `.iu-metrics` - 3-5 `.iu-metric` cells of `.iu-label` and `.iu-num`; the label sits under its value. Dim the secondary part (`214<span class="lo">.6</span>`, `12<span class="lo">/40</span>`, `T-38<span class="lo">:12</span>`), unit in `.unit`.
3. `.iu-section`s - `.iu-section-head` (label left, meta right) over an `.iu-viz` (canvas, height via `--h`; `.is-fill` takes the leftover height), `.iu-log`, `.iu-table` (any columns), `.iu-matrix` or `.iu-meters`. Side by side in `.iu-row`.
4. Controls - `.iu-ttabs` (text tabs), `.iu-seg` (segmented selector, one `.is-on`; `.is-ink` when the choice isn't a signal), `.iu-input`, `.iu-toggle`, `.iu-check`, `.iu-buttons` of `.iu-btn`, `.iu-params` grid of `.iu-param` (label, value, ruler with a pointer; `--v` 0..1 or an `<input type=range>` whose `--v` you sync on input).
5. `.iu-tblock` - title block in the bottom-right corner, as on an engineering drawing: `<dl class="iu-tblock"><div><dt>Station</dt><dd>KIR 13 m</dd></div>…</dl>`, 3-5 cells for what the panel is about (source, scale, window, live state), then `Sheet` (`2/6`) on a board of several panels, `Id` last. Keep ticking values the same width.

Panes sit in an `.iu-dock` grid; each `.iu-pane` has an `.iu-body` holding one `.iu-panel`. A pane that switches between panels gets `.iu-sheets` above the body (numbered tabs, the open one `.is-on`), and its panels drop the `.iu-head`.

## Rules that make it read right
- **One accent, rationed.** Each control, list or chart accents at most one thing: the selected segment, the current row or bar, a live state word (`TRIGGER`). A panel ends up with a few small red spots; if red reads as a color scheme, cut. Playheads stay white. Never for decoration, hover or headings.
- **Two type voices.** Mono uppercase ~10px for all words; light (300) sans only for numeric readouts, ~3x the label size. Units are tiny dim mono after the number. Small uppercase mono labels are this style's voice here, not a default to avoid.
- **Flat and square.** Radius 0, no shadows, no glows (except accent tint inside a visualization), no gradients outside data, no icons beyond text glyphs (`▾ ▶ ↑`). 1px hairlines for the frame, the rule under the title, the title block and table heads; readouts are separated by space alone.
- **Panels don't scroll.** Size lists and logs to the whole rows that fit.
- **Dense and real.** Fill panels with data a specialist would read: values with units, axis ticks, codes, counts (`39/41`), deltas (`+0.6`). No empty hero areas, no marketing copy, no placeholder lorem.
- **Textures, not fills.** Data is drawn as dither, halftone, scanlines and hairline traces in grays. Build new ones from `viz.js` so they follow the theme.
- **It moves.** Readouts tick, playheads sweep, traces scroll (~30 fps, timed by the clock, not frame counts); skip animation under `prefers-reduced-motion`.
- **Terse copy.** `Trk corr 0.94`, `LOS in 05:12`, `6/6 online · 1 late`. Sentence-free.

## Theming
Everything visual is a token at the top of `instrument.css` (`--bg`, `--ink`, `--dim`, `--faint`, `--line`, `--accent`, fonts, sizes). Override on `.iu` or add a `[data-theme]` block; `phosphor` (green accent), `paper` (light) and `night` (red) are included. Outside the web, port the tokens and anatomy as-is.

## Check
Render it and look at it next to `demo.png`: black dominates, red appears in only a few small spots, every number is light sans with a dim unit, and nothing is rounded or shadowed.