// The builder's body, in island-local blocks: a narrow box that walks on the voxel grid, steps up
// ledges, jumps and falls. Its feet sit at body.y, so standing on the turf's top (block y = 0) means
// body.y = 1. Local gravity pulls straight down the island's own axis, so a leaning island really is
// a slope you walk on.
import { AIR } from './blockWeights.js';
import { PLAYER } from './config.js';

export function createPlayerBody(world) {
  const body = { x: 0.5, y: 1, z: 0.5, vx: 0, vy: 0, vz: 0, onGround: true };
  const state = { fell: false };

  function spawn() {
    body.x = 0.5;
    body.z = 0.5;
    body.y = 1.001;
    body.vx = 0;
    body.vy = 0;
    body.vz = 0;
    body.onGround = true;
    state.fell = false;
  }

  /** Whether the box at (x, y, z) would overlap a solid block. */
  function collides(x, y, z) {
    const x0 = Math.floor(x - PLAYER.half);
    const x1 = Math.floor(x + PLAYER.half - 1e-6);
    const z0 = Math.floor(z - PLAYER.half);
    const z1 = Math.floor(z + PLAYER.half - 1e-6);
    const y0 = Math.floor(y + 0.001);
    const y1 = Math.floor(y + PLAYER.height - 1e-6);
    for (let by = y0; by <= y1; by += 1) {
      for (let bz = z0; bz <= z1; bz += 1) {
        for (let bx = x0; bx <= x1; bx += 1) {
          if (world.get(bx, by, bz) !== AIR) return true;
        }
      }
    }
    return false;
  }

  /** Whether a cell sits inside the player's box (no placing a block on yourself). */
  function occupies(cx, cy, cz) {
    return (
      cx + 1 > body.x - PLAYER.half &&
      cx < body.x + PLAYER.half &&
      cz + 1 > body.z - PLAYER.half &&
      cz < body.z + PLAYER.half &&
      cy + 1 > body.y &&
      cy < body.y + PLAYER.height
    );
  }

  function moveAxis(dx, dz) {
    if (dx !== 0) {
      const nx = body.x + dx;
      if (!collides(nx, body.y, body.z)) body.x = nx;
      else if (body.onGround) {
        for (const lift of [PLAYER.stepUp, PLAYER.stepUp * 0.5]) {
          if (!collides(nx, body.y + lift, body.z) && !collides(body.x, body.y + lift, body.z)) {
            body.x = nx;
            body.y += lift;
            break;
          }
        }
      }
    }
    if (dz !== 0) {
      const nz = body.z + dz;
      if (!collides(body.x, body.y, nz)) body.z = nz;
      else if (body.onGround) {
        for (const lift of [PLAYER.stepUp, PLAYER.stepUp * 0.5]) {
          if (!collides(body.x, body.y + lift, nz) && !collides(body.x, body.y + lift, body.z)) {
            body.z = nz;
            body.y += lift;
            break;
          }
        }
      }
    }
  }

  /** One physics step. `wish` is a local-space direction, `jump` and `sprint` are held keys. */
  function update(dt, wish, jump, sprint) {
    const speed = sprint ? PLAYER.sprint : PLAYER.speed;
    body.vx = wish.x * speed;
    body.vz = wish.z * speed;
    if (jump && body.onGround) {
      body.vy = PLAYER.jump;
      body.onGround = false;
    }
    body.vy -= PLAYER.gravity * dt;
    if (body.vy < -34) body.vy = -34;

    moveAxis(body.vx * dt, body.vz * dt);

    const ny = body.y + body.vy * dt;
    body.onGround = false;
    if (!collides(body.x, ny, body.z)) body.y = ny;
    else if (body.vy <= 0) {
      body.y = Math.floor(ny) + 1;
      body.vy = 0;
      body.onGround = true;
      // If the snap still overlaps (a ledge edge), nudge clear upward.
      let guard = 0;
      while (collides(body.x, body.y, body.z) && guard < 40) {
        body.y += 0.1;
        guard += 1;
      }
    } else {
      body.y = Math.ceil(ny + PLAYER.height) - PLAYER.height - 0.01;
      body.vy = 0;
    }

    // Walked off the island: the island's lift catches you and sets you back on its middle.
    state.fell = false;
    if (body.y < -18) {
      state.fell = true;
      spawn();
    }
    return body;
  }

  return { body, state, spawn, update, collides, occupies };
}
