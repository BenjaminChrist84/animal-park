// Tasks of the "build a picture" variant: shapes go into the outlines of a simple picture.
// Pictures live in a 100 × 100 box. Each part is a shape centred at x, y, w wide and h high,
// turned by r degrees clockwise. Later parts lie on top of earlier ones.
import { COLORS, ROUND_SHAPES, pick, sample, shuffle } from './shapes.js';

const part = (shape, x, y, w, h, color, r = 0) => ({ shape, x, y, w, h, color, r });

const sunRays = Array.from({ length: 6 }, (_, i) => {
  const angle = i * 60;
  const rad = (angle * Math.PI) / 180;
  return part('triangle', 50 + 34 * Math.sin(rad), 50 - 34 * Math.cos(rad), 18, 16, 'orange', angle);
});

export const PICTURES = {
  house: [part('square', 50, 66, 46, 46, 'orange'), part('triangle', 50, 30, 64, 28, 'red')],
  iceCream: [part('triangle', 50, 66, 34, 50, 'orange', 180), part('circle', 50, 30, 38, 38, 'pink')],
  snowman: [part('circle', 50, 74, 42, 42, 'blue'), part('circle', 50, 42, 30, 30, 'blue'), part('circle', 50, 18, 22, 22, 'blue')],
  tree: [part('rectangle', 50, 84, 16, 24, 'orange'), part('triangle', 50, 56, 60, 36, 'green'), part('triangle', 50, 30, 46, 30, 'green')],
  fish: [part('oval', 42, 50, 58, 40, 'orange'), part('triangle', 82, 50, 34, 26, 'red', -90), part('circle', 28, 44, 14, 14, 'blue')],
  boat: [part('rectangle', 50, 76, 70, 16, 'red'), part('triangle', 42, 46, 38, 44, 'blue'), part('triangle', 70, 52, 22, 32, 'purple'), part('circle', 84, 16, 18, 18, 'orange')],
  car: [part('rectangle', 50, 58, 76, 22, 'red'), part('square', 46, 35, 24, 24, 'blue'), part('circle', 28, 72, 20, 20, 'purple'), part('circle', 72, 72, 20, 20, 'purple')],
  rocket: [part('rectangle', 50, 54, 26, 46, 'blue'), part('triangle', 50, 22, 26, 20, 'red'), part('triangle', 30, 72, 16, 22, 'orange'), part('triangle', 70, 72, 16, 22, 'orange'), part('circle', 50, 46, 14, 14, 'pink')],
  bee: [part('oval', 52, 58, 50, 34, 'orange'), part('circle', 22, 52, 24, 24, 'orange'), part('oval', 42, 32, 28, 18, 'blue', -25), part('oval', 62, 30, 28, 18, 'blue', 25), part('triangle', 84, 58, 18, 16, 'red', 90)],
  flower: [part('rectangle', 50, 81, 12, 34, 'green'), part('heart', 50, 16, 22, 22, 'pink'), part('heart', 29, 37, 22, 22, 'pink', -90), part('heart', 71, 37, 22, 22, 'pink', 90), part('heart', 50, 58, 22, 22, 'pink', 180), part('circle', 50, 37, 20, 20, 'orange')],
  castle: [part('square', 50, 66, 40, 40, 'purple'), part('rectangle', 21, 64, 18, 44, 'blue'), part('rectangle', 79, 64, 18, 44, 'blue'), part('triangle', 21, 32, 22, 20, 'red'), part('triangle', 79, 32, 22, 20, 'red'), part('triangle', 50, 36, 32, 20, 'red'), part('rectangle', 50, 76, 14, 20, 'orange')],
  sun: [part('circle', 50, 50, 40, 40, 'orange'), ...sunRays],
  train: [part('rectangle', 30, 60, 40, 24, 'red'), part('square', 20, 38, 20, 20, 'blue'), part('rectangle', 40, 40, 10, 16, 'purple'), part('rectangle', 74, 62, 36, 20, 'green'), part('circle', 18, 78, 16, 16, 'purple'), part('circle', 40, 78, 16, 16, 'purple'), part('circle', 64, 78, 16, 16, 'purple'), part('circle', 84, 78, 16, 16, 'purple')],
};

// No 45° turns: a square turned by 45° would look like a rhombus.
const TRAY_TURNS = [30, 90, 150, 180, 240];

export const fitsSlot = (piece, slot) => piece.shape === slot.shape && (!slot.size || piece.size === slot.size);

export function createBuildTask(settings, random = Math.random) {
  const { pieces: [min, max], extras, rotate, silhouette } = settings.build;
  // Pictures of the right size made only of the shapes the child knows on this step.
  const names = Object.keys(PICTURES).filter((name) => {
    const parts = PICTURES[name];
    return parts.length >= min && parts.length <= max && parts.every((p) => settings.shapes.includes(p.shape));
  });
  const picture = pick(random, names);
  // Mirroring makes the same picture feel new; the sun and the snowman look the same anyway.
  const mirror = random() < 0.5;
  const slots = PICTURES[picture].map((p) => (mirror ? { ...p, x: 100 - p.x, r: -p.r } : { ...p }));

  const turned = (slot) => rotate && !ROUND_SHAPES.includes(slot.shape);
  const pieces = slots.map((slot, i) => ({
    id: `p${i}`,
    shape: slot.shape,
    color: slot.color,
    w: slot.w,
    h: slot.h,
    r: turned(slot) ? slot.r + pick(random, TRAY_TURNS) : slot.r,
  }));
  const used = new Set(slots.map((slot) => slot.shape));
  const spare = settings.shapes.filter((shape) => !used.has(shape));
  sample(spare, extras, random).forEach((shape, i) => {
    // Extra pieces have no slot, so they keep the shape's own proportions (no w and h).
    pieces.push({ id: `x${i}`, shape, color: pick(random, COLORS), r: rotate ? pick(random, TRAY_TURNS) : 0 });
  });

  return {
    variant: 'build',
    kind: 'build',
    promptKey: silhouette ? 'bee.task.buildSilhouette' : 'bee.task.build',
    params: { picture },
    answer: 'done',
    picture,
    silhouette,
    slots,
    pieces: shuffle(pieces, random),
  };
}
