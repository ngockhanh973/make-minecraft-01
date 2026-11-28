// The sky-anchor: a glowing ring hanging forty blocks over the island's middle, with a soft halo, a
// faint beam down toward the island and a halo of motes orbiting it. It is fixed in the world and not
// on the island, so a leaning island really does carry your tower away from it. Touch it to win.
// touchesWorld() takes a world-space point because the ring does not lean with the island.
import { RING } from './config.js';

/** How close the eye has to come to the ring's centre, in blocks, for the win to count. */
const TOUCH_RADIUS = 3.4;
const MOTES = 26;

export function createSkyAnchor(view) {
  const { THREE } = view;
  const group = new THREE.Group();
  group.position.set(0, RING, 0);
  view.scene.add(group);

  const band = new THREE.Mesh(
    new THREE.TorusGeometry(2.6, 0.28, 12, 48),
    new THREE.MeshBasicMaterial({ color: 0xfff0b8 }),
  );
  group.add(band);

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(2.6, 0.75, 12, 40),
    new THREE.MeshBasicMaterial({ color: 0xffb54a, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  group.add(halo);

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.62, 26, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffd487, transparent: true, opacity: 0.15, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  beam.position.y = 13.5;
  group.add(beam);

  const motes = [];
  for (let i = 0; i < MOTES; i += 1) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: view.moteTexture,
      color: 0xffe9b0,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    }));
    const at = (i / MOTES) * Math.PI * 2;
    const radius = 3.2 + Math.random() * 1.8;
    const size = 0.28 + Math.random() * 0.4;
    sprite.scale.set(size, size, 1);
    group.add(sprite);
    motes.push({ sprite, at, radius, drift: 0.25 + Math.random() * 0.4, bob: Math.random() * Math.PI * 2 });
  }

  let clock = 0;

  /** `golden` (0..1) is the day clock's warmth: at dusk the ring is rim-lit and its halo widens. */
  function update(dt, golden = 0) {
    clock += dt;
    band.material.color.setRGB(1, 0.94 - golden * 0.07, 0.72 - golden * 0.18);
    halo.material.color.setRGB(1, 0.71 + golden * 0.1, 0.29 + golden * 0.22);
    halo.material.opacity = 0.28 + golden * 0.34;
    group.position.y = RING + Math.sin(clock * 0.7) * 0.35;
    group.rotation.y += dt * 0.25;
    band.rotation.z = Math.sin(clock * 0.5) * 0.12;
    halo.scale.setScalar(1 + Math.sin(clock * 2.2) * 0.06);
    for (const mote of motes) {
      mote.at += dt * mote.drift;
      mote.sprite.position.set(
        Math.cos(mote.at) * mote.radius,
        Math.sin(clock * 1.1 + mote.bob) * 1.4,
        Math.sin(mote.at) * mote.radius,
      );
    }
  }

  /** Is a world-space point (the player's eye) touching the ring? */
  function touchesWorld(point) {
    return Math.hypot(point.x - group.position.x, point.y - group.position.y, point.z - group.position.z) < TOUCH_RADIUS;
  }

  return { group, update, touchesWorld, height: RING };
}
