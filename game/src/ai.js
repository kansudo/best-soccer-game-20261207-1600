// How every player who is not under the user's thumbs behaves: chasing, marking, holding
// a shape, the keeper's line, and what the AI does when it has the ball. One function, one
// player, one frame: it returns where to run, whether to sprint, and (for the AI carrier)
// which action to take. The user team's mates use the same movement, never the actions.
import { PITCH, TUNE, DIFFICULTY } from './config.js';

const CENTER = { x: PITCH.x + PITCH.width / 2, y: PITCH.y + PITCH.height / 2 };

function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

/** Where a player should stand when their team has (or has not) got the ball. */
function shapeSpot(state, p) {
  const b = state.ball;
  const attack = state.teams[p.team].attackRight ? 1 : -1;
  const shift = (b.x - CENTER.x) / PITCH.width; // the shape leans toward the ball
  let x = p.homeX + shift * 260 * attack;
  let y = p.homeY + (b.y - CENTER.y) * 0.28;
  if (p.role === 'FW') x += attack * 90;
  if (p.role === 'DF') x -= attack * 40;
  return {
    x: Math.max(PITCH.x + 20, Math.min(PITCH.x + PITCH.width - 20, x)),
    y: Math.max(PITCH.y + 20, Math.min(PITCH.y + PITCH.height - 20, y)),
  };
}

function keeperSpot(state, p) {
  const b = state.ball;
  const own = state.teams[p.team].attackRight
    ? { x: PITCH.x + 14, y: CENTER.y }
    : { x: PITCH.x + PITCH.width - 14, y: CENTER.y };
  const toward = (b.x - own.x) / PITCH.width;
  return {
    x: own.x + toward * 26,
    y: Math.max(CENTER.y - 62, Math.min(CENTER.y + 62, CENTER.y + (b.y - CENTER.y) * 0.42)),
  };
}

export function decidePlayer(state, p) {
  const b = state.ball;
  const team = state.teams[p.team];
  const out = { x: 0, y: 0, sprint: false, action: null };

  // Dead ball: jog to the spot the set piece assigned, or home.
  if (state.deadBall) {
    const spot = p.setPiece || { x: p.homeX, y: p.homeY };
    const d = dist(p, spot);
    if (d > 8) { out.x = (spot.x - p.x) / d; out.y = (spot.y - p.y) / d; }
    return out;
  }

  const carrier = b.owner;
  const myTeamHasIt = carrier && carrier.team === p.team;
  const loose = !carrier;

  // The keeper holds the line and only rushes a loose ball close to goal.
  if (p.role === 'GK') {
    const own = team.attackRight ? PITCH.x : PITCH.x + PITCH.width;
    const nearGoal = Math.abs(b.x - own) < TUNE.gkRushRadius && loose && b.z < 24;
    if (nearGoal) {
      const d = dist(p, b);
      if (d > 6) { out.x = (b.x - p.x) / d; out.y = (b.y - p.y) / d; out.sprint = true; }
    } else {
      const spot = keeperSpot(state, p);
      const d = dist(p, spot);
      if (d > 6) { out.x = (spot.x - p.x) / d; out.y = (spot.y - p.y) / d; }
    }
    return out;
  }

  // Who chases? The closest outfield player of the team without the ball — and on Legend
  // the Rovers hunt in pairs, so the second-nearest joins the press.
  let chasers = [];
  if (!myTeamHasIt) {
    const outfield = team.players.filter((mate) => mate.role !== 'GK')
      .sort((a, b) => dist(a, b) - dist(b, b));
    if (outfield[0]) chasers.push(outfield[0]);
    if (state.difficulty === 'legend' && p.team === 1 && outfield[1]) chasers.push(outfield[1]);
  }

  if (carrier === p) {
    // I have the ball. The AI side dribbles, passes under pressure and shoots in range;
    // the user's mates never carry it here (their carrier is the controlled player).
    if (p.team !== 0) {
      const goal = team.attackRight
        ? { x: PITCH.x + PITCH.width, y: CENTER.y }
        : { x: PITCH.x, y: CENTER.y };
      const gd = dist(p, goal);
      const presser = nearestOpponent(state, p);
      // Reaction: a slow-reacting side passes at the first sign of pressure, a sharp
      // one holds the ball longer and picks its moment.
      const pressed = presser && dist(p, presser) < 55 * (2 - DIFFICULTY[state.difficulty].aiReact);
      if (gd < TUNE.shootRange && Math.abs(p.y - CENTER.y) < 190) {
        out.action = { kind: 'shoot', aimX: goal.x, aimY: goal.y + (state.random.next() - 0.5) * DIFFICULTY[state.difficulty].aiShotError };
      } else if (pressed) {
        out.action = { kind: 'pass' };
      } else {
        const d = dist(p, goal);
        out.x = (goal.x - p.x) / d;
        out.y = (goal.y - p.y) / d;
        out.sprint = gd > 260 && p.stamina > 30;
      }
    }
    return out;
  }

  if (chasers.includes(p)) {
    // Chase the carrier (or the loose ball) and sprint if it is getting away.
    const d = dist(p, b);
    if (d > 4) {
      const lead = 0.12;
      const tx = b.x + (b.vx || 0) * lead;
      const ty = b.y + (b.vy || 0) * lead;
      const td = Math.hypot(tx - p.x, ty - p.y) || 1;
      out.x = (tx - p.x) / td;
      out.y = (ty - p.y) / td;
      out.sprint = d > 120 && p.stamina > 25;
    }
    return out;
  }

  // Everyone else holds the shape, leaning toward the ball.
  const spot = shapeSpot(state, p);
  const d = dist(p, spot);
  if (d > 10) {
    out.x = (spot.x - p.x) / d;
    out.y = (spot.y - p.y) / d;
    out.sprint = false;
  }
  return out;
}

function nearestOpponent(state, p) {
  let best = null;
  let bestD = Infinity;
  for (const q of state.teams[1 - p.team].players) {
    const d = dist(p, q);
    if (d < bestD) { bestD = d; best = q; }
  }
  return best;
}
