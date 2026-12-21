// shots.js — deterministic staging for screenshots.
//
// Opening the game with ?shot=room (or keypad, dials, escaped) sets a
// fixed mid-game state, freezes the clock and the rain, paints one frame
// and raises window.__shotReady, so a headless browser can photograph the
// game exactly as a player would meet it. Without the parameter this file
// does nothing at all.

export const SHOT_NAMES = ['room', 'keypad', 'dials', 'escaped'];

// The frozen instant every staged frame is painted at: rain mid-streak,
// lantern mid-flicker, timer mid-escape.
export const SHOT_NOW = 197000;
export const SHOT_ELAPSED_MS = 197000; // 03:17 on the top bar

function stageMidGame(state) {
  state.screen = 'room';
  state.rugLifted = true;
  state.drawerOpen = true;
  state.clockWound = true;
  state.paintingTilted = true;
  state.inventory = ['brassKey', 'note', 'crank'];
  state.dials = [7, 4, 0];
  state.moves = 14;
  state.message =
    'The clock holds at 7:42 and the chalk points at the shelf. ' +
    'Three dials on the chest, four bright spines, one locked door.';
}

export function applyShot(state, name) {
  if (!SHOT_NAMES.includes(name)) return false;
  stageMidGame(state);
  if (name === 'keypad') {
    state.chestOpen = true;
    state.inventory = ['brassKey', 'note', 'crank', 'ironKey'];
    state.dials = [7, 4, 2];
    state.overlay = 'keypad';
    state.keypadEntry = '82';
    state.moves = 21;
    state.message = 'Bright spines, left to right: 8, 2, 5, 9. Two digits in.';
  } else if (name === 'dials') {
    state.overlay = 'dials';
    state.moves = 17;
    state.message = 'Seven, four, and one more turn. The clock already told you.';
  } else if (name === 'escaped') {
    state.chestOpen = true;
    state.keypadDone = true;
    state.escaped = true;
    state.screen = 'won';
    state.inventory = ['brassKey', 'note', 'crank', 'ironKey'];
    state.dials = [7, 4, 2];
    state.moves = 26;
    state.hintsUsed = 1;
    state.finishedInMs = 277000; // 04:37
    state.message = 'The iron key turns like it was oiled yesterday. Dawn, rain-washed and waiting.';
  }
  return true;
}

export function requestedShot() {
  const params = new URLSearchParams(window.location.search);
  const name = params.get('shot');
  return SHOT_NAMES.includes(name) ? name : null;
}
