// The seven blocks of TILT and what each one weighs. Weight is what the island's balance reads:
// positive weight drags its side down, negative weight is lift and pulls it up. `loose` blocks
// slide off a steeply leaning island; `grip` blocks are the ones that hold a slope.

export const AIR = 0;

export const TURF = 1;
export const SLATE = 2;
export const DUNE = 3;
export const BALLOON = 4;
export const ANCHOR = 5;
export const CRYSTAL = 6;
export const EMBER = 7;

/**
 * Indexed by block id. Every entry is one of the game's seven block types:
 *   weight  — balance moment per block (negative lifts)
 *   loose   — slides downhill past SLIDE_TILT degrees
 *   grip    — never slides, whatever the lean
 *   colour  — the colour its generated texture is built from
 */
export const BLOCKS = [
  null,
  { id: TURF, name: 'Turf', weight: 1.0, loose: false, grip: false, colour: '#7fb84b', trim: '#5d8f35', score: 0, high: 0 },
  { id: SLATE, name: 'Slate', weight: 1.6, loose: false, grip: false, colour: '#7d8390', trim: '#5b616c', score: 0, high: 0 },
  { id: DUNE, name: 'Dune', weight: 0.7, loose: true, grip: false, colour: '#e3c98c', trim: '#c2a467', score: 0, high: 0 },
  { id: BALLOON, name: 'Balloon', weight: -0.75, loose: true, grip: false, colour: '#e8574a', trim: '#ffd9c2', score: 20, high: 0 },
  { id: ANCHOR, name: 'Anchor', weight: 4.2, loose: false, grip: true, colour: '#4b5a6b', trim: '#9fb3c4', score: 15, high: 0 },
  { id: CRYSTAL, name: 'Crystal', weight: 0.25, loose: false, grip: false, colour: '#7ce0d6', trim: '#f2fffb', score: 15, high: 30 },
  { id: EMBER, name: 'Ember', weight: 2.4, loose: false, grip: false, colour: '#d9753a', trim: '#ffe0a3', score: 10, high: 0 },
];

/** Hotbar order, keys 1 to 7. */
export const HOTBAR = [TURF, SLATE, DUNE, BALLOON, ANCHOR, CRYSTAL, EMBER];

export function isSolid(id) {
  return id !== AIR;
}

export function weightOf(id) {
  return id === AIR ? 0 : BLOCKS[id].weight;
}

export function nameOf(id) {
  return id === AIR ? 'Air' : BLOCKS[id].name;
}

/** Score for placing `id` at local height `y` (crystals pay more the higher they sit). */
export function placementScore(id, y, scoreTable) {
  if (id === AIR) return 0;
  const block = BLOCKS[id];
  const bonus = y >= scoreTable.crystalHighY ? block.high : 0;
  return block.score + bonus + scoreTable.place;
}
