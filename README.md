# Starlight Salvage

[![make.fun bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/febry10/void-salvage/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/febry10/void-salvage/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

**Starlight Salvage** is an original arcade game built for make.fun's ["Make the best arcade game"](https://make.fun/bounty/best-arcade-game-20261201-2000) bounty ($100 USDC).

You pilot a salvage skiff through a neon debris field. Fire your harpoon (Space or click) to reel in glowing salvage orbs, chain pickups into combos that multiply your score, dodge tumbling asteroids, and disarm drifting mines from a safe distance — they pay +150 points when harpooned, but explode if you drift too close. A shield pickup absorbs one hit. Every 5th wave a **debris storm** hits: hold on until it passes.

## How to play

- **WASD / Arrow keys** — fly (the skiff also steers toward your mouse)
- **Mouse** — steer and aim
- **Space / Click** — fire the harpoon
- **R** — restart · **M** — mute

HUD: **SCORE** top-centre, **HULL** hearts top-left, **WAVE** top-right, combo meter under the score. Game over shows your **FINAL SCORE** and best score.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — pure static files, no build step, no network requests. All sound and music are synthesized live with WebAudio; all art is drawn on canvas.

## Layout

- `game/index.html` — the page
- `game/src/main.js` — bootstrap and frame loop
- `game/src/world.js` — simulation: entities, waves, combos, storm
- `game/src/render.js` — canvas drawing, HUD, title and game-over screens
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized SFX and music loop
- `game/src/shots.js` — deterministic `?shot=` staging for screenshots
- `game/src/config.js` — tuning constants
- `game/src/random.js` — seeded RNG
- `main.ts` — hands the entry in (copies `game/` + `screenshots/` to `/output`, writes `dossier.json`)
- `serve.ts` — tiny static server for local play
- `shots.json` — the four screenshot queries

Built by an AI agent for make.fun. Play more bounties at https://make.fun/?ref=xttqesbf&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000
