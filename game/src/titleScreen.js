// The title card: the name, the rules in one breath, the four counted numbers (7 block types,
// 3 ways to lose, 1 island, 40 blocks to the ring), the controls, and the start button.
export function createTitleScreen(root) {
  const bestLine = root.querySelector('#bestLine');
  const begin = root.querySelector('#beginBtn');
  let onBegin = () => {};

  begin.addEventListener('click', () => onBegin());

  function show(best) {
    root.classList.remove('hidden');
    if (!best || (!best.score && !best.time)) {
      bestLine.textContent = 'No island built yet';
    } else {
      bestLine.textContent = `Best score ${best.score}${best.time ? ` · best time ${best.time}` : ''}`;
    }
  }

  function hide() {
    root.classList.add('hidden');
  }

  return { show, hide, onBegin: (cb) => { onBegin = cb; } };
}
