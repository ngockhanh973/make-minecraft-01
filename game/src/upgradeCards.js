// The daybreak choice: three cards, one pick, exact numbers and a real cost. The numbers are fixed
// here and applied in game.js: Balloon Cluster lifts the heavy side by 30% for 10 score, Anchor
// Chain takes 5 degrees off the lean for 100 score, Extra Sunlight adds two minutes for free.
// Taking one family twice pays a set bonus, and the card says so before you pick it.

export const UPGRADE_FAMILIES = {
  balloon: {
    family: 'Balloon Cluster',
    tag: 'LIFT',
    icon: '◎',
    numbers: '+30% lift on the heavy side · −10 score',
    desc: 'A cluster of balloons is tied to the side the island is falling toward. That side\'s weight leans 30% less.',
    setBonus: 'SET 2/2: lift +60% total on that side.',
    setNumbers: '+60% lift total · −10 score',
    cost: 10,
  },
  anchor: {
    family: 'Anchor Chain',
    tag: 'STABILITY',
    icon: '⚓',
    numbers: 'Tilt −5° at once, and −5° from every later lean · −100 score',
    desc: 'A chain of anchors bites the island\'s rim and holds it. The lean you carry drops by five degrees immediately.',
    setBonus: 'SET 2/2: a further −3° of lean.',
    setNumbers: 'Tilt −8° total · −100 score',
    cost: 100,
  },
  sun: {
    family: 'Extra Sunlight',
    tag: 'TIME',
    icon: '☀',
    numbers: '+2:00 on the clock · free',
    desc: 'The sun lingers above the cloud sea. Two extra minutes to climb, no score spent.',
    setBonus: 'SET 2/2: +1:30 more on the clock.',
    setNumbers: '+3:30 total on the clock · free',
    cost: 0,
  },
};

const ORDER = ['balloon', 'anchor', 'sun'];

export function createUpgradePicker(root, cardsEl, metaEl, scoreEl) {
  let onPick = () => {};
  let dealt = 0;

  function show({ dawn, score, counts, side }) {
    dealt = dawn;
    cardsEl.textContent = '';
    metaEl.textContent = `Dawn ${dawn} · pick one upgrade for the island`;
    scoreEl.textContent = `Score ${Math.round(score)}`;

    for (const key of ORDER) {
      const def = UPGRADE_FAMILIES[key];
      const taken = counts[key] ?? 0;
      const becomesSet = taken >= 1;
      const afford = score >= def.cost;
      const sideName = side > 0 ? 'east' : 'west';
      const numbers = becomesSet ? def.setNumbers : def.numbers;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'ucard';
      card.disabled = !afford;

      const fam = document.createElement('div');
      fam.className = 'fam';
      fam.textContent = `${def.tag} · ${taken > 0 ? `taken ${taken}×` : 'new'}`;
      const icon = document.createElement('div');
      icon.className = 'ico';
      icon.textContent = def.icon;
      const title = document.createElement('h3');
      title.textContent = def.family;
      const num = document.createElement('div');
      num.className = 'num';
      num.textContent = key === 'balloon' ? numbers.replace('the heavy side', `the ${sideName} side`) : numbers;
      const desc = document.createElement('div');
      desc.className = 'desc';
      desc.textContent = key === 'balloon' ? `${def.desc.replace('the side the island is falling toward', `the ${sideName} side`)} ${becomesSet ? '' : ''}` : def.desc;
      const set = document.createElement('div');
      set.className = becomesSet ? 'set' : 'set off';
      set.textContent = becomesSet ? def.setBonus : 'Pick again for the 2/2 set bonus';
      if (becomesSet) {
        const badge = document.createElement('div');
        badge.className = 'fam';
        badge.textContent = 'SET BONUS';
        card.append(badge);
      }
      if (!afford) {
        const need = document.createElement('div');
        need.className = 'set off';
        need.textContent = `Needs ${def.cost} score — you have ${Math.round(score)}`;
        card.append(need);
      }

      card.append(fam, icon, title, num, desc, set);
      card.addEventListener('click', () => {
        if (card.disabled) return;
        root.classList.add('hidden');
        onPick({ key, side: side > 0 ? 1 : -1, taken, cost: def.cost });
      });
      cardsEl.appendChild(card);
    }

    root.classList.remove('hidden');
    metaEl.textContent = `Dawn ${dawn} · pick one upgrade for the island`;
  }

  function hide() {
    root.classList.add('hidden');
  }

  return { show, hide, onPick: (cb) => { onPick = cb; } };
}
