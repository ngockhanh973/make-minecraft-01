// The block grid of the one island, in island-local coordinates: a block at (x, y, z) fills the
// cube x..x+1, y..y+1, z..z+1. The top layer sits at y = 0, so the ground's walking surface is y = 1.
// The island is a wobbling disc with a turf top and a slate crust, plus a few ember rocks at the rim.
import { AIR, EMBER, SLATE, TURF } from './blockWeights.js';
import { ISLAND_DEPTH, ISLAND_RADIUS } from './config.js';

const key = (x, y, z) => `${x},${y},${z}`;

export function createVoxelWorld() {
  const blocks = new Map();
  const state = { centerY: 0, rim: [] };

  const get = (x, y, z) => blocks.get(key(x, y, z)) ?? AIR;
  const has = (x, y, z) => blocks.has(key(x, y, z));

  function setBlock(x, y, z, id) {
    if (id === AIR) blocks.delete(key(x, y, z));
    else blocks.set(key(x, y, z), id);
  }

  function removeBlock(x, y, z) {
    const id = get(x, y, z);
    blocks.delete(key(x, y, z));
    return id;
  }

  function forEach(cb) {
    for (const [k, id] of blocks) {
      const [x, y, z] = k.split(',').map(Number);
      cb(id, x, y, z);
    }
  }

  /** The highest solid block's y in a column, or -Infinity when the column is empty. */
  function topY(x, z) {
    let top = -Infinity;
    for (const k of blocks.keys()) {
      const [bx, by, bz] = k.split(',').map(Number);
      if (bx === x && bz === z && by > top) top = by;
    }
    return top;
  }

  /** Whether a point would be inside a solid block. */
  function solidAt(x, y, z) {
    return get(Math.floor(x), Math.floor(y), Math.floor(z)) !== AIR;
  }

  /** Radius of the island's rim at this angle, so the disc is a hand-cut shape, not a coin. */
  function rimAt(angle) {
    return ISLAND_RADIUS + 1.1 * Math.sin(angle * 3 + 0.6) + 0.7 * Math.sin(angle * 7 + 1.9);
  }

  /** Mark the rim block columns, for the renderer's hanging-vine and the HUD's compass. */
  function generate() {
    blocks.clear();
    state.rim.length = 0;
    const reach = ISLAND_RADIUS + 3;
    for (let x = -reach; x <= reach; x += 1) {
      for (let z = -reach; z <= reach; z += 1) {
        const dist = Math.hypot(x + 0.5, z + 0.5);
        const rim = rimAt(Math.atan2(z + 0.5, x + 0.5));
        if (dist > rim) continue;
        const edge = dist > rim - 1.6;
        state.rim.push([x, z]);
        setBlock(x, 0, z, TURF);
        const depth = ISLAND_DEPTH - (edge ? 1 : 0);
        for (let y = -1; y >= -depth; y -= 1) setBlock(x, y, z, SLATE);
      }
    }
    // A little relief: two shallow mounds and one ember outcrop, all off the middle so the
    // island starts almost but not perfectly balanced.
    for (const [mx, mz] of [[-4, 3], [3, -5]]) {
      for (let dx = -1; dx <= 1; dx += 1) {
        for (let dz = -1; dz <= 1; dz += 1) {
          if (Math.abs(dx) + Math.abs(dz) <= 1) setBlock(mx + dx, 1, mz + dz, TURF);
        }
      }
    }
    for (const [ex, ez] of [[6, 4], [-6, -5], [5, -7]]) {
      setBlock(ex, 1, ez, EMBER);
      setBlock(ex, 0, ez, SLATE);
    }
    state.centerY = 0;
  }

  /** Total block count, for the HUD's island readout. */
  function count() {
    return blocks.size;
  }

  generate();
  return { state, blocks, get, has, setBlock, removeBlock, forEach, topY, solidAt, generate, count, rimAt };
}
