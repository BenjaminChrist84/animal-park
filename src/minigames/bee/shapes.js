// The shapes of the bee's mini-game and small helpers shared by its task generators.
// How a shape looks is up to the view (src/ui/beeShapes.js); here are only the facts.

export const SHAPES = ['circle', 'triangle', 'square', 'rectangle', 'star', 'heart', 'pentagon', 'hexagon', 'oval', 'rhombus'];

// Corners as children count them. Star and heart are left out of corner tasks.
export const CORNERS = { circle: 0, oval: 0, triangle: 3, square: 4, rectangle: 4, rhombus: 4, pentagon: 5, hexagon: 6 };

// Shapes that look the same after any turn; turning them shows nothing.
export const ROUND_SHAPES = ['circle'];

// Bright, clearly different colours; honey yellow is the background, so it is left out.
export const COLORS = ['red', 'blue', 'green', 'purple', 'orange', 'pink'];

export const randomInt = (random, n) => Math.floor(random() * n);
export const pick = (random, list) => list[randomInt(random, list.length)];

export function shuffle(list, random) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomInt(random, i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// `count` different entries of `list` in random order.
export const sample = (list, count, random) => shuffle(list, random).slice(0, count);
