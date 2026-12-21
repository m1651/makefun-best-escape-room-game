// room.js — drawing the keeper's room, one frame, everything in it.
//
// The whole game is a single canvas picture: bookshelf, rain window,
// painting, stopped clock, desk, sea chest, rug and the twice-locked door,
// with a narration line and an inventory bar beneath. This file owns the
// geometry (hotspot rectangles the input code hit-tests) and every brush
// stroke; puzzles.js owns what any of it means.

import { BOOKS, ITEM_INFO, formatClockTime } from './puzzles.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;

const TOP_H = 58;
const ROOM_BOTTOM = 632;
const MESSAGE_BOTTOM = 692;

// Clickable regions, most specific first: the keypad sits on the door, so
// it is tested before the door itself.
export const HOTSPOTS = [
  { id: 'keypad', label: 'Door keypad', x: 1092, y: 238, w: 84, h: 128 },
  { id: 'door', label: 'Locked door', x: 972, y: 92, w: 222, h: 520 },
  { id: 'shelf', label: 'Bookshelf', x: 36, y: 104, w: 272, h: 300 },
  { id: 'chest', label: 'Sea chest', x: 56, y: 452, w: 276, h: 158 },
  { id: 'window', label: 'Rain window', x: 352, y: 92, w: 212, h: 272 },
  { id: 'painting', label: 'Painting', x: 596, y: 92, w: 232, h: 196 },
  { id: 'clock', label: 'Wall clock', x: 818, y: 100, w: 130, h: 196 },
  { id: 'lantern', label: 'Lantern', x: 612, y: 356, w: 64, h: 84 },
  { id: 'desk', label: 'Desk drawer', x: 596, y: 428, w: 296, h: 182 },
  { id: 'rug', label: 'Rug', x: 372, y: 532, w: 404, h: 92 },
];

export const TOP_BUTTONS = [
  { id: 'hint', label: 'HINT (H)', x: 1052, y: 11, w: 104, h: 36 },
  { id: 'restart', label: 'RESTART (R)', x: 1166, y: 11, w: 104, h: 36 },
];

const INK = '#e9dfc8';
const BRASS = '#c9a227';
const AMBER = '#ffb84d';

function rect(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// A little engraved brass nameplate, the way museums and lighthouses label
// things. These keep every lock and clue readable at a glance.
function nameplate(ctx, cx, y, text) {
  ctx.font = 'bold 16px Georgia, serif';
  const w = ctx.measureText(text).width + 22;
  roundRectPath(ctx, cx - w / 2, y, w, 26, 5);
  ctx.fillStyle = 'rgba(24, 18, 8, 0.88)';
  ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#f3d98b';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, y + 14);
}

function seeded(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// ---- the room shell --------------------------------------------------------

function drawWallsAndFloor(ctx, state) {
  const wall = ctx.createLinearGradient(0, TOP_H, 0, 470);
  wall.addColorStop(0, '#22304f');
  wall.addColorStop(0.75, '#1a2742');
  wall.addColorStop(1, '#16203a');
  rect(ctx, 0, TOP_H, VIEW_W, 412, wall);
  // Wallpaper stripes, barely there, and a wainscot rail.
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let x = 24; x < VIEW_W; x += 48) ctx.fillRect(x, TOP_H, 14, 412);
  rect(ctx, 0, 396, VIEW_W, 74, '#14273a');
  rect(ctx, 0, 392, VIEW_W, 7, '#0e1a2c');
  ctx.strokeStyle = 'rgba(120,160,190,0.16)';
  ctx.lineWidth = 2;
  for (let x = 40; x < VIEW_W; x += 128) ctx.strokeRect(x, 408, 96, 50);

  // Floorboards running away from the viewer.
  const floor = ctx.createLinearGradient(0, 470, 0, ROOM_BOTTOM);
  floor.addColorStop(0, '#3d2a18');
  floor.addColorStop(1, '#5a3f22');
  rect(ctx, 0, 470, VIEW_W, ROOM_BOTTOM - 470, floor);
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 10; i += 1) {
    const topX = 90 + i * 112;
    const botX = -160 + i * 162;
    ctx.beginPath();
    ctx.moveTo(topX, 470);
    ctx.lineTo(botX, ROOM_BOTTOM);
    ctx.stroke();
  }
  for (const y of [498, 534, 578]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW_W, y);
    ctx.stroke();
  }
  rect(ctx, 0, 462, VIEW_W, 9, '#0d1526'); // skirting shadow

  if (!state.lampLit) rect(ctx, 0, TOP_H, VIEW_W, ROOM_BOTTOM - TOP_H, 'rgba(4,6,16,0.42)');
}

// ---- furniture, left to right ----------------------------------------------

function drawBookshelf(ctx) {
  const x = 36;
  const y = 104;
  rect(ctx, x, y, 272, 300, '#2c1d10');
  rect(ctx, x + 10, y + 10, 252, 280, '#1d130a');
  // Two shelves: logbooks above, the bright-spined row below at eye level.
  for (const shelfY of [238, 372]) rect(ctx, x + 8, shelfY, 256, 12, '#3d2812');
  let bx = x + 22;
  for (let i = 0; i < 11; i += 1) {
    const w = 17 + seeded(i + 40) * 8;
    const h = 92 + seeded(i + 80) * 18;
    rect(ctx, bx, 238 - h, w, h, ['#4c4438', '#5a4a38', '#3e4a44', '#584838'][i % 4]);
    rect(ctx, bx + 3, 238 - h + 12, w - 6, 3, 'rgba(233,223,200,0.35)');
    bx += w + 3;
  }
  // The clue row: grey logbooks and four bright spines with gilt digits.
  bx = x + 20;
  for (const book of BOOKS) {
    const w = 23;
    const h = book.digit ? 128 : 112 + seeded(bx) * 10;
    rect(ctx, bx, 372 - h, w, h, book.color);
    rect(ctx, bx, 372 - h, 4, h, 'rgba(255,255,255,0.13)');
    rect(ctx, bx + 3, 372 - h + 10, w - 6, 3, 'rgba(243,217,139,0.55)');
    rect(ctx, bx + 3, 372 - 18, w - 6, 3, 'rgba(243,217,139,0.55)');
    if (book.digit) {
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold 24px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(book.digit, bx + w / 2, 372 - h / 2);
    }
    bx += w + 2.5;
  }
  nameplate(ctx, x + 136, y + 308, 'BOOKSHELF');
}

function drawChest(ctx, state) {
  const x = 56;
  const y = 452;
  // Body and domed lid, iron bands, and the three dials on the hasp.
  rect(ctx, x, y + 34, 276, 106, '#4a2f16');
  ctx.beginPath();
  ctx.moveTo(x, y + 40);
  ctx.quadraticCurveTo(x + 138, y - 26, x + 276, y + 40);
  ctx.closePath();
  ctx.fillStyle = state.chestOpen ? '#33200e' : '#5a3a1a';
  ctx.fill();
  if (state.chestOpen) {
    ctx.beginPath();
    ctx.ellipse(x + 138, y + 38, 118, 20, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#120b04';
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 2;
  for (const off of [30, 66, 102]) {
    ctx.beginPath();
    ctx.moveTo(x, y + off + 8);
    ctx.lineTo(x + 276, y + off + 8);
    ctx.stroke();
  }
  for (const bandX of [x + 34, x + 138, x + 242]) {
    rect(ctx, bandX - 8, y + 6, 16, 134, '#23262e');
    ctx.fillStyle = '#9aa3b2';
    for (const rivetY of [y + 22, y + 76, y + 126]) {
      ctx.beginPath();
      ctx.arc(bandX, rivetY, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (state.chestOpen) {
    ctx.fillStyle = '#d8c9a3';
    ctx.font = 'italic 17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('empty \u2014 cedar smell', x + 138, y + 44);
  }
  if (!state.chestOpen) {
    // The dial lock itself, big enough to read across the room.
    roundRectPath(ctx, x + 78, y + 52, 120, 58, 8);
    ctx.fillStyle = '#191d26';
    ctx.fill();
    ctx.strokeStyle = BRASS;
    ctx.lineWidth = 2;
    ctx.stroke();
    state.dials.forEach((digit, i) => {
      const cx = x + 104 + i * 34;
      ctx.beginPath();
      ctx.arc(cx, y + 81, 15, 0, Math.PI * 2);
      ctx.fillStyle = '#e9dfc8';
      ctx.fill();
      ctx.strokeStyle = '#6b5a1e';
      ctx.stroke();
      ctx.fillStyle = '#1c1608';
      ctx.font = 'bold 20px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(digit), cx, y + 82);
    });
  }
  nameplate(ctx, x + 138, y + 146, state.chestOpen ? 'SEA CHEST · OPEN' : 'SEA CHEST · 3-DIAL LOCK');
}

function drawWindow(ctx, now) {
  const x = 352;
  const y = 92;
  const w = 212;
  const h = 272;
  rect(ctx, x - 10, y - 10, w + 20, h + 20, '#241708');
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, '#0b1e33');
  sky.addColorStop(0.62, '#123a4a');
  sky.addColorStop(1, '#0d2c33');
  rect(ctx, x, y, w, h, sky);
  // Moon and its halo, top left pane.
  const halo = ctx.createRadialGradient(x + 52, y + 52, 4, x + 52, y + 52, 66);
  halo.addColorStop(0, 'rgba(220,235,255,0.55)');
  halo.addColorStop(1, 'rgba(220,235,255,0)');
  rect(ctx, x, y, w, h, halo);
  ctx.beginPath();
  ctx.arc(x + 52, y + 52, 21, 0, Math.PI * 2);
  ctx.fillStyle = '#e6eef7';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 62, y + 46, 17, 0, Math.PI * 2);
  ctx.fillStyle = '#10283f';
  ctx.fill();
  // The lamp beam sweeping the rocks, and a black sea below.
  ctx.beginPath();
  ctx.moveTo(x + w, y + 96);
  ctx.lineTo(x + 30, y + 196);
  ctx.lineTo(x + 96, y + 216);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,214,130,0.13)';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y + 216);
  for (let i = 0; i <= 8; i += 1) {
    ctx.lineTo(x + (w / 8) * i, y + 216 + Math.sin(i * 1.7 + now / 700) * 5);
  }
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fillStyle = '#081a24';
  ctx.fill();
  ctx.strokeStyle = 'rgba(160,210,220,0.35)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 7; i += 1) {
    const wy = y + 228 + i * 6;
    const wx = x + 14 + seeded(i * 9 + Math.floor(now / 900)) * 150;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.lineTo(wx + 26, wy);
    ctx.stroke();
  }
  // Rain streaks sliding down the glass.
  ctx.strokeStyle = 'rgba(190,220,240,0.5)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 42; i += 1) {
    const rx = x + 6 + seeded(i * 3 + 1) * (w - 12);
    const speed = 60 + seeded(i * 5 + 2) * 90;
    const ry = y + ((seeded(i * 7 + 3) * h + (now / 1000) * speed) % h);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 3, ry + 13);
    ctx.stroke();
  }
  // Mullions.
  rect(ctx, x + w / 2 - 4, y, 8, h, '#241708');
  rect(ctx, x, y + h / 2 - 4, w, 8, '#241708');
  rect(ctx, x - 16, y + h + 8, w + 32, 12, '#2c1d10');
}

function drawPainting(ctx, state) {
  const x = 596;
  const y = 92;
  const w = 232;
  const h = 188;
  if (state.paintingTilted) {
    // The painting swings crooked and the chalk the keeper left on the
    // plaster beneath it shows in full: the clue, in plain sight.
    const px = x + 8;
    const py = y + h + 40;
    roundRectPath(ctx, px, py, 284, 96, 8);
    ctx.fillStyle = 'rgba(38,48,76,0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(242,236,217,0.45)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([7, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#f2ecd9';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 27px Georgia, serif';
    ctx.fillText('bright spines,', px + 154, py + 25);
    ctx.fillText('left to right', px + 154, py + 55);
    ctx.font = 'italic 17px Georgia, serif';
    ctx.fillStyle = '#cfd8c2';
    ctx.fillText('the door remembers the shelf', px + 154, py + 81);
  }
  ctx.save();
  if (state.paintingTilted) {
    ctx.translate(x + 8, y + 4);
    ctx.rotate(-0.1);
    ctx.translate(-x - 8, -y - 4);
  }
  rect(ctx, x, y, w, h, '#6e5410');
  rect(ctx, x + 8, y + 8, w - 16, h - 16, '#8a6d1c');
  const art = ctx.createLinearGradient(0, y, 0, y + h);
  art.addColorStop(0, '#274b63');
  art.addColorStop(0.58, '#17384a');
  art.addColorStop(1, '#0d2733');
  rect(ctx, x + 16, y + 16, w - 32, h - 32, art);
  // A painted lighthouse on painted rocks, beam out to sea.
  const lx = x + 138;
  ctx.beginPath();
  ctx.moveTo(lx, y + 52);
  ctx.lineTo(x + 30, y + 96);
  ctx.lineTo(x + 52, y + 118);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,220,150,0.35)';
  ctx.fill();
  for (let i = 0; i < 4; i += 1) {
    rect(ctx, lx - 13 + i, y + 58 + i * 24, 26 - i * 2, 24, i % 2 ? '#c33d31' : '#e9dfc8');
  }
  rect(ctx, lx - 10, y + 40, 20, 18, '#ffd98a');
  ctx.beginPath();
  ctx.moveTo(lx - 14, y + 40);
  ctx.lineTo(lx, y + 26);
  ctx.lineTo(lx + 14, y + 40);
  ctx.closePath();
  ctx.fillStyle = '#1c2434';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 16, y + h - 16);
  ctx.lineTo(x + 92, y + 140);
  ctx.lineTo(x + 168, y + 152);
  ctx.lineTo(x + w - 16, y + h - 16);
  ctx.closePath();
  ctx.fillStyle = '#101c26';
  ctx.fill();
  ctx.restore();
  nameplate(ctx, x + w / 2, y + h + 8, state.paintingTilted ? 'PAINTING · CHALK BEHIND' : 'PAINTING');
}

function drawClock(ctx, state) {
  const cx = 884;
  const cy = 172;
  const r = 56;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 9, 0, Math.PI * 2);
  ctx.fillStyle = '#2c1d10';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#e9dfc8';
  ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 3;
  ctx.stroke();
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    const big = i % 3 === 0;
    ctx.strokeStyle = '#2a2114';
    ctx.lineWidth = big ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.sin(a) * (r - (big ? 16 : 11)), cy - Math.cos(a) * (r - (big ? 16 : 11)));
    ctx.lineTo(cx + Math.sin(a) * (r - 5), cy - Math.cos(a) * (r - 5));
    ctx.stroke();
  }
  ctx.fillStyle = '#2a2114';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('12', cx, cy - r + 26);
  ctx.fillText('6', cx, cy + r - 25);
  ctx.fillText('3', cx + r - 24, cy);
  ctx.fillText('9', cx - r + 24, cy);
  if (state.clockWound) {
    // Hands held at 7:42, the minute the lamp died.
    const hourA = ((7 + 42 / 60) / 12) * Math.PI * 2;
    const minA = (42 / 60) * Math.PI * 2;
    ctx.strokeStyle = '#17110a';
    ctx.lineCap = 'round';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.sin(hourA) * 32, cy - Math.cos(hourA) * 32);
    ctx.stroke();
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.sin(minA) * 47, cy - Math.cos(minA) * 47);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#8e2434';
    ctx.fill();
  } else {
    // Stopped: hands drooped, winding square empty at the centre.
    ctx.strokeStyle = 'rgba(23,17,10,0.55)';
    ctx.lineCap = 'round';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - 14, cy + 30);
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + 10, cy + 42);
    ctx.stroke();
    rect(ctx, cx - 7, cy - 7, 14, 14, '#17110a');
    rect(ctx, cx - 3.5, cy - 3.5, 7, 7, '#e9dfc8');
  }
  // Pendulum case below the dial.
  rect(ctx, cx - 26, cy + r + 6, 52, 44, '#2c1d10');
  rect(ctx, cx - 18, cy + r + 12, 36, 32, '#141d33');
  ctx.beginPath();
  ctx.arc(cx, cy + r + 34, 9, 0, Math.PI * 2);
  ctx.fillStyle = BRASS;
  ctx.fill();
  nameplate(ctx, cx, cy + r + 56, state.clockWound ? 'CLOCK · 7:42' : 'CLOCK · STOPPED');
}

function drawDeskAndLantern(ctx, state, now) {
  const x = 596;
  const y = 428;
  // Lantern first, so its glow can wash the desk.
  const lx = 644;
  const ly = 396;
  if (state.lampLit) {
    const flicker = 1 + Math.sin(now / 130) * 0.03 + Math.sin(now / 47) * 0.02;
    const glow = ctx.createRadialGradient(lx, ly, 8, lx, ly, 330 * flicker);
    glow.addColorStop(0, 'rgba(255,186,92,0.34)');
    glow.addColorStop(0.5, 'rgba(255,160,70,0.12)');
    glow.addColorStop(1, 'rgba(255,160,70,0)');
    rect(ctx, lx - 340, ly - 340, 680, 680, glow);
  }
  rect(ctx, x, y, 296, 18, '#4a2f16');
  rect(ctx, x + 8, y + 18, 280, 132, '#3a2410');
  rect(ctx, x + 8, y + 150, 22, 32, '#2c1d10');
  rect(ctx, x + 266, y + 150, 22, 32, '#2c1d10');
  // Drawer front; open means pulled toward the viewer and hollow.
  if (state.drawerOpen) {
    rect(ctx, x + 52, y + 34, 192, 84, '#1d130a');
    rect(ctx, x + 40, y + 96, 216, 40, '#54381a');
    rect(ctx, x + 40, y + 96, 216, 8, '#6b4a22');
    ctx.fillStyle = '#d8c9a3';
    ctx.font = 'italic 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('note and crank taken', x + 148, y + 68);
  } else {
    rect(ctx, x + 52, y + 34, 192, 84, '#54381a');
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 64, y + 44, 168, 64);
  }
  // The little brass lock and pull; open, it rides the pulled drawer front.
  const lockY = state.drawerOpen ? y + 116 : y + 76;
  ctx.beginPath();
  ctx.arc(x + 148, lockY, 13, 0, Math.PI * 2);
  ctx.fillStyle = state.drawerOpen ? '#7a6414' : BRASS;
  ctx.fill();
  ctx.strokeStyle = '#5a4a0e';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + 148, lockY - 4, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#17110a';
  ctx.fill();
  rect(ctx, x + 146, lockY - 4, 4, 9, '#17110a');
  // Logbook and mug on the desktop, for company.
  rect(ctx, x + 196, y - 12, 74, 12, '#274b63');
  rect(ctx, x + 200, y - 16, 66, 5, '#e9dfc8');
  ctx.beginPath();
  ctx.arc(x + 112, y - 8, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#8e2434';
  ctx.fill();
  // The lantern itself.
  rect(ctx, lx - 17, ly + 26, 34, 8, '#23262e');
  rect(ctx, lx - 13, ly - 16, 26, 42, state.lampLit ? '#ffd98a' : '#3a4356');
  ctx.strokeStyle = '#23262e';
  ctx.lineWidth = 3;
  ctx.strokeRect(lx - 13, ly - 16, 26, 42);
  ctx.beginPath();
  ctx.moveTo(lx - 13, ly - 16);
  ctx.lineTo(lx, ly - 34);
  ctx.lineTo(lx + 13, ly - 16);
  ctx.stroke();
  if (state.lampLit) {
    ctx.beginPath();
    ctx.ellipse(lx, ly + 6, 6, 13 + Math.sin(now / 90) * 2, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#fff3c4';
    ctx.fill();
  }
  nameplate(ctx, x + 148, y + 176, state.drawerOpen ? 'DESK · DRAWER OPEN' : 'DESK · LOCKED DRAWER');
}

function drawRug(ctx, state) {
  const cx = 574;
  const cy = 580;
  ctx.beginPath();
  ctx.moveTo(cx - 202, cy + 44);
  ctx.lineTo(cx - 168, cy - 46);
  ctx.lineTo(cx + 168, cy - 46);
  ctx.lineTo(cx + 202, cy + 44);
  ctx.closePath();
  ctx.fillStyle = '#5e2233';
  ctx.fill();
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 176, cy + 34);
  ctx.lineTo(cx - 148, cy - 36);
  ctx.lineTo(cx + 148, cy - 36);
  ctx.lineTo(cx + 176, cy + 34);
  ctx.closePath();
  ctx.strokeStyle = 'rgba(233,223,200,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Woven diamonds.
  ctx.fillStyle = 'rgba(255,184,77,0.5)';
  for (let i = -2; i <= 2; i += 1) {
    const dx = cx + i * 66;
    ctx.beginPath();
    ctx.moveTo(dx, cy - 18);
    ctx.lineTo(dx + 18, cy);
    ctx.lineTo(dx, cy + 18);
    ctx.lineTo(dx - 18, cy);
    ctx.closePath();
    ctx.fill();
  }
  if (state.rugLifted) {
    // The corner folded back, pale floor where the key lay.
    ctx.beginPath();
    ctx.moveTo(cx + 202, cy + 44);
    ctx.lineTo(cx + 128, cy + 44);
    ctx.lineTo(cx + 168, cy - 46);
    ctx.closePath();
    ctx.fillStyle = '#7a5a34';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + 128, cy + 44);
    ctx.lineTo(cx + 168, cy - 46);
    ctx.lineTo(cx + 118, cy - 6);
    ctx.closePath();
    ctx.fillStyle = '#8e3448';
    ctx.fill();
  } else {
    // One corner curls, and something glints beneath it.
    ctx.beginPath();
    ctx.moveTo(cx + 202, cy + 44);
    ctx.lineTo(cx + 158, cy + 44);
    ctx.lineTo(cx + 186, cy + 8);
    ctx.closePath();
    ctx.fillStyle = '#8e3448';
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(cx + 182, cy + 38, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDoor(ctx, state) {
  const x = 972;
  const y = 92;
  const w = 222;
  const h = 520;
  rect(ctx, x - 14, y - 14, w + 28, h + 14, '#241708');
  if (state.escaped) {
    // Dawn through the open door, the door itself swung wide.
    const dawn = ctx.createLinearGradient(0, y, 0, y + h);
    dawn.addColorStop(0, '#f7c873');
    dawn.addColorStop(0.55, '#e88f4d');
    dawn.addColorStop(1, '#7a4a3a');
    rect(ctx, x, y, w, h, dawn);
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 330, 52, 0, Math.PI * 2);
    ctx.fillStyle = '#fff0c0';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x + 60, y + 400);
    ctx.lineTo(x + 150, y + 430);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fillStyle = '#3a2c33';
    ctx.fill();
    ctx.save();
    ctx.translate(x + w, y);
    ctx.transform(0.32, 0.06, 0, 1, 0, 0);
    rect(ctx, -w, 0, w, h, '#2e4a3a');
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.strokeRect(-w + 22, 30, w - 44, 190);
    ctx.strokeRect(-w + 22, 260, w - 44, 220);
    ctx.restore();
    nameplate(ctx, x + w / 2, y + h - 42, 'THE DOOR · OPEN');
    return;
  }
  rect(ctx, x, y, w, h, '#2e4a3a');
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 3;
  for (const px of [x + 74, x + 148]) {
    ctx.beginPath();
    ctx.moveTo(px, y);
    ctx.lineTo(px, y + h);
    ctx.stroke();
  }
  ctx.strokeRect(x + 20, y + 26, w - 40, 168);
  ctx.strokeRect(x + 20, y + 386, w - 40, 108);
  // A small round window, dark glass, rain outside it too.
  ctx.beginPath();
  ctx.arc(x + 66, y + 76, 30, 0, Math.PI * 2);
  ctx.fillStyle = '#0d2733';
  ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(190,220,240,0.55)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 6; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + 48 + i * 8, y + 56 + (i % 3) * 9);
    ctx.lineTo(x + 45 + i * 8, y + 72 + (i % 3) * 9);
    ctx.stroke();
  }
  // Keypad: plate, display, twelve little keys, and its tell-tale light.
  const kx = 1092;
  const ky = 238;
  roundRectPath(ctx, kx, ky, 84, 128, 9);
  ctx.fillStyle = '#191d26';
  ctx.fill();
  ctx.strokeStyle = '#4a5468';
  ctx.lineWidth = 2;
  ctx.stroke();
  rect(ctx, kx + 10, ky + 10, 64, 24, state.keypadDone ? '#1d4a2a' : '#0c1420');
  ctx.fillStyle = state.keypadDone ? '#8fe6a8' : '#7fd4e6';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.keypadDone ? 'OPEN' : '· · · ·', kx + 42, ky + 23);
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      const bx = kx + 12 + col * 22;
      const by = ky + 44 + row * 19;
      roundRectPath(ctx, bx, by, 17, 14, 3);
      ctx.fillStyle = '#39445c';
      ctx.fill();
      ctx.fillStyle = '#e9dfc8';
      ctx.font = 'bold 10px Georgia, serif';
      const miniKeys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
      ctx.fillText(miniKeys[row * 3 + col], bx + 8.5, by + 7.5);
    }
  }
  ctx.beginPath();
  ctx.arc(kx + 42, ky - 12, 7, 0, Math.PI * 2);
  ctx.fillStyle = state.keypadDone ? '#57d977' : '#e64545';
  ctx.fill();
  ctx.strokeStyle = '#0c0f16';
  ctx.stroke();
  // Iron lock plate and handle, below the keypad.
  roundRectPath(ctx, kx + 8, ky + 150, 68, 92, 8);
  ctx.fillStyle = '#23262e';
  ctx.fill();
  ctx.strokeStyle = '#565e6e';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(kx + 42, ky + 182, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#0c0f16';
  ctx.fill();
  rect(ctx, kx + 38, ky + 182, 8, 20, '#0c0f16');
  ctx.beginPath();
  ctx.arc(kx + 42, ky + 222, 14, 0, Math.PI * 2);
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 5;
  ctx.stroke();
  nameplate(ctx, x + 62, y + 208, 'DOOR');
  nameplate(ctx, kx + 42, ky + 132, 'KEYPAD');
  nameplate(ctx, kx + 42, ky + 248, 'IRON LOCK');
}

// ---- item icons, shared by the inventory bar and overlays ------------------

export function drawItemIcon(ctx, id, cx, cy, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  if (id === 'brassKey' || id === 'ironKey') {
    const metal = id === 'brassKey' ? '#e3b93c' : '#aab4c4';
    const edge = id === 'brassKey' ? '#7a6414' : '#4a5468';
    ctx.strokeStyle = metal;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(-16, 0, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-16, 0, 16.5, 0, Math.PI * 2);
    ctx.stroke();
    rect(ctx, -4, -3.5, 38, 7, metal);
    rect(ctx, 24, 3, 7, 12, metal);
    rect(ctx, 12, 3, 6, 9, metal);
  } else if (id === 'note') {
    ctx.rotate(-0.06);
    rect(ctx, -20, -26, 40, 52, '#e9dfc8');
    ctx.strokeStyle = '#a08c5a';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-20, -26, 40, 52);
    ctx.strokeStyle = 'rgba(60,48,28,0.75)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-13, -14 + i * 9);
      ctx.lineTo(13 - (i === 4 ? 12 : 0), -14 + i * 9);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(20, 26);
    ctx.lineTo(8, 26);
    ctx.lineTo(20, 14);
    ctx.closePath();
    ctx.fillStyle = '#cbbd97';
    ctx.fill();
  } else if (id === 'crank') {
    ctx.strokeStyle = '#8a94a6';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-22, 14);
    ctx.lineTo(6, 14);
    ctx.lineTo(6, -12);
    ctx.stroke();
    rect(ctx, 0, -20, 34, 13, '#6e4a22');
    ctx.strokeStyle = '#3a2410';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(0, -20, 34, 13);
    rect(ctx, -28, 8, 12, 12, '#39445c');
  }
  ctx.restore();
}

// ---- bars: title strip, narration, inventory -------------------------------

function drawTopBar(ctx, state, view) {
  rect(ctx, 0, 0, VIEW_W, TOP_H, '#0d1424');
  rect(ctx, 0, TOP_H - 3, VIEW_W, 3, BRASS);
  ctx.fillStyle = INK;
  ctx.font = 'bold 25px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('THE LANTERN KEEPER\u2019S ROOM', 22, TOP_H / 2 + 1);
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillStyle = '#9fb2cc';
  ctx.fillText('an escape room', 452, TOP_H / 2 + 2);

  ctx.textAlign = 'right';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillStyle = INK;
  const elapsed = state.finishedInMs ?? view.elapsedMs;
  ctx.fillText(`TIME ${formatClockTime(elapsed)}`, 900, TOP_H / 2 + 1);
  ctx.fillText(`MOVES ${state.moves}`, 1036, TOP_H / 2 + 1);

  for (const button of TOP_BUTTONS) {
    const stalled = button.id === 'hint' && view.stalled;
    const pulse = stalled ? 0.5 + Math.sin(view.now / 260) * 0.5 : 0;
    roundRectPath(ctx, button.x, button.y, button.w, button.h, 7);
    ctx.fillStyle = stalled ? `rgba(255,184,77,${0.25 + pulse * 0.45})` : '#1c2942';
    ctx.fill();
    ctx.strokeStyle = stalled ? AMBER : '#4a5a7a';
    ctx.lineWidth = stalled ? 2.6 : 1.6;
    ctx.stroke();
    ctx.fillStyle = stalled ? '#ffe9a8' : INK;
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(button.label, button.x + button.w / 2, button.y + button.h / 2 + 1);
  }
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 2);
}

function drawMessageLine(ctx, state) {
  rect(ctx, 0, ROOM_BOTTOM, VIEW_W, MESSAGE_BOTTOM - ROOM_BOTTOM, '#111a2e');
  rect(ctx, 0, ROOM_BOTTOM, VIEW_W, 2, 'rgba(201,162,39,0.55)');
  ctx.fillStyle = '#f0e6cc';
  ctx.font = 'italic 21px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const lines = wrapText(ctx, state.message, VIEW_W - 64);
  lines.forEach((line, i) => {
    ctx.fillText(line, 32, ROOM_BOTTOM + 19 + i * 25);
  });
}

export const INVENTORY_SLOTS = ['brassKey', 'note', 'crank', 'ironKey'];
export const SLOT_GEOMETRY = { x: 268, y: 700, w: 150, h: 92, gap: 18 };

function drawInventoryBar(ctx, state, view) {
  rect(ctx, 0, MESSAGE_BOTTOM, VIEW_W, VIEW_H - MESSAGE_BOTTOM, '#0d1424');
  rect(ctx, 0, MESSAGE_BOTTOM, VIEW_W, 3, BRASS);
  ctx.fillStyle = '#f3d98b';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('INVENTORY', 30, MESSAGE_BOTTOM + 36);
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillStyle = '#9fb2cc';
  ctx.fillText('what you have found', 30, MESSAGE_BOTTOM + 62);
  ctx.fillText('click an item to look', 30, MESSAGE_BOTTOM + 84);

  INVENTORY_SLOTS.forEach((id, i) => {
    const x = SLOT_GEOMETRY.x + i * (SLOT_GEOMETRY.w + SLOT_GEOMETRY.gap);
    const y = SLOT_GEOMETRY.y;
    const held = state.inventory.includes(id);
    const selected = state.selected === id;
    roundRectPath(ctx, x, y, SLOT_GEOMETRY.w, SLOT_GEOMETRY.h, 10);
    ctx.fillStyle = held ? '#1e2c47' : 'rgba(255,255,255,0.03)';
    ctx.fill();
    ctx.strokeStyle = selected ? AMBER : held ? BRASS : 'rgba(150,165,190,0.35)';
    ctx.lineWidth = selected ? 3 : 1.8;
    if (!held) ctx.setLineDash([6, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
    if (held) {
      drawItemIcon(ctx, id, x + SLOT_GEOMETRY.w / 2, y + 34, 1);
      ctx.fillStyle = INK;
      ctx.font = 'bold 17px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(ITEM_INFO[id].name, x + SLOT_GEOMETRY.w / 2, y + 74);
    } else {
      ctx.fillStyle = 'rgba(159,178,204,0.5)';
      ctx.font = 'italic 16px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('empty', x + SLOT_GEOMETRY.w / 2, y + SLOT_GEOMETRY.h / 2);
    }
  });

  // The locks still between you and the dawn, as a quiet checklist.
  const locks = [
    ['Drawer', state.drawerOpen],
    ['Chest dials', state.chestOpen],
    ['Keypad bolt', state.keypadDone],
    ['Iron lock', state.escaped],
  ];
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillStyle = '#9fb2cc';
  ctx.fillText('LOCKS', 996, MESSAGE_BOTTOM + 24);
  locks.forEach(([label, done], i) => {
    const ly = MESSAGE_BOTTOM + 46 + i * 17;
    ctx.fillStyle = done ? '#57d977' : '#e64545';
    ctx.beginPath();
    ctx.arc(1004, ly - 1, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = done ? '#b9d9c2' : '#c8d2e4';
    ctx.font = '16px Georgia, serif';
    ctx.fillText(done ? `${label} — open` : label, 1018, ly);
  });
  void view;
}

// ---- hover feedback ---------------------------------------------------------

function drawHover(ctx, view) {
  const spot = HOTSPOTS.find((h) => h.id === view.hoverId);
  if (!spot) return;
  roundRectPath(ctx, spot.x - 4, spot.y - 4, spot.w + 8, spot.h + 8, 12);
  ctx.strokeStyle = 'rgba(255,184,77,0.9)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,184,77,0.25)';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.font = 'bold 18px Georgia, serif';
  const w = ctx.measureText(spot.label).width + 26;
  const lx = Math.min(Math.max(spot.x + spot.w / 2 - w / 2, 8), VIEW_W - w - 8);
  const ly = Math.max(spot.y - 44, TOP_H + 6);
  roundRectPath(ctx, lx, ly, w, 32, 8);
  ctx.fillStyle = 'rgba(13,20,36,0.94)';
  ctx.fill();
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(spot.label, lx + w / 2, ly + 17);
}

// ---- the whole frame --------------------------------------------------------

export function drawScene(ctx, state, view) {
  drawWallsAndFloor(ctx, state);
  drawBookshelf(ctx);
  drawWindow(ctx, view.now);
  drawPainting(ctx, state);
  drawClock(ctx, state);
  drawRug(ctx, state);
  drawChest(ctx, state);
  drawDeskAndLantern(ctx, state, view.now);
  drawDoor(ctx, state);
  // A soft vignette: the corners of the room keep their counsel.
  const vignette = ctx.createRadialGradient(640, 380, 340, 640, 380, 860);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(2,4,10,0.5)');
  rect(ctx, 0, TOP_H, VIEW_W, ROOM_BOTTOM - TOP_H, vignette);
  drawHover(ctx, view);
  drawTopBar(ctx, state, view);
  drawMessageLine(ctx, state);
  drawInventoryBar(ctx, state, view);
}
