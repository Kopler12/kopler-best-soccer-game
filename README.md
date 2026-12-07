[![make.fun bounty](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Kopler12/kopler-best-soccer-game/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Kopler12/kopler-best-soccer-game/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

# Turbo Turf Cup

An original five-a-side arcade soccer game that plays offline in a desktop
browser from its own static files. The Crimson Comets (you) take on the
Azure Waves over a full ninety-minute match — the stadium clock runs the
whole game in about two and a half minutes of real time, and when it runs
out, the match ends and the cup is decided.

## Play it

Serve the `game/` folder with any static file server and open it in a
desktop browser — or, with Node 22 installed, run the bundled dev server:

```
node serve.ts          # then open http://localhost:8080
```

No build step, no network requests: every script the page loads lives
under `game/`.

## Controls

- **Move** — WASD or arrow keys (or click a spot to run there)
- **Sprint** — hold Shift; sprinting drains the stamina sliver under your
  player, and an empty tank makes him slow until he recovers
- **Pass** — X or K, played ahead of the best-placed teammate
- **Shoot** — hold Space (or J) to charge, release to fire; the longer the
  charge, the harder and higher the shot climbs
- **Mouse** — click with the ball to shoot at the pointer

## The game

- Two teams of five — goalkeeper, two defenders, a midfielder and a
  forward — on a striped pitch with full markings, two netted goals, a
  scoreboard and a running clock.
- Team AI with real shape: the nearest man presses the ball, the next
  covers goal-side, formations slide toward the play, forwards make runs
  beyond the ball, and a carrier who is closed down looks for a pass
  instead of running into trouble.
- Shots rise off the grass and drop; goalkeepers track the ball across
  their mouth, step out at close range, claim loose balls and parry shots
  wide. Tackles poke the ball loose rather than stealing it clean.
- Goals bring confetti, a bouncing crowd and a synthesised cheer; every
  sound is made with WebAudio in `game/src/sound.js`, so there are no
  audio files to load.
- After a goal the conceding team restarts from the centre spot. At
  ninety minutes the whistle goes three times and the full-time result
  stays on screen until you play again.

## Layout

- `main.ts` — the hand-in program (Node 22): copies `game/` and
  `screenshots/` to the output directory and writes `dossier.json` with
  the vendored library.
- `vendor/makefun-game.ts` — the make.fun dossier library, copied from
  the competition kit unchanged.
- `game/index.html` — the page; everything else is a module under
  `game/src/`, one job each: `config.js` (the ground, teams and rules),
  `input.js`, `sound.js`, `ball.js`, `player.js`, `team-ai.js` (pressing,
  passing, shooting, keeping), `match.js` (clock, score, phases),
  `render.js` (pitch, crowd, scoreboard, banners) and `scenes.js` (the
  fixed scenes the screenshots were posed with, via `?shot=`).
- `screenshots/` — four renders of the game itself, taken in a browser:
  open play (the cover), a goal celebration, the kickoff screen and the
  full-time screen.

## License

MIT — see `LICENSE`.
