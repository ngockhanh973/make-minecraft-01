// The three.js side of the island: the sunset dome, the cloud sea, the sun, the seven block
// materials and one merged mesh per block type (rebuilt only when the grid changes), the aimed-cell
// outline, and the camera rig that rides the leaning island.
import { AIR, HOTBAR } from './blockWeights.js';
import { CLOUD_LINE, PLAYER, RING_HEIGHT } from './config.js';
import { createBlockMaterials, createCloudTexture, createMoteTexture, createSkyTexture, createSunTexture } from './textures.js';

const FACES = [
  { n: [1, 0, 0], c: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]] },
  { n: [-1, 0, 0], c: [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]] },
  { n: [0, 1, 0], c: [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]] },
  { n: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { n: [0, 0, 1], c: [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]] },
  { n: [0, 0, -1], c: [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]] },
];
const UVS = [[0, 0], [0, 1], [1, 1], [1, 0]];

/** One merged geometry holding every block of `id`: six textured quads per block, no draw calls per cube. */
function buildGeometry(THREE, world, id) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  let v = 0;
  world.forEach((blockId, x, y, z) => {
    if (blockId !== id) return;
    for (const face of FACES) {
      for (let i = 0; i < 4; i += 1) {
        const corner = face.c[i];
        positions.push(x + corner[0], y + corner[1], z + corner[2]);
        normals.push(face.n[0], face.n[1], face.n[2]);
        uvs.push(UVS[i][0], UVS[i][1]);
      }
      indices.push(v, v + 1, v + 2, v, v + 2, v + 3);
      v += 4;
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}

export function createIslandView(canvas) {
  const THREE = window.THREE;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xffae74, 90, 330);

  const camera = new THREE.PerspectiveCamera(74, 16 / 9, 0.08, 900);

  // Sky dome, cloud sea, sun.
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(520, 32, 16),
    new THREE.MeshBasicMaterial({ map: createSkyTexture(THREE), side: THREE.BackSide, fog: false, depthWrite: false }),
  );
  scene.add(sky);

  const clouds = new THREE.Mesh(
    new THREE.PlaneGeometry(900, 900),
    new THREE.MeshBasicMaterial({ map: createCloudTexture(THREE), fog: true, depthWrite: false }),
  );
  clouds.rotation.x = -Math.PI / 2;
  clouds.position.y = CLOUD_LINE - 1.5;
  scene.add(clouds);

  const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: createSunTexture(THREE), fog: false, depthWrite: false, transparent: true }));
  sunSprite.scale.set(110, 110, 1);
  scene.add(sunSprite);

  const hemi = new THREE.HemisphereLight(0xffdcb0, 0x2a6b74, 1.05);
  scene.add(hemi);
  const sunLight = new THREE.DirectionalLight(0xffd9a8, 1.35);
  sunLight.position.set(-60, 80, 30);
  scene.add(sunLight);
  const bounce = new THREE.DirectionalLight(0x7fe0d2, 0.35);
  bounce.position.set(30, -40, -20);
  scene.add(bounce);

  // The island itself: everything in this group leans together.
  const islandGroup = new THREE.Group();
  scene.add(islandGroup);
  const blocksGroup = new THREE.Group();
  islandGroup.add(blocksGroup);

  const materials = createBlockMaterials(THREE);
  const meshes = new Map();
  for (const id of HOTBAR) {
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), materials[id]);
    mesh.frustumCulled = true;
    blocksGroup.add(mesh);
    meshes.set(id, mesh);
  }
  let dirty = true;

  const highlight = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(1.005, 1.005, 1.005)),
    new THREE.LineBasicMaterial({ color: 0xfff6e0 }),
  );
  highlight.visible = false;
  islandGroup.add(highlight);

  const moteTexture = createMoteTexture(THREE);

  function markDirty() {
    dirty = true;
  }

  function rebuild() {
    for (const [id, mesh] of meshes) {
      mesh.geometry.dispose();
      mesh.geometry = buildGeometry(THREE, worldRef, id);
    }
    dirty = false;
  }

  let worldRef = null;
  function attachWorld(world) {
    worldRef = world;
    markDirty();
  }

  /** Outline the cell the crosshair is on (island-local grid coordinates). */
  function setHighlight(cell) {
    if (!cell) {
      highlight.visible = false;
      return;
    }
    highlight.visible = true;
    highlight.position.set(cell.x + 0.5, cell.y + 0.5, cell.z + 0.5);
  }

  const lookQuat = new THREE.Quaternion();
  const tiltQuat = new THREE.Quaternion();
  const axis = new THREE.Vector3();
  const tilted = new THREE.Vector3();
  const sp = new THREE.Vector3();

  /** Lean the island about its middle, downhill toward (dirX, dirZ). */
  function applyTilt(angleDeg, dirX, dirZ, altitude) {
    const rad = (angleDeg * Math.PI) / 180;
    // Rotating about (dirZ, 0, -dirX) sends the (dirX, 0, dirZ) side downward.
    axis.set(dirZ, 0, -dirX).normalize();
    if (!Number.isFinite(axis.x) || axis.lengthSq() < 0.5) axis.set(0, 0, 1);
    tiltQuat.setFromAxisAngle(axis, rad);
    islandGroup.quaternion.copy(tiltQuat);
    islandGroup.position.y = altitude;
  }

  /** Place the eye at local (x, y, z) and point it with yaw/pitch, both in the island's frame. */
  function placeCamera(x, y, z, yaw, pitch) {
    sp.set(x, y, z);
    islandGroup.localToWorld(sp);
    camera.position.copy(sp);
    lookQuat.setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'));
    camera.quaternion.copy(islandGroup.quaternion).multiply(lookQuat);
  }

  /** A world-space point (for the ring's target check) from an island-local point. */
  function toWorld(x, y, z) {
    tilted.set(x, y, z);
    return islandGroup.localToWorld(tilted);
  }

  function resize(width, height) {
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
  }

  function render() {
    if (dirty && worldRef) rebuild();
    renderer.render(scene, camera);
  }

  return {
    THREE,
    renderer,
    scene,
    camera,
    islandGroup,
    blocksGroup,
    materials,
    moteTexture,
    sunSprite,
    sunLight,
    hemi,
    attachWorld,
    markDirty,
    setHighlight,
    applyTilt,
    placeCamera,
    toWorld,
    resize,
    render,
    ringHeight: RING_HEIGHT,
    eyeHeight: PLAYER.eye,
    isSolid: (id) => id !== AIR,
  };
}
