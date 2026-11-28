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

  // The tower is deliberately crooked: it steps east every fourth course, so even before the island
  // leans the spiral reads as a thing being pushed off balance. Slate body, an anchor for mass, a
  // balloon fighting it, and crystal courses near the crown.
  for (let y = 1; y <= 15; y += 1) {
    const step = Math.floor(y / 4);
    world.set(step, y, 0, y >= 12 ? CRYSTAL : y === 5 ? ANCHOR : y === 9 ? BALLOON : SLATE);
  }
  world.set(3, 16, 0, CRYSTAL);
  world.set(2, 17, 0, EMBER);

  // A heavy slate-and-dune pier eastward, which is what makes the whole island lean that way.
  for (let x = 3; x <= 8; x += 1) {
    for (let z = -2; z <= 2; z += 1) {
      world.set(x, 1, z, (x + z) % 3 === 0 ? DUNE : SLATE);
    }
  }
  for (const [x, z] of [[4, 3], [6, -4], [-4, 4], [-6, -2]]) world.set(x, 1, z, TURF);

  view.markDirty();
  balance.recompute(0, 0);
  balance.state.angle = Math.sign(balance.state.target || 1) * 21;
  balance.state.peak = 21;
  view.applyTilt(balance.state.angle, balance.state.dirX, balance.state.dirZ, 0);

  // A Dune on the near rim, caught halfway over the edge with a dust trail behind it: the block that
  // let go, in the air against the cloud sea, is the twist in one picture.
  world.set(5, 1, 6, DUNE);
  world.set(6, 1, 6, DUNE);
  world.set(7, 1, 2, DUNE);
  view.markDirty();
  slider.stageSlide(DUNE, { x: 6, y: 1, z: 6 }, { x: 9.4, y: -3.2, z: 6.6 }, 0.45);
  slider.stageSlide(DUNE, { x: 7, y: 1, z: 2 }, { x: 10.2, y: -2.6, z: 2.4 }, 0.3);
  slider.dustBurst(5.6, 1.4, 6.3, 18);
  slider.dustBurst(6.4, 1.6, 6.3, 22);
  slider.dustBurst(7.2, 1.9, 6.3, 20);
  slider.dustBurst(8.0, 1.1, 6.4, 16);
  slider.dustBurst(7.6, 1.5, 2.4, 18);
  slider.dustBurst(8.6, 1.0, 2.4, 14);

  run.score = 742;
  run.placed = 63;
  run.broken = 21;
  run.maxTilt = 21;
  run.height = 17;
  run.maxHeight = 17;
  run.tilt = balance.state.angle;
  run.tiltDirX = balance.state.dirX;
  run.tiltDirZ = balance.state.dirZ;
  // Mid-morning, so the clock and the sun's track read as a day already in progress.
  game.day.state.time = 168;
  game.day.apply();
  run.remaining = game.day.remaining();
  run.phase = game.day.state.phase;
  run.progress = game.day.state.progress;
  game.banners.ambient('');
  game.banners.event('SLIDING!', 'hot', 8);
  game.hud.update(run);

  // A low wide angle: the whole island, the crooked tower and the ring at 40 all in one frame.
  view.camera.fov = 76;
  view.camera.updateProjectionMatrix();
  aimCamera(view.camera, [31, 11, 31], [-14, 21, 0]);
}

function titleScene(game) {
  game.reset();
  game.run.mode = MODE.title;
  game.run.cameraStaged = true;
  clearScreens(game);
  document.getElementById('hud').classList.add('hidden');
  game.screens.title.show(game.run.best);
  // The card sits left of centre and the camera is aimed left of the island, so the full island and
  // its ring drift into the right-hand space beside the title.
  game.view.camera.fov = 58;
  game.view.camera.updateProjectionMatrix();
  aimCamera(game.view.camera, [28, 12, 30], [-27, 17, 0]);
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
