
# Veyra Exchange

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/QGYB/makefun-space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/QGYB/makefun-space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Pilot the freighter *Marrow* between eight seeded markets. Buy and sell four cargo commodities, top up the propellant tank, and close a 2,800-credit profit charter before the five-minute clock expires. Survey signals reveal price shocks and chart a hidden exchange.

## Run locally

Run `node serve.ts` with Node 22.18 or later and open `http://localhost:8081` in a desktop browser. The game uses local JavaScript modules, canvas art and oscillator audio.

## Controls

- **WASD / arrows** thrust. **Space** brakes.
- **Click a market** to inspect its prices and plot a course. **R** or the cruise button engages the flight computer. Manual thrust or braking cancels cruise.
- **E** docks at a nearby berth or scans a nearby signal at low speed. **Click an uncharted signal** to cruise there and scan it.
- **Buy / Sell** on the board, or **1–5** to select a commodity and **B / V** to trade. Hold **Shift** for a lot of up to five. Select the current berth to trade there.
- **P** pauses or resumes. **Enter** launches or restarts.

## Why this line works

A quote is an invitation to fly. Compare a seller’s ask against another port’s bid, account for fuel, then decide how much of the hold to commit to the route. Scans can change the destination while you already have stock aboard. The ledger records the new bid and the board reflects it immediately.

Coldwater’s ice is cheap, but the long haul to Ember Drift draws down the tank. A nearby short hop can save fuel while you wait for a more favorable bid. Fuel purchases reduce charter profit, and every cargo sale settles against the actual cost of the goods aboard.

Canvas renders the sector and the Marrow in flight. The adjacent exchange board keeps quotes, available cargo and the best outbound spread in view throughout the charter.
