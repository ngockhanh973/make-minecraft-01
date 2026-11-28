// The banner system: one standing line that reflects the island's mood (STEADY, nothing, TILT
// WARNING flashing) plus short-lived call-outs that pop for a moment (BALANCED! +50, SLIDING!,
// CRYSTAL +55). It keeps its own list of banners and expires them.
export function createFeedback(container, toastEl) {
  const live = [];
  let ambientEl = null;
  let ambientText = '';
  let toastTimer = 0;

  function makeBanner(text, kind) {
    const el = document.createElement('div');
    el.className = `banner ${kind}`;
    el.textContent = text;
    return el;
  }

  /** A one-off call-out. `kind` is good, hot, warn, soft or small. */
  function event(text, kind = 'good', seconds = 1.6) {
    // Collapse repeats of the same fresh banner (a run of slides is one SLIDING!).
    const twin = live.find((item) => item.text === text && item.ttl > 0.7);
    if (twin) {
      twin.ttl = seconds;
      return;
    }
    const el = makeBanner(text, kind);
    container.appendChild(el);
    live.push({ el, text, ttl: seconds, max: seconds });
    while (live.length > 3) {
      const old = live.shift();
      old.el.remove();
    }
  }

  /** Small cream toast, for pickups too minor to shout about. */
  function toast(text, seconds = 1.4) {
    toastEl.textContent = text;
    toastEl.classList.add('on');
    toastTimer = seconds;
  }

  /** The standing banner: pass '' to clear it. */
  function ambient(text, kind = 'soft') {
    if (text === ambientText) return;
    ambientText = text;
    if (!text) {
      ambientEl?.remove();
      ambientEl = null;
      return;
    }
    if (!ambientEl) {
      ambientEl = makeBanner(text, kind);
      container.prepend(ambientEl);
    } else {
      ambientEl.className = `banner ${kind}`;
      ambientEl.textContent = text;
    }
  }

  function update(dt) {
    for (let i = live.length - 1; i >= 0; i -= 1) {
      const item = live[i];
      item.ttl -= dt;
      if (item.ttl <= 0) {
        item.el.remove();
        live.splice(i, 1);
      } else if (item.ttl < 0.35) {
        item.el.style.opacity = String(Math.max(0, item.ttl / 0.35));
      }
    }
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) toastEl.classList.remove('on');
    }
  }

  function clear() {
    for (const item of live) item.el.remove();
    live.length = 0;
    ambient('');
    toastEl.classList.remove('on');
    toastTimer = 0;
  }

  return { event, toast, ambient, update, clear };
}
