// The view of the beaver's puzzle game: a wooden frame on a river bank, the pieces
// in a tray beside it (or below it on narrow screens), and the beaver who talks.
// Buttons and drags do not act on their own: they emit `select` commands (a drag the
// same two as tapping the piece and then its place), and the mini-game reacts to them
// (docs/adr/0001-input-as-generic-commands.md). For the keyboard, the view moves a focus between pieces and places on `direction` and tells the game which one it is.
import './beaver.css';
import { el, ANIMAL_ICONS } from './dom.js';
import { quitButton } from './closeButton.js';
import { readable } from './readAloud.js';
import { COMMANDS } from '../input/commands.js';
import { attachDragToTarget } from './dragToTarget.js';
import { fitLayout } from '../minigames/beaver/layout.js';
import { PICTURE_HEIGHT, PICTURE_WIDTH, cellSize, piecePath, renderPicture, renderPiece } from './beaverArt.js';

function restart(node, className) {
  node.classList.remove(className);
  void node.offsetWidth; // restart the animation on repeated taps
  node.classList.add(className);
}

// Small stars that fly out of `container` for a moment.
function burst(container) {
  for (let i = 0; i < 8; i++) {
    const spark = el('span', { className: 'bv-spark', text: i % 2 ? '✦' : '★', attrs: { 'aria-hidden': 'true' } });
    const angle = (i / 8) * Math.PI * 2;
    spark.style.setProperty('--dx', `${Math.cos(angle) * 50}px`);
    spark.style.setProperty('--dy', `${Math.sin(angle) * 42}px`);
    container.append(spark);
    setTimeout(() => spark.remove(), 900);
  }
}

export function renderBeaverGame({ t, cols, rows, preview, onRepeat, emit }) {
  let targets = []; // { node, target } of pieces and places, for keyboard focus
  let focused = null;
  let puzzle = null; // { picture canvas, edges, placed, done }

  const promptText = el('p');
  const progress = el('span', { className: 'bv-progress' });
  const feedback = readable(el('p', { className: 'bv-feedback', attrs: { 'aria-live': 'polite' } }));
  const beaver = el('div', { className: 'bv-guide', text: ANIMAL_ICONS.beaver, attrs: { 'aria-hidden': 'true' } });

  // Without a preview in the frame, a small "box lid" shows the finished picture.
  const lid = el('canvas', { className: 'bv-lid', attrs: { width: 240, height: 180, role: 'img', 'aria-label': t('beaver.box') } });
  lid.hidden = preview > 0;

  const canvas = el('canvas', { className: 'bv-canvas', attrs: { width: PICTURE_WIDTH, height: PICTURE_HEIGHT, 'aria-hidden': 'true' } });
  const context = canvas.getContext('2d');
  const places = el('div', { className: 'bv-places' });
  const board = el('div', { className: 'bv-board' }, [canvas, places]);
  const trayNode = el('div', { className: 'bv-tray' });
  const play = el('div', { className: 'bv-play' }, [el('div', { className: 'bv-frame' }, [board]), trayNode]);
  let placeButtons = [];
  let pieceButtons = new Map();

  const node = el('div', { className: 'bv' }, [
    el('div', { className: 'bv-river', attrs: { 'aria-hidden': 'true' } }),
    el('div', { className: 'bv-header' }, [
      el('span', { className: 'bv-icon', text: ANIMAL_ICONS.beaver }),
      progress,
      quitButton(t, emit),
    ]),
    el('div', { className: 'bv-card' }, [
      readable(el('div', { className: 'bv-prompt' }, [
        beaver,
        promptText,
        lid,
        el('button', { className: 'bv-repeat', text: '🔊', attrs: { type: 'button', 'aria-label': t('stand.repeat') }, onClick: onRepeat }),
      ]), onRepeat),
      play,
      feedback,
    ]),
  ]);

  function targetButton(target, className, children, label) {
    const button = el('button', {
      className,
      attrs: { type: 'button', 'aria-label': label },
      // A click without a pointer (detail 0) comes from Enter or Space on the focused button.
      onClick: (event) => emit({ type: COMMANDS.SELECT, target: { ...target, viaKeyboard: event.detail === 0 } }),
    }, children);
    targets.push({ node: button, target });
    return button;
  }

  // --- Drawing the frame ---------------------------------------------------------

  function drawBoard() {
    const { width, height } = cellSize(cols, rows);
    context.clearRect(0, 0, PICTURE_WIDTH, PICTURE_HEIGHT);
    context.fillStyle = '#f6e7c8';
    context.fillRect(0, 0, PICTURE_WIDTH, PICTURE_HEIGHT);
    if (puzzle.done) {
      context.drawImage(puzzle.picture, 0, 0);
      return;
    }
    if (preview > 0) {
      context.globalAlpha = preview;
      context.drawImage(puzzle.picture, 0, 0);
      context.globalAlpha = 1;
    }
    context.lineJoin = 'round';
    const outline = (id) => piecePath(context, (id % cols) * width, Math.floor(id / cols) * height, width, height, puzzle.edges[id]);
    // Empty places first, then the pieces on top (their tabs reach into the neighbours).
    context.setLineDash([14, 10]);
    context.lineWidth = 4;
    context.strokeStyle = 'rgba(138, 90, 51, 0.55)';
    for (let id = 0; id < cols * rows; id++) {
      if (puzzle.placed.has(id)) continue;
      outline(id);
      context.stroke();
    }
    context.setLineDash([]);
    for (const id of puzzle.placed) {
      outline(id);
      context.save();
      context.clip();
      context.drawImage(puzzle.picture, 0, 0);
      context.restore();
      context.lineWidth = 2;
      context.strokeStyle = 'rgba(90, 55, 20, 0.35)';
      context.stroke();
    }
  }

  // --- Layout ----------------------------------------------------------------------

  function layout() {
    if (!node.isConnected) return;
    const top = play.getBoundingClientRect().top;
    const width = play.clientWidth;
    // Below the frame: the feedback line and the card's edge (less on low screens).
    const below = window.innerHeight <= 520 ? 34 : 64;
    const height = Math.max(160, window.innerHeight - top - below);
    const fit = fitLayout({ width, height, cols, rows, count: cols * rows });
    play.classList.toggle('is-side', fit.side);
    play.style.setProperty('--board-w', `${Math.floor(fit.boardWidth)}px`);
    play.style.setProperty('--piece-w', `${Math.floor(fit.pieceWidth)}px`);
    play.style.setProperty('--piece-h', `${Math.floor(fit.pieceHeight)}px`);
    play.style.setProperty('--tray-w', `${Math.floor(fit.side ? width - fit.boardWidth - 14 : width)}px`);
  }
  window.addEventListener('resize', layout);

  // --- Focus ----------------------------------------------------------------------

  function setFocus(entry) {
    focused?.node.classList.remove('is-focused');
    focused = entry;
    if (!entry) return;
    entry.node.classList.add('is-focused');
    entry.node.focus({ preventScroll: false });
  }

  const usable = () => targets.filter((entry) => !entry.node.disabled && entry.node.isConnected);
  const center = (target) => {
    const r = target.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };

  return {
    node,
    layout,

    // Shows a new picture: an empty frame and all its pieces in the tray.
    setPuzzle({ picture, edges, order, index, total }) {
      setFocus(null);
      targets = [];
      const pictureCanvas = renderPicture(picture);
      puzzle = { picture: pictureCanvas, edges, placed: new Set(), done: false };
      progress.textContent = total > 1 ? t('beaver.progress', { current: index + 1, total }) : '';
      if (!lid.hidden) lid.getContext('2d').drawImage(pictureCanvas, 0, 0, lid.width, lid.height);

      const { width, height } = cellSize(cols, rows);
      placeButtons = Array.from({ length: cols * rows }, (_, id) => {
        const button = targetButton({ kind: 'place', value: id }, 'bv-place', [], t('beaver.place', { number: id + 1 }));
        button.style.left = `${((id % cols) * width * 100) / PICTURE_WIDTH}%`;
        button.style.top = `${(Math.floor(id / cols) * height * 100) / PICTURE_HEIGHT}%`;
        button.style.width = `${(width * 100) / PICTURE_WIDTH}%`;
        button.style.height = `${(height * 100) / PICTURE_HEIGHT}%`;
        return button;
      });
      places.replaceChildren(...placeButtons);
      places.classList.remove('is-choosing');
      board.parentNode.classList.remove('is-done');

      pieceButtons = new Map();
      trayNode.replaceChildren(...order.map((id, i) => {
        const button = targetButton({ kind: 'piece', value: id }, 'bv-piece', [renderPiece(pictureCanvas, id, cols, rows, edges[id])], t('beaver.piece', { number: i + 1 }));
        // A little tilt, as if the pieces were tipped out of the box.
        button.style.setProperty('--tilt', `${((id * 37) % 11) - 5}deg`);
        button.dataset.piece = id;
        pieceButtons.set(id, button);
        attachDragToTarget(button, {
          layer: node,
          targets: () => placeButtons,
          onDrop(place) {
            if (!button.classList.contains('is-selected')) emit({ type: COMMANDS.SELECT, target: { kind: 'piece', value: id } });
            emit({ type: COMMANDS.SELECT, target: { kind: 'place', value: placeButtons.indexOf(place) } });
          },
        });
        return button;
      }));
      // Pieces first in the focus order, then the places.
      targets.sort((a, b) => (a.target.kind === b.target.kind ? 0 : a.target.kind === 'piece' ? -1 : 1));
      drawBoard();
      layout();
    },

    // `piece` is lifted (or none); `help` is a place that lights up for it.
    setSelected(piece, help = null) {
      for (const [id, button] of pieceButtons) button.classList.toggle('is-selected', id === piece);
      places.classList.toggle('is-choosing', piece !== null);
      placeButtons.forEach((button, id) => button.classList.toggle('is-help', id === help));
    },

    placeRight(piece) {
      puzzle.placed.add(piece);
      const button = pieceButtons.get(piece);
      if (focused?.node === button) setFocus(null);
      button.remove();
      pieceButtons.delete(piece);
      const place = placeButtons[piece];
      place.disabled = true;
      place.classList.remove('is-help');
      restart(place, 'is-pop');
      burst(place);
      drawBoard();
    },

    placeWrong(piece, place) {
      restart(placeButtons[place], 'is-wrong');
      restart(pieceButtons.get(piece), 'is-back');
    },

    // The last piece is in: the whole picture, without seams.
    complete() {
      puzzle.done = true;
      places.classList.remove('is-choosing');
      restart(board.parentNode, 'is-done');
      drawBoard();
      burst(board);
    },

    nudgeTray() {
      restart(trayNode, 'is-nudge');
    },

    setPrompt(text) {
      promptText.textContent = text;
      // A longer or shorter prompt moves the frame: fit it again.
      layout();
    },
    say(text) {
      feedback.textContent = text;
    },
    cheer: () => restart(beaver, 'is-cheer'),
    wiggle: () => restart(beaver, 'is-wiggle'),

    focusFirst(kind) {
      const entry = usable().find((e) => e.target.kind === kind);
      if (entry) setFocus(entry);
    },
    // Moves the keyboard focus to the nearest piece or place in a direction.
    moveFocus(dx, dy) {
      const list = usable();
      if (list.length === 0) return setFocus(null);
      if (!focused || !list.includes(focused)) return setFocus(list[0]);
      const from = center(focused.node);
      let best = null;
      let bestScore = Infinity;
      for (const entry of list) {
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

    destroy() {
      window.removeEventListener('resize', layout);
    },
  };
}
