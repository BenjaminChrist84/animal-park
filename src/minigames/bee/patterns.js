// Tasks of the "shape patterns" variant: a row of shapes repeats a unit such as ABB;
// the child chooses the next item or the one missing in the middle.
// An item is a shape with a colour and a size, written as a key such as "circle:red:big".
import { COLORS, pick, sample, shuffle, randomInt } from './shapes.js';

const SIZES = ['big', 'small'];
const MAX_TRIES = 200;

export const itemKey = ({ shape, color, size }) => `${shape}:${color}:${size}`;

export function parseItem(key) {
  const [shape, color, size] = key.split(':');
  return { shape, color, size };
}

// One item per letter of the template, all different. When colour or size count as well,
// some items share their shape, so the child has to look at more than the shape.
export function patternItems(letters, settings, random = Math.random) {
  const { vary } = settings.pattern;
  const count = letters.length;
  if (vary.length === 1) {
    const shapes = sample(settings.shapes, count, random);
    const colors = sample(COLORS, count, random);
    return shapes.map((shape, i) => ({ shape, color: colors[i], size: 'big' }));
  }
  const shapes = sample(settings.shapes, Math.max(2, count - 1), random);
  const colors = sample(COLORS, 2, random);
  const sizes = vary.includes('size') ? SIZES : ['big'];
  for (let attempt = 0; attempt < MAX_TRIES; attempt++) {
    const items = letters.map(() => ({ shape: pick(random, shapes), color: pick(random, colors), size: pick(random, sizes) }));
    const keys = new Set(items.map(itemKey));
    const shapesUsed = new Set(items.map((item) => item.shape));
    if (keys.size === count && shapesUsed.size < count) return items;
  }
  throw new Error('No pattern items found');
}

function distractors(answer, items, settings) {
  const { vary } = settings.pattern;
  const candidates = items.filter((item) => itemKey(item) !== itemKey(answer));
  if (vary.includes('color')) for (const color of COLORS) candidates.push({ ...answer, color });
  if (vary.includes('size')) candidates.push({ ...answer, size: answer.size === 'big' ? 'small' : 'big' });
  if (vary.length === 1) {
    // Only the shape counts: new shapes get colours the row does not use, so no option
    // shows a known shape in a new colour.
    const usedShapes = items.map((item) => item.shape);
    const freeColors = COLORS.filter((color) => !items.some((item) => item.color === color));
    settings.shapes
      .filter((shape) => !usedShapes.includes(shape))
      .forEach((shape, i) => candidates.push({ shape, color: freeColors[i % freeColors.length], size: answer.size }));
  } else {
    for (const shape of settings.shapes) candidates.push({ shape, color: answer.color, size: answer.size });
  }
  const seen = new Set([itemKey(answer)]);
  return candidates.filter((item) => {
    const key = itemKey(item);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function createPatternTask(settings, random = Math.random) {
  const { templates, gap, periods, options: optionCount } = settings.pattern;
  const template = pick(random, templates);
  const letters = [...new Set(template)];
  const items = patternItems(letters, settings, random);
  const itemOf = Object.fromEntries(letters.map((letter, i) => [letter, items[i]]));

  const cycle = Array.from(template, (letter) => itemOf[letter]);
  const row = Array.from({ length: periods * cycle.length + 1 }, (_, i) => cycle[i % cycle.length]);
  // A gap in the middle stays clear because the row shows every item at least twice around it.
  const atEnd = gap === 'end' || random() < 0.4;
  const gapIndex = atEnd ? row.length - 1 : 1 + randomInt(random, row.length - 2);
  const shown = atEnd ? row : row.slice(0, -1);
  const answer = shown[gapIndex];

  // Items of the row come first among the wrong options: they are the tempting ones.
  const wrong = distractors(answer, items, settings);
  const fromRow = wrong.slice(0, letters.length - 1);
  const rest = shuffle(wrong.slice(letters.length - 1), random);
  const picked = [...shuffle(fromRow, random), ...rest].slice(0, optionCount - 1);

  return {
    variant: 'pattern',
    kind: 'choice',
    promptKey: atEnd ? 'bee.task.patternNext' : 'bee.task.patternGap',
    params: { row: shown.map(itemKey).join(' '), gap: gapIndex },
    display: { type: 'pattern', row: shown.map(itemKey), gap: gapIndex },
    optionType: 'item',
    options: shuffle([answer, ...picked].map(itemKey), random),
    answer: itemKey(answer),
  };
}
