// puzzles.js — the room's state and every rule of the escape.
//
// The chain, in the order the room teaches it:
//   1. The rug's curled corner hides a brass key.
//   2. The brass key opens the desk drawer: a torn note and a crank handle.
//   3. The crank winds the stopped wall clock; its hands settle at 7:42.
//   4. The chest's three dials take that time: 7 - 4 - 2. Inside, an iron key.
//   5. The painting tilts to chalk: "bright spines, left to right" — the four
//      coloured books on the shelf carry the door keypad's code, 8 2 5 9.
//   6. Keypad first (the bolt), then the iron key (the lock). Out.
//
// This file knows nothing about pixels. room.js draws what the state says,
// main.js feeds it clicks and keys, and every function here answers with a
// message for the narration line and a sound name for audio.js to play.

export const CHEST_CODE = [7, 4, 2];
export const KEYPAD_CODE = '8259';
export const CLOCK_TIME = '7:42';

// The shelf, left to right. Four spines are bright and carry a gilt digit;
// the rest are the grey of a keeper's logbooks. The bright digits, read in
// shelf order, are the keypad code — the clue sits in plain sight.
export const BOOKS = [
  { color: '#5a5148', digit: null },
  { color: '#14707a', digit: '8' },
  { color: '#6b5d4f', digit: null },
  { color: '#4c4438', digit: null },
  { color: '#c98a1b', digit: '2' },
  { color: '#5f564a', digit: null },
  { color: '#8e2434', digit: '5' },
  { color: '#54493c', digit: null },
  { color: '#2c4a8a', digit: '9' },
  { color: '#63584a', digit: null },
];

export const ITEM_INFO = {
  brassKey: { name: 'Brass key', blurb: 'Small, warm, smelling of rug dust.' },
  note: { name: 'Torn note', blurb: 'The keeper\u2019s hand. Click to read it again.' },
  crank: { name: 'Crank handle', blurb: 'It fits something that turns.' },
  ironKey: { name: 'Iron door key', blurb: 'Heavy enough to feel like an answer.' },
};

export function createState(now) {
  return {
    screen: 'title', // 'title' | 'room' | 'won'
    overlay: null, // null | 'keypad' | 'dials' | 'note' | 'painting'
    inventory: [],
    selected: null,
    rugLifted: false,
    drawerOpen: false,
    clockWound: false,
    paintingTilted: false,
    chestOpen: false,
    keypadDone: false,
    escaped: false,
    lampLit: true,
    dials: [0, 0, 0],
    keypadEntry: '',
    message:
      'The lamp is lit, the rain is up, and the door is locked from the wrong side. ' +
      'Click anything that looks like it keeps a secret.',
    moves: 0,
    hintsUsed: 0,
    hintStep: 0,
    startedAt: now,
    finishedInMs: null,
    lastProgressAt: now,
  };
}

export function hasItem(state, id) {
  return state.inventory.includes(id);
}

function giveItem(state, id) {
  if (!hasItem(state, id)) state.inventory.push(id);
}

function progress(state, now) {
  state.lastProgressAt = now;
  state.hintStep = 0;
}

// One click on a room hotspot. Returns the sound to play. `now` is a
// millisecond timestamp so the stall timer for hints stays honest.
export function clickHotspot(state, id, now) {
  state.moves += 1;
  switch (id) {
    case 'rug': return clickRug(state, now);
    case 'desk': return clickDesk(state, now);
    case 'clock': return clickClock(state, now);
    case 'painting': return clickPainting(state, now);
    case 'shelf': return clickShelf(state);
    case 'chest': return clickChest(state);
    case 'door': return clickDoor(state, now);
    case 'keypad': return clickKeypad(state);
    case 'window': return clickWindow(state);
    case 'lantern': return clickLantern(state);
    default:
      state.message = 'Nothing there but shadow and good intentions.';
      return 'click';
  }
}

function clickRug(state, now) {
  if (!state.rugLifted) {
    state.rugLifted = true;
    giveItem(state, 'brassKey');
    state.message =
      'Under the rug\u2019s curled corner: a brass key, kept the way keepers keep things \u2014 ' +
      'where only habit would look. Taken.';
    progress(state, now);
    return 'pickup';
  }
  state.message = 'The rug lies flat now, its one secret spent.';
  return 'click';
}

function clickDesk(state, now) {
  if (state.drawerOpen) {
    state.message = 'The drawer hangs open: ink, string, and the smell of paraffin. Nothing more.';
    return 'click';
  }
  if (!hasItem(state, 'brassKey')) {
    state.message = 'The desk drawer is locked. A small brass lock, a smaller keyhole.';
    return 'rattle';
  }
  state.drawerOpen = true;
  giveItem(state, 'note');
  giveItem(state, 'crank');
  state.message =
    'The brass key turns sweetly. Inside: a torn note and a crank handle. ' +
    'Click the note in your inventory to read it.';
  progress(state, now);
  return 'unlock';
}

function clickClock(state, now) {
  if (state.clockWound) {
    state.message = `The clock ticks again, hands steady at ${CLOCK_TIME} \u2014 the minute the lamp last died.`;
    return 'click';
  }
  if (!hasItem(state, 'crank')) {
    state.message =
      'A wall clock, stopped, its winding square empty. Something that turns belongs here.';
    return 'click';
  }
  state.clockWound = true;
  state.message =
    `The crank bites, the spring complains, and the hands sweep round to ${CLOCK_TIME} ` +
    'and hold. Three numbers, if a lock were listening.';
  progress(state, now);
  return 'chime';
}

function clickPainting(state, now) {
  if (!state.paintingTilted) {
    state.paintingTilted = true;
    progress(state, now);
    state.overlay = 'painting';
    state.message = 'The painting swings on one nail. Behind it, chalk on bare plaster.';
    return 'creak';
  }
  state.overlay = 'painting';
  state.message = 'Chalk, in the keeper\u2019s careful hand.';
  return 'click';
}

function clickShelf(state) {
  state.message = state.paintingTilted
    ? 'Four bright spines among the grey logbooks, each with a gilt digit. Left to right: 8, 2, 5, 9.'
    : 'Logbooks, mostly grey. Four spines are bright, and each wears a gilt digit.';
  return 'click';
}

function clickChest(state) {
  if (state.chestOpen) {
    state.message = 'The chest stands open and empty, smelling of cedar and old rope.';
    return 'click';
  }
  state.overlay = 'dials';
  state.message = 'A sea chest with a three-dial lock. Click a dial\u2019s top or bottom half to turn it.';
  return 'click';
}

function clickKeypad(state) {
  if (state.keypadDone) {
    state.message = 'The keypad glows green. The bolt is drawn; only the iron lock remains.';
    return 'click';
  }
  state.overlay = 'keypad';
  state.message = 'A four-digit keypad guards the door bolt. The room must know the number.';
  return 'click';
}

function clickDoor(state, now) {
  if (state.escaped) return 'click';
  if (!state.keypadDone && !hasItem(state, 'ironKey')) {
    state.message =
      'The door has two keepers: a keypad for the bolt and an iron lock for the key. ' +
      'Both are shut. Click the keypad to try it.';
    return 'rattle';
  }
  if (!state.keypadDone) {
    state.message =
      'The iron key would turn, but the keypad bolt still bars the door. ' +
      'Numbers first, then iron.';
    return 'rattle';
  }
  if (!hasItem(state, 'ironKey')) {
    state.message = 'The bolt is drawn, but the iron lock wants its key. Something heavy, somewhere.';
    return 'rattle';
  }
  state.escaped = true;
  state.screen = 'won';
  state.finishedInMs = now - state.startedAt;
  state.message = 'The iron key turns like it was oiled yesterday. Dawn, rain-washed and waiting.';
  progress(state, now);
  return 'escape';
}

function clickWindow(state) {
  state.message =
    'Rain on glass, the lamp\u2019s beam sweeping the rocks. The sea is doing its one trick, forever.';
  return 'click';
}

function clickLantern(state) {
  state.lampLit = !state.lampLit;
  state.message = state.lampLit
    ? 'The lantern flares up. Shadows step back to the walls where they belong.'
    : 'You pinch the lantern down. The room keeps its secrets a shade darker.';
  return 'click';
}

// ---- the chest dials -------------------------------------------------------

export function turnDial(state, index, direction) {
  if (state.chestOpen) return 'click';
  state.dials[index] = (state.dials[index] + direction + 10) % 10;
  state.moves += 1;
  return 'dial';
}

export function tryChest(state, now) {
  state.moves += 1;
  const right = state.dials.every((d, i) => d === CHEST_CODE[i]);
  if (!right) {
    state.message = `The hasp shudders and holds. ${state.dials.join(' - ')} is not the keeper\u2019s number.`;
    return 'error';
  }
  state.chestOpen = true;
  giveItem(state, 'ironKey');
  state.overlay = null;
  state.message =
    'Seven, four, two \u2014 the hasp springs. Inside, on folded oilcloth: the iron door key. Taken.';
  progress(state, now);
  return 'unlock';
}

// ---- the door keypad -------------------------------------------------------

export function pressKeypad(state, key, now) {
  if (state.keypadDone) return 'click';
  if (key === 'clear') {
    state.keypadEntry = '';
    state.message = 'The keypad clears with a small, patient beep.';
    return 'click';
  }
  if (key === 'enter') {
    state.moves += 1;
    if (state.keypadEntry === KEYPAD_CODE) {
      state.keypadDone = true;
      state.keypadEntry = '';
      state.overlay = null;
      state.message =
        'Eight, two, five, nine. The bolt slides home with a sound like a held breath let go. ' +
        'Now the iron key.';
      progress(state, now);
      return 'unlock';
    }
    state.keypadEntry = '';
    state.message = 'A flat buzz. The bolt stays. The bright spines know better.';
    return 'error';
  }
  if (state.keypadEntry.length >= 4) return 'error';
  state.keypadEntry += key;
  state.moves += 1;
  return 'dial';
}

// ---- inventory -------------------------------------------------------------

export function clickInventoryItem(state, id) {
  state.selected = state.selected === id ? null : id;
  if (id === 'note') {
    state.overlay = 'note';
    state.message = 'The torn note, in the keeper\u2019s hand.';
    return 'click';
  }
  state.message = `${ITEM_INFO[id].name}. ${ITEM_INFO[id].blurb}`;
  return 'click';
}

// ---- hints: quiet until asked, then one step at a time --------------------

// Which lock the player is really facing, in chain order.
export function currentStage(state) {
  if (!state.rugLifted) return 'rug';
  if (!state.drawerOpen) return 'drawer';
  if (!state.clockWound) return 'clock';
  if (!state.chestOpen) return 'chest';
  if (!state.keypadDone) return 'keypad';
  if (!state.escaped) return 'door';
  return 'done';
}

const HINTS = {
  rug: [
    'Keepers hide spare keys where habit looks and strangers don\u2019t: low, and underfoot.',
    'One corner of the rug curls more than the others. Click it.',
    'Click the rug. There is a brass key under its curled corner.',
  ],
  drawer: [
    'A small brass key wants a small brass lock.',
    'The desk drawer\u2019s lock is brass, like your key. Click the desk.',
    'Click the desk drawer; the brass key opens it. Note and crank inside.',
  ],
  clock: [
    'Read the note, then look for what the crank turns.',
    'The stopped clock has an empty winding square. The crank fits it.',
    'Click the wall clock to wind it with the crank. Note the time it settles on.',
  ],
  chest: [
    'The note says the chest opens at the hour the lamp died.',
    'The clock stopped at a time with three digits. The chest has three dials.',
    'Set the chest dials to 7 - 4 - 2, the clock\u2019s time, then press OPEN.',
  ],
  keypad: [
    'The painting is crooked for a reason. Look behind it.',
    'Chalk behind the painting points at the bookshelf\u2019s bright spines.',
    'The four bright book spines read 8, 2, 5, 9 left to right. That is the keypad code.',
  ],
  door: [
    'Bolt drawn, iron lock left. You are carrying the answer.',
    'Click the door itself; the iron key does the rest.',
    'Click the door to turn the iron key and walk out.',
  ],
  done: ['You are already out. The rain applauds.'],
};

export function nextHint(state) {
  const ladder = HINTS[currentStage(state)];
  const hint = ladder[Math.min(state.hintStep, ladder.length - 1)];
  state.hintStep += 1;
  state.hintsUsed += 1;
  state.message = `Hint: ${hint}`;
  return 'hint';
}

// True when the room has stalled long enough that the hint button may glow.
export function isStalled(state, now) {
  return state.screen === 'room' && now - state.lastProgressAt > 45000;
}

export function formatClockTime(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
