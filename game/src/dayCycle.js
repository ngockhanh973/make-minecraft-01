// The sun and the clock. A day is eight minutes long: the sun rises out of the cloud sea with the
// first build, crosses the warm sky, and when it sets the run is over. A daybreak upgrade can buy
// more daylight. The phase names drive the HUD's day tag.
// remaining() is the number the HUD counts down; addTime() extends the day without moving the sun
// backwards, so an Extra Sunlight card simply stretches the arc.
// The light is on the same clock as the sun: warm and high at noon, then a low orange key on one
// face of the tower with a cool violet rim in the shade, which is the look the cover still wants.
import { DAY } from './config.js';

const FOG_DAY = 0xffae74;
const FOG_GOLD = 0xff9455;
const FOG_DUSK = 0xa8494a;

const SUN_NOON = 0xfff4dc;
const SUN_GOLD = 0xffa152;
const SUN_SET = 0xff6a44;
const HEMI_SKY_DAY = 0xffdcb0;
const HEMI_SKY_GOLD = 0xffb47a;
const HEMI_GROUND_DAY = 0x2a6b74;
const HEMI_GROUND_GOLD = 0x5b3a8f;
const SKY_CLEAR = 0xffffff;
const SKY_GOLD = 0xffeccc;

const smooth = (edge0, edge1, x) => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

export function createDayCycle(view) {
  const state = { time: 0, duration: DAY.length, progress: 0, phase: 'sunrise', bought: 0, golden: 0 };
  const lightAt = view.sunLight.position;
  const rimAt = view.rim.position;
  const { Color } = view.THREE;
  const sunTint = new Color(SUN_NOON);
  const skyTint = new Color(SKY_CLEAR);
  const skyClearTint = new Color(SKY_CLEAR);
  const skyGoldTint = new Color(SKY_GOLD);
  const fogTint = new Color(FOG_DAY);
  const dayGold = new Color(SUN_GOLD);
  const dayRed = new Color(SUN_SET);
  const skyDay = new Color(HEMI_SKY_DAY);
  const skyGold = new Color(HEMI_SKY_GOLD);
  const groundDay = new Color(HEMI_GROUND_DAY);
  const groundGold = new Color(HEMI_GROUND_GOLD);
  const fogDay = new Color(FOG_DAY);
  const fogGold = new Color(FOG_GOLD);
  const duskTint = new Color(FOG_DUSK);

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
    const gold = smooth(0.5, 0.88, progress);
    state.golden = gold;

    const arc = progress * Math.PI;
    const x = -Math.cos(arc) * 330;
    const y = 10 + Math.sin(arc) * 250;
    const z = -250;
    view.sunSprite.position.set(x, y, z);
    // The key light sinks with the sun and swings round to rake one face of the tower.
    lightAt.set(x * 0.35, Math.max(16, y * 0.5 - gold * 26), z * 0.35);
    view.sunSprite.scale.setScalar(110 + gold * 34);

    const dusk = progress > 0.9 ? (progress - 0.9) / 0.1 : 0;

    sunTint.set(SUN_NOON).lerp(dayGold, gold).lerp(dayRed, dusk * 0.75);
    view.sunLight.color.copy(sunTint);
    view.sunLight.intensity = 1.35 - gold * 0.16 - dusk * 0.3;

    // Cool violet fills the faces the warm key cannot reach, and a violet rim outlines them.
    view.hemi.color.copy(skyDay).lerp(skyGold, gold);
    view.hemi.groundColor.copy(groundDay).lerp(groundGold, gold);
    view.hemi.intensity = 1.05 - gold * 0.2 - dusk * 0.3;
    rimAt.set(-x * 0.3, 34, -z * 0.3);
    view.rim.intensity = gold * 0.55 + dusk * 0.2;

    skyTint.copy(skyClearTint).lerp(skyGoldTint, gold);
    view.sky.material.color.copy(skyTint);
    view.sunSprite.material.color.setRGB(1, 1 - dusk * 0.3, 1 - dusk * 0.5);

    fogTint.copy(fogDay).lerp(fogGold, gold).lerp(duskTint, dusk);
    view.scene.fog.color.copy(fogTint);
  }

  function update(dt) {
    state.time = Math.min(state.duration, state.time + dt);
    apply();
    return state;
  }

  /**
   * A staged still's light. The game's own sun swings round to the far side of the island at dusk,
   * which is right in motion but puts the camera-facing faces in shade in a photograph. Here the sun
   * disc is hung where the frame wants it and the warm key is raked across the island's near side,
   * so the island is lit rather than a dark smear under a bright sky.
   */
  function stage(sun, key) {
    view.sunSprite.position.set(sun[0], sun[1], sun[2]);
    view.sunSprite.scale.setScalar(170);
    view.sunSprite.material.color.setRGB(1, 0.92, 0.82);
    lightAt.set(key[0], key[1], key[2]);
    view.sunLight.color.set(0xffd7a4);
    view.sunLight.intensity = 2.05;
    view.rim.color.set(0x9a86ff);
    view.rim.intensity = 0.55;
    view.rim.position.set(-key[0], 26, -key[2]);
    view.hemi.color.set(0xffd2a8);
    view.hemi.groundColor.set(0x6a4a86);
    view.hemi.intensity = 1.5;
    // A warm fill opposite the key, so the shadow side of the island keeps its block colours.
    view.fill.color.set(0xffd9b0);
    view.fill.intensity = 0.62;
    view.fill.position.set(-key[0], key[1] * 0.6, key[2]);
    state.golden = 0.86;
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
  return { state, update, addTime, remaining, reset, apply, stage };
}
