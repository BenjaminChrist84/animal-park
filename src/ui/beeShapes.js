// Drawings for the bee's mini-game: the shapes, the honeycomb cells and the bee herself.
// Every shape is a path in a 100 × 100 box around 0, 0; it is stretched to its size.
const SVG_NS = 'http://www.w3.org/2000/svg';

export function svg(tag, attrs = {}, children = []) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, String(value));
  for (const child of children) if (child) node.append(child);
  return node;
}

const polygon = (corners, radius, start) =>
  Array.from({ length: corners }, (_, i) => {
    const angle = ((start + (360 / corners) * i) * Math.PI) / 180;
    return `${(radius * Math.cos(angle)).toFixed(2)} ${(radius * Math.sin(angle)).toFixed(2)}`;
  });

const starPoints = Array.from({ length: 10 }, (_, i) => {
  const radius = i % 2 === 0 ? 50 : 21;
  const angle = ((-90 + 36 * i) * Math.PI) / 180;
  return `${(radius * Math.cos(angle)).toFixed(2)} ${(radius * Math.sin(angle)).toFixed(2)}`;
});

export const SHAPE_PATHS = {
  circle: 'M -50 0 A 50 50 0 1 0 50 0 A 50 50 0 1 0 -50 0 Z',
  oval: 'M -50 0 A 50 50 0 1 0 50 0 A 50 50 0 1 0 -50 0 Z',
  triangle: 'M 0 -50 L 50 50 L -50 50 Z',
  square: 'M -50 -50 H 50 V 50 H -50 Z',
  rectangle: 'M -50 -50 H 50 V 50 H -50 Z',
  rhombus: 'M 0 -50 L 50 0 L 0 50 L -50 0 Z',
  pentagon: `M ${polygon(5, 52, -90).join(' L ')} Z`,
  hexagon: `M ${polygon(6, 50, 0).join(' L ')} Z`,
  star: `M ${starPoints.join(' L ')} Z`,
  heart: 'M 0 46 C -12 36 -50 14 -50 -14 C -50 -34 -36 -46 -22 -46 C -10 -46 -2 -38 0 -30 C 2 -38 10 -46 22 -46 C 36 -46 50 -34 50 -14 C 50 14 12 36 0 46 Z',
};

// Width and height of a shape on its own, as a share of its box.
export const SHAPE_ASPECT = {
  circle: [1, 1],
  oval: [1, 0.66],
  triangle: [1, 0.88],
  square: [0.9, 0.9],
  rectangle: [1, 0.56],
  rhombus: [0.68, 1],
  pentagon: [1, 0.95],
  hexagon: [1, 0.87],
  star: [1, 0.96],
  heart: [1, 0.92],
};

export const COLOR_HEX = {
  red: ['#ff5d73', '#d93a52'],
  blue: ['#4d9bff', '#2a6fd6'],
  green: ['#3ccf8e', '#1f9c64'],
  purple: ['#a974ff', '#7a45d6'],
  orange: ['#ff9b4a', '#e0701d'],
  pink: ['#ff7ec1', '#e0529c'],
};

export const SMALL_SCALE = 0.58;

// The transform that puts a shape of w × h, turned by r degrees, at x, y.
export const placeShape = ({ x = 0, y = 0, w = 100, h = 100, r = 0 }) =>
  `translate(${x} ${y}) rotate(${r}) scale(${w / 100} ${h / 100})`;

// A coloured, slightly shiny shape.
export function shapePiece(shape, color, box, extra = {}) {
  const [fill, edge] = COLOR_HEX[color] ?? COLOR_HEX.orange;
  const transform = placeShape(box);
  return svg('g', { class: 'bee-piece-shape', ...extra }, [
    svg('path', { d: SHAPE_PATHS[shape], transform, fill, stroke: edge, 'stroke-width': 3, 'stroke-linejoin': 'round', 'vector-effect': 'non-scaling-stroke' }),
    svg('path', { d: SHAPE_PATHS[shape], transform, fill: 'url(#bee-gloss)' }),
  ]);
}

// A standalone picture of one shape, for buttons and the big display.
export function shapeIcon(shape, color, { size = 'big', r = 0, w, h } = {}) {
  const [aw, ah] = w && h ? [w / Math.max(w, h), h / Math.max(w, h)] : SHAPE_ASPECT[shape];
  const scale = size === 'small' ? SMALL_SCALE : 1;
  return svg('svg', { viewBox: '-60 -60 120 120', class: 'bee-icon', 'aria-hidden': 'true' }, [
    shapePiece(shape, color, { w: 100 * aw * scale, h: 100 * ah * scale, r }),
  ]);
}

// Shared gradients; the view puts this once into the page.
export function sharedDefs() {
  return svg('svg', { width: 0, height: 0, class: 'bee-defs', 'aria-hidden': 'true' }, [
    svg('defs', {}, [
      svg('linearGradient', { id: 'bee-gloss', x1: 0, y1: 0, x2: 0.4, y2: 1 }, [
        svg('stop', { offset: '0', 'stop-color': 'white', 'stop-opacity': 0.5 }),
        svg('stop', { offset: '0.45', 'stop-color': 'white', 'stop-opacity': 0 }),
      ]),
      svg('linearGradient', { id: 'bee-honey', x1: 0, y1: 0, x2: 0, y2: 1 }, [
        svg('stop', { offset: '0', 'stop-color': '#ffe08a' }),
        svg('stop', { offset: '1', 'stop-color': '#f7b52c' }),
      ]),
      svg('radialGradient', { id: 'bee-hole', cx: 0.5, cy: 0.35, r: 0.7 }, [
        svg('stop', { offset: '0', 'stop-color': '#8a5410' }),
        svg('stop', { offset: '1', 'stop-color': '#b9761c' }),
      ]),
    ]),
  ]);
}

// The corners of a pointy-top hexagon around 0, 0.
export const hexPoints = (radius) => polygon(6, radius, -90).join(' ');

// The bee: round body with stripes, big eyes and flapping wings. Moods are CSS classes.
export function beeCharacter() {
  return svg('svg', { viewBox: '0 0 120 110', class: 'bee-character', 'aria-hidden': 'true' }, [
    svg('g', { class: 'bee-body' }, [
      svg('g', { class: 'bee-wing bee-wing-back' }, [svg('ellipse', { cx: 70, cy: 30, rx: 18, ry: 26, transform: 'rotate(25 70 30)' })]),
      svg('path', { d: 'M 98 64 L 116 70 L 98 76 Z', fill: '#3a2b1f' }),
      svg('ellipse', { cx: 70, cy: 70, rx: 32, ry: 26, fill: '#ffd23f', stroke: '#3a2b1f', 'stroke-width': 3 }),
      svg('path', { d: 'M 68 45 Q 60 70 68 95 L 78 95 Q 70 70 78 45 Z', fill: '#3a2b1f' }),
      svg('path', { d: 'M 86 49 Q 80 70 86 91 L 94 87 Q 89 70 94 53 Z', fill: '#3a2b1f' }),
      svg('g', { class: 'bee-wing bee-wing-front' }, [svg('ellipse', { cx: 56, cy: 30, rx: 17, ry: 25, transform: 'rotate(-15 56 30)' })]),
      svg('circle', { cx: 38, cy: 60, r: 26, fill: '#ffd23f', stroke: '#3a2b1f', 'stroke-width': 3 }),
      svg('path', { d: 'M 30 37 Q 24 20 14 16', fill: 'none', stroke: '#3a2b1f', 'stroke-width': 3, 'stroke-linecap': 'round' }),
      svg('path', { d: 'M 44 35 Q 48 18 58 12', fill: 'none', stroke: '#3a2b1f', 'stroke-width': 3, 'stroke-linecap': 'round' }),
      svg('circle', { cx: 14, cy: 16, r: 5, fill: '#3a2b1f' }),
      svg('circle', { cx: 58, cy: 12, r: 5, fill: '#3a2b1f' }),
      svg('g', { class: 'bee-eyes' }, [
        svg('ellipse', { cx: 29, cy: 56, rx: 7, ry: 9, fill: 'white', stroke: '#3a2b1f', 'stroke-width': 2 }),
        svg('ellipse', { cx: 47, cy: 56, rx: 7, ry: 9, fill: 'white', stroke: '#3a2b1f', 'stroke-width': 2 }),
        svg('circle', { cx: 30, cy: 58, r: 4.2, fill: '#3a2b1f' }),
        svg('circle', { cx: 48, cy: 58, r: 4.2, fill: '#3a2b1f' }),
        svg('circle', { cx: 31.5, cy: 56, r: 1.5, fill: 'white' }),
        svg('circle', { cx: 49.5, cy: 56, r: 1.5, fill: 'white' }),
      ]),
      svg('ellipse', { cx: 21, cy: 70, rx: 5, ry: 3.2, fill: '#ff8fa3', opacity: 0.8 }),
      svg('ellipse', { cx: 55, cy: 70, rx: 5, ry: 3.2, fill: '#ff8fa3', opacity: 0.8 }),
      svg('path', { class: 'bee-mouth', d: 'M 31 71 Q 38 79 45 71', fill: 'none', stroke: '#3a2b1f', 'stroke-width': 3, 'stroke-linecap': 'round' }),
    ]),
  ]);
}

// A small flower for the meadow around the game.
export function flower(petal, size = 60) {
  const petals = Array.from({ length: 6 }, (_, i) =>
    svg('ellipse', { cx: 0, cy: -14, rx: 9, ry: 13, fill: petal, transform: `rotate(${i * 60})` }),
  );
  return svg('svg', { viewBox: '-30 -30 60 90', width: size, height: size * 1.5, class: 'bee-flower', 'aria-hidden': 'true' }, [
    svg('path', { d: 'M 0 10 Q 4 35 0 58', stroke: '#3c9d4e', 'stroke-width': 4, fill: 'none' }),
    svg('path', { d: 'M 1 38 Q 16 26 22 32 Q 14 42 1 38 Z', fill: '#4cb860' }),
    ...petals,
    svg('circle', { cx: 0, cy: 0, r: 9, fill: '#ffcf3a', stroke: '#e8a317', 'stroke-width': 2 }),
  ]);
}
