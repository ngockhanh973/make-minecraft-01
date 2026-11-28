// A grid walk from the eye along the look direction (Amanatides–Woo): returns the first solid block
// hit and which face was crossed, so the game can break it or place against it. Works in island-local
// coordinates, which is where the voxel grid lives.
import { AIR } from './blockWeights.js';

export function castRay(world, ox, oy, oz, dx, dy, dz, maxDist) {
  let x = Math.floor(ox);
  let y = Math.floor(oy);
  let z = Math.floor(oz);

  if (world.get(x, y, z) !== AIR) return { x, y, z, nx: 0, ny: 1, nz: 0 };

  const stepX = dx > 0 ? 1 : dx < 0 ? -1 : 0;
  const stepY = dy > 0 ? 1 : dy < 0 ? -1 : 0;
  const stepZ = dz > 0 ? 1 : dz < 0 ? -1 : 0;

  const invX = dx === 0 ? Infinity : Math.abs(1 / dx);
  const invY = dy === 0 ? Infinity : Math.abs(1 / dy);
  const invZ = dz === 0 ? Infinity : Math.abs(1 / dz);

  let tMaxX = dx === 0 ? Infinity : (stepX > 0 ? x + 1 - ox : ox - x) * invX;
  let tMaxY = dy === 0 ? Infinity : (stepY > 0 ? y + 1 - oy : oy - y) * invY;
  let tMaxZ = dz === 0 ? Infinity : (stepZ > 0 ? z + 1 - oz : oz - z) * invZ;

  let normal = { x: 0, y: 0, z: 0 };
  for (let i = 0; i < 64; i += 1) {
    const t = Math.min(tMaxX, tMaxY, tMaxZ);
    if (t > maxDist) return null;
    if (tMaxX <= tMaxY && tMaxX <= tMaxZ) {
      x += stepX;
      tMaxX += invX;
      normal = { x: -stepX, y: 0, z: 0 };
    } else if (tMaxY <= tMaxZ) {
      y += stepY;
      tMaxY += invY;
      normal = { x: 0, y: -stepY, z: 0 };
    } else {
      z += stepZ;
      tMaxZ += invZ;
      normal = { x: 0, y: 0, z: -stepZ };
    }
    if (world.get(x, y, z) !== AIR) return { x, y, z, nx: normal.x, ny: normal.y, nz: normal.z };
  }
  return null;
}
