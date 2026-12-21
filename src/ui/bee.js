// The view of the bee's shapes mini-game: a honey-yellow meadow with the bee, her speech
// bubble, the honeycomb progress and a stage for the current task. Taps, clicks and drags
// only emit commands; the mini-game reacts to them (docs/adr/0001-input-as-generic-commands.md).
import { el } from './dom.js';
import { quitButton } from './closeButton.js';
import { readable } from './readAloud.js';
import { COMMANDS } from '../input/commands.js';
import { parseItem } from '../minigames/bee/patterns.js';
import { SHAPE_ASPECT, SHAPE_PATHS, SMALL_SCALE, beeCharacter, flower, hexPoints, placeShape, shapeIcon, shapePiece, sharedDefs, svg } from './beeShapes.js';
import './bee.css';

const DRAG_START_PX = 10;
const CELL = 50; // radius of a honeycomb cell
const OPTION_COLORS = ['blue', 'red', 'green', 'purple', 'orange', 'pink'];
const DISPLAY_COLORS = { circle: 'red', oval: 'pink', triangle: 'blue', square: 'green', rectangle: 'purple', rhombus: 'orange', pentagon: 'pink', hexagon: 'orange', star: 'orange', heart: 'red' };

// Cells of the honeycomb board in axial coordinates, for 3 to 7 holes.
const BOARD_LAYOUTS = {
  3: [[0, 0], [1, 0], [0, 1]],
  4: [[0, 0], [1, 0], [-1, 1], [0, 1]],
  5: [[-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1]],
  6: [[0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1]],
  7: [[0, 0], [1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]],
};

const cellCenter = ([q, r]) => ({ x: Math.sqrt(3) * CELL * 1.06 * (q + r / 2), y: 1.5 * CELL * 1.06 * r });

const holeBox = (slot) => {
  const [aw, ah] = SHAPE_ASPECT[slot.shape];
  const size = (slot.size === 'small' ? SMALL_SCALE : 1) * 64;
  return { w: size * aw, h: size * ah, r: slot.r };
};

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function renderBeeView({ t, total, onRepeat, emit }) {
  const select = (target) => emit({ type: COMMANDS.SELECT, target });

  const bee = el('div', { className: 'bee-buddy' });
  bee.append(beeCharacter());
  const promptText = el('p', { className: 'bee-prompt-text' });
  const feedback = readable(el('p', { className: 'bee-feedback', attrs: { 'aria-live': 'polite' } }));
  const stage = el('div', { className: 'bee-stage' });
  const progress = el('div', { className: 'bee-progress', attrs: { 'aria-hidden': 'true' } },
    Array.from({ length: total }, () => el('span', { className: 'bee-progress-cell' })));
  const effects = el('div', { className: 'bee-effects', attrs: { 'aria-hidden': 'true' } });

  const node = el('div', { className: 'bee' }, [
    sharedDefs(),
    el('div', { className: 'bee-meadow', attrs: { 'aria-hidden': 'true' } }, [
      wrap('bee-flower-1', flower('#ff8fb8')),
      wrap('bee-flower-2', flower('#ffffff', 48)),
      wrap('bee-flower-3', flower('#b993ff', 54)),
      wrap('bee-flower-4', flower('#ff9b4a', 44)),
    ]),
    el('div', { className: 'quiz-header bee-header' }, [
      progress,
      quitButton(t, emit),
    ]),
    el('div', { className: 'bee-talk' }, [
      bee,
      readable(el('div', { className: 'bee-bubble' }, [
        promptText,
        el('button', { className: 'quiz-repeat bee-repeat', text: '🔊', attrs: { type: 'button', 'aria-label': t('stand.repeat') }, onClick: onRepeat }),
      ]), onRepeat),
    ]),
    stage,
    feedback,
    effects,
  ]);

  let task = null;

  function wrap(className, child) {
    const box = el('div', { className: `bee-flower-box ${className}` });
    box.append(child);
    return box;
  }

  // --- stages -------------------------------------------------------------

  function tray(pieces, kind) {
    return el('div', { className: 'bee-tray' }, pieces.map((piece) => {
      const button = el('button', {
        className: 'bee-piece',
        attrs: { type: 'button', 'data-piece': piece.id, 'data-shape': piece.shape, 'data-size': piece.size ?? '', 'aria-label': t(`bee.shape.${piece.shape}`) },
      });
      button.append(kind === 'build'
        ? shapeIcon(piece.shape, piece.color, { r: piece.r, w: piece.w, h: piece.h })
        : shapeIcon(piece.shape, piece.color, { r: piece.r, size: piece.size }));
      attachDrag(button, piece.id);
      return button;
    }));
  }

  function sortBoard(slots) {
    const centers = BOARD_LAYOUTS[slots.length].map(cellCenter);
    const xs = centers.map((c) => c.x);
    const ys = centers.map((c) => c.y);
    const pad = CELL + 8;
    const box = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) - Math.min(...xs) + 2 * pad, Math.max(...ys) - Math.min(...ys) + 2 * pad];
    const board = svg('svg', { viewBox: box.join(' '), class: 'bee-board' });
    slots.forEach((slot, i) => {
      const { x, y } = centers[i];
      // The inner group carries the CSS animations; the outer one keeps its position.
      board.append(svg('g', { class: 'bee-cell', 'data-slot': i, 'data-shape': slot.shape, 'data-size': slot.size, transform: `translate(${x} ${y})` }, [
        svg('g', { class: 'bee-cell-inner' }, [
          svg('polygon', { class: 'bee-cell-hex', points: hexPoints(CELL) }),
          svg('polygon', { class: 'bee-cell-shine', points: hexPoints(CELL * 0.8) }),
          svg('path', { class: 'bee-hole', d: SHAPE_PATHS[slot.shape], transform: placeShape(holeBox(slot)), 'vector-effect': 'non-scaling-stroke' }),
          svg('g', { class: 'bee-cell-fill' }),
        ]),
      ]));
    });
    return board;
  }

  function picture(task) {
    const outlines = task.silhouette
      ? [
          svg('g', { class: 'bee-silhouette-edge' }, task.slots.map((slot) => svg('path', { d: SHAPE_PATHS[slot.shape], transform: placeShape(slot), 'vector-effect': 'non-scaling-stroke' }))),
          svg('g', { class: 'bee-silhouette-fill' }, task.slots.map((slot) => svg('path', { d: SHAPE_PATHS[slot.shape], transform: placeShape(slot) }))),
        ]
      : [svg('g', { class: 'bee-outlines' }, task.slots.map((slot) => svg('path', { d: SHAPE_PATHS[slot.shape], transform: placeShape(slot), 'vector-effect': 'non-scaling-stroke' })))];
    return svg('svg', { viewBox: '-4 -4 108 108', class: `bee-picture is-${task.picture}${task.silhouette ? ' is-silhouette' : ''}` }, [
      svg('path', { class: 'bee-grass', d: 'M -4 91 Q 25 85 50 89 T 104 88 V 104 H -4 Z' }),
      ...outlines,
      svg('g', { class: 'bee-picture-pieces' }),
      svg('g', { class: 'bee-hits' }, task.slots.map((slot, i) =>
        svg('path', { class: 'bee-hit', 'data-slot': i, 'data-shape': slot.shape, d: SHAPE_PATHS[slot.shape], transform: placeShape(slot), 'vector-effect': 'non-scaling-stroke' }))),
    ]);
  }

  function itemChip(key) {
    const item = parseItem(key);
    return shapeIcon(item.shape, item.color, { size: item.size });
  }

  function display(task) {
    const { display: shown } = task;
    if (shown.type === 'pattern') {
      const row = el('div', { className: 'bee-row' }, shown.row.map((key, i) => {
        const chip = el('div', { className: `bee-chip${i === shown.gap ? ' is-gap' : ''}`, attrs: { 'data-item': i === shown.gap ? '' : key } });
        if (i === shown.gap) chip.append(el('span', { className: 'bee-chip-question', text: '?' }));
        else chip.append(itemChip(key));
        return chip;
      }));
      row.style.setProperty('--count', shown.row.length);
      return row;
    }
    if (shown.type === 'object') return el('div', { className: 'bee-object', text: shown.emoji });
    if (shown.type === 'shape') {
      const box = el('div', { className: 'bee-big-shape', attrs: { 'data-shape': shown.shape } });
      box.append(shapeIcon(shown.shape, DISPLAY_COLORS[shown.shape], { r: shown.r }));
      return box;
    }
    return el('div', { className: 'bee-number', attrs: { 'data-count': shown.value } }, [
      el('span', { className: 'bee-number-value', text: String(shown.value) }),
      el('span', { className: 'bee-number-dots' }, Array.from({ length: shown.value }, () => el('span', { className: 'bee-dot' }))),
    ]);
  }

  function options(task) {
    return el('div', { className: `bee-options is-${task.optionType}` }, task.options.map((value, i) => {
      const button = el('button', {
        className: 'bee-option',
        attrs: { type: 'button', 'data-value': String(value) },
        onClick: () => select({ kind: 'choice', value }),
      });
      if (task.optionType === 'number') button.append(el('span', { text: String(value) }));
      else if (task.optionType === 'shape') {
        button.setAttribute('aria-label', t(`bee.shape.${value}`));
        button.append(shapeIcon(value, OPTION_COLORS[i % OPTION_COLORS.length]));
      } else button.append(itemChip(value));
      return button;
    }));
  }

  // --- dragging a piece onto a slot ------------------------------------------

  // A press selects the piece; dragging it and letting go over a slot selects that slot.
  // Keyboard clicks (detail 0) select too; mouse clicks were already handled on press.
  function attachDrag(button, id) {
    let start = null;
    let ghost = null;
    button.addEventListener('click', (event) => {
      if (event.detail === 0) select({ kind: 'piece', id });
    });
    button.addEventListener('pointerdown', (event) => {
      if (button.disabled) return;
      start = { x: event.clientX, y: event.clientY };
      button.setPointerCapture?.(event.pointerId);
      select({ kind: 'piece', id });
    });
    button.addEventListener('pointermove', (event) => {
      if (!start) return;
      if (!ghost && Math.hypot(event.clientX - start.x, event.clientY - start.y) > DRAG_START_PX) {
        ghost = el('div', { className: 'bee-ghost' });
        ghost.append(button.firstChild.cloneNode(true));
        node.append(ghost);
        button.classList.add('is-dragging');
      }
      if (ghost) ghost.style.transform = `translate(${event.clientX}px, ${event.clientY}px)`;
    });
    const end = (event) => {
      if (!start) return;
      start = null;
      if (!ghost) return;
      ghost.remove();
      ghost = null;
      button.classList.remove('is-dragging');
      if (event.type !== 'pointerup') return;
      const slot = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-slot]');
      if (slot) select({ kind: 'slot', index: Number(slot.dataset.slot) });
    };
    button.addEventListener('pointerup', end);
    button.addEventListener('pointercancel', end);
  }

  stage.addEventListener('click', (event) => {
    const slot = event.target.closest?.('[data-slot]');
    if (slot) select({ kind: 'slot', index: Number(slot.dataset.slot) });
  });

  // --- effects ----------------------------------------------------------------

  function burst(target, count = 10) {
    if (!target || reducedMotion()) return;
    const area = node.getBoundingClientRect();
    const rect = target.getBoundingClientRect();
    const x = rect.left + rect.width / 2 - area.left;
    const y = rect.top + rect.height / 2 - area.top;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const distance = 50 + Math.random() * 50;
      const spark = el('span', { className: 'bee-spark', text: i % 3 === 0 ? '✦' : '•' });
      spark.style.left = `${x}px`;
      spark.style.top = `${y}px`;
      spark.style.setProperty('--dx', `${Math.cos(angle) * distance}px`);
      spark.style.setProperty('--dy', `${Math.sin(angle) * distance}px`);
      effects.append(spark);
      spark.addEventListener('animationend', () => spark.remove(), { once: true });
    }
  }

  function honeyDrips() {
    if (reducedMotion()) return;
    const drips = el('div', { className: 'bee-drips' }, Array.from({ length: 7 }, (_, i) => {
      const drip = el('span', { className: 'bee-drip' });
      drip.style.left = `${8 + i * 14 + Math.random() * 6}%`;
      drip.style.animationDelay = `${Math.random() * 0.35}s`;
      drip.style.setProperty('--len', `${50 + Math.random() * 70}px`);
      return drip;
    }));
    stage.append(drips);
  }

  function setMood(mood) {
    bee.classList.remove('is-happy', 'is-think');
    void bee.offsetWidth; // restart the animation
    if (mood) bee.classList.add(`is-${mood}`);
  }

  const pieceButton = (id) => stage.querySelector(`.bee-piece[data-piece="${id}"]`);
  const slotNode = (index) => stage.querySelector(`[data-slot="${index}"]`);

  return {
    node,

    showTask({ task: next, prompt }) {
      task = next;
      promptText.textContent = prompt;
      feedback.textContent = '';
      setMood(null);
      let content;
      if (task.kind === 'sort') content = [sortBoard(task.slots), tray(task.pieces, 'sort')];
      else if (task.kind === 'build') content = [el('div', { className: 'bee-frame' }, [picture(task)]), tray(task.pieces, 'build')];
      else content = [el('div', { className: `bee-display is-${task.display.type}` }, [display(task)]), options(task)];
      stage.className = `bee-stage is-${task.kind}`;
      stage.replaceChildren(...content);
    },

    setProgress(index, results) {
      progress.childNodes.forEach((cell, i) => {
        cell.className = `bee-progress-cell${results[i] === true ? ' is-done' : results[i] === false ? ' is-missed' : ''}${i === index ? ' is-current' : ''}`;
      });
    },

    say(text) {
      feedback.textContent = text;
    },

    setSelected(id) {
      for (const button of stage.querySelectorAll('.bee-piece')) button.classList.toggle('is-selected', button.dataset.piece === id);
      stage.classList.toggle('has-selection', Boolean(id));
    },

    setFocus(target) {
      for (const focused of stage.querySelectorAll('.is-focus')) focused.classList.remove('is-focus');
      if (!target) return;
      const found = target.kind === 'piece' ? pieceButton(target.id)
        : target.kind === 'slot' ? slotNode(target.index)
        : stage.querySelector(`.bee-option[data-value="${target.value}"]`);
      found?.classList.add('is-focus');
    },

    placePiece(id, index) {
      const piece = task.pieces.find((p) => p.id === id);
      const slot = task.slots[index];
      const button = pieceButton(id);
      button.disabled = true;
      button.classList.add('is-used');
      button.classList.remove('is-selected');
      stage.classList.remove('has-selection');
      if (task.kind === 'sort') {
        const cell = slotNode(index);
        cell.classList.add('is-filled');
        cell.querySelector('.bee-cell-fill').append(shapePiece(piece.shape, piece.color, holeBox(slot), { class: 'bee-piece-shape is-landing' }));
        burst(cell, 8);
      } else {
        const layer = stage.querySelector('.bee-picture-pieces');
        // Keep the drawing order of the picture, so the fish's eye lies on its body.
        const shape = shapePiece(piece.shape, slot.color, slot, { class: 'bee-piece-shape is-landing', 'data-order': index });
        const after = [...layer.children].find((child) => Number(child.dataset.order) > index);
        layer.insertBefore(shape, after ?? null);
        slotNode(index).classList.add('is-filled');
        burst(slotNode(index), 8);
      }
    },

    rejectPiece(id, index) {
      for (const target of [pieceButton(id), slotNode(index)]) {
        if (!target) continue;
        target.classList.remove('is-nope');
        void target.getBoundingClientRect();
        target.classList.add('is-nope');
        target.addEventListener('animationend', () => target.classList.remove('is-nope'), { once: true });
      }
      setMood('think');
    },

    nudgeTray() {
      const trayNode = stage.querySelector('.bee-tray');
      trayNode?.classList.remove('is-nudge');
      void trayNode?.offsetWidth;
      trayNode?.classList.add('is-nudge');
    },

    showChoice({ value, answer, correct }) {
      for (const button of stage.querySelectorAll('.bee-option')) {
        button.disabled = true;
        if (button.dataset.value === String(answer)) button.classList.add('is-correct');
        else if (button.dataset.value === String(value)) button.classList.add('is-wrong');
      }
      const gap = stage.querySelector('.bee-chip.is-gap');
      if (gap) {
        gap.replaceChildren(itemChip(answer));
        gap.classList.add('is-solved');
      }
      if (correct) {
        burst(stage.querySelector('.bee-option.is-correct'), 12);
        honeyDrips();
      }
      setMood(correct ? 'happy' : 'think');
    },

    celebrate() {
      stage.classList.add('is-complete');
      honeyDrips();
      burst(stage.querySelector('.bee-board, .bee-frame'), 16);
      setMood('happy');
    },
  };
}
