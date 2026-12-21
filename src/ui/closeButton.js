// The big round ✕ that closes a mini-game or an overlay, the same everywhere.
// Its name for screen readers is `label`, e.g. "Aufhören" in a mini-game.
import './closeButton.css';
import { el } from './dom.js';
import { COMMANDS } from '../input/commands.js';

// `corner` pins it to the top left corner of the screen, as in every mini-game.
export function closeButton({ label, onClick, corner = false }) {
  return el('button', {
    className: `close-button${corner ? ' is-corner' : ''}`,
    text: '✕',
    attrs: { type: 'button', 'aria-label': label, title: label },
    onClick,
  });
}

// The ✕ of a mini-game: it emits `back`, and the game stops without counting the round.
export function quitButton(t, emit) {
  return closeButton({ label: t('game.quit'), onClick: () => emit({ type: COMMANDS.BACK }), corner: true });
}
