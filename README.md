# Lantern Maze

A procedurally generated maze game for the browser. Your lantern lights only a
few steps around you: gather every firefly to unlock the gate, then escape.

![Lantern Maze gameplay](screenshots/1-play.jpg)

## How to play

- **Move:** arrow keys or WASD, swipe on touch screens, or the on-screen pad.
- **Goal:** collect all 3 fireflies — the gate turns green when it unlocks — then step through it.
- **Levels:** five tuned levels (13×13 up to 21×21), then endless deeper mazes up to 31×31.
- **Score:** finish with fewer moves for more stars. Par is a best-route tour of the fireflies plus 15%.
- **Peek map (M):** reveals the whole maze for a moment, but costs 3 seconds.
- **Pause (P), Restart (R):** pause anytime; restart grows a fresh maze for the level.
- Best times are kept per level in your browser.

Every maze is grown from a seed with a recursive-backtracker generator plus a
few loop openings, so no two runs are alike — but the same seed always grows
the same maze.

## Run it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts   # then open http://localhost:8080
```

No build step, no network requests, no dependencies. Sound is synthesized
with WebAudio; everything is drawn on a canvas.

## Layout

- `game/index.html` — page, HUD and screens
- `game/src/maze.js` — seeded generation, distances, level builder
- `game/src/render.js` — canvas rendering and the lantern darkness
- `game/src/main.js` — game state, input, timer, scoring, screenshot staging
- `game/src/audio.js` — synthesized sound effects
- `game/src/random.js` — deterministic RNG
- `main.ts` — make.fun entry program: copies `game/` and `screenshots/` to
  `/output` and writes the judge dossier with `vendor/makefun-game.ts`
- `screenshots/` — start, play and win screens (`?shot=start|play|end&seed=N`)

## Screenshots

| Start | Win |
| --- | --- |
| ![Start screen](screenshots/2-start.jpg) | ![Win screen](screenshots/3-win.jpg) |

MIT licensed. Built for make.fun's maze game round.
