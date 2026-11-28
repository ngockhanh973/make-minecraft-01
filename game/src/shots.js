// The four stills behind ?shot=play|title|upgrade|end. Each one resets the real island and then builds
// a scene by hand through the game's own modules, so the same query always paints the same frame:
// a leaning build with a Dune mid-skid, the title card, the daybreak cards and a debrief.
import { ANCHOR, BALLOON, CRYSTAL, DUNE, EMBER, SLATE, TURF } from './blockWeights.js';
import { MODE } from './game.js';

function aimCamera(camera, from, at) {
  camera.position.set(from[0], from[1], from[2]);
  camera.lookAt(at[0], at[1], at[2]);
}

function clearScreens(game) {
  game.screens.title.hide();
  game.screens.upgrade.hide();
  game.screens.debrief.hide();
  game.screens.pause.classList.add('hidden');
}

function playScene(game) {
  const { world, balance, view, slider, run } = game;
  game.reset();
  run.mode = MODE.build;
  clearScreens(game);
  document.getElementById('hud').classList.remove('hidden');
  run.slot = 3;

  // The tower: slate to the top, one anchor in it for mass, a balloon to fight it, crystals up high.
  for (let y = 1; y <= 13; y += 1) world.set(0, y, 0, y >= 11 ? CRYSTAL : SLATE);
  world.set(0, 3, 0, ANCHOR);
  world.set(0, 7, 0, BALLOON);

  // A heavy slate-and-dune pier eastward, which is what makes the whole island lean that way.
  for (let x = 3; x <= 8; x += 1) {
    for (let z = -2; z <= 2; z += 1) {
      world.set(x, 1, z, (x + z) % 3 === 0 ? DUNE : SLATE);
    }
  }
  // A tower top that leans with the island rather than standing plumb.
  world.set(1, 14, 0, CRYSTAL);
  world.set(2, 15, 0, EMBER);
  for (const [x, z] of [[4, 3], [6, -3], [-4, 4]]) world.set(x, 1, z, TURF);

  view.markDirty();
  balance.recompute(0, 0);
  balance.state.angle = Math.sign(balance.state.target || 1) * 19;
  balance.state.peak = 19;
  view.applyTilt(balance.state.angle, balance.state.dirX, balance.state.dirZ, 0);

  // A Dune on the near rim, caught halfway over the edge with a dust trail behind it: the block that
  // let go, in the air against the cloud sea, is the twist in one picture.
  world.set(5, 1, 6, DUNE);
  world.set(6, 1, 6, DUNE);
  view.markDirty();
  slider.stageSlide(DUNE, { x: 6, y: 1, z: 6 }, { x: 8.2, y: -2.4, z: 6.4 }, 0.4);
  slider.dustBurst(5.8, 1.3, 6.3, 14);
  slider.dustBurst(6.6, 1.3, 6.3, 18);
  slider.dustBurst(7.3, 1.8, 6.3, 16);
  slider.dustBurst(7.9, 0.8, 6.3, 12);

  run.score = 742;
  run.placed = 63;
  run.broken = 21;
  run.maxTilt = 18;
  run.height = 15;
  run.maxHeight = 15;
  run.tilt = balance.state.angle;
  run.tiltDirX = balance.state.dirX;
  run.tiltDirZ = balance.state.dirZ;
  // Mid-morning, so the clock and the sun's track read as a day already in progress.
  game.day.state.time = 168;
  game.day.apply();
  run.remaining = game.day.remaining();
  run.phase = game.day.state.phase;
  run.progress = game.day.state.progress;
  game.banners.ambient('STEADY', 'soft');
  game.banners.event('SLIDING!', 'hot', 8);
  game.banners.event('BALANCED! +50', 'good', 8);
  game.hud.update(run);

  view.camera.fov = 90;
  view.camera.updateProjectionMatrix();
  aimCamera(view.camera, [22, 7, 26], [12, 15, -2]);
}

function titleScene(game) {
  game.reset();
  game.run.mode = MODE.title;
  game.run.cameraStaged = true;
  clearScreens(game);
  document.getElementById('hud').classList.add('hidden');
  game.screens.title.show(game.run.best);
  // The card sits low and left of the island, so the title still floats over the real world.
  aimCamera(game.view.camera, [26, 13, 24], [-9, 21, 0]);
}

function upgradeScene(game) {
  const { view, run } = game;
  game.reset();
  clearScreens(game);
  document.getElementById('hud').classList.add('hidden');
  run.score = 640;
  run.upgradeCounts = { balloon: 1, anchor: 0, sun: 0 };
  run.mode = MODE.pick;
  game.screens.upgrade.show({ dawn: 2, score: 640, counts: run.upgradeCounts, side: 1 });
  aimCamera(view.camera, [-14, 11, 22], [0, 5, 0]);
}

function debriefScene(game) {
  const { run, view } = game;
  game.reset();
  clearScreens(game);
  document.getElementById('hud').classList.add('hidden');
  Object.assign(run, {
    won: true,
    mode: MODE.won,
    reason: 'You climbed to the sky-anchor and touched the ring.',
    score: 1180,
    placed: 96,
    broken: 41,
    maxTilt: 22,
    elapsed: 318,
    dawn: 2,
    upgradeCounts: { balloon: 1, anchor: 1, sun: 0 },
    samples: [],
  });

  // A plausible climb for the chart: steady progress, a pause on the second day, the ring at the end.
  let height = 1;
  for (let t = 0; t <= 312; t += 8) {
    const push = t < 250 ? 1.2 : 0.2;
    height = Math.min(40, Math.max(1, height + push + Math.sin(t * 0.1) * 0.6));
    run.samples.push({ t, h: height });
  }
  run.samples.push({ t: 318, h: 40 });

  game.screens.debrief.show(run);
  aimCamera(view.camera, [16, 12, 22], [0, 8, 0]);
}

/** Stage a named still; an unknown name falls back to the title. */
export function stageShot(name, game) {
  if (name === 'play') playScene(game);
  else if (name === 'upgrade') upgradeScene(game);
  else if (name === 'end') debriefScene(game);
  else titleScene(game);
}
