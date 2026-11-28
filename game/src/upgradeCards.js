// The daybreak choice: one pick from three island upgrades, every number exact and every cost real.
// A family taken a second time upgrades its effect and pays a set bonus, and the card says which
// numbers you will get before you commit. Applying the pick is game.js's job.
// Anchor Chain is the one card that can be unaffordable; it is disabled with the shortfall printed
// rather than hidden, so the price of stability is always visible.

export const FAMILIES = {
  balloon: {
    tag: 'LIFT',
    family: 'Balloon Cluster',
    icon: '◎',
    cost: 10,
    // A balloon's price is a small score penalty, not a gate: it is offered even at zero score.
    needsScore: false,
    first: { numbers: '+30% lift on the falling side · −10 score', line: 'A cluster tied to the side the island leans toward; that side weighs 30% less.' },
    again: { numbers: '+60% lift total on that side · −10 score', line: 'A second cluster doubles the lift on the same side.' },
    setBonus: 'SET 2/2: +60% lift total on that side.',
  },
  anchor: {
    tag: 'STABILITY',
    family: 'Anchor Chain',
    icon: '⚓',
    cost: 100,
    needsScore: true,
    first: { numbers: 'Lean −5° immediately · −100 score', line: 'A chain bites the rim and takes five degrees of lean off right now.' },
    again: { numbers: 'Lean −8° immediately · −100 score', line: 'The chain tightens: eight degrees off the lean instead of five.' },
    setBonus: 'SET 2/2: −8° instead of −5°.',
  },
  sun: {
    tag: 'TIME',
    family: 'Extra Sunlight',
    icon: '☀',
    cost: 0,
    first: { numbers: '+2:00 on the clock · free', line: 'The sun lingers above the cloud sea, giving you two more minutes.' },
    again: { numbers: '+3:30 on the clock · free', line: 'The sun lingers much longer: three and a half more minutes.' },
    setBonus: 'SET 2/2: +3:30 instead of +2:00.',
  },
};

const DEAL_ORDER = ['balloon', 'anchor', 'sun'];

function line(text, className) {
  const node = document.createElement('div');
  node.className = className;
  node.textContent = text;
  return node;
}

export function createUpgradePicker(root, cardsEl, metaEl, scoreEl) {
  let pick = () => {};

  /** Deal the three cards for `dawn`, naming the side the island is falling toward. */
  function show({ dawn, score, counts, side }) {
    cardsEl.textContent = '';
    metaEl.textContent = `Dawn ${dawn} · take one island upgrade`;
    scoreEl.textContent = `Score ${Math.round(score)}`;
    const sideName = side >= 0 ? 'east' : 'west';

    DEAL_ORDER.forEach((key) => {
      const def = FAMILIES[key];
      const taken = counts[key] ?? 0;
      const repeats = taken > 0;
      const effect = repeats ? def.again : def.first;
      const affordable = !def.needsScore || score >= def.cost;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'ucard';
      card.disabled = !affordable;

      card.append(line(`${def.tag} · ${repeats ? `taken ${taken}×` : 'new'}`, 'fam'));
      card.append(line(def.icon, 'ico'));
      const title = document.createElement('h3');
      title.textContent = def.family;
      card.append(title);
      const numbers = key === 'balloon' ? effect.numbers.replace('the falling side', `the ${sideName} side`) : effect.numbers;
      card.append(line(numbers, 'num'));
      const desc = key === 'balloon' ? effect.line.replace('the side the island leans toward', `the ${sideName} side`) : effect.line;
      card.append(line(desc, 'desc'));
      card.append(line(repeats ? def.setBonus : 'Pick this again later for the 2/2 set bonus', repeats ? 'set' : 'set off'));
      if (!affordable) card.append(line(`Needs ${def.cost} score — you have ${Math.round(score)}`, 'set off'));

      card.addEventListener('click', () => {
        if (!affordable) return;
        root.classList.add('hidden');
        pick({ key, side: side >= 0 ? 1 : -1, cost: def.cost, taken });
      });
      cardsEl.appendChild(card);
    });

    root.classList.remove('hidden');
  }

  function hide() {
    root.classList.add('hidden');
  }

  return { show, hide, onPick: (fn) => { pick = fn; } };
}
