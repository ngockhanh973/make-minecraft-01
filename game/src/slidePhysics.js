// The island's second opinion: past 25° of lean, loose blocks (Dune and Balloon) let go. They skid a
// cell downhill with a dust trail, or tumble off the rim into the clouds. Anchor blocks and the
// crust hold, which is what makes anchoring a slope worth its weight.
import { AIR, BLOCKS } from './blockWeights.js';
import { SLIDE_TILT } from './config.js';

export function createSlidePhysics(view, world) {
  const { THREE } = view;
  const group = view.blocksGroup;
  const slides = [];
  const dust = [];
  const dustTexture = view.moteTexture;
  let clock = 0;
  let events = 0;

  const cube = new THREE.BoxGeometry(1, 1, 1);

  function puff(x, y, z, spread = 0.5, lift = 1.4) {
    if (dust.length > 160) return;
    const material = new THREE.SpriteMaterial({ map: dustTexture, transparent: true, depthWrite: false, opacity: 0.85, color: 0xffe6c4 });
    const sprite = new THREE.Sprite(material);
    sprite.position.set(x + (Math.random() - 0.5) * spread, y + Math.random() * spread, z + (Math.random() - 0.5) * spread);
    const scale = 0.5 + Math.random() * 0.7;
    sprite.scale.set(scale, scale, 1);
    group.add(sprite);
    dust.push({
      sprite,
      vx: (Math.random() - 0.5) * 1.4,
      vy: lift * (0.4 + Math.random() * 0.8),
      vz: (Math.random() - 0.5) * 1.4,
      life: 0.55 + Math.random() * 0.45,
      age: 0,
    });
  }

  function dustBurst(x, y, z, count = 8) {
    for (let i = 0; i < count; i += 1) puff(x, y, z, 1.1, 1.6);
  }

  /** Attach a visual block that travels from one cell to another over `duration` seconds. */
  function animateBlock(id, from, to, duration, falling) {
    const mesh = new THREE.Mesh(cube, view.materials[id]);
    mesh.position.set(from.x + 0.5, from.y + 0.5, from.z + 0.5);
    group.add(mesh);
    slides.push({ mesh, id, from, to, falling, age: 0, duration, spin: falling ? 3 + Math.random() * 3 : 0.8 });
    dustBurst(from.x + 0.5, from.y, from.z + 0.5, 5);
  }

  /** Move one loose block one cell downhill; return true when the grid changed. */
  function slideOne(dirX, dirZ) {
    const candidates = [];
    world.forEach((id, x, y, z) => {
      const block = BLOCKS[id];
      if (!block.loose || block.grip) return;
      if (world.has(x, y + 1, z)) return;
      if (x * dirX + z * dirZ < 1.2) return;
      candidates.push([x, y, z]);
    });
    if (candidates.length === 0) return false;
    const [x, y, z] = candidates[Math.floor(Math.random() * candidates.length)];
    const id = world.get(x, y, z);
    const stepX = Math.abs(dirX) >= Math.abs(dirZ) ? Math.sign(dirX) : 0;
    const stepZ = stepX === 0 ? Math.sign(dirZ) : 0;
    const nx = x + stepX;
    const nz = z + stepZ;
    const landing = world.get(nx, y, nz);
    world.removeBlock(x, y, z);
    view.markDirty();
    events += 1;
    if (landing === AIR && world.has(nx, y - 1, nz)) {
      animateBlock(id, { x, y, z }, { x: nx, y, z: nz }, 0.34, false);
      slides[slides.length - 1].settle = true;
    } else {
      animateBlock(id, { x, y, z }, { x: nx, y: y - 6, z: nz }, 0.9, true);
      dustBurst(x + 0.5, y, z + 0.5, 7);
    }
    return true;
  }

  function update(dt, angle, dirX, dirZ) {
    events = 0;
    for (let i = slides.length - 1; i >= 0; i -= 1) {
      const s = slides[i];
      s.age += dt;
      const t = Math.min(1, s.age / s.duration);
      const ease = t * t * (3 - 2 * t);
      s.mesh.position.x = s.from.x + 0.5 + (s.to.x - s.from.x) * ease;
      s.mesh.position.y = s.from.y + 0.5 + (s.to.y - s.from.y) * ease - (s.falling ? t * t * 3 : 0);
      s.mesh.position.z = s.from.z + 0.5 + (s.to.z - s.from.z) * ease;
      s.mesh.rotation.z = s.spin * t;
      s.mesh.rotation.x = s.spin * 0.6 * t;
      if (s.age > 0.12 && Math.random() < 0.25) puff(s.mesh.position.x, s.mesh.position.y - 0.4, s.mesh.position.z, 0.4, 0.4);
      if (t >= 1) {
        if (s.settle) {
          world.setBlock(s.to.x, s.to.y, s.to.z, s.id);
          view.markDirty();
        }
        group.remove(s.mesh);
        slides.splice(i, 1);
      }
    }

    for (let i = dust.length - 1; i >= 0; i -= 1) {
      const p = dust[i];
      p.age += dt;
      p.vy -= 2.2 * dt;
      p.sprite.position.x += p.vx * dt;
      p.sprite.position.y += p.vy * dt;
      p.sprite.position.z += p.vz * dt;
      p.sprite.material.opacity = Math.max(0, 0.9 * (1 - p.age / p.life));
      const grow = 1 + p.age * 1.6;
      p.sprite.scale.setScalar(grow * 0.7);
      if (p.age >= p.life) {
        group.remove(p.sprite);
        p.sprite.material.dispose();
        dust.splice(i, 1);
      }
    }

    if (Math.abs(angle) < SLIDE_TILT) {
      clock = Math.max(0, clock - dt);
      return 0;
    }
    const pressure = (Math.abs(angle) - SLIDE_TILT) / 15;
    clock += dt * (0.55 + pressure * 2.2);
    let slid = 0;
    while (clock > 0.32) {
      clock -= 0.32;
      if (slideOne(dirX, dirZ)) slid += 1;
      else break;
    }
    return slid;
  }

  /** Stage a block caught mid-skid, with dust: used by the screenshot scene. */
  function stageSlide(id, from, to, progress) {
    animateBlock(id, from, to, 0.34, false);
    const s = slides[slides.length - 1];
    s.age = s.duration * progress;
    dustBurst(from.x + 0.5, from.y, from.z + 0.5, 10);
    return s;
  }

  return { update, stageSlide, dustBurst };
}
