// The debrief that closes a run: a grade, the final score in big type, why it ended, the four stats
// and a chart of how high the player stood across the day, with the ring's height marked. The chart
// is painted from run.samples, which the rules module fills every two seconds.
// Grades reward the score only; a win is graded against the 1500/1000/600 thresholds, a loss can
// never do better than B, so the S is a real target rather than a participation trophy.
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

/** S/A/B/C for a finished run: score decides, and a loss caps at B. */
export function gradeOf(run) {
  if (run.won) {
    if (run.score >= 1500) return 'S';
    if (run.score >= 1000) return 'A';
    if (run.score >= 600) return 'B';
    return 'C';
  }
  return run.score >= 900 ? 'B' : 'C';
}

function minutes(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function paintChart(canvas, run) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const pad = { left: 78, right: 34, top: 34, bottom: 52 };
  const spanX = W - pad.left - pad.right;
  const spanY = H - pad.top - pad.bottom;

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#fff8e7';
  ctx.fillRect(0, 0, W, H);

  const endTime = Math.max(60, run.elapsed);
  const topBlocks = 45;
  const xOf = (t) => pad.left + (t / endTime) * spanX;
  const yOf = (h) => H - pad.bottom - (h / topBlocks) * spanY;

  ctx.strokeStyle = '#e3cda6';
  ctx.lineWidth = 2;
  ctx.fillStyle = '#8a6a4d';
  ctx.font = `600 20px ${FONT}`;
  ctx.textAlign = 'right';
  for (let h = 0; h <= 40; h += 10) {
    ctx.beginPath();
    ctx.moveTo(pad.left, yOf(h));
    ctx.lineTo(W - pad.right, yOf(h));
    ctx.stroke();
    ctx.fillText(String(h), pad.left - 12, yOf(h) + 7);
  }

  const step = Math.max(60, Math.ceil(endTime / 300) * 60);
  ctx.textAlign = 'center';
  for (let t = 0; t <= endTime; t += step) {
    ctx.beginPath();
    ctx.moveTo(xOf(t), pad.top);
    ctx.lineTo(xOf(t), H - pad.bottom);
    ctx.stroke();
    ctx.fillText(minutes(t), xOf(t), H - pad.bottom + 30);
  }

  // The ring's line, so the climb has a target to aim at.
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = '#c98a2a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(pad.left, yOf(40));
  ctx.lineTo(W - pad.right, yOf(40));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#a5671c';
  ctx.font = `800 20px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('SKY-ANCHOR 40', pad.left + 8, yOf(40) - 12);

  if (run.samples.length > 1) {
    const path = new Path2D();
    path.moveTo(xOf(run.samples[0].t), yOf(run.samples[0].h));
    for (const point of run.samples) path.lineTo(xOf(point.t), yOf(point.h));
    ctx.strokeStyle = '#1f8a8a';
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.stroke(path);

    ctx.lineTo(xOf(run.samples[run.samples.length - 1].t), yOf(0));
    ctx.lineTo(xOf(0), yOf(0));
    ctx.closePath();
    ctx.fillStyle = 'rgba(31, 138, 138, 0.16)';
    ctx.fill();

    const last = run.samples[run.samples.length - 1];
    ctx.fillStyle = '#d8451c';
    ctx.beginPath();
    ctx.arc(xOf(last.t), yOf(last.h), 8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#8a6a4d';
  ctx.font = `700 20px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('blocks high', 14, pad.top + 6);
  ctx.textAlign = 'right';
  ctx.fillText('time', W - pad.right, H - 14);
}

export function createDebriefScreen(root) {
  const el = {
    grade: root.querySelector('#gradeValue'),
    outcome: root.querySelector('#outcomeValue'),
    reason: root.querySelector('#reasonValue'),
    score: root.querySelector('#finalScore'),
    placed: root.querySelector('#statPlaced'),
    broken: root.querySelector('#statBroken'),
    tilt: root.querySelector('#statTilt'),
    time: root.querySelector('#statTime'),
    chart: root.querySelector('#heightChart'),
    meta: root.querySelector('#debriefMeta'),
    again: root.querySelector('#againBtn'),
  };
  let again = () => {};
  el.again.addEventListener('click', () => again());

  function show(run) {
    const grade = gradeOf(run);
    el.grade.textContent = grade;
    el.grade.classList.toggle('s', grade === 'S');
    el.outcome.textContent = run.won ? 'Ring reached' : 'Island lost';
    el.reason.textContent = run.reason;
    el.score.textContent = String(Math.round(run.score));
    el.placed.textContent = String(run.placed);
    el.broken.textContent = String(run.broken);
    el.tilt.textContent = `${Math.round(run.maxTilt)}°`;
    el.time.textContent = minutes(run.elapsed);
    const taken = run.upgradeCounts.balloon + run.upgradeCounts.anchor + run.upgradeCounts.sun;
    const best = run.best?.score ? `best ${run.best.score}${run.best.time ? ` in ${run.best.time}` : ''}` : 'first run recorded';
    el.meta.textContent = `Dawn ${run.dawn} · ${taken} upgrade${taken === 1 ? '' : 's'} taken · ${best}`;
    paintChart(el.chart, run);
    root.classList.remove('hidden');
  }

  function hide() {
    root.classList.add('hidden');
  }

  return { show, hide, onAgain: (fn) => { again = fn; } };
}
