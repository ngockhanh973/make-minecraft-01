// The in-play HUD. It reads the run object straight (the game keeps it current every step) and only
// touches the DOM: height against the ring, the sun clock, score, the hotbar, the standing goal line
// and the big tilt dial. The dial's pixels come from tiltMeter.js.
import { BLOCKS, HOTBAR } from './blockWeights.js';
import { RING } from './config.js';
import { createTiltMeter } from './tiltMeter.js';

// The HUD prints height as "n / 40" using the same RING constant the win check uses, so the title
// screen and the goal plate can never disagree about how far up the sky-anchor hangs.
const BLOCKS_UP = RING;

function stamp(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function createHud(root) {
  const el = {
    height: root.querySelector('#heightValue'),
    clock: root.querySelector('#clockValue'),
    day: root.querySelector('#dayTag'),
    score: root.querySelector('#scoreValue'),
    sunFill: root.querySelector('#sunFill'),
    sunIcon: root.querySelector('#sunIcon'),
    hotbar: root.querySelector('#hotbar'),
    goal: root.querySelector('#goalValue'),
    side: root.querySelector('#tiltSide'),
  };
  const meter = createTiltMeter(root.querySelector('#tiltCanvas'));

  const slots = HOTBAR.map((id, index) => {
    const block = BLOCKS[id];
    const slot = document.createElement('div');
    slot.className = 'slot';
    const key = document.createElement('span');
    key.className = 'key';
    key.textContent = String(index + 1);
    const swatch = document.createElement('span');
    swatch.className = 'swatch';
    swatch.style.background = block.base;
    const name = document.createElement('span');
    name.textContent = block.name;
    slot.append(key, swatch, name);
    el.hotbar.appendChild(slot);
    return slot;
  });

  function update(run) {
    const climbed = Math.max(0, Math.round(run.height));
    // A player standing on the tower can be a hair above the ring's height; clamp so "41 / 40"
    // never appears before the touch registers.
    el.height.textContent = String(Math.min(BLOCKS_UP, climbed));
    el.score.textContent = String(Math.round(run.score));
    el.clock.textContent = stamp(run.remaining);
    el.day.textContent = `Day ${run.dawn} · ${run.phase}`;
    const progress = Math.min(1, Math.max(0, run.progress));
    el.sunFill.style.width = `${progress * 100}%`;
    el.sunIcon.style.left = `${progress * 100}%`;
    el.goal.textContent = climbed >= BLOCKS_UP - 2 ? 'Touch the ring!' : 'Reach the ring';

    let side = 'LEVEL';
    if (Math.abs(run.tilt) >= 2) {
      if (run.tiltDirX > 0.35) side = 'FALLS EAST';
      else if (run.tiltDirX < -0.35) side = 'FALLS WEST';
      else side = run.tiltDirZ > 0 ? 'FALLS SOUTH' : 'FALLS NORTH';
    }
    el.side.textContent = side;

    slots.forEach((slot, index) => slot.classList.toggle('active', index === run.slot));
    meter.draw(run.tilt, run.tiltDirX, run.tiltDirZ, run.camYaw);
  }

  return { update, meter, blocksUp: BLOCKS_UP };
}
