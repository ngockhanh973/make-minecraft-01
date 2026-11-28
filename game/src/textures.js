// Every picture in TILT is drawn here at load time, in code: the seven 16-pixel block textures, the
// sunset sky dome, the cloud-sea sheet and the sun sprite. No image files, no network.
import { BLOCKS, HOTBAR } from './blockWeights.js';

const SIZE = 16;

function makeCanvas(size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return canvas;
}

/** Deterministic speckle noise, so a reload gives the same textures. */
function speckle(seed) {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function shade(hex, amount) {
  const n = Number.parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + amount));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (n & 255) + amount));
  return `rgb(${r},${g},${b})`;
}

function drawBlock(block) {
  const canvas = makeCanvas(SIZE);
  const ctx = canvas.getContext('2d');
  const rand = speckle(block.id);
  ctx.fillStyle = block.colour;
  ctx.fillRect(0, 0, SIZE, SIZE);
  // Mottled grit so faces read as material, not flat fill.
  for (let i = 0; i < 34; i += 1) {
    const x = Math.floor(rand() * SIZE);
    const y = Math.floor(rand() * SIZE);
    ctx.fillStyle = shade(block.colour, rand() > 0.5 ? 16 : -20);
    ctx.fillRect(x, y, 1 + Math.floor(rand() * 2), 1 + Math.floor(rand() * 2));
  }
  // A darker seam along two edges gives each block a readable lip.
  ctx.fillStyle = shade(block.colour, -34);
  ctx.fillRect(0, SIZE - 1, SIZE, 1);
  ctx.fillRect(SIZE - 1, 0, 1, SIZE);

  if (block.id === 1) {
    // Turf: bright blades along the top.
    for (let x = 0; x < SIZE; x += 2) {
      ctx.fillStyle = shade(block.trim, Math.floor(rand() * 26) - 8);
      ctx.fillRect(x, 0, 1, 4 + Math.floor(rand() * 3));
    }
  } else if (block.id === 2) {
    // Slate: horizontal strata.
    ctx.fillStyle = shade(block.trim, -6);
    ctx.fillRect(1, 5, SIZE - 2, 1);
    ctx.fillRect(1, 11, SIZE - 2, 1);
  } else if (block.id === 3) {
    // Dune: a ripple of lighter grains.
    ctx.fillStyle = block.trim;
    for (let i = 0; i < 4; i += 1) ctx.fillRect(2 + i * 3, 5 + (i % 2), 2, 1);
  } else if (block.id === 4) {
    // Balloon: cream vertical stripes on a warm skin.
    ctx.fillStyle = '#ffe9d2';
    ctx.fillRect(4, 0, 2, SIZE);
    ctx.fillRect(11, 0, 2, SIZE);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(5, 2, 1, 5);
  } else if (block.id === 5) {
    // Anchor: an iron band across the face and rivets in the corners.
    ctx.fillStyle = block.trim;
    ctx.fillRect(1, 6, SIZE - 2, 3);
    ctx.fillStyle = '#33404d';
    for (const [x, y] of [[2, 2], [13, 2], [2, 13], [13, 13]]) ctx.fillRect(x, y, 1, 1);
  } else if (block.id === 6) {
    // Crystal: pale facets catching light.
    ctx.strokeStyle = block.trim;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(3, 13);
    ctx.lineTo(7, 2);
    ctx.lineTo(11, 8);
    ctx.lineTo(13, 4);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillRect(7, 5, 1, 1);
  } else if (block.id === 7) {
    // Ember: glowing cracks.
    ctx.strokeStyle = block.trim;
    ctx.beginPath();
    ctx.moveTo(2, 4);
    ctx.lineTo(6, 8);
    ctx.lineTo(3, 12);
    ctx.moveTo(9, 2);
    ctx.lineTo(12, 7);
    ctx.lineTo(9, 11);
    ctx.stroke();
  }
  return canvas;
}

/** All seven block materials, indexed by block id (0 is null). */
export function createBlockMaterials(THREE) {
  const materials = [null];
  for (const id of HOTBAR) {
    const block = BLOCKS[id];
    const texture = new THREE.CanvasTexture(drawBlock(block));
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestMipmapLinearFilter;
    texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.MeshLambertMaterial({ map: texture });
    if (id === 6) {
      material.emissive = new THREE.Color(0x2f8f86);
      material.emissiveIntensity = 0.45;
    } else if (id === 4) {
      material.emissive = new THREE.Color(0x5a1410);
      material.emissiveIntensity = 0.2;
    }
    materials[id] = material;
  }
  return materials;
}

/** The sunset dome: burnt orange overhead fading to cream at the horizon. */
export function createSkyTexture(THREE) {
  const canvas = makeCanvas(64);
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, '#8f2f3f');
  grad.addColorStop(0.42, '#f2713c');
  grad.addColorStop(0.68, '#ffb063');
  grad.addColorStop(1, '#ffe2ad');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** The teal sea of clouds with pale foam, tiled across a wide plane. */
export function createCloudTexture(THREE) {
  const size = 128;
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#2aa0a0');
  grad.addColorStop(0.5, '#1a7d86');
  grad.addColorStop(1, '#3fb7ae');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const rand = speckle(11);
  for (let i = 0; i < 90; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 3 + rand() * 9;
    ctx.fillStyle = rand() > 0.55 ? 'rgba(198,240,232,0.30)' : 'rgba(10,60,70,0.22)';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(14, 14);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** A soft radial sun disc, warm in the middle. */
export function createSunTexture(THREE) {
  const canvas = makeCanvas(128);
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, '#fffbe6');
  grad.addColorStop(0.34, '#ffe47a');
  grad.addColorStop(0.62, 'rgba(255,170,80,0.55)');
  grad.addColorStop(1, 'rgba(255,120,60,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Small white speck texture shared by dust puffs and the ring's motes. */
export function createMoteTexture(THREE) {
  const canvas = makeCanvas(32);
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
  grad.addColorStop(0, 'rgba(255,244,214,0.95)');
  grad.addColorStop(1, 'rgba(255,220,170,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 32);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
