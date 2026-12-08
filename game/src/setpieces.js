// Set pieces: where everybody stands, who takes it, and what happens when it is taken.
// The ball is frozen while a dead ball runs; players jog to their spots, then the taker
// plays it — on the timer, or early when the user passes. Corners and goal kicks are the
// only restarts that move the ball themselves; a kickoff or throw-in hands it to the taker.
import { PITCH, GOAL } from './config.js';
import { ACTION_PASS } from './input.js';

const CENTER = { x: PITCH.x + PITCH.width / 2, y: PITCH.y + PITCH.height / 2 };

function spotsForKickoff(state, kickingTeam) {
  // Both teams to their shape; the kicking forward stands on the ball, the other forward
  // just behind it, everyone else home.
  for (let t = 0; t < 2; t++) {
    for (const p of state.teams[t].players) {
      p.setPiece = { x: p.homeX, y: p.homeY };
    }
  }
  const taker = state.teams[kickingTeam].players[4];
  taker.setPiece = { x: CENTER.x - (kickingTeam === 0 ? 24 : -24), y: CENTER.y };
  const mate = state.teams[kickingTeam].players[3];
  mate.setPiece = { x: CENTER.x - (kickingTeam === 0 ? 70 : -70), y: CENTER.y + 60 };
  const oppFw = state.teams[1 - kickingTeam].players[4];
  oppFw.setPiece = { x: CENTER.x + (kickingTeam === 0 ? 90 : -90), y: CENTER.y - 40 };
}

export function setupKickoff(state, kickingTeam) {
  state.ball.x = CENTER.x;
  state.ball.y = CENTER.y;
  state.ball.z = 0;
  state.ball.vx = 0; state.ball.vy = 0; state.ball.vz = 0;
  state.ball.owner = null;
  state.ball.ownerCooldown = 0;
  state.ball.lastTouch = kickingTeam;
  spotsForKickoff(state, kickingTeam);
  const taker = state.teams[kickingTeam].players[4];
  taker.x = CENTER.x - (kickingTeam === 0 ? 24 : -24);
  taker.y = CENTER.y;
  state.deadBall = { kind: 'kickoff', team: kickingTeam, x: CENTER.x, y: CENTER.y, timer: 1.0, taker };
  if (kickingTeam === 0) state.controlled = 4;
}

export function setupGoalKick(state, team, side) {
  const attackRight = state.teams[team].attackRight;
  const gx = attackRight ? PITCH.x + 30 : PITCH.x + PITCH.width - 30;
  const gk = state.teams[team].players[0];
  gk.x = gx; gk.y = CENTER.y;
  state.ball.x = gx;
  state.ball.y = CENTER.y;
  state.ball.z = 0;
  state.ball.vx = 0; state.ball.vy = 0; state.ball.vz = 0;
  state.ball.owner = null;
  state.ball.lastTouch = team;
  for (let t = 0; t < 2; t++) {
    for (const p of state.teams[t].players) {
      if (p.role === 'GK') { p.setPiece = { x: p.homeX, y: p.homeY }; continue; }
      const lean = t === team ? 0.72 : 0.28;
      const frac = attackRight ? lean : 1 - lean;
      p.setPiece = { x: PITCH.x + frac * PITCH.width, y: p.homeY };
    }
  }
  state.deadBall = { kind: 'goalkick', team, x: gx, y: CENTER.y, timer: 1.2, taker: gk };
  if (team === 0) state.controlled = 3;
}

export function setupCorner(state, team, side) {
  const attackRight = state.teams[team].attackRight;
  // The corner is taken from the attacking end the ball went out of.
  const cornerX = attackRight ? PITCH.x + PITCH.width - 8 : PITCH.x + 8;
  const cornerY = state.ball.y < CENTER.y ? PITCH.y + 8 : PITCH.y + PITCH.height - 8;
  const taker = state.teams[team].players[3];
  taker.x = cornerX; taker.y = cornerY;
  state.ball.x = cornerX;
  state.ball.y = cornerY;
  state.ball.z = 0;
  state.ball.vx = 0; state.ball.vy = 0; state.ball.vz = 0;
  state.ball.owner = null;
  state.ball.lastTouch = team;
  for (let t = 0; t < 2; t++) {
    for (const p of state.teams[t].players) {
      if (p === taker) { p.setPiece = { x: cornerX, y: cornerY }; continue; }
      const boxX = attackRight ? PITCH.x + PITCH.width - 170 : PITCH.x + 170;
      const spread = (p.num % 5) - 2;
      p.setPiece = {
        x: boxX + (t === team ? -attackRightSign(attackRight) * 40 : attackRightSign(attackRight) * 30) + spread * 12,
        y: CENTER.y + spread * 42,
      };
    }
  }
  state.deadBall = { kind: 'corner', team, x: cornerX, y: cornerY, timer: 1.4, taker };
  if (team === 0) state.controlled = 3;
  state.events.push({ type: 'corner', team });
}

function attackRightSign(attackRight) { return attackRight ? 1 : -1; }

export function setupThrowIn(state, team, x, side) {
  const tx = Math.max(PITCH.x + 30, Math.min(PITCH.x + PITCH.width - 30, x));
  const ty = side === 'top' ? PITCH.y + 4 : PITCH.y + PITCH.height - 4;
  const taker = nearestOutfield(state, team, tx, ty);
  taker.x = tx; taker.y = ty;
  state.ball.x = tx;
  state.ball.y = ty;
  state.ball.z = 0;
  state.ball.vx = 0; state.ball.vy = 0; state.ball.vz = 0;
  state.ball.owner = null;
  state.ball.lastTouch = team;
  for (let t = 0; t < 2; t++) {
    for (const p of state.teams[t].players) {
      if (p === taker) { p.setPiece = { x: tx, y: ty }; continue; }
      p.setPiece = { x: p.homeX, y: p.homeY };
    }
  }
  state.deadBall = { kind: 'throwin', team, x: tx, y: ty, timer: 1.0, taker };
  if (team === 0) state.controlled = state.teams[0].players.indexOf(taker);
}

function nearestOutfield(state, team, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of state.teams[team].players) {
    if (p.role === 'GK') continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best || state.teams[team].players[3];
}

/** Advance a dead ball; when the timer ends (or the user passes) the taker plays it. */
export function updateDeadBall(state, dt, input, actions, fns) {
  const db = state.deadBall;
  if (!db) return;
  db.timer -= dt;
  const takeIt = db.timer <= 0 || (actions & ACTION_PASS);
  if (!takeIt) return;
  const b = state.ball;
  const taker = db.taker;
  if (db.kind === 'kickoff') {
    b.owner = taker;
    b.lastTouch = db.team;
    state.events.push({ type: 'resume', kind: 'kickoff' });
  } else if (db.kind === 'goalkick') {
    const dir = state.teams[db.team].attackRight ? 1 : -1;
    fns.passBall(taker, dir, 0);
    state.events.push({ type: 'resume', kind: 'goalkick' });
  } else if (db.kind === 'throwin') {
    const dirX = (CENTER.x - db.x) / PITCH.width;
    fns.passBall(taker, dirX, CENTER.y > db.y ? 0.4 : -0.4);
    state.events.push({ type: 'resume', kind: 'throwin' });
  } else if (db.kind === 'corner') {
    // A cross into the six-yard box: high, curling, for anyone to meet.
    const attackRight = state.teams[db.team].attackRight;
    const tx = attackRight ? PITCH.x + PITCH.width - 150 : PITCH.x + 150;
    const ty = CENTER.y + (state.random.next() - 0.5) * 110;
    const dx = tx - b.x;
    const dy = ty - b.y;
    const dist = Math.hypot(dx, dy) || 1;
    b.vx = (dx / dist) * 560;
    b.vy = (dy / dist) * 560;
    b.vz = 170;
    b.owner = null;
    b.ownerCooldown = 0.35;
    b.lastTouch = db.team;
    state.events.push({ type: 'resume', kind: 'corner' });
  }
  state.deadBall = null;
}
