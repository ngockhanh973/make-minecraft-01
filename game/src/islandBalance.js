// The maths behind the twist. Each block is weight at a position; sum weight times offset and you
// have the island's moment, which it leans toward. Balloons are negative weight pushing a side back
// up, anchor chains shave degrees off the lean, and every kilo beyond the lift's capacity lets the
// island ride a little lower in the sky.
// The lean eases toward its target instead of snapping, so a heavy placement reads as the island
// slowly giving way rather than a jump cut.
// measure() is the one sum; predict() runs it again with one extra block so the ghost preview can
// promise the lean *after* a placement without writing anything into the live island.
import { BLOCKS } from './blockWeights.js';
import { LIFT, PLAYER, TILT } from './config.js';

export function createBalance(world) {
  const state = {
    angle: 0,        // degrees of lean, signed, positive = east/downhill +x
    target: 0,       // the lean the current load asks for
    dirX: 1,         // unit direction of the downhill side
    dirZ: 0,
    momentX: 0,
    momentZ: 0,
    magnitude: 0,
    comX: 0,         // centre of mass, island-local blocks out from the middle
    comZ: 0,
    loadComX: 0,     // the built load's centre of mass (the one the plumb orb rides)
    loadComZ: 0,
    load: 0,         // total signed weight on the island
    rest: 0,         // the load it floats with, measured once after generation
    altitude: 0,     // how far it has dropped toward the clouds
    chain: 0,        // degrees of lean held by anchor chains
    balloons: 0,
    liftSide: 1,     // which side the balloons are tied to, as a sign on x
    peak: 0,
  };

  /**
   * The whole island's moment, with an optional unplaced block counted in. Never mutates: the ghost
   * preview calls it several times a second and the running island must not notice.
   */
  function measure(px = 0, pz = 0, extra = null) {
    const hang = state.balloons > 0 ? Math.max(0.1, 1 - 0.3 * state.balloons) : 1;
    let mx = 0;
    let mz = 0;
    let load = 0;
    // The built load only: what the player has stacked above the turf, plus the player. The island's
    // own crust is heavy and symmetric, so the *island* centre of mass barely moves however you
    // build; the load's centre of mass is the one the eye (and the plumb orb) can actually follow.
    let lx = 0;
    let lz = 0;
    let lw = 0;

    const add = (weight, x, y, z) => {
      let w = weight;
      // A balloon cluster eases the weight of what you build on the side it is tied to (the island's
      // own crust is not a balloon's cargo), so lifting a side cannot flip an empty island over.
      if (hang < 1 && w > 0 && y >= 1 && x * state.liftSide > 0) w *= hang;
      mx += w * (x + 0.5);
      mz += w * (z + 0.5);
      load += w;
      if (y >= 1) {
        lx += w * (x + 0.5);
        lz += w * (z + 0.5);
        lw += w;
      }
    };

    world.each((id, x, y, z) => {
      const block = BLOCKS[id];
      if (block) add(block.weight, x, y, z);
    });

    if (extra) add(extra.weight, extra.x, extra.y, extra.z);

    let me = PLAYER.mass;
    if (hang < 1 && px * state.liftSide > 0) me *= hang;
    mx += me * px;
    mz += me * pz;
    load += me;
    lx += me * px;
    lz += me * pz;
    lw += me;

    const magnitude = Math.hypot(mx, mz);
    return {
      mx,
      mz,
      load,
      magnitude,
      comX: load !== 0 ? mx / load : 0,
      comZ: load !== 0 ? mz / load : 0,
      loadComX: lw !== 0 ? lx / lw : 0,
      loadComZ: lw !== 0 ? lz / lw : 0,
      dirX: magnitude > 0.001 ? mx / magnitude : 1,
      dirZ: magnitude > 0.001 ? mz / magnitude : 0,
    };
  }

  /** Re-read the whole island. `px, pz` is where the builder stands, because they weigh too. */
  function recompute(px = 0, pz = 0) {
    const m = measure(px, pz);

    state.momentX = m.mx;
    state.momentZ = m.mz;
    state.magnitude = m.magnitude;
    state.comX = m.comX;
    state.comZ = m.comZ;
    state.loadComX = m.loadComX;
    state.loadComZ = m.loadComZ;
    state.load = m.load;
    if (state.rest === 0) state.rest = Math.max(1, m.load);
    state.dirX = m.dirX;
    state.dirZ = m.dirZ;

    const wanted = state.magnitude * TILT.perMoment - state.chain;
    state.target = Math.max(-TILT.ceiling, Math.min(TILT.ceiling, wanted));

    const load = m.load;

    // Weight beyond what the lift holds makes the island ride lower toward the cloud line.
    const excess = Math.max(0, load - state.rest - LIFT.capacity);
    const sinkTo = -excess * LIFT.sinkPerWeight;
    state.altitude += (sinkTo - state.altitude) * 0.06;
    return state;
  }

  /**
   * What the island would lean to if `id` were dropped into (x, y, z) — the promise the ghost block
   * makes. Also returns where the centre of mass would move, so the pin can show it before the fact.
   */
  function predict(x, y, z, id, px = 0, pz = 0) {
    const block = BLOCKS[id];
    if (!block) return null;
    const m = measure(px, pz, { x, y, z, weight: block.weight });
    const wanted = m.magnitude * TILT.perMoment - state.chain;
    return {
      angle: Math.abs(Math.max(-TILT.ceiling, Math.min(TILT.ceiling, wanted))),
      dirX: m.dirX,
      dirZ: m.dirZ,
      comX: m.loadComX,
      comZ: m.loadComZ,
      load: m.load,
    };
  }

  /** Ease the visible lean toward the wanted lean; a heaving load overshoots a little. */
  function update(dt, px, pz) {
    recompute(px, pz);
    const pull = Math.min(1, dt * TILT.settle);
    if (Math.abs(state.target) > Math.abs(state.angle)) {
      // Loading up swings the island faster than unloading settles it.
      state.angle += (state.target - state.angle) * Math.min(1, pull * 1.6);
    } else {
      state.angle += (state.target - state.angle) * pull;
    }
    if (Math.abs(state.angle) > 0.2 && Math.sign(state.angle) !== Math.sign(state.target) && Math.abs(state.target) < 1) {
      state.angle *= 0.92;
    }
    state.peak = Math.max(state.peak, Math.abs(state.angle));
    return state;
  }

  function addAnchorChain(degrees) {
    state.chain += degrees;
  }

  function addBalloonCluster(side) {
    state.balloons += 1;
    state.liftSide = side >= 0 ? 1 : -1;
  }

  /** How loaded the island is above its floating weight, 0..1, for readouts. */
  function loadRatio() {
    return Math.min(1, Math.max(0, (state.load - state.rest) / LIFT.capacity));
  }

  /** Back to a fresh, level island before a run: no moments, no chains, full lift. */
  function reset() {
    state.angle = 0;
    state.target = 0;
    state.dirX = 1;
    state.dirZ = 0;
    state.altitude = 0;
    state.chain = 0;
    state.balloons = 0;
    state.liftSide = 1;
    state.rest = 0;
    state.load = 0;
    state.peak = 0;
  }

  recompute(0, 0);
  return { state, update, recompute, predict, addAnchorChain, addBalloonCluster, loadRatio, reset };
}
