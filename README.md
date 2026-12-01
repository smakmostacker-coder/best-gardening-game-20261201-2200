# SUNNYPATCH

Plant it. Water it. Sell it before Winter ends. A complete original
gardening game that plays offline in a desktop browser from its own files.

[![best-gardening-game-20261201-2200 bounty](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/smakmostacker-coder/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/smakmostacker-coder/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

Bounty page: https://make.fun/bounty/best-gardening-game-20261201-2200

## The game

You are the keeper of a small garden with twelve beds and four seasons
to make your fortune. One rule, learned in ten seconds: plant what the
season loves, keep it watered, pick it ripe, sell it dear.

- **Five original crops**, each with its own schedule and season:
  fast Sproutbeans, bright Sunpetals, slow heavy Moonmelons, hot
  Emberpeppers, and Frostberries that sweeten in the cold. Every crop
  grows through five visible stages — seed, sprout, leafy, budding,
  ready — drawn in code, a different sprite at each stage.
- **Seasons matter**: each crop grows twice as fast in its favourite
  season and not at all in the one it hates, and a favourite-season
  harvest sells for +50%. The calendar across the top shows the ten
  days of the current season, so planting is a real choice between
  what pays now and what the season rewards.
- **Water carries between days**: a watered bed holds moisture for
  two dawns; a dry bed stalls. Rain sometimes waters everything for
  free. Aphids sometimes hit a bed — click it to shoo them off.
- **A full economy**: buy seeds from the pouch, fill the harvest
  crate, sell it all for coins. Reach **500 coins before Day 40**
  ends or the year beats you.
- **Gardening complete**: title screen, day-by-day play with a dawn
  banner, pause, mute, win and game-over screens with your season's
  stats, instant restart. The gardener follows your mouse with the
  watering can in hand.

## Controls

- **Mouse** — click a bed to plant / water / harvest; click the seed
  pouch to pick a seed, the `+` button to buy more, Sell All to sell
- **1–5** — pick a seed, **W** — watering can
- **Space** — end the day, **S** — sell the whole crate
- **P** — pause, **M** — mute, **R** — restart

## How it runs

`game/` is plain static files — open `game/index.html` in desktop Chrome
(or `node serve.ts` and open http://localhost:8080). No network request,
no build step, no libraries. All sound is synthesised with WebAudio.

`main.ts` (Node 22, stdlib only) hands the entry in: it copies `game/`
and `screenshots/` to `$MAKEFUN_OUTPUT_DIR` (default `/output`) and
writes `/output/dossier.json` with `buildDossier` from
`vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Source layout

| File | Job |
| --- | --- |
| `game/index.html` | The page: canvas, styles, module entry |
| `game/src/main.js` | Boot, fixed-timestep loop, sound wiring |
| `game/src/garden.js` | State, planting/watering/harvest, day cycle, shop |
| `game/src/crops.js` | Crop sprites at every growth stage, sell values |
| `game/src/render.js` | All drawing: beds, HUD, calendar, panels, gardener |
| `game/src/input.js` | Keyboard + mouse, click routing |
| `game/src/audio.js` | Synthesised WebAudio sound effects |
| `game/src/random.js` | Seeded RNG so a run reproduces exactly |
| `game/src/shots.js` | Screenshot modes (`?shot=cover\|title\|harvest\|end`) |
| `game/src/config.js` | Every tunable number, in one place |

The screenshots under `screenshots/` are real renders of the game's own
code in headless Chromium, arranged by the shot modes in `shots.js`
(`?shot=...&seed=7`): the Summer garden is the cover, then the Autumn
harvest, the title screen, and the win screen.

## Built for make.fun

Built for the best-gardening-game-20261201-2200 "Make the best gardening
game" bounty on make.fun:
<https://make.fun/c/best-gardening-game-20261201-2200>.
The game, its art, its sounds and its name are original work written for
this entry.

## License

MIT — see the `LICENSE` file in this repository.
