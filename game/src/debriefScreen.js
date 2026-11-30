// The debrief that closes a run. It grades five parts of the run separately — height reached, the
// biggest tilt, the daylight left, the blocks placed and the counterweight moves — then names the
// worst of them with one concrete thing to try next time. A win also shows three stars, the personal
// best and the picture taken the moment the ring was touched; a loss names its cause and explains it
// in one line. The tilt chart and every number come from the same live run the HUD read.
import { POINTS } from './config.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const RING = 40;
const PUBLIC = { ring: 40, capsize: 40, warn: 30 };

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

const RANK = { S: 5, A: 4, B: 3, C: 2, D: 1 };

function pick(value, s, a, b, c) {
  if (value >= s) return 'S';
  if (value >= a) return 'A';
  if (value >= b) return 'B';
  if (value >= c) return 'C';
  return 'D';
}

function lowerIsBetter(value, s, a, b, c) {
  if (value <= s) return 'S';
  if (value <= a) return 'A';
  if (value <= b) return 'B';
  if (value <= c) return 'C';
  return 'D';
}

function minutes(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

const TIPS = {
  height: 'Try next time: stack Crystal (0.25 weight) in a thin column and use Slate only for the first three courses.',
  tilt: 'Try next time: answer the TIP OVER warning immediately with an Anchor on the high side.',
  time: 'Try next time: take Extra Sunlight at dawn 2 instead of an Anchor Chain and you get +2:00 on the clock.',
  placed: 'Try next time: place in short, wide courses — every block is 10 points whether it is high or not.',
  counterweights: 'Try next time: when the preview says STABILIZE!, place that Anchor; each save counts as a counterweight move.',
};

/**
 * One row per category, each with the number and a grade. The worst of the five (lowest grade, first
 * in list order on a tie) supplies the "try next time" tip.
 */
export function breakdownOf(run) {
  const height = Math.min(RING, Math.round(run.maxHeight ?? 0));
  const tilt = Math.round(run.maxTilt ?? 0);
  const left = Math.max(0, Math.round(run.remaining ?? 0));
  const placed = Math.round(run.placed ?? 0);
  const counterweights = Math.round(run.counterweights ?? 0);
  const survived = Math.max(0, Math.round(run.elapsed ?? 0));

  const rows = [
    {
      key: 'height',
      label: 'Height reached',
      // A loss shows the arithmetic the score was built from; a win just states the height.
      value: run.won ? `${height}/${RING} ring` : `${height}/${RING} × 25 = ${height * 25}`,
      plain: height,
      grade: height >= RING ? 'S' : pick(height, 32, 22, 12, 1),
    },
    {
      key: 'tilt',
      label: 'Biggest tilt',
      value: `${tilt}°`,
      plain: tilt,
      grade: lowerIsBetter(tilt, 12, 20, 30, 38),
    },
    {
      key: 'time',
      label: run.won ? 'Time left at the end' : 'Time survived',
      value: minutes(run.won ? left : survived),
      plain: minutes(left),
      grade: pick(left, 120, 60, 20, 1),
    },
    {
      key: 'placed',
      label: 'Blocks placed',
      value: String(placed),
      plain: String(placed),
      grade: pick(placed, 100, 70, 40, 15),
    },
    {
      key: 'counterweights',
      label: 'Counterweight moves',
      value: String(counterweights),
      plain: String(counterweights),
      grade: pick(counterweights, 8, 5, 2, 1),
    },
  ];

  let worst = rows[0];
  for (const row of rows) if (RANK[row.grade] < RANK[worst.grade]) worst = row;
  return { rows, tip: TIPS[worst.key], worst: worst.key };
}

/** Filled stars for a win: S or A is three, B two, C one. A loss earns none. */
function starsOf(run) {
  if (!run.won) return 0;
  const grade = gradeOf(run);
  if (grade === 'S' || grade === 'A') return 3;
  if (grade === 'B') return 2;
  return 1;
}

function paintTiltChart(canvas, run) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const pad = { left: 92, right: 26, top: 30, bottom: 54 };
  const spanX = W - pad.left - pad.right;
  const spanY = H - pad.top - pad.bottom;

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#0d1626';
  ctx.fillRect(0, 0, W, H);

  const endTime = Math.max(60, run.elapsed);
  const topDeg = 45;
  const xOf = (t) => pad.left + (t / endTime) * spanX;
  const yOf = (d) => H - pad.bottom - (d / topDeg) * spanY;

  ctx.strokeStyle = 'rgba(255, 210, 150, 0.22)';
  ctx.lineWidth = 2;
  ctx.fillStyle = '#d9c1a0';
  ctx.font = `600 27px ${FONT}`;
  ctx.textAlign = 'right';
  for (let d = 0; d <= 40; d += 10) {
    ctx.beginPath();
    ctx.moveTo(pad.left, yOf(d));
    ctx.lineTo(W - pad.right, yOf(d));
    ctx.stroke();
    ctx.fillText(`${d}°`, pad.left - 12, yOf(d) + 7);
  }

  const step = Math.max(30, Math.ceil(endTime / 360) * 30);
  ctx.textAlign = 'center';
  for (let t = 0; t <= endTime; t += step) {
    ctx.beginPath();
    ctx.moveTo(xOf(t), pad.top);
    ctx.lineTo(xOf(t), H - pad.bottom);
    ctx.stroke();
    ctx.fillText(minutes(t), xOf(t), H - pad.bottom + 30);
  }

  // The two lines that matter: where loose blocks slip (30°) and where the island capsizes (40°).
  ctx.setLineDash([12, 9]);
  ctx.strokeStyle = '#d8451c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(pad.left, yOf(PUBLIC.capsize));
  ctx.lineTo(W - pad.right, yOf(PUBLIC.capsize));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ff7a45';
  ctx.font = `800 27px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('CAPSIZE 40°', pad.left + 10, yOf(PUBLIC.capsize) - 12);

  const points = (run.samples ?? [])
    .map((point) => ({ t: point.t, d: Math.max(0, point.d ?? point.tilt ?? 0) }))
    .filter((point) => Number.isFinite(point.t) && Number.isFinite(point.d));

  if (points.length > 1) {
    const path = new Path2D();
    path.moveTo(xOf(points[0].t), yOf(points[0].d));
    for (const point of points) path.lineTo(xOf(point.t), yOf(point.d));
    ctx.strokeStyle = '#ff5c36';
    ctx.lineWidth = 10;
    ctx.lineJoin = 'round';
    ctx.stroke(path);

    ctx.lineTo(xOf(points[points.length - 1].t), yOf(0));
    ctx.lineTo(xOf(points[0].t), yOf(0));
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 92, 54, 0.18)';
    ctx.fill();

    const last = points[points.length - 1];
    ctx.fillStyle = '#7fe0d2';
    ctx.beginPath();
    ctx.arc(xOf(last.t), yOf(last.d), 11, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#d9c1a0';
  ctx.font = `700 26px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('tilt degrees', 14, pad.top + 6);
  ctx.textAlign = 'right';
  ctx.fillText('time', W - pad.right, H - 14);
}

const OUTCOME = {
  ring: 'Ring reached',
  tilt: 'Capsized',
  sink: 'Sank into the clouds',
  time: 'Sunset',
};

/** The one-line cause that heads a loss, named the way the rules name it. */
const CAUSE_TITLE = {
  tilt: 'Flipped past 40°',
  sink: 'Sank below the cloud sea',
  time: 'Ran out of time',
  ring: 'Ring reached',
};

/** The run in one copied line: the same numbers the HUD and the breakdown printed. */
export function shareLineOf(run) {
  const height = `${Math.min(RING, Math.round(run.maxHeight ?? 0))}/${RING}`;
  const tilt = `${Math.round(run.maxTilt ?? 0)}°`;
  const left = minutes(Math.max(0, Math.round(run.remaining ?? 0)));
  const rating = run.won ? '★'.repeat(starsOf(run)).padEnd(3, '☆') : `Grade ${gradeOf(run)}`;
  return `TILT — Height ${height} · Biggest tilt ${tilt} · Time left ${left} · ${rating}`;
}

export function createDebriefScreen(root) {
  const el = {
    grade: root.querySelector('#gradeValue'),
    stars: root.querySelector('#starRow'),
    outcome: root.querySelector('#outcomeValue'),
    reason: root.querySelector('#reasonValue'),
    score: root.querySelector('#finalScore'),
    best: root.querySelector('#bestValue'),
    list: root.querySelector('#breakdownList'),
    rowsTitle: root.querySelector('.breakdown h3'),
    lossScore: root.querySelector('#lossScore'),
    lossStats: root.querySelector('#lossStats'),
    winReceipt: root.querySelector('#winReceipt'),
    keyLine: root.querySelector('#keyLine'),
    nextRun: root.querySelector('#nextRun'),
    tip: root.querySelector('#tipValue'),
    chart: root.querySelector('#tiltChart'),
    photoWrap: root.querySelector('#photoWrap'),
    photo: root.querySelector('#resultPhoto'),
    photoLine: root.querySelector('#photoCaption'),
    meta: root.querySelector('#debriefMeta'),
    attempt: root.querySelector('#attemptNote'),
    causeTitle: root.querySelector('#causeTitle'),
    causeWhy: root.querySelector('#causeWhy'),
    share: root.querySelector('#shareLine'),
    again: root.querySelector('#againBtn'),
  };
  let again = () => {};
  el.again.addEventListener('click', () => again());

  function show(run) {
    const grade = gradeOf(run);
    const lost = !run.won;
    // The loss layout is the same card with a cause band on top; a win keeps its session-9 card.
    root.classList.toggle('lost', lost);
    el.grade.textContent = grade;
    el.grade.classList.toggle('s', grade === 'S');
    el.outcome.textContent = OUTCOME[run.cause] ?? (run.won ? 'Ring reached' : 'Island lost');
    el.reason.textContent = run.reason;
    // A capsize is named with its own angle, so the headline and the breakdown agree.
    el.causeTitle.textContent = !run.won && run.cause === 'tilt'
      ? `CAPSIZED ${Math.round(run.maxTilt ?? 0)}°`
      : CAUSE_TITLE[run.cause] ?? 'Island lost';
    el.causeWhy.textContent = run.reason;
    el.attempt.textContent = run.attempt ?? '';
    el.again.textContent = run.won ? 'BUILD AGAIN →' : 'BUILD AGAIN [R]';
    el.share.textContent = shareLineOf(run);
    el.score.textContent = String(Math.round(run.score));

    const stars = starsOf(run);
    el.stars.textContent = '';
    el.stars.classList.toggle('hidden', !run.won);
    for (let i = 0; i < 3; i += 1) {
      const star = document.createElement('span');
      star.textContent = '★';
      star.className = i < stars ? 'star on' : 'star';
      el.stars.appendChild(star);
    }

    const best = run.best ?? { score: 0, time: '', height: 0 };
    const bestBits = [];
    if (best.height) bestBits.push(`best height ${Math.round(best.height)}/${RING}`);
    if (best.time) bestBits.push(`fastest win ${best.time}`);
    el.best.textContent = bestBits.length ? bestBits.join(' · ') : 'first run recorded';

    const { rows, tip } = breakdownOf(run);
    el.list.textContent = '';
    el.lossScore.textContent = '';
    el.lossStats.textContent = '';
    el.rowsTitle.textContent = lost ? 'Score & run' : 'Run breakdown';
    el.lossScore.classList.toggle('hidden', !lost);
    el.lossStats.classList.toggle('hidden', !lost);
    el.list.classList.toggle('hidden', lost);
    el.winReceipt.classList.toggle('hidden', lost);
    el.keyLine.classList.toggle('hidden', lost);
    el.nextRun.classList.toggle('hidden', lost);

    if (!lost) {
      // The winning score, term by term: every line's number is also printed in the run's rows, and
      // the four terms add to exactly the score the card headlines.
      const height = Math.min(RING, Math.round(run.maxHeight ?? 0));
      const counterweights = Math.round(run.counterweights ?? 0);
      const tower = height * 20;
      const saves = counterweights * 25;
      const ring = POINTS.ring;
      const preRing = Math.round(run.score) - ring;
      const blocks = preRing - tower - saves;
      // Blocks and BALANCED bonuses are the remainder of the pre-ring score, and there is no single
      // per-block number to multiply by, so the receipt never prints them as a bare figure: the
      // pre-ring total is shown as the sum it is, tower + saves + blocks, and that sum is checkable.
      const lines = [
        [`TOWER ${height} × 20`, tower],
        [`COUNTERWEIGHTS ${counterweights} × 25`, saves],
        ['PRE-RING', `${tower}+${saves}+${blocks} = ${preRing}`, 'sum'],
        [`RING TOUCH 1 × ${ring}`, ring],
      ];
      el.winReceipt.textContent = '';
      const addLine = (k, v, extra = '') => {
        const row = document.createElement('div');
        if (extra) row.className = extra;
        const key = document.createElement('span');
        key.className = 'k';
        key.textContent = k;
        const value = document.createElement('b');
        value.className = 'v';
        value.textContent = typeof v === 'number' ? `= ${v.toLocaleString('en-US')}` : v;
        row.append(key, value);
        el.winReceipt.appendChild(row);
      };
      for (const [k, v] of lines) addLine(k, v);
      addLine('Total', Math.round(run.score), 'total');

      // The three numbers the run is remembered by, in the same large type as the HUD's.
      el.keyLine.innerHTML = '';
      const key = document.createElement('span');
      key.innerHTML = `TOWER <b>${height}</b> · MAX TILT <b>${Math.round(run.maxTilt ?? 0)}°</b> · <b>${Math.round(run.placed ?? 0)}</b> PLACED · <b>${Math.round(run.reads ?? 0)}/${Math.round(run.readTotal ?? 0)}</b> READS`;
      el.keyLine.appendChild(key);

      el.nextRun.textContent = '';
      const nextCap = document.createElement('span');
      nextCap.textContent = 'NEXT DAWN: ';
      el.nextRun.append(nextCap, 'keep ANCHOR start / try BALLOON start');
    }

    if (lost) {
      // A loss states the arithmetic the score was built from, so 875 can be checked on the card.
      const height = Math.min(RING, Math.round(run.maxHeight ?? 0));
      const counterweights = Math.round(run.counterweights ?? 0);
      const heightPoints = height * 25;
      const counterweightPoints = counterweights * 25;
      const total = heightPoints + counterweightPoints;
      const line = (k, v, extra = '') => {
        const row = document.createElement('div');
        if (extra) row.className = extra;
        const key = document.createElement('span');
        key.className = 'k';
        key.textContent = k;
        const value = document.createElement('b');
        value.className = 'v';
        value.textContent = v;
        row.append(key, value);
        el.lossScore.appendChild(row);
      };
      line('Height reached', `${height}/${RING} × 25 = ${heightPoints}`);
      line('Counterweight', `${counterweights} × 25 = ${counterweightPoints}`);
      line('Total', String(total), 'total');

      const best = run.best ?? { score: 0 };
      const stats = [
        ['Biggest tilt', `${Math.round(run.maxTilt ?? 0)}°`],
        ['Time survived', minutes(run.elapsed ?? 0)],
        ['Blocks placed', String(Math.round(run.placed ?? 0))],
        ['Best', String(Math.round(best.score ?? 0))],
      ];
      for (const [k, v] of stats) {
        const li = document.createElement('li');
        const label = document.createElement('span');
        label.textContent = k;
        const value = document.createElement('b');
        value.textContent = v;
        li.append(label, value);
        el.lossStats.appendChild(li);
      }
      // The headline number and the arithmetic are the same number, always.
      el.score.textContent = String(total);
    } else {
      for (const row of rows) {
        const li = document.createElement('li');
        li.className = 'brow';
        const label = document.createElement('span');
        label.className = 'blabel';
        label.textContent = row.label;
        const value = document.createElement('b');
        value.className = 'bval';
        value.textContent = row.value;
        const badge = document.createElement('i');
        badge.className = `bgrade g-${row.grade}`;
        badge.textContent = row.grade;
        li.append(label, value, badge);
        el.list.appendChild(li);
      }
    }
    el.tip.textContent = tip;

    if (run.photo) {
      el.photo.src = run.photo;
      el.photoWrap.classList.remove('hidden');
      el.photoLine.textContent = run.won
        ? `The island touching the sky-anchor at ${RING} blocks.`
        : 'The last frame of the run.';
    } else {
      el.photo.removeAttribute('src');
      el.photoWrap.classList.add('hidden');
    }

    const taken = run.upgradeCounts.balloon + run.upgradeCounts.anchor + run.upgradeCounts.sun;
    el.meta.textContent = `Dawn ${run.dawn} · ${taken} upgrade${taken === 1 ? '' : 's'} taken · ${best.score ? `best ${best.score}` : 'first run'}`;
    paintTiltChart(el.chart, run);
    root.classList.remove('hidden');
  }

  function hide() {
    root.classList.add('hidden');
  }

  return { show, hide, onAgain: (fn) => { again = fn; } };
}
