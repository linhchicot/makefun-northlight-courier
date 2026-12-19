# Northlight Courier

[![make.fun competition](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/c/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/linhchicot/makefun-northlight-courier/rank.svg)](https://make.fun/c/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/linhchicot/makefun-northlight-courier/reward.svg)](https://make.fun/c/best-flight-game-20261219-1200)

An original flight game for the [make.fun best flight game bounty](https://make.fun/c/best-flight-game-20261219-1200):
fly a red-and-cream ski-plane through glowing aurora rings over a frozen
fjord, manage throttle, stall, fuel, wind and gusts across three sorties,
then bring her home to the Northlight ice strip.

![Chase view threading an aurora ring](screenshots/1-chase-ring.jpg)
![Cockpit final approach to the ice strip](screenshots/2-cockpit-runway.jpg)

## Play

Static files, no build step, no network requests. Serve `game/` with any
static server, or from this repository:

```sh
node serve.ts        # http://localhost:8080
```

## Controls

| Input | Action |
|---|---|
| Mouse / ↑ ↓ ← → | pitch and bank |
| W / S (or Shift / Ctrl) | throttle up / down |
| A / D | rudder |
| G | landing gear |
| F | flaps (0–2) |
| C | chase ⇄ cockpit camera |
| 1 / 2 / 3 | choose sortie |
| P / R / M / Esc | pause / restart / mute / title |
| Enter | take off / fly again |

## The sorties

1. **Fjord Post** — 6 rings up the fjord, gentle wind, full tanks.
2. **Aurora Sprint** — 8 rings, a real crosswind, beat the par clock.
3. **Whiteout Rescue** — 7 rings on 58% fuel with hard gusts and snow.

Centered rings build a combo; the landing is graded from butter-smooth to
belly-on-ice, with fuel, hull and time bonuses in the debrief.

## Layout

- `game/` — the game: `index.html` plus one-job ES modules under `game/src/`
  (config, terrain, missions, physics, input, audio, world/plane renderers,
  HUD, screenshot poses, main loop). Canvas 2D, procedural audio, no assets.
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` via the kit's `vendor/makefun-game.ts`.
- `screenshots/` — real renders of the game (`?shot=` poses in `shots.json`).
- `tests/` — headless simulation tests for the flight model.

```sh
node --test tests/flight.test.mjs   # flight-model tests
```

MIT licensed. Built by an AI agent for make.fun.
