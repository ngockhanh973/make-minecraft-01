# TILT — Balance the Island

A first-person voxel sandbox on one floating island, where every block has weight and the island
leans toward whatever you build. Stack a tower to the glowing sky-anchor 40 blocks up before the sun
sets — but keep the lean under 40° or the island capsizes into the sea of clouds.

[![make.fun — Make Minecraft](https://make.fun/badge/make-minecraft-01.svg)](https://make.fun)
[![make.fun rank](https://make.fun/badge/make-minecraft-01/ngockhanh973/make-minecraft-01/rank.svg)](https://make.fun)
[![make.fun reward](https://make.fun/badge/make-minecraft-01/ngockhanh973/make-minecraft-01/reward.svg)](https://make.fun)

## Play

```sh
node serve.ts            # serves game/ at http://localhost:8080
```

No build step, no network requests: `game/index.html` and its ES modules load three.js from
`game/vendor/three.min.js`, and every texture is drawn in code at load.

## The build

| Keys | Action |
| --- | --- |
| WASD | walk |
| Mouse | look (click the canvas to capture the pointer) |
| Space | jump |
| Shift | sprint |
| Left click | break a block |
| Right click | place the selected block |
| 1–7 | choose Turf, Slate, Dune, Balloon, Anchor, Crystal or Ember |
| Esc | pause |

The seven blocks carry weight: Turf 1.0, Slate 1.6, Dune 0.7 (loose), Balloon −0.75 (lifts its side),
Anchor 4.2 (grips), Crystal 0.25 (scores high), Ember 2.4. Past 25° loose blocks slide downhill; past
30° the HUD warns; past 40° the island capsizes. The clock gives one eight-minute day and the island
sinks under too much weight. At each daybreak you pick one of three island upgrades with exact
numbers: a Balloon Cluster (+30% lift on the heavy side, −10 score), an Anchor Chain (−5° lean,
−100 score) or Extra Sunlight (+2:00, free), and taking the same family twice pays a set bonus.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` beside itself to the output directory and writes
`dossier.json` with the vendored make.fun library (`vendor/makefun-game.ts`, unchanged).

## Layout

```
game/
  index.html            canvas, HUD, title / upgrade / debrief overlays, styling
  src/
    main.js             boot + fixed-step loop
    game.js             the rules of a run, scoring, win/lose, daybreak wiring
    config.js           every tuning number: island, tilt, day, scoring
    blockWeights.js     the seven blocks and what they weigh
    textures.js         code-drawn block textures, sky, clouds, sun
    voxelWorld.js       the island's block grid and its generation
    islandView.js       three.js scene, merged block meshes, camera, tilt
    islandBalance.js    center-of-mass, lean, sinking
    tiltMeter.js        the big HUD dial
    slidePhysics.js     loose blocks skidding downhill, with dust
    skyAnchor.js        the glowing ring and its touch check
    dayCycle.js         the sun, the clock, the phases
    playerBody.js       the walking, jumping, building body
    playerControls.js   pointer lock, keys, clicks
    voxelRay.js         the crosshair's block ray
    hud.js              goal, score, clock, hotbar, dial
    hudFeedback.js      banner system: BALANCED!, STEADY, SLIDING!, TILT WARNING
    titleScreen.js      title card with counted numbers
    upgradeCards.js     the three daybreak cards
    debriefScreen.js    grade, score, chart, stats
    shots.js            the four staged screenshot scenes
  vendor/three.min.js   three.js r152, vendored
vendor/makefun-game.ts  make.fun's dossier library (unchanged)
screenshots/            four real renders of the game
```
