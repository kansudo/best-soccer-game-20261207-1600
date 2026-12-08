// Everything the eye sees on the pitch: the floodlit ground, the striped turf and its chalk
// lines, the goals and nets, the crowd in the stands, the players and the ball — including a
// shot that rises (the ball lifts off its shadow). Menus, the scoreboard and the ticker live
// in ui.js; this file only paints the world.
import { FIELD, PITCH, GOAL, PALETTE, TUNE, PLAYER_R, BALL_R } from './config.js';
import { createRandom } from './random.js';
import { PHASE_PLAY, PHASE_GOAL } from './world.js';

const CENTER = { x: PITCH.x + PITCH.width / 2, y: PITCH.y + PITCH.height / 2 };
const GOAL_Y0 = CENTER.y - GOAL.mouth / 2;
const GOAL_Y1 = CENTER.y + GOAL.mouth / 2;

// The crowd never moves seats: one fixed set of dots, seeded once, so every frame and every
// screenshot agrees about who is sitting where.
const CROWD_COLORS = ['#f5f7f0', '#f5b942', '#19b5a6', '#d64541', '#8fb8c9', '#e8b73a'];
const crowdDots = [];
{
  const rnd = createRandom(20261207);
  for (let i = 0; i < 260; i++) {
    // Top stand (between the scoreboard and the pitch) and bottom stand.
    const top = i % 2 === 0;
    crowdDots.push({
      x: 40 + rnd.next() * 1200,
      y: top ? 58 + rnd.next() * 12 : 692 + rnd.next() * 22,
      r: 2.2 + rnd.next() * 2.2,
      color: CROWD_COLORS[Math.floor(rnd.next() * CROWD_COLORS.length)],
      phase: rnd.next() * Math.PI * 2,
    });
  }
  for (let i = 0; i < 40; i++) {
    // Behind each goal, the harbour end and the rust end.
    const left = i % 2 === 0;
    crowdDots.push({
      x: left ? 8 + rnd.next() * 30 : 1242 + rnd.next() * 30,
      y: 300 + rnd.next() * 160,
      r: 2.2 + rnd.next() * 2.2,
      color: CROWD_COLORS[Math.floor(rnd.next() * CROWD_COLORS.length)],
      phase: rnd.next() * Math.PI * 2,
    });
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function draw(state, timeMs) {
    const t = timeMs / 1000;
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    drawNight(ctx);
    drawCrowd(ctx, state, t);
    drawPitch(ctx);
    drawGoals(ctx);
    drawPlayers(ctx, state);
    drawBall(ctx, state);
    drawParticles(ctx, state);
  }

  function drawNight(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, PALETTE.night);
    g.addColorStop(1, PALETTE.nightDeep);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Floodlight glow from the top corners, warm amber, barely there.
    for (const cx of [120, 1160]) {
      const glow = ctx.createRadialGradient(cx, 20, 10, cx, 20, 420);
      glow.addColorStop(0, 'rgba(245,185,66,0.20)');
      glow.addColorStop(1, 'rgba(245,185,66,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
  }

  function drawCrowd(ctx, state, t) {
    const excitement = state.crowd;
    for (const d of crowdDots) {
      const jump = excitement > 0.45 ? Math.abs(Math.sin(t * 9 + d.phase)) * excitement * 7 : 0;
      ctx.fillStyle = d.color;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(d.x, d.y - jump, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Stand boards: harbour teal on the left, rust red on the right.
    ctx.fillStyle = PALETTE.harborDark;
    ctx.fillRect(48, 56, 300, 4);
    ctx.fillStyle = PALETTE.rustDark;
    ctx.fillRect(932, 56, 300, 4);
  }

  function drawPitch(ctx) {
    // Mowing stripes.
    const stripes = 12;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? PALETTE.pitchA : PALETTE.pitchB;
      ctx.fillRect(PITCH.x + (i * PITCH.width) / stripes, PITCH.y, PITCH.width / stripes, PITCH.height);
    }
    ctx.strokeStyle = PALETTE.line;
    ctx.lineWidth = 3;
    ctx.strokeRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
    // Halfway line and centre circle.
    ctx.beginPath();
    ctx.moveTo(CENTER.x, PITCH.y);
    ctx.lineTo(CENTER.x, PITCH.y + PITCH.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, 78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.chalk;
    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, 4, 0, Math.PI * 2);
    ctx.fill();
    // Boxes, spots and arcs at both ends.
    for (const dir of [1, -1]) {
      const edge = dir === 1 ? PITCH.x : PITCH.x + PITCH.width;
      const bx = dir === 1 ? PITCH.x : PITCH.x + PITCH.width - 150;
      ctx.strokeRect(bx, CENTER.y - 150, 150, 300);
      const sx = dir === 1 ? PITCH.x : PITCH.x + PITCH.width - 64;
      ctx.strokeRect(sx, CENTER.y - 92, 64, 184);
      const px = dir === 1 ? PITCH.x + 104 : PITCH.x + PITCH.width - 104;
      ctx.beginPath();
      ctx.arc(px, CENTER.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, CENTER.y, 66, dir === 1 ? -0.9 : Math.PI - 0.9, dir === 1 ? 0.9 : Math.PI + 0.9);
      ctx.stroke();
      // Corner arcs.
      for (const cy of [PITCH.y, PITCH.y + PITCH.height]) {
        const top = cy === PITCH.y;
        // Inside the pitch from each corner: left edge goes 0..PI/2 (top) and
        // -PI/2..0 (bottom); right edge PI/2..PI (top) and PI..3PI/2 (bottom).
        // The bottom-right arc once ran PI..PI/2, which draws the long way round
        // (270 degrees) and looked like a stray ring in the corner.
        const start = dir === 1 ? (top ? 0 : -Math.PI / 2) : (top ? Math.PI / 2 : Math.PI);
        const end = dir === 1 ? (top ? Math.PI / 2 : 0) : (top ? Math.PI : Math.PI * 1.5);
        ctx.beginPath();
        ctx.arc(edge, cy, 12, start, end);
        ctx.stroke();
      }
    }
  }

  function drawGoals(ctx) {
    for (const dir of [1, -1]) {
      const gx = dir === 1 ? PITCH.x : PITCH.x + PITCH.width;
      const nx = dir === 1 ? PITCH.x - GOAL.depth : PITCH.x + PITCH.width;
      // Net: a pale mesh in the box behind the line.
      ctx.fillStyle = 'rgba(245,247,240,0.10)';
      ctx.fillRect(Math.min(gx, nx), GOAL_Y0, GOAL.depth, GOAL.mouth);
      ctx.strokeStyle = 'rgba(245,247,240,0.35)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 5; i++) {
        const y = GOAL_Y0 + (i * GOAL.mouth) / 5;
        ctx.beginPath(); ctx.moveTo(Math.min(gx, nx), y); ctx.lineTo(Math.max(gx, nx), y); ctx.stroke();
      }
      for (let i = 1; i < 3; i++) {
        const x = Math.min(gx, nx) + (i * GOAL.depth) / 3;
        ctx.beginPath(); ctx.moveTo(x, GOAL_Y0); ctx.lineTo(x, GOAL_Y1); ctx.stroke();
      }
      // Posts and crossbar, thick chalk white.
      ctx.strokeStyle = PALETTE.chalk;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(gx, GOAL_Y0); ctx.lineTo(gx, GOAL_Y1);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(gx, GOAL_Y0); ctx.lineTo(nx, GOAL_Y0);
      ctx.moveTo(gx, GOAL_Y1); ctx.lineTo(nx, GOAL_Y1);
      ctx.stroke();
    }
  }

  function drawPlayers(ctx, state) {
    const all = [...state.teams[0].players, ...state.teams[1].players];
    // Shadows first, bodies second, so nobody's shadow lands on a shirt.
    for (const p of all) {
      ctx.fillStyle = PALETTE.shadow;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 10, PLAYER_R, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const p of all) {
      const team = state.teams[p.team].def;
      const isControlled = p.team === 0 && state.teams[0].players[state.controlled] === p;
      const tired = p.stamina < TUNE.tiredBelow;
      // Control ring and stamina arc under the user's player.
      if (isControlled && (state.phase === PHASE_PLAY || state.phase === PHASE_GOAL)) {
        ctx.strokeStyle = PALETTE.amber;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 20, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = p.stamina < 25 ? '#ff5a4e' : '#7ee787';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 24, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * p.stamina) / 100);
        ctx.stroke();
      }
      // Body: the shirt, a shorts stripe, the number, a nose for direction.
      ctx.fillStyle = p.role === 'GK' ? PALETTE.amber : team.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.role === 'GK' ? '#20242a' : team.shorts;
      ctx.fillRect(p.x - PLAYER_R, p.y + 4, PLAYER_R * 2, 5);
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = p.role === 'GK' ? '#20242a' : '#ffffff';
      ctx.font = 'bold 12px ' + '"Arial", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(p.num), p.x, p.y - 1);
      // Facing tick.
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + p.facing * 17, p.y);
      ctx.stroke();
      if (tired) {
        ctx.fillStyle = '#ff5a4e';
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText('…', p.x, p.y - 20);
      }
      if (isControlled) {
        ctx.fillStyle = PALETTE.amber;
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText(p.name, p.x, p.y - 32);
      }
    }
  }

  function drawBall(ctx, state) {
    const b = state.ball;
    const lift = b.z;
    const scale = 1 + lift / 320;
    // Shadow stays on the grass; the ball lifts off it.
    ctx.fillStyle = `rgba(0,0,0,${Math.max(0.12, 0.35 - lift / 500)})`;
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + 6, (BALL_R + 1) * scale, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.ball;
    ctx.beginPath();
    ctx.arc(b.x, b.y - lift, BALL_R * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(b.x, b.y - lift, BALL_R * scale, 0, Math.PI * 2);
    ctx.stroke();
    // Pentagon spots so the ball reads while it spins.
    ctx.fillStyle = '#20242a';
    ctx.beginPath();
    ctx.arc(b.x - 2 * scale, b.y - lift - 1, 2.4 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(b.x + 3.5 * scale, b.y - lift + 2.5, 1.8 * scale, 0, Math.PI * 2);
    ctx.fill();
    if (b.owner) {
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 15, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawParticles(ctx, state) {
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, 1 - pt.age / pt.life);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;
  }

  return { draw };
}
