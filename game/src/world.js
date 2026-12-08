// The match itself: state, physics, the clock, stamina, stats, goals and the dead ball.
// It knows nothing about drawing or sound: every notable moment comes back as an event
// ({type, ...}) that main.js turns into commentary, sound and screen changes. AI decisions
// live in ai.js, set pieces in setpieces.js.
import { PITCH, GOAL, TUNE, TEAMS, DIFFICULTY, PALETTE, HALF_SECONDS, PLAYER_R } from './config.js';
import { ACTION_PASS, ACTION_SHOOT, ACTION_TACKLE, ACTION_SWITCH } from './input.js';
import { decidePlayer } from './ai.js';
import { setupKickoff, setupGoalKick, setupCorner, setupThrowIn, updateDeadBall } from './setpieces.js';

export const PHASE_TITLE = 'title';
export const PHASE_COUNTDOWN = 'countdown';
export const PHASE_PLAY = 'play';
export const PHASE_GOAL = 'goal';
export const PHASE_HALFTIME = 'halftime';
export const PHASE_FULLTIME = 'fulltime';

const CENTER = { x: PITCH.x + PITCH.width / 2, y: PITCH.y + PITCH.height / 2 };
const GOAL_Y0 = CENTER.y - GOAL.mouth / 2;
const GOAL_Y1 = CENTER.y + GOAL.mouth / 2;

/** Formation spots as fractions of the pitch, for a team attacking to the right. */
const SPOTS = [
  { x: 0.04, y: 0.5 }, // GK
  { x: 0.26, y: 0.26 }, // DF
  { x: 0.26, y: 0.74 }, // DF
  { x: 0.5, y: 0.5 }, // MF
  { x: 0.7, y: 0.5 }, // FW
];

function spotFor(teamIdx, roleIdx, attackRight) {
  const s = SPOTS[roleIdx];
  const fx = attackRight ? s.x : 1 - s.x;
  return { x: PITCH.x + fx * PITCH.width, y: PITCH.y + s.y * PITCH.height };
}

function makePlayer(def, teamIdx, roleIdx, attackRight) {
  const spot = spotFor(teamIdx, roleIdx, attackRight);
  return {
    num: def.num, name: def.name, role: def.role, team: teamIdx,
    x: spot.x, y: spot.y, vx: 0, vy: 0,
    homeX: spot.x, homeY: spot.y,
    stamina: 100, tackleCd: 0, facing: attackRight ? 1 : -1,
    sprinting: false, diving: 0,
  };
}

export function createWorld(random) {
  const state = {
    random,
    phase: PHASE_TITLE,
    difficulty: 'pro',
    half: 1,
    clock: 0, // real seconds elapsed in this half
    score: [0, 0],
    teams: [],
    ball: { x: CENTER.x, y: CENTER.y, z: 0, vx: 0, vy: 0, vz: 0, owner: null, lastTouch: 0, ownerCooldown: 0 },
    controlled: 4, // index into team 0: the striker starts on the ball
    kickoffTeam: 0,
    deadBall: null,
    goalTimer: 0,
    goalScorer: null,
    countdown: 0,
    halftimeTimer: 0,
    stats: null,
    scorers: [],
    subsMade: [0, 0],
    crowd: 0.2,
    particles: [],
    events: [],
    flavorAt: 18,
    lastShooter: null, // the player who took the last shot: goal credit and near-miss lines
  };

  function freshStats() {
    return {
      shots: [0, 0], onTarget: [0, 0], passes: [0, 0], passesDone: [0, 0],
      corners: [0, 0], saves: [0, 0], possession: [0, 0], tackles: [0, 0],
    };
  }

  function buildTeams() {
    state.teams = TEAMS.map((team, ti) => ({
      def: team,
      attackRight: ti === 0,
      players: team.players.map((def, ri) => makePlayer(def, ti, ri, ti === 0)),
      bench: team.bench.map((def) => ({ ...def })),
    }));
  }

  /** Everything a fresh match and the title screen share; each caller sets its phase. */
  function resetState() {
    state.half = 1;
    state.clock = 0;
    state.score = [0, 0];
    state.scorers = [];
    state.subsMade = [0, 0];
    state.stats = freshStats();
    state.particles = [];
    state.crowd = 0.4;
    state.kickoffTeam = 0;
    state.goalScorer = null;
    state.lastShooter = null;
    state.deadBall = null;
    buildTeams();
    setupKickoff(state, 0);
  }

  function resetMatch(difficulty) {
    state.difficulty = difficulty;
    resetState();
    state.phase = PHASE_COUNTDOWN;
    state.countdown = 1.4;
    state.events.push({ type: 'kickoff', team: 0 });
  }

  /** Back to the title screen: teams in formation on the pitch, ball at the centre. */
  function toTitle() {
    resetState();
    state.deadBall = null;
    state.phase = PHASE_TITLE;
    state.ball.owner = null;
  }

  function matchMinute() {
    const total = (state.half - 1) * 45 + (state.clock / HALF_SECONDS) * 45;
    return Math.max(1, Math.min(90, Math.floor(total) + 1));
  }

  function clockText() {
    const total = (state.half - 1) * 45 * 60 + (state.clock / HALF_SECONDS) * 45 * 60;
    const m = Math.floor(total / 60);
    const s = Math.floor(total % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function goalCenter(teamIdx) {
    // The goal the team attacks: team 0 attacks right, team 1 attacks left.
    return teamIdx === 0
      ? { x: PITCH.x + PITCH.width, y: CENTER.y }
      : { x: PITCH.x, y: CENTER.y };
  }

  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = state.random.next() * Math.PI * 2;
      const v = speed * (0.4 + state.random.next() * 0.8);
      state.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120,
        life: 0.9 + state.random.next() * 0.9, age: 0, color,
        size: 3 + state.random.next() * 4,
      });
    }
  }

  function awardGoal(scorer, teamIdx) {
    state.score[teamIdx] += 1;
    state.scorers.push({ name: scorer.name, num: scorer.num, team: teamIdx, minute: matchMinute() });
    state.goalScorer = { name: scorer.name, team: teamIdx };
    state.phase = PHASE_GOAL;
    state.goalTimer = 3.0;
    state.crowd = 1;
    const gx = teamIdx === 0 ? PITCH.x + PITCH.width - 40 : PITCH.x + 40;
    burst(gx, CENTER.y, PALETTE.amber, 90, 320);
    burst(gx, CENTER.y, PALETTE.harbor, 50, 260);
    burst(gx, CENTER.y, PALETTE.ball, 50, 220);
    state.events.push({ type: 'goal', scorer: scorer.name, team: teamIdx, score: [...state.score] });
  }

  function doSubstitutions() {
    // Half time: any outfield player under 35 stamina makes way for the bench, two at most.
    for (let t = 0; t < 2; t++) {
      const team = state.teams[t];
      if (team.bench.length === 0 || state.subsMade[t] >= 2) continue;
      let worst = null;
      for (let i = 1; i < team.players.length; i++) {
        const p = team.players[i];
        if (p.stamina < 35 && (!worst || p.stamina < worst.stamina)) worst = p;
      }
      if (!worst) continue;
      const sub = team.bench.shift();
      const idx = team.players.indexOf(worst);
      const fresh = makePlayer(sub, t, idx, team.attackRight);
      fresh.x = worst.x; fresh.y = worst.y;
      team.players[idx] = fresh;
      state.subsMade[t] += 1;
      state.events.push({ type: 'sub', team: t, on: sub.name, off: worst.name });
    }
    for (const team of state.teams) for (const p of team.players) p.stamina = Math.min(100, p.stamina + 45);
  }

  function startSecondHalf() {
    state.half = 2;
    state.clock = 0;
    state.kickoffTeam = 1;
    setupKickoff(state, 1);
    state.phase = PHASE_COUNTDOWN;
    state.countdown = 1.4;
    state.events.push({ type: 'kickoff', team: 1 });
  }

  function endHalf() {
    if (state.half === 1) {
      doSubstitutions();
      state.phase = PHASE_HALFTIME;
      state.halftimeTimer = 6;
      state.events.push({ type: 'halftime', score: [...state.score] });
    } else {
      state.phase = PHASE_FULLTIME;
      state.events.push({ type: 'fulltime', score: [...state.score] });
    }
  }

  // ---- player actions (from the controlled player or the AI) ----

  function passBall(from, dirX, dirY) {
    const team = state.teams[from.team];
    const mates = team.players.filter((p) => p !== from);
    let best = null;
    let bestScore = -Infinity;
    for (const m of mates) {
      const dx = m.x - from.x;
      const dy = m.y - from.y;
      const dist = Math.hypot(dx, dy) || 1;
      const align = (dx * dirX + dy * dirY) / dist;
      const forward = from.team === 0 ? dx : -dx;
      const score = align * 2 + forward / 400 - dist / 900;
      if (score > bestScore) { bestScore = score; best = m; }
    }
    if (!best) return;
    const b = state.ball;
    const lead = TUNE.passLead;
    const tx = best.x + best.vx * lead;
    const ty = best.y + best.vy * lead;
    const dx = tx - b.x;
    const dy = ty - b.y;
    const dist = Math.hypot(dx, dy) || 1;
    const speed = Math.min(TUNE.passSpeed, 320 + dist * 0.9);
    b.vx = (dx / dist) * speed;
    b.vy = (dy / dist) * speed;
    b.vz = 26;
    b.owner = null;
    b.ownerCooldown = 0.35;
    b.lastTouch = from.team;
    state.stats.passes[from.team] += 1;
    state.events.push({ type: 'pass', team: from.team });
  }

  function shootBall(from, aimX, aimY) {
    const b = state.ball;
    state.lastShooter = from;
    const goal = goalCenter(from.team);
    const tx = aimX !== undefined ? aimX : goal.x;
    const ty = aimY !== undefined ? aimY : goal.y + (state.random.next() - 0.5) * 60;
    const dx = tx - b.x;
    const dy = ty - b.y;
    const dist = Math.hypot(dx, dy) || 1;
    const power = Math.min(1, 0.55 + dist / 900);
    const speed = TUNE.shootSpeed * power;
    b.vx = (dx / dist) * speed;
    b.vy = (dy / dist) * speed;
    b.vz = TUNE.shootRise * (0.4 + state.random.next() * 0.7);
    b.owner = null;
    b.ownerCooldown = 0.4;
    b.lastTouch = from.team;
    state.stats.shots[from.team] += 1;
    const onTarget = ty > GOAL_Y0 + 4 && ty < GOAL_Y1 - 4 && Math.abs(tx - goal.x) < 60;
    if (onTarget) state.stats.onTarget[from.team] += 1;
    state.events.push({ type: 'shot', team: from.team, onTarget });
  }

  function tackle(from) {
    if (from.tackleCd > 0) return;
    from.tackleCd = TUNE.tackleCooldown;
    from.diving = 0.22;
    const b = state.ball;
    const carrier = b.owner;
    state.stats.tackles[from.team] += 1;
    state.events.push({ type: 'tackle', team: from.team });
    if (carrier && carrier.team !== from.team) {
      const d = Math.hypot(carrier.x - from.x, carrier.y - from.y);
      if (d < TUNE.tackleWinRadius + 14) {
        // A clean tackle pops the ball loose in front of the tackler.
        const dx = b.x - from.x;
        const dy = b.y - from.y;
        const dist = Math.hypot(dx, dy) || 1;
        b.owner = null;
        b.vx = (dx / dist) * 260;
        b.vy = (dy / dist) * 260;
        b.vz = 30;
        b.ownerCooldown = 0.3;
        b.lastTouch = from.team;
        state.events.push({ type: 'steal', team: from.team });
      }
    }
  }

  function switchControlled() {
    const team = state.teams[0];
    const b = state.ball;
    let best = null;
    let bestD = Infinity;
    for (let i = 0; i < team.players.length; i++) {
      if (i === state.controlled) continue;
      const p = team.players[i];
      if (p.role === 'GK') continue;
      const d = Math.hypot(p.x - b.x, p.y - b.y);
      if (d < bestD) { bestD = d; best = i; }
    }
    if (best !== null) state.controlled = best;
  }

  // ---- the step ----

  function step(dt, input, actions = 0) {
    state.events.length = 0;
    if (state.phase === PHASE_GOAL) {
      state.goalTimer -= dt;
      updateParticles(dt);
      state.crowd = Math.max(0.3, state.crowd - dt * 0.12);
      if (state.goalTimer <= 0) {
        state.kickoffTeam = 1 - state.goalScorer.team;
        setupKickoff(state, state.kickoffTeam);
        state.phase = PHASE_COUNTDOWN;
        state.countdown = 1.2;
        if (input.consumeClick) input.consumeClick();
        state.events.push({ type: 'kickoff', team: state.kickoffTeam });
      }
      return state.events;
    }
    if (state.phase === PHASE_COUNTDOWN) {
      state.countdown -= dt;
      if (state.countdown <= 0) {
        state.phase = PHASE_PLAY;
        // A click from the countdown must not survive into open play as a shot.
        if (input.consumeClick) input.consumeClick();
        state.events.push({ type: 'whistle' });
      }
      return state.events;
    }
    if (state.phase === PHASE_HALFTIME) {
      state.halftimeTimer -= dt;
      if (state.halftimeTimer <= 0) startSecondHalf();
      return state.events;
    }
    if (state.phase !== PHASE_PLAY) return state.events;

    state.clock += dt;
    state.flavorAt -= dt;
    if (state.flavorAt <= 0) {
      state.flavorAt = 16 + state.random.next() * 10;
      state.events.push({ type: 'flavor' });
    }
    state.crowd = Math.max(0.15, state.crowd - dt * 0.1);
    updateParticles(dt);

    const b = state.ball;
    if (b.owner) state.stats.possession[b.owner.team] += dt;

    // Dead ball: players jog back, the taker places it, then play resumes.
    if (state.deadBall) {
      updateDeadBall(state, dt, input, actions, { passBall, shootBall });
      movePlayers(dt, input, true);
      if (state.clock >= HALF_SECONDS) endHalf();
      return state.events;
    }

    handlePlayerInput(input, actions);
    movePlayers(dt, input, false);
    updateBall(dt);
    if (state.clock >= HALF_SECONDS) endHalf();
    return state.events;
  }

  function handlePlayerInput(input, actions) {
    const me = state.teams[0].players[state.controlled];
    if (!me) return;
    if (actions & ACTION_SWITCH) switchControlled();
    const b = state.ball;
    if (b.owner === me) {
      if (actions & ACTION_PASS) {
        const d = input.direction();
        if (d.x === 0 && d.y === 0) passBall(me, me.facing, 0);
        else passBall(me, d.x, d.y);
      } else if (actions & ACTION_SHOOT) {
        const m = input.mouse();
        const goal = goalCenter(0);
        const inPitch = m.x > PITCH.x && m.x < PITCH.x + PITCH.width && m.y > PITCH.y && m.y < PITCH.y + PITCH.height;
        if (inPitch && Math.abs(m.x - me.x) > 60) shootBall(me, m.x, m.y);
        else shootBall(me, goal.x, goal.y + (m.y - CENTER.y) * 0.35);
      }
    } else if (actions & ACTION_TACKLE) {
      tackle(me);
    }
    // Mouse aim: a click while in possession shoots toward the clicked spot, or passes
    // to a clicked teammate.
    const click = input.consumeClick ? input.consumeClick() : null;
    if (click && b.owner === me) {
      const team = state.teams[0];
      let mate = null;
      for (const p of team.players) {
        if (p !== me && Math.hypot(p.x - click.x, p.y - click.y) < 34) { mate = p; break; }
      }
      if (mate) {
        const dx = mate.x - me.x;
        const dy = mate.y - me.y;
        const dist = Math.hypot(dx, dy) || 1;
        passBall(me, dx / dist, dy / dist);
      } else if (click.x > PITCH.x && click.x < PITCH.x + PITCH.width) {
        shootBall(me, click.x, click.y);
      }
    }
  }

  function movePlayers(dt, input, deadBall) {
    const b = state.ball;
    for (let t = 0; t < 2; t++) {
      const team = state.teams[t];
      for (let i = 0; i < team.players.length; i++) {
        const p = team.players[i];
        const isControlled = t === 0 && i === state.controlled && !deadBall;
        let mx = 0;
        let my = 0;
        let sprint = false;
        if (isControlled) {
          const d = input.direction();
          mx = d.x; my = d.y;
          sprint = input.sprinting() && p.stamina > 1 && (mx !== 0 || my !== 0);
        } else {
          const intent = decidePlayer(state, p);
          mx = intent.x; my = intent.y; sprint = intent.sprint;
          // The AI carrier acts: pass under pressure, shoot in range.
          if (intent.action && b.owner === p) {
            if (intent.action.kind === 'pass') {
              const goal = goalCenter(p.team);
              const dx = goal.x - p.x;
              const dy = goal.y - p.y;
              const d = Math.hypot(dx, dy) || 1;
              passBall(p, dx / d, dy / d);
            } else if (intent.action.kind === 'shoot') {
              shootBall(p, intent.action.aimX, intent.action.aimY);
            }
          }
        }
        if (p.tackleCd > 0) p.tackleCd -= dt;
        const len = Math.hypot(mx, my);
        if (len > 0.01) {
          mx /= len; my /= len;
          if (Math.abs(mx) > 0.2) p.facing = mx > 0 ? 1 : -1;
        }
        let maxSpeed = TUNE.playerMaxSpeed;
        if (sprint) maxSpeed = TUNE.sprintMaxSpeed;
        if (p.stamina < TUNE.tiredBelow) maxSpeed *= TUNE.tiredSpeed;
        // Difficulty moves the Rovers' legs: amateur jogs, legend hunts.
        if (t === 1) maxSpeed *= DIFFICULTY[state.difficulty].aiSpeed;
        if (p.diving > 0) { p.diving -= dt; maxSpeed *= 1.7; }
        p.vx += mx * TUNE.playerAccel * dt;
        p.vy += my * TUNE.playerAccel * dt;
        const sp = Math.hypot(p.vx, p.vy);
        if (sp > maxSpeed) { p.vx = (p.vx / sp) * maxSpeed; p.vy = (p.vy / sp) * maxSpeed; }
        if (len < 0.01) { p.vx *= Math.exp(-8 * dt); p.vy *= Math.exp(-8 * dt); }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.x = Math.max(PITCH.x - 6, Math.min(PITCH.x + PITCH.width + 6, p.x));
        p.y = Math.max(PITCH.y - 6, Math.min(PITCH.y + PITCH.height + 6, p.y));
        if (sprint) p.stamina = Math.max(0, p.stamina - TUNE.sprintDrain * dt);
        else p.stamina = Math.min(100, p.stamina + TUNE.staminaRegen * dt);
        p.sprinting = sprint;
      }
    }
    // Keep bodies apart.
    const all = [...state.teams[0].players, ...state.teams[1].players];
    for (let i = 0; i < all.length; i++) {
      for (let j = i + 1; j < all.length; j++) {
        const a = all[i];
        const c = all[j];
        const dx = c.x - a.x;
        const dy = c.y - a.y;
        const d = Math.hypot(dx, dy);
        const min = PLAYER_R * 2 - 2;
        if (d > 0.01 && d < min) {
          const push = (min - d) / 2;
          const nx = dx / d;
          const ny = dy / d;
          a.x -= nx * push; a.y -= ny * push;
          c.x += nx * push; c.y += ny * push;
        }
      }
    }
    // The ball rides with its owner.
    if (b.owner) {
      const o = b.owner;
      b.x = o.x + o.facing * TUNE.dribbleOffset;
      b.y = o.y + 6;
      b.z = 0;
      b.vx = o.vx; b.vy = o.vy; b.vz = 0;
    }
  }

  function updateBall(dt) {
    const b = state.ball;
    if (b.owner) return;
    if (b.ownerCooldown > 0) b.ownerCooldown -= dt;
    b.vx *= Math.exp(-TUNE.ballFriction * dt);
    b.vy *= Math.exp(-TUNE.ballFriction * dt);
    if (b.z > 0 || b.vz !== 0) {
      b.vz -= 900 * dt;
      b.z += b.vz * dt;
      if (b.z <= 0) {
        b.z = 0;
        if (Math.abs(b.vz) > 60) { b.vz = -b.vz * 0.42; state.events.push({ type: 'bounce' }); }
        else b.vz = 0;
      }
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    const speed = Math.hypot(b.vx, b.vy);
    if (speed > TUNE.ballMaxSpeed) {
      b.vx = (b.vx / speed) * TUNE.ballMaxSpeed;
      b.vy = (b.vy / speed) * TUNE.ballMaxSpeed;
    }

    // Goal or out over the goal line.
    if (b.x < PITCH.x - GOAL.depth || b.x > PITCH.x + PITCH.width + GOAL.depth) {
      const attackingRight = b.vx > 0;
      const teamIdx = attackingRight ? 0 : 1;
      const inMouth = b.y > GOAL_Y0 && b.y < GOAL_Y1;
      if (inMouth && b.z < GOAL.crossbar) {
        // Credit the goal to the shooter when the shot came from the scoring team;
        // a deflection off a defender falls back to the forward.
        const scorer = state.lastShooter && state.lastShooter.team === teamIdx
          ? state.lastShooter
          : state.teams[teamIdx].players[4];
        awardGoal(scorer, teamIdx);
        return;
      }
      // Over the bar or wide: goal kick or corner.
      const lastAttacker = b.lastTouch === teamIdx;
      if (lastAttacker) setupGoalKick(state, 1 - teamIdx, b.x < PITCH.x ? 'left' : 'right');
      else { setupCorner(state, teamIdx, b.x < PITCH.x ? 'left' : 'right'); state.stats.corners[teamIdx] += 1; }
      return;
    }
    // Sidelines: throw-in.
    if (b.y < PITCH.y || b.y > PITCH.y + PITCH.height) {
      setupThrowIn(state, 1 - b.lastTouch, b.x, b.y < PITCH.y ? 'top' : 'bottom');
      return;
    }
    // Keeper save: a shot on target meets the keeper's gloves.
    const gkTeam = b.vx > 0 ? 1 : 0;
    const gk = state.teams[gkTeam].players[0];
    const goalX = gkTeam === 1 ? PITCH.x + PITCH.width : PITCH.x;
    if (Math.abs(b.x - goalX) < 130 && b.z < GOAL.crossbar && speed > 380) {
      const d = Math.hypot(gk.x - b.x, gk.y - b.y);
      // The keeper's reach is a glove, not a wall: a well-placed corner beats him,
      // a central shot does not.
      const diff = DIFFICULTY[state.difficulty].gkSave;
      if (d < 34 * diff + 14) {
        b.vx = -b.vx * 0.45;
        b.vy = (state.random.next() - 0.5) * 520;
        b.vz = 90;
        b.owner = null;
        b.ownerCooldown = 0.3;
        state.stats.saves[gkTeam] += 1;
        state.crowd = Math.max(state.crowd, 0.6);
        state.events.push({ type: 'save', keeper: gk.name, team: gkTeam });
        return;
      }
      if (Math.abs(b.x - goalX) < 46 && (b.y < GOAL_Y0 - 12 || b.y > GOAL_Y1 + 12) && !b.nearMissed) {
        b.nearMissed = true;
        state.events.push({ type: 'nearMiss', shooter: state.lastShooter ? state.lastShooter.name : 'L. Voss' });
      }
    }
    // Pick-up: a slow, low ball at a player's feet is theirs.
    if (b.ownerCooldown <= 0 && b.z < 22 && speed < 620) {
      let best = null;
      let bestD = 26;
      for (let t = 0; t < 2; t++) {
        for (const p of state.teams[t].players) {
          const d = Math.hypot(p.x - b.x, p.y - b.y);
          if (d < bestD) { bestD = d; best = p; }
        }
      }
      if (best) {
        const prevOwner = b.lastTouch;
        b.owner = best;
        b.lastTouch = best.team;
        b.nearMissed = false;
        if (prevOwner === best.team) {
          // A completed pass: the same team kept the ball.
          state.stats.passesDone[best.team] += 1;
        }
        if (best.team === 0) {
          // Auto-switch control to the player who just won the ball.
          state.controlled = state.teams[0].players.indexOf(best);
        }
        state.events.push({ type: 'possession', team: best.team });
      }
    }
  }

  function updateParticles(dt) {
    for (const pt of state.particles) {
      pt.age += dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 500 * dt;
    }
    state.particles = state.particles.filter((pt) => pt.age < pt.life);
  }

  return {
    state,
    resetMatch,
    toTitle,
    step,
    clockText,
    startSecondHalf,
  };
}
