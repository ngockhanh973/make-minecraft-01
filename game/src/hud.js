// The in-play HUD: goal and height, the sun clock, the score, the hotbar with the seven blocks, and
// the big tilt dial. Every number is set here; the dial itself is painted by tiltMeter.js.
import { BLOCKS, HOTBAR } from './blockWeights.js';
import { RING_HEIGHT } from './config.js';
import { createTiltMeter } from './tiltMeter.js';

const BLOCKS_TO_RING = RING_HEIGHT - 1;

function clock(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function createHud(root) {
  const els = {
    height: root.querySelector('#heightValue'),
    clock: root.querySelector('#clockValue'),
    day: root.querySelector('#dayTag'),
    score: root.querySelector('#scoreValue'),
    fill: root.querySelector('#sunFill'),
    icon: root.querySelector('#sunIcon'),
    hotbar: root.querySelector('#hotbar'),
    goal: root.querySelector('#goalValue'),
    tiltSide: root.querySelector('#tiltSide'),
  };
  const meter = createTiltMeter(root.querySelector('#tiltCanvas'));

  const slots = HOTBAR.map((id, index) => {
    const block = BLOCKS[id];
    const el = document.createElement('div');
    el.className = 'slot';
    el.innerHTML = `<span class="key">${index + 1}</span><span class="swatch" style="background:${block.colour}"></span><span>${block.name}</span>`;
    els.hotbar.appendChild(el);
    return el;
  });

  function update(run) {
    els.height.textContent = `${Math.max(0, run.height).toFixed(0)} / ${BLOCKS_TO_RING}`;
    els.score.textContent = String(Math.round(run.score));
    els.clock.textContent = clock(run.remaining);
    els.day.textContent = `Day ${run.dawn} · ${run.phase}`;
    const p = Math.min(1, run.progress);
    els.fill.style.width = `${p * 100}%`;
    els.icon.style.left = `${p * 100}%`;
    els.goal.textContent = run.height >= BLOCKS_TO_RING - 1 ? 'Touch the ring!' : 'Reach the ring';
    const side = run.tiltDirX > 0.35 ? 'FALLS EAST' : run.tiltDirX < -0.35 ? 'FALLS WEST' : run.tiltDirZ > 0 ? 'FALLS SOUTH' : 'FALLS NORTH';
    els.tiltSide.textContent = Math.abs(run.tilt) < 2 ? 'LEVEL' : side;
    slots.forEach((el, index) => el.classList.toggle('active', index === run.slot));
    meter.draw(run.tilt, run.tiltDirX, run.tiltDirZ, run.camYaw);
  }

  return { update, meter };
}
