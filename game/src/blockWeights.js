// The seven blocks of TILT. Weight is the whole twist: a heavy block on the east side of the middle
// pulls that side down, a balloon is negative weight and pushes its side up. Slips/grips decide what
// rides downhill once the island leans hard, and the colours are what the texture painter uses.
// Order matters in one place only: HOTBAR at the bottom is the hotbar and key order, 1 through 7.

/** Empty cell. The grid is dense, so every layer of the island is padded with this. */
export const AIR = 0;

const table = {
  turf:    { id: 1, name: 'Turf',    weight: 1.0,  slips: false, grips: false, base: '#7fb84b', trim: '#5d8f35', points: 0,  highPoints: 0 },
  slate:   { id: 2, name: 'Slate',   weight: 1.6,  slips: false, grips: false, base: '#7d8390', trim: '#5b616c', points: 0,  highPoints: 0 },
  dune:    { id: 3, name: 'Dune',    weight: 0.7,  slips: true,  grips: false, base: '#e3c98c', trim: '#c2a467', points: 0,  highPoints: 0 },
  balloon: { id: 4, name: 'Balloon', weight: -0.75, slips: true, grips: false, base: '#e8574a', trim: '#ffd9c2', points: 20, highPoints: 0 },
  anchor:  { id: 5, name: 'Anchor',  weight: 4.2,  slips: false, grips: true,  base: '#4b5a6b', trim: '#9fb3c4', points: 15, highPoints: 0 },
  crystal: { id: 6, name: 'Crystal', weight: 0.25, slips: false, grips: false, base: '#7ce0d6', trim: '#f2fffb', points: 15, highPoints: 30 },
  ember:   { id: 7, name: 'Ember',   weight: 2.4,  slips: false, grips: false, base: '#d9753a', trim: '#ffe0a3', points: 10, highPoints: 0 },
  // Earth is the island's own middle band and its tree trunks. It is never in the hotbar and never
  // placed by the player, but it weighs exactly what Slate does, so the generated island still
  // balances to the same lean the stills quote.
  earth:   { id: 8, name: 'Earth',   weight: 1.6,  slips: false, grips: false, base: '#8a5a35', trim: '#5f3a20', points: 0,  highPoints: 0 },
};

/** Indexed by block id, 0 = air. */
export const BLOCKS = [null, table.turf, table.slate, table.dune, table.balloon, table.anchor, table.crystal, table.ember, table.earth];

/** Hotbar order; keys 1 to 7 select these. */
export const HOTBAR = [table.turf.id, table.slate.id, table.dune.id, table.balloon.id, table.anchor.id, table.crystal.id, table.ember.id];

export const TURF = table.turf.id;
export const SLATE = table.slate.id;
export const DUNE = table.dune.id;
export const BALLOON = table.balloon.id;
export const ANCHOR = table.anchor.id;
export const CRYSTAL = table.crystal.id;
export const EMBER = table.ember.id;
export const EARTH = table.earth.id;

export function isAir(id) {
  return id === AIR;
}

export function weightOf(id) {
  return id === AIR ? 0 : BLOCKS[id].weight;
}

export function labelOf(id) {
  return id === AIR ? 'Air' : BLOCKS[id].name;
}

/** Score a placement earns: base points plus the high-altitude bonus a crystal gets up high. */
export function pointsFor(id, y, points) {
  if (id === AIR) return 0;
  const block = BLOCKS[id];
  const high = y >= points.crystalFrom ? block.highPoints : 0;
  return points.place + block.points + high;
}
