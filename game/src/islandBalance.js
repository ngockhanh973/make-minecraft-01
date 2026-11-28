// The twist's maths. Every block has weight; the island reads the weight on each side of its middle
// as a moment, leans toward the heavy side, and settles toward that lean every frame. Balloons fight
// the weight, anchors hold it, and the whole island rides lower in the sky as its load grows.
import { BLOCKS } from './blockWeights.js';
import {
  CLOUD_LINE,
  LIFT_CAPACITY,
  PLAYER,
  SINK_PER_WEIGHT,
  TILT_EASE,
  TILT_LIMIT,
  TILT_PER_MOMENT,
} from './config.js';

const MAX_MOMENT_DEG = TILT_LIMIT + 14;

export function createBalance(world) {
  const state = {
    angle: 0,
    target: 0,
    dirX: 1,
    dirZ: 0,
    momentX: 0,
    momentZ: 0,
    magnitude: 0,
    load: 0,
    baseline: 0,
    altitude: 0,
    maxTilt: 0,
    chain: 0,
    balloonStacks: 0,
    balloonSide: 1,
    sinkAllowance: 26,
    sinking: false,
  };

  /** The island's moment and load with the player standing at local (px, pz). */
  function recompute(px = 0, pz = 0, py = 1) {
    const sideFactor = Math.max(0.1, 1 - 0.3 * state.balloonStacks);
    let mx = 0;
    let mz = 0;
    let load = 0;
    world.forEach((id, x, y, z) => {
      let weight = BLOCKS[id].weight;
      // A balloon cluster lifts the side it was hung on: that side's weight leans 30% less.
      if (state.balloonStacks > 0 && weight > 0 && x * state.balloonSide > 0) weight *= sideFactor;
      mx += weight * (x + 0.5);
      mz += weight * (z + 0.5);
      load += BLOCKS[id].weight < 0 ? BLOCKS[id].weight : weight;
    });
    let pw = PLAYER.weight;
    if (state.balloonStacks > 0 && px * state.balloonSide > 0) pw *= sideFactor;
    mx += pw * px;
    mz += pw * pz;
    load += pw;

    state.momentX = mx;
    state.momentZ = mz;
    state.magnitude = Math.hypot(mx, mz);
    state.load = load;
    if (state.baseline === 0) {
      // The first reading is the island's own weight: what it floats with, nothing more.
      state.baseline = load;
      state.baseline = Math.max(state.baseline, 1);
    }
    if (state.magnitude > 0.001) {
      state.dirX = mx / state.magnitude;
      state.dirZ = mz / state.magnitude;
    }
    const momentDeg = state.magnitude * TILT_PER_MOMENT - state.chain;
    state.target = Math.max(-MAX_MOMENT_DEG, Math.min(MAX_MOMENT_DEG, momentDeg));
    const over = Math.max(0, load - state.baseline - state.sinkAllowance);
    const targetAltitude = -over * SINK_PER_WEIGHT;
    state.altitude += (targetAltitude - state.altitude) * 0.06;
    state.sinking = state.altitude <= CLOUD_LINE + 4;
    return state;
  }

  /** Ease the real lean toward the weight's lean. */
  function update(dt, px, pz) {
    recompute(px, pz);
    const before = state.angle;
    state.angle += (state.target - state.angle) * Math.min(1, dt * TILT_EASE);
    // The island loads up faster than it unloads, so a heavy build swings it.
    if (Math.abs(state.target) > Math.abs(state.angle)) state.angle += (state.target - state.angle) * Math.min(1, dt * TILT_EASE * 0.8);
    if (Math.abs(state.angle) < Math.abs(before) && Math.sign(state.angle) !== Math.sign(before)) state.angle *= 0.9;
    state.maxTilt = Math.max(state.maxTilt, Math.abs(state.angle));
    return state;
  }

  function addAnchorChain(degrees) {
    state.chain += degrees;
  }

  function addBalloonCluster(side) {
    state.balloonStacks += 1;
    state.balloonSide = side;
  }

  /** Energy the island is holding above its rest weight, 0 to 1, for the debrief and the HUD. */
  function loadRatio() {
    return Math.min(1, Math.max(0, (state.load - state.baseline) / 260));
  }

  function reset() {
    state.angle = 0;
    state.target = 0;
    state.altitude = 0;
    state.maxTilt = 0;
    state.chain = 0;
    state.balloonStacks = 0;
    state.balloonSide = 1;
    state.baseline = 0;
    state.load = 0;
  }

  recompute(0, 0);
  return { state, update, recompute, addAnchorChain, addBalloonCluster, loadRatio, reset };
}
