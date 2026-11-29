// The proof that the *world* is tilting, not the camera. Every guide here lives in world space and
// never leans with the island, so a leaning island visibly cuts across them:
//   (a) a gold plumb laser dropped from the sky-anchor straight down through the clouds,
//   (b) the island's centre of mass, an orb hanging on a plumb line that is pulled toward the heavy
//       side, with the live angle printed beside it (the label itself lives in worldChips.js),
//   (c) a ghost level plane at the height the island started at, staying dead flat,
//   (d) a clean horizon line where the flat cloud sea meets the sky.
// The camera's half-roll is islandView's job; this module only draws the references.
import { LIFT, RING, SEA_RADIUS } from './config.js';
import { makeBeamTexture, makeLevelGridTexture } from './textures.js';

/** The level plane is drawn this far above the island's original floor, so it never z-fights. */
const LEVEL_Y = 1.04;
const ORB_LIFT = 3.2;
const PLUMB_LENGTH = 8.4;

export function createWorldGuides(view) {
  const { THREE } = view;
  const root = new THREE.Group();
  view.scene.add(root);

  // ---------- (a) the plumb laser ----------
  const laserTop = RING - 2.4;
  const laserBottom = LIFT.cloudLine - 4;
  const laserLength = laserTop - laserBottom;
  const laserMid = (laserTop + laserBottom) / 2;

  const laserGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.3, laserLength, 10, 1, true),
    new THREE.MeshBasicMaterial({
      map: makeBeamTexture(THREE),
      color: 0xffc75f,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    }),
  );
  laserGlow.position.y = laserMid;
  root.add(laserGlow);

  const laserCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, laserLength, 6, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfff6d8,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
  );
  laserCore.position.y = laserMid;
  root.add(laserCore);

  // A small bob at the foot of the plumb, so the line ends somewhere and the drop to the clouds reads.
  const bob = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.5, 0),
    new THREE.MeshBasicMaterial({ color: 0xffe1a2, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  bob.position.y = laserBottom;
  root.add(bob);

  // ---------- (b) the centre of mass, hanging on a plumb line ----------
  const comGroup = new THREE.Group();
  root.add(comGroup);

  const plumbMat = new THREE.MeshBasicMaterial({ color: 0x9df6e8, transparent: true, opacity: 0.75, depthWrite: false, fog: false });
  const plumb = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, PLUMB_LENGTH, 6), plumbMat);
  plumb.position.y = PLUMB_LENGTH / 2;
  comGroup.add(plumb);

  const orb = new THREE.Mesh(
    new THREE.SphereGeometry(0.56, 18, 12),
    new THREE.MeshBasicMaterial({ color: 0xb9fbef }),
  );
  comGroup.add(orb);

  const orbHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: view.moteTexture, color: 0x8ff6e4, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  orbHalo.scale.set(3.4, 3.4, 1);
  comGroup.add(orbHalo);

  // ---------- the CoM pin, where it will hang after the aimed block goes down ----------
  const ghostPin = new THREE.Group();
  ghostPin.visible = false;
  root.add(ghostPin);

  const ghostRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.85, 0.075, 8, 36),
    new THREE.MeshBasicMaterial({ color: 0x6fe07a, transparent: true, opacity: 0.9, depthWrite: false, fog: false }),
  );
  ghostRing.rotation.x = Math.PI / 2;
  ghostPin.add(ghostRing);

  const ghostDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0x6fe07a, transparent: true, opacity: 0.9, depthWrite: false }),
  );
  ghostPin.add(ghostDot);

  const ghostStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 2.2, 5),
    new THREE.MeshBasicMaterial({ color: 0x6fe07a, transparent: true, opacity: 0.45, depthWrite: false, fog: false }),
  );
  ghostStem.position.y = -1.1;
  ghostPin.add(ghostStem);

  // ---------- (c) the ghost level plane ----------
  const levelMat = new THREE.MeshBasicMaterial({
    map: makeLevelGridTexture(THREE),
    color: 0xffd98f,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const level = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), levelMat);
  level.rotation.x = -Math.PI / 2;
  level.position.y = LEVEL_Y;
  root.add(level);

  const levelEdge = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.PlaneGeometry(30, 30)),
    new THREE.LineBasicMaterial({ color: 0xffe6b4, transparent: true, opacity: 0, fog: false }),
  );
  levelEdge.rotation.x = -Math.PI / 2;
  levelEdge.position.y = LEVEL_Y;
  root.add(levelEdge);

  // ---------- (d) the flat cloud horizon ----------
  const horizon = new THREE.Mesh(
    new THREE.CylinderGeometry(SEA_RADIUS, SEA_RADIUS, 1.3, 128, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffeccb,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
  );
  horizon.position.y = LIFT.cloudLine - 1.5;
  // After the sea disc, so the bright rim sits on top of the water's edge rather than z-fighting it.
  horizon.renderOrder = 2;
  root.add(horizon);

  // Points handed out to the labels each frame (world space, reused, never mutated by the caller).
  const comPoint = new THREE.Vector3();
  const ghostPoint = new THREE.Vector3();
  let ghostShown = false;
  let clock = 0;

  /**
   * Re-seat every guide from the island's live state. `state` is the run's balance plus the ghost
   * preview: { tilt, comX, comZ, predicted: { comX, comZ, tone } | null }.
   */
  function update(dt, state) {
    clock += dt;
    const tilt = Math.abs(state.tilt ?? 0);
    // The level plane is pointless on a level island, so it fades in as the lean appears.
    const strength = Math.min(1, Math.max(0, (tilt - 1.5) / 5));

    laserGlow.material.opacity = 0.55 + Math.sin(clock * 2.1) * 0.08;
    laserCore.material.opacity = 0.9 + Math.sin(clock * 3.3 + 1) * 0.08;
    bob.rotation.y += dt * 0.6;

    let at = view.toWorld(state.comX ?? 0, LEVEL_Y, state.comZ ?? 0);
    comPoint.set(at.x, at.y + ORB_LIFT, at.z);
    comGroup.position.copy(comPoint);
    orbHalo.material.opacity = 0.7 + Math.sin(clock * 2.6) * 0.12;

    levelMat.opacity = strength * 0.5;
    levelEdge.material.opacity = strength * 0.8;
    level.visible = strength > 0.01;
    levelEdge.visible = strength > 0.01;

    const ghost = state.predicted;
    if (ghost) {
      at = view.toWorld(ghost.comX, LEVEL_Y, ghost.comZ);
      ghostPoint.set(at.x, at.y + ORB_LIFT, at.z);
      ghostPin.position.copy(ghostPoint);
      const tone = ghost.tone === 'bad' ? 0xe8603c : 0x6fe07a;
      for (const part of ghostPin.children) part.material.color.setHex(tone);
      ghostPin.visible = true;
      ghostShown = true;
    } else {
      ghostPin.visible = false;
      ghostShown = false;
    }
  }

  /** The world points the labels pin themselves to, as of the last update. */
  function points() {
    return { com: comPoint, ghost: ghostShown ? ghostPoint : null };
  }

  return {
    root, comGroup, ghostPin,
    update, points,
    levelVisible: () => level.visible,
  };
}
