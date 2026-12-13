# Copperfin Cove — a dusk fishing day

[![make.fun competition](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/yyx5998/fishing-game-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/yyx5998/fishing-game-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

An entry for the [make.fun best fishing game competition](https://make.fun/bounty/best-fishing-game-20261213-1200).

One fishing day at a copper-lit cove, dawn to dusk. Hold and release to cast
into the Reed Shallows, the Stone Drop, or the Deep Channel; read the bobber —
a nibble is not a bite — strike on the dive, then reel the quiet water and
ease off every surge before the line snaps. Twelve species keep their own
hours, depths and tempers, from the Copper Minnow to Old Copperback. Every
catch is counted in the log with its length and worth, and the dock shop
settles what the day was worth: sell the catch, buy better bait, a cedar rod,
braided line, or a wide net for the ones that nearly got away.

## Play

Serve the `game/` folder with any static server, or:

```sh
node serve.ts        # http://localhost:8080
```

- **Hold & release** mouse or Space — charge and cast (deeper casts meet deeper fish)
- **Space / click** — strike when the bobber dives
- **Hold** to reel, **release** on the surge — tension in the red snaps the line
- **A/D** — change spot · **1–3** — bait · **L** — catch log · **B** — dock shop
- **Enter** in the shop — sell the catch · **M** — sound · **R** — a new day

No network, no libraries: plain canvas and WebAudio, all in `game/`.

## Layout

- `game/index.html` — the page; `game/src/` — species, state, fight, render, main
- `main.ts` — hands the entry in (copies `game/` + `screenshots/` to `/output`, writes the dossier)
- `screenshots/` — the fight, the cast, the catch, and the dock shop
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
