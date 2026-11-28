// The builder's body in island-local blocks: an upright box that walks the grid, steps up a single
// ledge, jumps and falls. Gravity pulls straight down the island's own axis, which is exactly why a
// leaning island becomes a slope you have to walk on. Feet sit at body.y, and the eye is PLAYER.eye
// above them.
import { AIR } from './blockWeights.js';
import { PLAYER } from './config.js';

const SKIN = 1e-6;

export function createPlayerBody(world) {
  const body = { x: 0.5, y: 1.001, z: 0.5, vx: 0, vy: 0, vz: 0, grounded: true };
  const state = { fell: false };

  /** Put the builder back on the island's middle, standing on the turf, with no momentum. */
  function spawn() {
    body.x = 0.5;
    body.y = 1.001;
    body.z = 0.5;
    body.vx = 0;
    body.vy = 0;
    body.vz = 0;
    body.grounded = true;
    state.fell = false;
  }

  const half = PLAYER.width / 2;

  /** Does the box at (x,y,z) overlap any solid cell? */
  function blocked(x, y, z) {
    const x0 = Math.floor(x - half);
    const x1 = Math.floor(x + half - SKIN);
    const z0 = Math.floor(z - half);
    const z1 = Math.floor(z + half - SKIN);
    const y0 = Math.floor(y + 0.001);
    const y1 = Math.floor(y + PLAYER.tall - SKIN);
    for (let cy = y0; cy <= y1; cy += 1) {
      for (let cz = z0; cz <= z1; cz += 1) {
        for (let cx = x0; cx <= x1; cx += 1) {
          if (world.get(cx, cy, cz) !== AIR) return true;
        }
      }
    }
    return false;
  }

  /** Would this cell be inside the player? (Blocks may not be placed into your own body.) */
  function occupies(cx, cy, cz) {
    return (
      cx + 1 > body.x - half &&
      cx < body.x + half &&
      cz + 1 > body.z - half &&
      cz < body.z + half &&
      cy + 1 > body.y &&
      cy < body.y + PLAYER.tall
    );
  }

  function tryStep(nextX, nextZ, axis) {
    const lifted = [PLAYER.step, PLAYER.step * 0.5];
    for (const lift of lifted) {
      const y = body.y + lift;
      const clearAtNext = axis === 'x' ? !blocked(nextX, y, body.z) : !blocked(body.x, y, nextZ);
      if (clearAtNext && !blocked(body.x, y, body.z)) {
        if (axis === 'x') body.x = nextX;
        else body.z = nextZ;
        body.y = y;
        return true;
      }
    }
    return false;
  }

  function slideHorizontal(dt) {
    const nextX = body.x + body.vx * dt;
    if (!blocked(nextX, body.y, body.z)) body.x = nextX;
    else if (body.grounded) tryStep(nextX, body.z, 'x');

    const nextZ = body.z + body.vz * dt;
    if (!blocked(body.x, body.y, nextZ)) body.z = nextZ;
    else if (body.grounded) tryStep(body.x, nextZ, 'z');
  }

  function step(dt, wish, jump, sprint) {
    const speed = sprint ? PLAYER.run : PLAYER.walk;
    body.vx = wish.x * speed;
    body.vz = wish.z * speed;

    if (jump && body.grounded) {
      body.vy = PLAYER.jump;
      body.grounded = false;
    }
    body.vy = Math.max(-34, body.vy - PLAYER.gravity * dt);

    slideHorizontal(dt);

    const nextY = body.y + body.vy * dt;
    body.grounded = false;
    if (!blocked(body.x, nextY, body.z)) {
      body.y = nextY;
    } else if (body.vy <= 0) {
      body.y = Math.floor(nextY) + 1;
      body.vy = 0;
      body.grounded = true;
      let lift = 0;
      while (blocked(body.x, body.y, body.z) && lift < 40) {
        body.y += 0.1;
        lift += 1;
      }
    } else {
      body.y = Math.ceil(nextY + PLAYER.tall) - PLAYER.tall - 0.01;
      body.vy = 0;
    }

    // Walked off the rim: the island's lift catches you and puts you back on its middle.
    state.fell = false;
    if (body.y < -18) {
      state.fell = true;
      spawn();
    }
    return body;
  }

  return { body, state, spawn, step, blocked, occupies };
}
