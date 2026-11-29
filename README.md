# TILT — Balance the Island

[![Make Minecraft with a twist — make-minecraft-01 entry](https://make.fun/badge/make-minecraft-01.svg)](https://make.fun)
[![Live rank in make-minecraft-01](https://make.fun/badge/make-minecraft-01/ngockhanh973/make-minecraft-01/rank.svg)](https://make.fun)
[![Live reward in make-minecraft-01](https://make.fun/badge/make-minecraft-01/ngockhanh973/make-minecraft-01/reward.svg)](https://make.fun)

An entry in make.fun's [Make Minecraft (with a twist!) bounty](https://make.fun/bounty/make-minecraft-01).

A voxel island floats above a sea of clouds, and every block has weight. Put one down and the
whole island leans toward it. Your tower and your counterweight are the same pile of blocks, so
**building is balancing**: climb to the sky-anchor ring forty blocks up and touch it before the
sun goes down, without tipping the island past 40° or sinking it into the clouds.

![The island leaning 25° at golden hour: the gold plumb line dead vertical, a finished 40-block
crystal tower reaching for the sky-anchor, the TILT dial in the red-harbour band, and a Dune
sliding off the heavy rim](screenshots/1-play.jpg)

## Running it

```bash
node serve.ts          # http://localhost:8080
```

Open that address in a desktop browser. Nothing to build, nothing to install for play: three.js
sits in `game/vendor/`, and every texture is painted at runtime on a canvas. The four stills in
`screenshots/` come from the page's own staged scenes, taken with headless Chrome:

```bash
node tools/shoot.mjs   # needs serve.ts running, and Chrome
```

## Controls

| Input | Action |
| --- | --- |
| `WASD` | walk |
| Mouse | look (click the canvas to capture the pointer) |
| `Space` | jump |
| `Shift` | sprint |
| Left click | break the block under the crosshair |
| Right click | place the selected block |
| `1`–`7` | select a block |
| `Esc` | pause |

## The twist: the island is the budget

The island's weight is summed into a moment about its middle, and the lean follows that moment.
A tower built on one side tips the island that way; an Anchor on the other side pulls it back.
Past 25° of lean the loose blocks let go and skid downhill, which is the island warning you that
the next heavy block may be the last.

Three references make the lean readable at a glance, and none of them lean with the island: a gold
plumb laser dropped from the sky-anchor, a glowing orb hanging on the plumb line at the built
load's centre of mass with its live angle, and a ghost level plane at the height the island started
at. The camera rolls half of the island's lean (capped at 20°), so the cloud horizon tips too.

Aim a block and a translucent ghost shows where it lands, with the lean before and after it in
green when it pulls the island back and red when it tips it further. Hold an Anchor or a Balloon
and the label switches to the counterweight promise — `→ 22.3°` for the lean after the placement,
and `COUNTERWEIGHT −42,000 kg → −2.3°` for exactly how much it pulls back. The sign that the island
is about to go is the high side: put weight there.

| Block | Weight | Behaviour |
| --- | --- | --- |
| Turf | 1.0 | the island's own top, cheap filler |
| Slate | 1.6 | structural, never slips |
| Dune | 0.7 | light and loose: skids downhill past 25° |
| Balloon | −0.75 | negative weight: lifts its side, but slips |
| Anchor | 4.2 | very heavy, grips, holds a lean down |
| Crystal | 0.25 | nearly weightless, scores more when placed high |
| Ember | 2.4 | hot, heavy trim |

## Winning and losing

- **Win:** touch the ring hanging 40 blocks above the island's middle.
- **Lose:** capsize past 40° of tilt, sink below the cloud line, or let the sun set. One day of
  daylight lasts eight minutes.
- Height is shown as `n / 40` in the goal plate, so the ring is always the same number away.

## Daybreak upgrades

At sunrise — the start of the run and again after four minutes — the game pauses and deals three
cards. Numbers and costs are printed on the card before you commit:

| Card | First pick | Second pick |
| --- | --- | --- |
| Balloon Cluster | +30% lift on the falling side, −10 score | +60% lift on that side |
| Anchor Chain | takes 5° of lean off now, −100 score | takes 8° off now |
| Extra Sunlight | +2:00 on the clock, free | +3:30 on the clock |

Taking the same family twice pays the set bonus, and the card says so before you pick it.

![The three daybreak cards, with the set bonus showing on the second Balloon Cluster](screenshots/3-upgrade.jpg)

## Scoring and the debrief

Placing a block is 10 points plus the block's value; a Crystal at 10 blocks or higher pays 30
more; a placement that pulls the island back toward level pays 50; every block that slides pays 5;
touching the ring pays 250. Upgrade costs come out of the score.

The debrief grades five parts of the run separately — height reached (`n/40`), biggest tilt, time
left at the end, blocks placed and counterweight moves — and prints a grade beside each one. The
weakest grade sets one concrete "Try next time" line. A tilt-over-time chart plots the lean against
the 40° capsize line. A win adds three stars, the personal best height and fastest win, and a photo
of the island touching the ring; each loss names its cause (capsized, sank, sunset) and explains it
in one line.

![The debrief card: grade A with three stars, the five-row graded breakdown, the tilt-over-time
chart and the photo of the ring touch](screenshots/4-debrief.jpg)

![Title screen with the weight, tilt, ring and sunset rules](screenshots/2-title.jpg)

## Where the code lives

| File | Job |
| --- | --- |
| `game/src/voxelWorld.js` | the block grid: generate, get, set, clear, each |
| `game/src/blockWeights.js` | the seven blocks, their weight, slip, grip and points |
| `game/src/islandBalance.js` | weight → moment → lean → lift altitude |
| `game/src/slidePhysics.js` | loose blocks skidding and falling past 25° |
| `game/src/tiltMeter.js` | the big dial: scale, bands, needle, downhill arrow |
| `game/src/game.js` | one run: modes, win and loss checks, scoring, upgrades |
| `game/src/main.js` | boot, pointer lock, fixed 1/60 s loop |
| `game/src/worldGuides.js` | the plumb laser, the level plane and the CoM orb, all in world space |
| `game/src/tiltPreview.js` | the translucent ghost block and its lean promise |
| `game/src/worldChips.js` | the DOM labels pinned to the orb and the ghost |
| `game/src/shots.js` | the four `?shot=` stills |

Other modules draw the scene (`islandView`, `textures`, `skyAnchor`, `dayCycle`), the body and
input (`playerBody`, `playerControls`, `voxelRay`), or the screens (`hud`, `hudFeedback`,
`titleScreen`, `upgradeCards`, `debriefScreen`). Tuning lives in `game/src/config.js`.

## Hand-in

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Copies `game/` and `screenshots/` to the output directory and writes `dossier.json` there.

## Licence

MIT — see `LICENSE`.
