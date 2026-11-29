// Boot. Builds the island and every system once, hands them to the rules, then advances the world in
// fixed 1/60 s steps and paints a frame. Pause and restart are wired here because they are about the
// page (pointer lock, overlays), not about the island. ?shot=title|play|upgrade|end stages a still.
// Losing the pointer (Escape, alt-tab, another window) always pauses, so the island never keeps
// leaning while nobody is looking.
import { createBalance } from './islandBalance.js';
import { createDayCycle } from './dayCycle.js';
import { createDebriefScreen } from './debriefScreen.js';
import { createBanners } from './hudFeedback.js';
import { MODE, createGame } from './game.js';
import { createHud } from './hud.js';
import { createIslandView } from './islandView.js';
import { createPlayerBody } from './playerBody.js';
import { createControls } from './playerControls.js';
import { createSlider } from './slidePhysics.js';
import { createSkyAnchor } from './skyAnchor.js';
import { createTitleScreen } from './titleScreen.js';
import { createTiltPreview } from './tiltPreview.js';
import { createUpgradePicker } from './upgradeCards.js';
import { createWorld } from './voxelWorld.js';
import { createWorldChips } from './worldChips.js';
import { createWorldGuides } from './worldGuides.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
/** Longest frame the loop will make up; a tab that slept for a minute does not fast-forward the sun. */
const MAX_FRAME = 0.08;

const canvas = document.getElementById('game');
const hudRoot = document.getElementById('hud');
const pauseScreen = document.getElementById('pauseScreen');

const view = createIslandView(canvas);
const world = createWorld();
view.attachWorld(world);

const balance = createBalance(world);
const slider = createSlider(view, world);
const anchor = createSkyAnchor(view);
const day = createDayCycle(view);
const player = createPlayerBody(world);
const controls = createControls(canvas);
const hud = createHud(hudRoot);
const banners = createBanners(document.getElementById('banners'), document.getElementById('toast'));
// The vertical references and the ghost placement: the two things that make the twist legible in
// motion and in a single still frame.
const guides = createWorldGuides(view);
const preview = createTiltPreview(view);
const chips = createWorldChips(hudRoot);

const screens = {
  title: createTitleScreen(document.getElementById('titleScreen')),
  upgrade: createUpgradePicker(
    document.getElementById('upgradeScreen'),
    document.getElementById('upgradeCards'),
    document.getElementById('upgradeMeta'),
    document.getElementById('upgradeScore'),
  ),
  debrief: createDebriefScreen(document.getElementById('debriefScreen')),
  pause: pauseScreen,
};

const game = createGame({ view, world, balance, slider, anchor, day, hud, banners, controls, player, screens, guides, preview, chips });
// A read-only handle for the screenshot tooling and for checking a run in the browser console.
window.__tilt = game;

function pause() {
  if (game.run.mode !== MODE.build) return;
  game.run.mode = MODE.paused;
  pauseScreen.classList.remove('hidden');
  if (document.pointerLockElement) document.exitPointerLock?.();
}

function resume() {
  if (game.run.mode !== MODE.paused) return;
  pauseScreen.classList.add('hidden');
  game.run.mode = MODE.build;
  controls.lock();
}

// Losing pointer lock means the player let go of the mouse: hold the island still until they return.
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement !== canvas) pause();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
pauseScreen.addEventListener('click', resume);
canvas.addEventListener('mousedown', () => {
  if (game.run.mode === MODE.paused) resume();
  else if (game.run.mode === MODE.build && !document.pointerLockElement) controls.lock();
});

function fit() {
  view.resize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', fit);
fit();

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

if (shot) {
  // The stills are judged on the photographed blocks and skybox, so wait for those pictures first.
  await view.assetsReady;
  // A staged screenshot frame: paint a few times so the WebGL canvas is settled, then say so.
  stageShot(shot, game);
  let painted = 0;
  const paint = () => {
    game.frame();
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paint);
} else {
  game.reset();
  game.run.mode = MODE.title;
  hudRoot.classList.add('hidden');
  screens.title.show(game.run.best);

  let previous = performance.now();
  let pending = 0;

  function tick(now) {
    requestAnimationFrame(tick);
    pending += Math.min((now - previous) / 1000, MAX_FRAME);
    previous = now;

    if (controls.takePause()) {
      if (game.run.mode === MODE.build) pause();
      else if (game.run.mode === MODE.paused) resume();
    }

    while (pending >= STEP) {
      game.step(STEP);
      pending -= STEP;
    }
    game.frame();
  }
  requestAnimationFrame(tick);
}
