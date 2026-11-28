// First-person input: pointer lock for looking, WASD to walk, Shift to sprint, Space to jump, digits
// 1-7 for the hotbar, left click to break and right click to place. It records intent only; the game
// asks for it once per step and the one-shot clicks are consumed on the way out.
// Escape is reported as a one-shot pause request, so the page decides what pause means.
import { HOTBAR } from './blockWeights.js';

/** Radians of yaw or pitch per pixel of mouse movement. */
const LOOK = 0.0024;
const PITCH_LIMIT = 1.45;

export function createControls(canvas) {
  const held = new Set();
  const state = { yaw: 0, pitch: 0, locked: false, slot: 0, breakQueued: false, placeQueued: false, pauseQueued: false };

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Escape') state.pauseQueued = true;
    const digit = /^Digit([1-7])$/.exec(event.code);
    if (digit) state.slot = Number(digit[1]) - 1;
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
    held.add(event.code);
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());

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
    state.yaw -= event.movementX * LOOK;
    state.pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, state.pitch - event.movementY * LOOK));
  });

  function lock() {
    if (document.pointerLockElement !== canvas) canvas.requestPointerLock?.();
  }

  /** Walking direction in island-local space, normalised, from the keys held. */
  function wish() {
    const forward = (held.has('KeyW') || held.has('ArrowUp') ? 1 : 0) - (held.has('KeyS') || held.has('ArrowDown') ? 1 : 0);
    const strafe = (held.has('KeyD') || held.has('ArrowRight') ? 1 : 0) - (held.has('KeyA') || held.has('ArrowLeft') ? 1 : 0);
    if (!forward && !strafe) return { x: 0, z: 0 };
    const sin = Math.sin(state.yaw);
    const cos = Math.cos(state.yaw);
    const x = -sin * forward + cos * strafe;
    const z = -cos * forward - sin * strafe;
    const len = Math.hypot(x, z) || 1;
    return { x: x / len, z: z / len };
  }

  function takeClicks() {
    const out = { breakBlock: state.breakQueued, placeBlock: state.placeQueued };
    state.breakQueued = false;
    state.placeQueued = false;
    return out;
  }

  function takePause() {
    const paused = state.pauseQueued;
    state.pauseQueued = false;
    return paused;
  }

  return {
    state,
    lock,
    wish,
    takeClicks,
    takePause,
    jump: () => held.has('Space'),
    sprint: () => held.has('ShiftLeft') || held.has('ShiftRight'),
    selected: () => HOTBAR[state.slot],
    isLocked: () => state.locked,
  };
}
