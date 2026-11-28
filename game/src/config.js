// Every tuning number of TILT in one place: the island's size, how hard weight tips it, the day's
// length, the ring's height and what each act is worth. Units are blocks, seconds and degrees,
// except the balance moment, which is a block's weight times its distance from the island's middle.

/** Fixed simulation step, in seconds. */
export const STEP = 1 / 60;

/** The floating island's top radius, in blocks (its rim wobbles either side of this). */
export const ISLAND_RADIUS = 9;
/** How deep the island's crust goes below its top layer. */
export const ISLAND_DEPTH = 3;
/** The height of the sky-anchor ring above the island's top face, in blocks. */
export const RING_HEIGHT = 40;
/** Where the island starts to give out and drop toward the cloud sea. */
export const CLOUD_LINE = -10;

/** Degrees of lean per block-weight-offset unit. */
export const TILT_PER_MOMENT = 0.085;
/** The island capsizes at this lean. */
export const TILT_LIMIT = 40;
/** Lean at which the HUD starts flashing TILT WARNING. */
export const TILT_WARN = 30;
/** Lean past which loose blocks slide downhill. */
export const SLIDE_TILT = 25;
/** How fast the island's lean settles toward the weight it carries (per second). */
export const TILT_EASE = 2.2;
/** Horizontal weight the island's lift comfortably holds before it begins to sink. */
export const LIFT_CAPACITY = 460;
/** Blocks of altitude lost per unit of weight over the lift capacity. */
export const SINK_PER_WEIGHT = 0.055;

/** One day is eight minutes; the sun sets when the clock runs out. */
export const DAY_SECONDS = 480;
/** The second dawn (and second upgrade pick) arrives here. */
export const SECOND_DAWN = 240;

export const PLAYER = {
  half: 0.3,
  height: 1.7,
  eye: 1.58,
  speed: 5.2,
  sprint: 8.2,
  jump: 8.4,
  gravity: 26,
  reach: 6,
  stepUp: 0.62,
  weight: 1.4,
};

export const SCORE = {
  place: 10,
  break: 0,
  balanced: 50,
  crystalHigh: 25,
  crystalHighY: 10,
  slide: -5,
  ring: 250,
};

/** Warm sunset palette, shared by the sky, the clouds and the UI. */
export const PALETTE = {
  skyTop: '#c8452c',
  skyMid: '#ff8a4a',
  skyLow: '#ffc27a',
  cloudSea: '#1f8a8a',
  cloudFoam: '#bfe8e0',
  sun: '#fff1b8',
  cream: '#fdf1d6',
  rim: '#b98a5a',
};

/** The dawn upgrade families, in the order the cards are dealt. */
export const UPGRADE_FAMILIES = ['balloon', 'anchor', 'sun'];
