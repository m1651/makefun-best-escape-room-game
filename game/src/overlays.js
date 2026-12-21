// overlays.js — close-ups and full screens, drawn over the room.
//
// Clicking a lock steps closer to it: the door keypad, the chest's three
// dials, the torn note and the chalk behind the painting each get a panel
// of their own, big enough to read and to click with confidence. The title
// and escape screens live here too. overlayButtons() hands main.js the
// same rectangles this file draws, so what you see is what you can press.

import { formatClockTime } from './puzzles.js';
import { VIEW_W, VIEW_H, drawItemIcon } from './room.js';

const INK = '#e9dfc8';
const BRASS = '#c9a227';
const AMBER = '#ffb84d';

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function dimRoom(ctx) {
  ctx.fillStyle = 'rgba(5,8,18,0.66)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function panel(ctx, x, y, w, h, fill = '#16213a') {
  roundRectPath(ctx, x + 6, y + 10, w, h, 16);
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fill();
  roundRectPath(ctx, x, y, w, h, 16);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 2.4;
  ctx.stroke();
}

function button(ctx, b, view, { fill = '#22345a', text = INK, font = 'bold 20px Georgia, serif' } = {}) {
  const hovered = view.hoverButton === b.id;
  roundRectPath(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fillStyle = hovered ? '#2f4a7d' : fill;
  ctx.fill();
  ctx.strokeStyle = hovered ? AMBER : '#54678c';
  ctx.lineWidth = hovered ? 2.6 : 1.8;
  ctx.stroke();
  ctx.fillStyle = text;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
}

function heading(ctx, cx, y, text, size = 34) {
  ctx.fillStyle = INK;
  ctx.font = `bold ${size}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, y);
}

function subheading(ctx, cx, y, text) {
  ctx.fillStyle = '#a9bcd8';
  ctx.font = 'italic 19px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, y);
}

// ---- button geometry, shared by drawing and hit-testing --------------------

const KEYPAD_PANEL = { x: 452, y: 118, w: 376, h: 512 };
const DIAL_PANEL = { x: 322, y: 150, w: 636, h: 430 };
const NOTE_PANEL = { x: 352, y: 128, w: 576, h: 500 };
const PAINT_PANEL = { x: 322, y: 128, w: 636, h: 470 };

export function overlayButtons(state) {
  if (state.screen === 'title') {
    return [{ id: 'begin', label: 'STEP INTO THE ROOM', x: 470, y: 566, w: 340, h: 62 }];
  }
  if (state.screen === 'won' && !state.overlay) {
    return [{ id: 'again', label: 'PLAY AGAIN (R)', x: 500, y: 548, w: 280, h: 58 }];
  }
  if (state.overlay === 'keypad') {
    const buttons = [];
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'enter'];
    keys.forEach((key, i) => {
      buttons.push({
        id: `key:${key}`,
        label: key === 'clear' ? 'CLEAR' : key === 'enter' ? 'ENTER' : key,
        x: KEYPAD_PANEL.x + 44 + (i % 3) * 102,
        y: KEYPAD_PANEL.y + 196 + Math.floor(i / 3) * 66,
        w: 86,
        h: 54,
      });
    });
    buttons.push({ id: 'close', label: 'STEP BACK (Esc)', x: KEYPAD_PANEL.x + 88, y: KEYPAD_PANEL.y + 464, w: 200, h: 40 });
    return buttons;
  }
  if (state.overlay === 'dials') {
    const buttons = [];
    for (let i = 0; i < 3; i += 1) {
      const cx = DIAL_PANEL.x + 138 + i * 180;
      buttons.push({ id: `dial:${i}:1`, label: '\u25B2', x: cx - 44, y: DIAL_PANEL.y + 150, w: 88, h: 44 });
      buttons.push({ id: `dial:${i}:-1`, label: '\u25BC', x: cx - 44, y: DIAL_PANEL.y + 302, w: 88, h: 44 });
    }
    buttons.push({ id: 'open-chest', label: 'TRY THE HASP', x: DIAL_PANEL.x + 198, y: DIAL_PANEL.y + 362, w: 240, h: 52 });
    buttons.push({ id: 'close', label: 'STEP BACK (Esc)', x: DIAL_PANEL.x + 452, y: DIAL_PANEL.y + 368, w: 160, h: 40 });
    return buttons;
  }
  if (state.overlay === 'note' || state.overlay === 'painting') {
    const p = state.overlay === 'note' ? NOTE_PANEL : PAINT_PANEL;
    return [{ id: 'close', label: 'STEP BACK (Esc)', x: p.x + p.w / 2 - 100, y: p.y + p.h - 58, w: 200, h: 40 }];
  }
  return [];
}

// ---- the door keypad --------------------------------------------------------

function drawKeypadOverlay(ctx, state, view) {
  dimRoom(ctx);
  const p = KEYPAD_PANEL;
  panel(ctx, p.x, p.y, p.w, p.h, '#141c30');
  heading(ctx, p.x + p.w / 2, p.y + 44, 'DOOR KEYPAD');
  subheading(ctx, p.x + p.w / 2, p.y + 78, 'four digits draw the bolt');
  // Display: typed digits, then hollow dots for what is still missing.
  roundRectPath(ctx, p.x + 58, p.y + 102, p.w - 116, 66, 10);
  ctx.fillStyle = '#0a1220';
  ctx.fill();
  ctx.strokeStyle = '#3d5a72';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = 'bold 44px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 4; i += 1) {
    const cx = p.x + 108 + i * 54;
    const digit = state.keypadEntry[i];
    ctx.fillStyle = digit ? '#8fe6f2' : 'rgba(127,212,230,0.3)';
    ctx.fillText(digit ?? '\u00B7', cx, p.y + 137);
  }
  ctx.beginPath();
  ctx.arc(p.x + p.w - 34, p.y + 36, 9, 0, Math.PI * 2);
  ctx.fillStyle = state.keypadDone ? '#57d977' : '#e64545';
  ctx.fill();
  for (const b of overlayButtons(state)) {
    if (b.id === 'close') button(ctx, b, view, { font: 'bold 16px Georgia, serif' });
    else if (b.id === 'key:enter') button(ctx, b, view, { fill: '#1d4a2a', text: '#b9f2c8' });
    else if (b.id === 'key:clear') button(ctx, b, view, { fill: '#4a2430', text: '#f2c8d2', font: 'bold 17px Georgia, serif' });
    else button(ctx, b, view, { font: 'bold 27px Georgia, serif' });
  }
}

// ---- the chest dials --------------------------------------------------------

function drawDialOverlay(ctx, state, view) {
  dimRoom(ctx);
  const p = DIAL_PANEL;
  panel(ctx, p.x, p.y, p.w, p.h, '#1d150c');
  heading(ctx, p.x + p.w / 2, p.y + 46, 'SEA CHEST \u00B7 THREE DIALS');
  subheading(ctx, p.x + p.w / 2, p.y + 82, 'the keeper set it to a time he could not forget');
  // Iron hasp plate behind the dials.
  roundRectPath(ctx, p.x + 58, p.y + 140, p.w - 116, 216, 14);
  ctx.fillStyle = '#23262e';
  ctx.fill();
  ctx.strokeStyle = '#565e6e';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  state.dials.forEach((digit, i) => {
    const cx = p.x + 138 + i * 180;
    const cy = p.y + 248;
    ctx.beginPath();
    ctx.arc(cx, cy, 52, 0, Math.PI * 2);
    ctx.fillStyle = '#e9dfc8';
    ctx.fill();
    ctx.strokeStyle = BRASS;
    ctx.lineWidth = 4;
    ctx.stroke();
    // Knurling ticks around the rim.
    ctx.strokeStyle = '#8a7a4a';
    ctx.lineWidth = 2.4;
    for (let t = 0; t < 12; t += 1) {
      const a = (t / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.sin(a) * 44, cy - Math.cos(a) * 44);
      ctx.lineTo(cx + Math.sin(a) * 51, cy - Math.cos(a) * 51);
      ctx.stroke();
    }
    ctx.fillStyle = '#1c1608';
    ctx.font = 'bold 56px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(digit), cx, cy + 2);
    ctx.fillStyle = '#a9bcd8';
    ctx.font = 'italic 16px Georgia, serif';
    ctx.fillText(['first', 'second', 'third'][i], cx, cy + 76);
  });
  for (const b of overlayButtons(state)) {
    if (b.id === 'open-chest') button(ctx, b, view, { fill: '#5a4310', text: '#ffe9a8', font: 'bold 21px Georgia, serif' });
    else if (b.id === 'close') button(ctx, b, view, { font: 'bold 15px Georgia, serif' });
    else button(ctx, b, view, { font: 'bold 22px Georgia, serif' });
  }
}

// ---- the torn note ----------------------------------------------------------

const NOTE_LINES = [
  'If the lamp dies on your watch,',
  'do not curse the dark. Count it.',
  '',
  'My chest opens at the hour it died,',
  'then the minute it was relit \u2014',
  'three turns, no more.',
  '',
  'The door is prouder: it wants',
  'what the shelf says, in colour.',
  'Ask the painting. It leans',
  'toward the truth.',
  '',
  '\u2014 E. Vane, keeper',
];

function drawNoteOverlay(ctx, state, view) {
  dimRoom(ctx);
  const p = NOTE_PANEL;
  panel(ctx, p.x, p.y, p.w, p.h, '#e6d9b8');
  ctx.save();
  ctx.translate(p.x + p.w / 2, p.y + 52);
  ctx.rotate(-0.012);
  ctx.fillStyle = '#4a3a1c';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('A TORN NOTE', 0, 0);
  ctx.restore();
  ctx.fillStyle = '#3d2f16';
  ctx.font = '25px Georgia, serif';
  ctx.textAlign = 'center';
  NOTE_LINES.forEach((line, i) => {
    ctx.fillText(line, p.x + p.w / 2, p.y + 104 + i * 31);
  });
  // A wax seal, pressed crooked.
  ctx.beginPath();
  ctx.arc(p.x + p.w - 74, p.y + p.h - 96, 27, 0, Math.PI * 2);
  ctx.fillStyle = '#8e2434';
  ctx.fill();
  ctx.fillStyle = '#f2c8d2';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('V', p.x + p.w - 74, p.y + p.h - 95);
  for (const b of overlayButtons(state)) {
    button(ctx, b, view, { fill: '#4a3a1c', text: '#f0e6cc', font: 'bold 16px Georgia, serif' });
  }
}

// ---- chalk behind the painting ----------------------------------------------

function drawPaintingOverlay(ctx, state, view) {
  dimRoom(ctx);
  const p = PAINT_PANEL;
  panel(ctx, p.x, p.y, p.w, p.h, '#232d47');
  heading(ctx, p.x + p.w / 2, p.y + 48, 'BEHIND THE PAINTING');
  subheading(ctx, p.x + p.w / 2, p.y + 84, 'chalk on bare plaster, in the keeper\u2019s hand');
  ctx.fillStyle = '#f2ecd9';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText('bright spines,', p.x + p.w / 2, p.y + 168);
  ctx.fillText('left to right', p.x + p.w / 2, p.y + 234);
  ctx.font = 'italic 27px Georgia, serif';
  ctx.fillStyle = '#cfd8c2';
  ctx.fillText('the door remembers what the shelf says', p.x + p.w / 2, p.y + 312);
  // A chalk arrow, pointing back toward the bookshelf.
  ctx.strokeStyle = '#f2ecd9';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p.x + p.w / 2 + 90, p.y + 356);
  ctx.lineTo(p.x + p.w / 2 - 90, p.y + 356);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(p.x + p.w / 2 - 90, p.y + 356);
  ctx.lineTo(p.x + p.w / 2 - 62, p.y + 340);
  ctx.moveTo(p.x + p.w / 2 - 90, p.y + 356);
  ctx.lineTo(p.x + p.w / 2 - 62, p.y + 372);
  ctx.stroke();
  for (const b of overlayButtons(state)) {
    button(ctx, b, view, { font: 'bold 16px Georgia, serif' });
  }
}

// ---- title and escape screens -----------------------------------------------

function drawTitleScreen(ctx, state, view) {
  dimRoom(ctx);
  const p = { x: 290, y: 108, w: 700, h: 540 };
  panel(ctx, p.x, p.y, p.w, p.h, 'rgba(18,26,46,0.97)');
  ctx.fillStyle = '#f3d98b';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('A N   E S C A P E   R O O M', p.x + p.w / 2, p.y + 52);
  heading(ctx, p.x + p.w / 2, p.y + 108, 'The Lantern Keeper\u2019s Room', 46);
  ctx.fillStyle = '#c8d2e4';
  ctx.font = '21px Georgia, serif';
  const story = [
    'The relief keeper is late, the rain is up, and someone',
    'has locked you in with the lamp, the logbooks, and',
    'four locks that each remember something.',
    '',
    'One room. A rug, a drawer, a stopped clock, a chest',
    'of dials, a crooked painting, and a door with a',
    'keypad and an iron lock. Everything you need is',
    'already in the room, hiding in plain sight.',
  ];
  story.forEach((line, i) => ctx.fillText(line, p.x + p.w / 2, p.y + 168 + i * 30));
  ctx.fillStyle = '#9fb2cc';
  ctx.font = 'italic 18px Georgia, serif';
  ctx.fillText('Click to examine \u00B7 H for a hint \u00B7 R to restart \u00B7 Esc to step back', p.x + p.w / 2, p.y + 428);
  for (const b of overlayButtons(state)) {
    button(ctx, b, view, { fill: '#5a4310', text: '#ffe9a8', font: 'bold 22px Georgia, serif' });
  }
}

function drawWinScreen(ctx, state, view) {
  const p = { x: 330, y: 150, w: 620, h: 470 };
  panel(ctx, p.x, p.y, p.w, p.h, 'rgba(24,20,14,0.92)');
  ctx.fillStyle = '#f3d98b';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('T H E   D O O R   O P E N S', p.x + p.w / 2, p.y + 48);
  heading(ctx, p.x + p.w / 2, p.y + 104, 'You Escaped!', 54);
  ctx.fillStyle = '#e9dfc8';
  ctx.font = '21px Georgia, serif';
  ctx.fillText('Dawn on the rocks, rain washing the steps,', p.x + p.w / 2, p.y + 156);
  ctx.fillText('and the lamp still burning behind you.', p.x + p.w / 2, p.y + 186);
  // The tools of the escape, laid out like evidence.
  state.inventory.forEach((id, i) => {
    const cx = p.x + p.w / 2 + (i - (state.inventory.length - 1) / 2) * 104;
    drawItemIcon(ctx, id, cx, p.y + 248, 1.15);
  });
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillStyle = INK;
  const time = formatClockTime(state.finishedInMs ?? 0);
  ctx.fillText(`Time ${time}   \u00B7   Moves ${state.moves}   \u00B7   Hints ${state.hintsUsed}`, p.x + p.w / 2, p.y + 316);
  ctx.font = 'italic 18px Georgia, serif';
  ctx.fillStyle = '#a9bcd8';
  const verdict = state.hintsUsed === 0
    ? 'No hints. The keeper would have nodded, once.'
    : state.moves <= 24
      ? 'A tidy escape. The logbook approves.'
      : 'Out is out. The sea keeps no score.';
  ctx.fillText(verdict, p.x + p.w / 2, p.y + 352);
  for (const b of overlayButtons(state)) {
    button(ctx, b, view, { fill: '#5a4310', text: '#ffe9a8', font: 'bold 20px Georgia, serif' });
  }
}

export function drawOverlay(ctx, state, view) {
  if (state.screen === 'title') return drawTitleScreen(ctx, state, view);
  if (state.overlay === 'keypad') return drawKeypadOverlay(ctx, state, view);
  if (state.overlay === 'dials') return drawDialOverlay(ctx, state, view);
  if (state.overlay === 'note') return drawNoteOverlay(ctx, state, view);
  if (state.overlay === 'painting') return drawPaintingOverlay(ctx, state, view);
  if (state.screen === 'won') return drawWinScreen(ctx, state, view);
  return undefined;
}
