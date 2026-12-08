// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The
// game moves between title, countdown, play, goal, half time and full time; pause is an
// overlay that freezes the world. Events from the world become commentary, sound and
// announcements here, never inside the simulation.
//
// ?seed=N fixes the random pattern. ?shot=start|play|goal|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady.
import { STEP, FIELD, DIFFICULTY_ORDER, TEAMS } from './config.js';
import { createRandom } from './random.js';
import { createWorld, PHASE_TITLE, PHASE_COUNTDOWN, PHASE_PLAY, PHASE_GOAL, PHASE_HALFTIME, PHASE_FULLTIME } from './world.js';
import { ACTION_CONFIRM, ACTION_SHOOT, ACTION_PAUSE, ACTION_MUTE, ACTION_RESTART, ACTION_DIFF1, ACTION_DIFF2, ACTION_DIFF3, createInput } from './input.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { createCommentary } from './commentary.js';
import { stageShot } from './shots.js';
import {
  drawScoreboard, drawTicker, drawHints, drawTitle, drawCountdown, drawGoalBanner,
  drawHalftime, drawFulltime, drawPaused, titleLayout, fulltimeLayout,
} from './ui.js';

const BEST_KEY = 'harbor-lights-fc-last-derby';
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const world = createWorld(random);
const renderer = createRenderer(canvas);
const audio = createAudio();
const commentary = createCommentary(random);
const input = createInput(canvas);
// Play-test hook (read-only inspection from the console or a test driver).
window.__harbor = { world, input, commentary };

let difficulty = 'pro';
let paused = false;
let muted = false;
let bestLine = readBest();

function readBest() {
  try { return window.localStorage.getItem(BEST_KEY) || ''; } catch { return ''; }
}
function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, value); } catch { /* storage can be off */ }
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function announce(message) {
  status.textContent = message;
}

function halfLabel() {
  const { state } = world;
  if (state.phase === PHASE_COUNTDOWN) return 'KICK OFF';
  return state.half === 1 ? '1ST HALF' : '2ND HALF';
}

function handleEvents(events) {
  const { state } = world;
  for (const e of events) {
    if (e.type === 'goal') {
      audio.cheer(true);
      audio.whistle(1);
      commentary.goal(e.scorer, e.team === 0 ? 'Harbor Lights' : 'Rustport Rovers');
      announce(`Goal! ${e.scorer}. Harbor Lights ${e.score[0]}, Rustport Rovers ${e.score[1]}.`);
    } else if (e.type === 'save') {
      audio.groan();
      commentary.save(e.keeper);
    } else if (e.type === 'nearMiss') {
      audio.groan();
      commentary.nearMiss(e.shooter);
    } else if (e.type === 'shot' || e.type === 'pass') {
      audio.kick(e.type === 'shot' ? 0.8 : 0.4);
    } else if (e.type === 'tackle') {
      audio.tackle();
    } else if (e.type === 'steal') {
      audio.kick(0.5);
    } else if (e.type === 'bounce') {
      audio.bounce();
    } else if (e.type === 'whistle') {
      audio.whistle(1);
    } else if (e.type === 'kickoff') {
      commentary.kickoff(e.team === 0 ? 'Harbor Lights' : 'Rustport Rovers');
    } else if (e.type === 'corner') {
      commentary.corner(e.team === 0 ? 'Harbor Lights' : 'Rustport Rovers');
    } else if (e.type === 'sub') {
      commentary.sub(e.on, e.off, e.team === 0 ? 'Harbor Lights' : 'Rustport Rovers');
    } else if (e.type === 'halftime') {
      audio.whistle(2);
      commentary.halfTime(state.score[0], state.score[1]);
      announce(`Half time. Harbor Lights ${state.score[0]}, Rustport Rovers ${state.score[1]}.`);
    } else if (e.type === 'fulltime') {
      audio.longWhistle();
      audio.cheer(state.score[0] > state.score[1]);
      commentary.fullTime(state.score[0], state.score[1]);
      const line = `Last derby: ${state.score[0]}–${state.score[1]} vs Rustport Rovers (${difficulty})`;
      saveBest(line);
      bestLine = line;
      announce(`Full time. Harbor Lights ${state.score[0]}, Rustport Rovers ${state.score[1]}.`);
    } else if (e.type === 'flavor') {
      commentary.flavor();
    }
  }
}

function startMatch() {
  audio.unlock();
  audio.click();
  paused = false;
  // A stray click from the title screen must not become a shot at kickoff.
  input.consumeClick();
  world.resetMatch(difficulty);
  announce(`Kick off. Harbor Lights versus Rustport Rovers, ${difficulty} difficulty.`);
}

function inRect(p, r) {
  return p && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

function runShot(name) {
  const line = stageShot(name, world);
  commentary.push(line);
  let painted = 0;
  function paint() {
    drawFrame(performance.now());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function drawFrame(now) {
  const { state } = world;
  const ctx = canvas.getContext('2d');
  renderer.draw(state, now);
  const phase = state.phase;
  if (phase === PHASE_TITLE) {
    drawTitle(ctx, difficulty, bestLine);
  } else if (phase === PHASE_COUNTDOWN) {
    drawScoreboard(ctx, state, world.clockText(), halfLabel());
    drawCountdown(ctx, state.countdown, TEAMS[state.kickoffTeam].name);
  } else if (phase === PHASE_PLAY || phase === PHASE_GOAL) {
    drawScoreboard(ctx, state, world.clockText(), halfLabel());
    drawTicker(ctx, commentary.feed);
    drawHints(ctx, muted);
    if (phase === PHASE_GOAL && state.goalScorer) {
      drawGoalBanner(ctx, state.goalScorer, state.score);
    }
  } else if (phase === PHASE_HALFTIME) {
    drawScoreboard(ctx, state, world.clockText(), 'HALF TIME');
    drawHalftime(ctx, state);
  } else if (phase === PHASE_FULLTIME) {
    drawFulltime(ctx, state);
  }
  if (paused) drawPaused(ctx);
}

function runGame() {
  world.toTitle();
  announce('Harbor Lights FC. Pick a difficulty and kick off.');
  let accumulator = 0;
  let last = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    const { state } = world;

    if (actions & ACTION_MUTE) {
      muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }

    if (state.phase === PHASE_TITLE) {
      if (actions & ACTION_DIFF1) difficulty = 'amateur';
      if (actions & ACTION_DIFF2) difficulty = 'pro';
      if (actions & ACTION_DIFF3) difficulty = 'legend';
      const click = input.consumeClick();
      if (click) {
        const layout = titleLayout();
        for (const b of layout.difficulty) {
          if (inRect(click, b)) difficulty = b.id.split(':')[1];
        }
        if (inRect(click, layout.start)) startMatch();
      }
      if ((actions & ACTION_CONFIRM) || (actions & ACTION_SHOOT)) startMatch();
      accumulator = 0;
    } else if (state.phase === PHASE_FULLTIME) {
      const click = input.consumeClick();
      if (click) {
        const layout = fulltimeLayout();
        if (inRect(click, layout.again)) startMatch();
        if (inRect(click, layout.title)) { world.toTitle(); announce('Title screen.'); }
      }
      if (actions & ACTION_CONFIRM) startMatch();
      if (actions & ACTION_RESTART) startMatch();
      accumulator = 0;
    } else if (state.phase === PHASE_HALFTIME) {
      if (actions & ACTION_CONFIRM) world.startSecondHalf();
      // The world ticks the half-time timer down on its own.
      while (accumulator >= STEP) {
        const events = world.step(STEP, input, 0);
        handleEvents(events);
        accumulator -= STEP;
      }
    } else {
      // Countdown, play and goal: pause and restart live here.
      if (actions & ACTION_PAUSE) {
        paused = !paused;
        announce(paused ? 'Paused.' : 'Playing.');
      }
      if (actions & ACTION_RESTART) {
        startMatch();
      }
      if (!paused) {
        // Edge actions (pass, shoot, tackle) fire on the first sub-step only.
        let first = true;
        while (accumulator >= STEP) {
          const events = world.step(STEP, input, first ? actions : 0);
          first = false;
          handleEvents(events);
          accumulator -= STEP;
          if (world.state.phase === PHASE_TITLE || world.state.phase === PHASE_FULLTIME) break;
        }
      } else {
        accumulator = 0;
      }
    }
    drawFrame(now);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && world.state.phase === PHASE_PLAY) {
      paused = true;
      announce('Paused.');
    }
  });

  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
