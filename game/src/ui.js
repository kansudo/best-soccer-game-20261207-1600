// The broadcast chrome around the pitch: the score bug, the commentary ticker, the
// control hints, and every screen that is not the game itself — title, goal banner,
// half time, full time, paused. Layout and drawing share one set of rectangles, so a click
// on a drawn button is a click on the real one. Sentence case, one typeface, the amber
// accent spent only where the eye should land.
import { FIELD, PALETTE, FONT_DISPLAY, FONT_SANS, TEAMS, DIFFICULTY_ORDER, DIFFICULTY } from './config.js';

const W = FIELD.width;
const H = FIELD.height;

export function titleLayout() {
  return {
    difficulty: DIFFICULTY_ORDER.map((key, i) => ({
      id: `diff:${key}`, x: 400 + i * 170, y: 470, w: 150, h: 64,
    })),
    start: { id: 'start', x: 490, y: 560, w: 300, h: 64 },
  };
}

export function fulltimeLayout() {
  return {
    again: { id: 'again', x: 420, y: 596, w: 200, h: 52 },
    title: { id: 'title', x: 660, y: 596, w: 200, h: 52 },
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function button(ctx, rect, label, active) {
  ctx.fillStyle = active ? PALETTE.amber : 'rgba(245,247,240,0.12)';
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.strokeStyle = active ? PALETTE.amberDeep : 'rgba(245,247,240,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = active ? '#20242a' : PALETTE.chalk;
  ctx.font = `bold 17px ${FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
}

export function drawScoreboard(ctx, state, clockText, halfLabel) {
  const cx = W / 2;
  const w = 560;
  const x = cx - w / 2;
  ctx.fillStyle = 'rgba(7,20,32,0.92)';
  roundRect(ctx, x, 6, w, 44, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(245,247,240,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textBaseline = 'middle';
  // Half on the left, clock on the right, the score in the middle.
  ctx.fillStyle = '#cfe0d2';
  ctx.font = `bold 14px ${FONT_SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText(halfLabel, x + 16, 29);
  ctx.fillStyle = PALETTE.amber;
  ctx.textAlign = 'right';
  ctx.fillText(clockText, x + w - 16, 29);
  // Team chips and the score, centred.
  ctx.fillStyle = TEAMS[0].color;
  ctx.fillRect(cx - 128, 16, 14, 24);
  ctx.fillStyle = TEAMS[1].color;
  ctx.fillRect(cx + 114, 16, 14, 24);
  ctx.fillStyle = PALETTE.chalk;
  ctx.font = `bold 20px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.fillText(TEAMS[0].short, cx - 92, 29);
  ctx.fillText(TEAMS[1].short, cx + 92, 29);
  ctx.font = `bold 26px ${FONT_DISPLAY}`;
  ctx.fillText(`${state.score[0]}  –  ${state.score[1]}`, cx, 29);
}

export function drawTicker(ctx, feed) {
  ctx.fillStyle = 'rgba(7,20,32,0.85)';
  ctx.fillRect(0, H - 26, W, 26);
  ctx.fillStyle = PALETTE.amber;
  ctx.font = `bold 13px ${FONT_SANS}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('LIVE', 16, H - 13);
  ctx.fillStyle = PALETTE.chalk;
  ctx.font = `13px ${FONT_SANS}`;
  const line = feed.length ? feed[feed.length - 1] : 'Under the lights at the harbour ground.';
  ctx.fillText(line, 64, H - 13);
}

export function drawHints(ctx, muted) {
  const text = 'WASD move · Space shoot · X pass · C tackle · Shift sprint · Q switch' + (muted ? ' · M sound off' : '');
  // A dark pill behind the line: the pitch's corner arc crosses this corner, and white
  // chalk on white chalk reads as a smudge where they meet.
  ctx.font = `12px ${FONT_SANS}`;
  const w = ctx.measureText(text).width;
  ctx.fillStyle = 'rgba(7,20,32,0.65)';
  roundRect(ctx, W - 24 - w - 12, H - 52, w + 24, 22, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(245,247,240,0.85)';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, W - 24, H - 41);
  ctx.textAlign = 'center';
}

export function drawTitle(ctx, difficulty, bestLine) {
  ctx.fillStyle = 'rgba(7,20,32,0.62)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.amber;
  ctx.font = `bold 15px ${FONT_SANS}`;
  ctx.fillText('TWILIGHT CUP  ·  A FLOODLIT DERBY', W / 2, 150);
  ctx.fillStyle = PALETTE.chalk;
  ctx.font = `bold 64px ${FONT_DISPLAY}`;
  ctx.fillText('HARBOR LIGHTS FC', W / 2, 216);
  ctx.font = `22px ${FONT_SANS}`;
  ctx.fillStyle = '#cfe0d2';
  ctx.fillText('Harbor Lights vs Rustport Rovers — five a side, two halves, one cup.', W / 2, 258);
  ctx.fillStyle = '#8fb8c9';
  ctx.font = `15px ${FONT_SANS}`;
  ctx.fillText('Pick a difficulty, then kick off. The match is yours to shape: pass, press, shoot, and mind your legs.', W / 2, 292);
  if (bestLine) {
    ctx.fillStyle = PALETTE.amber;
    ctx.font = `bold 15px ${FONT_SANS}`;
    ctx.fillText(bestLine, W / 2, 322);
  }
  const layout = titleLayout();
  ctx.fillStyle = PALETTE.chalk;
  ctx.font = `bold 15px ${FONT_SANS}`;
  ctx.fillText('Difficulty — press 1, 2 or 3', W / 2, 448);
  DIFFICULTY_ORDER.forEach((key, i) => {
    button(ctx, layout.difficulty[i], `${i + 1} · ${DIFFICULTY[key].label}`, difficulty === key);
  });
  ctx.fillStyle = '#cfe0d2';
  ctx.font = `14px ${FONT_SANS}`;
  ctx.fillText(DIFFICULTY[difficulty].blurb, W / 2, 556 - 8);
  button(ctx, layout.start, 'Kick off', true);
  ctx.fillStyle = 'rgba(245,247,240,0.8)';
  ctx.font = `13px ${FONT_SANS}`;
  ctx.fillText('WASD / arrows move · Space shoot (click the pitch to aim) · X pass · C tackle · Shift sprint · Q switch player · P pause', W / 2, 660);
  ctx.fillText('Mouse: click a teammate to pass to them, click open grass to shoot there. No network, no build — static files only.', W / 2, 682);
}

export function drawCountdown(ctx, secondsLeft, teamName) {
  const n = Math.max(1, Math.ceil(secondsLeft));
  ctx.fillStyle = 'rgba(7,20,32,0.45)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = PALETTE.chalk;
  ctx.font = `bold 92px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(n === 1 ? 'KICK OFF' : String(n), W / 2, H / 2 - 40);
  ctx.font = `20px ${FONT_SANS}`;
  ctx.fillStyle = PALETTE.amber;
  ctx.fillText(`${teamName} to get us under way`, W / 2, H / 2 + 30);
}

export function drawGoalBanner(ctx, scorer, score) {
  ctx.fillStyle = 'rgba(7,20,32,0.35)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.amber;
  ctx.font = `bold 96px ${FONT_DISPLAY}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('GOAL!', W / 2, H / 2 - 60);
  ctx.fillStyle = PALETTE.chalk;
  ctx.font = `bold 26px ${FONT_SANS}`;
  ctx.fillText(`${scorer.name} scores — ${TEAMS[0].name} ${score[0]} · ${score[1]} ${TEAMS[1].name}`, W / 2, H / 2 + 16);
  ctx.font = `17px ${FONT_SANS}`;
  ctx.fillStyle = '#cfe0d2';
  ctx.fillText('The harbour end is on its feet.', W / 2, H / 2 + 52);
}

export function drawHalftime(ctx, state) {
  panel(ctx, 340, 150, 600, 330);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.amber;
  ctx.font = `bold 40px ${FONT_DISPLAY}`;
  ctx.fillText('HALF TIME', 640, 210);
  ctx.fillStyle = PALETTE.chalk;
  ctx.font = `bold 30px ${FONT_DISPLAY}`;
  ctx.fillText(`${TEAMS[0].name} ${state.score[0]} – ${state.score[1]} ${TEAMS[1].name}`, 640, 262);
  ctx.font = `16px ${FONT_SANS}`;
  ctx.fillStyle = '#cfe0d2';
  ctx.fillText('Tired legs make way — fresh players are on. Second half kicks off shortly.', 640, 306);
  drawStatRows(ctx, state, 330);
  ctx.fillStyle = 'rgba(245,247,240,0.75)';
  ctx.font = `14px ${FONT_SANS}`;
  ctx.fillText('Press Enter to start the second half', 640, 452);
}

export function drawFulltime(ctx, state) {
  panel(ctx, 290, 96, 700, 470);
  const home = state.score[0];
  const away = state.score[1];
  const verdict = home > away ? 'YOU WIN THE DERBY' : home === away ? 'HONOURS EVEN' : 'THE ROVERS TAKE IT';
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.amber;
  ctx.font = `bold 36px ${FONT_DISPLAY}`;
  ctx.fillText('FULL TIME', 640, 146);
  ctx.fillStyle = PALETTE.chalk;
  ctx.font = `bold 30px ${FONT_DISPLAY}`;
  ctx.fillText(`${TEAMS[0].name} ${home} – ${away} ${TEAMS[1].name}`, 640, 194);
  ctx.font = `bold 20px ${FONT_SANS}`;
  ctx.fillStyle = home > away ? '#7ee787' : home === away ? PALETTE.amber : '#ff8a80';
  ctx.fillText(verdict, 640, 228);
  // Scorers.
  ctx.fillStyle = '#cfe0d2';
  ctx.font = `15px ${FONT_SANS}`;
  const line = state.scorers.length
    ? state.scorers.map((s) => `${s.name} ${s.minute}'`).join('   ·   ')
    : 'No goals — a keeper’s night.';
  ctx.fillText(line, 640, 258);
  drawStatRows(ctx, state, 292);
  const layout = fulltimeLayout();
  button(ctx, layout.again, 'Play again', false);
  button(ctx, layout.title, 'Title screen', false);
  ctx.fillStyle = 'rgba(245,247,240,0.7)';
  ctx.font = `13px ${FONT_SANS}`;
  ctx.fillText('R restarts · Enter plays again', 640, 548);
}

function drawStatRows(ctx, state, y) {
  const s = state.stats;
  const possTotal = Math.max(1, s.possession[0] + s.possession[1]);
  const rows = [
    ['Shots', s.shots[0], s.shots[1]],
    ['On target', s.onTarget[0], s.onTarget[1]],
    ['Passes', `${s.passesDone[0]}/${s.passes[0]}`, `${s.passesDone[1]}/${s.passes[1]}`],
    ['Possession', `${Math.round((s.possession[0] / possTotal) * 100)}%`, `${Math.round((s.possession[1] / possTotal) * 100)}%`],
    ['Corners', s.corners[0], s.corners[1]],
    ['Saves', s.saves[0], s.saves[1]],
  ];
  ctx.font = `15px ${FONT_SANS}`;
  rows.forEach((row, i) => {
    const ry = y + i * 26;
    ctx.fillStyle = PALETTE.chalk;
    ctx.textAlign = 'center';
    ctx.fillText(row[0], 640, ry);
    ctx.textAlign = 'right';
    ctx.fillText(String(row[1]), 560, ry);
    ctx.textAlign = 'left';
    ctx.fillText(String(row[2]), 720, ry);
  });
  ctx.textAlign = 'center';
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(7,20,32,0.7)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 440, 250, 400, 190);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.chalk;
  ctx.font = `bold 34px ${FONT_DISPLAY}`;
  ctx.fillText('PAUSED', 640, 312);
  ctx.font = `15px ${FONT_SANS}`;
  ctx.fillStyle = '#cfe0d2';
  ctx.fillText('P resumes · R restarts the match · M toggles sound', 640, 352);
  ctx.fillText('The floodlights stay on.', 640, 382);
}
