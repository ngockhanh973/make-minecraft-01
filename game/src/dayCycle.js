// The sun and the clock. One day lasts eight minutes: the sun climbs out of the cloud sea at the
// start, crosses the warm sky, and setting ends the run. Upgrades can buy more daylight.
import { DAY_SECONDS } from './config.js';

const SKY_DAY = 0xffae74;
const SKY_DUSK = 0xa8494a;

export function createDayCycle(view) {
  const state = { time: 0, duration: DAY_SECONDS, progress: 0, phase: 'sunrise', bonus: 0 };
  const lightPos = view.sunLight.position;

  function phaseFor(progress) {
    if (progress < 0.14) return 'sunrise';
    if (progress < 0.4) return 'morning';
    if (progress < 0.62) return 'noon';
    if (progress < 0.84) return 'afternoon';
    return 'sunset';
  }

  function apply() {
    const p = Math.min(1, state.time / state.duration);
    state.progress = p;
    state.phase = phaseFor(p);
    const arc = p * Math.PI;
    const x = -Math.cos(arc) * 330;
    const y = 10 + Math.sin(arc) * 250;
    const z = -250;
    view.sunSprite.position.set(x, y, z);
    lightPos.set(x * 0.35, Math.max(22, y * 0.5), z * 0.35);
    if (p > 0.82) {
      const dusk = (p - 0.82) / 0.18;
      view.sunSprite.material.color.setRGB(1, 1 - dusk * 0.35, 1 - dusk * 0.55);
      view.hemi.intensity = 1.05 - dusk * 0.45;
      view.scene.fog.color.setHex(SKY_DAY).lerp(new view.THREE.Color(SKY_DUSK), dusk);
    } else {
      view.sunSprite.material.color.setRGB(1, 1, 1);
      view.hemi.intensity = 1.05;
      view.scene.fog.color.setHex(SKY_DAY);
    }
  }

  function update(dt) {
    state.time = Math.min(state.duration, state.time + dt);
    apply();
    return state;
  }

  function addTime(seconds) {
    state.duration += seconds;
    state.bonus += seconds;
  }

  function remaining() {
    return Math.max(0, state.duration - state.time);
  }

  function reset() {
    state.time = 0;
    state.duration = DAY_SECONDS;
    state.bonus = 0;
    apply();
  }

  apply();
  return { state, update, addTime, remaining, reset, apply };
}
