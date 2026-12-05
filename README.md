[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/QGYB/makefun-space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/QGYB/makefun-space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# The Quiet Register

Pilot a salvage survey through nine abandoned sites and uncover what the Listening Fold was built to hear. Recover six fragments to tune the Fold. Chart all nine sites and resolve the Fold before the survey window closes.

Run `node serve.ts` with Node 22.18 or newer and open `http://localhost:8080`. Press Enter to launch. Click a site or waypoint to plot a course and engage cruise. Use W to thrust, A/D to turn, Space to brake, C to toggle cruise and E to dock or scan. Press P to pause, R to restart and M to toggle sound. Browse older fragments with the bracket keys or scroll over the log.

## Why this line works

The shortest line through the sector crosses radiation, gravity and debris. A longer route can protect the hull and lead to a fuel cache. Each recovered fragment points toward another site and stays in the log, so the story can guide the next flight instead of waiting for the finish.

The manifest keeps all nine sites visible. The two service stations supply large caches on the first scan and can trade salvage credits for fuel and patch the hull on return visits.

In the headless simulation, the Fold turned away the ship after one fragment. The pilot then crossed the radiation field, recovered six fragments and resolved the Fold before charting the last three sites. The survey finished with all nine fragments in 44.98 seconds, with 14.72% fuel and 89.87% hull remaining. The detour cut into the reserve even with both service caches. A separate Chromium run using keyboard and mouse charted all nine sites and tuned the Fold in 38.11 seconds.

## Hand-in

Run `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` to assemble the static game, staged JPEGs and dossier.
