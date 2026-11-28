// The tilt dial, drawn large on its own canvas so the angle is readable at a glance: a half-round
// scale from -40 to +40, the calm/slip/capsize bands, a needle, the number in the middle, and a
// compass arrow that turns with the camera to point at the downhill side of the island.
// The bands come from config.TILT, so the teal/orange/red thresholds match the slide and loss rules.
import { TILT } from './config.js';

/** Dial canvas size, kept in step with the HUD's #tiltCanvas attributes. */
const W = 460;
const H = 264;
const CX = W / 2;
const CY = 214;
const R = 158;
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const DEG = Math.PI / 180;

function needleColour(lean) {
  if (lean >= TILT.warn) return '#d8451c';
  if (lean >= TILT.slip) return '#e08a22';
  return '#1f8a8a';
}

export function createTiltMeter(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = W;
  canvas.height = H;

  // The dial maps -40..40 degrees onto -90..90 degrees of arc, so straight up is level.
  const at = (deg, radius) => {
    const a = (-90 + deg * 2) * DEG;
    return [CX + Math.cos(a) * radius, CY + Math.sin(a) * radius];
  };

  function band(from, to, colour) {
    const [a0] = [(-90 + from * 2) * DEG];
    const [a1] = [(-90 + to * 2) * DEG];
    ctx.strokeStyle = colour;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(CX, CY, R, Math.min(a0, a1), Math.max(a0, a1));
    ctx.stroke();
  }

  function draw(lean, dirX, dirZ, cameraYaw) {
    const angle = Math.abs(lean);
    const colour = needleColour(angle);
    ctx.clearRect(0, 0, W, H);

    ctx.fillStyle = 'rgba(255, 248, 231, 0.85)';
    ctx.strokeStyle = '#d9b98c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(CX, CY, R + 14, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    band(-TILT.limit, -TILT.warn, '#e6a132');
    band(TILT.warn, TILT.limit, '#d8451c');
    band(-TILT.slip, TILT.slip, '#3aa39a');

    for (let deg = -TILT.limit; deg <= TILT.limit; deg += 10) {
      const [x0, y0] = at(deg, R - 15);
      const [x1, y1] = at(deg, R - (deg % 20 === 0 ? 27 : 21));
      ctx.strokeStyle = 'rgba(58, 32, 22, 0.45)';
      ctx.lineWidth = deg % 20 === 0 ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }

    const [nx, ny] = at(lean, R - 30);
    ctx.strokeStyle = colour;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(CX, CY);
    ctx.lineTo(nx, ny);
    ctx.stroke();
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(CX, CY, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fdf1d6';
    ctx.beginPath();
    ctx.arc(CX, CY, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = colour;
    ctx.font = `900 76px ${FONT}`;
    ctx.fillText(`${angle.toFixed(0)}°`, CX, CY - 38);
    ctx.fillStyle = '#6d4a35';
    ctx.font = `800 15px ${FONT}`;
    ctx.fillText(angle >= TILT.warn ? 'TILT WARNING' : angle > 2 ? 'LEANING' : 'BALANCED', CX, CY + 30);

    // The downhill arrow, turned relative to where the player is looking.
    const bearing = Math.atan2(dirX, dirZ) - cameraYaw;
    ctx.save();
    ctx.translate(CX, 54);
    ctx.rotate(-bearing);
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(13, 8);
    ctx.lineTo(0, 2);
    ctx.lineTo(-13, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#6d4a35';
    ctx.font = `700 12px ${FONT}`;
    ctx.fillText('FALLS THIS WAY', CX, 90);
  }

  return { draw };
}
