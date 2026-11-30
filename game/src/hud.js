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

/**
 * One block's weight in kg, on the same scale as the ghost's [42t] label: one weight unit is ten
 * tonnes. A minus is lift, because a balloon pulls its side up instead of down.
 */
function mass(weight) {
  const kg = Math.round(Math.abs(weight) * 10000).toLocaleString('en-US');
  return `${weight < 0 ? '−' : ''}${kg} kg`;
}

/**
 * The same weight cut down to tonnes, for the tag under a hotbar swatch: "10 t" … "42 t". Seven of
 * these sit side by side, so the label has to stay short enough to fit a 42 px slot.
 */
function massShort(weight) {
  const tonnes = (Math.abs(weight) * 10).toLocaleString('en-US', { maximumFractionDigits: 1 });
  return `${weight < 0 ? '−' : ''}${tonnes} t`;
}

/** What the block in hand does to the island, in one phrase the callout can print. */
const EFFECT = {
  Turf: 'a flat deck, barely tips it',
  Slate: 'heavy footing',
  Dune: 'light, but it slips',
  Balloon: 'lifts the high side',
  Anchor: 'pulls the high side down',
  Crystal: 'near weightless, scores high up',
  Ember: 'heavy, scores high up',
};

export function createHud(root) {
  const el = {
    height: root.querySelector('#heightValue'),
    heightFill: root.querySelector('#heightFill'),
    clock: root.querySelector('#clockValue'),
    day: root.querySelector('#dayTag'),
    score: root.querySelector('#scoreValue'),
    sunFill: root.querySelector('#sunFill'),
    sunIcon: root.querySelector('#sunIcon'),
    hotbar: root.querySelector('#hotbar'),
    callout: root.querySelector('#weightCallout'),
    goal: root.querySelector('#goalValue'),
    side: root.querySelector('#tiltSide'),
    tiltDegrees: root.querySelector('#tiltDegrees'),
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
    name.className = 'name';
    name.textContent = block.name;
    const kg = document.createElement('span');
    kg.className = `mass${block.weight < 0 ? ' lift' : ''}`;
    kg.textContent = massShort(block.weight);
    slot.append(key, swatch, name, kg);
    el.hotbar.appendChild(slot);
    return slot;
  });

  let calloutKey = '';

  function update(run) {
    const inHand = BLOCKS[HOTBAR[run.slot] ?? HOTBAR[0]];
    if (inHand.name !== calloutKey) {
      calloutKey = inHand.name;
      el.callout.innerHTML = '';
      const name = document.createElement('b');
      name.textContent = inHand.name;
      const kg = document.createElement('span');
      kg.className = 'kg';
      kg.textContent = mass(inHand.weight);
      const note = document.createElement('span');
      note.textContent = ` · ${EFFECT[inHand.name] ?? 'another block'}`;
      el.callout.append(name, kg, note);
    }

    const climbed = Math.max(0, Math.round(run.height));
    // A player standing on the tower can be a hair above the ring's height; clamp so "41 / 40"
    // never appears before the touch registers.
    el.height.textContent = String(Math.min(BLOCKS_UP, climbed));
    el.heightFill.style.width = `${Math.min(100, (climbed / BLOCKS_UP) * 100)}%`;
    el.score.textContent = String(Math.round(run.score));
    el.clock.textContent = stamp(run.remaining);
    el.day.textContent = `Sunset · day ${run.dawn}`;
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
    el.tiltDegrees.textContent = `${Math.round(Math.abs(run.tilt))}°`;

    slots.forEach((slot, index) => slot.classList.toggle('active', index === run.slot));
    meter.draw(run.tilt, run.tiltDirX, run.tiltDirZ, run.camYaw);
  }

  return { update, meter, blocksUp: BLOCKS_UP };
}
