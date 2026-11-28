// The title card: the name, the one-breath rules, the four counted numbers, the controls, the ways
// to lose in words, the best run so far and the start button. It never owns game state; the rules
// module tells it what the best run is and listens for the begin click.
export function createTitleScreen(root) {
  const bestLine = root.querySelector('#bestLine');
  const lossLine = root.querySelector('#lossLine');
  const beginBtn = root.querySelector('#beginBtn');
  let begin = () => {};

  beginBtn.addEventListener('click', () => begin());

  function show(best) {
    const record = best ?? { score: 0, time: '' };
    if (!record.score && !record.time) {
      bestLine.textContent = 'No island built yet';
    } else {
      const time = record.time ? ` · best time ${record.time}` : '';
      bestLine.textContent = `Best score ${record.score}${time}`;
    }
    lossLine.textContent = 'You lose three ways: capsize past 40°, sink below the clouds, or let the sun set before the ring.';
    root.classList.remove('hidden');
  }

  function hide() {
    root.classList.add('hidden');
  }

  return { show, hide, onBegin: (fn) => { begin = fn; } };
}
