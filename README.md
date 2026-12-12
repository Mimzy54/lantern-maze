# Lantern Maze

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/Mimzy54/lantern-maze/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/Mimzy54/lantern-maze/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

A maze you cross by lantern light. The board is mostly dark: only a few
steps around you are lit, walked ground stays faintly remembered, and a
corner map fills in cell by cell as you explore. Gather the three fireflies
hidden in side passages to unlock the gate, then walk out through it.

![Lantern Maze mid-run: lit maze, fireflies, locked gate and corner map](screenshots/1-play.jpg)

## Playing

- Move with the arrow keys or WASD, by swiping, or with the on-screen pad.
- The gate stays locked (red) until every firefly is collected, then turns
  green and lets you leave.
- Each run is timed and move-counted in the HUD. Stars compare your route
  with par — a real firefly tour of that maze, padded by fifteen percent.
- Peeking at the whole map (M) lights the board briefly and costs three
  seconds. Pause with P, restart with R.
- Five tuned levels grow from 13×13 to 21×21; after that, endless mazes
  keep deepening to 31×31. Best times are kept per level in the browser.

## How a maze is grown

Generation carves a spanning tree through the grid with an iterative
depth-first walk, then opens a few extra passages so shortcuts exist. The
gate sits at the cell farthest by walking distance from the entrance, and
fireflies prefer dead ends, spread apart. Everything comes from a seeded
generator, so a seed always grows the same maze — levels can be replayed
and screenshots reproduced exactly (`?shot=play&seed=7`).

## Running it

Serve the folder and open the page, or open `game/index.html` directly:

```sh
node serve.ts   # http://localhost:8080
```

There is no build step and no network request: plain HTML, CSS and ES
modules, canvas drawing, and WebAudio tones synthesized on the fly.

## Files

- `game/index.html` — page, HUD, start/win/pause screens
- `game/src/maze.js` — generation, distances, gate/firefly placement, par
- `game/src/render.js` — walls, lantern darkness, fireflies, gate, corner map
- `game/src/main.js` — run state, input, clock, scoring, screenshot poses
- `game/src/audio.js` — synthesized sound effects
- `game/src/random.js` — seeded generator
- `main.ts` — entry program that hands `game/` and `screenshots/` in with a
  judge dossier built by `vendor/makefun-game.ts`
- `screenshots/` — play, start, win and a deeper maze

| Start | Win |
| --- | --- |
| ![Start screen](screenshots/2-start.jpg) | ![Win screen](screenshots/3-win.jpg) |

MIT licensed. Built for make.fun's "Make the best maze game" round.
