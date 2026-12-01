// Keyboard and pointer input for EMBERFALL. WASD / arrows move, E gathers the nearest
// resource, C opens the craft menu, Space (or a click) attacks, P pauses. Held keys give a
// steering direction; one-shot presses are queued as bit flags and taken once by the loop,
// so a press between two frames is never lost and never counted twice. Clicks also carry
// the world position they landed on, so a click near a resource gathers it.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_INTERACT = 4;
export const ACTION_CRAFT = 8;
export const ACTION_ATTACK = 16;
export const ACTION_EAT = 32;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const INTERACT = new Set(['KeyE']);
const CRAFT = new Set(['KeyC']);
const ATTACK = new Set(['Space']);
const EAT = new Set(['KeyQ']);

export function createInput(target) {
  let up = false;
  let down = false;
  let left = false;
  let right = false;
  let actions = 0;
  let clickX = 0;
  let clickY = 0;
  let hasClick = false;

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (INTERACT.has(event.code)) {
      if (!event.repeat) actions |= ACTION_INTERACT;
    } else if (CRAFT.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CRAFT;
    } else if (ATTACK.has(event.code)) {
      // Space both starts the game from the title screen and swings once playing;
      // the loop only acts on CONFIRM on the title / game-over screens.
      if (!event.repeat) actions |= ACTION_ATTACK | ACTION_CONFIRM;
    } else if (EAT.has(event.code)) {
      if (!event.repeat) actions |= ACTION_EAT;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    up = false;
    down = false;
    left = false;
    right = false;
  });
  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    clickX = event.clientX - rect.left;
    clickY = event.clientY - rect.top;
    hasClick = true;
    actions |= ACTION_CONFIRM | ACTION_ATTACK;
  });

  return {
    /** Normalised steering direction from the held movement keys. */
    direction() {
      const x = (right ? 1 : 0) - (left ? 1 : 0);
      const y = (down ? 1 : 0) - (up ? 1 : 0);
      if (x === 0 && y === 0) return { x: 0, y: 0 };
      const len = Math.hypot(x, y);
      return { x: x / len, y: y / len };
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The last click's position in canvas CSS pixels, if any since the last take. */
    takeClick() {
      if (!hasClick) return null;
      hasClick = false;
      return { x: clickX, y: clickY };
    },
  };
}
