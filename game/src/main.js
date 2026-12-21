// main.js — boot, the render loop, and every click and key.
//
// The room is one canvas picture (room.js) over one state (puzzles.js);
// this file is the wire between the player's hands and that state. Clicks
// answer at once: a hover glow and label before the click, a sound and a
// narration line after it. The hint button only starts to glow once the
// room has stalled, and even then it waits to be asked.

import {
  createState,
  clickHotspot,
  clickInventoryItem,
  pressKeypad,
  turnDial,
  tryChest,
  nextHint,
  isStalled,
} from './puzzles.js';
import {
  VIEW_W,
  VIEW_H,
  HOTSPOTS,
  TOP_BUTTONS,
  INVENTORY_SLOTS,
  SLOT_GEOMETRY,
  drawScene,
} from './room.js';
import { drawOverlay, overlayButtons } from './overlays.js';
import { playSound, unlockAudio } from './audio.js';
import { applyShot, requestedShot, SHOT_NOW, SHOT_ELAPSED_MS } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let state = createState(performance.now());
const shot = requestedShot();
const shotMode = shot !== null && applyShot(state, shot);

const pointer = { x: -100, y: -100 };

function inside(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function hoveredHotspot() {
  if (state.screen !== 'room' || state.overlay) return null;
  const spot = HOTSPOTS.find((h) => inside(pointer.x, pointer.y, h));
  return spot ? spot.id : null;
}

function hoveredButton() {
  const buttons = [...overlayButtons(state), ...TOP_BUTTONS];
  const hit = buttons.find((b) => inside(pointer.x, pointer.y, b));
  return hit ? hit.id : null;
}

function restart(now) {
  state = createState(now);
  state.screen = 'room';
  state.message =
    'The lamp is lit, the rain is up, and the door is locked from the wrong side. ' +
    'Click anything that looks like it keeps a secret.';
}

function begin(now) {
  state.screen = 'room';
  state.startedAt = now;
  state.lastProgressAt = now;
}

function pressOverlayButton(id, now) {
  if (id === 'begin') {
    begin(now);
    return 'chime';
  }
  if (id === 'again') {
    restart(now);
    return 'click';
  }
  if (id === 'close') {
    state.overlay = null;
    return 'click';
  }
  if (id === 'open-chest') return tryChest(state, now);
  if (id.startsWith('key:')) return pressKeypad(state, id.slice(4), now);
  if (id.startsWith('dial:')) {
    const [, index, direction] = id.split(':');
    return turnDial(state, Number(index), Number(direction));
  }
  return 'click';
}

function handleClick(x, y, now) {
  unlockAudio();
  // Overlay buttons first: a close-up owns the screen while it is open.
  const overlayHit = overlayButtons(state).find((b) => inside(x, y, b));
  if (overlayHit) {
    playSound(pressOverlayButton(overlayHit.id, now));
    return;
  }
  if (state.overlay || state.screen === 'title') return;

  const topHit = TOP_BUTTONS.find((b) => inside(x, y, b));
  if (topHit) {
    if (topHit.id === 'hint') playSound(nextHint(state));
    if (topHit.id === 'restart') {
      restart(now);
      playSound('click');
    }
    return;
  }

  // Inventory slots: look at what you are carrying.
  for (let i = 0; i < INVENTORY_SLOTS.length; i += 1) {
    const slot = {
      x: SLOT_GEOMETRY.x + i * (SLOT_GEOMETRY.w + SLOT_GEOMETRY.gap),
      y: SLOT_GEOMETRY.y,
      w: SLOT_GEOMETRY.w,
      h: SLOT_GEOMETRY.h,
    };
    if (inside(x, y, slot)) {
      const id = INVENTORY_SLOTS[i];
      if (state.inventory.includes(id)) playSound(clickInventoryItem(state, id));
      else {
        state.message = 'An empty pocket, shaped like whatever you have not found yet.';
        playSound('click');
      }
      return;
    }
  }

  if (state.screen !== 'room') return;
  const spot = HOTSPOTS.find((h) => inside(x, y, h));
  if (spot) {
    playSound(clickHotspot(state, spot.id, now));
  } else {
    state.message = 'Nothing there but shadow and good intentions.';
    playSound('click');
  }
}

function handleKey(event, now) {
  const key = event.key;
  if (state.screen === 'title') {
    if (key === 'Enter' || key === ' ') {
      unlockAudio();
      begin(now);
      playSound('chime');
    }
    return;
  }
  if (key === 'Escape' && state.overlay) {
    state.overlay = null;
    playSound('click');
    return;
  }
  if (key === 'h' || key === 'H') {
    unlockAudio();
    playSound(nextHint(state));
    return;
  }
  if (key === 'r' || key === 'R') {
    restart(now);
    playSound('click');
    return;
  }
  if (state.overlay === 'keypad') {
    if (/^[0-9]$/.test(key)) playSound(pressKeypad(state, key, now));
    else if (key === 'Enter') playSound(pressKeypad(state, 'enter', now));
    else if (key === 'Backspace') playSound(pressKeypad(state, 'clear', now));
  }
}

function toGameCoords(event) {
  const box = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - box.left) / box.width) * VIEW_W,
    y: ((event.clientY - box.top) / box.height) * VIEW_H,
  };
}

canvas.addEventListener('pointermove', (event) => {
  const p = toGameCoords(event);
  pointer.x = p.x;
  pointer.y = p.y;
  const active = hoveredHotspot() || hoveredButton();
  canvas.style.cursor = active ? 'pointer' : 'default';
});

canvas.addEventListener('pointerdown', (event) => {
  const p = toGameCoords(event);
  pointer.x = p.x;
  pointer.y = p.y;
  handleClick(p.x, p.y, performance.now());
});

canvas.addEventListener('pointerleave', () => {
  pointer.x = -100;
  pointer.y = -100;
});

window.addEventListener('keydown', (event) => {
  if (event.key === 'Backspace') event.preventDefault();
  handleKey(event, performance.now());
});

function paint(now) {
  const view = {
    now: shotMode ? SHOT_NOW : now,
    elapsedMs: shotMode ? SHOT_ELAPSED_MS : now - state.startedAt,
    hoverId: shotMode ? null : hoveredHotspot(),
    hoverButton: shotMode ? null : hoveredButton(),
    stalled: shotMode ? false : isStalled(state, now),
  };
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawScene(ctx, state, view);
  drawOverlay(ctx, state, view);
}

if (shotMode) {
  // One frozen frame for the camera, then tell the photographer it is ready.
  paint(SHOT_NOW);
  window.__shotReady = true;
} else {
  const frame = (now) => {
    paint(now);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
