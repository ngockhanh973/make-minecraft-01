// TILT's tuning desk. Every number that shapes the island, the lean, the day and the points lives
// here so the feel of the game can be read in one screen. Units: blocks, degrees, seconds, score.

/** Simulation step, seconds. The loop feeds the game in this size and nothing smaller. */
export const STEP = 1 / 60;

/** The disc of blocks the whole game happens on. */
export const ISLAND = {
  radius: 9,       // top radius in blocks; the rim wanders a little either side of it
  crust: 3,        // slate layers under the turf top
  reach: 12,       // how far out generation bothers to look
};

/** How weight becomes lean, and the lean that ends the run. */
export const TILT = {
  perMoment: 0.085,  // degrees of lean per unit of weight-offset
  limit: 40,         // capsized
  warn: 30,          // HUD starts shouting
  slip: 25,          // loose blocks let go
  settle: 2.4,       // how fast the island eases toward the lean its load asks for
  ceiling: 54,       // the needle cannot go past this, so the dial stays readable
};

/** The lift under the island: how much weight it carries before it drops toward the clouds. */
export const LIFT = {
  capacity: 150,     // extra weight, above the island's own, the lift holds before it gives
  sinkPerWeight: 0.06,
  cloudLine: -10,
};

/** One day of daylight, and when the second dawn (and second upgrade) arrives. */
export const DAY = {
  length: 480,      // eight minutes, which is the whole run unless a Sunlight card is taken
  secondDawn: 240,  // the halfway card deal; game.js reads this, never a bare 240
};

/**
 * The ring hangs this many blocks above the island's top face. Touching it wins, and the number is
 * also the denominator the title screen and the HUD plate both print: "n / 40 blocks up".
 */
export const RING = 40;

/**
 * Radius of the cloud sea disc, and of the horizon ring that marks its rim. Both use this number, so
 * the sea's edge and the bright horizon line land on exactly the same circle.
 */
export const SEA_RADIUS = 430;

/** Body numbers for the first-person builder. */
export const PLAYER = {
  width: 0.62,
  tall: 1.72,
  eye: 1.56,
  walk: 5.2,
  run: 8.2,
  jump: 8.4,
  gravity: 26,
  reach: 6,
  step: 0.62,
  mass: 1.4,
};

/** What an act is worth. Costs are subtracted by the daybreak cards. */
export const POINTS = {
  place: 10,
  balanced: 50,
  crystalHigh: 30,
  crystalFrom: 10,
  slide: 5,
  ring: 250,
};

/** Warm sunset palette used by the sky, the island and the UI. */
export const COLOURS = {
  skyTop: 0x8f2f3f,
  skyGlow: 0xf2713c,
  skyLow: 0xffe2ad,
  cloud: 0x1f8a8a,
  cloudFoam: 0xbfe8e0,
  sun: 0xfff1b8,
};
