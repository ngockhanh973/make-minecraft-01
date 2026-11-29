// The ghost placement: the block you are about to place, drawn translucent where it would land,
// plus the numbers it promises — the lean before, the lean after, and whether that is a save or a
// tip. The block itself sits in island space (so the tilt carries it like any other voxel); the
// label is DOM and is pinned to it by worldChips.js, which keeps it crisp at any resolution.
// Nothing here writes to the world: balance.predict() does the arithmetic on a copy of the load.
import { ANCHOR, BALLOON, BLOCKS } from './blockWeights.js';

const GOOD = 0x63e070;
const BAD = 0xe8603c;
const FLAT = 0xffd98f;

export function createTiltPreview(view) {
  const { THREE } = view;
  const group = new THREE.Group();
  view.islandGroup.add(group);

  const solid = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({ color: GOOD, transparent: true, opacity: 0.42, depthWrite: false }),
  );
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(1.006, 1.006, 1.006)),
    new THREE.LineBasicMaterial({ color: GOOD, transparent: true, opacity: 0.95 }),
  );
  group.add(solid, edges);
  group.visible = false;

  // A soft glow around the ghost, so a one-block promise still reads at a glance against the island.
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: view.moteTexture,
    color: GOOD,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  halo.scale.set(2.4, 2.4, 1);
  group.add(halo);

  // The corner brackets on the square under the ghost: an aim mark that survives a busy frame.
  const bracketMat = new THREE.LineBasicMaterial({ color: GOOD, transparent: true, opacity: 0.8 });
  const brackets = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(1.34, 1.34)), bracketMat);
  brackets.rotation.x = -Math.PI / 2;
  brackets.position.y = -0.505;
  group.add(brackets);

  const point = new THREE.Vector3();
  let info = null;

  function paint(colour) {
    solid.material.color.setHex(colour);
    edges.material.color.setHex(colour);
    bracketMat.color.setHex(colour);
    halo.material.color.setHex(colour);
  }

  /**
   * Show the ghost at a cell. `prediction` comes from balance.predict(); `leanNow` is the island's
   * current visible lean, which is what the player is comparing the promise against.
   */
  function show(cell, id, prediction, leanNow) {
    const block = BLOCKS[id];
    if (!block || !prediction) {
      hide();
      return null;
    }
    const to = Math.abs(prediction.angle);
    const from = Math.abs(leanNow);
    const delta = to - from;
    const tone = delta < -0.25 ? 'good' : delta > 0.25 ? 'bad' : 'flat';
    paint(tone === 'good' ? GOOD : tone === 'bad' ? BAD : FLAT);

    group.position.set(cell.x + 0.5, cell.y + 0.5, cell.z + 0.5);
    group.visible = true;

    const at = view.toWorld(cell.x + 0.5, cell.y + 1.28, cell.z + 0.5);
    point.set(at.x, at.y, at.z);

    info = {
      point,
      from,
      to,
      delta,
      tone,
      name: block.name.toUpperCase(),
      weight: Math.round(Math.abs(block.weight) * 10),
      kg: Math.round(Math.abs(block.weight) * 10000),
      lift: block.weight < 0,
      counter: id === ANCHOR || id === BALLOON,
    };
    return info;
  }

  function hide() {
    group.visible = false;
    info = null;
  }

  return { group, show, hide, info: () => info };
}
