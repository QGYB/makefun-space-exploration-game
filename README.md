# Starlight Cartographer

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/QGYB/makefun-space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/QGYB/makefun-space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Pilot the Kestrel across Outer Indigo. Your four-minute charter calls for a complete nine-site atlas or a haul worth at least 950 credits and 105 TB of data. Every expedition varies site positions and yields from a new seed.

## Fly the Kestrel

Run `node serve.ts` with Node 22.18 or later and open `http://localhost:8080` in a desktop browser.

| Control | Action |
| --- | --- |
| WASD or arrows | Thrust. Release to coast and save fuel. |
| Space | Brake for docking. |
| Click chart | Plot a course. Clicking a site also boosts the scan if you're in range. |
| E or Pulse scan | Accelerate a nearby survey. It also completes passively if you stay in range. |
| P or Esc | Pause or resume. |
| Enter | Launch, resume, or restart. |

Slow below 23 au/s within 25 au of a surveyed body's edge to dock and recover cargo. The navigation panel shows the selected site's distance from its edge.

## Why this line works

A pass through scan range earns data and a chart mark. Docking takes a slower approach, but you leave with ore and data worth more credits. Tern Relay and Hush Spindle make good refuelling stops on the way out. Vesper Fold pays off early by cutting thrust burn by 35% for the rest of the run. The outer moons are rich enough to finish a charter, and their ion fields make lingering expensive.

The chart shows the whole sector so you can plan the next leg while you coast. The log records scans and dockings in flight, and a pulse and chime tell you when a survey completes. Planet surfaces, the ship, and the starfield are drawn in Canvas. Discovery tones use WebAudio oscillators.

The four queries in `shots.json` replay fixed-seed flights through the same simulation as live play.
