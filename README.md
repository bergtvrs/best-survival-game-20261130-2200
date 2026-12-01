# EMBERFALL — Survive the Long Night

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/bergtvrs/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/bergtvrs/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

A top-down survival game on a small procedurally generated island. Gather by day,
build before dusk, and survive the wolves when the long night falls.

## How to play

- **Day** — gather wood from trees, stone from rocks, and berries from bushes.
  Walk close and press **E** or click the resource.
- **Dusk** — open the craft menu with **C** (or keys **1 / 2 / 3**): build a
  **campfire** (5 wood + 3 stone), a **shelter** (8 wood + 4 stone), or a
  **spear** (3 wood + 2 stone).
- **Night** — wolves hunt. The campfire is a safe zone: its light keeps wolves
  away and warms you. Hunger drains faster at night; eat berries with **Q**.
- Survive the night to reach the next day. Your score grows with every gather,
  craft, wolf driven off, and day survived.

## Controls

| Key | Action |
| --- | --- |
| WASD / Arrow keys | Move |
| E or click | Gather nearest resource |
| C | Open / close craft menu (1 / 2 / 3 pick a recipe) |
| Space or click | Attack (spear: longer reach, more damage) |
| Q | Eat a berry (+34 Hunger, +6 Health) |
| P / Esc | Pause |

## Screens

Title screen, day play, night survival, craft menu, pause, and game over with
restart — all in plain static files under `game/`, no network requests, no
build step. Serve locally with `node serve.ts` and open http://localhost:8080.

All art, names, and sounds are original, drawn in code for this game.
