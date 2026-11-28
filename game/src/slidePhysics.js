// The island's second opinion. Past 25 degrees of lean, every loose block wants to go downhill: it
// skids one cell with a puff of dust, or tips over the rim and falls into the clouds. Anchors and the
// slate crust hold no matter how steep it gets, which is what makes a heavy anchor worth its weight.
// Pressure builds while the lean holds, so the first block goes at once and the rest follow in a
// trickle rather than the whole rim emptying in one frame.
import { AIR, BLOCKS } from './blockWeights.js';
import { TILT } from './config.js';

export function createSlider(view, world) {
  const { THREE } = view;
  const stage = view.blocksGroup;
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const gliders = [];
  const dust = [];
  let pressure = 0;

  function puff(x, y, z, spread, lift) {
    if (dust.length > 170) return;
    const material = new THREE.SpriteMaterial({
      map: view.moteTexture,
      color: 0xffe6c4,
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
    });
    const sprite = new THREE.Sprite(material);
    sprite.position.set(x + (Math.random() - 0.5) * spread, y + Math.random() * spread, z + (Math.random() - 0.5) * spread);
    const scale = 0.5 + Math.random() * 0.7;
    sprite.scale.set(scale, scale, 1);
    stage.add(sprite);
    dust.push({
      sprite,
      vx: (Math.random() - 0.5) * 1.5,
      vy: lift * (0.35 + Math.random() * 0.7),
      vz: (Math.random() - 0.5) * 1.5,
      born: 0,
      life: 0.55 + Math.random() * 0.45,
    });
  }

  function dustBurst(x, y, z, n = 8) {
    for (let i = 0; i < n; i += 1) puff(x, y, z, 1.1, 1.5);
  }

  /** A loose cube that travels from one cell to another; `falling` ones also drop and spin. */
  /**
   * Fly one block mesh from cell `from` to cell `to`; `falling` ones drop, spin and are gone for
   * good, while settled ones need a fresh look at the grid.
   */
  function launch(id, from, to, falling) {
    const mesh = new THREE.Mesh(cube, view.materials[id]);
    mesh.position.set(from.x + 0.5, from.y + 0.5, from.z + 0.5);
    stage.add(mesh);
    gliders.push({
      mesh, id, from, to, falling,
      settle: !falling,
      age: 0,
      duration: falling ? 0.95 : 0.34,
      spin: falling ? 3 + Math.random() * 3 : 0.8,
    });
    dustBurst(from.x + 0.5, from.y + 0.15, from.z + 0.5, 6);
    return gliders[gliders.length - 1];
  }

  /** Move one loose block a cell downhill. Returns 1 when the grid changed. */
  function slideOne(dirX, dirZ) {
    const loose = [];
    world.each((id, x, y, z) => {
      const block = BLOCKS[id];
      if (!block || !block.slips || block.grips) return;
      if (world.has(x, y + 1, z)) return;                // something is sitting on it
      if (x * dirX + z * dirZ < 1.2) return;             // only the downhill half lets go
      loose.push([x, y, z]);
    });
    if (!loose.length) return 0;

    const [x, y, z] = loose[Math.floor(Math.random() * loose.length)];
    const id = world.get(x, y, z);
    const stepX = Math.abs(dirX) >= Math.abs(dirZ) ? Math.sign(dirX) : 0;
    const stepZ = stepX === 0 ? Math.sign(dirZ) : 0;
    const nx = x + stepX;
    const nz = z + stepZ;

    world.clear(x, y, z);
    view.markDirty();

    const landingFree = world.get(nx, y, nz) === AIR;
    if (landingFree && world.has(nx, y - 1, nz)) {
      launch(id, { x, y, z }, { x: nx, y, z: nz }, false);
    } else {
      launch(id, { x, y, z }, { x: nx, y: y - 7, z: nz }, true);
    }
    return 1;
  }

  function update(dt, angle, dirX, dirZ) {
    for (let i = gliders.length - 1; i >= 0; i -= 1) {
      const g = gliders[i];
      g.age += dt;
      const t = Math.min(1, g.age / g.duration);
      const ease = t * t * (3 - 2 * t);
      g.mesh.position.x = g.from.x + 0.5 + (g.to.x - g.from.x) * ease;
      g.mesh.position.y = g.from.y + 0.5 + (g.to.y - g.from.y) * ease - (g.falling ? t * t * 3 : 0);
      g.mesh.position.z = g.from.z + 0.5 + (g.to.z - g.from.z) * ease;
      g.mesh.rotation.z = g.spin * t;
      g.mesh.rotation.x = g.spin * 0.55 * t;
      if (g.age > 0.1 && Math.random() < 0.28) {
        puff(g.mesh.position.x, g.mesh.position.y - 0.4, g.mesh.position.z, 0.4, 0.4);
      }
      if (t >= 1) {
        if (g.settle) {
          world.set(g.to.x, g.to.y, g.to.z, g.id);
          view.markDirty();
        }
        stage.remove(g.mesh);
        gliders.splice(i, 1);
      }
    }

    for (let i = dust.length - 1; i >= 0; i -= 1) {
      const d = dust[i];
      d.born += dt;
      d.vy -= 2.2 * dt;
      d.sprite.position.x += d.vx * dt;
      d.sprite.position.y += d.vy * dt;
      d.sprite.position.z += d.vz * dt;
      d.sprite.material.opacity = Math.max(0, 0.9 * (1 - d.born / d.life));
      d.sprite.scale.setScalar(0.7 * (1 + d.born * 1.6));
      if (d.born >= d.life) {
        stage.remove(d.sprite);
        d.sprite.material.dispose();
        dust.splice(i, 1);
      }
    }

    const lean = Math.abs(angle);
    if (lean < TILT.slip) {
      pressure = Math.max(0, pressure - dt);
      return 0;
    }

    // The steeper it is, the faster the loose blocks let go.
    pressure += dt * (0.55 + ((lean - TILT.slip) / 15) * 2.2);
    let moved = 0;
    while (pressure > 0.32) {
      pressure -= 0.32;
      const one = slideOne(dirX, dirZ);
      if (!one) break;
      moved += one;
    }
    return moved;
  }

  /** Freeze a slide mid-flight for a staged screenshot frame. */
  function stageSlide(id, from, to, progress) {
    const g = launch(id, from, to, false);
    g.age = g.duration * progress;
    dustBurst(from.x + 0.5, from.y, from.z + 0.5, 10);
    return g;
  }

  return { update, stageSlide, dustBurst };
}
