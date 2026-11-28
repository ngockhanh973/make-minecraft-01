// A straight walk through the block grid (the Amanatides–Woo traversal) from the eye along the look
// vector. It gives back the first solid cell and the face it was entered through, which is what the
// break and place actions need. Island-local space, like the grid itself.
// The face points outward from the hit block, so placing is just cell + face.
import { AIR } from './blockWeights.js';

/**
 * Walk from `origin` along `dir` for at most `reach` blocks and report the first solid cell.
 * Returns null when the ray leaves the grid without meeting a block.
 */
export function pickCell(world, origin, dir, reach) {
  let x = Math.floor(origin.x);
  let y = Math.floor(origin.y);
  let z = Math.floor(origin.z);
  let face = { x: 0, y: 1, z: 0 };
  if (world.get(x, y, z) !== AIR) return { x, y, z, face };

  const stepX = Math.sign(dir.x);
  const stepY = Math.sign(dir.y);
  const stepZ = Math.sign(dir.z);

  const dx = dir.x === 0 ? Infinity : Math.abs(1 / dir.x);
  const dy = dir.y === 0 ? Infinity : Math.abs(1 / dir.y);
  const dz = dir.z === 0 ? Infinity : Math.abs(1 / dir.z);

  let nearX = dir.x === 0 ? Infinity : (stepX > 0 ? x + 1 - origin.x : origin.x - x) * dx;
  let nearY = dir.y === 0 ? Infinity : (stepY > 0 ? y + 1 - origin.y : origin.y - y) * dy;
  let nearZ = dir.z === 0 ? Infinity : (stepZ > 0 ? z + 1 - origin.z : origin.z - z) * dz;

  for (let guard = 0; guard < 72; guard += 1) {
    if (Math.min(nearX, nearY, nearZ) > reach) return null;
    if (nearX <= nearY && nearX <= nearZ) {
      x += stepX;
      nearX += dx;
      face = { x: -stepX, y: 0, z: 0 };
    } else if (nearY <= nearZ) {
      y += stepY;
      nearY += dy;
      face = { x: 0, y: -stepY, z: 0 };
    } else {
      z += stepZ;
      nearZ += dz;
      face = { x: 0, y: 0, z: -stepZ };
    }
    if (world.get(x, y, z) !== AIR) return { x, y, z, face };
  }
  return null;
}
