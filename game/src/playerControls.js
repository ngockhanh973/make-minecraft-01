// Keyboard and pointer for a first-person builder: pointer lock for the mouse look, WASD to walk,
// Shift to sprint, Space to jump, 1–7 for the block, left click to break and right click to place.
// It only records intent; the game reads it once per frame and clears the one-shot clicks.
import { HOTBAR } from './blockWeights.js';

const LOOK_SENSITIVITY = 0.0024;

export function createPlayerControls(canvas) {
  const keys = new Set();
  const state = {
    yaw: 0,
    pitch: 0,
    locked: false,
    breakQueued: false,
    placeQueued: false,
    slot: 0,
    pauseQueued: false,
  };

  function down(code) {
    keys.add(code);
  }

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Escape') state.pauseQueued = true;
    const digit = /^Digit([1-7])$/.exec(event.code);
    if (digit) state.slot = Number(digit[1]) - 1;
    if (event.code === 'Space') event.preventDefault();
    down(event.code);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('mousedown', (event) => {
    if (!state.locked) return;
    if (event.button === 0) state.breakQueued = true;
    if (event.button === 2) state.placeQueued = true;
  });
  document.addEventListener('pointerlockchange', () => {
    state.locked = document.pointerLockElement === canvas;
  });
  document.addEventListener('mousemove', (event) => {
    if (!state.locked) return;
    state.yaw -= event.movementX * LOOK_SENSITIVITY;
    state.pitch -= event.movementY * LOOK_SENSITIVITY;
    state.pitch = Math.max(-1.45, Math.min(1.45, state.pitch));
  });

  function lock() {
    if (document.pointerLockElement !== canvas) canvas.requestPointerLock?.();
  }

  /** Local-space walking direction from the held keys, normalised. */
  function wish() {
    const forward = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
    const strafe = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
    if (forward === 0 && strafe === 0) return { x: 0, z: 0 };
    const sin = Math.sin(state.yaw);
    const cos = Math.cos(state.yaw);
    const x = -sin * forward + cos * strafe;
    const z = -cos * forward - sin * strafe;
    const len = Math.hypot(x, z) || 1;
    return { x: x / len, z: z / len };
  }

  function takeClicks() {
    const clicks = { breakBlock: state.breakQueued, placeBlock: state.placeQueued };
    state.breakQueued = false;
    state.placeQueued = false;
    return clicks;
  }

  function takePause() {
    const paused = state.pauseQueued;
    state.pauseQueued = false;
    return paused;
  }

  return {
    state,
    keys,
    lock,
    wish,
    takeClicks,
    takePause,
    jump: () => keys.has('Space'),
    sprint: () => keys.has('ShiftLeft') || keys.has('ShiftRight'),
    selected: () => HOTBAR[state.slot],
    isLocked: () => state.locked,
  };
}
