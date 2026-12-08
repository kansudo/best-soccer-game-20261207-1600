// Every tuning number, colour and team in one place. The playfield is a fixed 1280x720
// logical area; the renderer scales it to the window, so no rule below depends on the screen
// size. Floodlit evening derby at a small harbour ground: deep teal night, warm amber
// floodlight, striped mowing — one bold look, everything else quiet and legible.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** A half lasts this long in real seconds; the match clock maps it to 45:00. */
export const HALF_SECONDS = 90;

/** The pitch rectangle and the two goal mouths (centred on the pitch's middle line). */
export const PITCH = { x: 48, y: 72, width: 1184, height: 616 };
export const GOAL = { depth: 26, mouth: 150, crossbar: 30 };
export const BALL_R = 9;
export const PLAYER_R = 13;

/** Movement and ball tuning. */
export const TUNE = {
  playerAccel: 1500,
  playerMaxSpeed: 235,
  sprintMaxSpeed: 305,
  sprintDrain: 22,
  staminaRegen: 9,
  tiredBelow: 25,
  tiredSpeed: 0.72,
  ballFriction: 0.55, // per second, exponential
  ballMaxSpeed: 900,
  dribbleOffset: 20,
  passSpeed: 520,
  shootSpeed: 780,
  shootRise: 210,
  tackleLunge: 420,
  tackleCooldown: 0.9,
  tackleWinRadius: 30,
  gkRushRadius: 190,
  shootRange: 430,
  passLead: 0.35,
};

/** Floodlit-night palette. Teal vs red kits must read at a glance, even shrunk. */
export const PALETTE = {
  night: '#0b1d2a',
  nightDeep: '#071420',
  stand: '#12283a',
  pitchA: '#2e7d32',
  pitchB: '#35853a',
  chalk: '#f5f7f0',
  chalkDim: '#cfe0d2',
  line: 'rgba(245,247,240,0.85)',
  harbor: '#19b5a6',
  harborDark: '#0e7c72',
  harborShorts: '#f5f7f0',
  rust: '#d64541',
  rustDark: '#9c2b28',
  rustShorts: '#20242a',
  amber: '#f5b942',
  amberDeep: '#d98a1f',
  ball: '#ffffff',
  shadow: 'rgba(0,0,0,0.35)',
  panel: 'rgba(7,20,32,0.92)',
  panelEdge: '#f5b942',
};

export const FONT_DISPLAY = '"Arial Black", "Helvetica Neue", Arial, sans-serif';
export const FONT_SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** The two original clubs. Numbers and names feed the commentary and the scorers list. */
export const TEAMS = [
  {
    id: 'harbor',
    name: 'Harbor Lights',
    short: 'HAR',
    color: PALETTE.harbor,
    dark: PALETTE.harborDark,
    shorts: PALETTE.harborShorts,
    players: [
      { num: 1, name: 'K. Marlow', role: 'GK' },
      { num: 4, name: 'J. Ferro', role: 'DF' },
      { num: 5, name: 'T. Adeyemi', role: 'DF' },
      { num: 8, name: 'R. Solano', role: 'MF' },
      { num: 9, name: 'L. Voss', role: 'FW' },
    ],
    bench: [
      { num: 14, name: 'D. Kaur', role: 'DF' },
      { num: 17, name: 'P. Nilsen', role: 'FW' },
    ],
  },
  {
    id: 'rust',
    name: 'Rustport Rovers',
    short: 'RUS',
    color: PALETTE.rust,
    dark: PALETTE.rustDark,
    shorts: PALETTE.rustShorts,
    players: [
      { num: 1, name: 'S. Bale', role: 'GK' },
      { num: 3, name: 'H. Quinn', role: 'DF' },
      { num: 6, name: 'O. Brandt', role: 'DF' },
      { num: 10, name: 'C. Iversen', role: 'MF' },
      { num: 11, name: 'N. Duarte', role: 'FW' },
    ],
    bench: [
      { num: 15, name: 'F. Marsh', role: 'DF' },
      { num: 18, name: 'A. Cole', role: 'FW' },
    ],
  },
];

/** Difficulty only moves the AI and the keeper: the player's own touch never changes. */
export const DIFFICULTY = {
  amateur: { label: 'Amateur', aiSpeed: 0.82, aiReact: 0.55, aiShotError: 90, gkSave: 0.45, blurb: 'A gentle first derby. The Rovers press late and shoot wide.' },
  pro: { label: 'Pro', aiSpeed: 0.95, aiReact: 0.8, aiShotError: 55, gkSave: 0.62, blurb: 'The real test. Quick pressing, clever passes, a keeper who reads you.' },
  legend: { label: 'Legend', aiSpeed: 1.05, aiReact: 1, aiShotError: 30, gkSave: 0.75, blurb: 'No mercy. The Rovers hunt in pairs and finish their chances.' },
};
export const DIFFICULTY_ORDER = ['amateur', 'pro', 'legend'];
