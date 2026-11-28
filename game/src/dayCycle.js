// The sun and the clock. A day is eight minutes long: the sun rises out of the cloud sea with the
// first build, crosses the warm sky, and when it sets the run is over. A daybreak upgrade can buy
// more daylight. The phase names drive the HUD's day tag.
// remaining() is the number the HUD counts down; addTime() extends the day without moving the sun
// backwards, so an Extra Sunlight card simply stretches the arc.
import { DAY } from './config.js';

const FOG_DAY = 0xffae74;
const FOG_DUSK = 0xa8494a;

export function createDayCycle(view) {
  const state = { time: 0, duration: DAY.length, progress: 0, phase: 'sunrise', bought: 0 };
  const lightAt = view.sunLight.position;
  const duskTint = new view.THREE.Color(FOG_DUSK);

  function phaseAt(progress) {
    if (progress < 0.14) return 'sunrise';
    if (progress < 0.4) return 'morning';
    if (progress < 0.62) return 'noon';
    if (progress < 0.84) return 'afternoon';
    return 'sunset';
  }

  function apply() {
    const progress = Math.min(1, state.time / state.duration);
    state.progress = progress;
    state.phase = phaseAt(progress);

    const arc = progress * Math.PI;
    const x = -Math.cos(arc) * 330;
    const y = 10 + Math.sin(arc) * 250;
    const z = -250;
    view.sunSprite.position.set(x, y, z);
    lightAt.set(x * 0.35, Math.max(22, y * 0.5), z * 0.35);

    const dusk = progress > 0.82 ? (progress - 0.82) / 0.18 : 0;
    view.sunSprite.material.color.setRGB(1, 1 - dusk * 0.35, 1 - dusk * 0.55);
    view.hemi.intensity = 1.05 - dusk * 0.45;
    view.scene.fog.color.setHex(FOG_DAY).lerp(duskTint, dusk);
  }

  function update(dt) {
    state.time = Math.min(state.duration, state.time + dt);
    apply();
    return state;
  }

  /** Extend the day by `seconds`, keeping the sun where it is on the arc. */
  function addTime(seconds) {
    state.duration += seconds;
    state.bought += seconds;
    apply();
  }

  function remaining() {
    return Math.max(0, state.duration - state.time);
  }

  function reset() {
    state.time = 0;
    state.duration = DAY.length;
    state.bought = 0;
    apply();
  }

  apply();
  return { state, update, addTime, remaining, reset, apply };
}
