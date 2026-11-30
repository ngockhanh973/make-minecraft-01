// The three.js half of TILT: the sunset dome, the cloud sea, the sun, the seven block materials and
// one merged mesh per block type, an aim outline, and the camera rig that leans with the island.
// Faces that touch another block are never emitted, so the island's inside costs nothing to draw.
// The island group, not the camera, carries the lean: the sky stays level while the ground tips.
import { AIR, EARTH, HOTBAR } from './blockWeights.js';
import { COLOURS, LIFT, PLAYER, RING } from './config.js';
import { loadBlockTextures, makeBlockMaterials, makeMoteTexture, makeMoonTexture, makeSkyTexture, makeSunTexture } from './textures.js';

// Each face: its normal, and its four corners in counter-clockwise order seen from outside.
const FACES = [
  { n: [1, 0, 0], q: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]] },
  { n: [-1, 0, 0], q: [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]] },
  { n: [0, 1, 0], q: [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]] },
  { n: [0, -1, 0], q: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { n: [0, 0, 1], q: [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]] },
  { n: [0, 0, -1], q: [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]] },
];
const CORNER_UV = [[0, 0], [0, 1], [1, 1], [1, 0]];

/** One merged, textured geometry for every block of one type, with hidden faces dropped. */
function mergeBlocks(THREE, world, wanted) {
  const pos = [];
  const nrm = [];
  const uv = [];
  const tri = [];
  let next = 0;

  world.each((id, x, y, z) => {
    if (id !== wanted) return;
    for (const face of FACES) {
      const [nx, ny, nz] = face.n;
      if (world.get(x + nx, y + ny, z + nz) !== AIR) continue;
      for (let corner = 0; corner < 4; corner += 1) {
        const point = face.q[corner];
        pos.push(x + point[0], y + point[1], z + point[2]);
        nrm.push(nx, ny, nz);
        uv.push(CORNER_UV[corner][0], CORNER_UV[corner][1]);
      }
      tri.push(next, next + 1, next + 2, next, next + 2, next + 3);
      next += 4;
    }
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(tri);
  geometry.computeBoundingSphere();
  return geometry;
}

export function createIslandView(canvas) {
  const THREE = window.THREE;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xffae74, 95, 340);

  const camera = new THREE.PerspectiveCamera(74, 16 / 9, 0.08, 900);

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(520, 32, 16),
    new THREE.MeshBasicMaterial({ map: makeSkyTexture(THREE), side: THREE.BackSide, fog: false, depthWrite: false }),
  );
  scene.add(sky);

  const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeSunTexture(THREE), fog: false, depthWrite: false, transparent: true }));
  sunSprite.scale.set(110, 110, 1);
  scene.add(sunSprite);

  // The second body: a small planet, low and far off, so the sky is a place and not a backdrop.
  const moonSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeMoonTexture(THREE), fog: false, depthWrite: false, transparent: true }));
  moonSprite.scale.set(46, 46, 1);
  moonSprite.position.set(-273, 126, -62);
  scene.add(moonSprite);

  const hemi = new THREE.HemisphereLight(0xffdcb0, 0x2a6b74, 1.05);
  scene.add(hemi);
  const sunLight = new THREE.DirectionalLight(0xffd9a8, 1.35);
  sunLight.position.set(-60, 82, 30);
  scene.add(sunLight);
  const bounce = new THREE.DirectionalLight(0x7fe0d2, 0.32);
  bounce.position.set(30, -44, -20);
  scene.add(bounce);
  // Rims the tower from the shade side at golden hour: violet where the sun cannot reach.
  const rim = new THREE.DirectionalLight(0xa17cff, 0);
  rim.position.set(55, 30, -40);
  scene.add(rim);
  // A warm fill from the camera's own side. A staged still's key rakes the island from one quarter,
  // which leaves the near-left faces almost black; this lifts them back to readable colour without
  // touching the sunset mood or the direction the sun is lighting from.
  const fill = new THREE.DirectionalLight(0xffd6aa, 0);
  fill.position.set(-70, 34, 70);
  scene.add(fill);

  // Everything on the island lives in this group, so one rotation leans the entire world.
  const island = new THREE.Group();
  scene.add(island);
  const blocksGroup = new THREE.Group();
  island.add(blocksGroup);

  // Three cloud layers, all scenery: a far band of square clouds in the sky, the teal sea, and a
  // blocky skirt hanging just under the crust. The skirt is a child of the island, so it tips with
  // it and the underside of the island always sits in cloud with sky showing through the gaps.
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xfffaf0 });
  const cloudShade = new THREE.MeshLambertMaterial({ color: 0xffd9b4 });
  let seed = 20261129;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // The sea of clouds, built out of blocks like everything else the game says it is. A far field of
  // pale boxes at the cloud line with real gaps between them, so the sky shows through underneath
  // and the island hangs over a body of cloud instead of a flat teal plane.
  const cloudSea = new THREE.Group();
  for (let i = 0; i < 190; i += 1) {
    const angle = rnd() * Math.PI * 2;
    const dist = 26 + Math.sqrt(rnd()) * 300;
    const w = 6 + rnd() * 15;
    const d = 6 + rnd() * 15;
    const h = 1.4 + rnd() * 3.6;
    const bank = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), i % 4 === 0 ? cloudShade : cloudMat);
    bank.add(base);
    if (i % 3 !== 0) {
      const puff = new THREE.Mesh(new THREE.BoxGeometry(w * 0.5, h * 0.9, d * 0.55), cloudMat);
      puff.position.set((rnd() - 0.5) * w * 0.4, h * 0.75, (rnd() - 0.5) * d * 0.4);
      bank.add(puff);
    }
    bank.position.set(Math.cos(angle) * dist, LIFT.cloudLine - 1.5 + (rnd() - 0.3) * 1.8, Math.sin(angle) * dist);
    bank.rotation.y = rnd() * 0.8;
    cloudSea.add(bank);
  }
  scene.add(cloudSea);

  const skirt = new THREE.Group();
  for (let i = 0; i < 18; i += 1) {
    const angle = (i / 18) * Math.PI * 2 + rnd() * 0.5;
    const dist = 5.5 + rnd() * 9.5;
    const y = -4.4 - rnd() * 5.4;
    const w = 1.5 + rnd() * 2.4;
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(w, w * (0.5 + rnd() * 0.32), w),
      i % 4 === 0 ? cloudShade : cloudMat,
    );
    box.position.set(Math.cos(angle) * dist, y, Math.sin(angle) * dist);
    box.rotation.y = rnd() * 0.7;
    skirt.add(box);
  }
  island.add(skirt);

  const materials = makeBlockMaterials(THREE);
  // The photographs load while the page settles; the painted faces show until they arrive.
  const assetsReady = Promise.all([loadBlockTextures(THREE, materials)]);
  const meshes = new Map();
  // Every block the scene draws, including the earth band, which is generated but never held.
  for (const id of [...HOTBAR, EARTH]) {
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), materials[id]);
    blocksGroup.add(mesh);
    meshes.set(id, mesh);
  }

  const aimBox = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(1.008, 1.008, 1.008)),
    new THREE.LineBasicMaterial({ color: 0xfff6e0 }),
  );
  aimBox.visible = false;
  island.add(aimBox);

  const moteTexture = makeMoteTexture(THREE);
  let worldRef = null;
  let stale = true;

  function attachWorld(world) {
    worldRef = world;
    stale = true;
  }

  function markDirty() {
    stale = true;
  }

  function rebuild() {
    for (const [id, mesh] of meshes) {
      mesh.geometry.dispose();
      mesh.geometry = mergeBlocks(THREE, worldRef, id);
    }
    stale = false;
  }

  function setHighlight(cell) {
    if (!cell) {
      aimBox.visible = false;
      return;
    }
    aimBox.visible = true;
    aimBox.position.set(cell.x + 0.5, cell.y + 0.5, cell.z + 0.5);
  }

  const look = new THREE.Quaternion();
  const tilt = new THREE.Quaternion();
  const axis = new THREE.Vector3();
  const point = new THREE.Vector3();
  const ahead = new THREE.Vector3();
  const flatUp = new THREE.Vector3(0, 1, 0);
  const islandUp = new THREE.Vector3();
  const rolledUp = new THREE.Vector3();
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  /** The lean's own up direction, capped at 20° of camera roll. */
  const ROLL_CAP = (20 * Math.PI) / 180;

  /**
   * Half the island's lean, as an up vector for the camera. Blending the world's up with the island's
   * tips the horizon by half the tilt (20° at the 40° capsize), which is what tells a still image
   * that the whole world is leaning and not that the camera is. A flat island returns plain world up.
   */
  function leanUp() {
    islandUp.set(0, 1, 0).applyQuaternion(island.quaternion);
    rolledUp.copy(flatUp).lerp(islandUp, 0.5).normalize();
    const gap = rolledUp.angleTo(flatUp);
    if (gap > ROLL_CAP) rolledUp.copy(flatUp).lerp(rolledUp, ROLL_CAP / gap).normalize();
    return rolledUp;
  }

  /**
   * Lean the island about its middle so the (dirX, 0, dirZ) side goes down. `altitude` is applied to
   * the whole group, which is how a heavy island visibly sinks toward the cloud line.
   */
  function applyTilt(angleDeg, dirX, dirZ, altitude) {
    axis.set(dirZ, 0, -dirX);
    if (axis.lengthSq() < 1e-4) axis.set(0, 0, 1);
    axis.normalize();
    tilt.setFromAxisAngle(axis, (angleDeg * Math.PI) / 180);
    island.quaternion.copy(tilt);
    island.position.y = altitude;
  }

  /** Put the eye at an island-local point, aimed with yaw/pitch in the island's own frame. */
  function placeCamera(x, y, z, yaw, pitch) {
    point.set(x, y, z);
    island.localToWorld(point);
    camera.position.copy(point);
    euler.set(pitch, yaw, 0);
    look.setFromEuler(euler);
    camera.quaternion.copy(island.quaternion).multiply(look);
    // Aim the same way again, but with the rolled-up horizon the lean asks for.
    camera.getWorldDirection(ahead);
    ahead.multiplyScalar(20).add(camera.position);
    camera.up.copy(leanUp());
    camera.lookAt(ahead);
  }

  /** A staged shot's camera: from a world point, at a world point, rolled with the lean. */
  function aim(from, at) {
    camera.position.set(from[0], from[1], from[2]);
    camera.up.copy(leanUp());
    camera.lookAt(at[0], at[1], at[2]);
  }

  /** An island-local point in world space (the ring check needs it). */
  function toWorld(x, y, z) {
    point.set(x, y, z);
    return island.localToWorld(point);
  }

  /**
   * Bring the camera's matrices up to date without a render. The DOM labels are pinned by
   * projecting world points through the camera *before* the frame is drawn, so without this they
   * would trail the view by one frame (very visible on a staged still).
   */
  function syncCamera() {
    camera.updateMatrixWorld();
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  }

  function resize(width, height) {
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
  }

  function render() {
    if (stale && worldRef) rebuild();
    renderer.render(scene, camera);
  }

  return {
    THREE, renderer, scene, camera, sky,
    islandGroup: island, blocksGroup, materials, moteTexture,
    sunSprite, sunLight, hemi, rim, bounce, fill, moonSprite,
    attachWorld, markDirty, setHighlight, applyTilt, placeCamera, aim, leanUp, toWorld, resize, render, syncCamera,
    assetsReady,
    ringHeight: RING,
    eyeHeight: PLAYER.eye,
    skyColourOf: COLOURS.skyGlow,
  };
}
