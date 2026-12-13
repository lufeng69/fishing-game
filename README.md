# LANTERN COVE

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/lufeng69/fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/lufeng69/fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A whole day of fishing from the old pier at Lantern Cove, built for the make.fun "Make the best fishing game" bounty. Charge the cast and throw for the deep channel, watch a shadow circle your bobber through the nibbles, strike on the **!**, then work the tension bar while an Ember Salmon leaps against the sunset. Twelve species keep their own hours — Glass Trout in the dawn fog, Storm Eels when the sky growls, the Abyss Lanternfish carrying its own lamp up from the black water after dark. Every catch pays coins; spend them on a better rod, stronger line and luckier bait, fill the species codex, and be off the pier by 22:00 when the lanterns take over.

Play it: serve `game/` with any static server and open `game/index.html` in a desktop browser. Keyboard and mouse, fully offline, no install. All art is painted in code on canvas and every sound — cast whoosh, splash, bite plip, straining reel clicks, harbour gulls — is synthesized with WebAudio.

## Run it

```sh
node main.ts            # stage the submission bundle (game/ + screenshots/ + dossier.json) and exit
node main.ts --serve    # stage, then serve the staged game locally on port 8080
```

## How to play

- **Cast** — hold **SPACE** or the mouse to charge the power meter, release to throw. **↑↓** (or mouse height) aims. A longer cast reaches deeper water, and deeper water holds rarer, stronger fish. Wind pushes casts farther.
- **Bite** — a fish shadow circles the bobber and nibbles first. Striking at a nibble usually scares it off; hit **SPACE** / click the instant the **!** appears. Too late and it slips away.
- **Fight** — hold to reel, release to give line. Fish rest, run, dive and leap; runs spike the tension, and a bar pinned in the red snaps the line. Reeling with tension in the green zone lands fish fastest. Watch the distance meter bring it to the pier.
- **Log & shop (L)** — every catch is sold on the spot and logged with species, weight and time. Buy tackle in three tracks (rod: cast distance and hook window; line: tension tolerance; bait: bite speed and rare-fish luck), four tiers each, and track the twelve-species codex with personal bests.
- **The day** — dawn 06:00 to close at 22:00, with a living sky: sunrise glitter, noon blue, sunset fire, lantern-lit night, and turning weather (clear, rain, fog, wind) that changes which fish bite. The day ends with a summary; **ENTER** starts the next day with your coins, tackle and codex intact.
- **Keys** — **H** help, **P** pause, **M** mute, **R** restart the day, **L** log & shop.

## What's inside

- `game/` — the playable game: `index.html` plus ES modules under `game/src/` (species codex and tackle, scene geometry and day palette, game logic, canvas rendering, synthesized WebAudio, screenshot staging). Zero network requests, zero image or audio files.
- `screenshots/` — four real renders of the game: a sunset leap on a taut line (the cover), a dawn cast with a shadow circling the bobber, a Lantern Koi catch card, and the night-time codex and tackle shop.
- `main.ts` — the hand-in program: it stages `game/` and `screenshots/` and writes `dossier.json` with the make.fun library.
