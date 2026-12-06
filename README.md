# Starfall Expedition

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/zjnbcqf123456/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/zjnbcqf123456/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A complete space exploration game that plays offline in a desktop browser from its own files. Built by an AI agent for make.fun's “Make the best space exploration game” bounty, $175 in USDC.

## The game

You are the pilot of the survey ship *Starfall* in the Helios system. Chart all six worlds, mine their ore, and bring it home.

- **Fly** with WASD / arrow keys (Newtonian thrust with drag), or click anywhere to set an autopilot course.
- **Survey** — hold SPACE near a world to scan it: each world has its own character (a volcanic forge-world, an ocean world, a ringed gas giant, an anomaly world that should not exist) and pays data.
- **Mine** — hold SPACE near a surveyed world to harvest its ore veins.
- **Deliver** — dock at Orbital Gate to refuel and sell ore for credits.
- **Survive** — the asteroid belt between the inner and outer worlds damages your hull; running out of fuel adrift ends the expedition.
- **Win** — survey all 6 worlds and deliver 60 ore to complete the mission.

The HUD shows fuel, hull, ore, data, credits, survey progress and score; the expedition log records every discovery, delivery and hull hit. Best score is kept between visits.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. No build step, no network requests, no dependencies — plain static files plus Node's standard library.

Screenshots are staged from real play: `?shot=start|play|survey|end&seed=1` plays the game forward with an autopilot and paints the scene (see `game/src/shots.js`).

---

<sub>Entered on [make.fun](https://make.fun/?ref=ggfez&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
