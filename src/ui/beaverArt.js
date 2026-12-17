// Drawing for the beaver's puzzles: the scenes of minigames/beaver/pictures.js on a
// canvas, and the outline of a puzzle piece with its tabs and holes.
import { FIELD } from '../minigames/beaver/pictures.js';
import { TAB_SIZE } from '../minigames/beaver/puzzle.js';

// The pictures are drawn once at this size; pieces and the frame take their parts.
export const PICTURE_WIDTH = 1200;
export const PICTURE_HEIGHT = 900;

const EMOJI_FONT = (size) => `${size}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;

function roundRect(context, x, y, width, height, radius) {
  context.beginPath();
  if (radius <= 0) return context.rect(x, y, width, height);
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

function drawShape(context, [kind, ...args]) {
  if (kind === 'sky') {
    const [top, bottom, height] = args;
    const gradient = context.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, top);
    gradient.addColorStop(1, bottom);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, height);
    return;
  }
  if (kind === 'rect') {
    const [x, y, width, height, color, radius = 0] = args;
    roundRect(context, x, y, width, height, radius);
    context.fillStyle = color;
    context.fill();
    return;
  }
  if (kind === 'ellipse') {
    const [x, y, rx, ry, color] = args;
    context.beginPath();
    context.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    context.fillStyle = color;
    context.fill();
    return;
  }
  if (kind === 'poly') {
    const [points, color] = args;
    context.beginPath();
    points.forEach(([x, y], i) => (i ? context.lineTo(x, y) : context.moveTo(x, y)));
    context.closePath();
    context.fillStyle = color;
    context.fill();
    return;
  }
  if (kind === 'rainbow') {
    const [x, y, radius, width] = args;
    ['#e74c3c', '#ff9f1c', '#ffd23f', '#2bb673', '#3b82f6', '#8e5bd0'].forEach((color, i) => {
      context.beginPath();
      context.arc(x, y, radius - i * (width / 6), Math.PI, 0);
      context.lineWidth = width / 6 + 0.5;
      context.strokeStyle = color;
      context.stroke();
    });
  }
}

// A canvas with the whole picture.
export function renderPicture(picture) {
  const canvas = document.createElement('canvas');
  canvas.width = PICTURE_WIDTH;
  canvas.height = PICTURE_HEIGHT;
  const context = canvas.getContext('2d');
  context.scale(PICTURE_WIDTH / FIELD.width, PICTURE_HEIGHT / FIELD.height);
  for (const shape of picture.background) drawShape(context, shape);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = '#000000';
  for (const [emoji, x, y, size] of picture.items) {
    context.font = EMOJI_FONT(size);
    context.fillText(emoji, x, y + size * 0.06);
  }
  return canvas;
}

// One side of a piece from (x0, y0) to (x1, y1), going clockwise around the piece.
// `side` is 0 (flat), 1 (a tab outwards) or -1 (a hole); `depth` how far a tab sticks out.
function edge(context, x0, y0, x1, y1, side, depth) {
  if (side === 0) return context.lineTo(x1, y1);
  const length = Math.hypot(x1 - x0, y1 - y0);
  const ux = (x1 - x0) / length;
  const uy = (y1 - y0) / length;
  // Outwards, for a clockwise path on a screen (y down).
  const nx = uy;
  const ny = -ux;
  const at = (along, out) => [x0 + ux * along * length + nx * out * depth * side, y0 + uy * along * length + ny * out * depth * side];
  context.lineTo(...at(0.36, 0));
  context.bezierCurveTo(...at(0.42, 0.3), ...at(0.3, 0.95), ...at(0.5, 0.95));
  context.bezierCurveTo(...at(0.7, 0.95), ...at(0.58, 0.3), ...at(0.64, 0));
  context.lineTo(x1, y1);
}

// The outline of a piece whose cell is (x, y, width, height), as the current path.
export function piecePath(context, x, y, width, height, edges) {
  const depth = TAB_SIZE * Math.min(width, height);
  context.beginPath();
  context.moveTo(x, y);
  edge(context, x, y, x + width, y, edges.top, depth);
  edge(context, x + width, y, x + width, y + height, edges.right, depth);
  edge(context, x + width, y + height, x, y + height, edges.bottom, depth);
  edge(context, x, y + height, x, y, edges.left, depth);
  context.closePath();
}

export function cellSize(cols, rows) {
  const width = PICTURE_WIDTH / cols;
  const height = PICTURE_HEIGHT / rows;
  return { width, height, margin: TAB_SIZE * Math.min(width, height) };
}

// A canvas with one piece, its tabs included, cut out of `pictureCanvas`.
export function renderPiece(pictureCanvas, id, cols, rows, edges) {
  const { width, height, margin } = cellSize(cols, rows);
  const col = id % cols;
  const row = Math.floor(id / cols);
  const canvas = document.createElement('canvas');
  // Half resolution is plenty for the tray.
  const scale = 0.5;
  canvas.width = Math.round((width + 2 * margin) * scale);
  canvas.height = Math.round((height + 2 * margin) * scale);
  const context = canvas.getContext('2d');
  context.scale(scale, scale);
  piecePath(context, margin, margin, width, height, edges);
  context.save();
  context.clip();
  context.drawImage(pictureCanvas, margin - col * width, margin - row * height);
  context.restore();
  context.lineJoin = 'round';
  context.lineWidth = 10;
  context.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  context.stroke();
  context.lineWidth = 3;
  context.strokeStyle = 'rgba(90, 55, 20, 0.55)';
  context.stroke();
  return canvas;
}
