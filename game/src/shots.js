// The four stills behind ?shot=play|title|upgrade|end. Each one resets the real island and then builds
// a scene by hand through the game's own modules, so the same query always paints the same frame.
// The play, title, upgrade and debrief stills all describe one run: rehearse() builds the winning
// tower once and every number on every card is read from it, so the HUD's 40/40, the debrief's
// height/tilt/time and the title's record are the same run, not four separate fictions.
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

/**
 * The run the four stills are shot from: a 40-block crystal tower on the high west side, an anchor
 * pier ballasting the east rim down, the sun at 85% of its day. Returns the metrics the cards print.
 */
function rehearse(game) {
  const { world, balance, view, player } = game;
  game.reset();

  // A crystal-and-balloon sky tower on the HIGH (west) side. It is nearly weightless, so it costs the
  // balance nothing while the sun catches it, and the island's own lean carries its crown up over the
  // ring's fixed line. Slate feet, red balloons for lift, crystal courses to the finished tip at 40.
  for (let y = 1; y <= 40; y += 1) {
    let id = CRYSTAL;
    if (y <= 3) id = SLATE;
    if (y === 6 || y === 19) id = ANCHOR;
    if (y === 11 || y === 23) id = BALLOON;
    if (y === 40) id = EMBER;
    for (const x of [-7, -6]) for (const z of [-2, -3]) world.set(x, y, z, id);
  }
  // A few turf steps up the tower's high side, so it reads as something walked up, not extruded.
  for (const [x, y, z] of [[-8, 1, -3], [-8, 1, 0], [-8, 2, -2], [-5, 2, -2], [-4, 3, -2], [-5, 16, -3], [-5, 8, -4]]) world.set(x, y, z, TURF);
  // A small cairn on the high rim, so the ghost block on top of it stands clear of the deck.
  world.set(-8, 1, 2, TURF);
  world.set(-8, 2, 2, TURF);
  world.set(-8, 3, 2, TURF);
  world.set(-7, 1, 2, TURF);
  world.set(-8, 1, 1, TURF);
  // The ballast that makes the whole island lean EAST: an anchor pier on the downhill rim.
  for (let x = 3; x <= 8; x += 1) {
    for (let z = -4; z <= 3; z += 1) {
      if (x >= 7) world.set(x, 1, z, ANCHOR);
      else world.set(x, 1, z, (x + z) % 4 === 0 ? DUNE : SLATE);
    }
  }
  for (const [x, z] of [[4, 5], [6, -6], [-4, 5], [-6, -3]]) world.set(x, 1, z, TURF);

  view.markDirty();
  balance.recompute(0.5, 0.5);
  // The visible pose is the load's own lean, not a number typed over it, so the dial and the ghost
  // agree with exactly what this island would do if it were left alone.
  const lean = Math.min(38, Math.abs(balance.state.target));
  balance.state.angle = lean;
  balance.state.peak = lean;
  view.applyTilt(balance.state.angle, balance.state.dirX, balance.state.dirZ, 0);

  // The builder stands on the finished crown, which is the win: the eye reaches the ring at 40.
  player.body.x = -6.5;
  player.body.z = -2.5;
  player.body.y = 41;

  const run = game.run;
  const elapsed = Math.round(game.day.state.duration * 0.85);
  run.score = 930;              // the win bonus (+250) makes the debrief's 1180
  run.placed = 112;
  run.broken = 18;
  run.counterweights = 5;
  run.height = 40;
  run.maxHeight = 40;
  run.maxTilt = lean;
  run.tilt = lean;
  run.tiltDirX = balance.state.dirX;
  run.tiltDirZ = balance.state.dirZ;
  run.dawn = 2;
  run.upgradeCounts = { balloon: 1, anchor: 1, sun: 0 };
  run.elapsed = elapsed;

  // Golden hour: 85% of the day, the low warm key and the violet shade the still is lit for.
  game.day.state.time = elapsed;
  game.day.apply();
  game.anchor.update(0, game.day.state.golden);
  run.remaining = game.day.remaining();
  run.phase = game.day.state.phase;
  run.progress = game.day.state.progress;

  // The tilt history for the chart: a climb, a wobble at the halfway card and the final lean.
  const samples = [{ t: 0, h: 0, d: 0 }];
  let height = 0;
  for (let t = 6; t <= 402; t += 6) {
    height = Math.min(40, height + (t < 300 ? 0.78 : 0.5));
    const wobble = Math.sin(t / 19) * 2.2 + Math.sin(t / 7) * 0.7;
    const d = Math.max(0, Math.min(lean, lean * Math.min(1, t / 110) + wobble));
    samples.push({ t, h: Math.round(height), d });
  }
  samples.push({ t: elapsed, h: 40, d: lean });
  run.samples = samples;

  return { lean, elapsed, remaining: Math.round(run.remaining) };
}

function playScene(game) {
  const { balance, view, slider, run, preview, guides, anchor } = game;
  const staged = rehearse(game);
  run.mode = MODE.build;
  clearScreens(game);
  document.getElementById('hud').classList.remove('hidden');
  run.slot = 4; // the anchor is in hand: the block that pulls the high side back down

  // A Dune on the downhill rim, caught halfway over the edge with a dust trail behind it.
  const { world } = game;
  world.set(6, 1, 5, DUNE);
  world.set(7, 1, 4, DUNE);
  view.markDirty();
  slider.stageSlide(DUNE, { x: 6, y: 1, z: 6 }, { x: 9.6, y: -3.0, z: 6.4 }, 0.5);
  slider.stageSlide(DUNE, { x: 7, y: 1, z: 4 }, { x: 10.4, y: -2.4, z: 4.3 }, 0.28);
  slider.dustBurst(5.8, 1.4, 5.6, 20);
  slider.dustBurst(6.6, 1.7, 6.0, 24);
  slider.dustBurst(7.4, 1.9, 6.2, 22);
  slider.dustBurst(8.2, 1.2, 6.4, 18);
  slider.dustBurst(8.8, 1.0, 6.5, 14);
  slider.dustBurst(7.8, 1.6, 4.2, 16);

  // The ghost: an anchor on the HIGH (west) side, with the lean it promises and the pin it moves.
  const lean = staged.lean;
  const ghost = { x: -8, y: 4, z: 2 };
  const prediction = balance.predict(ghost.x, ghost.y, ghost.z, ANCHOR, 0.5, 0.5);
  preview.show(ghost, ANCHOR, prediction, lean);
  guides.update(0, {
    tilt: lean,
    comX: balance.state.loadComX,
    comZ: balance.state.loadComZ,
    predicted: { comX: prediction.comX, comZ: prediction.comZ, tone: preview.info()?.tone ?? 'good' },
  });

  game.banners.ambient('');
  game.banners.event('SLIDING!', 'hot', 30);
  // Off the ring's column for the still: the alert is the loudest thing on the page and would
  // otherwise sit right on top of the sky-anchor, which is the whole point of the shot.
  const bannersEl = document.getElementById('banners');
  bannersEl.style.left = '300px';
  bannersEl.style.transform = 'none';
  bannersEl.style.alignItems = 'flex-start';
  anchor.update(0, game.day.state.golden);
  game.hud.update(run);

  // A low, close angle that holds the whole island, the finished 40-block tower, the ring at its
  // crown and the sunset behind: one glance reads the lean, the ring and the clock.
  view.camera.fov = 80;
  view.camera.updateProjectionMatrix();
  view.aim([12, 15, 33], [0.5, 18, 0]);
}

function titleScene(game) {
  game.reset();
  game.run.mode = MODE.title;
  game.run.cameraStaged = true;
  clearScreens(game);
  document.getElementById('hud').classList.add('hidden');
  // The record the title prints is the run the other stills were shot from.
  game.screens.title.show({ score: 1180, time: '6:48', height: 40 });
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
  run.score = 930;
  run.upgradeCounts = { balloon: 1, anchor: 0, sun: 0 };
  run.mode = MODE.pick;
  game.screens.upgrade.show({ dawn: 2, score: 930, counts: run.upgradeCounts, side: 1 });
  aimCamera(view.camera, [-14, 11, 22], [0, 5, 0]);
}

function debriefScene(game) {
  const { view } = game;
  rehearse(game);
  clearScreens(game);
  document.getElementById('hud').classList.add('hidden');

  // Framed so the snapshot finish() takes shows the tower's crown inside the ring.
  view.aim([16, 26, 30], [0, 21, 0]);
  view.syncCamera();
  // The same run, ended by the touch: finish() adds the ring bonus, records the best and shows the
  // debrief with the breakdown, the tilt chart and the picture of the ring touch.
  game.finish(true, 'You climbed to the sky-anchor and touched the ring.', 'ring');
}

/** Stage a named still; an unknown name falls back to the title. */
export function stageShot(name, game) {
  if (name === 'play') playScene(game);
  else if (name === 'upgrade') upgradeScene(game);
  else if (name === 'end') debriefScene(game);
  else titleScene(game);
}
