// Decoration that shows at a glance what a child does at each stand:
// numbers at the fox, letters at the owl, a maze at the octopus, Connect Four
// at the bear, colours at the chameleon, shapes at the bee, a clock at the
// rooster, carrots and hurdles at the rabbit, music at the frog, memory cards at
// the elephant and two flags at the parrot. Plus some love: fairy lights,
// bunting, lanterns, pots.
//
// Signs, number and letter tiles are drawn once onto one canvas (the atlas), so
// all of them share one material. "1 2 3" and "A B C" are symbols, not
// translated text. All coordinates are in the stand's own space (front = +z).
import * as THREE from 'three';
import { mergeByMaterial } from './merge.js';
import * as squirrelStand from './standDecor/squirrel.js';
import * as beaverStand from './standDecor/beaver.js';
import * as penguinStand from './standDecor/penguin.js';
import * as dogStand from './standDecor/dog.js';

// --- Atlas --------------------------------------------------------------------

const ATLAS_WIDTH = 1024;
// Rows from 2048 on: the frog's and the elephant's signs; at 2304 the parrot's
// tiles on the left and the elephant's memory tiles on the right; at 2560 the
// parrot's sign. Free: the tile row at 2432, (512, 2560) and the row at 2816.
// From 3072 on, each animal with its own file in standDecor/ paints a 512 x 512
// area of its own (AREAS).
const ATLAS_HEIGHT = 4096;
const TILE = 128;
const FONT = (size) => `bold ${size}px "Arial Rounded MT Bold", "Trebuchet MS", Verdana, sans-serif`;

// Tiles with a glyph on a coloured square; the colours are reused for the blocks.
export const TILE_COLORS = {
  1: 0xe74c3c,
  2: 0x3b82f6,
  3: 0x2bb673,
  '+': 0xf39c12,
  '=': 0x9b59b6,
  A: 0xe74c3c,
  B: 0xf4b400,
  C: 0x3b82f6,
};

// Paint colours of the chameleon's stand.
const PAINT_COLORS = [0xe74c3c, 0xffd23f, 0x3b82f6, 0x2bb673, 0xff9f1c, 0x8e5bd0];

const css = (hex) => `#${hex.toString(16).padStart(6, '0')}`;

function roundRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

function glyph(context, text, x, y, size, fill, stroke = 'rgba(50,30,20,0.6)') {
  context.font = FONT(size);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.lineJoin = 'round';
  context.lineWidth = size * 0.12;
  context.strokeStyle = stroke;
  context.strokeText(text, x, y + size * 0.04);
  context.fillStyle = fill;
  context.fillText(text, x, y + size * 0.04);
}

function star(context, x, y, radius, fill) {
  context.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? radius * 0.45 : radius;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    context.lineTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
  }
  context.closePath();
  context.fillStyle = fill;
  context.fill();
}

// Wooden sign board with a light inner field.
function signBoard(context, x, y, inner = '#fff3d6') {
  roundRect(context, x + 4, y + 4, 504, 248, 34);
  context.fillStyle = '#b97a45';
  context.fill();
  roundRect(context, x + 20, y + 20, 472, 216, 24);
  context.fillStyle = inner;
  context.fill();
}

function drawGlyphSign(context, x, y, glyphs) {
  signBoard(context, x, y);
  glyphs.forEach(([text, color], i) => glyph(context, text, x + 116 + i * 140, y + 128, 168, css(color), '#ffffff'));
  star(context, x + 52, y + 56, 16, '#ffc93c');
  star(context, x + 460, y + 200, 16, '#ffc93c');
}

// A little maze in the sea: the octopus starts on the left and finds its way out.
const SIGN_MAZE_WALLS = [
  [[0, 0], [8, 0]], [[0, 3], [8, 3]], [[0, 0], [0, 2]], [[8, 1], [8, 3]],
  [[1, 0], [1, 2]], [[2, 1], [2, 3]], [[3, 0], [3, 2]], [[4, 1], [4, 3]],
  [[5, 0], [5, 2]], [[6, 1], [6, 3]], [[7, 0], [7, 2]],
];

function drawMazeSign(context, x, y) {
  signBoard(context, x, y, '#2e9fd8');
  const cell = 52;
  const left = x + 48;
  const top = y + 50;
  context.strokeStyle = '#fff1cf';
  context.lineWidth = 11;
  context.lineCap = 'round';
  for (const [[x1, y1], [x2, y2]] of SIGN_MAZE_WALLS) {
    context.beginPath();
    context.moveTo(left + x1 * cell, top + y1 * cell);
    context.lineTo(left + x2 * cell, top + y2 * cell);
    context.stroke();
  }
  for (const [cx, cy] of [[1.5, 0.5], [3.5, 2.5], [5.5, 0.5], [6.5, 2.5]]) {
    context.beginPath();
    context.arc(left + cx * cell, top + cy * cell, 9, 0, Math.PI * 2);
    context.fillStyle = '#ffffff';
    context.fill();
  }
  // The little octopus at the start, its mother's heart at the goal.
  context.beginPath();
  context.arc(left - 6, top + 2.5 * cell, 17, 0, Math.PI * 2);
  context.fillStyle = '#b06ad9';
  context.fill();
  context.fillStyle = '#ffffff';
  for (const dx of [-6, 6]) {
    context.beginPath();
    context.arc(left - 6 + dx, top + 2.5 * cell - 3, 4, 0, Math.PI * 2);
    context.fill();
  }
  heart(context, left + 8 * cell + 22, top + 0.5 * cell, 18, '#ff6fa8');
}

function heart(context, x, y, size, fill) {
  context.beginPath();
  context.moveTo(x, y + size * 0.8);
  context.bezierCurveTo(x - size * 1.3, y - size * 0.1, x - size * 0.6, y - size * 1.1, x, y - size * 0.35);
  context.bezierCurveTo(x + size * 0.6, y - size * 1.1, x + size * 1.3, y - size * 0.1, x, y + size * 0.8);
  context.fillStyle = fill;
  context.fill();
}

// Connect Four: red has four in a row at the bottom.
const SIGN_DISCS = ['.......', '..Y....', '.YRY...', 'YRRRRY.'];
const DISC_COLORS = { R: '#e63b3b', Y: '#ffd23f', '.': '#fff3d6' };

function drawConnectFourSign(context, x, y) {
  signBoard(context, x, y);
  roundRect(context, x + 70, y + 36, 372, 184, 20);
  context.fillStyle = '#2f6fd6';
  context.fill();
  SIGN_DISCS.forEach((row, r) => {
    [...row].forEach((disc, c) => {
      context.beginPath();
      context.arc(x + 108 + c * 49.5, y + 66 + r * 41.5, 17, 0, Math.PI * 2);
      context.fillStyle = DISC_COLORS[disc];
      context.fill();
    });
  });
}

function drawTile(context, x, y, text, color) {
  roundRect(context, x + 3, y + 3, TILE - 6, TILE - 6, 18);
  context.fillStyle = css(color);
  context.fill();
  roundRect(context, x + 12, y + 12, TILE - 24, TILE - 24, 12);
  context.strokeStyle = 'rgba(255,255,255,0.45)';
  context.lineWidth = 6;
  context.stroke();
  glyph(context, text, x + TILE / 2, y + TILE / 2, 92, '#ffffff');
}

function drawChalkboard(context, x, y) {
  context.fillStyle = '#2f5a3e';
  context.fillRect(x, y, 256, 128);
  context.fillStyle = 'rgba(255,255,255,0.06)';
  context.fillRect(x + 20, y + 70, 120, 30);
  glyph(context, 'A', x + 52, y + 58, 74, '#fdfdf5', 'rgba(0,0,0,0)');
  glyph(context, 'b', x + 128, y + 58, 74, '#ffe58a', 'rgba(0,0,0,0)');
  glyph(context, 'c', x + 200, y + 58, 74, '#9fe0ff', 'rgba(0,0,0,0)');
  context.strokeStyle = 'rgba(255,255,255,0.7)';
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(x + 28, y + 108);
  context.lineTo(x + 228, y + 108);
  context.stroke();
}

function drawPage(context, x, y, big, small, color) {
  context.fillStyle = '#fffaf0';
  context.fillRect(x, y, TILE, TILE);
  glyph(context, big, x + 44, y + 46, 64, color, 'rgba(0,0,0,0)');
  glyph(context, small, x + 92, y + 54, 46, color, 'rgba(0,0,0,0)');
  context.fillStyle = '#c9bfae';
  for (let i = 0; i < 3; i++) context.fillRect(x + 18, y + 88 + i * 12, 92 - i * 18, 4);
}

// A rainbow over two clouds, with paint splats: the chameleon's colours.
const RAINBOW = ['#e74c3c', '#ff9f1c', '#ffd23f', '#2bb673', '#3b82f6', '#8e5bd0'];

function cloud(context, x, y, size) {
  context.fillStyle = '#ffffff';
  for (const [dx, dy, r] of [[-0.9, 0.15, 0.55], [-0.3, -0.25, 0.75], [0.4, -0.1, 0.65], [0.95, 0.2, 0.5], [0, 0.25, 0.6]]) {
    context.beginPath();
    context.arc(x + dx * size, y + dy * size, r * size, 0, Math.PI * 2);
    context.fill();
  }
}

function splat(context, x, y, radius, fill) {
  context.fillStyle = fill;
  context.beginPath();
  for (let i = 0; i <= 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    const r = radius * (i % 2 ? 0.78 : 1) * (1 + 0.12 * Math.sin(i * 2.7));
    context.lineTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
  }
  context.closePath();
  context.fill();
  for (const [dx, dy, r] of [[1.35, -0.5, 0.16], [-1.25, 0.7, 0.12], [0.6, 1.3, 0.1]]) {
    context.beginPath();
    context.arc(x + dx * radius, y + dy * radius, r * radius, 0, Math.PI * 2);
    context.fill();
  }
}

function drawRainbowSign(context, x, y) {
  signBoard(context, x, y, '#bfe8ff');
  context.save();
  roundRect(context, x + 20, y + 20, 472, 216, 24);
  context.clip();
  const cx = x + 256;
  const cy = y + 236;
  RAINBOW.forEach((color, i) => {
    context.beginPath();
    context.arc(cx, cy, 178 - i * 22, Math.PI, 0);
    context.lineWidth = 23;
    context.strokeStyle = color;
    context.stroke();
  });
  cloud(context, x + 112, y + 212, 34);
  cloud(context, x + 400, y + 212, 34);
  context.restore();
  splat(context, x + 58, y + 62, 17, '#e74c3c');
  splat(context, x + 456, y + 60, 15, '#3b82f6');
  splat(context, x + 256, y + 52, 12, '#ffd23f');
}

function drawShape(context, shape, x, y, size, fill) {
  context.fillStyle = fill;
  context.strokeStyle = '#ffffff';
  context.lineWidth = size * 0.12;
  context.lineJoin = 'round';
  context.beginPath();
  if (shape === 'circle') context.arc(x, y, size * 0.5, 0, Math.PI * 2);
  if (shape === 'triangle') {
    context.moveTo(x, y - size * 0.55);
    context.lineTo(x + size * 0.58, y + size * 0.45);
    context.lineTo(x - size * 0.58, y + size * 0.45);
    context.closePath();
  }
  if (shape === 'square') context.rect(x - size * 0.45, y - size * 0.45, size * 0.9, size * 0.9);
  context.stroke();
  context.fill();
}

const SHAPE_COLORS = { circle: 0xe74c3c, triangle: 0x3b82f6, square: 0x2bb673 };

function hexagon(context, x, y, radius) {
  context.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = Math.PI / 6 + (i * Math.PI) / 3;
    context.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
  }
  context.closePath();
}

// Circle, triangle and square on honeycomb: the bee's shapes.
function drawShapeSign(context, x, y) {
  signBoard(context, x, y, '#ffe9a6');
  context.save();
  roundRect(context, x + 20, y + 20, 472, 216, 24);
  context.clip();
  context.strokeStyle = 'rgba(214,150,20,0.35)';
  context.lineWidth = 5;
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 12; col++) {
      hexagon(context, x + col * 48 + (row % 2) * 24, y + 10 + row * 42, 26);
      context.stroke();
    }
  }
  context.restore();
  ['circle', 'triangle', 'square'].forEach((shape, i) => drawShape(context, shape, x + 116 + i * 140, y + 130, 118, css(SHAPE_COLORS[shape])));
}

// A friendly clock face with coloured numbers; the hands are 3D.
const CLOCK_NUMBER_COLORS = ['#e74c3c', '#f39c12', '#2bb673', '#3b82f6', '#8e5bd0', '#e84393'];

function drawClockFace(context, x, y, size) {
  const cx = x + size / 2;
  const cy = y + size / 2;
  const r = size / 2;
  context.fillStyle = '#3b82c4';
  context.beginPath();
  context.arc(cx, cy, r - 2, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#fffaf0';
  context.beginPath();
  context.arc(cx, cy, r * 0.88, 0, Math.PI * 2);
  context.fill();
  for (let i = 0; i < 60; i++) {
    const angle = (i / 60) * Math.PI * 2;
    const long = i % 5 === 0;
    context.strokeStyle = long ? '#5b4636' : '#b8a993';
    context.lineWidth = long ? size * 0.016 : size * 0.007;
    context.beginPath();
    context.moveTo(cx + Math.sin(angle) * r * 0.84, cy - Math.cos(angle) * r * 0.84);
    context.lineTo(cx + Math.sin(angle) * r * (long ? 0.76 : 0.8), cy - Math.cos(angle) * r * (long ? 0.76 : 0.8));
    context.stroke();
  }
  for (let hour = 1; hour <= 12; hour++) {
    const angle = (hour / 12) * Math.PI * 2;
    glyph(context, String(hour), cx + Math.sin(angle) * r * 0.6, cy - Math.cos(angle) * r * 0.6, size * 0.13, CLOCK_NUMBER_COLORS[hour % 6], 'rgba(0,0,0,0)');
  }
}

function drawSplatTile(context, x, y, color) {
  roundRect(context, x + 3, y + 3, TILE - 6, TILE - 6, 18);
  context.fillStyle = '#fffaf0';
  context.fill();
  splat(context, x + TILE / 2, y + TILE / 2, 34, css(color));
}

function drawShapeTile(context, x, y, shape) {
  roundRect(context, x + 3, y + 3, TILE - 6, TILE - 6, 18);
  context.fillStyle = '#ffe9a6';
  context.fill();
  roundRect(context, x + 12, y + 12, TILE - 24, TILE - 24, 12);
  context.strokeStyle = 'rgba(214,150,20,0.5)';
  context.lineWidth = 6;
  context.stroke();
  drawShape(context, shape, x + TILE / 2, y + TILE / 2 + 2, 70, css(SHAPE_COLORS[shape]));
}

function drawSunTile(context, x, y) {
  roundRect(context, x + 3, y + 3, TILE - 6, TILE - 6, 18);
  context.fillStyle = '#9fd8ff';
  context.fill();
  const cx = x + TILE / 2;
  const cy = y + TILE / 2;
  context.strokeStyle = '#ffb703';
  context.lineWidth = 8;
  context.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    context.beginPath();
    context.moveTo(cx + Math.cos(angle) * 30, cy + Math.sin(angle) * 30);
    context.lineTo(cx + Math.cos(angle) * 46, cy + Math.sin(angle) * 46);
    context.stroke();
  }
  context.fillStyle = '#ffd23f';
  context.beginPath();
  context.arc(cx, cy, 24, 0, Math.PI * 2);
  context.fill();
}

function drawMoonTile(context, x, y) {
  roundRect(context, x + 3, y + 3, TILE - 6, TILE - 6, 18);
  context.fillStyle = '#2c3e78';
  context.fill();
  const cx = x + TILE / 2;
  const cy = y + TILE / 2;
  context.fillStyle = '#fff1b0';
  context.beginPath();
  context.arc(cx - 4, cy, 34, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#2c3e78';
  context.beginPath();
  context.arc(cx + 14, cy - 10, 30, 0, Math.PI * 2);
  context.fill();
  star(context, x + 96, y + 92, 10, '#fff1b0');
  star(context, x + 30, y + 30, 7, '#fff1b0');
}

// --- Rabbit: jump and run ---------------------------------------------------------

function ellipse(context, x, y, rx, ry, rotation, fill) {
  context.beginPath();
  context.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
  context.fillStyle = fill;
  context.fill();
}

// A rabbit in mid-jump, facing right; `size` is about its body length.
function drawJumpingRabbit(context, x, y, size) {
  const fur = '#c98b5e';
  const light = '#f3e2cc';
  const s = size;
  ellipse(context, x - s * 0.42, y + s * 0.18, s * 0.3, s * 0.09, 0.5, fur); // back leg, stretched out
  ellipse(context, x - s * 0.2, y - s * 0.52, s * 0.08, s * 0.3, -0.75, fur); // ears, laid back
  ellipse(context, x - s * 0.08, y - s * 0.5, s * 0.08, s * 0.3, -0.6, fur);
  ellipse(context, x - s * 0.08, y - s * 0.5, s * 0.035, s * 0.2, -0.6, '#f2a7a7');
  ellipse(context, x, y, s * 0.42, s * 0.24, -0.15, fur); // body
  ellipse(context, x + s * 0.06, y + s * 0.08, s * 0.25, s * 0.12, -0.15, light);
  ellipse(context, x + s * 0.36, y + s * 0.18, s * 0.22, s * 0.07, 0.6, fur); // front leg, reaching forward
  ellipse(context, x + s * 0.34, y - s * 0.22, s * 0.2, s * 0.17, -0.2, fur); // head
  ellipse(context, x + s * 0.48, y - s * 0.17, s * 0.08, s * 0.07, 0, light);
  ellipse(context, x + s * 0.4, y - s * 0.27, s * 0.035, s * 0.04, 0, '#2a1d14');
  ellipse(context, x + s * 0.55, y - s * 0.19, s * 0.028, s * 0.022, 0, '#e86a8a');
  ellipse(context, x - s * 0.44, y - s * 0.08, s * 0.1, s * 0.1, 0, '#ffffff'); // tail
}

// A carrot pointing down, with leaves on top.
function drawCarrot(context, x, y, size, rotation = 0) {
  context.save();
  context.translate(x, y);
  context.rotate(rotation);
  const s = size;
  for (const [dx, tilt] of [[-0.1, -0.5], [0, 0], [0.1, 0.5]]) ellipse(context, dx * s, -s * 0.52, s * 0.07, s * 0.2, tilt, '#3fa34d');
  context.beginPath();
  context.moveTo(-s * 0.17, -s * 0.36);
  context.quadraticCurveTo(0, -s * 0.44, s * 0.17, -s * 0.36);
  context.lineTo(s * 0.02, s * 0.5);
  context.quadraticCurveTo(0, s * 0.54, -s * 0.02, s * 0.5);
  context.closePath();
  context.fillStyle = '#f28c28';
  context.fill();
  context.strokeStyle = '#d4691a';
  context.lineWidth = Math.max(2, s * 0.03);
  context.lineCap = 'round';
  for (const [y0, width] of [[-0.15, 0.09], [0.08, 0.07], [0.28, 0.04]]) {
    context.beginPath();
    context.moveTo(-width * s, y0 * s);
    context.lineTo(0, y0 * s + s * 0.02);
    context.stroke();
  }
  context.restore();
}

// A chequered finish flag on a pole, the pole's foot at (x, y).
function drawFinishFlag(context, x, y, size) {
  context.fillStyle = '#6b4a2e';
  context.fillRect(x - size * 0.03, y - size, size * 0.06, size);
  const cell = size * 0.14;
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < 4; column++) {
      context.fillStyle = (row + column) % 2 ? '#2a2a2a' : '#ffffff';
      context.fillRect(x + size * 0.03 + column * cell, y - size + row * cell, cell, cell);
    }
  }
}

// A little hurdle: two posts and a red and white bar.
function drawHurdle(context, x, y, width, height) {
  context.fillStyle = '#8a5a33';
  context.fillRect(x - width / 2, y - height, width * 0.1, height);
  context.fillRect(x + width / 2 - width * 0.1, y - height, width * 0.1, height);
  const stripes = 5;
  for (let i = 0; i < stripes; i++) {
    context.fillStyle = i % 2 ? '#ffffff' : '#e2362b';
    context.fillRect(x - width / 2 + (i * width) / stripes, y - height * 0.85, width / stripes, height * 0.22);
  }
}

// The rabbit's sign: it jumps over a hurdle on a green hill towards the carrots and the finish.
function drawRabbitSign(context, x, y) {
  signBoard(context, x, y, '#cdeeff');
  context.save();
  roundRect(context, x + 20, y + 20, 472, 216, 24);
  context.clip();
  context.fillStyle = '#6cc24f';
  context.beginPath();
  context.moveTo(x, y + 256);
  context.lineTo(x, y + 196);
  context.quadraticCurveTo(x + 150, y + 170, x + 300, y + 200);
  context.quadraticCurveTo(x + 420, y + 222, x + 512, y + 186);
  context.lineTo(x + 512, y + 256);
  context.fill();
  // The jump, as a dotted arc.
  context.setLineDash([10, 12]);
  context.lineWidth = 6;
  context.strokeStyle = 'rgba(255,255,255,0.9)';
  context.beginPath();
  context.moveTo(x + 60, y + 190);
  context.quadraticCurveTo(x + 190, y + 20, x + 320, y + 196);
  context.stroke();
  context.setLineDash([]);
  drawHurdle(context, x + 190, y + 194, 64, 46);
  drawJumpingRabbit(context, x + 196, y + 92, 120);
  drawCarrot(context, x + 360, y + 160, 62, 0.25);
  drawCarrot(context, x + 404, y + 168, 54, -0.2);
  drawFinishFlag(context, x + 450, y + 200, 120);
  context.restore();
  star(context, x + 52, y + 56, 16, '#ffc93c');
}

// --- Frog sign --------------------------------------------------------------------

const FROG_SIGN_COLORS = ['#4fbf4a', '#f5c518', '#3b8beb', '#e8553e'];

function musicNote(context, x, y, size, fill, double = false) {
  context.fillStyle = fill;
  context.strokeStyle = fill;
  context.lineWidth = size * 0.12;
  const heads = double ? [[x, y], [x + size * 0.8, y - size * 0.25]] : [[x, y]];
  for (const [hx, hy] of heads) {
    ellipse(context, hx, hy, size * 0.26, size * 0.19, -0.4, fill);
    context.beginPath();
    context.moveTo(hx + size * 0.22, hy - size * 0.05);
    context.lineTo(hx + size * 0.22, hy - size * 0.95);
    context.stroke();
  }
  context.beginPath();
  if (double) {
    context.lineWidth = size * 0.18;
    context.moveTo(x + size * 0.22, y - size * 0.95);
    context.lineTo(x + size * 1.02, y - size * 1.2);
  } else {
    context.moveTo(x + size * 0.22, y - size * 0.95);
    context.quadraticCurveTo(x + size * 0.6, y - size * 0.7, x + size * 0.5, y - size * 0.35);
  }
  context.stroke();
}

// A little frog seen from the front, sitting at (x, y) = the middle of its bottom.
function drawSignFrog(context, x, y, size, color) {
  ellipse(context, x, y - size * 0.32, size * 0.5, size * 0.34, 0, color);
  ellipse(context, x, y - size * 0.24, size * 0.3, size * 0.2, 0, '#f4f9d8');
  for (const side of [-1, 1]) {
    ellipse(context, x + side * size * 0.24, y - size * 0.66, size * 0.17, size * 0.17, 0, color);
    ellipse(context, x + side * size * 0.24, y - size * 0.67, size * 0.12, size * 0.12, 0, '#ffffff');
    ellipse(context, x + side * size * 0.22, y - size * 0.65, size * 0.065, size * 0.065, 0, '#1d1d1d');
  }
  context.strokeStyle = '#2a3a2a';
  context.lineWidth = size * 0.04;
  context.lineCap = 'round';
  context.beginPath();
  context.moveTo(x - size * 0.2, y - size * 0.42);
  context.quadraticCurveTo(x, y - size * 0.3, x + size * 0.2, y - size * 0.42);
  context.stroke();
}

function drawLilyPad(context, x, y, rx) {
  context.beginPath();
  context.ellipse(x, y, rx, rx * 0.34, 0, -Math.PI * 0.32, Math.PI * 1.45);
  context.lineTo(x, y);
  context.closePath();
  context.fillStyle = '#4fae45';
  context.fill();
  context.lineWidth = 4;
  context.strokeStyle = '#3a8a3a';
  context.stroke();
}

// The frog's sign: little frogs of four colours on lily pads, singing notes.
function drawFrogSign(context, x, y) {
  signBoard(context, x, y, '#d8f1fb');
  context.save();
  roundRect(context, x + 20, y + 20, 472, 216, 24);
  context.clip();
  context.fillStyle = '#7cc8e0';
  context.fillRect(x, y + 168, 512, 88);
  context.strokeStyle = 'rgba(255,255,255,0.6)';
  context.lineWidth = 4;
  for (const [wx, wy] of [[70, 222], [300, 230], [440, 214]]) {
    context.beginPath();
    context.ellipse(x + wx, y + wy, 26, 6, 0, 0, Math.PI * 2);
    context.stroke();
  }
  FROG_SIGN_COLORS.forEach((color, i) => {
    const fx = x + 92 + i * 110;
    drawLilyPad(context, fx, y + 196, 50);
    drawSignFrog(context, fx, y + 196 - (i % 2) * 14, 84, color);
  });
  musicNote(context, x + 120, y + 78, 46, '#e8553e');
  musicNote(context, x + 228, y + 64, 40, '#3b82f6', true);
  musicNote(context, x + 360, y + 84, 46, '#8e5bd0');
  context.restore();
  star(context, x + 52, y + 56, 16, '#ffc93c');
  star(context, x + 460, y + 56, 16, '#ffc93c');
}

function tileBackground(context, x, y, fill) {
  roundRect(context, x + 3, y + 3, TILE - 6, TILE - 6, 18);
  context.fillStyle = fill;
  context.fill();
}

function drawCarrotTile(context, x, y) {
  tileBackground(context, x, y, '#a8dc8a');
  drawCarrot(context, x + TILE / 2, y + TILE / 2 + 6, 96, 0.3);
}

function drawHurdleTile(context, x, y) {
  tileBackground(context, x, y, '#9fd8ff');
  context.fillStyle = '#6cc24f';
  context.fillRect(x + 3, y + 96, TILE - 6, 26);
  context.setLineDash([7, 8]);
  context.lineWidth = 5;
  context.strokeStyle = '#ffffff';
  context.beginPath();
  context.moveTo(x + 20, y + 96);
  context.quadraticCurveTo(x + 64, y + 4, x + 108, y + 96);
  context.stroke();
  context.setLineDash([]);
  drawHurdle(context, x + 64, y + 100, 46, 38);
}

function drawFinishTile(context, x, y) {
  tileBackground(context, x, y, '#ffe9a6');
  drawFinishFlag(context, x + 44, y + 112, 92);
}

// --- Elephant: memory -------------------------------------------------------------

// The memory card motifs: each comes twice on the sign and the counter.
const MEMORY_MOTIFS = ['star', 'heart', 'sun'];

function drawMemoryMotif(context, motif, x, y, size) {
  if (motif === 'star') star(context, x, y, size * 0.42, '#ffc93c');
  if (motif === 'heart') heart(context, x, y + size * 0.05, size * 0.36, '#ff6fa8');
  if (motif === 'sun') {
    context.fillStyle = '#ff9f1c';
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      context.beginPath();
      context.arc(x + Math.cos(angle) * size * 0.3, y + Math.sin(angle) * size * 0.3, size * 0.07, 0, Math.PI * 2);
      context.fill();
    }
    context.beginPath();
    context.arc(x, y, size * 0.2, 0, Math.PI * 2);
    context.fillStyle = '#ffd23f';
    context.fill();
  }
}

// A memory card, face down (blue-grey with a question mark) or face up with its motif.
function drawMemoryCard(context, x, y, width, height, motif = null) {
  roundRect(context, x, y, width, height, width * 0.16);
  context.fillStyle = '#ffffff';
  context.fill();
  const inset = width * 0.08;
  roundRect(context, x + inset, y + inset, width - inset * 2, height - inset * 2, width * 0.1);
  context.fillStyle = motif ? '#fff6d8' : '#7d91b0';
  context.fill();
  if (motif) return drawMemoryMotif(context, motif, x + width / 2, y + height / 2, width);
  glyph(context, '?', x + width / 2, y + height / 2, width * 0.62, '#ffffff', 'rgba(40,50,80,0.45)');
}

// The elephant's sign: the elephant beside a memory board where one pair is found.
function drawElephantSign(context, x, y) {
  signBoard(context, x, y, '#ffe9bf');
  context.font = EMOJI_FONT(150);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = '#000000';
  context.fillText('🐘', x + 130, y + 138);
  const layout = [['star', 'back', 'back'], ['back', 'star', 'back']];
  layout.forEach((row, r) => row.forEach((card, c) => {
    drawMemoryCard(context, x + 258 + c * 74, y + 34 + r * 96, 64, 88, card === 'back' ? null : card);
  }));
  star(context, x + 52, y + 56, 16, '#ffc93c');
  star(context, x + 470, y + 206, 14, '#ffc93c');
}

// A square card filling the whole tile (on white, so no corner stays see-through).
function drawMemoryTile(context, x, y, motif) {
  context.fillStyle = '#ffffff';
  context.fillRect(x, y, TILE, TILE);
  drawMemoryCard(context, x, y, TILE, TILE, motif);
}

// --- Park signs -------------------------------------------------------------------

// The animals of the park as picture symbols, for signposts and the welcome arch.
const PARK_ICONS = {
  fox: '🦊', owl: '🦉', octopus: '🐙', bear: '🐻', rabbit: '🐰', rooster: '🐓', chameleon: '🦎', bee: '🐝',
  elephant: '🐘', frog: '🐸', parrot: '🦜', squirrel: '🐿️', beaver: '🦫', penguin: '🐧', dog: '🐶',
};
// Where the icon tiles lie in the atlas: a full row, then the free corners
// beside the rabbit's sign and the welcome sign (room for 15 animals).
const ICON_SLOTS = [
  ...Array.from({ length: 8 }, (_, i) => [i * TILE, 1536]),
  ...Array.from({ length: 4 }, (_, i) => [512 + i * TILE, 1792]),
  [896, 1664],
  [768, 1920],
  [896, 1920],
];
const EMOJI_FONT = (size) => `${size}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;

function drawIconTile(context, x, y, icon) {
  context.beginPath();
  context.arc(x + TILE / 2, y + TILE / 2, TILE / 2 - 4, 0, Math.PI * 2);
  context.fillStyle = '#fff3d6';
  context.fill();
  context.lineWidth = 6;
  context.strokeStyle = '#b97a45';
  context.stroke();
  context.font = EMOJI_FONT(74);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = '#000000';
  context.fillText(icon, x + TILE / 2, y + TILE / 2 + 5);
}

// The welcome board over the arch: all animals in a row between two stars.
function drawWelcomeSign(context, x, y) {
  roundRect(context, x + 4, y + 4, 760, 120, 40);
  context.fillStyle = '#b97a45';
  context.fill();
  roundRect(context, x + 16, y + 16, 736, 96, 30);
  context.fillStyle = '#fff3d6';
  context.fill();
  context.font = EMOJI_FONT(62);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = '#000000';
  const icons = Object.values(PARK_ICONS);
  const spacing = 548 / (icons.length - 1);
  context.font = EMOJI_FONT(Math.min(62, Math.floor(spacing * 0.9)));
  icons.forEach((icon, i) => context.fillText(icon, x + 110 + i * spacing, y + 68));
  star(context, x + 56, y + 64, 26, '#ffc93c');
  star(context, x + 712, y + 64, 26, '#ffc93c');
}

// --- Parrot sign, flags and word cards (atlas) --------------------------------------

function drawGermanFlag(context, x, y, width, height) {
  ['#1f1f1f', '#dd2b1f', '#ffce00'].forEach((color, i) => {
    context.fillStyle = color;
    context.fillRect(x, y + (i * height) / 3, width, height / 3 + 0.5);
  });
}

// The Swedish flag: a yellow cross on blue, its upright towards the pole (5:2:9).
function drawSwedishFlag(context, x, y, width, height) {
  context.fillStyle = '#006aa7';
  context.fillRect(x, y, width, height);
  context.fillStyle = '#fecc00';
  context.fillRect(x + (width * 5) / 16, y, (width * 2) / 16, height);
  context.fillRect(x, y + (height * 4) / 10, width, (height * 2) / 10);
}

// A white speech bubble whose tail points to (tailX, tailY).
function speechBubble(context, x, y, width, height, tailX, tailY) {
  context.fillStyle = '#ffffff';
  roundRect(context, x, y, width, height, 28);
  context.fill();
  context.beginPath();
  context.moveTo(x + width / 2 - 22, y + height - 2);
  context.lineTo(tailX, tailY);
  context.lineTo(x + width / 2 + 22, y + height - 2);
  context.closePath();
  context.fill();
}

// A parrot's head from the front: red with white cheeks and a hooked beak.
function drawParrotHead(context, x, y, size) {
  ellipse(context, x, y, size, size * 0.95, 0, '#e2362b');
  for (const side of [-1, 1]) {
    ellipse(context, x + side * size * 0.48, y + size * 0.05, size * 0.3, size * 0.38, 0, '#faf5ec');
    ellipse(context, x + side * size * 0.42, y - size * 0.12, size * 0.15, size * 0.17, 0, '#ffffff');
    ellipse(context, x + side * size * 0.4, y - size * 0.1, size * 0.09, size * 0.11, 0, '#1d1d1d');
  }
  context.beginPath();
  context.moveTo(x - size * 0.22, y + size * 0.05);
  context.quadraticCurveTo(x, y - size * 0.05, x + size * 0.22, y + size * 0.05);
  context.quadraticCurveTo(x + size * 0.15, y + size * 0.55, x, y + size * 0.62);
  context.quadraticCurveTo(x - size * 0.15, y + size * 0.55, x - size * 0.22, y + size * 0.05);
  context.fillStyle = '#f2ead8';
  context.fill();
  ellipse(context, x, y + size * 0.52, size * 0.07, size * 0.1, 0, '#2a2a2a');
  // Two blue and yellow feathers on top.
  ellipse(context, x - size * 0.2, y - size * 0.95, size * 0.12, size * 0.3, -0.4, '#2f7fd8');
  ellipse(context, x + size * 0.12, y - size * 0.98, size * 0.12, size * 0.3, 0.3, '#f7c531');
}

// The parrot's sign: it speaks two languages, a bubble with each flag.
function drawParrotSign(context, x, y) {
  signBoard(context, x, y, '#bfe9f7');
  context.save();
  roundRect(context, x + 20, y + 20, 472, 216, 24);
  context.clip();
  // Palm leaves in the corners.
  ellipse(context, x + 30, y + 232, 70, 26, -0.5, '#3fae5a');
  ellipse(context, x + 482, y + 232, 70, 26, 0.5, '#3fae5a');
  speechBubble(context, x + 36, y + 34, 178, 120, x + 204, y + 182);
  speechBubble(context, x + 298, y + 34, 178, 120, x + 308, y + 182);
  drawGermanFlag(context, x + 62, y + 56, 126, 76);
  drawSwedishFlag(context, x + 324, y + 56, 126, 76);
  for (const [fx, fy, w, h] of [[x + 62, y + 56, 126, 76], [x + 324, y + 56, 126, 76]]) {
    context.lineWidth = 4;
    context.strokeStyle = 'rgba(50,30,20,0.35)';
    context.strokeRect(fx, fy, w, h);
  }
  drawParrotHead(context, x + 256, y + 178, 46);
  context.restore();
  star(context, x + 256, y + 52, 18, '#ffc93c');
}

function drawFlagTile(context, x, y, drawFlag) {
  tileBackground(context, x, y, '#fff3d6');
  drawFlag(context, x + 16, y + 30, 96, 68);
  context.lineWidth = 3;
  context.strokeStyle = 'rgba(50,30,20,0.35)';
  context.strokeRect(x + 16, y + 30, 96, 68);
}

// A word card: one of the owl's pictures, as in the parrot's game.
function drawWordCard(context, x, y, emoji, background) {
  tileBackground(context, x, y, background);
  roundRect(context, x + 14, y + 14, TILE - 28, TILE - 28, 14);
  context.fillStyle = '#ffffff';
  context.fill();
  context.font = EMOJI_FONT(66);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = '#000000';
  context.fillText(emoji, x + TILE / 2, y + TILE / 2 + 4);
}

let atlas = null;

// The atlas areas of the animals with their own file in standDecor/. Each one
// names its regions "<animal>-..." and stays inside its 512 x 512 area.
const AREAS = {
  squirrel: { stand: squirrelStand, x: 0, y: 3072 },
  beaver: { stand: beaverStand, x: 512, y: 3072 },
  penguin: { stand: penguinStand, x: 0, y: 3584 },
  dog: { stand: dogStand, x: 512, y: 3584 },
};
const inside = ([rx, ry, rw, rh], x, y) => rx >= x && ry >= y && rx + rw <= x + 512 && ry + rh <= y + 512;

function getAtlas() {
  if (atlas) return atlas;
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_WIDTH;
  canvas.height = ATLAS_HEIGHT;
  const context = canvas.getContext('2d');
  const regions = new Map();
  const region = (name, x, y, width, height) => regions.set(name, [x, y, width, height]);

  drawGlyphSign(context, 0, 0, [['1', TILE_COLORS[1]], ['2', TILE_COLORS[2]], ['3', TILE_COLORS[3]]]);
  region('sign-fox', 0, 0, 512, 256);
  drawGlyphSign(context, 512, 0, [['A', TILE_COLORS.A], ['B', TILE_COLORS.B], ['C', TILE_COLORS.C]]);
  region('sign-owl', 512, 0, 512, 256);
  drawMazeSign(context, 0, 256);
  region('sign-octopus', 0, 256, 512, 256);
  drawConnectFourSign(context, 512, 256);
  region('sign-bear', 512, 256, 512, 256);

  Object.entries(TILE_COLORS).forEach(([text, color], i) => {
    const x = (i % 8) * TILE;
    const y = 512 + Math.floor(i / 8) * TILE;
    drawTile(context, x, y, text, color);
    region(`tile-${text}`, x, y, TILE, TILE);
  });
  drawChalkboard(context, 0, 640);
  region('chalkboard', 0, 640, 256, 128);
  drawPage(context, 256, 640, 'A', 'a', '#e74c3c');
  region('page-left', 256, 640, TILE, TILE);
  drawPage(context, 384, 640, 'B', 'b', '#3b82f6');
  region('page-right', 384, 640, TILE, TILE);

  drawRainbowSign(context, 0, 768);
  region('sign-chameleon', 0, 768, 512, 256);
  drawShapeSign(context, 512, 768);
  region('sign-bee', 512, 768, 512, 256);
  drawClockFace(context, 0, 1024, 512);
  region('clock-face', 0, 1024, 512, 512);
  PAINT_COLORS.forEach((color, i) => {
    drawSplatTile(context, 512 + (i % 4) * TILE, 1024 + Math.floor(i / 4) * TILE, color);
    region(`splat-${i}`, 512 + (i % 4) * TILE, 1024 + Math.floor(i / 4) * TILE, TILE, TILE);
  });
  ['circle', 'triangle', 'square'].forEach((shape, i) => {
    drawShapeTile(context, 512 + i * TILE, 1280, shape);
    region(`shape-${shape}`, 512 + i * TILE, 1280, TILE, TILE);
  });
  drawSunTile(context, 512, 1408);
  region('sun', 512, 1408, TILE, TILE);
  drawMoonTile(context, 640, 1408);
  region('moon', 640, 1408, TILE, TILE);

  Object.entries(PARK_ICONS).forEach(([animal, icon], i) => {
    const [x, y] = ICON_SLOTS[i];
    drawIconTile(context, x, y, icon);
    region(`icon-${animal}`, x, y, TILE, TILE);
  });
  drawRabbitSign(context, 0, 1664);
  region('sign-rabbit', 0, 1664, 512, 256);
  drawCarrotTile(context, 512, 1664);
  region('tile-carrot', 512, 1664, TILE, TILE);
  drawHurdleTile(context, 640, 1664);
  region('tile-hurdle', 640, 1664, TILE, TILE);
  drawFinishTile(context, 768, 1664);
  region('tile-finish', 768, 1664, TILE, TILE);
  drawWelcomeSign(context, 0, 1920);
  region('sign-welcome', 0, 1920, 768, 128);
  drawFrogSign(context, 0, 2048);
  region('sign-frog', 0, 2048, 512, 256);
  drawElephantSign(context, 512, 2048);
  region('sign-elephant', 512, 2048, 512, 256);
  [null, ...MEMORY_MOTIFS].forEach((motif, i) => {
    drawMemoryTile(context, 512 + i * TILE, 2304, motif);
    region(`memory-${motif ?? 'back'}`, 512 + i * TILE, 2304, TILE, TILE);
  });
  drawFlagTile(context, 0, 2304, drawGermanFlag);
  region('flag-de', 0, 2304, TILE, TILE);
  drawFlagTile(context, 128, 2304, drawSwedishFlag);
  region('flag-sv', 128, 2304, TILE, TILE);
  drawWordCard(context, 256, 2304, '🐶', '#ffd6cf');
  region('card-dog', 256, 2304, TILE, TILE);
  drawWordCard(context, 384, 2304, '🍎', '#cfe9ff');
  region('card-apple', 384, 2304, TILE, TILE);
  drawParrotSign(context, 0, 2560);
  region('sign-parrot', 0, 2560, 512, 256);
  const kit = { ...CANVAS_KIT, region };
  for (const [animal, { stand, x, y }] of Object.entries(AREAS)) {
    context.save();
    context.beginPath();
    context.rect(x, y, 512, 512);
    context.clip();
    stand.paintAtlas(context, { x, y }, kit);
    context.restore();
    for (const name of regions.keys()) {
      if (name.startsWith(`${animal}-`) && !inside(regions.get(name), x, y)) throw new Error(`Atlas region ${name} lies outside its area`);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const material = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.8 });
  atlas = { regions, material };
  return atlas;
}

// Moves the 0..1 texture coordinates of `geometry` onto an atlas region.
function toRegion(geometry, name) {
  const { regions, material } = getAtlas();
  const [rx, ry, rw, rh] = regions.get(name);
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (rx + uv.getX(i) * rw) / ATLAS_WIDTH, 1 - (ry + rh - uv.getY(i) * rh) / ATLAS_HEIGHT);
  }
  return new THREE.Mesh(geometry, material);
}

// A flat picture from the atlas, facing +z.
export function picture(name, width, height, [x, y, z], rotationY = 0) {
  const mesh = toRegion(new THREE.PlaneGeometry(width, height), name);
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotationY;
  mesh.receiveShadow = true;
  return mesh;
}

// --- Shared pieces ----------------------------------------------------------

const materials = new Map();
function material(color) {
  if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85 }));
  return materials.get(color);
}

function mesh(geometry, color, [x, y, z], shadow = true) {
  const result = new THREE.Mesh(geometry, material(color));
  result.position.set(x, y, z);
  result.castShadow = shadow;
  result.receiveShadow = true;
  return result;
}

const box = (w, h, d, color, at, shadow) => mesh(new THREE.BoxGeometry(w, h, d), color, at, shadow);
const ball = (r, color, at, shadow = false) => mesh(new THREE.IcosahedronGeometry(r, 1), color, at, shadow);
function rod(radius, length, color, at, axis = 'y') {
  const result = mesh(new THREE.CylinderGeometry(radius, radius, length, 6), color, at);
  if (axis === 'x') result.rotation.z = Math.PI / 2;
  if (axis === 'z') result.rotation.x = Math.PI / 2;
  return result;
}

const WOOD = 0xc08850;
const WOOD_DARK = 0x8a5a33;
const COUNTER_TOP = 0.98;
const COUNTER_FRONT = 1.035;

// Glass of all lanterns and lamps: it glows in the evening (see setGlow).
export const lampGlass = new THREE.MeshStandardMaterial({ color: 0xfff1c8, emissive: 0xffb347, emissiveIntensity: 0.1, roughness: 0.4 });
// Fairy light bulbs: unlit colours, a bit muted by day, full at night.
export const bulbMaterial = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xb8b8b8 });

// A small hanging lantern. Returns where its light is, for the halo.
function hangingLantern(group, [x, y, z]) {
  group.add(rod(0.012, 0.16, 0x3d3d46, [x, y + 0.08, z]));
  group.add(box(0.2, 0.04, 0.2, 0x3d4a5c, [x, y - 0.02, z], false));
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.2, 0.15), lampGlass);
  glass.position.set(x, y - 0.14, z);
  group.add(glass);
  group.add(box(0.18, 0.03, 0.18, 0x3d4a5c, [x, y - 0.255, z], false));
  return new THREE.Vector3(x, y - 0.14, z);
}

function signOnRoof(group, name) {
  group.add(box(1.72, 0.86, 0.08, WOOD_DARK, [0, 3.5, -0.62]));
  group.add(picture(name, 1.62, 0.81, [0, 3.5, -0.575]));
  for (const x of [-0.6, 0.6]) group.add(rod(0.04, 0.5, WOOD_DARK, [x, 2.95, -0.66]));
}

function counterTiles(group, texts, size, gap) {
  const start = -((texts.length - 1) * gap) / 2;
  texts.forEach((text, i) => group.add(picture(`tile-${text}`, size, size, [start + i * gap, 0.54, COUNTER_FRONT])));
}

// A wooden block with a tile on its front (and its top), standing on the counter.
function letterBlock(group, text, [x, y, z], rotationY = 0, size = 0.28) {
  const block = new THREE.Group();
  block.add(box(size, size, size, TILE_COLORS[text], [0, 0, 0]));
  block.add(picture(`tile-${text}`, size * 0.96, size * 0.96, [0, 0, size / 2 + 0.003]));
  const top = picture(`tile-${text}`, size * 0.96, size * 0.96, [0, size / 2 + 0.003, 0]);
  top.rotation.x = -Math.PI / 2;
  block.add(top);
  block.position.set(x, y + size / 2, z);
  block.rotation.y = rotationY;
  group.add(block);
}

function colorGeometry(geometry, color) {
  const c = new THREE.Color(color);
  const colors = new Float32Array(geometry.attributes.position.count * 3);
  for (let i = 0; i < colors.length; i += 3) colors.set([c.r, c.g, c.b], i);
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

// Fairy lights along the front edge of the awning, sagging between the posts.
function fairyLights(group, colors, { from = -1.32, to = 1.32, y = 2.52, z = 1.22, sag = 0.13, scallops = 2 } = {}) {
  const halos = [];
  const count = 17;
  const wirePoints = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    wirePoints.push(new THREE.Vector3(from + (to - from) * t, y - sag * Math.abs(Math.sin(Math.PI * scallops * t)), z));
  }
  const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wirePoints), 40, 0.008, 3), material(0x2e4a2e));
  group.add(wire);
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const color = colors[i % colors.length];
    const geometry = colorGeometry(new THREE.SphereGeometry(0.04, 6, 4).scale(1, 1.35, 1), color);
    const bulb = new THREE.Mesh(geometry, bulbMaterial);
    bulb.position.set(from + (to - from) * t, y - sag * Math.abs(Math.sin(Math.PI * scallops * t)) - 0.05, z);
    group.add(bulb);
    halos.push({ position: bulb.position.clone(), color });
  }
  return halos;
}

// A string of pennants from `start` to `end` that sways in the wind.
// It is its own mesh (one draw call), with the colours in the vertices.
export function bunting(start, end, colors, phase) {
  const direction = end.clone().sub(start);
  const length = direction.length();
  const xAxis = direction.normalize();
  const zAxis = new THREE.Vector3().crossVectors(xAxis, new THREE.Vector3(0, 1, 0)).normalize();
  const yAxis = new THREE.Vector3().crossVectors(zAxis, xAxis);
  const pivot = new THREE.Group();
  pivot.position.copy(start);
  pivot.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis));
  const swing = new THREE.Group();
  pivot.add(swing);

  const sag = (t) => -0.22 * 4 * t * (1 - t);
  const positions = [];
  const vertexColors = [];
  const count = Math.max(4, Math.round(length / 0.24));
  for (let i = 0; i < count; i++) {
    const t0 = (i + 0.12) / count;
    const t1 = (i + 0.88) / count;
    const tm = (i + 0.5) / count;
    const tip = [tm * length, sag(tm) - 0.24, 0];
    positions.push(t0 * length, sag(t0), 0, tip[0], tip[1], tip[2], t1 * length, sag(t1), 0);
    const c = new THREE.Color(colors[i % colors.length]);
    for (let v = 0; v < 3; v++) vertexColors.push(c.r, c.g, c.b);
  }
  // The string itself.
  const stringPoints = Array.from({ length: 21 }, (_, i) => new THREE.Vector3((i / 20) * length, sag(i / 20), 0));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(vertexColors, 3));
  geometry.computeVertexNormals();
  const flags = new THREE.Mesh(geometry, buntingMaterial);
  flags.castShadow = true;
  swing.add(flags);
  swing.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stringPoints), 20, 0.01, 3), material(0xf4ecd8)));

  return {
    object: pivot,
    update(time) {
      swing.rotation.x = Math.sin(time * 1.6 + phase) * 0.22 + Math.sin(time * 2.7 + phase * 2) * 0.06;
    },
  };
}

const buntingMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true, roughness: 0.9 });

// Two strings of bunting from the sign down to poles left and right of the stand.
// `top` is where the right string starts at the sign (mirrored for the left one).
function buntingPair(group, colors, poleColor, top = new THREE.Vector3(0.82, 3.9, -0.6)) {
  const strings = [];
  for (const side of [-1, 1]) {
    const pole = new THREE.Vector3(side * 2.05, 2.35, 1.15);
    group.add(rod(0.045, 2.35, poleColor, [pole.x, 1.175, pole.z]));
    group.add(ball(0.08, 0xffd23f, [pole.x, 2.4, pole.z], true));
    const string = bunting(new THREE.Vector3(side * top.x, top.y, top.z), pole, side < 0 ? colors : [...colors].reverse(), side);
    strings.push(string);
  }
  return strings;
}

function flowerPot(group, [x, z], flowerColors) {
  group.add(mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.3, 8), 0xc8643c, [x, 0.15, z]));
  group.add(mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 8), 0xd97a4e, [x, 0.3, z]));
  group.add(mesh(new THREE.IcosahedronGeometry(0.22, 0), 0x4fae45, [x, 0.42, z]));
  flowerColors.forEach((color, i) => {
    const angle = (i / flowerColors.length) * Math.PI * 2;
    group.add(ball(0.06, color, [x + Math.cos(angle) * 0.14, 0.55 + (i % 2) * 0.05, z + Math.sin(angle) * 0.14]));
  });
}

// --- The stands -------------------------------------------------------------

function decorateFox(group) {
  signOnRoof(group, 'sign-fox');
  counterTiles(group, ['1', '+', '2', '=', '3'], 0.4, 0.5);

  // Number blocks, the 3 on top.
  letterBlock(group, '1', [-1.05, COUNTER_TOP, 0.55], 0.25);
  letterBlock(group, '2', [-0.74, COUNTER_TOP, 0.66], -0.2);
  letterBlock(group, '3', [-0.92, COUNTER_TOP + 0.28, 0.6], 0.1);

  // An abacus with three rows of beads.
  const abacus = new THREE.Group();
  abacus.add(box(0.62, 0.05, 0.16, WOOD_DARK, [0, 0.025, 0]));
  for (const x of [-0.29, 0.29]) abacus.add(box(0.04, 0.5, 0.06, WOOD_DARK, [x, 0.27, 0]));
  abacus.add(box(0.62, 0.04, 0.06, WOOD_DARK, [0, 0.52, 0]));
  const rows = [[0.14, 0xe74c3c, 3], [0.27, 0xffc93c, 2], [0.4, 0x3b82f6, 4]];
  for (const [y, color, left] of rows) {
    abacus.add(rod(0.008, 0.56, 0x6b6b6b, [0, y, 0], 'x'));
    for (let i = 0; i < 5; i++) {
      const x = i < left ? -0.22 + i * 0.075 : 0.25 - (4 - i) * 0.075;
      const bead = mesh(new THREE.SphereGeometry(0.036, 8, 6), color, [x, y, 0], false);
      bead.scale.x = 0.8;
      abacus.add(bead);
    }
  }
  abacus.position.set(0.82, COUNTER_TOP, 0.6);
  abacus.rotation.y = -0.2;
  group.add(abacus);

  flowerPot(group, [1.75, 1.05], [0xf0525a, 0xffc93c, 0xf0525a, 0xb07cff, 0xffffff]);

  const halos = fairyLights(group, [0xff5a5a, 0xffd23f, 0x5ad66b, 0x4ab0ff, 0xff7ad0]);
  return { halos, lanterns: [hangingLantern(group, [-1.25, 2.38, 1.08])] };
}

function decorateOwl(group) {
  signOnRoof(group, 'sign-owl');
  counterTiles(group, ['A', 'B', 'C'], 0.46, 0.66);

  letterBlock(group, 'A', [-1.02, COUNTER_TOP, 0.58], 0.3);
  letterBlock(group, 'B', [-0.98, COUNTER_TOP + 0.28, 0.6], -0.15);
  letterBlock(group, 'C', [-0.7, COUNTER_TOP, 0.68], -0.35);

  // An open book.
  const book = new THREE.Group();
  book.add(box(0.62, 0.03, 0.4, 0xc0392b, [0, 0.015, 0]));
  for (const side of [-1, 1]) {
    const page = picture(side < 0 ? 'page-left' : 'page-right', 0.28, 0.36, [side * 0.145, 0.05, 0]);
    page.rotation.set(-Math.PI / 2, side * 0.12, 0);
    book.add(page);
  }
  book.position.set(0.82, COUNTER_TOP, 0.6);
  book.rotation.y = -0.25;
  group.add(book);

  // A chalkboard on an easel next to the stand.
  const easel = new THREE.Group();
  for (const x of [-0.38, 0.38]) {
    const leg = rod(0.03, 1.5, WOOD_DARK, [x, 0.72, 0]);
    leg.rotation.x = -0.12;
    easel.add(leg);
  }
  const back = rod(0.03, 1.4, WOOD_DARK, [0, 0.68, -0.25]);
  back.rotation.x = 0.25;
  easel.add(back);
  easel.add(box(0.94, 0.56, 0.05, WOOD, [0, 0.98, 0.05]));
  easel.add(picture('chalkboard', 0.84, 0.46, [0, 0.98, 0.08]));
  easel.add(box(0.9, 0.04, 0.1, WOOD, [0, 0.67, 0.08]));
  easel.add(box(0.12, 0.03, 0.03, 0xffffff, [0.2, 0.705, 0.09], false));
  easel.position.set(-1.95, 0, 0.85);
  easel.rotation.y = 0.35;
  group.add(easel);

  const strings = buntingPair(group, [0x5cbf4a, 0xffc93c, 0x4ab0ff, 0xff7a59, 0xffffff], 0xf2e8d5);
  return { strings, lanterns: [hangingLantern(group, [1.25, 2.38, 1.08])] };
}

// A tiny maze on the counter, seen from above.
const MODEL_MAZE_WALLS = [
  // [x, z, length, along x?] in cells of a 4 x 4 board
  [0, 0, 4, true], [0, 4, 4, true], [0, 1, 3, false], [4, 0, 3, false],
  [1, 0, 3, false], [2, 1, 3, false], [3, 0, 2, false], [3, 3, 1, true],
];

function decorateOctopus(group) {
  signOnRoof(group, 'sign-octopus');

  const maze = new THREE.Group();
  const cell = 0.12;
  maze.add(box(0.56, 0.04, 0.56, 0xf5dca6, [0, 0.02, 0]));
  for (const [x, z, length, alongX] of MODEL_MAZE_WALLS) {
    const w = alongX ? length * cell + 0.03 : 0.03;
    const d = alongX ? 0.03 : length * cell + 0.03;
    const cx = (alongX ? x + length / 2 : x) * cell - 0.24;
    const cz = (alongX ? z : z + length / 2) * cell - 0.24;
    maze.add(box(w, 0.07, d, 0x2e9fd8, [cx, 0.075, cz], false));
  }
  maze.add(ball(0.035, 0xffffff, [-0.18, 0.07, 0.18]));
  maze.add(ball(0.035, 0xffffff, [0.06, 0.07, -0.06]));
  maze.add(ball(0.045, 0xb06ad9, [-0.18, 0.08, -0.18]));
  maze.position.set(-0.85, COUNTER_TOP, 0.6);
  maze.rotation.set(0.25, 0.3, 0);
  maze.position.y += 0.06;
  group.add(maze);
  // Tilt it towards the children on a little stand.
  group.add(box(0.4, 0.1, 0.1, WOOD_DARK, [-0.85, COUNTER_TOP + 0.05, 0.42]));

  // Shells and pearls.
  for (const [x, z, color, r] of [[0.65, 0.55, 0xffb3c7, 0.1], [0.95, 0.7, 0xffe0b0, 0.09], [1.05, 0.45, 0xff9fb5, 0.07]]) {
    const shell = mesh(new THREE.ConeGeometry(r, r * 1.2, 7), color, [x, COUNTER_TOP + r * 0.4, z], false);
    shell.rotation.set(-1.2, x * 2, 0);
    group.add(shell);
  }
  for (const [x, z] of [[0.8, 0.82], [0.86, 0.78], [0.78, 0.74], [0.5, 0.8]]) group.add(ball(0.035, 0xfffdf5, [x, COUNTER_TOP + 0.035, z]));

  // A starfish and a life ring on the front of the counter.
  const starfish = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const arm = mesh(new THREE.ConeGeometry(0.06, 0.2, 4), 0xff8c42, [0, 0, 0], false);
    const angle = (i / 5) * Math.PI * 2;
    arm.position.set(Math.sin(angle) * 0.09, Math.cos(angle) * 0.09, 0);
    arm.rotation.z = -angle;
    starfish.add(arm);
  }
  starfish.position.set(-0.75, 0.55, COUNTER_FRONT + 0.02);
  starfish.rotation.z = 0.3;
  group.add(starfish);
  for (let i = 0; i < 4; i++) {
    const quarter = mesh(new THREE.TorusGeometry(0.17, 0.055, 6, 6, Math.PI / 2), i % 2 ? 0xffffff : 0xe74c3c, [0.7, 0.55, COUNTER_FRONT + 0.05], false);
    quarter.rotation.z = (i * Math.PI) / 2;
    group.add(quarter);
  }
  group.add(ball(0.05, 0xfffdf5, [0, 0.55, COUNTER_FRONT + 0.01]));

  const halos = fairyLights(group, [0x5ee0ff, 0x4a7dff, 0xff8ad0, 0xfff6c8, 0x9a6bff]);
  return { halos, lanterns: [hangingLantern(group, [-1.25, 2.38, 1.08])] };
}

// Connect Four board on the counter: red is about to win.
const MODEL_DISCS = ['.....', '..Y..', '.YRY.', 'YRRRR'];

function decorateBear(group) {
  signOnRoof(group, 'sign-bear');

  const board = new THREE.Group();
  board.add(box(0.66, 0.54, 0.06, 0x2f6fd6, [0, 0.31, 0]));
  for (const x of [-0.3, 0.3]) board.add(box(0.06, 0.04, 0.24, 0x2457b0, [x, 0.02, 0]));
  const disc = new THREE.CircleGeometry(0.048, 12);
  MODEL_DISCS.forEach((row, r) => {
    [...row].forEach((d, c) => {
      const color = d === 'R' ? 0xe63b3b : d === 'Y' ? 0xffd23f : 0x1d3d7a;
      for (const side of [1, -1]) {
        const face = mesh(disc, color, [-0.24 + c * 0.12, 0.49 - r * 0.115, side * 0.032], false);
        if (side < 0) face.rotation.y = Math.PI;
        board.add(face);
      }
    });
  });
  board.position.set(0.82, COUNTER_TOP, 0.6);
  board.rotation.y = -0.25;
  group.add(board);

  // Stacks of loose discs.
  for (const [x, color] of [[-1.05, 0xe63b3b], [-0.8, 0xffd23f]]) {
    for (let i = 0; i < 4; i++) {
      group.add(mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 12), color, [x + Math.sin(i) * 0.01, COUNTER_TOP + 0.015 + i * 0.033, 0.62], false));
    }
  }

  // Four in a row on the counter front.
  const frontDisc = new THREE.CircleGeometry(0.17, 16);
  [0xe63b3b, 0xffd23f, 0xe63b3b, 0xffd23f].forEach((color, i) => {
    group.add(mesh(frontDisc, color, [-0.84 + i * 0.56, 0.54, COUNTER_FRONT], false));
  });

  // A honey pot for the bear.
  group.add(mesh(new THREE.SphereGeometry(0.26, 10, 8), 0xe0a030, [-1.8, 0.24, 1.0]));
  group.add(mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.1, 10), 0xe0a030, [-1.8, 0.5, 1.0]));
  group.add(mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.05, 10), 0xf2e8d5, [-1.8, 0.56, 1.0]));
  group.add(mesh(new THREE.SphereGeometry(0.1, 8, 6), 0xffc93c, [-1.8, 0.5, 1.2], false));

  // A little flag on top of the sign.
  group.add(rod(0.02, 0.55, WOOD_DARK, [0.7, 4.2, -0.62]));
  const flag = mesh(new THREE.BufferGeometry(), 0xe63b3b, [0.7, 4.4, -0.62]);
  flag.geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.07, 0, 0, -0.13, 0, 0.32, -0.03, 0], 3));
  flag.geometry.computeVertexNormals();
  flag.material = new THREE.MeshStandardMaterial({ color: 0xe63b3b, side: THREE.DoubleSide, flatShading: true });
  group.add(flag);

  const strings = buntingPair(group, [0xe63b3b, 0xffd23f, 0x2f6fd6, 0xffffff], 0xc0392b);
  return { strings, lanterns: [hangingLantern(group, [-1.25, 2.38, 1.08])] };
}

// --- Chameleon: colours --------------------------------------------------------

function paintPot(group, [x, z], color, height = 0.2) {
  const y = COUNTER_TOP;
  group.add(mesh(new THREE.CylinderGeometry(0.11, 0.1, height, 10), 0xd5dbe2, [x, y + height / 2, z]));
  group.add(mesh(new THREE.CylinderGeometry(0.113, 0.11, height * 0.4, 10), color, [x, y + height * 0.42, z], false));
  group.add(mesh(new THREE.CylinderGeometry(0.096, 0.096, 0.012, 10), color, [x, y + height + 0.004, z], false));
  // A drip running down the side.
  group.add(box(0.04, 0.07, 0.014, color, [x + 0.03, y + height - 0.025, z + 0.105], false));
  group.add(ball(0.024, color, [x + 0.03, y + height - 0.065, z + 0.108]));
}

function brushJar(group, [x, z]) {
  const y = COUNTER_TOP;
  group.add(mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.16, 10), 0x6fc3e8, [x, y + 0.08, z]));
  [[0xe74c3c, -0.25], [0xffd23f, 0.05], [0x2bb673, 0.3]].forEach(([color, tilt], i) => {
    const brush = new THREE.Group();
    brush.add(rod(0.012, 0.32, 0xe2b27a, [0, 0.16, 0]));
    brush.add(rod(0.02, 0.05, 0xb8c0c8, [0, 0.33, 0]));
    brush.add(mesh(new THREE.ConeGeometry(0.026, 0.09, 6), color, [0, 0.4, 0], false));
    brush.position.set(x + (i - 1) * 0.025, y + 0.03, z);
    brush.rotation.set(tilt * 0.4, 0, tilt);
    group.add(brush);
  });
}

function decorateChameleon(group) {
  signOnRoof(group, 'sign-chameleon');
  PAINT_COLORS.slice(0, 5).forEach((_, i) => group.add(picture(`splat-${i}`, 0.4, 0.4, [-1 + i * 0.5, 0.54, COUNTER_FRONT])));

  // The branch the chameleon sits on, on two forked sticks.
  group.add(rod(0.07, 2.3, 0x8a5a33, [0, 1.0, -0.3], 'x'));
  for (const side of [-1, 1]) {
    group.add(rod(0.05, 0.68, 0x7a4f2c, [side * 0.95, 0.68, -0.3]));
    for (const [dx, dy, r] of [[0.05, 0.08, 0.13], [0.16, 0.02, 0.1], [0.12, 0.16, 0.09]]) {
      group.add(mesh(new THREE.IcosahedronGeometry(r, 0), 0x4fae45, [side * (1.08 + dx), 1.0 + dy, -0.3 + dx * 0.5]));
    }
  }

  // Paint pots and a jar of brushes on the left, a palette on the right.
  paintPot(group, [-1.06, 0.48], 0xe74c3c);
  paintPot(group, [-0.82, 0.74], 0xffd23f, 0.16);
  paintPot(group, [-1.1, 0.8], 0x3b82f6, 0.14);
  brushJar(group, [-0.62, 0.46]);

  const palette = new THREE.Group();
  const board = mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.025, 16), 0xe9c08a, [0, 0, 0]);
  board.scale.z = 0.72;
  palette.add(board);
  palette.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 8), 0x8a5a33, [-0.15, 0.002, 0.05]));
  PAINT_COLORS.forEach((color, i) => {
    const angle = -2.4 + i * 0.75;
    const blob = ball(0.045, color, [Math.cos(angle) * 0.18, 0.018, Math.sin(angle) * 0.12]);
    blob.scale.y = 0.45;
    palette.add(blob);
  });
  palette.position.set(0.8, COUNTER_TOP + 0.1, 0.62);
  palette.rotation.set(0.75, -0.2, 0);
  group.add(palette);
  group.add(box(0.3, 0.08, 0.06, WOOD_DARK, [0.8, COUNTER_TOP + 0.04, 0.5]));

  // A tipped-over paint bucket and colourful puddles beside the stand.
  const bucket = mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.34, 12), 0xd5dbe2, [1.75, 0.2, -0.2]);
  bucket.rotation.set(0, 0.5, Math.PI / 2 - 0.1);
  group.add(bucket);
  const band = mesh(new THREE.CylinderGeometry(0.205, 0.19, 0.12, 12), 0x2bb673, [1.75, 0.2, -0.2], false);
  band.rotation.copy(bucket.rotation);
  group.add(band);
  for (const [x, z, r, color] of [[1.45, 0.25, 0.32, 0x2bb673], [1.85, 0.55, 0.18, 0xffd23f], [2.15, 0.25, 0.14, 0xe74c3c], [1.3, 0.75, 0.1, 0x3b82f6]]) {
    const puddle = mesh(new THREE.CylinderGeometry(r, r, 0.02, 12), color, [x, 0.012, z], false);
    puddle.scale.z = 0.7;
    group.add(puddle);
  }

  const strings = buntingPair(group, [0xe74c3c, 0xff9f1c, 0xffd23f, 0x2bb673, 0x3b82f6, 0x8e5bd0], 0xe85d9a);
  return { strings, lanterns: [hangingLantern(group, [-1.25, 2.38, 1.08])] };
}

// --- Bee: shapes ----------------------------------------------------------------

function bigFlower(group, [x, z], height, petal) {
  group.add(rod(0.025, height, 0x3f9a3c, [x, height / 2, z]));
  const leaf = mesh(new THREE.IcosahedronGeometry(0.08, 0), 0x4fae45, [x + 0.07, height * 0.4, z], false);
  leaf.scale.set(1.4, 0.4, 0.8);
  group.add(leaf);
  group.add(ball(0.065, 0xffb703, [x, height, z + 0.03], true));
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const leafy = ball(0.06, petal, [x + Math.cos(angle) * 0.1, height + Math.sin(angle) * 0.1, z]);
    leafy.scale.z = 0.4;
    group.add(leafy);
  }
}

// A little bee that flies circles; it is its own small mesh.
function littleBee(centre, radius, speed, phase) {
  const bee = new THREE.Group();
  bee.add(box(0.1, 0.09, 0.13, 0xf6b81c, [0, 0, 0], false));
  bee.add(box(0.104, 0.094, 0.03, 0x3a2a1a, [0, 0, -0.015], false));
  for (const side of [-1, 1]) {
    const wing = box(0.08, 0.01, 0.06, 0xffffff, [side * 0.05, 0.06, -0.01], false);
    wing.rotation.z = side * 0.4;
    bee.add(wing);
  }
  const object = new THREE.Group();
  for (const part of mergeByMaterial(bee, { castShadow: false })) object.add(part);
  return {
    object,
    update(time) {
      const angle = time * speed + phase;
      object.position.set(centre.x + Math.cos(angle) * radius, centre.y + Math.sin(time * 3 + phase) * 0.08, centre.z + Math.sin(angle) * radius);
      object.rotation.y = -angle + (speed > 0 ? 0 : Math.PI);
    },
  };
}

function decorateBee(group) {
  signOnRoof(group, 'sign-bee');
  ['circle', 'triangle', 'square'].forEach((shape, i) => group.add(picture(`shape-${shape}`, 0.46, 0.46, [-0.66 + i * 0.66, 0.54, COUNTER_FRONT])));

  // Honeycomb board on a little stand, tilted towards the children.
  const comb = new THREE.Group();
  comb.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 6), WOOD_DARK, [0, 0, 0]));
  const cells = [[0, 0], ...Array.from({ length: 6 }, (_, i) => [Math.cos((i * Math.PI) / 3 + Math.PI / 6) * 0.15, Math.sin((i * Math.PI) / 3 + Math.PI / 6) * 0.15])];
  cells.forEach(([x, z], i) => {
    comb.add(mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.06, 6), 0xffcf4a, [x, 0.03, z], false));
    comb.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 6), i % 3 === 0 ? 0xe39a12 : 0xf6b81c, [x, 0.058, z], false));
  });
  // Two shapes already sorted into the comb.
  comb.add(mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 10), 0xe74c3c, [cells[1][0], 0.09, cells[1][1]], false));
  comb.add(box(0.07, 0.05, 0.07, 0x2bb673, [cells[4][0], 0.09, cells[4][1]], false));
  comb.position.set(0.82, COUNTER_TOP + 0.12, 0.6);
  comb.rotation.set(0.7, 0, 0);
  group.add(comb);
  group.add(box(0.36, 0.1, 0.06, WOOD_DARK, [0.82, COUNTER_TOP + 0.05, 0.45]));

  // Shape blocks: a circle (round block), a triangle and a square.
  group.add(mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 14), 0xe74c3c, [-1.02, COUNTER_TOP + 0.06, 0.55]));
  group.add(box(0.17, 0.17, 0.17, 0x2bb673, [-1.0, COUNTER_TOP + 0.205, 0.56]));
  const prism = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.14, 3), 0x3b82f6, [-0.72, COUNTER_TOP + 0.065, 0.7]);
  prism.rotation.set(Math.PI / 2, 0, Math.PI / 2);
  prism.position.y = COUNTER_TOP + 0.065;
  group.add(prism);

  // A honey jar with a checked lid and a dipper.
  const jar = [-1.85, 0.45];
  group.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.38, 12), 0xf2a516, [jar[0], 0.19, jar[1]]));
  group.add(mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.12, 12), 0xfff1d0, [jar[0], 0.2, jar[1]], false));
  group.add(mesh(new THREE.CylinderGeometry(0.25, 0.23, 0.06, 12), 0xe74c3c, [jar[0], 0.4, jar[1]]));
  const dipper = rod(0.022, 0.5, WOOD, [jar[0] + 0.08, 0.56, jar[1]]);
  dipper.rotation.z = -0.35;
  group.add(dipper);
  group.add(ball(0.05, 0xf2a516, [jar[0] + 0.17, 0.82, jar[1]]));

  // A straw beehive on a stump.
  const hive = [1.9, -0.25];
  group.add(mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.3, 10), WOOD_DARK, [hive[0], 0.15, hive[1]]));
  const dome = mesh(new THREE.SphereGeometry(0.42, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0xe8b850, [hive[0], 0.3, hive[1]]);
  dome.scale.y = 1.35;
  group.add(dome);
  for (const [y, r] of [[0.38, 0.41], [0.52, 0.375], [0.66, 0.3], [0.78, 0.19]]) {
    const ring = mesh(new THREE.TorusGeometry(r, 0.035, 4, 14), 0xcf9a35, [hive[0], y, hive[1]], false);
    ring.rotation.x = Math.PI / 2;
    group.add(ring);
  }
  const door = mesh(new THREE.CircleGeometry(0.09, 10, 0, Math.PI), 0x3a2a1a, [hive[0] - 0.1, 0.31, hive[1] + 0.39], false);
  door.rotation.y = -0.25;
  group.add(door);

  bigFlower(group, [-2.45, 0.9], 0.75, 0xff8fb8);
  bigFlower(group, [-2.2, 1.45], 0.5, 0xffffff);
  bigFlower(group, [2.35, 0.75], 0.65, 0xb07cff);
  bigFlower(group, [2.05, 1.35], 0.45, 0xff8fb8);
  bigFlower(group, [-1.55, 1.6], 0.38, 0xffd23f);
  flowerPot(group, [1.55, 1.3], [0xffffff, 0xff8fb8, 0xffd23f, 0xffffff, 0xff8fb8]);

  const bees = [littleBee(new THREE.Vector3(hive[0], 1.05, hive[1]), 0.45, 1.6, 0), littleBee(new THREE.Vector3(-2.3, 0.95, 1.1), 0.35, -1.9, 2)];
  const halos = fairyLights(group, [0xffd23f, 0xffa630, 0xfff1b0, 0xff8fb8]);
  return { halos, movers: bees, lanterns: [hangingLantern(group, [-1.25, 2.38, 1.08])] };
}

// --- Rooster: telling the time ----------------------------------------------------

// The big clock is lit from inside in the evening, like a station clock.
let litClockMaterial = null;
function getLitClockMaterial() {
  if (!litClockMaterial) {
    const { material: base } = getAtlas();
    litClockMaterial = base.clone();
    litClockMaterial.emissive = new THREE.Color(0xfff0c8);
    litClockMaterial.emissiveMap = base.map;
    litClockMaterial.emissiveIntensity = 0;
  }
  return litClockMaterial;
}

// `amount` 0..1: how much the evening lights of the stands are on.
export function setStandGlow(amount) {
  if (litClockMaterial) litClockMaterial.emissiveIntensity = amount * 0.55;
}

function clockFace(radius, [x, y, z], lit = false) {
  const face = toRegion(new THREE.CircleGeometry(radius, 32), 'clock-face');
  if (lit) face.material = getLitClockMaterial();
  face.position.set(x, y, z);
  face.receiveShadow = true;
  return face;
}

// A clock hand on its own pivot, pointing up at angle 0.
function clockHand(width, length, color, z) {
  const pivot = new THREE.Group();
  const hand = new THREE.Mesh(new THREE.BoxGeometry(width, length, 0.02).translate(0, length / 2 - width, z), material(color));
  hand.castShadow = true;
  pivot.add(hand);
  return pivot;
}

// The golden rooster of the weather vane, as a flat silhouette.
function roosterSilhouette() {
  const points = [
    [-0.2, 0], [0.1, 0], [0.17, 0.07], [0.18, 0.17], [0.14, 0.23], [0.16, 0.3], [0.23, 0.28], [0.17, 0.34],
    [0.17, 0.39], [0.13, 0.37], [0.11, 0.42], [0.08, 0.37], [0.04, 0.4], [0.06, 0.31], [0.03, 0.19],
    [-0.07, 0.16], [-0.14, 0.36], [-0.22, 0.32], [-0.2, 0.14], [-0.27, 0.06],
  ];
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: false });
  geometry.translate(0, 0, -0.015);
  return geometry;
}

function decorateRooster(group, { now }) {
  // A big round clock on the roof. Its hands show the real time.
  const centre = new THREE.Vector3(0, 3.62, -0.6);
  for (const x of [-0.42, 0.42]) group.add(rod(0.04, 0.6, WOOD_DARK, [x, 3.0, -0.66]));
  const rim = mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.1, 28), WOOD_DARK, [centre.x, centre.y, -0.66]);
  rim.rotation.x = Math.PI / 2;
  group.add(rim);
  group.add(clockFace(0.62, [centre.x, centre.y, -0.605], true));

  const hands = new THREE.Group();
  hands.position.copy(centre).setZ(-0.6);
  const hourHand = clockHand(0.07, 0.36, 0x3d2a1a, 0.012);
  const minuteHand = clockHand(0.05, 0.52, 0x3d2a1a, 0.026);
  const secondHand = clockHand(0.016, 0.56, 0xe2362b, 0.04);
  hands.add(hourHand, minuteHand, secondHand);
  hands.add(mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 10), 0xe2362b, [0, 0, 0.04], false).rotateX(Math.PI / 2));

  // A weather vane with a golden rooster on top of the clock.
  const gold = 0xf2b632;
  group.add(rod(0.025, 0.75, 0x3d4a5c, [0, 4.62, -0.6]));
  group.add(rod(0.012, 0.46, 0x3d4a5c, [0, 4.62, -0.6], 'x'));
  group.add(rod(0.012, 0.46, 0x3d4a5c, [0, 4.62, -0.6], 'z'));
  for (const [x, z] of [[0.24, 0], [-0.24, 0], [0, 0.24], [0, -0.24]]) group.add(ball(0.035, gold, [x, 4.62, -0.6 + z]));
  group.add(ball(0.05, gold, [0, 4.98, -0.6]));
  const vaneParts = new THREE.Group();
  vaneParts.add(rod(0.015, 0.7, 0x3d4a5c, [0, 0, 0], 'x'));
  const tip = mesh(new THREE.ConeGeometry(0.05, 0.12, 4), gold, [0.38, 0, 0], false);
  tip.rotation.z = -Math.PI / 2;
  vaneParts.add(tip);
  vaneParts.add(box(0.14, 0.12, 0.015, gold, [-0.3, 0.02, 0], false));
  const bird = new THREE.Mesh(roosterSilhouette(), material(gold));
  bird.position.set(0.02, 0.02, 0);
  bird.castShadow = true;
  vaneParts.add(bird);
  const vane = new THREE.Group();
  vane.position.set(0, 5.03, -0.6);
  for (const part of mergeByMaterial(vaneParts)) vane.add(part);

  // Sun, clock and moon on the counter front: day, time and night.
  group.add(picture('sun', 0.44, 0.44, [-0.8, 0.54, COUNTER_FRONT]));
  group.add(clockFace(0.22, [0, 0.54, COUNTER_FRONT]));
  group.add(picture('moon', 0.44, 0.44, [0.8, 0.54, COUNTER_FRONT]));

  // A red alarm clock with two bells; it rings at seven.
  const alarm = new THREE.Group();
  const body = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 16), 0xe2362b, [0, 0.19, 0]);
  body.rotation.x = Math.PI / 2;
  alarm.add(body);
  alarm.add(clockFace(0.125, [0, 0.19, 0.052]));
  for (const [angle, length] of [[(7 / 12) * Math.PI * 2, 0.07], [0, 0.1]]) {
    const hand = box(0.016, length, 0.008, 0x3d2a1a, [Math.sin(angle) * length / 2, 0.19 + Math.cos(angle) * length / 2, 0.058], false);
    hand.rotation.z = -angle;
    alarm.add(hand);
  }
  for (const side of [-1, 1]) {
    const bell = mesh(new THREE.SphereGeometry(0.065, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0xffc93c, [side * 0.1, 0.33, 0], false);
    bell.rotation.z = -side * 0.5;
    alarm.add(bell);
    alarm.add(ball(0.025, 0x3d2a1a, [side * 0.09, 0.03, 0.02]));
  }
  alarm.add(rod(0.012, 0.08, 0x3d2a1a, [0, 0.36, 0]));
  alarm.position.set(-0.88, COUNTER_TOP, 0.62);
  alarm.rotation.y = 0.3;
  group.add(alarm);

  // An hourglass.
  const hourglass = new THREE.Group();
  for (const y of [0.015, 0.435]) hourglass.add(mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 8), WOOD_DARK, [0, y, 0]));
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * Math.PI * 2;
    hourglass.add(rod(0.012, 0.4, WOOD, [Math.cos(angle) * 0.105, 0.225, Math.sin(angle) * 0.105]));
  }
  hourglass.add(mesh(new THREE.CylinderGeometry(0.075, 0.012, 0.1, 10), 0xf2c46d, [0, 0.3, 0], false));
  hourglass.add(rod(0.006, 0.12, 0xf2c46d, [0, 0.18, 0]));
  hourglass.add(mesh(new THREE.ConeGeometry(0.08, 0.08, 10), 0xf2c46d, [0, 0.07, 0], false));
  const glassProfile = [[0.001, 0.03], [0.085, 0.05], [0.09, 0.12], [0.02, 0.225], [0.09, 0.33], [0.085, 0.4], [0.001, 0.42]].map(([r, y]) => new THREE.Vector2(r, y));
  const glass = new THREE.Mesh(new THREE.LatheGeometry(glassProfile, 12), hourglassGlass);
  hourglass.add(glass);
  hourglass.position.set(0.85, COUNTER_TOP, 0.6);
  group.add(hourglass);

  // The rooster stands on a straw bale behind the counter, so it is seen well.
  group.add(box(1.1, 0.15, 0.8, 0xe9c35a, [0, 0.425, -0.3]));

  // A bit of farm: a straw bale, loose straw and a little picket fence.
  group.add(box(0.75, 0.42, 0.48, 0xe9c35a, [1.95, 0.21, -0.35]));
  for (const x of [1.72, 2.18]) group.add(box(0.03, 0.43, 0.5, 0xc99a3a, [x, 0.21, -0.35], false));
  for (let i = 0; i < 9; i++) {
    const straw = box(0.22, 0.015, 0.025, 0xf0cf6a, [1.4 + (i % 3) * 0.3 + Math.sin(i * 3) * 0.1, 0.01, 0.2 + Math.floor(i / 3) * 0.22], false);
    straw.rotation.y = i * 1.3;
    group.add(straw);
  }
  const fence = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    fence.add(box(0.09, 0.55, 0.04, 0xfaf3e6, [0, 0.275, i * 0.3]));
    const top = mesh(new THREE.ConeGeometry(0.065, 0.1, 4), 0xfaf3e6, [0, 0.59, i * 0.3]);
    top.rotation.y = Math.PI / 4;
    fence.add(top);
  }
  for (const y of [0.16, 0.4]) fence.add(box(0.03, 0.07, 1.3, 0xe8dcc4, [-0.04, y, 0.6]));
  fence.position.set(-2.25, 0, -1.0);
  fence.rotation.y = 0.15;
  group.add(fence);

  const setHands = (date) => {
    const seconds = date.getSeconds() + date.getMilliseconds() / 1000;
    const minutes = date.getMinutes() + seconds / 60;
    const hours = (date.getHours() % 12) + minutes / 60;
    hourHand.rotation.z = -(hours / 12) * Math.PI * 2;
    minuteHand.rotation.z = -(minutes / 60) * Math.PI * 2;
    // The second hand ticks.
    secondHand.rotation.z = -(Math.floor(seconds) / 60) * Math.PI * 2;
  };
  setHands(now());

  const movers = [
    { object: hands, update: () => setHands(now()) },
    {
      object: vane,
      update(time) {
        vane.rotation.y = 0.6 + Math.sin(time * 0.23) * 0.9 + Math.sin(time * 0.9) * 0.08;
      },
    },
  ];
  const strings = buntingPair(group, [0xe2362b, 0xffffff, 0x3b82c4, 0xffd23f], 0x3b82c4, new THREE.Vector3(0.66, 3.55, -0.62));
  return { strings, movers, lanterns: [hangingLantern(group, [-1.25, 2.38, 1.08])] };
}

// --- Rabbit: jump and run -----------------------------------------------------------

// A carrot in the ground: only the top and the leaves show.
function carrotInGround(group, [x, y, z]) {
  group.add(mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.06, 6), 0xf28c28, [x, y + 0.02, z], false));
  for (const angle of [0, 2.1, 4.2]) {
    const leaf = mesh(new THREE.IcosahedronGeometry(0.06, 0), 0x3fa34d, [x + Math.cos(angle) * 0.04, y + 0.13, z + Math.sin(angle) * 0.04], false);
    leaf.scale.set(0.5, 1.6, 0.5);
    leaf.rotation.set(Math.sin(angle) * 0.4, 0, -Math.cos(angle) * 0.4);
    group.add(leaf);
  }
}

// A whole carrot, lying or standing; it points along -y before rotating.
function carrot(length) {
  const result = new THREE.Group();
  const root = mesh(new THREE.ConeGeometry(0.05, length, 7), 0xf28c28, [0, 0, 0]);
  root.rotation.x = Math.PI;
  result.add(root);
  for (const angle of [0, 2.1, 4.2]) {
    const leaf = mesh(new THREE.IcosahedronGeometry(0.045, 0), 0x3fa34d, [Math.cos(angle) * 0.025, length / 2 + 0.07, Math.sin(angle) * 0.025], false);
    leaf.scale.set(0.5, 1.8, 0.5);
    result.add(leaf);
  }
  return result;
}

function hurdle(group, [x, z], width, height) {
  for (const side of [-1, 1]) {
    group.add(rod(0.03, height, WOOD_DARK, [x + (side * width) / 2, height / 2, z]));
    group.add(box(0.1, 0.04, 0.16, WOOD_DARK, [x + (side * width) / 2, 0.02, z]));
  }
  const stripes = 4;
  for (let i = 0; i < stripes; i++) {
    group.add(box(width / stripes, 0.07, 0.07, i % 2 ? 0xffffff : 0xe2362b, [x - width / 2 + (i + 0.5) * (width / stripes), height * 0.85, z]));
  }
}

function decorateRabbit(group) {
  signOnRoof(group, 'sign-rabbit');
  counterTiles(group, ['carrot', 'hurdle', 'finish'], 0.46, 0.66);

  // A basket of carrots on the left of the counter.
  group.add(mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.18, 10), 0xc99a5a, [-0.92, COUNTER_TOP + 0.09, 0.6]));
  group.add(mesh(new THREE.TorusGeometry(0.2, 0.025, 4, 12), 0xa87a3e, [-0.92, COUNTER_TOP + 0.18, 0.6], false).rotateX(Math.PI / 2));
  [[-0.06, -0.04, 0.3], [0.06, 0.03, -0.25], [0, 0.07, 0.05], [-0.1, 0.06, -0.5]].forEach(([dx, dz, tilt]) => {
    const one = carrot(0.3);
    one.position.set(-0.92 + dx, COUNTER_TOP + 0.24, 0.6 + dz);
    one.rotation.z = tilt;
    group.add(one);
  });
  // A stopwatch for the timed runs.
  const watch = new THREE.Group();
  const body = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.07, 18), 0xdfe5ea, [0, 0, 0]);
  body.rotation.x = Math.PI / 2;
  watch.add(body);
  const face = toRegion(new THREE.CircleGeometry(0.125, 24), 'clock-face');
  face.position.z = 0.037;
  watch.add(face);
  watch.add(rod(0.03, 0.06, 0xb8c0c8, [0, 0.18, 0]));
  watch.add(box(0.08, 0.035, 0.05, 0xe2362b, [0, 0.225, 0], false));
  watch.position.set(0.85, COUNTER_TOP + 0.16, 0.62);
  watch.rotation.set(-0.35, -0.25, 0);
  group.add(watch);
  group.add(box(0.2, 0.06, 0.06, WOOD_DARK, [0.85, COUNTER_TOP + 0.03, 0.55]));

  // The rabbit sits on a carrot crate, so it looks over the counter.
  group.add(box(0.95, 0.3, 0.75, WOOD, [0, 0.5, -0.3]));
  for (const y of [0.42, 0.58]) group.add(box(0.97, 0.05, 0.77, WOOD_DARK, [0, y, -0.3], false));

  // A carrot patch on the left.
  group.add(box(1.05, 0.12, 1.6, 0x7a4f2c, [-2.35, 0.06, 0.1]));
  for (const x of [-2.64, -2.06]) group.add(box(0.07, 0.16, 1.62, WOOD, [x, 0.08, 0.1]));
  for (let row = 0; row < 4; row++) {
    for (const x of [-2.5, -2.2]) carrotInGround(group, [x + (row % 2) * 0.05, 0.12, -0.5 + row * 0.38]);
  }
  // One pulled carrot lies next to the patch.
  const pulled = carrot(0.32);
  pulled.position.set(-1.7, 0.06, 1.15);
  pulled.rotation.set(0, 0.6, Math.PI / 2);
  group.add(pulled);

  // A little course on the right: a grass hill, two hurdles and the finish flag.
  const hill = mesh(new THREE.SphereGeometry(0.55, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0x5cbf4a, [2.35, 0, -0.75]);
  hill.scale.y = 0.55;
  group.add(hill);
  hurdle(group, [2.35, 0.1], 0.62, 0.42);
  hurdle(group, [2.35, 0.75], 0.62, 0.34);
  group.add(rod(0.03, 1.3, 0xe8e2d4, [2.75, 0.65, 1.35]));
  group.add(ball(0.05, 0xffd23f, [2.75, 1.33, 1.35], true));
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < 4; column++) {
      group.add(box(0.12, 0.12, 0.015, (row + column) % 2 ? 0x2a2a2a : 0xffffff, [2.83 + column * 0.12, 1.2 - row * 0.12, 1.35], false));
    }
  }

  const strings = buntingPair(group, [0xf28c28, 0x5cb85c, 0xffd23f, 0xffffff], 0x5cb85c);
  const halos = fairyLights(group, [0xf28c28, 0x7ed957, 0xffd23f, 0xffffff]);
  return { strings, halos, lanterns: [hangingLantern(group, [-1.25, 2.38, 1.08])] };
}

// --- Parrot: words in the practice language ----------------------------------------

// A flag that waves on a pole: the cloth turns a little around the pole.
// `stripes` are [colour, y, height] across, `cross` an optional upright [colour, x, width].
function wavingFlag([x, y, z], side, { background, stripes = [], cross = null }, phase) {
  const flag = new THREE.Group();
  const width = 0.54;
  const height = 0.34;
  const cloth = new THREE.Group();
  cloth.add(box(width, height, 0.02, background, [(side * width) / 2, 0, 0], false));
  for (const [color, top, size] of stripes) {
    cloth.add(box(width, size, 0.026, color, [(side * width) / 2, height / 2 - top - size / 2, 0], false));
  }
  if (cross) {
    const [color, left, size] = cross;
    cloth.add(box(size, height, 0.03, color, [side * (left + size / 2), 0, 0], false));
  }
  const object = new THREE.Group();
  for (const part of mergeByMaterial(cloth, { castShadow: true })) object.add(part);
  flag.add(object);
  flag.position.set(x, y, z);
  return {
    object: flag,
    update(time) {
      object.rotation.y = Math.sin(time * 1.8 + phase) * 0.25;
      object.rotation.x = Math.sin(time * 2.6 + phase) * 0.05;
    },
  };
}

const GERMAN_FLAG = { background: 0x1f1f1f, stripes: [[0xdd2b1f, 0.113, 0.114], [0xffce00, 0.227, 0.113]] };
const SWEDISH_FLAG = { background: 0x006aa7, stripes: [[0xfecc00, 0.136, 0.068]], cross: [0xfecc00, 0.17, 0.068] };

// A word card lying on the counter, its picture on top.
function wordCard(group, name, [x, y, z], rotationY) {
  const card = new THREE.Group();
  card.add(box(0.3, 0.02, 0.3, 0xfaf5ec, [0, 0.01, 0], false));
  const face = picture(name, 0.28, 0.28, [0, 0.021, 0]);
  face.rotation.x = -Math.PI / 2;
  card.add(face);
  card.position.set(x, y, z);
  card.rotation.y = rotationY;
  group.add(card);
}

// A banana for the parrot: a bent row of little yellow pieces.
function banana(group, [x, y, z], rotationY) {
  const bunch = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const angle = -0.6 + i * 0.4;
    const piece = mesh(new THREE.CapsuleGeometry(0.035, 0.07, 2, 6), 0xf7d038, [Math.sin(angle) * 0.14, Math.cos(angle) * 0.06, 0], false);
    piece.rotation.z = -angle - Math.PI / 2;
    bunch.add(piece);
  }
  bunch.add(mesh(new THREE.SphereGeometry(0.025, 5, 4), 0x6b4a2e, [Math.sin(-0.8) * 0.16, 0.02, 0], false));
  bunch.position.set(x, y, z);
  bunch.rotation.y = rotationY;
  group.add(bunch);
}

// A palm in a pot, with big drooping leaves.
function pottedPalm(group, [x, z]) {
  group.add(mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.34, 8), 0xc8643c, [x, 0.17, z]));
  group.add(mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.06, 8), 0xd97a4e, [x, 0.34, z]));
  for (let i = 0; i < 5; i++) {
    group.add(mesh(new THREE.CylinderGeometry(0.06 - i * 0.006, 0.07 - i * 0.006, 0.26, 6), i % 2 ? 0x8a5a33 : 0x9e6b3f, [x + i * 0.02, 0.48 + i * 0.25, z]));
  }
  const top = [x + 0.1, 1.72, z];
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const leaf = mesh(new THREE.IcosahedronGeometry(0.2, 0), i % 2 ? 0x3fae5a : 0x2f9e57, [top[0] + Math.cos(angle) * 0.32, top[1] - 0.08, top[2] + Math.sin(angle) * 0.32]);
    leaf.scale.set(2.2, 0.25, 0.7);
    leaf.rotation.set(0, -angle, -0.45);
    group.add(leaf);
  }
  group.add(ball(0.07, 0x6b4a2e, [top[0] - 0.05, top[1] - 0.12, top[2] + 0.08], true));
  group.add(ball(0.07, 0x6b4a2e, [top[0] + 0.07, top[1] - 0.14, top[2] + 0.05], true));
}

function decorateParrot(group) {
  signOnRoof(group, 'sign-parrot');
  ['flag-de', 'card-dog', 'flag-sv'].forEach((name, i) => group.add(picture(name, 0.46, 0.46, [-0.66 + i * 0.66, 0.54, COUNTER_FRONT])));

  // Word cards on the counter, a little pile on the left and one on the right.
  wordCard(group, 'card-apple', [-0.98, COUNTER_TOP, 0.58], 0.25);
  wordCard(group, 'card-dog', [-0.94, COUNTER_TOP + 0.02, 0.62], -0.2);
  wordCard(group, 'card-apple', [0.62, COUNTER_TOP, 0.7], -0.15);
  banana(group, [0.98, COUNTER_TOP + 0.05, 0.55], 0.4);

  // A parrot's play stand on the right: a T-perch with a hanging ring.
  const play = [2.15, -0.35];
  group.add(mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.08, 10), WOOD_DARK, [play[0], 0.04, play[1]]));
  group.add(rod(0.04, 1.7, WOOD, [play[0], 0.85, play[1]]));
  group.add(rod(0.035, 0.9, WOOD, [play[0], 1.7, play[1]], 'x'));
  group.add(rod(0.03, 0.55, WOOD, [play[0], 1.15, play[1]], 'x'));
  for (const side of [-1, 1]) group.add(ball(0.05, side < 0 ? 0xe2362b : 0x2f7fd8, [play[0] + side * 0.45, 1.7, play[1]], true));
  group.add(rod(0.008, 0.36, 0x9a9a9a, [play[0] + 0.3, 1.52, play[1]]));
  const ring = mesh(new THREE.TorusGeometry(0.13, 0.018, 5, 16), 0xf7c531, [play[0] + 0.3, 1.21, play[1]]);
  group.add(ring);
  group.add(mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.08, 10), 0x2f7fd8, [play[0] - 0.25, 1.2, play[1]]));

  pottedPalm(group, [-2.2, -0.3]);
  flowerPot(group, [1.65, 1.15], [0xe2362b, 0xf7c531, 0x2f7fd8, 0xffffff, 0xe2362b]);

  const strings = buntingPair(group, [0xe2362b, 0xf7c531, 0x2f7fd8, 0x3fae5a], 0xf2e8d5);
  const flags = [
    wavingFlag([-2.05, 1.98, 1.15], -1, GERMAN_FLAG, 0),
    wavingFlag([2.05, 1.98, 1.15], 1, SWEDISH_FLAG, 1.3),
  ];
  const halos = fairyLights(group, [0xe2362b, 0xf7c531, 0x2f7fd8, 0x3fae5a]);
  return { strings, movers: flags, halos, lanterns: [hangingLantern(group, [-1.25, 2.38, 1.08])] };
}

// --- Elephant: memory ---------------------------------------------------------------

// A memory card lying on the counter, face down or face up.
function memoryCard(group, motif, [x, z], rotationY = 0) {
  const card = new THREE.Group();
  card.add(box(0.22, 0.012, 0.22, 0xffffff, [0, 0.006, 0], false));
  const face = picture(`memory-${motif ?? 'back'}`, 0.22, 0.22, [0, 0.0125, 0]);
  face.rotation.x = -Math.PI / 2;
  card.add(face);
  card.position.set(x, COUNTER_TOP, z);
  card.rotation.y = rotationY;
  group.add(card);
}

// A peanut: two little lumps.
function peanut(group, [x, y, z], rotationY) {
  const nut = new THREE.Group();
  nut.add(ball(0.035, 0xd9a55b, [-0.028, 0, 0]));
  nut.add(ball(0.032, 0xd9a55b, [0.028, 0.003, 0]));
  nut.position.set(x, y, z);
  nut.rotation.y = rotationY;
  group.add(nut);
}

function decorateElephant(group) {
  signOnRoof(group, 'sign-elephant');
  ['back', 'star', 'back', 'star'].forEach((motif, i) => group.add(picture(`memory-${motif}`, 0.4, 0.4, [-0.75 + i * 0.5, 0.54, COUNTER_FRONT])));

  // A little memory game on the counter: one pair found, the other cards face down.
  memoryCard(group, 'heart', [-1.1, 0.5], 0.08);
  memoryCard(group, null, [-0.84, 0.52], -0.05);
  memoryCard(group, null, [-1.1, 0.78], -0.1);
  memoryCard(group, 'heart', [-0.84, 0.8], 0.12);
  memoryCard(group, null, [0.7, 0.5], -0.1);
  memoryCard(group, 'sun', [0.96, 0.52], 0.06);
  memoryCard(group, null, [0.84, 0.8], 0.15);

  // A bowl of peanuts on the counter.
  const bowl = mesh(new THREE.CylinderGeometry(0.16, 0.1, 0.1, 12), 0x5aa9e6, [-0.5, COUNTER_TOP + 0.05, 0.62]);
  group.add(bowl);
  for (const [dx, dz, rotation] of [[-0.06, -0.03, 0.3], [0.05, 0.02, -0.6], [0, 0.07, 1.2], [-0.02, -0.08, 2], [0.07, -0.06, 0.9]]) {
    peanut(group, [-0.5 + dx, COUNTER_TOP + 0.11, 0.62 + dz], rotation);
  }

  // A sack of peanuts beside the stand, some spilled on the ground.
  const sack = [-1.9, 0.4];
  const bag = mesh(new THREE.IcosahedronGeometry(0.34, 1), 0xc9a26b, [sack[0], 0.3, sack[1]]);
  bag.scale.set(1, 1.15, 0.9);
  group.add(bag);
  group.add(mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.12, 8), 0xb38d58, [sack[0], 0.66, sack[1]]));
  group.add(mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 8), 0xd9a55b, [sack[0], 0.725, sack[1]], false));
  for (const [dx, dz, rotation] of [[0.4, 0.25, 0.4], [0.5, 0.05, -1], [0.3, 0.45, 2.2], [0.62, 0.35, 0.8]]) {
    peanut(group, [sack[0] + dx, 0.035, sack[1] + dz], rotation);
  }

  // A water tub on the right: elephants love a shower.
  const tub = [1.9, 0.1];
  group.add(mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.34, 14), 0x8a5a33, [tub[0], 0.17, tub[1]]));
  for (const y of [0.08, 0.26]) group.add(mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.04, 14), 0x5c6670, [tub[0], y, tub[1]], false));
  group.add(mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.02, 14), 0x5ec8f2, [tub[0], 0.33, tub[1]], false));
  for (const [dx, dz, r] of [[0.12, 0.05, 0.05], [-0.1, -0.08, 0.04], [0.02, 0.15, 0.035]]) {
    group.add(ball(r, 0xbfeaff, [tub[0] + dx, 0.37, tub[1] + dz]));
  }

  const halos = fairyLights(group, [0x9fb3d1, 0xffd23f, 0xff8fb8, 0x8dcf6a]);
  return { halos, lanterns: [hangingLantern(group, [-1.25, 2.38, 1.08])] };
}

// --- Frog: repeating tunes ----------------------------------------------------------

const XYLOPHONE_COLORS = [0x4fbf4a, 0xf5c518, 0x3b8beb, 0xe8553e, 0x9b5de5, 0xff9f1c];

// A lily pad lying flat, with its notch; `y` is the height of its top.
function lilyPad(group, [x, y, z], radius, rotationY = 0) {
  const pad = mesh(new THREE.CylinderGeometry(radius, radius, 0.03, 14, 1, false, 0.3, Math.PI * 2 - 0.6), 0x4fae45, [x, y - 0.015, z], false);
  pad.rotation.y = rotationY;
  group.add(pad);
}

// A floating music note that bobs and sways; it is its own small mesh.
function floatingNote(at, color, phase) {
  const note = new THREE.Group();
  const head = mesh(new THREE.SphereGeometry(0.07, 8, 6), color, [0, 0, 0], false);
  head.scale.set(1.25, 0.9, 0.7);
  note.add(head);
  note.add(rod(0.014, 0.26, color, [0.07, 0.13, 0]));
  const flag = box(0.09, 0.035, 0.025, color, [0.11, 0.24, 0], false);
  flag.rotation.z = -0.6;
  note.add(flag);
  const object = new THREE.Group();
  for (const part of mergeByMaterial(note, { castShadow: false })) object.add(part);
  return {
    object,
    update(time) {
      object.position.set(at.x + Math.sin(time * 0.8 + phase) * 0.06, at.y + Math.sin(time * 1.6 + phase) * 0.08, at.z);
      object.rotation.z = Math.sin(time * 1.3 + phase) * 0.25;
    },
  };
}

function decorateFrog(group) {
  signOnRoof(group, 'sign-frog');

  // A little xylophone on the counter: one bar per frog colour, longest on the left.
  const xylophone = new THREE.Group();
  for (const side of [-1, 1]) xylophone.add(box(0.05, 0.05, 0.62, WOOD_DARK, [0, 0.025, side * 0.1]).rotateY(Math.PI / 2));
  XYLOPHONE_COLORS.forEach((color, i) => {
    const length = 0.3 - i * 0.025;
    xylophone.add(box(0.075, 0.03, length, color, [-0.24 + i * 0.096, 0.065, 0]));
  });
  xylophone.position.set(-0.75, COUNTER_TOP, 0.62);
  xylophone.rotation.y = 0.15;
  group.add(xylophone);
  for (const [dx, tilt] of [[-0.12, 0.5], [0.08, -0.4]]) {
    const mallet = rod(0.012, 0.3, WOOD, [-0.55 + dx, COUNTER_TOP + 0.02, 0.85], 'x');
    mallet.rotation.y = tilt;
    group.add(mallet);
    group.add(ball(0.035, 0xe8553e, [-0.55 + dx + Math.cos(tilt) * 0.15, COUNTER_TOP + 0.03, 0.85 - Math.sin(tilt) * 0.15], true));
  }

  // A small hand drum on the right of the counter.
  group.add(mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.2, 12), 0xd63a3a, [0.85, COUNTER_TOP + 0.1, 0.6]));
  group.add(mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.02, 12), 0xfff6e0, [0.85, COUNTER_TOP + 0.205, 0.6], false));
  for (const y of [0.03, 0.17]) group.add(mesh(new THREE.TorusGeometry(0.15, 0.012, 4, 14), 0xffd23f, [0.85, COUNTER_TOP + y, 0.6], false).rotateX(Math.PI / 2));

  // A little pond on the left, with lily pads, a water lily and reeds.
  const pond = [-2.3, 0.45];
  group.add(mesh(new THREE.CylinderGeometry(0.78, 0.82, 0.06, 18), 0x9aa3ad, [pond[0], 0.03, pond[1]]));
  group.add(mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.04, 18), 0x52c7e0, [pond[0], 0.05, pond[1]], false));
  lilyPad(group, [pond[0] - 0.25, 0.08, pond[1] + 0.2], 0.2, 0.4);
  lilyPad(group, [pond[0] + 0.28, 0.08, pond[1] - 0.15], 0.24, 2.2);
  lilyPad(group, [pond[0] + 0.05, 0.08, pond[1] + 0.45], 0.14, 4);
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const petal = ball(0.05, 0xffb3c7, [pond[0] + 0.28 + Math.cos(angle) * 0.06, 0.11, pond[1] - 0.15 + Math.sin(angle) * 0.06]);
    petal.scale.set(1, 0.6, 1);
    group.add(petal);
  }
  group.add(ball(0.035, 0xffd23f, [pond[0] + 0.28, 0.13, pond[1] - 0.15]));
  for (const [dx, dz, height] of [[-0.55, -0.45, 0.8], [-0.4, -0.6, 0.62], [-0.68, -0.25, 0.55]]) {
    group.add(rod(0.018, height, 0x3f9a3c, [pond[0] + dx, height / 2, pond[1] + dz]));
    group.add(mesh(new THREE.CapsuleGeometry(0.04, 0.14, 2, 6), 0x8a5a33, [pond[0] + dx, height - 0.05, pond[1] + dz]));
  }

  // A big drum on the right, with two sticks on top.
  const drum = [2.2, 0.2];
  group.add(mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.5, 14), 0x2b55a8, [drum[0], 0.25, drum[1]]));
  group.add(mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.025, 14), 0xfff6e0, [drum[0], 0.51, drum[1]], false));
  for (const y of [0.03, 0.47]) group.add(mesh(new THREE.TorusGeometry(0.385, 0.022, 4, 16), 0xffd23f, [drum[0], y, drum[1]], false).rotateX(Math.PI / 2));
  for (const [dz, turn] of [[-0.08, 0.3], [0.08, -0.25]]) {
    const stick = rod(0.016, 0.5, WOOD, [drum[0], 0.55, drum[1] + dz], 'x');
    stick.rotation.y = turn;
    group.add(stick);
  }
  lilyPad(group, [1.7, 0.02, 1.15], 0.22, 1);
  flowerPot(group, [2.45, 1.2], [0xffb3c7, 0xffffff, 0xffd23f, 0xffb3c7, 0xffffff]);

  const notes = [
    floatingNote(new THREE.Vector3(-0.75, COUNTER_TOP + 0.55, 0.6), 0xe8553e, 0),
    floatingNote(new THREE.Vector3(-2.0, 1.05, 0.3), 0x3b82f6, 2.1),
    floatingNote(new THREE.Vector3(2.2, 1.15, 0.2), 0x8e5bd0, 4.2),
  ];
  const strings = buntingPair(group, [0x4fbf4a, 0xf5c518, 0x3b8beb, 0xe8553e], 0x2e9e6a);
  const halos = fairyLights(group, [0x4fbf4a, 0xf5c518, 0x3b8beb, 0xe8553e, 0x9b5de5]);
  return { strings, movers: notes, halos, lanterns: [hangingLantern(group, [-1.25, 2.38, 1.08])] };
}

const hourglassGlass = new THREE.MeshStandardMaterial({ color: 0xe6f6ff, transparent: true, opacity: 0.35, roughness: 0.1, depthWrite: false });

// What the files in standDecor/ may use, handed to them so they need not import
// this file: drawing on the atlas canvas ...
const CANVAS_KIT = { TILE, FONT, EMOJI_FONT, css, roundRect, glyph, star, heart, ellipse, signBoard, tileBackground };
// ... and building the stand's decoration.
const DECOR_KIT = {
  THREE,
  mergeByMaterial,
  picture,
  material,
  mesh,
  box,
  ball,
  rod,
  WOOD,
  WOOD_DARK,
  COUNTER_TOP,
  COUNTER_FRONT,
  lampGlass,
  hangingLantern,
  signOnRoof,
  fairyLights,
  bunting,
  buntingPair,
  flowerPot,
};

const DECORATORS = {
  fox: decorateFox,
  owl: decorateOwl,
  octopus: decorateOctopus,
  bear: decorateBear,
  chameleon: decorateChameleon,
  bee: decorateBee,
  rooster: decorateRooster,
  rabbit: decorateRabbit,
  elephant: decorateElephant,
  frog: decorateFrog,
  parrot: decorateParrot,
  ...Object.fromEntries(Object.entries(AREAS).map(([animal, { stand }]) => [animal, (group, options) => stand.decorate(group, DECOR_KIT, options)])),
};

// Adds the decoration of stand `id` to `group`. Returns the moving parts
// (swaying bunting, clock hands, ...: to keep apart from the merged static
// parts), and where its lights are. `now()` gives the current date and time.
export function decorateStand(id, group, { now = () => new Date() } = {}) {
  const { strings = [], movers = [], halos = [], lanterns = [] } = DECORATORS[id](group, { now });
  const moving = [...strings, ...movers];
  for (const part of moving) group.add(part.object);
  return {
    moving: moving.map((part) => part.object),
    halos,
    lanterns,
    update(time) {
      for (const part of moving) part.update(time);
    },
  };
}
