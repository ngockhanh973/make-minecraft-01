// The title card: the name, the one-breath rules, the four counted numbers, the controls, the ways
// to lose in words, the best run so far and the start button. It never owns game state; the rules
// module tells it what the best run is and listens for the begin click.
// The one-line summary at the top and the four counts below are filled from config, so the title,
// the HUD plate and the debrief all quote the same hotbar size, ring height and day length.
import { HOTBAR } from './blockWeights.js';
import { DAY, RING } from './config.js';

export function createTitleScreen(root) {
  const titleLine = root.querySelector('#titleLine');
  const bestLine = root.querySelector('#bestLine');
  const lossLine = root.querySelector('#lossLine');
  const beginBtn = root.querySelector('#beginBtn');
  let begin = () => {};

  beginBtn.addEventListener('click', () => begin());

  /** Reveal the card and fill in the record of the best run so far (score, height, fastest win). */
  function show(best) {
    const record = best ?? { score: 0, time: '', height: 0 };
    titleLine.textContent = `${HOTBAR.length} blocks · ring ${RING} · ${Math.round(DAY.length / 60)} minutes`;

    const parts = [];
    if (record.score) parts.push(`Best score ${record.score}`);
    if (record.height) parts.push(`best height ${Math.round(record.height)}/${RING}`);
    if (record.time) parts.push(`fastest win ${record.time}`);
    bestLine.textContent = parts.length ? parts.join(' · ') : 'No island built yet';
    lossLine.textContent = 'You lose three ways: capsize past 40°, sink below the clouds, or let the sun set before the ring.';
    root.classList.remove('hidden');
  }

  function hide() {
    root.classList.add('hidden');
  }

  return { show, hide, onBegin: (fn) => { begin = fn; } };
}
