// The screenshot scenes behind ?shot=start|play|goal|end. Each one sets a real, reachable
// game state — score, clock, positions, stats and commentary — then the main loop paints it,
// so the frame is what a real match looks like and the same name always gives the same frame.
import { PITCH } from './config.js';
import { PHASE_PLAY, PHASE_GOAL, PHASE_FULLTIME } from './world.js';

const CENTER = { x: PITCH.x + PITCH.width / 2, y: PITCH.y + PITCH.height / 2 };

function placeMatch(world, setup) {
  const { state } = world;
  world.resetMatch('pro');
  setup(state);
}

/** Set the world to the named scene and return the commentary line to show over it. */
export function stageShot(name, world) {
  const { state } = world;
  if (name === 'play') {
    // Mid first half, 1–0, the Lights building an attack at the edge of the Rovers' box.
    placeMatch(world, (s) => {
      s.phase = PHASE_PLAY;
      s.half = 1;
      s.clock = 34.2; // 17:06 on the match clock
      s.score = [1, 0];
      s.scorers = [{ name: 'L. Voss', num: 9, team: 0, minute: 12 }];
      s.stats.shots = [6, 3];
      s.stats.onTarget = [3, 1];
      s.stats.passes = [41, 29];
      s.stats.passesDone = [36, 24];
      s.stats.possession = [96, 71];
      s.stats.corners = [2, 1];
      s.stats.saves = [1, 2];
      s.crowd = 0.55;
      const home = s.teams[0].players;
      const away = s.teams[1].players;
      home[4].x = PITCH.x + 940; home[4].y = CENTER.y - 30;
      home[3].x = PITCH.x + 820; home[3].y = CENTER.y + 90;
      home[2].x = PITCH.x + 640; home[2].y = CENTER.y + 150;
      home[1].x = PITCH.x + 600; home[1].y = CENTER.y - 170;
      home[0].x = PITCH.x + 60; home[0].y = CENTER.y + 20;
      away[4].x = PITCH.x + 980; away[4].y = CENTER.y + 60;
      away[3].x = PITCH.x + 900; away[3].y = CENTER.y - 110;
      away[2].x = PITCH.x + 1020; away[2].y = CENTER.y - 40;
      away[1].x = PITCH.x + 1060; away[1].y = CENTER.y + 120;
      away[0].x = PITCH.x + PITCH.width - 18; away[0].y = CENTER.y - 30;
      s.ball.owner = home[4];
      s.ball.x = home[4].x + 20;
      s.ball.y = home[4].y + 6;
      s.ball.lastTouch = 0;
      s.controlled = 4;
      home[3].stamina = 62;
      home[4].stamina = 71;
    });
    return 'Solano finds Voss at the edge of the box — the harbour end holds its breath.';
  }
  if (name === 'goal') {
    // Second half, 67th minute, Voss has just made it 2–1. Confetti, crowd, banner.
    placeMatch(world, (s) => {
      s.phase = PHASE_GOAL;
      s.half = 2;
      s.clock = 44.8; // 67:23 on the match clock
      s.score = [2, 1];
      s.scorers = [
        { name: 'L. Voss', num: 9, team: 0, minute: 12 },
        { name: 'N. Duarte', num: 11, team: 1, minute: 51 },
        { name: 'L. Voss', num: 9, team: 0, minute: 67 },
      ];
      s.goalScorer = { name: 'L. Voss', team: 0 };
      s.goalTimer = 2.6;
      s.stats.shots = [11, 7];
      s.stats.onTarget = [5, 3];
      s.stats.passes = [88, 74];
      s.stats.passesDone = [76, 61];
      s.stats.possession = [210, 172];
      s.stats.corners = [4, 3];
      s.stats.saves = [2, 3];
      s.crowd = 1;
      const home = s.teams[0].players;
      const away = s.teams[1].players;
      home[4].x = PITCH.x + PITCH.width - 90; home[4].y = CENTER.y - 60;
      home[3].x = PITCH.x + PITCH.width - 220; home[3].y = CENTER.y + 80;
      home[2].x = PITCH.x + 700; home[2].y = CENTER.y + 140;
      home[1].x = PITCH.x + 660; home[1].y = CENTER.y - 150;
      home[0].x = PITCH.x + 60; home[0].y = CENTER.y;
      away[0].x = PITCH.x + PITCH.width - 40; away[0].y = CENTER.y + 50;
      away[1].x = PITCH.x + PITCH.width - 160; away[1].y = CENTER.y - 90;
      away[2].x = PITCH.x + PITCH.width - 200; away[2].y = CENTER.y + 130;
      away[3].x = PITCH.x + 800; away[3].y = CENTER.y - 60;
      away[4].x = PITCH.x + 760; away[4].y = CENTER.y + 110;
      s.ball.x = PITCH.x + PITCH.width + 12;
      s.ball.y = CENTER.y - 10;
      s.ball.z = 0;
      s.ball.owner = null;
      s.ball.lastTouch = 0;
      for (let i = 0; i < 60; i++) {
        s.particles.push({
          x: PITCH.x + PITCH.width - 120 + world.state.random.next() * 220 - 110,
          y: CENTER.y - 120 + world.state.random.next() * 160,
          vx: (world.state.random.next() - 0.5) * 160,
          vy: -40 - world.state.random.next() * 120,
          life: 1.6, age: world.state.random.next() * 0.7,
          color: ['#f5b942', '#19b5a6', '#ffffff'][i % 3],
          size: 3 + world.state.random.next() * 4,
        });
      }
    });
    return 'GOAL! Voss buries it and the harbour end erupts!';
  }
  if (name === 'end') {
    // Full time, 3–2, the derby is won. The result screen with scorers and stats.
    placeMatch(world, (s) => {
      s.phase = PHASE_FULLTIME;
      s.half = 2;
      s.clock = 90;
      s.score = [3, 2];
      s.scorers = [
        { name: 'L. Voss', num: 9, team: 0, minute: 12 },
        { name: 'N. Duarte', num: 11, team: 1, minute: 51 },
        { name: 'L. Voss', num: 9, team: 0, minute: 67 },
        { name: 'C. Iversen', num: 10, team: 1, minute: 74 },
        { name: 'R. Solano', num: 8, team: 0, minute: 88 },
      ];
      s.stats.shots = [14, 9];
      s.stats.onTarget = [7, 4];
      s.stats.passes = [121, 98];
      s.stats.passesDone = [104, 79];
      s.stats.possession = [288, 252];
      s.stats.corners = [5, 4];
      s.stats.saves = [2, 4];
      s.crowd = 0.5;
      for (let t = 0; t < 2; t++) {
        for (const p of s.teams[t].players) { p.x = p.homeX; p.y = p.homeY; }
      }
      s.ball.x = CENTER.x; s.ball.y = CENTER.y;
      s.ball.owner = null;
    });
    return 'Full time: Harbor Lights 3 · 2 Rustport Rovers. The harbour lights stay on a little longer.';
  }
  // start: the title screen over the pitch at kickoff, teams in formation, 0–0, 00:00.
  world.toTitle();
  return 'Under the lights at the harbour ground.';
}
