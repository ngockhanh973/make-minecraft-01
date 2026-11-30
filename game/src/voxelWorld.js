// The one island's block grid, in island-local space: a block at (x,y,z) fills that unit cube and
// the walking surface on top of the world is y = 1. The island is a hand-cut disc of turf over a
// slate crust, with two low mounds and three ember outcrops off-centre so it never starts level.
// generate() is deterministic: the same island comes back every run, which is what makes the
// balancing puzzle learnable rather than random.
import { AIR, EARTH, EMBER, SLATE, TURF } from './blockWeights.js';
import { ISLAND } from './config.js';

const cellKey = (x, y, z) => `${x},${y},${z}`;

export function createWorld() {
  const cells = new Map();
  const state = { rim: [], turns: 0 };

  const get = (x, y, z) => cells.get(cellKey(x, y, z)) ?? AIR;
  const has = (x, y, z) => cells.has(cellKey(x, y, z));

  /** Write a cell, or clear it with AIR. Returns the id that was there before. */
  function set(x, y, z, id) {
    if (id === AIR) cells.delete(cellKey(x, y, z));
    else cells.set(cellKey(x, y, z), id);
    state.turns += 1;
  }

  function clear(x, y, z) {
    const id = get(x, y, z);
    if (id !== AIR) {
      cells.delete(cellKey(x, y, z));
      state.turns += 1;
    }
    return id;
  }

  /** Visit every block as (id, x, y, z). */
  function each(visit) {
    for (const [key, id] of cells) {
      const parts = key.split(',');
      visit(id, Number(parts[0]), Number(parts[1]), Number(parts[2]));
    }
  }

  function count() {
    return cells.size;
  }

  /** Whether an arbitrary point sits inside a solid block. */
  function solidAt(x, y, z) {
    return get(Math.floor(x), Math.floor(y), Math.floor(z)) !== AIR;
  }

  /** Highest block in a column, or -Infinity for an empty one. */
  function topOf(x, z) {
    let best = -Infinity;
    for (const [key, id] of cells) {
      if (id === AIR) continue;
      const parts = key.split(',');
      if (Number(parts[0]) === x && Number(parts[2]) === z && Number(parts[1]) > best) best = Number(parts[1]);
    }
    return best;
  }

  /** The radius of the rim at an angle: two slow waves, cut by hand rather than turned on a lathe. */
  function radiusAt(angle) {
    return ISLAND.radius + 1.1 * Math.sin(angle * 3 + 0.6) + 0.7 * Math.sin(angle * 7 + 1.9);
  }

  function generate() {
    cells.clear();
    state.rim.length = 0;
    state.turns = 0;

    for (let x = -ISLAND.reach; x <= ISLAND.reach; x += 1) {
      for (let z = -ISLAND.reach; z <= ISLAND.reach; z += 1) {
        const cx = x + 0.5;
        const cz = z + 0.5;
        const reach = Math.hypot(cx, cz);
        const rim = radiusAt(Math.atan2(cz, cx));
        if (reach > rim) continue;
        const nearEdge = reach > rim - 1.6;
        set(x, 0, z, TURF);
        const depth = ISLAND.crust - (nearEdge ? 1 : 0);
        // Three bands, so the crust reads as grass over earth over rock from any angle: one earth
        // course under the turf, the rest slate. Earth weighs what slate does (see blockWeights).
        for (let y = -1; y >= -depth; y -= 1) set(x, y, z, y === -1 ? EARTH : SLATE);
        state.rim.push([x, z]);
      }
    }

    // Two shallow turf mounds, placed off the middle so the island starts slightly heavy west.
    for (const [mx, mz] of [[-4, 3], [3, -5]]) {
      set(mx, 1, mz, TURF);
      set(mx + 1, 1, mz, TURF);
      set(mx - 1, 1, mz, TURF);
      set(mx, 1, mz + 1, TURF);
      set(mx, 1, mz - 1, TURF);
    }

    // Ember outcrops at the rim: heavy, hot and a little precarious.
    for (const [ex, ez] of [[6, 4], [-6, -5], [5, -7]]) {
      set(ex, 0, ez, SLATE);
      set(ex, 1, ez, EMBER);
    }
  }

  generate();

  return { state, get, has, set, clear, each, count, solidAt, topOf, radiusAt, generate, cells };
}
