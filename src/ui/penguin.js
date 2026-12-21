// The view of the penguin's directions mini-game: an icy card with the spoken prompt,
// the penguin, and one stage per variant: a snowy scene to tap a thing in ("Where
// is ...?"), or a field of ice floes with a row of arrow cards ("Lay a path").
// Buttons and drags do not act on their own: they emit `select` commands (an arrow card
// dragged into the row sends the same as a tap), and the mini-game reacts to them
// (docs/adr/0001-input-as-generic-commands.md). For the keyboard, the view moves a focus between the things of a scene on `direction`.
import './penguin.css';
import { attachDragToTarget } from './dragToTarget.js';
import { el, ANIMAL_ICONS } from './dom.js';
import { quitButton } from './closeButton.js';
import { readable } from './readAloud.js';
import { COMMANDS } from '../input/commands.js';
import { REF_EMOJI, THING_EMOJI } from '../minigames/penguin/where.js';

export const ARROWS = { left: '←', up: '↑', down: '↓', right: '→' };
const ARROW_ORDER = ['left', 'up', 'down', 'right'];

function restart(node, className) {
  node.classList.remove(className);
  void node.offsetWidth; // restart the animation on repeated taps
  node.classList.add(className);
}

// Small sparkles that fly out of `container` for a moment.
function burst(container, signs = ['❄', '★']) {
  for (let i = 0; i < 8; i++) {
    const spark = el('span', { className: 'pg-spark', text: signs[i % signs.length], attrs: { 'aria-hidden': 'true' } });
    const angle = (i / 8) * Math.PI * 2;
    spark.style.setProperty('--dx', `${Math.cos(angle) * 60}px`);
    spark.style.setProperty('--dy', `${Math.sin(angle) * 50}px`);
    container.append(spark);
    setTimeout(() => spark.remove(), 900);
  }
}

// The penguin of "Where is ...?", drawn facing the child: the emoji looks to the side,
// which would make "in front of" look like "to the left of".
const PENGUIN_SVG = `<svg viewBox="0 0 100 100" aria-hidden="true">
  <ellipse cx="32" cy="94" rx="12" ry="5" fill="#f5a623"/><ellipse cx="68" cy="94" rx="12" ry="5" fill="#f5a623"/>
  <ellipse cx="17" cy="62" rx="9" ry="22" fill="#1f2a3a" transform="rotate(18 17 62)"/>
  <ellipse cx="83" cy="62" rx="9" ry="22" fill="#1f2a3a" transform="rotate(-18 83 62)"/>
  <ellipse cx="50" cy="56" rx="33" ry="38" fill="#1f2a3a"/>
  <ellipse cx="50" cy="64" rx="23" ry="29" fill="#ffffff"/>
  <ellipse cx="38" cy="36" rx="10" ry="11" fill="#ffffff"/><ellipse cx="62" cy="36" rx="10" ry="11" fill="#ffffff"/>
  <circle cx="40" cy="38" r="5" fill="#1d1d1d"/><circle cx="60" cy="38" r="5" fill="#1d1d1d"/>
  <circle cx="41.5" cy="36" r="1.8" fill="#ffffff"/><circle cx="61.5" cy="36" r="1.8" fill="#ffffff"/>
  <path d="M41 47 L59 47 L50 57 Z" fill="#f5a623"/>
  <circle cx="28" cy="52" r="5" fill="#ff9aa2" opacity="0.6"/><circle cx="72" cy="52" r="5" fill="#ff9aa2" opacity="0.6"/>
</svg>`;

function referenceFigure(kind) {
  const figure = el('span', { className: `pg-ref is-${kind}`, attrs: { 'aria-hidden': 'true' } });
  if (kind === 'penguin') figure.innerHTML = PENGUIN_SVG; // fixed markup, no user text
  else figure.textContent = REF_EMOJI[kind];
  return figure;
}

const place = (node, { x, y }) => {
  node.style.setProperty('--x', x);
  node.style.setProperty('--y', y);
};

export function renderPenguinView({ t, onRepeat, emit }) {
  let targets = []; // { node, target } of the current stage, for keyboard focus
  let focused = null;

  const promptText = el('p');
  const progress = el('span', { className: 'pg-progress' });
  const feedback = readable(el('p', { className: 'pg-feedback', attrs: { 'aria-live': 'polite' } }));
  const guide = el('div', { className: 'pg-guide', text: ANIMAL_ICONS.penguin, attrs: { 'aria-hidden': 'true' } });
  const stage = el('div', { className: 'pg-stage' });

  function targetButton(target, className, children, { label, focusable = true } = {}) {
    const node = el('button', {
      className,
      attrs: { type: 'button', ...(label ? { 'aria-label': label } : {}) },
      onClick: () => emit({ type: COMMANDS.SELECT, target }),
    }, children);
    if (focusable) targets.push({ node, target });
    return node;
  }

  function setStage(children) {
    setFocus(null);
    targets = [];
    stage.replaceChildren(...children());
  }

  const node = el('div', { className: 'pg' }, [
    el('div', { className: 'pg-snow', attrs: { 'aria-hidden': 'true' } }, Array.from({ length: 10 }, (_, i) => el('span', { className: `pg-flake pg-flake-${i + 1}`, text: '❄' }))),
    el('div', { className: 'pg-berg is-a', attrs: { 'aria-hidden': 'true' } }),
    el('div', { className: 'pg-berg is-b', attrs: { 'aria-hidden': 'true' } }),
    el('div', { className: 'pg-header' }, [
      el('span', { className: 'pg-icon', text: ANIMAL_ICONS.penguin }),
      progress,
      quitButton(t, emit),
    ]),
    el('div', { className: 'pg-card' }, [
      readable(el('div', { className: 'pg-prompt' }, [
        guide,
        promptText,
        el('button', { className: 'pg-repeat', text: '🔊', attrs: { type: 'button', 'aria-label': t('stand.repeat') }, onClick: onRepeat }),
      ]), onRepeat),
      stage,
      feedback,
    ]),
  ]);

  // --- Where is ...? --------------------------------------------------------------

  function showScene(scene, { index, total }) {
    progress.replaceChildren(t('game.progress', { current: index + 1, total }));
    const buttons = new Map();
    setStage(() => {
      const grid = el('div', { className: 'pg-scene' });
      grid.style.setProperty('--cols', scene.cols);
      grid.style.setProperty('--rows', scene.rows);
      for (let row = 0; row < scene.rows; row++) {
        for (let col = 0; col < scene.cols; col++) {
          const ref = scene.refs.find((each) => each.col === col && each.row === row);
          const here = scene.items.filter((item) => item.col === col && item.row === row);
          const cell = el('div', { className: ref ? 'pg-cell is-ref' : 'pg-cell' });
          if (ref) cell.append(referenceFigure(ref.kind));
          for (const item of here) {
            const className = `pg-item${item.layer ? ` is-${item.layer}` : ''}`;
            const button = targetButton({ kind: 'item', value: item.id }, className, [el('span', { className: 'pg-pic', text: THING_EMOJI[item.thing], attrs: { 'aria-hidden': 'true' } })], { label: t(`penguin.name.${item.thing}`) });
            buttons.set(item.id, button);
            cell.append(button);
          }
          grid.append(cell);
        }
      }
      // Keyboard order: row by row, so the first arrow press lands top left.
      targets.sort((a, b) => {
        const ia = scene.items[a.target.value];
        const ib = scene.items[b.target.value];
        return ia.row - ib.row || ia.col - ib.col;
      });
      return [grid];
    });

    return {
      answer(chosen, right, correct) {
        for (const button of buttons.values()) button.disabled = true;
        const rightButton = buttons.get(right);
        rightButton.classList.add('is-right');
        if (correct) burst(rightButton.parentElement);
        else restart(buttons.get(chosen), 'is-wrong');
      },
    };
  }

  // --- Lay a path -------------------------------------------------------------------

  function showPath(level, { index, total }) {
    progress.replaceChildren(t('game.progress', { current: index + 1, total }));
    let penguin;
    let fish;
    let field;
    let program;
    const slots = [];
    const holes = new Set(level.holes.map(({ x, y }) => `${x},${y}`));
    setStage(() => {
      field = el('div', { className: 'pg-field' });
      field.style.setProperty('--cols', level.width);
      field.style.setProperty('--rows', level.height);
      for (let y = 0; y < level.height; y++) {
        for (let x = 0; x < level.width; x++) {
          const hole = holes.has(`${x},${y}`);
          field.append(el('span', { className: hole ? 'pg-floe is-hole' : 'pg-floe', attrs: { 'aria-hidden': 'true' } }, hole ? [el('span', { className: 'pg-ripple' })] : []));
        }
      }
      fish = el('span', { className: 'pg-token pg-goal', text: '🐟', attrs: { 'aria-hidden': 'true' } });
      place(fish, level.goal);
      penguin = el('span', { className: 'pg-token pg-walker', text: '🐧', attrs: { 'aria-hidden': 'true' } });
      place(penguin, level.start);
      field.append(fish, penguin);

      program = el('div', { className: 'pg-program', attrs: { 'aria-live': 'polite', 'aria-label': t('penguin.path.cards') } });
      program.style.setProperty('--slots', level.maxCards);
      program.style.setProperty('--half', Math.ceil(level.maxCards / 2));
      program.classList.toggle('is-long', level.maxCards > 7);
      for (let i = 0; i < level.maxCards; i++) {
        const slot = el('span', { className: 'pg-slot' });
        slots.push(slot);
        program.append(slot);
      }
      const programBox = el('div', { className: 'pg-program-box' }, [el('span', { className: 'pg-program-label', text: t('penguin.path.cards'), attrs: { 'aria-hidden': 'true' } }), program]);
      const arrows = ARROW_ORDER.map((direction) => {
        const button = targetButton(
          { kind: 'arrow', value: direction },
          `pg-arrow is-${direction}`,
          [el('span', { text: ARROWS[direction], attrs: { 'aria-hidden': 'true' } })],
          { label: t(`penguin.path.arrow.${direction}`), focusable: false },
        );
        // An arrow card can also be dragged into the row of cards: the same as a tap.
        attachDragToTarget(button, {
          layer: node,
          targets: () => [programBox],
          onDrop: () => emit({ type: COMMANDS.SELECT, target: { kind: 'arrow', value: direction } }),
        });
        return button;
      });
      const controls = el('div', { className: 'pg-controls' }, [
        el('div', { className: 'pg-arrows' }, arrows),
        el('div', { className: 'pg-actions' }, [
          targetButton({ kind: 'undo' }, 'pg-undo', [el('span', { text: '⌫', attrs: { 'aria-hidden': 'true' } })], { label: t('penguin.path.undo'), focusable: false }),
          targetButton({ kind: 'go' }, 'pg-go', [el('span', { text: t('penguin.path.go') })], { focusable: false }),
        ]),
      ]);
      return [el('div', { className: 'pg-pond' }, [field]), programBox, controls];
    });

    let at = level.start;
    const visible = ({ x, y }) => ({ x: Math.min(level.width - 0.6, Math.max(-0.4, x)), y: Math.min(level.height - 0.6, Math.max(-0.4, y)) });
    const result = {
      hintShown: false,
      setCards(cards) {
        slots.forEach((slot, i) => {
          const direction = cards[i];
          slot.className = direction ? `pg-slot is-card is-${direction}` : 'pg-slot';
          slot.textContent = direction ? ARROWS[direction] : '';
          if (direction && i === cards.length - 1) restart(slot, 'is-new');
        });
      },
      setRunning(running) {
        node.classList.toggle('is-running', running);
        if (!running) for (const slot of slots) slot.classList.remove('is-active');
      },
      walkTo(cell, cardIndex) {
        slots.forEach((slot, i) => slot.classList.toggle('is-active', i === cardIndex));
        // The penguin looks the way it walks.
        if (cell.x !== at.x) penguin.classList.toggle('is-left', cell.x < at.x);
        at = cell;
        place(penguin, visible(cell));
        restart(penguin, 'is-step');
      },
      splash(failedAt) {
        slots[failedAt]?.classList.add('is-wrong');
        penguin.classList.add('is-splash');
        const drops = el('span', { className: 'pg-token pg-drops', text: '💦', attrs: { 'aria-hidden': 'true' } });
        drops.style.cssText = penguin.style.cssText;
        field.append(drops);
        setTimeout(() => drops.remove(), 1600);
      },
      missed() {
        restart(penguin, 'is-puzzled');
      },
      reset() {
        at = level.start;
        penguin.classList.remove('is-splash', 'is-left', 'is-puzzled');
        place(penguin, level.start);
      },
      showHint(way) {
        result.hintShown = true;
        let print = level.start;
        const steps = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
        for (const direction of way.slice(0, -1)) {
          print = { x: print.x + steps[direction][0], y: print.y + steps[direction][1] };
          const mark = el('span', { className: 'pg-token pg-print', text: '🐾', attrs: { 'aria-hidden': 'true' } });
          place(mark, print);
          field.insertBefore(mark, fish);
        }
      },
      eat() {
        fish.classList.add('is-eaten');
        penguin.classList.add('is-happy');
        burst(field, ['🐟', '★']);
      },
    };
    return result;
  }

  function setFocus(entry) {
    focused?.node.classList.remove('is-focused');
    focused = entry;
    if (!entry) return;
    entry.node.classList.add('is-focused');
    entry.node.focus({ preventScroll: false });
  }

  const center = (target) => {
    const r = target.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };

  return {
    node,
    showScene,
    showPath,
    setPrompt(text) {
      promptText.textContent = text;
    },
    say(text) {
      feedback.textContent = text;
    },
    cheer: () => restart(guide, 'is-cheer'),
    wiggle: () => restart(guide, 'is-wiggle'),
    // Moves the keyboard focus to the nearest thing in a direction.
    moveFocus(dx, dy) {
      const usable = targets.filter((entry) => !entry.node.disabled && entry.node.isConnected);
      if (usable.length === 0) return setFocus(null);
      if (!focused || focused.node.disabled || !usable.includes(focused)) return setFocus(usable[0]);
      const from = center(focused.node);
      let best = null;
      let bestScore = Infinity;
      for (const entry of usable) {
        if (entry === focused) continue;
        const to = center(entry.node);
        const along = (to.x - from.x) * dx + (to.y - from.y) * dy;
        if (along <= 4) continue;
        const across = Math.abs((to.x - from.x) * dy - (to.y - from.y) * dx);
        const score = along + across * 2.5;
        if (score < bestScore) {
          bestScore = score;
          best = entry;
        }
      }
      if (best) setFocus(best);
    },
    focusedTarget() {
      return focused && !focused.node.disabled && focused.node.isConnected ? focused.target : null;
    },
  };
}
