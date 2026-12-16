// Tasks of the "fill the honeycomb" variant: boards with shape holes to fill, and on the
// higher steps quick questions about shapes in everyday things and about corners.
import { CORNERS, COLORS, ROUND_SHAPES, pick, sample, shuffle, randomInt } from './shapes.js';

// Everyday things and their shape. The emoji is the picture the child sees.
export const OBJECTS = [
  { id: 'pizza', emoji: '🍕', shape: 'triangle' },
  { id: 'tent', emoji: '⛺', shape: 'triangle' },
  { id: 'clock', emoji: '🕒', shape: 'circle' },
  { id: 'cookie', emoji: '🍪', shape: 'circle' },
  { id: 'ball', emoji: '⚽', shape: 'circle' },
  { id: 'dice', emoji: '🎲', shape: 'square' },
  { id: 'door', emoji: '🚪', shape: 'rectangle' },
  { id: 'phone', emoji: '📱', shape: 'rectangle' },
  { id: 'chocolate', emoji: '🍫', shape: 'rectangle' },
  { id: 'egg', emoji: '🥚', shape: 'oval' },
  { id: 'kite', emoji: '🪁', shape: 'rhombus' },
];

// Shapes too close to tell apart as answer and wrong option of the same question.
const LOOK_ALIKE = { circle: ['oval'], oval: ['circle'], square: ['rhombus'], rhombus: ['square'] };

const HOLE_TURNS = [0, 0, 90, 180, -20, 20];
// No 45° turns: a square turned by 45° would look like a rhombus.
const TRAY_TURNS = [30, 90, 150, 180, 240];

export function createHoneycombTask(settings, random = Math.random) {
  const { kinds } = settings.honeycomb;
  const bag = Object.entries(kinds).flatMap(([kind, weight]) => Array(weight).fill(kind));
  const kind = pick(random, bag);
  if (kind === 'object') return objectTask(settings, random);
  if (kind === 'corners') return cornersTask(settings, random);
  if (kind === 'withCorners') return withCornersTask(settings, random);
  return sortTask(settings, random);
}

// A board of honeycomb cells with one hole each, and as many pieces as holes.
// A piece fits a hole of the same shape and size.
export function sortTask(settings, random = Math.random) {
  const { holes: count, rotate, sizePairs } = settings.honeycomb;
  const shapes = sample(settings.shapes, Math.min(count - sizePairs, settings.shapes.length), random);
  const holes = shapes.map((shape) => ({ shape, size: 'big' }));
  for (const shape of shapes.slice(0, sizePairs)) holes.push({ shape, size: 'small' });
  while (holes.length < count) holes.push({ shape: pick(random, shapes), size: 'big' });

  const turns = (shape) => rotate && !ROUND_SHAPES.includes(shape);
  const slots = shuffle(holes, random).map((hole) => ({ ...hole, r: turns(hole.shape) ? pick(random, HOLE_TURNS) : 0 }));
  const colors = shuffle(COLORS, random);
  const pieces = shuffle(
    slots.map((slot, i) => ({
      id: `p${i}`,
      shape: slot.shape,
      size: slot.size,
      color: colors[i % colors.length],
      r: turns(slot.shape) ? slot.r + pick(random, TRAY_TURNS) : 0,
    })),
    random,
  );
  return {
    variant: 'honeycomb',
    kind: 'sort',
    promptKey: sizePairs > 0 ? 'bee.task.sortSizes' : 'bee.task.sort',
    params: { holes: slots.map((s) => `${s.shape}-${s.size}`).join(',') },
    answer: 'done',
    slots,
    pieces,
  };
}

function shapeOptions(answer, candidates, count, random) {
  const others = candidates.filter((shape) => shape !== answer && !(LOOK_ALIKE[answer] ?? []).includes(shape));
  return shuffle([answer, ...sample(others, count - 1, random)], random);
}

export function objectTask(settings, random = Math.random) {
  const object = pick(random, OBJECTS.filter((o) => settings.shapes.includes(o.shape)));
  return {
    variant: 'honeycomb',
    kind: 'choice',
    promptKey: 'bee.task.object',
    params: { object: object.id },
    display: { type: 'object', emoji: object.emoji },
    optionType: 'shape',
    options: shapeOptions(object.shape, settings.shapes, settings.honeycomb.options, random),
    answer: object.shape,
  };
}

const cornerShapes = (settings) => settings.shapes.filter((shape) => shape in CORNERS);

export function cornersTask(settings, random = Math.random) {
  const shape = pick(random, cornerShapes(settings));
  const answer = CORNERS[shape];
  const count = settings.honeycomb.options;
  // Neighbouring numbers make the child count instead of guess.
  const others = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((n) => n !== answer).sort((a, b) => Math.abs(a - answer) - Math.abs(b - answer));
  const options = [answer, ...others.slice(0, count - 1)].sort((a, b) => a - b);
  return {
    variant: 'honeycomb',
    kind: 'choice',
    promptKey: 'bee.task.corners',
    params: { shape },
    display: { type: 'shape', shape, r: settings.honeycomb.rotate ? randomInt(random, 4) * 15 - 15 : 0 },
    optionType: 'number',
    options,
    answer,
  };
}

// "Which shape has 5 corners?" Only numbers that exactly one offered shape has.
export function withCornersTask(settings, random = Math.random) {
  const shapes = cornerShapes(settings);
  const answer = pick(random, shapes.filter((shape) => CORNERS[shape] > 0));
  const corners = CORNERS[answer];
  const others = shapes.filter((shape) => CORNERS[shape] !== corners);
  const options = shuffle([answer, ...sample(others, settings.honeycomb.options - 1, random)], random);
  return {
    variant: 'honeycomb',
    kind: 'choice',
    promptKey: 'bee.task.withCorners',
    params: { count: corners },
    display: { type: 'number', value: corners },
    optionType: 'shape',
    options,
    answer,
  };
}
