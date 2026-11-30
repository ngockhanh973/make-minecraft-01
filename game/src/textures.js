// Every picture in TILT: seven block faces and the sunset dome arrive as pictures from game/assets,
// while the teal cloud sea, the sun disc and the soft mote that dust and the ring's halo share are
// still painted in code. The painted faces below stay as the fallback, so the island is solid even
// if a picture never loads.
import { BLOCKS, EARTH, HOTBAR } from './blockWeights.js';

/** Pixel size of one painted block face. Nearest-neighbour filtering keeps the voxel look. */
const TILE = 16;

function canvasOf(w, h = w) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  return el;
}

/** A repeatable little random, so two loads paint the same textures. */
function noise(seed) {
  let state = (seed * 7919 + 104729) | 0;
  return () => {
    state = (state * 1103515245 + 12345) & 0x7fffffff;
    return state / 0x7fffffff;
  };
}

function shift(hex, delta) {
  const value = Number.parseInt(hex.slice(1), 16);
  const channel = (n) => Math.max(0, Math.min(255, n));
  const r = channel(((value >> 16) & 255) + delta);
  const g = channel(((value >> 8) & 255) + delta);
  const b = channel((value & 255) + delta);
  return `rgb(${r},${g},${b})`;
}

/** One block face: mottled body, a dark lip on two edges, then a motif for what the block is. */
function paintFace(block) {
  const el = canvasOf(TILE);
  const ctx = el.getContext('2d');
  const rand = noise(block.id * 131);

  ctx.fillStyle = block.base;
  ctx.fillRect(0, 0, TILE, TILE);
  for (let i = 0; i < 40; i += 1) {
    const x = Math.floor(rand() * TILE);
    const y = Math.floor(rand() * TILE);
    ctx.fillStyle = shift(block.base, rand() > 0.45 ? 14 : -18);
    ctx.fillRect(x, y, rand() > 0.7 ? 2 : 1, 1);
  }
  ctx.fillStyle = shift(block.base, -38);
  ctx.fillRect(0, TILE - 1, TILE, 1);
  ctx.fillRect(TILE - 1, 0, 1, TILE);

  switch (block.name) {
    case 'Turf': {
      // Bright blades along the top edge.
      for (let x = 0; x < TILE; x += 2) {
        ctx.fillStyle = shift(block.trim, Math.floor(rand() * 20) - 10);
        ctx.fillRect(x, 0, 1, 3 + Math.floor(rand() * 3));
      }
      break;
    }
    case 'Slate': {
      // Two strata lines across a grey face.
      ctx.fillStyle = shift(block.trim, -8);
      ctx.fillRect(1, 5, TILE - 2, 1);
      ctx.fillRect(1, 11, TILE - 2, 1);
      ctx.fillStyle = shift(block.base, 12);
      ctx.fillRect(3, 8, 4, 1);
      break;
    }
    case 'Dune': {
      // Wind ripples of pale grain.
      ctx.fillStyle = block.trim;
      for (let i = 0; i < 4; i += 1) ctx.fillRect(2 + i * 3, 4 + (i % 2) * 5, 2, 1);
      break;
    }
    case 'Balloon': {
      // Cream gores, like a hot-air balloon's skin.
      ctx.fillStyle = '#ffe9d2';
      ctx.fillRect(4, 0, 2, TILE);
      ctx.fillRect(11, 0, 2, TILE);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(5, 2, 1, 5);
      break;
    }
    case 'Anchor': {
      // Iron band and four rivets.
      ctx.fillStyle = block.trim;
      ctx.fillRect(1, 6, TILE - 2, 3);
      ctx.fillStyle = '#33404d';
      for (const [x, y] of [[2, 2], [13, 2], [2, 13], [13, 13]]) ctx.fillRect(x, y, 1, 1);
      break;
    }
    case 'Crystal': {
      // Facets catching the sun.
      ctx.strokeStyle = block.trim;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(3, 13);
      ctx.lineTo(7, 2);
      ctx.lineTo(10, 8);
      ctx.lineTo(13, 4);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(7, 5, 1, 1);
      break;
    }
    case 'Ember': {
      // Glowing cracks in cooled rock.
      ctx.strokeStyle = block.trim;
      ctx.beginPath();
      ctx.moveTo(2, 3);
      ctx.lineTo(6, 8);
      ctx.lineTo(3, 12);
      ctx.moveTo(9, 2);
      ctx.lineTo(12, 7);
      ctx.lineTo(9, 12);
      ctx.stroke();
      break;
    }
    case 'Earth': {
      // Root crumbs and pebbles in packed soil: dark dots, one pale stone, a vertical root line.
      for (let i = 0; i < 9; i += 1) {
        ctx.fillStyle = shift(block.trim, Math.floor(rand() * 30) - 14);
        ctx.fillRect(Math.floor(rand() * (TILE - 2)), Math.floor(rand() * (TILE - 2)), 2, 2);
      }
      ctx.fillStyle = '#c9a06c';
      ctx.fillRect(4, 11, 2, 1);
      ctx.fillRect(10, 4, 1, 1);
      ctx.fillStyle = shift(block.trim, -22);
      ctx.fillRect(8, 1, 1, 6);
      break;
    }
    default:
      break;
  }
  return el;
}

export function makeBlockMaterials(THREE) {
  const out = [null];
  // Earth is generated into the island but never held, so it is built with the same rules.
  for (const id of [...HOTBAR, EARTH]) {
    const block = BLOCKS[id];
    const texture = new THREE.CanvasTexture(paintFace(block));
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestMipmapLinearFilter;
    if ('colorSpace' in texture) texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.MeshLambertMaterial({ map: texture });
    if (block.name === 'Crystal') {
      material.emissive = new THREE.Color(0x2f8f86);
      material.emissiveIntensity = 0.45;
    } else if (block.name === 'Balloon') {
      material.emissive = new THREE.Color(0x5a1410);
      material.emissiveIntensity = 0.2;
    } else if (block.name === 'Ember') {
      material.emissive = new THREE.Color(0x6d2a08);
      material.emissiveIntensity = 0.25;
    }
    out[id] = material;
  }
  return out;
}

/**
 * A block face's pictures, best first: the seamless tile, then the single-shot render, then the
 * small SVG-derived one. The first file that loads wins; the painted face holds the fort if none do.
 */
const blockUrls = (name) => {
  const file = name.toLowerCase();
  return ['seamless', 'chatgpt', 'svg'].map((set) => new URL(`../assets/${set}/${file}.png`, import.meta.url).href);
};
const SKYBOX_URL = new URL('../assets/skybox-golden-hour.png', import.meta.url).href;

/** Load one picture; a missing file resolves to null so the painted face stays in place. */
function loadPicture(THREE, url) {
  return new Promise((resolve) => {
    new THREE.TextureLoader().load(url, resolve, undefined, () => resolve(null));
  });
}

/** The first picture in the list that exists, or null when the whole chain is missing. */
async function loadFirstPicture(THREE, urls) {
  for (const url of urls) {
    const picture = await loadPicture(THREE, url);
    if (picture) return picture;
  }
  return null;
}

/** Shared sampling rules: repeatable, sRGB, mipmapped, softened with a little anisotropy. */
function prepareTexture(THREE, texture) {
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.anisotropy = 4;
  if ('colorSpace' in texture) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Swap each block's painted face for its seamless photograph. The painted face and the block colour
 * stay underneath until the picture arrives, so a block is never invisible and a failed load simply
 * leaves the old look.
 */
export function loadBlockTextures(THREE, materials) {
  const jobs = HOTBAR.map(async (id) => {
    const block = BLOCKS[id];
    const picture = await loadFirstPicture(THREE, blockUrls(block.name));
    if (!picture) return false;
    prepareTexture(THREE, picture);
    const material = materials[id];
    const painted = material.map;
    material.map = picture;
    material.color.set(0xffffff);
    material.needsUpdate = true;
    painted?.dispose?.();
    return true;
  });
  return Promise.all(jobs).then((results) => results.every(Boolean));
}

/**
 * Put the equirectangular golden-hour sky on the dome. The dome keeps the day cycle's tint, so the
 * in-game sun still drives the light; this only replaces the gradient behind it.
 */
export async function loadSkybox(THREE, material) {
  const picture = await loadPicture(THREE, SKYBOX_URL);
  if (!picture) return false;
  prepareTexture(THREE, picture);
  const painted = material.map;
  material.map = picture;
  material.needsUpdate = true;
  painted?.dispose?.();
  return true;
}

/** The dome: purple overhead into pink, burnt orange and cream at the cloud line. */
export function makeSkyTexture(THREE) {
  const el = canvasOf(64);
  const ctx = el.getContext('2d');
  // The dome's equator (v = 0.5) is the horizon, and the canvas runs from the zenith (bottom of the
  // texture) to below the horizon (top). So the purple sits at the end that maps to the sky's crown.
  const grad = ctx.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, '#2a1a38');
  grad.addColorStop(0.26, '#4d2a52');
  grad.addColorStop(0.42, '#8a3a58');
  grad.addColorStop(0.478, '#c25065');
  grad.addColorStop(0.5, '#ff8f4a');
  grad.addColorStop(0.56, '#ffb06a');
  grad.addColorStop(0.66, '#ffcf9e');
  grad.addColorStop(0.76, '#ffd9b6');
  grad.addColorStop(0.88, '#bb5578');
  grad.addColorStop(1, '#5e2a70');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(el);
  if ('colorSpace' in texture) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * The cloud sea: a field of square cloud tops, not a flat colour wash. Eight shades of teal in 16 px
 * blocks, with bright foam banks and deep troughs, tiled far across the plane under the island.
 */
export function makeCloudTexture(THREE) {
  const size = 128;
  const cell = 8;
  const el = canvasOf(size);
  const ctx = el.getContext('2d');
  const SHADES = ['#1d7c85', '#248c8c', '#2a9a97', '#35aaa2', '#48b9ac', '#6ac9ba', '#93dcd0', '#bfeee4'];
  const rand = noise(11);
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      ctx.fillStyle = SHADES[Math.floor(rand() * SHADES.length)];
      ctx.fillRect(x, y, cell, cell);
      // A one-pixel lip on two edges gives every square cell a lit top and a shaded bottom.
      ctx.fillStyle = 'rgba(255, 246, 214, 0.18)';
      ctx.fillRect(x, y, cell, 1);
      ctx.fillStyle = 'rgba(8, 52, 62, 0.16)';
      ctx.fillRect(x, y + cell - 1, cell, 1);
    }
  }
  // Foam banks: clusters of very pale cells, so the sea has structure at any crop.
  for (let i = 0; i < 9; i += 1) {
    const cx = Math.floor(rand() * (size / cell)) * cell;
    const cy = Math.floor(rand() * (size / cell)) * cell;
    for (let k = 0; k < 5; k += 1) {
      const x = (cx + Math.floor(rand() * 3) * cell) % size;
      const y = (cy + Math.floor(rand() * 3) * cell) % size;
      ctx.fillStyle = rand() > 0.4 ? 'rgba(214, 250, 242, 0.55)' : 'rgba(255, 250, 232, 0.6)';
      ctx.fillRect(x, y, cell, cell);
    }
  }
  const texture = new THREE.CanvasTexture(el);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(14, 14);
  texture.magFilter = THREE.NearestFilter;
  if ('colorSpace' in texture) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** The sun: a warm disc with a wide, soft halo. */
export function makeSunTexture(THREE) {
  const el = canvasOf(128);
  const ctx = el.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, '#fffbe6');
  grad.addColorStop(0.34, '#ffe47a');
  grad.addColorStop(0.62, 'rgba(255,170,80,0.55)');
  grad.addColorStop(1, 'rgba(255,120,60,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(el);
  if ('colorSpace' in texture) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * The second body: a small pale planet hanging in the sunset, half in shade, with a faint halo.
 * One more round shape in a sky of squares, so the sky has depth without another cloud.
 */
export function makeMoonTexture(THREE) {
  const el = canvasOf(128);
  const ctx = el.getContext('2d');
  const halo = ctx.createRadialGradient(64, 64, 24, 64, 64, 62);
  halo.addColorStop(0, 'rgba(255, 226, 196, 0.55)');
  halo.addColorStop(1, 'rgba(255, 180, 150, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 128, 128);
  const body = ctx.createRadialGradient(50, 48, 6, 64, 64, 30);
  body.addColorStop(0, '#fff4e2');
  body.addColorStop(0.62, '#f3cfc4');
  body.addColorStop(1, '#c58f9f');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(64, 64, 28, 0, Math.PI * 2);
  ctx.fill();
  // The terminator: the side away from the sun sits in violet shade.
  ctx.fillStyle = 'rgba(96, 52, 92, 0.42)';
  ctx.beginPath();
  ctx.arc(78, 58, 28, 0, Math.PI * 2);
  ctx.arc(70, 58, 26, 0, Math.PI * 2, true);
  ctx.fill();
  const texture = new THREE.CanvasTexture(el);
  if ('colorSpace' in texture) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * The plumb laser's skin: bright dashes on clear ground. Wrapped round a thin cylinder it reads as a
 * measuring beam rather than a light-shaft, which is what makes it look like it hangs from the ring.
 */
export function makeBeamTexture(THREE) {
  const el = canvasOf(16, 128);
  const ctx = el.getContext('2d');
  for (let y = 0; y < 128; y += 16) {
    const grad = ctx.createLinearGradient(0, y, 0, y + 10);
    grad.addColorStop(0, 'rgba(255,246,214,0.95)');
    grad.addColorStop(1, 'rgba(255,196,90,0.1)');
    ctx.fillStyle = grad;
    ctx.fillRect(4, y, 8, 9);
  }
  const texture = new THREE.CanvasTexture(el);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 5);
  if ('colorSpace' in texture) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** The ghost level plane: a faint gold surveyor's grid, so a "flat" surface is visible as flat. */
export function makeLevelGridTexture(THREE) {
  const size = 128;
  const el = canvasOf(size);
  const ctx = el.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(255,226,168,0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, size - 2, size - 2);
  ctx.strokeStyle = 'rgba(255,214,150,0.28)';
  ctx.lineWidth = 1;
  for (let i = 32; i < size; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(el);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 4);
  if ('colorSpace' in texture) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** One soft speck, shared by the sliding blocks' dust and the ring's orbiting motes. */
export function makeMoteTexture(THREE) {
  const el = canvasOf(32);
  const ctx = el.getContext('2d');
  const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
  grad.addColorStop(0, 'rgba(255,244,214,0.95)');
  grad.addColorStop(1, 'rgba(255,220,170,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 32);
  const texture = new THREE.CanvasTexture(el);
  if ('colorSpace' in texture) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
