// The debrief: the grade, the final score in big numbers, what ended the run, the stats, and a chart
// of how high the player stood over the day. The chart is drawn on a canvas from the run's samples.
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

export function gradeFor(run) {
  if (!run.won) {
    if (run.score >= 900) return 'B';
    if (run.score >= 450) return 'C';
    return 'C';
  }
  if (run.score >= 1500) return 'S';
  if (run.score >= 1000) return 'A';
  if (run.score >= 600) return 'B';
  return 'C';
}

function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function drawChart(canvas, run) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const left = 78;
  const right = 34;
  const top = 34;
  const bottom = 52;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#fff8e7';
  ctx.fillRect(0, 0, W, H);

  const maxT = Math.max(60, run.elapsed);
  const maxH = 45;
  const px = (t) => left + (t / maxT) * (W - left - right);
  const py = (h) => H - bottom - (h / maxH) * (H - top - bottom);

  // Grid.
  ctx.strokeStyle = '#e3cda6';
  ctx.lineWidth = 2;
  ctx.font = `600 20px ${FONT}`;
  ctx.fillStyle = '#8a6a4d';
  ctx.textAlign = 'right';
  for (let h = 0; h <= 40; h += 10) {
    ctx.beginPath();
    ctx.moveTo(left, py(h));
    ctx.lineTo(W - right, py(h));
    ctx.stroke();
    ctx.fillText(`${h}`, left - 12, py(h) + 7);
  }
  ctx.textAlign = 'center';
  for (let m = 0; m <= maxT; m += Math.max(60, Math.ceil(maxT / 300) * 60)) {
    ctx.beginPath();
    ctx.moveTo(px(m), top);
    ctx.lineTo(px(m), H - bottom);
    ctx.stroke();
    ctx.fillText(formatTime(m), px(m), H - bottom + 30);
  }

  // The ring's height.
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = '#c98a2a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(left, py(40));
  ctx.lineTo(W - right, py(40));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#a5671c';
  ctx.textAlign = 'left';
  ctx.font = `800 20px ${FONT}`;
  ctx.fillText('SKY-ANCHOR 40', left + 8, py(40) - 12);

  // The climb.
  if (run.samples.length > 1) {
    ctx.beginPath();
    ctx.moveTo(px(run.samples[0].t), py(run.samples[0].h));
    for (const point of run.samples) ctx.lineTo(px(point.t), py(point.h));
    ctx.strokeStyle = '#1f8a8a';
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.lineTo(px(run.samples[run.samples.length - 1].t), py(0));
    ctx.lineTo(px(0), py(0));
    ctx.closePath();
    ctx.fillStyle = 'rgba(31, 138, 138, 0.16)';
    ctx.fill();
    const last = run.samples[run.samples.length - 1];
    ctx.fillStyle = '#d8451c';
    ctx.beginPath();
    ctx.arc(px(last.t), py(last.h), 8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#8a6a4d';
  ctx.font = `700 20px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('blocks high', 14, top + 6);
  ctx.textAlign = 'right';
  ctx.fillText('time', W - right, H - 14);
}

export function createDebriefScreen(root) {
  const els = {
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
  let onAgain = () => {};
  els.again.addEventListener('click', () => onAgain());

  function show(run) {
    const grade = gradeFor(run);
    els.grade.textContent = grade;
    els.grade.classList.toggle('s', grade === 'S');
    els.outcome.textContent = run.won ? 'Ring reached' : 'Island lost';
    els.reason.textContent = run.reason;
    els.score.textContent = String(Math.round(run.score));
    els.placed.textContent = String(run.placed);
    els.broken.textContent = String(run.broken);
    els.tilt.textContent = `${Math.round(run.maxTilt)}°`;
    els.time.textContent = formatTime(run.elapsed);
    els.meta.textContent = `Dawn ${run.dawn} · ${run.upgradeCounts.balloon + run.upgradeCounts.anchor + run.upgradeCounts.sun} upgrades taken · best ${run.best}`;
    drawChart(els.chart, run);
    root.classList.remove('hidden');
  }

  function hide() {
    root.classList.add('hidden');
  }

  return { show, hide, onAgain: (cb) => { onAgain = cb; } };
}
