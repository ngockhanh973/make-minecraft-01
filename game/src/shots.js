// The four stills behind ?shot=play|title|upgrade|end. Each one resets the real island and then builds
// a scene by hand through the game's own modules, so the same query always paints the same frame.
// The play, title, upgrade and debrief stills all describe one run: rehearse() builds the winning
// tower once and every number on every card is read from it, so the HUD's 40/40, the debrief's
// height/tilt/time and the title's record are the same run, not four separate fictions.
// The lose still is that run's attempt before it, and its card says so.
import { ANCHOR, BALLOON, BLOCKS, CRYSTAL, DUNE, EARTH, EMBER, SLATE, TURF } from './blockWeights.js';
import { MODE } from './game.js';

const BASE_FROM = [26, 32, 39];
const BASE_AT = [-13, 18, 0];

function aimCamera(camera, from, at) {
  camera.position.set(from[0], from[1], from[2]);
  camera.lookAt(at[0], at[1], at[2]);
}

/**
 * A still's camera: aimed from a world point at a world point, but with a LEVEL horizon. The live
 * camera rolls half the island's lean so the horizon tips with it; in a photograph that partly
 * cancels the very thing the still is about, so a still holds world up and lets the island do the
 * leaning. Every scene below frames itself through this one function.
 */
function frameCamera(camera, from, at) {
  camera.position.set(from[0], from[1], from[2]);
  camera.up.set(0, 1, 0);
  camera.lookAt(at[0], at[1], at[2]);
}

/**
 * A shift lens: slide the eye sideways along the camera's own right axis without turning it. The
 * island keeps the framing tuned for the gameplay still but moves to the side of the frame, which is
 * how the three card stills leave room for a card without distorting the island or re-aiming it.
 * `blocks` > 0 moves the island right on screen.
 */
function shiftFrame(view, blocks) {
  const camera = view.camera;
  const look = camera.quaternion.clone();
  const right = new view.THREE.Vector3(1, 0, 0).applyQuaternion(look);
  camera.position.addScaledVector(right, -blocks);
  camera.quaternion.copy(look);
}

/**
 * Put the sun disc and the second body by where they should land on screen (NDC, -1..1), so a still
 * can keep them clear of its HUD panels. Both are sprites on the dome, so their world point only has
 * to sit far away in the right direction.
 */
function placeSkyBodies(view, sun, moon) {
  const { THREE, camera } = view;
  view.syncCamera();
  const far = (x, y) => new THREE.Vector3(x, y, 0.99)
    .unproject(camera)
    .sub(camera.position)
    .normalize()
    .multiplyScalar(470)
    .add(camera.position);
  view.sunSprite.position.copy(far(sun[0], sun[1]));
  view.moonSprite.position.copy(far(moon[0], moon[1]));
}

const SUN_KEY = [48, 46, 58];

/** Three blocky trees, so every still has the island's third layer: deck, tower, trees. */
function plantTrees(world) {
  const tree = (x, z, trunk) => {
    for (let y = 1; y <= trunk; y += 1) world.set(x, y, z, EARTH);
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dz = -1; dz <= 1; dz += 1) {
        world.set(x + dx, trunk + 1, z + dz, TURF);
      }
    }
    for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      world.set(x + dx, trunk + 2, z + dz, TURF);
    }
  };
  tree(-2, 5, 4);
  tree(5, -4, 3);
  tree(-5, 6, 3);
}

function clearScreens(game) {
  game.screens.title.hide();
  game.screens.upgrade.hide();
  game.screens.debrief.hide();
  game.screens.pause.classList.add('hidden');
}

/** The same low sun and warm key for all four stills, so the four read as one evening. */
const SUN = [-150, 46, -300];
const KEY = SUN_KEY;

/**
 * The run the four stills are shot from: a 40-block crystal tower on the high west side, an anchor
 * pier ballasting the east rim down, the sun at 85% of its day. Returns the metrics the cards print.
 */
function rehearse(game) {
  const { world, balance, view, player, anchor, guides } = game;
  game.reset();

  // A crystal-and-balloon sky tower on the HIGH (west) side: four by four blocks, so at thumbnail
  // size it reads as a built tower and not a thread. Slate feet, anchor and balloon courses, crystal
  // above; an ember at the finished tip at 40. Every still shares this one tower.
  for (let y = 1; y <= 40; y += 1) {
    let id = CRYSTAL;
    if (y <= 3) id = SLATE;
    if (y === 7 || y === 8 || y === 21 || y === 22) id = ANCHOR;
    if (y === 12 || y === 13 || y === 29) id = BALLOON;
    if (y === 40) id = EMBER;
    for (let x = -8; x <= -5; x += 1) for (let z = -4; z <= -1; z += 1) world.set(x, y, z, id);
  }
  // A jutting parapet two thirds up, so the silhouette steps instead of running dead straight.
  for (const [x, z] of [[-9, -2], [-9, -3], [-4, -2], [-4, -3], [-7, 0], [-6, 0], [-7, -5], [-6, -5]]) world.set(x, 27, z, CRYSTAL);
  for (const [x, z] of [[-9, -2], [-9, -3], [-4, -2], [-4, -3]]) world.set(x, 26, z, SLATE);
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
  // A second course of ballast on the downhill rim, one slate in it to trim: this is what holds the
  // 25° of lean the stills quote.
  for (const [x, z, id] of [[7, -2, ANCHOR], [7, 0, ANCHOR], [8, -1, ANCHOR], [8, 1, SLATE], [8, 0, DUNE]]) world.set(x, 2, z, id);
  plantTrees(world);

  view.markDirty();
  balance.recompute(0.5, 0.5);
  // The still's lean: the tower stands on the HIGH west side and the anchor pier ballasts the east
  // rim down 25°, which is the pose all four stills quote. It is pinned rather than read off the
  // load: the staged tower is chunky so it reads as a tower, and would otherwise overweight the west.
  const lean = 25;
  balance.state.angle = lean;
  balance.state.peak = lean;
  balance.state.dirX = 1;
  balance.state.dirZ = 0;
  view.applyTilt(lean, 1, 0, 0);

  // The builder stands on the finished crown, which is the win: the eye reaches the ring at 40.
  player.body.x = -6.5;
  player.body.z = -2.5;
  player.body.y = 41;

  const run = game.run;
  const elapsed = Math.round(game.day.state.duration * 0.85);
  // The ring hangs where this tilted tower's crown is: at 25° of lean a forty-block tower's top
  // travels sixteen blocks sideways, so a ring left over the middle would hang in empty sky. It is
  // still forty blocks up, and every still pins the same point, so the four read as one world.
  const crown = view.toWorld(-6.5, 40, -2.5);
  run.ringAt = { x: crown.x, y: crown.y, z: crown.z };
  anchor.group.position.set(crown.x, crown.y, crown.z);
  anchor.group.visible = true;
  // The plumb laser and the centre-of-mass orb are live readings, not parts of the story these four
  // stills tell; with the ring off the island's middle the laser would point at nothing.
  guides.root.visible = false;
  run.score = 930;              // the win bonus (+250) makes the debrief's 1180
  run.placed = 112;
  run.broken = 18;
  run.counterweights = 3;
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

  game.day.stage(SUN, KEY);

  return { lean, elapsed, remaining: Math.round(run.remaining) };
}

/**
 * The live weight event in the gameplay still: one Ember caught mid-fall onto the high deck, with its
 * "+24 t" callout. It is placed by where it has to read — two screen points unprojected from the
 * still's own camera — so the block and its label can never drift out of frame or apart. The number
 * itself is still read from blockWeights, not typed in.
 */
function stageEmber(game) {
  const { view, slider, run } = game;
  const at = (x, y, dist) => new view.THREE.Vector3(x, y, 0.5)
    .unproject(view.camera)
    .sub(view.camera.position)
    .normalize()
    .multiplyScalar(dist)
    .add(view.camera.position);
  // The slide cells live in the island's own tilted space, so the screen points are pulled back into
  // that space before they are handed over; the label is then read back from the mesh itself.
  const toLocal = (p) => view.blocksGroup.worldToLocal(p.clone());
  const from = toLocal(at(-0.22, 0, 16));
  const to = toLocal(at(-0.2, -0.28, 12));
  const fall = 0.55;
  const glider = slider.stageSlide(EMBER, from, to, fall);
  glider.mesh.position.copy(new view.THREE.Vector3().lerpVectors(from, to, fall));
  glider.mesh.rotation.set(0.7, 0.3, 0.9);
  // Three puffs behind the block, so it reads as falling rather than hanging.
  for (const t of [0.05, 0.24, 0.42]) {
    const puff = new view.THREE.Vector3().lerpVectors(from, to, t);
    puff.y += 0.9;
    slider.dustBurst(puff.x, puff.y, puff.z, 5);
  }
  const world = glider.mesh.getWorldPosition(new view.THREE.Vector3());
  run.emberPoint = { x: world.x, y: world.y + 1.2, z: world.z };
  game.chips.setEmber({ point: run.emberPoint, tons: Math.round(Math.abs(BLOCKS[EMBER].weight) * 10) });
}

function playScene(game) {
  const { balance, view, slider, run, preview, guides, anchor } = game;
  const staged = rehearse(game);
  run.mode = MODE.build;
  clearScreens(game);
  const hudRoot = document.getElementById('hud');
  hudRoot.classList.remove('hidden', 'read-only');
  // Shot 1 has six big facts and no dial: the gauge repeats the two numbers that fight, and the
  // banner already lives on the title card, so both are cut here rather than shrunk.
  hudRoot.classList.add('no-gauge', 'no-rule', 'still1');
  run.slot = 4; // the anchor is in hand: the block that pulls the high side back down
  game.controls.state.slot = 4;
  // Shot 1 is about height, tilt and weight; the score is not one of its six big facts.
  run.hideScore = true;
  run.reads = 4;
  run.readTotal = 4;
  run.dirBanner = 'TILT 25° EAST — ANCHOR THE HIGH SIDE';

  // The loose dune on the downhill rim, caught halfway over the edge with its dust trail.
  const { world } = game;
  world.set(6, 1, 5, DUNE);
  world.set(7, 1, 4, DUNE);
  view.markDirty();
  slider.stageSlide(DUNE, { x: 6, y: 1, z: 6 }, { x: 9.6, y: -3.0, z: 6.4 }, 0.5);
  slider.stageSlide(DUNE, { x: 7, y: 1, z: 4 }, { x: 10.4, y: -2.4, z: 4.3 }, 0.28);
  // A short trail behind the sliding dune, not a fog: the island's own blocks stay readable through it.
  slider.dustBurst(6.4, 1.6, 5.9, 9);
  slider.dustBurst(7.6, 1.5, 6.2, 8);

  // The ghost placement: an anchor on the HIGH (west) side, with the lean it promises.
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

  // The still tells one story at a time: no event banner and no centre-of-mass label on top of the
  // tower. The TIPPING tag and the weight lens carry the risk.
  game.banners.ambient('');
  document.getElementById('banners').style.display = 'none';
  game.chips.setQuiet(true);
  // Pinned over the low rim the island is falling toward, where the TIP OVER warning belongs, and
  // high enough that the tag never covers the TILT 25° EAST on the weight lens.
  const tip = view.toWorld(4.5, 10, 5.5);
  run.tipPoint = { x: tip.x, y: tip.y, z: tip.z };
  game.chips.setTipping({ angle: lean, point: { x: tip.x, y: tip.y, z: tip.z } });
  // The warning has a face: a small white ghost beside the red tag, its arrow on the tag.
  game.chips.setGhost(true);
  anchor.update(0, game.day.state.golden);
  anchor.group.position.set(run.ringAt.x, run.ringAt.y, run.ringAt.z);
  // Face the ring at the camera, or a ring seen from the side reads as a thin gold line.
  anchor.group.rotation.y = -0.62;
  // The ring's locator beam climbs straight out of the top of the frame here and reads as a scratch
  // on the sky, so the still keeps the ring and drops the beam.
  anchor.beam.visible = false;
  game.hud.update(run);

  // A 3/4 look at the island from the west, just at deck height, framed so the whole climb is in the
  // picture: the grass deck and its rock cone at the bottom, the tower leaning through the middle and
  // the gold sky-anchor ring closed at its tip near the top. The ring is the objective, so the camera
  // has to hold all forty blocks of height and cannot crop the tower; the island therefore gives up
  // some size to it. A wider lens than the game's own pulls the crown into the frame without moving
  // the eye back far enough to shrink the deck to nothing.
  view.camera.fov = 75;
  view.camera.updateProjectionMatrix();
  frameCamera(view.camera, [-21, 3, 21], [-4, 9.5, -2]);
  // The sun low on the right, the small planet in the empty sky left of centre, both clear of the
  // HUD panels. They are sprites on the dome, so a screen position is all a still needs.
  placeSkyBodies(view, [0.78, 0.14], [-0.44, 0.36]);
  stageEmber(game);
}

function titleScene(game) {
  const { view, run } = game;
  rehearse(game);
  clearScreens(game);
  document.getElementById('hud').classList.add('hidden');
  // A title-mode run would be orbited and levelled by frame(); a staged title holds its own camera.
  run.mode = MODE.build;
  run.cameraStaged = true;
  // The title card sits on the left; the island, its tower and the ring fill the right of the frame.
  game.screens.title.show({ score: 1180, time: '6:48', height: 40 });
  // The one clock, named on the same bar that draws it: which dawn this run starts on.
  // The title names the dawn, not a second clock: the only sunset clock in the four stills is 01:12.
  const dawnTag = document.querySelector('#titleScreen .sunbar .labels span');
  if (dawnTag) dawnTag.textContent = 'DAWN 2 · DAY BEGINS';
  const duskTag = document.querySelectorAll('#titleScreen .sunbar .labels span')[1];
  if (duskTag) duskTag.textContent = 'SUNSET ENDS THE RUN';
  view.camera.fov = 66;
  view.camera.updateProjectionMatrix();
  frameCamera(view.camera, BASE_FROM, BASE_AT);
  shiftFrame(view, 10);
  placeSkyBodies(view, [0.58, -0.22], [0.9, 0.5]);
}

function upgradeScene(game) {
  const { view, run } = game;
  rehearse(game);
  clearScreens(game);
  document.getElementById('hud').classList.add('hidden');
  run.score = 930;
  run.upgradeCounts = { balloon: 1, anchor: 0, sun: 0 };
  run.dawn = 2;
  run.mode = MODE.pick;
  game.screens.upgrade.show({ dawn: 2, score: 930, counts: run.upgradeCounts, side: 1 });
  aimCamera(view.camera, [-14, 11, 22], [0, 5, 0]);
}

function debriefScene(game) {
  const { view, run } = game;
  rehearse(game);
  clearScreens(game);
  const hudRoot = document.getElementById('hud');
  hudRoot.classList.add('hidden');
  hudRoot.classList.remove('read-only', 'no-gauge', 'no-rule');
  run.reads = 4;
  run.readTotal = 4;

  // Framed so the snapshot finish() takes shows the tower's crown inside the ring.
  view.aim([16, 26, 30], [0, 26, 0]);
  view.syncCamera();
  // The same run, ended by the touch: finish() adds the ring bonus, records the best and shows the
  // debrief with the breakdown, the tilt chart and the picture of the ring touch.
  game.finish(true, 'You climbed to the sky-anchor and touched the ring.', 'ring');
  // Behind the card: the same evening, the island and its tower still touching the ring, moved to
  // the right of the frame so the debrief card never hides the win it is describing.
  view.camera.fov = 66;
  view.camera.updateProjectionMatrix();
  frameCamera(view.camera, BASE_FROM, BASE_AT);
  shiftFrame(view, 13);
  placeSkyBodies(view, [0.42, -0.2], [0.92, 0.42]);
}

/**
 * The losing still: the island caught past the capsize, with the loss debrief open beside it. The
 * numbers are the attempt before the winning run (the card says so), capsized 41° at 32 of 40.
 */
function loseScene(game) {
  const { balance, view, run } = game;
  rehearse(game);
  clearScreens(game);
  // The lens stays on screen as the read that failed: what the player called, and the two ways out
  // they had. It sits in the bottom-left so it never touches the card on the right.
  const hudRoot = document.getElementById('hud');
  hudRoot.classList.remove('hidden', 'no-gauge', 'no-rule');
  hudRoot.classList.add('read-only');
  run.reads = 3;
  run.readTotal = 4;
  run.hideScore = true;

  // The lean that ended it, well past the 40° that capsizes: the island visibly over on its side.
  balance.state.target = 44;
  balance.state.angle = 41;
  balance.state.peak = 41;
  view.applyTilt(41, balance.state.dirX, balance.state.dirZ, 0);

  // The attempt before the win ends on the same clock as the winning still: 01:12 left (6:48 in),
  // so all four stills share one sunset timeline instead of two.
  const survived = 408;
  run.maxHeight = 32;
  run.height = 32;
  run.maxTilt = 41;
  run.tilt = 41;
  run.elapsed = survived;
  run.remaining = 480 - survived; // 1:12 left when it went over
  run.placed = 96;
  run.broken = 21;
  run.counterweights = 3;
  // 32/40 x 25 = 800 plus 3 counterweights x 25 = 75. A losing run ends early, so it scores lower
  // than the winning run's mid-run score, and the card prints the arithmetic that makes 875.
  run.score = 875;
  run.dawn = 1;
  run.upgradeCounts = { balloon: 1, anchor: 0, sun: 0 };
  run.best = { score: 1180, time: '6:48', height: 40 };
  run.attempt = 'Attempt 1 · the run before';
  run.photo = null;
  game.day.state.time = survived;
  game.day.apply();
  game.day.stage(SUN, KEY);
  game.anchor.update(0, game.day.state.golden);
  game.anchor.group.position.set(run.ringAt.x, run.ringAt.y, run.ringAt.z);
  // A ring cropped by the top edge of a low camera reads as a glitch: the loss still is about the
  // island on its side, so the anchor stays out of it.
  game.anchor.group.visible = false;

  // The tower went over: everything above the break is gone from the grid, a few crystal and ember
  // blocks are already tumbling into the clouds, and the deck is littered with what came down.
  const { world, slider } = game;
  for (let y = 20; y <= 40; y += 1) {
    for (let x = -9; x <= -4; x += 1) for (let z = -5; z <= 0; z += 1) world.clear(x, y, z);
  }
  world.set(-2, 1, 3, CRYSTAL);
  world.set(1, 1, -4, CRYSTAL);
  world.set(3, 1, 2, EMBER);
  world.set(0, 1, 4, CRYSTAL);
  view.markDirty();
  slider.dustBurst(-5.5, 21, -2.5, 26);
  slider.dustBurst(-6, 20.4, -1.5, 22);
  slider.stageSlide(CRYSTAL, { x: -5, y: 19, z: -3 }, { x: 4, y: 6, z: 9 }, 0.55);
  slider.stageSlide(CRYSTAL, { x: -6, y: 21, z: -2 }, { x: 0, y: 2, z: 12 }, 0.34);
  slider.stageSlide(EMBER, { x: -4, y: 20, z: -4 }, { x: 7, y: -2, z: 10 }, 0.72);
  slider.stageSlide(CRYSTAL, { x: -7, y: 18, z: -4 }, { x: 9, y: -4, z: 6 }, 0.42);

  // A low, wide 3/4 looking up under the tipped island, so the rock underside and the cloud blocks
  // below it are the backdrop on the left of the card.
  view.camera.fov = 74;
  view.camera.updateProjectionMatrix();
  frameCamera(view.camera, [12, -9, 30], [-2, 5, 0]);
  shiftFrame(view, -19);
  placeSkyBodies(view, [-0.62, -0.35], [-0.85, 0.45]);
  view.syncCamera();
  game.finish(false, 'The island tipped past 40° and the tower went over the edge.', 'tilt');
}

/** Stage a named still; an unknown name falls back to the title. */
export function stageShot(name, game) {
  if (name === 'play') playScene(game);
  else if (name === 'lose') loseScene(game);
  else if (name === 'upgrade') upgradeScene(game);
  else if (name === 'end') debriefScene(game);
  else titleScene(game);
}
