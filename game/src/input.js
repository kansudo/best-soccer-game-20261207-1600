// Keyboard and pointer input, read once a frame. Movement keys are held state; every other
// action is an edge that the loop takes and clears, so one press is one pass, one shot, one
// tackle. The pointer is reported in the game's logical 1280x720 coordinates.
export const ACTION_CONFIRM = 1;
export const ACTION_PASS = 2;
export const ACTION_SHOOT = 4;
export const ACTION_TACKLE = 8;
export const ACTION_SWITCH = 16;
export const ACTION_PAUSE = 32;
export const ACTION_MUTE = 128;
export const ACTION_RESTART = 256;
export const ACTION_DIFF1 = 512;
export const ACTION_DIFF2 = 1024;
export const ACTION_DIFF3 = 2048;

const KEY_ACTIONS = {
  Space: ACTION_SHOOT,
  KeyJ: ACTION_SHOOT,
  KeyX: ACTION_PASS,
  KeyK: ACTION_PASS,
  KeyC: ACTION_TACKLE,
  KeyL: ACTION_TACKLE,
  KeyQ: ACTION_SWITCH,
  Tab: ACTION_SWITCH,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  Enter: ACTION_CONFIRM,
  NumpadEnter: ACTION_CONFIRM,
  KeyM: ACTION_MUTE,
  KeyR: ACTION_RESTART,
  Digit1: ACTION_DIFF1,
  Digit2: ACTION_DIFF2,
  Digit3: ACTION_DIFF3,
};

export function createInput(canvas) {
  const held = new Set();
  let queued = 0;
  let mouse = { x: 640, y: 360 };
  let pendingClick = null;
  let scale = { x: 1, y: 1, ox: 0, oy: 0 };

  function updateScale() {
    const rect = canvas.getBoundingClientRect();
    scale = {
      x: 1280 / Math.max(1, rect.width),
      y: 720 / Math.max(1, rect.height),
      ox: rect.left,
      oy: rect.top,
    };
  }

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Tab' || e.code === 'Space') e.preventDefault();
    if (!e.repeat) {
      const action = KEY_ACTIONS[e.code];
      if (action) queued |= action;
    }
    held.add(e.code);
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => held.clear());
  canvas.addEventListener('pointermove', (e) => {
    updateScale();
    mouse.x = (e.clientX - scale.ox) * scale.x;
    mouse.y = (e.clientY - scale.oy) * scale.y;
  });
  canvas.addEventListener('pointerdown', (e) => {
    updateScale();
    mouse.x = (e.clientX - scale.ox) * scale.x;
    mouse.y = (e.clientY - scale.oy) * scale.y;
    pendingClick = { x: mouse.x, y: mouse.y };
  });

  /** The held movement direction, normalised, in logical pitch coordinates. */
  function direction() {
    let x = 0;
    let y = 0;
    if (held.has('ArrowLeft') || held.has('KeyA')) x -= 1;
    if (held.has('ArrowRight') || held.has('KeyD')) x += 1;
    if (held.has('ArrowUp') || held.has('KeyW')) y -= 1;
    if (held.has('ArrowDown') || held.has('KeyS')) y += 1;
    const len = Math.hypot(x, y);
    if (len === 0) return { x: 0, y: 0 };
    return { x: x / len, y: y / len };
  }

  return {
    direction,
    sprinting() { return held.has('ShiftLeft') || held.has('ShiftRight'); },
    mouse() { return mouse; },
    takeActions() {
      // Keyboard edges only. A mouse click is never a confirm on its own: the click
      // branches in main.js decide what a click means, so clicking a difficulty button
      // cannot also kick off, and clicking "Title screen" cannot restart the match.
      const actions = queued;
      queued = 0;
      return actions;
    },
    /** The last click's logical position, once — for aiming shots and menu buttons. */
    consumeClick() {
      const c = pendingClick;
      pendingClick = null;
      return c;
    },
    /** One raw key press this frame (for menu shortcuts), cleared on read. */
    isDown(code) { return held.has(code); },
  };
}
