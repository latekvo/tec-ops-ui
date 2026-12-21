// Artboards on the canvas: [slug, width, height, title, theme pinned for this tile (optional)].
// Read by index.html, present.html and the tools/ scripts.
var GROUPS = [
  ["Workstations", "1440 × 900", [
    ["uav-workstation", 1440, 900, "UAV control station"],
    ["ground-station", 1440, 900, "Ground station"],
    ["market-terminal", 1440, 900, "Market terminal"],
    ["agent-console", 1440, 900, "Agent swarm console"],
    ["icu-monitor", 1440, 900, "ICU monitor"],
    ["radio-telescope", 1440, 900, "Radio telescope"],
    ["rail-dispatch", 1440, 900, "Rail dispatch"],
  ]],
  ["Tools", "1194 × 834", [
    ["weather-sounding", 1194, 834, "Weather sounding"],
    ["seismic-network", 1194, 834, "Seismic network"],
    ["log-explorer", 1194, 834, "Log explorer"],
    ["settings", 1194, 834, "Preferences & forms"],
    ["sdr-bench", 1194, 834, "SDR bench"],
  ]],
  ["Pocket", "phone 390 × 844 · watch 198 × 242 · widgets", [
    ["transit-board", 390, 844, "Departures"],
    ["run-tracker", 390, 844, "Run tracker"],
    ["sleep-health", 390, 844, "Sleep & heart"],
    ["watch-chrono", 198, 242, "Chrono"],
    ["watch-vitals", 198, 242, "Vitals"],
    ["widget-s", 170, 170, "Widget S"],
    ["widget-m", 364, 170, "Widget M"],
    ["widget-l", 364, 382, "Widget L"],
  ]],
  ["Themes", "same designs, other tokens", [
    ["icu-monitor", 1440, 900, "ICU monitor · paper", "paper"],
    ["market-terminal", 1440, 900, "Market terminal · phosphor", "phosphor"],
    ["transit-board", 390, 844, "Departures · paper", "paper"],
    ["weather-sounding", 1194, 834, "Weather · paper", "paper"],
    ["uav-workstation", 1440, 900, "UAV control station · night", "night"],
    ["watch-chrono", 198, 242, "Chrono · night", "night"],
  ]],
];
