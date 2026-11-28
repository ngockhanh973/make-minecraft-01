// The island's voice on screen: one standing banner that reflects how it is doing (STEADY, nothing,
// a flashing TILT WARNING), short call-outs that pop and fade (BALANCED! +50, SLIDING!, CRYSTAL
// +40), and a small cream toast for the minor things. It owns the lifetime of its own banners.
// At most three call-outs share the screen, so a run of slides refreshes the line instead of
// burying the tower under text.
export function createBanners(host, toastEl) {
  const fresh = [];
  let standing = null;
  let standingText = '';
  let toastLeft = 0;

  function bannerEl(text, kind) {
    const el = document.createElement('div');
    el.className = `banner ${kind}`;
    el.textContent = text;
    return el;
  }

  /** A short call-out. Kinds: good, hot, warn, soft. Repeats refresh instead of stacking. */
  function event(text, kind = 'good', seconds = 1.6) {
    const twin = fresh.find((item) => item.text === text && item.left > 0.6);
    if (twin) {
      twin.left = seconds;
      return;
    }
    const el = bannerEl(text, kind);
    host.appendChild(el);
    fresh.push({ el, text, left: seconds });
    while (fresh.length > 3) fresh.shift().el.remove();
  }

  function toast(text, seconds = 1.4) {
    toastEl.textContent = text;
    toastEl.classList.add('on');
    toastLeft = seconds;
  }

  /** The standing line; '' clears it. */
  function ambient(text, kind = 'soft') {
    if (text === standingText) return;
    standingText = text;
    if (!text) {
      standing?.remove();
      standing = null;
      return;
    }
    if (!standing) {
      standing = bannerEl(text, kind);
      host.prepend(standing);
    } else {
      standing.className = `banner ${kind}`;
      standing.textContent = text;
    }
  }

  /** Age every live call-out and the toast by `dt` seconds; the rules call this once per frame. */
  function update(dt) {
    for (let i = fresh.length - 1; i >= 0; i -= 1) {
      const item = fresh[i];
      item.left -= dt;
      if (item.left <= 0) {
        item.el.remove();
        fresh.splice(i, 1);
      } else if (item.left < 0.35) {
        item.el.style.opacity = String(Math.max(0, item.left / 0.35));
      }
    }
    if (toastLeft > 0) {
      toastLeft -= dt;
      if (toastLeft <= 0) toastEl.classList.remove('on');
    }
  }

  function clear() {
    for (const item of fresh) item.el.remove();
    fresh.length = 0;
    ambient('');
    toastLeft = 0;
    toastEl.classList.remove('on');
  }

  return { event, toast, ambient, update, clear };
}
