// The rabbit and everything it meets, painted pixel by pixel in code (no image files).
// Each sprite is { canvas, ax, ay }: the anchor (ax, ay) is the pixel that sits on
// the thing's position in the world, usually the middle of its feet.
import { createGrid, ellipse, line, mirror, outline, polygon, rect, recolour, set, shaded, toCanvas } from './pixels.js';

const INK = '#3a2430';

// --- The rabbit ---------------------------------------------------------------

const FUR = '#d89a5e';
const FUR_SHADE = '#b06f3a';
const CREAM = '#fbe8c8';
const EAR_PINK = '#f19db0';
const EYE = '#22141c';
const NOSE = '#e0587a';
const BLUSH = '#f4a3a8';
const TAIL = '#fffaf0';

const RABBIT_SIZE = 28;
const RABBIT_ANCHOR = { ax: 14, ay: 26 };

// A pose: where the parts are, in a 28 x 28 frame with the feet on row 25.
const BASE_POSE = {
  body: [12, 20.5, 6.8, 5, 0],
  belly: [14.5, 21.5, 3.4, 2.8],
  head: [18.5, 13.5, 5.2, 4.7],
  ears: [[15, 6, -0.35], [17.2, 5.6, -0.12]],
  earSize: [1.9, 5.4],
  tail: [5, 18.5, 2.5],
  feet: [[10, 25, 3.6, 1.4, 0], [17.5, 25, 1.7, 1.3, 0]],
  eye: 'open',
  arms: null,
};

const pose = (changes) => ({ ...BASE_POSE, ...changes });

const RABBIT_POSES = {
  idle: pose({}),
  blink: pose({ eye: 'closed' }),
  run0: pose({
    body: [12.5, 20, 7.4, 4.6, -0.12], belly: [15, 21, 3.6, 2.4], head: [19.5, 14.5, 5.2, 4.6],
    ears: [[14.5, 8, -0.95], [16.5, 7.2, -0.8]], tail: [5, 17.5, 2.4],
    feet: [[5, 23.5, 3.4, 1.3, 0.5], [22.5, 23, 2.2, 1.3, -0.3]],
  }),
  run1: pose({
    body: [13, 19, 7, 4.8, 0], belly: [15.5, 20, 3.4, 2.6], head: [19.8, 13, 5.2, 4.6],
    ears: [[15, 6.6, -0.85], [17, 5.8, -0.7]], tail: [5.6, 16.8, 2.4],
    feet: [[11, 24, 3.4, 1.3, 0], [15.5, 24.2, 1.8, 1.3, 0]],
  }),
  run2: pose({
    body: [12.5, 20.5, 7.4, 4.6, 0.1], belly: [15, 21.5, 3.6, 2.4], head: [19.5, 15, 5.2, 4.6],
    ears: [[14.5, 8.6, -1.05], [16.5, 7.8, -0.9]], tail: [5.2, 18.5, 2.4],
    feet: [[8, 22.5, 3.2, 1.3, -0.4], [19.5, 25, 1.9, 1.3, 0]],
  }),
  run3: pose({
    body: [13, 19.5, 7, 4.8, 0], belly: [15.5, 20.5, 3.4, 2.6], head: [19.8, 13.5, 5.2, 4.6],
    ears: [[15, 7, -0.9], [17, 6.2, -0.75]], tail: [5.6, 17.3, 2.4],
    feet: [[12, 24.5, 3.4, 1.3, 0], [16.5, 24.5, 1.8, 1.3, 0]],
  }),
  jump: pose({
    body: [12.5, 18.5, 7.6, 4.4, -0.45], belly: [15, 19, 3.6, 2.3], head: [19.5, 11, 5.2, 4.6],
    ears: [[14.2, 5, -1.1], [16, 4, -0.95]], tail: [5, 20, 2.4],
    feet: [[6.5, 24, 3.6, 1.3, 0.75], [23, 17.5, 2, 1.3, -0.6]],
  }),
  fall: pose({
    body: [12.5, 18.5, 7, 4.8, 0.2], belly: [15, 19.5, 3.4, 2.5], head: [19.5, 13, 5.2, 4.6],
    ears: [[15, 5, -0.15], [17.4, 4.6, 0.1]], tail: [5.5, 16, 2.4],
    feet: [[10, 24.5, 3.4, 1.3, -0.3], [20.5, 23.5, 1.9, 1.3, 0.3]],
  }),
  hurt: pose({
    body: [13, 20.5, 6.8, 5, 0], head: [18.5, 14, 5.2, 4.7], eye: 'x',
    ears: [[13, 10, -1.5], [14.5, 9, -1.35]],
  }),
  sad: pose({ eye: 'closed', ears: [[13.5, 10, -1.45], [15, 9.4, -1.3]] }),
  cheer0: pose({
    body: [14, 19.5, 5.4, 6.4, 0], belly: [14.5, 20.5, 3, 4], head: [14.5, 10.5, 5.2, 4.7],
    ears: [[12, 3, -0.2], [16.5, 2.8, 0.2]], tail: null, eye: 'happy',
    feet: [[11, 25, 2.6, 1.4, 0], [17.5, 25, 2.6, 1.4, 0]], arms: [[8, 12, -0.7], [21, 12, 0.7]],
  }),
  cheer1: pose({
    body: [14, 17.5, 5.4, 6.4, 0], belly: [14.5, 18.5, 3, 4], head: [14.5, 8.5, 5.2, 4.7],
    ears: [[11.5, 1.4, -0.35], [17, 1.2, 0.35]], tail: null, eye: 'happy',
    feet: [[11, 23.5, 2.4, 1.4, 0.3], [17.5, 23.5, 2.4, 1.4, -0.3]], arms: [[7.5, 8, -0.45], [21.5, 8, 0.45]],
  }),
};

function paintRabbit(p) {
  const g = createGrid(RABBIT_SIZE, RABBIT_SIZE);
  const [earW, earH] = p.earSize;
  const front = p.eye === 'happy'; // the cheering rabbit looks at the child
  // Back ear, tail and back foot behind the body.
  const [bx, by, ba] = p.ears[0];
  ellipse(g, bx, by, earW, earH, FUR_SHADE, ba);
  if (p.tail) ellipse(g, p.tail[0], p.tail[1], p.tail[2], p.tail[2], TAIL);
  const [backFoot, frontFoot] = p.feet;
  shaded(g, backFoot[0], backFoot[1], backFoot[2], backFoot[3], FUR, FUR_SHADE, backFoot[4]);
  shaded(g, p.body[0], p.body[1], p.body[2], p.body[3], FUR, FUR_SHADE, p.body[4]);
  ellipse(g, p.belly[0], p.belly[1], p.belly[2], p.belly[3], CREAM, p.body[4]);
  shaded(g, frontFoot[0], frontFoot[1], frontFoot[2], frontFoot[3], CREAM, FUR_SHADE, frontFoot[4]);
  if (p.arms) for (const [ax, ay, aa] of p.arms) shaded(g, ax, ay, 1.6, 3, FUR, FUR_SHADE, aa);
  const [hx, hy, hrx, hry] = p.head;
  shaded(g, hx, hy, hrx, hry, FUR, FUR_SHADE);
  // Front ear with its pink inside.
  const [fx, fy, fa] = p.ears[1];
  ellipse(g, fx, fy, earW, earH, FUR, fa);
  ellipse(g, fx + Math.sin(fa) * 0.3, fy + 0.6, earW - 1.05, earH - 1.6, EAR_PINK, fa);
  if (front) {
    ellipse(g, bx + 0.2, by + 0.6, earW - 1.05, earH - 1.6, EAR_PINK, ba);
    ellipse(g, hx, hy + 2.2, 2.6, 1.6, CREAM);
  } else {
    ellipse(g, hx + 2.6, hy + 1.6, 2.3, 1.7, CREAM);
  }
  outline(g, INK);

  // Face.
  const eyes = front ? [[hx - 2.6, hy - 0.6], [hx + 1.6, hy - 0.6]] : [[hx + 0.6, hy - 1]];
  for (const [ex, ey] of eyes) {
    if (p.eye === 'open') {
      rect(g, Math.floor(ex), Math.floor(ey), 2, 2, EYE);
      set(g, ex, ey, '#ffffff');
    } else if (p.eye === 'x') {
      set(g, ex, ey, EYE);
      set(g, ex + 1, ey + 1, EYE);
      set(g, ex + 1, ey, EYE);
      set(g, ex, ey + 1, EYE);
    } else if (p.eye === 'happy') {
      set(g, ex, ey + 1, EYE);
      set(g, ex + 1, ey, EYE);
      set(g, ex + 2, ey + 1, EYE);
    } else {
      set(g, ex, ey + 1, EYE);
      set(g, ex + 1, ey + 1, EYE);
    }
  }
  if (front) {
    set(g, hx, hy + 1.2, NOSE);
    set(g, hx - 0.2, hy + 2.6, EYE);
    set(g, hx + 0.8, hy + 2.6, EYE);
    set(g, hx - 3.6, hy + 1.6, BLUSH);
    set(g, hx + 3.2, hy + 1.6, BLUSH);
  } else {
    set(g, hx + hrx - 0.4, hy + 0.4, NOSE);
    set(g, hx + 1, hy + 2, BLUSH);
    set(g, hx + 2, hy + 2, BLUSH);
  }
  return g;
}

// --- Carrots --------------------------------------------------------------------

const CARROT = { body: '#f27d2a', shade: '#c85418', light: '#ffb15c', leaf: '#4fb548', leafDark: '#2e7d32', ink: '#5a2a14' };
const GOLD = { '#f27d2a': '#f7c531', '#c85418': '#c98d12', '#ffb15c': '#fff0a0', '#4fb548': '#f7dd6a', '#2e7d32': '#c98d12', '#5a2a14': '#6b4508' };

function paintCarrot() {
  const g = createGrid(12, 16);
  ellipse(g, 4.5, 3.5, 1.4, 3, CARROT.leafDark, -0.5);
  ellipse(g, 7.5, 3.5, 1.4, 3, CARROT.leafDark, 0.5);
  ellipse(g, 6, 2.8, 1.4, 3, CARROT.leaf, 0);
  polygon(g, [[2.5, 6], [9.5, 6], [6.8, 15], [5.2, 15]], CARROT.shade);
  polygon(g, [[3, 6], [8.6, 6], [6.2, 14], [5, 14]], CARROT.body);
  rect(g, 4, 6, 1, 4, CARROT.light);
  outline(g, CARROT.ink);
  set(g, 7, 8, CARROT.shade);
  set(g, 6, 11, CARROT.shade);
  set(g, 5, 9, CARROT.shade);
  return g;
}

// --- Traps ------------------------------------------------------------------------

function paintHog(frame) {
  const g = createGrid(20, 14);
  const step = frame ? 1 : 0;
  for (let i = 0; i < 7; i++) polygon(g, [[3 + i * 1.9, 7], [5 + i * 1.9 - step * 0.3, 1 + (i % 2)], [6.5 + i * 1.9, 7]], '#5b3a22');
  shaded(g, 9, 8.5, 7.5, 4.8, '#8a5a35', '#5b3a22');
  ellipse(g, 15, 9.5, 3.2, 2.6, '#e8c49a');
  ellipse(g, 6 + step, 13, 1.4, 1, '#5b3a22');
  ellipse(g, 12 - step, 13, 1.4, 1, '#5b3a22');
  outline(g, INK);
  set(g, 15, 8, EYE);
  set(g, 18, 10, EYE);
  set(g, 14, 10.5, BLUSH);
  return g;
}

function paintPuddle() {
  const g = createGrid(26, 6);
  ellipse(g, 13, 3, 12.5, 2.6, '#7a5232');
  ellipse(g, 13, 3, 11, 1.8, '#4a90d9');
  rect(g, 6, 2, 4, 1, '#bfe3ff');
  rect(g, 15, 3, 3, 1, '#bfe3ff');
  return g;
}

function paintThorns() {
  const g = createGrid(18, 16);
  const spikes = [[1, 8], [3, 3], [8, 1], [13, 2], [17, 7], [16, 13], [2, 13]];
  for (const [x, y] of spikes) line(g, 9, 9, x, y, '#2f5d24');
  shaded(g, 9, 10, 7, 5.5, '#4e8f3a', '#2f5d24');
  outline(g, '#1f3a18');
  for (const [x, y] of [[5, 8], [11, 7], [8, 12], [13, 11]]) set(g, x, y, '#e2384d');
  for (const [x, y] of spikes) set(g, x, y, '#d8e8b0');
  return g;
}

function paintCone() {
  const g = createGrid(10, 12);
  shaded(g, 5, 6.5, 3.6, 5, '#9a5f2c', '#6b3c18');
  for (let y = 3; y < 11; y += 2) for (let x = 2 + (y % 4 === 3 ? 1 : 0); x < 9; x += 2) set(g, x, y, '#c58a4c');
  rect(g, 4, 0, 2, 2, '#4a6b2a');
  outline(g, INK);
  return g;
}

function paintBeetle(frame) {
  const g = createGrid(16, 11);
  for (const x of [4, 8, 12]) line(g, x, 7, x + (frame ? 1 : -1), 10, '#1d2a2a');
  shaded(g, 7.5, 6, 6.2, 4, '#2f8c7a', '#1b5a50');
  ellipse(g, 13.5, 7, 2, 1.8, '#1d2a2a');
  line(g, 7.5, 2.5, 7.5, 9, '#1b5a50');
  outline(g, INK);
  set(g, 5, 4, '#a6f0d8');
  set(g, 10, 4, '#a6f0d8');
  set(g, 14, 6, '#ffffff');
  return g;
}

function paintDrip() {
  const g = createGrid(10, 14);
  polygon(g, [[1, 0], [9, 0], [5.5, 13], [4.5, 13]], '#5c5a7a');
  polygon(g, [[2.5, 0], [6, 0], [5, 10]], '#8e8bb0');
  outline(g, INK);
  return g;
}

function paintBat(frame) {
  const g = createGrid(20, 12);
  if (frame) {
    polygon(g, [[9, 5], [1, 1], [3, 5], [1, 9]], '#5b3f86');
    polygon(g, [[11, 5], [19, 1], [17, 5], [19, 9]], '#5b3f86');
  } else {
    polygon(g, [[9, 6], [1, 10], [4, 7], [2, 4]], '#5b3f86');
    polygon(g, [[11, 6], [19, 10], [16, 7], [18, 4]], '#5b3f86');
  }
  shaded(g, 10, 6.5, 3.4, 3.6, '#7d5cb0', '#5b3f86');
  polygon(g, [[7.5, 3.5], [8, 1], [9.5, 3]], '#7d5cb0');
  polygon(g, [[12.5, 3.5], [12, 1], [10.5, 3]], '#7d5cb0');
  outline(g, INK);
  set(g, 9, 6, '#ffe36e');
  set(g, 11, 6, '#ffe36e');
  return g;
}

function paintCrab(frame) {
  const g = createGrid(20, 13);
  const lift = frame ? 1 : 0;
  ellipse(g, 3, 4 - lift, 2.4, 2.2, '#e2523a');
  ellipse(g, 17, 4 - lift, 2.4, 2.2, '#e2523a');
  line(g, 5, 7, 3, 5 - lift, '#b8331f');
  line(g, 15, 7, 17, 5 - lift, '#b8331f');
  for (const x of [5, 8, 12, 15]) line(g, x, 9, x + (x < 10 ? -2 : 2), 12, '#b8331f');
  shaded(g, 10, 8, 6.4, 3.6, '#ef6a4a', '#b8331f');
  rect(g, 8, 3, 1, 3, '#b8331f');
  rect(g, 12, 3, 1, 3, '#b8331f');
  outline(g, INK);
  set(g, 8, 2, '#ffffff');
  set(g, 12, 2, '#ffffff');
  set(g, 3, 3 - lift, '#ffc2b0');
  set(g, 16, 3 - lift, '#ffc2b0');
  return g;
}

function paintUrchin() {
  const g = createGrid(16, 13);
  for (let i = 0; i < 9; i++) {
    const a = Math.PI + (i / 8) * Math.PI;
    line(g, 8, 9, 8 + Math.cos(a) * 7.5, 9 + Math.sin(a) * 7.5, '#3c2457');
  }
  shaded(g, 8, 9.5, 4.8, 3.6, '#6b3f96', '#3c2457');
  outline(g, '#24142e');
  set(g, 6, 8, '#c9a6ef');
  return g;
}

function paintCoconut() {
  const g = createGrid(12, 12);
  shaded(g, 6, 6, 5, 5, '#8a5a2b', '#5a3615');
  outline(g, INK);
  set(g, 4, 4, '#3a2210');
  set(g, 6, 3, '#3a2210');
  set(g, 5, 5, '#3a2210');
  set(g, 7, 7, '#b5824a');
  return g;
}

function paintSnowball(frame) {
  const g = createGrid(15, 15);
  shaded(g, 7.5, 7.5, 6.5, 6.5, '#ffffff', '#b8d4ec');
  set(g, 4 + frame, 4, '#dfeaf6');
  set(g, 10 - frame, 11, '#dfeaf6');
  outline(g, '#3a4a6a');
  set(g, 5, 6, EYE);
  set(g, 9, 6, EYE);
  rect(g, 6, 9, 3, 1, '#3a4a6a');
  set(g, 4, 8, BLUSH);
  set(g, 10, 8, BLUSH);
  return g;
}

function paintIcicle() {
  const g = createGrid(10, 14);
  polygon(g, [[1, 0], [9, 0], [5.5, 13], [4.5, 13]], '#8cc8ee');
  polygon(g, [[2.5, 0], [5.5, 0], [4.8, 10]], '#e6f6ff');
  outline(g, '#2f5f86');
  return g;
}

function paintBird(frame) {
  const g = createGrid(20, 12);
  if (frame) polygon(g, [[7, 5], [12, 5], [10, 0]], '#3d7fc4');
  else polygon(g, [[7, 6], [12, 6], [10, 11]], '#3d7fc4');
  polygon(g, [[3, 5], [0, 3], [1, 8]], '#3d7fc4');
  shaded(g, 9, 6.5, 6, 3.4, '#5ea8e8', '#3d7fc4');
  ellipse(g, 9.5, 7.6, 3, 1.6, '#e8f4ff');
  polygon(g, [[15, 5.5], [19, 6.5], [15, 7.5]], '#f5b833');
  outline(g, INK);
  set(g, 13, 5, EYE);
  return g;
}

// --- Course things -------------------------------------------------------------------

function paintFlag(active, frame) {
  const g = createGrid(16, 30);
  rect(g, 2, 2, 2, 28, '#8a6a4a');
  rect(g, 2, 2, 1, 28, '#b89070');
  if (active) {
    // Up and green, with a little carrot on it.
    const wave = frame ? 1 : 0;
    polygon(g, [[4, 3], [15, 4 + wave], [14, 10 + wave], [4, 11]], '#2f9e44');
    polygon(g, [[4, 3], [14, 4 + wave], [13, 9 + wave], [4, 9]], '#4fc35c');
    polygon(g, [[7, 5 + wave], [11, 5 + wave], [9, 10 + wave]], '#ff8c42');
    rect(g, 8, 3 + wave, 2, 2, '#c8f5a8');
  } else {
    polygon(g, [[4, 18], [10, 22], [4, 26]], '#b9b2a6');
    polygon(g, [[4, 18], [9, 21.5], [4, 24]], '#e8e4dc');
  }
  ellipse(g, 3, 2, 1.8, 1.8, '#f7c531');
  outline(g, INK);
  return g;
}

function paintGoal() {
  const g = createGrid(48, 52);
  // A burrow in a little hill with an arch of carrots on top.
  ellipse(g, 24, 50, 23, 16, '#7fbf4a');
  ellipse(g, 24, 51, 22, 14, '#5e9e34');
  ellipse(g, 24, 49, 20, 13, '#7fbf4a');
  ellipse(g, 24, 50, 7.5, 7, '#3b2418');
  ellipse(g, 24, 51, 6, 6, '#1d120c');
  rect(g, 3, 6, 3, 46, '#a86a3a');
  rect(g, 42, 6, 3, 46, '#a86a3a');
  rect(g, 3, 6, 42, 10, '#fff5e0');
  for (let x = 0; x < 42; x += 4) for (let y = 0; y < 10; y += 4) {
    rect(g, 3 + x + ((y / 4) % 2) * 2, 6 + y, 2, 2, '#e8577e');
  }
  outline(g, INK);
  return g;
}

function paintLedge(kind) {
  const g = createGrid(16, 8);
  const colours = {
    meadow: ['#c08a52', '#8a5a2e', '#e0b07a'],
    forest: ['#7a5236', '#4e321e', '#a0764e'],
    cave: ['#7e7aa0', '#4c4868', '#aaa6cc'],
    beach: ['#d8b886', '#a6835a', '#f2d8a8'],
    peaks: ['#9aa6b6', '#5f6b7e', '#ffffff'],
  }[kind];
  rect(g, 0, 0, 16, 7, colours[1]);
  rect(g, 0, 0, 16, 5, colours[0]);
  rect(g, 0, 0, 16, 1, colours[2]);
  set(g, 3, 2, colours[1]);
  set(g, 12, 3, colours[1]);
  rect(g, 0, 7, 16, 1, INK);
  return g;
}

function paintCloud() {
  const g = createGrid(36, 14);
  ellipse(g, 9, 8, 8, 5, '#c6d8f0');
  ellipse(g, 26, 8, 9, 5, '#c6d8f0');
  ellipse(g, 17, 6, 9, 6, '#c6d8f0');
  ellipse(g, 9, 7, 7, 4, '#ffffff');
  ellipse(g, 26, 7, 8, 4, '#ffffff');
  ellipse(g, 17, 5, 8, 5, '#ffffff');
  outline(g, '#6f86b0');
  return g;
}

// --- Building -------------------------------------------------------------------------

const sprite = (grid, ax, ay) => ({ canvas: toCanvas(grid), ax, ay, w: grid.w, h: grid.h });
const pair = (grid, ax, ay) => ({ right: sprite(grid, ax, ay), left: sprite(mirror(grid), grid.w - ax, ay) });

const TRAP_PAINTERS = {
  hog: (f) => [paintHog(f), 10, 14],
  puddle: () => [paintPuddle(), 13, 5],
  thorns: () => [paintThorns(), 9, 16],
  cone: () => [paintCone(), 5, 12],
  beetle: (f) => [paintBeetle(f), 8, 11],
  drip: () => [paintDrip(), 5, 13],
  bat: (f) => [paintBat(f), 10, 10],
  crab: (f) => [paintCrab(f), 10, 13],
  urchin: () => [paintUrchin(), 8, 13],
  coconut: () => [paintCoconut(), 6, 12],
  snowball: (f) => [paintSnowball(f), 7, 15],
  icicle: () => [paintIcicle(), 5, 13],
  bird: (f) => [paintBird(f), 10, 10],
};

let cache = null;

// All sprites, painted once on first use.
export function sprites() {
  if (cache) return cache;
  const rabbit = {};
  for (const [name, p] of Object.entries(RABBIT_POSES)) rabbit[name] = sprite(paintRabbit(p), RABBIT_ANCHOR.ax, RABBIT_ANCHOR.ay);
  const carrot = paintCarrot();
  const traps = {};
  for (const [kind, paint] of Object.entries(TRAP_PAINTERS)) {
    traps[kind] = [0, 1].map((frame) => {
      const [grid, ax, ay] = paint(frame);
      return pair(grid, ax, ay);
    });
  }
  cache = {
    rabbit,
    carrot: sprite(carrot, 6, 8),
    goldenCarrot: sprite(recolour(carrot, GOLD), 6, 8),
    traps,
    flag: { idle: sprite(paintFlag(false, 0), 3, 30), up: [0, 1].map((f) => sprite(paintFlag(true, f), 3, 30)) },
    goal: sprite(paintGoal(), 24, 52),
    ledges: Object.fromEntries(['meadow', 'forest', 'cave', 'beach', 'peaks'].map((k) => [k, sprite(paintLedge(k), 0, 0)])),
    cloud: sprite(paintCloud(), 18, 4),
  };
  return cache;
}
