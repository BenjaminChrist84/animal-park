// The view of the elephant's memory mini-game: a savanna card with the spoken prompt,
// the elephant, and one stage per variant (a memory board, or "What is missing?").
// Buttons do not act on their own: they emit `select` commands, and the mini-game
// reacts to them (docs/adr/0001-input-as-generic-commands.md). For the keyboard, the
// view moves a focus between its buttons on `direction` and tells the game which one it is.
import './elephant.css';
import { el, ANIMAL_ICONS } from './dom.js';
import { quitButton } from './closeButton.js';
import { readable } from './readAloud.js';
import { attachDragToTarget } from './dragToTarget.js';
import { COMMANDS } from '../input/commands.js';
import { emojiOf } from '../minigames/elephant/pictures.js';

function restart(node, className) {
  node.classList.remove(className);
  void node.offsetWidth; // restart the animation on repeated taps
  node.classList.add(className);
}

// Small stars that fly out of `container` for a moment.
function burst(container) {
  for (let i = 0; i < 8; i++) {
    const spark = el('span', { className: 'ele-spark', text: i % 2 ? '✦' : '★', attrs: { 'aria-hidden': 'true' } });
    const angle = (i / 8) * Math.PI * 2;
    spark.style.setProperty('--dx', `${Math.cos(angle) * 60}px`);
    spark.style.setProperty('--dy', `${Math.sin(angle) * 50}px`);
    container.append(spark);
    setTimeout(() => spark.remove(), 900);
  }
}

// Columns of a memory board with `count` cards, for the shape of the screen: as square
// as the cards allow ('wide'), fewer columns on a screen taller than wide ('tall'), and
// more on a phone held sideways ('flat'), so big boards get bigger cards.
const COLUMNS = {
  wide: { 6: 3, 8: 4, 10: 5, 12: 4, 16: 4, 18: 6, 20: 5, 24: 6, 30: 6 },
  tall: { 20: 4, 24: 4, 30: 5 },
  flat: { 12: 6, 16: 8, 18: 6, 20: 10, 24: 8, 30: 10 },
};
export const BOARD_SHAPES = Object.keys(COLUMNS);

export function boardColumns(count, shape = 'wide') {
  return COLUMNS[shape][count] ?? COLUMNS.wide[count] ?? Math.ceil(Math.sqrt(count));
}

const picture = (id, className = 'ele-pic') => el('span', { className, text: emojiOf(id), attrs: { 'aria-hidden': 'true' } });

export function renderElephantView({ t, onRepeat, emit }) {
  let targets = []; // { node, target } of the current stage, for keyboard focus
  let focused = null;

  const promptText = el('p');
  const progress = el('span', { className: 'ele-progress' });
  const feedback = readable(el('p', { className: 'ele-feedback', attrs: { 'aria-live': 'polite' } }));
  const elephant = el('div', { className: 'ele-guide', text: ANIMAL_ICONS.elephant, attrs: { 'aria-hidden': 'true' } });
  const stage = el('div', { className: 'ele-stage' });

  function targetButton(target, className, children, label) {
    const node = el('button', {
      className,
      attrs: { type: 'button', ...(label ? { 'aria-label': label } : {}) },
      onClick: () => emit({ type: COMMANDS.SELECT, target }),
    }, children);
    targets.push({ node, target });
    return node;
  }

  function setStage(children) {
    setFocus(null);
    targets = [];
    stage.replaceChildren(...children());
  }

  const node = el('div', { className: 'ele' }, [
    el('div', { className: 'ele-sun', attrs: { 'aria-hidden': 'true' } }),
    el('div', { className: 'ele-hill is-a', attrs: { 'aria-hidden': 'true' } }),
    el('div', { className: 'ele-hill is-b', attrs: { 'aria-hidden': 'true' } }),
    el('div', { className: 'ele-header' }, [
      el('span', { className: 'ele-icon', text: ANIMAL_ICONS.elephant }),
      progress,
      quitButton(t, emit),
    ]),
    el('div', { className: 'ele-card' }, [
      readable(el('div', { className: 'ele-prompt' }, [
        elephant,
        promptText,
        el('button', { className: 'ele-repeat', text: '🔊', attrs: { type: 'button', 'aria-label': t('stand.repeat') }, onClick: onRepeat }),
      ]), onRepeat),
      stage,
      feedback,
    ]),
  ]);

  // --- Memory -----------------------------------------------------------------

  // One board of a memory round; `index` and `total` count the boards of the round.
  function showMemory(cards, { index = 0, total = 1 } = {}) {
    const buttons = [];
    const dots = Array.from({ length: cards.length / 2 }, () => el('span', { className: 'ele-dot' }));
    let found = 0;
    progress.replaceChildren(total > 1 ? t('elephant.boardProgress', { current: index + 1, total }) : '');
    setStage(() => {
      // The cards are dealt in one after the other, as if shuffled onto the table.
      const board = el('div', { className: 'ele-board is-dealing' }, cards.map((card, i) => {
        const button = targetButton({ kind: 'card', value: card.id }, 'ele-memory-card', [
          el('span', { className: 'ele-card-inner' }, [
            el('span', { className: 'ele-card-back', text: '🥜', attrs: { 'aria-hidden': 'true' } }),
            el('span', { className: 'ele-card-front' }, [picture(card.picture)]),
          ]),
        ], t('elephant.card', { number: i + 1 }));
        button.style.setProperty('--deal', i);
        buttons[card.id] = button;
        return button;
      }));
      for (const shape of BOARD_SHAPES) {
        const columns = boardColumns(cards.length, shape);
        board.style.setProperty(`--cols-${shape}`, columns);
        board.style.setProperty(`--rows-${shape}`, Math.ceil(cards.length / columns));
      }
      // One dot per pair under the board; a found pair puts its picture in.
      return [board, el('div', { className: 'ele-dots', attrs: { 'aria-hidden': 'true' } }, dots)];
    });

    return {
      turnUp(id) {
        buttons[id].classList.add('is-up');
      },
      turnDown(ids) {
        for (const id of ids) buttons[id].classList.remove('is-up');
      },
      pair(ids) {
        for (const id of ids) {
          const button = buttons[id];
          button.classList.add('is-matched');
          button.disabled = true;
          burst(button);
        }
        dots[found]?.classList.add('is-filled');
        if (dots[found]) dots[found].textContent = emojiOf(cards[ids[0]].picture);
        found++;
      },
      shake(ids) {
        for (const id of ids) restart(buttons[id], 'is-shake');
      },
    };
  }

  // --- What is missing? -----------------------------------------------------------

  function frames(ids) {
    return el('div', { className: 'ele-shelf' }, ids.map((id) => el('span', { className: id ? 'ele-frame' : 'ele-frame is-gap', text: id ? undefined : '?' }, id ? [picture(id)] : [])));
  }

  function showMissing(task, { index, total }) {
    progress.replaceChildren(t('game.progress', { current: index + 1, total }));
    let shelf;
    let curtain;
    let options;
    let timerBar;
    setStage(() => {
      shelf = frames(task.shown);
      curtain = el('div', { className: 'ele-curtain', attrs: { 'aria-hidden': 'true' } }, [el('span', { text: '🐘' })]);
      timerBar = el('span', { className: 'ele-timer-bar' });
      timerBar.style.animationDuration = `${task.lookMs}ms`;
      options = el('div', { className: 'ele-options' }, [
        targetButton({ kind: 'ready' }, 'ele-ready', [el('span', { text: '🙈', attrs: { 'aria-hidden': 'true' } }), el('span', { text: t('elephant.ready') })]),
        el('span', { className: 'ele-timer', attrs: { 'aria-hidden': 'true' } }, [timerBar]),
      ]);
      return [el('div', { className: 'ele-window' }, [shelf, curtain]), options];
    });
    setFocus(targets[0]);
    const optionButtons = new Map();

    return {
      cover() {
        timerBar.style.animationPlayState = 'paused';
        targets = [];
        setFocus(null);
        options.replaceChildren();
        curtain.classList.add('is-closed');
      },
      reveal() {
        const next = frames(task.after);
        shelf.replaceWith(next);
        shelf = next;
        curtain.classList.remove('is-closed');
        // A picture can also be dragged onto the shelf: onto the empty spot where the
        // missing one was, or anywhere on a shuffled shelf without a gap. That is
        // the same choice as tapping it.
        const dropSpot = () => [shelf.querySelector('.is-gap') ?? shelf];
        options.replaceChildren(...task.options.map((id) => {
          const target = { kind: 'option', value: id };
          const button = targetButton(target, 'ele-option', [picture(id)]);
          attachDragToTarget(button, { layer: node, targets: dropSpot, onDrop: () => emit({ type: COMMANDS.SELECT, target }) });
          optionButtons.set(id, button);
          return button;
        }));
        options.classList.add('is-choices');
      },
      answer(chosen, correct) {
        for (const button of optionButtons.values()) button.disabled = true;
        const right = optionButtons.get(task.answer);
        right.classList.add('is-right');
        if (!correct) restart(optionButtons.get(chosen), 'is-wrong');
        // The missing picture comes back: into its gap, or at the end of a shuffled row.
        const gap = shelf.querySelector('.is-gap');
        const frame = gap ?? el('span', { className: 'ele-frame' });
        frame.classList.remove('is-gap');
        frame.classList.add('is-back');
        frame.replaceChildren(picture(task.answer));
        if (!gap) shelf.append(frame);
        if (correct) burst(frame);
      },
    };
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
    showMemory,
    showMissing,
    setPrompt(text) {
      promptText.textContent = text;
    },
    say(text) {
      feedback.textContent = text;
    },
    cheer: () => restart(elephant, 'is-cheer'),
    wiggle: () => restart(elephant, 'is-wiggle'),
    // Moves the keyboard focus to the nearest button in a direction.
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
