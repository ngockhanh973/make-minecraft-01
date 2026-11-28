// The HUD's tilt dial: a wide arc from -40° to +40°, a needle that leans with the island, a big
// degree readout, and an arrow that turns to show which way the island is falling away from you.
// Painted on its own canvas so the number stays huge and readable at any window size.
import { TILT_LIMIT, TILT_WARN } from './config.js';

const W = 460;
const H = 264;

function colourFor(angle) {
  const a = Math.abs(angle);
  if (a >= TILT_WARN) return '#d8451c';
  if (a >= 25) return '#e08a22';
  return '#1f8a8a';
}

export function createTiltMeter(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = W;
  canvas.height = H;
  const cx = W / 2;
  const cy = 214;
  const radius = 158;

  function angleToPoint(deg, r) {
    const rad = ((-90 + deg * 2) * Math.PI) / 180;
    return [cx + Math.cos(rad) * r, cy + Math.sin(rad) * r];
  }

  function draw(angle, dirX, dirZ, camYaw) {
    ctx.clearRect(0, 0, W, H);
    const hot = Math.abs(angle) >= TILT_WARN;
    const colour = colourFor(angle);

    // The dial's face.
    ctx.fillStyle = 'rgba(255, 248, 231, 0.85)';
    ctx.strokeStyle = '#d9b98c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 14, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Zones: calm teal, slide amber, capsize red, drawn as arc bands.
    const bands = [
      [-TILT_LIMIT, -TILT_WARN, '#e6a132'],
      [TILT_WARN, TILT_LIMIT, '#d8451c'],
      [-25, 25, '#3aa39a'],
    ];
    for (const [from, to, fill] of bands) {
      ctx.strokeStyle = fill;
      ctx.lineWidth = 12;
      ctx.beginPath();
      const a0 = ((-90 + from * 2) * Math.PI) / 180;
      const a1 = ((-90 + to * 2) * Math.PI) / 180;
      ctx.arc(cx, cy, radius, Math.min(a0, a1), Math.max(a0, a1));
      ctx.stroke();
    }

    // Ticks each 10 degrees, long ones each 20.
    for (let deg = -TILT_LIMIT; deg <= TILT_LIMIT; deg += 10) {
      const [x0, y0] = angleToPoint(deg, radius - 15);
      const [x1, y1] = angleToPoint(deg, radius - (deg % 20 === 0 ? 27 : 21));
      ctx.strokeStyle = 'rgba(58, 32, 22, 0.45)';
      ctx.lineWidth = deg % 20 === 0 ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }

    // Needle.
    const [nx, ny] = angleToPoint(angle, radius - 30);
    ctx.strokeStyle = colour;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(nx, ny);
    ctx.stroke();
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fdf1d6';
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();

    // The big number, centred between the needle and the dial's floor.
    ctx.textAlign = 'center';
    ctx.fillStyle = colour;
    ctx.font = '900 76px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(`${Math.abs(angle).toFixed(0)}°`, cx, cy - 38);
    ctx.fillStyle = '#6d4a35';
    ctx.font = '800 15px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(hot ? 'TILT WARNING' : Math.abs(angle) > 2 ? 'LEANING' : 'BALANCED', cx, cy + 30);

    // Downhill arrow: where the island is falling, relative to where you are looking.
    const islandDir = Math.atan2(dirX, dirZ);
    const rel = islandDir - camYaw;
    const ax = cx;
    const ay = 54;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(-rel);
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
    ctx.font = '700 12px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('FALLS THIS WAY', ax, ay + 36);
  }

  return { draw };
}
