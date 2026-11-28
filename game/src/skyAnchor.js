// The sky-anchor: a glowing ring hanging 40 blocks above the island's middle, with a slow-spinning
// halo of motes. Touch it and the run is won. It is fixed in the world, not on the island, so a
// leaning island really does carry your tower away from it.
import { RING_HEIGHT } from './config.js';

export function createSkyAnchor(view) {
  const { THREE } = view;
  const group = new THREE.Group();
  group.position.set(0, RING_HEIGHT, 0);
  view.scene.add(group);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.6, 0.28, 12, 48),
    new THREE.MeshBasicMaterial({ color: 0xfff0b8 }),
  );
  group.add(ring);

  const glow = new THREE.Mesh(
    new THREE.TorusGeometry(2.6, 0.75, 12, 40),
    new THREE.MeshBasicMaterial({ color: 0xffb54a, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  group.add(glow);

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.6, 26, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffd487, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  beam.position.y = 13.5;
  group.add(beam);

  const motes = [];
  for (let i = 0; i < 26; i += 1) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: view.moteTexture, color: 0xffe9b0, transparent: true, opacity: 0.9, depthWrite: false }));
    const angle = (i / 26) * Math.PI * 2;
    const radius = 3.2 + Math.random() * 1.8;
    sprite.position.set(Math.cos(angle) * radius, (Math.random() - 0.5) * 2.2, Math.sin(angle) * radius);
    const size = 0.28 + Math.random() * 0.4;
    sprite.scale.set(size, size, 1);
    group.add(sprite);
    motes.push({ sprite, angle, radius, speed: 0.25 + Math.random() * 0.4, bob: Math.random() * Math.PI * 2 });
  }

  let time = 0;

  function update(dt) {
    time += dt;
    group.position.y = RING_HEIGHT + Math.sin(time * 0.7) * 0.35;
    group.rotation.y += dt * 0.25;
    ring.rotation.z = Math.sin(time * 0.5) * 0.12;
    const pulse = 1 + Math.sin(time * 2.2) * 0.06;
    glow.scale.setScalar(pulse);
    for (const mote of motes) {
      mote.angle += dt * mote.speed;
      mote.sprite.position.x = Math.cos(mote.angle) * mote.radius;
      mote.sprite.position.z = Math.sin(mote.angle) * mote.radius;
      mote.sprite.position.y = Math.sin(time * 1.1 + mote.bob) * 1.4;
    }
  }

  /** Whether a world-space point (the player's head) is touching the ring. */
  function touchesWorld(point) {
    const dx = point.x - group.position.x;
    const dy = point.y - group.position.y;
    const dz = point.z - group.position.z;
    return Math.hypot(dx, dy, dz) < 3.4;
  }

  return { group, update, touchesWorld, height: RING_HEIGHT };
}
