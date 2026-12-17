// The stage of the dog's mini-game on the shared quiz (see quiz.js): the dog drawn
// in code with a feeling, or the pictures of a short situation. The dog is an SVG,
// so ears, brows, eyes, mouth and tail can show each feeling clearly.
// The look is in dog.css.
import { el } from './dom.js';

const SVG = 'http://www.w3.org/2000/svg';

function svg(tag, attrs = {}, children = []) {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, String(value));
  for (const child of children) if (child) node.append(child);
  return node;
}

const FUR = '#d9a25c';
const FUR_DARK = '#b97f3e';
const EAR = '#8a5a33';
const MUZZLE = '#fff1dc';
const INK = '#3a2416';
const MOUTH = '#8f2f2a';
const TONGUE = '#ff8fa3';
const BLUSH = '#ff9f9f';

// Each feeling as positions of the face. Ears: the angle of a floppy ear from hanging
// straight down (0) to standing straight up (180), outwards. Tail: the angle from
// pointing up (0) to hanging down (130) or tucked between the legs (165).
// headDrop moves the head down (sad, tired) or up (surprised).
const POSES = {
  neutral: { ear: 20, tail: 40, headDrop: 0 },
  happy: { ear: 45, tail: -10, headDrop: -2 },
  sad: { ear: -6, tail: 130, headDrop: 7 },
  angry: { ear: 80, tail: 5, headDrop: 2 },
  scared: { ear: -12, tail: 165, headDrop: 5 },
  surprised: { ear: 150, tail: 0, headDrop: -6 },
  tired: { ear: -4, tail: 120, headDrop: 8 },
};

const mix = (from, to, amount) => from + (to - from) * amount;

// A floppy ear hanging from its pivot at (0, 0); `side` -1 is the dog's right (left on screen).
function ear(side, angle) {
  const path = svg('path', {
    d: 'M -15 0 C -32 22 -28 72 -9 80 C 6 85 16 62 13 0 Z',
    fill: EAR,
    transform: `scale(${-side}, 1)`,
  });
  const inner = svg('path', { d: 'M -8 10 C -18 28 -16 62 -6 68 C 2 70 7 52 6 10 Z', fill: '#a8703f', transform: `scale(${-side}, 1)` });
  return svg('g', { transform: `translate(${120 + side * 52} 62) rotate(${-side * angle})` }, [path, inner]);
}

// The tail: a pivot at the dog's side, a wagging group inside, and the tail pointing up.
function tail(angle) {
  return svg('g', { transform: `translate(168 196) rotate(${angle})` }, [
    svg('g', { class: 'dog-tail' }, [
      svg('path', { d: 'M 0 0 C 8 -12 24 -30 16 -52', fill: 'none', stroke: FUR_DARK, 'stroke-width': 15, 'stroke-linecap': 'round' }),
      svg('path', { d: 'M 0 0 C 8 -12 24 -30 16 -52', fill: 'none', stroke: FUR, 'stroke-width': 10, 'stroke-linecap': 'round' }),
    ]),
  ]);
}

// Eyes and brows of one side, centred at (x, y); `side` -1 is on the left of the screen.
// `inner` is +1 on the side of the brow towards the nose.
function eye(feeling, side, x, y, subtle) {
  const parts = [];
  const shine = (cx, cy, r = 3.5) => svg('circle', { cx, cy, r, fill: '#ffffff' });
  const round = (r) => [svg('circle', { cx: x, cy: y, r, fill: INK }), shine(x + 3, y - 3.5)];
  // A brow from the outer end to the inner end; dy > 0 is lower.
  const brow = (outerDy, innerDy, lift = 0) => svg('path', {
    d: `M ${x + side * 14} ${y - 20 + outerDy - lift} Q ${x} ${y - 25 - lift + (outerDy + innerDy) / 2} ${x - side * 12} ${y - 20 + innerDy - lift}`,
    fill: 'none', stroke: INK, 'stroke-width': 4.5, 'stroke-linecap': 'round',
  });
  const s = subtle ? 0.5 : 1;

  if (feeling === 'happy') {
    if (subtle) parts.push(...round(9.5), brow(0, 0, 3));
    else {
      parts.push(svg('path', { d: `M ${x - 11} ${y + 3} Q ${x} ${y - 11} ${x + 11} ${y + 3}`, fill: 'none', stroke: INK, 'stroke-width': 5, 'stroke-linecap': 'round' }));
      parts.push(brow(0, 0, 6));
    }
  } else if (feeling === 'sad') {
    parts.push(...round(9.5));
    // The lids hang a little from the outside, the brows rise towards the nose.
    parts.push(svg('path', { d: `M ${x + side * 13} ${y - 2} L ${x + side * 13} ${y - 14} L ${x - side * 13} ${y - 14} Z`, fill: FUR }));
    parts.push(brow(6 * s, -9 * s));
  } else if (feeling === 'angry') {
    parts.push(...round(9));
    // Lids slanting down towards the nose, thick brows pulled down.
    parts.push(svg('path', { d: `M ${x + side * 13} ${y - 14} L ${x + side * 13} ${y - 8 + 3 * (1 - s)} L ${x - side * 13} ${y - 1 - 4 * (1 - s)} L ${x - side * 13} ${y - 14} Z`, fill: FUR }));
    parts.push(svg('path', {
      d: `M ${x + side * 15} ${y - 17 + 3 * (1 - s)} L ${x - side * 13} ${y - 6 - 5 * (1 - s)}`,
      stroke: INK, 'stroke-width': subtle ? 5 : 6.5, 'stroke-linecap': 'round',
    }));
  } else if (feeling === 'scared') {
    const r = subtle ? 11 : 13.5;
    parts.push(svg('circle', { cx: x, cy: y, r, fill: '#ffffff', stroke: INK, 'stroke-width': 2.5 }));
    parts.push(svg('circle', { cx: x + side * 1.5, cy: y + 1, r: subtle ? 5.5 : 4.5, fill: INK }));
    parts.push(shine(x + side * 1.5 + 1.5, y - 1, 1.5));
    // Worried brows: high, rising towards the nose.
    parts.push(brow(2 * s, -8 * s, subtle ? 3 : 8));
  } else if (feeling === 'surprised') {
    const r = subtle ? 11 : 14;
    parts.push(svg('circle', { cx: x, cy: y, r, fill: '#ffffff', stroke: INK, 'stroke-width': 2.5 }));
    parts.push(svg('circle', { cx: x, cy: y, r: subtle ? 6.5 : 7.5, fill: INK }));
    parts.push(shine(x + 2.5, y - 2.5, 2.5));
    // Round brows, high up.
    parts.push(svg('path', {
      d: `M ${x - 12} ${y - 20 - (subtle ? 3 : 9)} Q ${x} ${y - 31 - (subtle ? 3 : 9)} ${x + 12} ${y - 20 - (subtle ? 3 : 9)}`,
      fill: 'none', stroke: INK, 'stroke-width': 4.5, 'stroke-linecap': 'round',
    }));
  } else if (feeling === 'tired') {
    // Heavy lids over half the eye (subtle) or closed eyes (strong).
    if (subtle) {
      parts.push(...round(9.5));
      parts.push(svg('rect', { x: x - 13, y: y - 14, width: 26, height: 13, fill: FUR }));
      parts.push(svg('path', { d: `M ${x - 11} ${y - 1} L ${x + 11} ${y - 1}`, stroke: INK, 'stroke-width': 3.5, 'stroke-linecap': 'round' }));
    } else {
      parts.push(svg('path', { d: `M ${x - 11} ${y} Q ${x} ${y + 7} ${x + 11} ${y}`, fill: 'none', stroke: INK, 'stroke-width': 4.5, 'stroke-linecap': 'round' }));
    }
    parts.push(brow(3, 3, -2));
  } else {
    parts.push(...round(9.5));
  }
  return parts;
}

// The mouth under the nose.
function mouth(feeling, subtle) {
  const line = (d, width = 4.5) => svg('path', { d, fill: 'none', stroke: INK, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  switch (feeling) {
    case 'happy':
      if (subtle) return [line('M 104 140 Q 120 152 136 140')];
      return [
        svg('path', { d: 'M 97 136 Q 120 172 143 136 Z', fill: MOUTH, stroke: INK, 'stroke-width': 3.5, 'stroke-linejoin': 'round' }),
        svg('ellipse', { cx: 120, cy: 156, rx: 10, ry: 7, fill: TONGUE }),
      ];
    case 'sad':
      return [line(subtle ? 'M 106 150 Q 120 143 134 150' : 'M 102 154 Q 120 136 138 154')];
    case 'angry':
      if (subtle) return [line('M 105 148 Q 120 142 135 148', 5)];
      return [
        svg('path', { d: 'M 100 154 Q 120 132 140 154 Z', fill: MOUTH, stroke: INK, 'stroke-width': 3.5, 'stroke-linejoin': 'round' }),
        svg('path', { d: 'M 106 149 L 109 141 L 112 147 M 128 147 L 131 141 L 134 149', fill: '#ffffff', stroke: '#ffffff', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }),
      ];
    case 'scared':
      return [line(subtle ? 'M 106 147 q 3.5 -3 7 0 t 7 0 t 7 0 t 7 0' : 'M 100 148 q 5 -7 10 0 t 10 0 t 10 0 t 10 0', 4)];
    case 'surprised':
      return [svg('ellipse', { cx: 120, cy: 150, rx: subtle ? 6 : 9, ry: subtle ? 7 : 12, fill: MOUTH, stroke: INK, 'stroke-width': 3 })];
    case 'tired':
      if (subtle) return [line('M 108 146 L 132 146')];
      // A big yawn.
      return [
        svg('ellipse', { cx: 120, cy: 152, rx: 13, ry: 15, fill: MOUTH, stroke: INK, 'stroke-width': 3 }),
        svg('ellipse', { cx: 120, cy: 160, rx: 7, ry: 5, fill: TONGUE }),
      ];
    default:
      return [line('M 106 142 Q 120 150 134 142')];
  }
}

// The big signs of a strong feeling: hearts, a tear, an angry mark, sweat, "!" and "Zzz".
function signs(feeling) {
  switch (feeling) {
    case 'happy':
      return [heart(36, 40, 1), heart(200, 30, 0.8), sparkle(206, 92), sparkle(30, 100)];
    case 'sad':
      return [svg('path', { class: 'dog-tear', d: 'M 92 110 C 86 122 84 128 92 130 C 100 128 98 122 92 110 Z', fill: '#5ab7f0', stroke: '#2f86c6', 'stroke-width': 1.5 })];
    case 'angry':
      return [
        // The cartoon anger mark: four little bent strokes.
        svg('path', {
          class: 'dog-puff',
          d: 'M 194 14 Q 202 20 200 10 M 214 14 Q 206 20 208 10 M 194 34 Q 202 28 200 38 M 214 34 Q 206 28 208 38',
          stroke: '#e63b3b', 'stroke-width': 5, 'stroke-linecap': 'round', fill: 'none',
        }),
        svg('circle', { cx: 84, cy: 122, r: 9, fill: '#ff6b6b', opacity: 0.45 }),
        svg('circle', { cx: 156, cy: 122, r: 9, fill: '#ff6b6b', opacity: 0.45 }),
      ];
    case 'scared':
      return [
        svg('path', { d: 'M 186 52 C 180 64 178 70 186 72 C 194 70 192 64 186 52 Z', fill: '#bfe7ff', stroke: '#4aa3df', 'stroke-width': 2 }),
        svg('path', { d: 'M 30 110 l -10 -4 M 32 128 l -12 0 M 210 110 l 10 -4 M 208 128 l 12 0', stroke: '#7a6a5a', 'stroke-width': 3.5, 'stroke-linecap': 'round' }),
      ];
    case 'surprised':
      return [svg('text', { x: 196, y: 54, 'font-size': 46, 'font-weight': 900, fill: '#ff9f1c', stroke: '#b35c00', 'stroke-width': 2, 'text-anchor': 'middle', 'font-family': 'Arial Rounded MT Bold, Trebuchet MS, sans-serif' }, [document.createTextNode('!')])];
    case 'tired':
      return [svg('g', { class: 'dog-zzz', fill: '#6b7fd6', 'font-weight': 900, 'font-family': 'Arial Rounded MT Bold, Trebuchet MS, sans-serif' }, [
        svg('text', { x: 178, y: 58, 'font-size': 20 }, [document.createTextNode('z')]),
        svg('text', { x: 192, y: 40, 'font-size': 26 }, [document.createTextNode('z')]),
        svg('text', { x: 208, y: 20, 'font-size': 32 }, [document.createTextNode('Z')]),
      ])];
    default:
      return [];
  }
}

function heart(x, y, scale) {
  return svg('path', {
    class: 'dog-heart',
    d: 'M 0 6 C -12 -6 -4 -16 0 -8 C 4 -16 12 -6 0 6 Z',
    fill: '#ff5c8a',
    transform: `translate(${x} ${y}) scale(${scale * 1.4})`,
  });
}

function sparkle(x, y) {
  return svg('path', { d: `M ${x} ${y - 9} L ${x + 3} ${y - 3} L ${x + 9} ${y} L ${x + 3} ${y + 3} L ${x} ${y + 9} L ${x - 3} ${y + 3} L ${x - 9} ${y} L ${x - 3} ${y - 3} Z`, fill: '#ffc93c' });
}

// The dog with `feeling`: strong (big signs) or `subtle` (only a little, without signs).
export function drawDog(feeling, { subtle = false } = {}) {
  const amount = subtle ? 0.55 : 1;
  const pose = POSES[feeling] ?? POSES.neutral;
  const { neutral } = POSES;
  const earAngle = mix(neutral.ear, pose.ear, amount);
  const tailAngle = mix(neutral.tail, pose.tail, subtle ? 0.75 : 1);
  const headDrop = mix(0, pose.headDrop, amount);

  const head = svg('g', { class: 'dog-head', transform: `translate(0 ${headDrop})` }, [
    ear(-1, earAngle),
    ear(1, earAngle),
    svg('ellipse', { cx: 120, cy: 104, rx: 68, ry: 60, fill: FUR }),
    // A light patch over the forehead and the muzzle.
    svg('path', { d: 'M 112 52 C 116 44 124 44 128 52 L 132 100 L 108 100 Z', fill: MUZZLE, opacity: 0.85 }),
    svg('ellipse', { cx: 120, cy: 134, rx: 38, ry: 28, fill: MUZZLE }),
    (feeling === 'happy' || feeling === 'surprised') && !subtle && svg('circle', { cx: 78, cy: 124, r: 9, fill: BLUSH, opacity: 0.7 }),
    (feeling === 'happy' || feeling === 'surprised') && !subtle && svg('circle', { cx: 162, cy: 124, r: 9, fill: BLUSH, opacity: 0.7 }),
    ...eye(feeling, -1, 94, 96, subtle),
    ...eye(feeling, 1, 146, 96, subtle),
    svg('ellipse', { cx: 120, cy: 120, rx: 13, ry: 9, fill: INK }),
    svg('ellipse', { cx: 116, cy: 117, rx: 4, ry: 2.5, fill: '#ffffff', opacity: 0.6 }),
    svg('path', { d: 'M 120 128 L 120 136', stroke: INK, 'stroke-width': 3.5, 'stroke-linecap': 'round' }),
    ...mouth(feeling, subtle),
  ]);

  const body = svg('g', { class: 'dog-body' }, [
    tail(tailAngle),
    svg('ellipse', { cx: 120, cy: 190, rx: 56, ry: 42, fill: FUR }),
    svg('ellipse', { cx: 120, cy: 196, rx: 30, ry: 30, fill: MUZZLE }),
    svg('ellipse', { cx: 96, cy: 226, rx: 17, ry: 10, fill: MUZZLE }),
    svg('ellipse', { cx: 144, cy: 226, rx: 17, ry: 10, fill: MUZZLE }),
    // The collar with a little round tag.
    svg('path', { d: 'M 78 158 Q 120 176 162 158', fill: 'none', stroke: '#e63b3b', 'stroke-width': 9, 'stroke-linecap': 'round' }),
    svg('circle', { cx: 120, cy: 172, r: 7, fill: '#ffd23f', stroke: '#c99a00', 'stroke-width': 2 }),
    head,
  ]);

  return svg('svg', {
    class: `dog-figure is-${feeling}${subtle ? ' is-subtle' : ''}`,
    viewBox: '0 -6 240 246',
    'aria-hidden': 'true',
  }, [
    svg('ellipse', { cx: 120, cy: 234, rx: 74, ry: 7, fill: 'rgb(0 0 0 / 0.12)' }),
    body,
    ...(subtle ? [] : signs(feeling)),
  ]);
}

// The pictures of a situation on a card: they show what happens, never a face.
function scene(pictures) {
  return el('div', { className: 'dog-scene', attrs: { 'aria-hidden': 'true' } },
    pictures.map((picture, i) => el('span', { text: picture, attrs: { style: `--i:${i}` } })));
}

export function renderDogStage(task) {
  if (task.kind === 'situation') return el('div', { className: 'dog-stage is-situation' }, [scene(task.scene)]);
  const stage = el('div', { className: 'dog-stage is-face' });
  stage.append(drawDog(task.feeling, { subtle: task.subtle }));
  return stage;
}
