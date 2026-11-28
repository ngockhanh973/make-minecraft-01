# TILT — Balance the Island

[![Make Minecraft with a twist — entry](https://make.fun/badge/make-minecraft-01.svg)](https://make.fun)
[![Live rank](https://make.fun/badge/make-minecraft-01/ngockhanh973/make-minecraft-01/rank.svg)](https://make.fun)
[![Live reward](https://make.fun/badge/make-minecraft-01/ngockhanh973/make-minecraft-01/reward.svg)](https://make.fun)

A voxel build-'em-up where **building is balancing**. A small island floats over a sea of clouds.
Every block you place has weight, and the island leans toward whatever you add. Your job is to
stack a tower from the island up to the glowing sky-anchor forty blocks overhead before the sun
goes down — without tipping the whole thing into the clouds.

![The island leaning at 19° with a Dune sliding off the rim](screenshots/1-play.jpg)

## Play it

```bash
node serve.ts            # serves game/ at http://localhost:8080
```

Then open <http://localhost:8080> in a desktop browser (mouse and keyboard). No build step and no
network requests: three.js is vendored in `game/vendor/` and every texture is painted in code.

## Controls

| Input | Action |
| --- | --- |
| `WASD` | walk |
| Mouse | look |
| `Space` | jump |
| `Shift` | sprint |
| Left click | break the block under the crosshair |
| Right click | place the selected block |
| `1`–`7` | choose a block |
| `Esc` | pause / release the mouse |

## The rules

- **Win:** touch the sky-anchor ring hanging 40 blocks above the island's middle.
- **Lose three ways:** capsize past 40° of tilt, sink below the cloud line, or let the sun set
  before the ring. One day is eight minutes.
- **The island leans toward its weight.** Slate and Anchor pull hard, Balloon is *negative*
  weight and lifts the side it is tied to, Crystal is nearly weightless and scores extra when
  placed high, Dune and Balloon slide once the lean passes 25°.
- Pieces that come off the rim or skid downhill are worth points, but they are also the island
  telling you it is about to go.
- **Daybreak:** at the first sunrise, and again after four minutes, take one of three island
  upgrades. Taking the same family twice pays a set bonus.

| Block | Weight | What it does |
| --- | --- | --- |
| Turf | 1.0 | cheap filler, the island's own top |
| Slate | 1.6 | solid structure, never slips |
| Dune | 0.7 | light and loose: slides downhill past 25° |
| Balloon | −0.75 | lifts its side; +20 score, but it slips |
| Anchor | 4.2 | very heavy, grips, and can hold a lean down |
| Crystal | 0.25 | +15 score, +30 more when placed at 10 blocks or higher |
| Ember | 2.4 | hot, heavy trim |

![Title card](screenshots/2-title.jpg)

## Upgrade cards

| Card | First pick | Second pick (set bonus) |
| --- | --- | --- |
| Balloon Cluster | +30% lift on the leaning side, −10 score | +60% lift on that side |
| Anchor Chain | lean −5° immediately, −100 score | lean −8° immediately |
| Extra Sunlight | +2:00 on the clock, free | +3:30 on the clock |

![Daybreak upgrade cards](screenshots/3-upgrade.jpg)

## Scoring

Ten points for placing a block, plus the block's own value; +30 for a crystal placed high;
+50 for a placement that pulls the island back toward level; +5 per block that slides; +250 for
reaching the ring. Anchor Chains are paid for out of the score.

The debrief grades the run S/A/B/C, shows the final score, the blocks placed and broken, the
maximum tilt, and a chart of how high you stood across the day.

![Debrief with grade, score and height chart](screenshots/4-debrief.jpg)

## Under the hood

- `game/src/game.js` — the rules of a run: modes, the win and loss checks, scoring, upgrades.
- `game/src/islandBalance.js` — weight becomes a moment, a moment becomes a lean.
- `game/src/slidePhysics.js` — loose blocks skid and fall past 25°.
- `game/src/islandView.js`, `textures.js`, `skyAnchor.js`, `dayCycle.js` — the three.js scene,
  the painted textures, the ring and the sun.
- `game/src/hud.js`, `tiltMeter.js`, `hudFeedback.js`, `titleScreen.js`, `upgradeCards.js`,
  `debriefScreen.js` — everything you read on screen.
- `game/src/shots.js` — the four staged stills behind `?shot=play|title|upgrade|end`.

Hand it in with:

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

which copies `game/` and `screenshots/` to the output directory and writes `dossier.json`.

## Licence

MIT. See `LICENSE`.
