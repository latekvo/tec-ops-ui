# tec-ops-ui

A dense black instrument-panel UI style: hairlines, small uppercase mono labels, large light numerals, dithered grayscale data, and one red accent for whatever is active, current or alarming.

| Path | |
|---|---|
| `skill/` | The `instrument-ui` agent skill: the rules (`SKILL.md`), the CSS kit (`instrument.css`), canvas primitives (`viz.js`) and a demo |
| `gallery/` | 20 designs on a pan/zoom canvas: open `gallery/index.html` (works from disk) |
| `gifs/` | 50 fps recordings of every artboard |
| `tools/capture.mjs` | Re-records the GIFs: `cd tools && npm install && node capture.mjs [slug ...]` (needs Chrome and ffmpeg) |
| `tools/present.mjs` | Records `gallery/present.html`, a camera tour of every design, as `presentation.mp4` |

**Use it:** copy `skill/` to `~/.config/opencode/skills/instrument-ui/` (or `~/.claude/skills/instrument-ui/`) and ask for this look. In a project, copy `instrument.css` and `viz.js` and put `class="iu"` on the root; every color, font and size is a token you can override.

## Workstations

![UAV control station](gifs/uav-workstation.gif)
![Satellite ground station](gifs/ground-station.gif)
![Market terminal](gifs/market-terminal.gif)
![Agent swarm console](gifs/agent-console.gif)
![ICU monitor](gifs/icu-monitor.gif)
![Radio telescope](gifs/radio-telescope.gif)
![Rail dispatch](gifs/rail-dispatch.gif)

## Tools

![Weather sounding](gifs/weather-sounding.gif)
![Seismic network](gifs/seismic-network.gif)
![Log explorer](gifs/log-explorer.gif)
![Preferences and forms](gifs/settings.gif)
![SDR bench](gifs/sdr-bench.gif)

## Pocket

<p>
<img src="gifs/transit-board.gif" width="24%" alt="Departures">
<img src="gifs/run-tracker.gif" width="24%" alt="Run tracker">
<img src="gifs/sleep-health.gif" width="24%" alt="Sleep and heart">
</p>
<p>
<img src="gifs/watch-chrono.gif" alt="Chrono watch face">
<img src="gifs/watch-vitals.gif" alt="Vitals watch face">
<img src="gifs/widget-s.gif" alt="Small widget">
<img src="gifs/widget-m.gif" alt="Medium widget">
<img src="gifs/widget-l.gif" alt="Large widget">
</p>

## Themes

Same designs, other tokens.

![ICU monitor, paper](gifs/icu-monitor-paper.gif)
![Market terminal, phosphor](gifs/market-terminal-phosphor.gif)
![Weather, paper](gifs/weather-sounding-paper.gif)
![UAV control station, night](gifs/uav-workstation-night.gif)
<img src="gifs/transit-board-paper.gif" width="24%" alt="Departures, paper">
<img src="gifs/watch-chrono-night.gif" alt="Chrono, night">

## License

MIT. The bundled fonts, Inter and JetBrains Mono, are under the SIL Open Font License (`gallery/kit/fonts/*-OFL.txt`).
