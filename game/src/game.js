// The rules of one run. Modes: title → pick an upgrade → build → win or lose (and pause and restart
// along the way). Each step advances the sun, the body, the island's balance, the sliding blocks and
// the block under the crosshair, then decides whether the ring was touched, the island capsized, the
// island sank or the sun set. The run object is the single source the HUD and debrief read.
import { ANCHOR, AIR, BLOCKS, CRYSTAL, HOTBAR, pointsFor } from './blockWeights.js';
import { DAY, LIFT, PLAYER, POINTS, RING, TILT } from './config.js';
import { pickCell } from './voxelRay.js';

export const MODE = {
  title: 'title',
  pick: 'upgrade',
  build: 'play',
  paused: 'paused',
  won: 'won',
  lost: 'lost',
};

const BEST_KEY = 'tilt.best.island';
const BLOCKS_UP = RING - 1;

function loadBest() {
  try {
    const raw = window.localStorage.getItem(BEST_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed.score === 'number') {
      return { score: parsed.score, time: parsed.time ?? '', height: parsed.height ?? 0 };
    }
    return { score: 0, time: '', height: 0 };
  } catch {
    return { score: 0, time: '', height: 0 };
  }
}

function saveBest(best) {
  try {
    window.localStorage.setItem(BEST_KEY, JSON.stringify(best));
  } catch {
    // Private mode or storage off: the record simply lasts the visit.
  }
}

export function clockText(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function secondsOf(text) {
  const parts = String(text).split(':').map(Number);
  return (parts[0] || 0) * 60 + (parts[1] || 0);
}

export function createGame(parts) {
  const { view, world, balance, slider, anchor, day, hud, banners, controls, player, screens, guides, preview, chips } = parts;

  const run = {
    mode: MODE.title,
    won: false,
    score: 0,
    reason: '',
    cause: '',
    placed: 0,
    broken: 0,
    counterweights: 0,
    photo: null,
    height: 0,
    maxHeight: 0,
    elapsed: 0,
    maxTilt: 0,
    dawn: 1,
    upgradeCounts: { balloon: 0, anchor: 0, sun: 0 },
    samples: [],
    best: loadBest(),
    slot: 0,
    tilt: 0,
    tiltDirX: 1,
    tiltDirZ: 0,
    camYaw: 0,
    phase: 'sunrise',
    progress: 0,
    remaining: day.remaining?.(),
    target: null,
  };

  let sampleClock = 0;
  let balanceGrace = 0;
  let tookSecondDawn = false;

  const hudRoot = () => document.getElementById('hud');

  function reset() {
    world.generate();
    player.spawn();
    balance.reset();
    balance.recompute(player.body.x, player.body.z);
    day.reset();
    Object.assign(run, {
      won: false,
      score: 0,
      reason: '',
      cause: '',
      placed: 0,
      broken: 0,
      counterweights: 0,
      photo: null,
      height: 0,
      maxHeight: 0,
      elapsed: 0,
      maxTilt: 0,
      dawn: 1,
      upgradeCounts: { balloon: 0, anchor: 0, sun: 0 },
      samples: [{ t: 0, h: 0, d: 0 }],
      slot: 0,
      tilt: 0,
      tiltDirX: 1,
      tiltDirZ: 0,
      remaining: day.remaining(),
      phase: 'sunrise',
      progress: 0,
      target: null,
      cameraStaged: false,
    });
    sampleClock = 0;
    balanceGrace = 0;
    tookSecondDawn = false;
    banners.clear();
    view.attachWorld(world);
    view.markDirty();
    view.applyTilt(0, 1, 0, 0);
    view.setHighlight(null);
    preview.hide();
    chips.clear();
    controls.state.yaw = 0;
    controls.state.pitch = 0;
  }

  function orbitCamera() {
    const t = performance.now() / 1000;
    view.camera.position.set(Math.cos(t * 0.1) * 26, 12 + Math.sin(t * 0.23) * 1.4, Math.sin(t * 0.1) * 26);
    view.camera.lookAt(0, 6, 0);
  }

  function lookVector() {
    const flat = Math.cos(controls.state.pitch);
    return {
      x: -Math.sin(controls.state.yaw) * flat,
      y: Math.sin(controls.state.pitch),
      z: -Math.cos(controls.state.yaw) * flat,
    };
  }

  function eyePoint() {
    const b = player.body;
    return { x: b.x, y: b.y + PLAYER.eye, z: b.z };
  }

  function firstPersonCamera() {
    const b = player.body;
    view.placeCamera(b.x, b.y + PLAYER.eye, b.z, controls.state.yaw, controls.state.pitch);
  }

  function showHud(on) {
    hudRoot().classList.toggle('hidden', !on);
  }

  function offerUpgrade(dawn) {
    run.mode = MODE.pick;
    run.dawn = dawn;
    controls.state.breakQueued = false;
    controls.state.placeQueued = false;
    // The cards are plain buttons, so let go of the mouse first or the pick could never be clicked.
    if (document.pointerLockElement) document.exitPointerLock?.();
    const falling = balance.state.momentX === 0 ? 1 : Math.sign(balance.state.momentX);
    screens.upgrade.show({ dawn, score: run.score, counts: run.upgradeCounts, side: falling });
  }

  function takeUpgrade(choice) {
    run.upgradeCounts[choice.key] = (run.upgradeCounts[choice.key] ?? 0) + 1;
    run.score = Math.max(0, run.score - choice.cost);
    const second = run.upgradeCounts[choice.key] > 1;

    if (choice.key === 'balloon') {
      balance.addBalloonCluster(choice.side);
      banners.event(second ? 'BALLOON CLUSTER ×2 — LIFT +60%' : 'BALLOON CLUSTER — LIFT +30%', 'good', 2.4);
    } else if (choice.key === 'anchor') {
      balance.addAnchorChain(second ? 8 : 5);
      banners.event(second ? 'ANCHOR CHAIN ×2 — LEAN −8°' : 'ANCHOR CHAIN — LEAN −5°', 'good', 2.4);
    } else if (choice.key === 'sun') {
      day.addTime(second ? 210 : 120);
      banners.event(second ? 'EXTRA SUNLIGHT ×2 — +3:30' : 'EXTRA SUNLIGHT — +2:00', 'good', 2.4);
    }

    beginBuild();
  }

  function beginBuild() {
    run.mode = MODE.build;
    showHud(true);
    banners.ambient('');
    controls.lock();
  }

  function start() {
    reset();
    screens.title.hide();
    screens.debrief.hide();
    screens.upgrade.hide();
    showHud(false);
    offerUpgrade(1);
  }

  /** A small JPEG of the live frame, for the win screen's picture of the ring touch. */
  function snapshot() {
    try {
      const source = view.renderer.domElement;
      const width = 560;
      const height = Math.max(1, Math.round((width * source.height) / source.width));
      const shot = document.createElement('canvas');
      shot.width = width;
      shot.height = height;
      shot.getContext('2d').drawImage(source, 0, 0, width, height);
      return shot.toDataURL('image/jpeg', 0.82);
    } catch {
      return null;
    }
  }

  function finish(won, reason, cause) {
    run.won = won;
    run.mode = won ? MODE.won : MODE.lost;
    run.reason = reason;
    run.cause = cause;
    run.elapsed = day.state.time;
    if (won) run.score += POINTS.ring;
    run.samples.push({ t: run.elapsed, h: Math.min(RING, run.maxHeight), d: Math.abs(balance.state.angle) });
    run.maxTilt = Math.max(run.maxTilt, Math.abs(balance.state.angle));

    // The picture on the win screen: frame the island, the tower and the ring before the card covers it.
    if (won) {
      view.camera.fov = 72;
      view.camera.updateProjectionMatrix();
      view.aim([12, 16, 30], [0, 19, 0]);
      view.syncCamera();
      view.render();
      run.photo = snapshot();
    }

    if (run.score > run.best.score) run.best = { ...run.best, score: Math.round(run.score) };
    if (run.maxHeight > (run.best.height ?? 0)) run.best = { ...run.best, height: Math.round(run.maxHeight) };
    if (won) {
      const previous = run.best.time ? secondsOf(run.best.time) : Infinity;
      if (run.elapsed < previous) run.best = { ...run.best, time: clockText(run.elapsed) };
    }
    saveBest(run.best);

    banners.ambient('');
    view.setHighlight(null);
    preview.hide();
    chips.clear();
    if (document.pointerLockElement) document.exitPointerLock?.();
    screens.debrief.show(run);
  }

  function breakBlock(cell) {
    if (!cell) return;
    const id = world.clear(cell.x, cell.y, cell.z);
    if (id === AIR) return;
    run.broken += 1;
    view.markDirty();
    balance.recompute(player.body.x, player.body.z);
    banners.toast(`${BLOCKS[id].name} broken`);
  }

  function placeBlock(cell) {
    if (!cell) return;
    const { x, y, z } = cell;
    const id = HOTBAR[run.slot];
    if (world.get(x, y, z) !== AIR) return;
    if (player.occupies(x, y, z)) {
      banners.toast('That is where you stand');
      return;
    }
    const eye = eyePoint();
    if (Math.hypot(x + 0.5 - eye.x, y + 0.5 - eye.y, z + 0.5 - eye.z) > PLAYER.reach + 0.9) return;

    const leanBefore = Math.abs(balance.state.target);
    world.set(x, y, z, id);
    view.markDirty();
    run.placed += 1;
    run.score += pointsFor(id, y, POINTS);
    balance.recompute(player.body.x, player.body.z);
    const leanAfter = Math.abs(balance.state.target);

    // A counterweight move is an anchor or balloon dropped on the high side that visibly pulls the
    // lean back. The debrief counts exactly these, because they are the balancing skill of the game.
    if ((id === ANCHOR || id === BALLOON) && leanBefore >= 2 && leanAfter <= leanBefore - 0.5) {
      run.counterweights += 1;
      banners.event(`COUNTERWEIGHT −${(leanBefore - leanAfter).toFixed(1)}°`, 'good', 1.4);
    }

    if (id === CRYSTAL && y >= POINTS.crystalFrom) {
      banners.event(`CRYSTAL HIGH +${BLOCKS[id].highPoints}`, 'good', 1.5);
    }

    // Pulling the island back toward level is worth real points; a dead-level island says so.
    if (leanBefore > 3 && leanAfter < leanBefore - 1.2 && leanAfter < 20) {
      run.score += POINTS.balanced;
      banners.event(`BALANCED! +${POINTS.balanced}`, 'good', 1.5);
      balanceGrace = 1.2;
    } else if (balanceGrace <= 0 && leanAfter < 1.5 && id !== ANCHOR) {
      banners.event('DEAD LEVEL', 'soft', 1.2);
      balanceGrace = 6;
    }
  }

  function standingMood() {
    const lean = Math.abs(balance.state.angle);
    if (lean >= TILT.warn) banners.ambient('TILT WARNING', 'warn');
    else if (lean < 6 && run.placed > 0) banners.ambient('STEADY', 'soft');
    else banners.ambient('');
  }

  function step(dt) {
    anchor.update(dt, day.state.golden);

    if (run.mode === MODE.title) {
      if (!run.cameraStaged) orbitCamera();
      run.camYaw = controls.state.yaw;
      guides.update(dt, { tilt: 0, comX: balance.state.loadComX, comZ: balance.state.loadComZ, predicted: null });
      return;
    }
    if (run.mode !== MODE.build) return;

    day.update(dt);
    run.elapsed = day.state.time;
    run.remaining = day.remaining();
    run.phase = day.state.phase;
    run.progress = day.state.progress;
    balanceGrace = Math.max(0, balanceGrace - dt);

    const body = player.step(dt, controls.wish(), controls.jump(), controls.sprint());
    if (player.state.fell) banners.event('CAUGHT BY THE LIFT', 'soft', 1.6);
    run.height = Math.max(0, body.y - 1);
    run.maxHeight = Math.max(run.maxHeight, run.height);

    balance.update(dt, body.x, body.z);
    run.tilt = balance.state.angle;
    run.tiltDirX = balance.state.dirX;
    run.tiltDirZ = balance.state.dirZ;
    run.maxTilt = Math.max(run.maxTilt, Math.abs(run.tilt));
    view.applyTilt(run.tilt, run.tiltDirX, run.tiltDirZ, balance.state.altitude);

    const eye = eyePoint();
    const aim = lookVector();
    const hit = pickCell(world, eye, aim, PLAYER.reach);
    run.target = hit;
    view.setHighlight(hit);

    // The ghost placement and the promise it makes: this block, this lean. Only where a right
    // click would actually land one, so the promise never lies about an out-of-reach cell.
    const slotId = HOTBAR[run.slot];
    const cell = hit ? { x: hit.x + hit.face.x, y: hit.y + hit.face.y, z: hit.z + hit.face.z } : null;
    let predicted = null;
    if (
      cell
      && world.get(cell.x, cell.y, cell.z) === AIR
      && !player.occupies(cell.x, cell.y, cell.z)
      && Math.hypot(cell.x + 0.5 - eye.x, cell.y + 0.5 - eye.y, cell.z + 0.5 - eye.z) <= PLAYER.reach + 0.9
    ) {
      predicted = balance.predict(cell.x, cell.y, cell.z, slotId, body.x, body.z);
      // Compare settled lean with settled lean: the visible angle is still easing toward its target,
      // so quoting it here would promise a tip-over for a placement that barely moves the island.
      preview.show(cell, slotId, predicted, balance.state.target);
    } else {
      preview.hide();
    }

    const ghost = preview.info();
    guides.update(dt, {
      tilt: run.tilt,
      comX: balance.state.loadComX,
      comZ: balance.state.loadComZ,
      predicted: ghost && predicted ? { comX: predicted.comX, comZ: predicted.comZ, tone: ghost.tone } : null,
    });
    run.prediction = ghost ? { from: ghost.from, to: ghost.to, tone: ghost.tone } : null;

    const clicks = controls.takeClicks();
    if (clicks.breakBlock && hit) breakBlock(hit);
    if (clicks.placeBlock && hit) placeBlock({ x: hit.x + hit.face.x, y: hit.y + hit.face.y, z: hit.z + hit.face.z });

    const slid = slider.update(dt, run.tilt, run.tiltDirX, run.tiltDirZ);
    if (slid > 0) {
      run.score += slid * POINTS.slide;
      banners.event('SLIDING!', 'hot', 1.2);
      balance.recompute(body.x, body.z);
    }

    run.camYaw = controls.state.yaw;
    run.slot = controls.state.slot;

    // Win: the eye reaches the ring, wherever the lean has carried it.
    const headWorld = view.toWorld(body.x, body.y + PLAYER.eye, body.z);
    if (anchor.touchesWorld(headWorld)) {
      finish(true, 'You climbed to the sky-anchor and touched the ring.', 'ring');
      return;
    }

    // The three ways to lose, each with its own cause for the debrief to name.
    if (Math.abs(run.tilt) > TILT.limit) {
      finish(false, 'The island capsized past 40° and tipped you into the clouds.', 'tilt');
      return;
    }
    if (balance.state.altitude <= LIFT.cloudLine + 1.5) {
      finish(false, 'The island sank below the cloud line under its own weight.', 'sink');
      return;
    }
    if (run.remaining <= 0) {
      finish(false, 'The sun set before you reached the ring.', 'time');
      return;
    }

    if (!tookSecondDawn && day.state.time >= DAY.secondDawn) {
      tookSecondDawn = true;
      offerUpgrade(2);
      firstPersonCamera();
      return;
    }

    firstPersonCamera();
    standingMood();

    sampleClock += dt;
    if (sampleClock >= 2) {
      sampleClock = 0;
      run.samples.push({ t: run.elapsed, h: Math.min(RING, run.maxHeight), d: Math.abs(run.tilt) });
    }
  }

  function frame() {
    const shown = run.mode === MODE.build || run.mode === MODE.won || run.mode === MODE.lost;
    if (shown) {
      run.slot = controls.state.slot;
      // The weight lens reads the island itself: sum the real block weights on either side of the
      // pivot, with the same table the hotbar and the ghost use.
      const dirX = Number.isFinite(run.tiltDirX) ? run.tiltDirX : 1;
      const dirZ = Number.isFinite(run.tiltDirZ) ? run.tiltDirZ : 0;
      let high = 0;
      let low = 0;
      world.each((id, x, y, z) => {
        const w = BLOCKS[id]?.weight ?? 0;
        if ((x + 0.5) * dirX + (z + 0.5) * dirZ < 0) high += w;
        else low += w;
      });
      run.highTons = high * 10;
      run.lowTons = low * 10;
      hud.update(run);
      // The world labels follow the live camera, so a lean during the shot moves them and a staged
      // frame lands them exactly where the block and the orb are.
      const pts = guides.points();
      chips.setCom(pts.com, run.tilt, run.tiltDirX, run.tiltDirZ);
      chips.setPreview(preview.info());
      // The goal's own tag, and the risk pinned to the low rim once the lean is serious.
      const ringAt = anchor.group.position;
      chips.setRing({ x: ringAt.x, y: ringAt.y - 5.1, z: ringAt.z });
      const lean = Math.abs(run.tilt);
      // view.toWorld hands back one shared vector, so copy each point before asking for the next.
      // A staged still may place the warning itself (run.tipPoint), since only it knows where the
      // island sits in its own frame and which part of the rim the label should not cover.
      const tipAt = lean >= 20
        ? (run.tipPoint ?? view.toWorld(run.tiltDirX * 8.5, 2.5, run.tiltDirZ * 8.5))
        : null;
      chips.setTipping(tipAt ? { angle: lean, point: { x: tipAt.x, y: tipAt.y, z: tipAt.z } } : null);
      // The camera may have moved this step; pin the labels with its current matrices, not last frame's.
      view.syncCamera();
      chips.place(view);
    } else {
      chips.clear();
      if (!run.cameraStaged) orbitCamera();
    }
    if (run.mode === MODE.title) view.applyTilt(0, 1, 0, 0);
    banners.update(1 / 60);
    view.render();
  }

  // No pointer lock here: the daybreak cards come up first, and the lock is taken when the build begins.
  screens.title.onBegin(() => start());
  screens.upgrade.onPick((choice) => takeUpgrade(choice));
  screens.debrief.onAgain(() => {
    screens.debrief.hide();
    start();
  });

  showHud(false);

  return {
    run, world, view, balance, day, player, controls, screens, slider, banners, hud, anchor,
    guides, preview, chips,
    step, frame, start, reset, finish, offerUpgrade,
    blocksUp: BLOCKS_UP,
    mode: () => run.mode,
    heightToRing: BLOCKS_UP,
    blocks: BLOCKS,
  };
}
