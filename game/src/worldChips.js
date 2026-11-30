// The two labels that tie the HUD to the world: the centre-of-mass readout that hangs beside the
// orb (live angle, and which way the island falls), and the ghost placement's promise ("31.4° →
// 24.0° · −7.4° STABILIZE!"). HTML on purpose — the numbers stay crisp and the voice matches the
// rest of the HUD — pinned to world points by projecting them through the live camera each frame.
export function createWorldChips(root) {
  const comEl = root.querySelector('#comChip');
  const previewEl = root.querySelector('#previewChip');
  const ringEl = root.querySelector('#ringChip');
  const tippingEl = root.querySelector('#tippingChip');
  const emberEl = root.querySelector('#emberChip');
  const ghostEl = root.querySelector('#ghostChip');
  const vector = { x: 0, y: 0 };

  let com = null;      // { point, angle, side }
  let preview = null;  // tiltPreview's info object (or null)
  let ring = null;     // world point just under the sky-anchor ring
  let tipping = null;  // { point, angle } while the lean is dangerous
  let ember = null;   // the falling block's own callout, staged with the gameplay still
  let ghost = false;  // the warning character, drawn beside the tipping tag
  let comKey = '';
  let previewKey = '';
  let tippingKey = '';
  // A staged still can keep only the labels it is telling a story with; the live HUD never does.
  let quiet = false;

  ringEl.innerHTML = '<b>RING 40</b>';

  const DIRS = ['FALLS EAST', 'FALLS SOUTH', 'FALLS WEST', 'FALLS NORTH'];

  function sideOf(dirX, dirZ) {
    if (Math.abs(dirX) >= Math.abs(dirZ)) return dirX >= 0 ? DIRS[0] : DIRS[2];
    return dirZ >= 0 ? DIRS[1] : DIRS[3];
  }

  /** The orb's label: the angle it is riding at and the side it is being pulled toward. */
  function setCom(point, angle, dirX, dirZ) {
    com = point ? { point, angle: Math.abs(angle), side: sideOf(dirX, dirZ) } : null;
    if (!com || quiet) {
      comEl.classList.add('hidden');
      return;
    }
    const key = `${com.angle.toFixed(1)}|${com.side}`;
    if (key !== comKey) {
      comKey = key;
      comEl.innerHTML = '';
      const big = document.createElement('b');
      big.textContent = `${com.angle.toFixed(1)}°`;
      const small = document.createElement('span');
      small.textContent = `centre of mass · ${com.side}`;
      comEl.append(big, small);
    }
  }

  /** The ghost block's label: the lean before, the lean after, and the verdict. */
  function setPreview(info) {
    preview = info;
    if (!info || quiet) {
      previewEl.classList.add('hidden');
      return;
    }
    const key = `${info.name}|${info.from.toFixed(1)}|${info.to.toFixed(1)}|${info.tone}|${info.counter}`;
    if (key === previewKey) return;
    previewKey = key;

    const sign = info.delta < 0 ? '−' : '+';
    const verdict = info.tone === 'good' ? 'STABILIZE!' : info.tone === 'bad' ? 'TIP OVER!' : 'NO CHANGE';

    previewEl.className = `chip preview ${info.tone}`;
    previewEl.innerHTML = '';
    const big = document.createElement('b');
    const small = document.createElement('span');

    if (info.counter) {
      // Holding an anchor or a balloon: the tilt you will get, then exactly how much the block
      // pulls back (or lifts) and by how many degrees. Both numbers read before the right click.
      const kg = info.kg.toLocaleString('en-US');
      big.textContent = `→ ${info.to.toFixed(1)}°`;
      small.textContent = `COUNTERWEIGHT ${info.lift ? '+' : '−'}${kg} kg${info.lift ? ' LIFT' : ''} → ${sign}${Math.abs(info.delta).toFixed(1)}°`;
    } else {
      const unit = info.lift ? 'lift' : 't';
      big.textContent = `${info.from.toFixed(1)}° → ${info.to.toFixed(1)}°`;
      small.textContent = `${info.name} [${info.weight}${unit}] · ${sign}${Math.abs(info.delta).toFixed(1)}° ${verdict}`;
    }
    previewEl.append(big, small);
  }

  /** Pin the "RING 40" tag under the gold ring, so the goal is named in the world. */
  function setRing(point) {
    ring = point;
    ringEl.classList.toggle('hidden', !point);
  }

  /** A red warning pinned to the low rim once the island is leaning dangerously. */
  function setTipping(info) {
    tipping = info;
    if (!info) {
      tippingEl.classList.add('hidden');
      return;
    }
    const key = info.angle.toFixed(0);
    if (key !== tippingKey) {
      tippingKey = key;
      tippingEl.innerHTML = '';
      const big = document.createElement('b');
      big.textContent = 'TIPPING!';
      const small = document.createElement('span');
      // The number travels with the label, so "25°" is readable even at thumbnail size.
      small.textContent = `TILT ${key}° →`;
      tippingEl.append(big, small);
    }
  }

  /** "EMBER +24 t / FALLING HIGH", pinned to the block that is falling onto the high side. */
  function setEmber(info) {
    ember = info;
    if (!info) {
      emberEl.classList.add('hidden');
      return;
    }
    emberEl.innerHTML = '';
    const big = document.createElement('b');
    big.textContent = `EMBER +${info.tons} t`;
    const small = document.createElement('span');
    small.textContent = 'FALLING HIGH';
    emberEl.append(big, small);
    emberEl.classList.remove('hidden');
  }

  /** Show the warning ghost; it is positioned beside the tipping tag when both are drawn. */
  function setGhost(on) {
    ghost = Boolean(on);
    ghostEl.classList.toggle('hidden', !ghost);
  }

  function project(point, view) {
    const w = view.renderer.domElement.clientWidth || window.innerWidth;
    const h = view.renderer.domElement.clientHeight || window.innerHeight;
    const p = new view.THREE.Vector3(point.x, point.y, point.z).project(view.camera);
    vector.x = (p.x * 0.5 + 0.5) * w;
    vector.y = (-p.y * 0.5 + 0.5) * h;
    return { x: vector.x, y: vector.y, behind: p.z > 1 };
  }

  /** Pin without clamping: a tag whose world point is off frame simply hides. */
  function pinExact(el, at, view) {
    const w = view.renderer.domElement.clientWidth || window.innerWidth;
    const h = view.renderer.domElement.clientHeight || window.innerHeight;
    const outside = at.behind || at.x < 0 || at.x > w || at.y < 0 || at.y > h;
    el.classList.toggle('hidden', outside);
    if (outside) return;
    el.style.left = `${Math.round(at.x)}px`;
    el.style.top = `${Math.round(at.y)}px`;
  }

  /** Keep a label inside the frame even when its world point rides off an edge. */
  function pin(el, at, view) {
    const w = view.renderer.domElement.clientWidth || window.innerWidth;
    const h = view.renderer.domElement.clientHeight || window.innerHeight;
    const half = (el.offsetWidth || 220) / 2 + 8;
    // A chip's transform lifts it clear above its point (translate(-50%, -100% - 12px)), so the
    // clamp has to account for its own height or a high tag is cropped by the top edge.
    const lift = (el.offsetHeight || 44) + 20;
    const bottom = h - 16;
    const x = Math.min(w - half, Math.max(half, at.x));
    const y = Math.max(lift, Math.min(bottom, at.y));
    el.style.left = `${Math.round(x)}px`;
    el.style.top = `${Math.round(y)}px`;
    el.classList.toggle('hidden', at.behind);
  }

  /** Place both labels at their world points; call once per painted frame. */
  function place(view) {
    if (com) pin(comEl, project(com.point, view), view);
    if (preview) pin(previewEl, project(preview.point, view), view);
    if (ring) pinExact(ringEl, project(ring, view), view);
    if (tipping) pin(tippingEl, project(tipping.point, view), view);
    if (ember) pin(emberEl, project(ember.point, view), view);
    if (ghost) {
      // Beside the red warning, its arrow pointing at the tag: the threat has a face.
      const box = tippingEl.getBoundingClientRect();
      const drawn = !tippingEl.classList.contains('hidden') && box.width > 0;
      ghostEl.classList.toggle('hidden', !drawn);
      if (drawn) {
        ghostEl.style.left = `${Math.round(box.left - 88)}px`;
        ghostEl.style.top = `${Math.round(box.top - 16)}px`;
      }
    }
    comEl.style.marginLeft = '0px';
    if (com && preview) {
      // The ghost and the orb often sit a block apart, which stacks their labels on top of each
      // other. Nudge the orb's readout to the right of the ghost's promise instead of over it.
      const a = comEl.getBoundingClientRect();
      const b = previewEl.getBoundingClientRect();
      const overlaps = a.left < b.right + 8 && a.right > b.left - 8 && a.top < b.bottom && a.bottom > b.top;
      if (overlaps) comEl.style.marginLeft = `${Math.round(b.right - a.left + 10)}px`;
    }
  }

  /** Show only the ring tag and the tipping tag (the staged gameplay still). */
  function setQuiet(on) {
    quiet = on;
    if (on) {
      comEl.classList.add('hidden');
      previewEl.classList.add('hidden');
    }
  }

  function clear() {
    setCom(null, 0, 0, 0);
    setPreview(null);
    setTipping(null);
    setEmber(null);
    setGhost(false);
  }

  return { setCom, setPreview, setRing, setTipping, setEmber, setGhost, setQuiet, place, clear };
}
