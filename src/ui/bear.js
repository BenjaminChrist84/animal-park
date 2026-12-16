// The view around the bear's Connect Four: a wooden header, the spoken prompt on a
// little sign, a line of feedback with a big token that shows whose turn it is, and
// the 3D canvas. Buttons emit commands; the mini-game reacts to them
// (docs/adr/0001-input-as-generic-commands.md).
import { el, ANIMAL_ICONS } from './dom.js';
import { COMMANDS } from '../input/commands.js';
import './bear.css';

export function renderBearView({ t, animal, prompt, onRepeat, emit }) {
  const canvas = el('canvas', { className: 'bear-canvas' });
  const token = el('span', { className: 'bear-token', attrs: { 'aria-hidden': 'true' } });
  const feedback = el('span', { className: 'bear-feedback', attrs: { 'aria-live': 'polite' } });
  const status = el('div', { className: 'bear-status is-empty' }, [token, feedback]);

  const node = el('div', { className: 'bear' }, [
    canvas,
    el('div', { className: 'bear-top' }, [
      el('div', { className: 'bear-header' }, [
        el('span', { className: 'bear-badge', text: ANIMAL_ICONS[animal] }),
        el('span', { className: 'bear-spacer' }),
        el('button', { className: 'bear-quit', text: t('game.quit'), attrs: { type: 'button' }, onClick: () => emit({ type: COMMANDS.BACK }) }),
      ]),
      el('div', { className: 'bear-sign' }, [
        el('p', { text: prompt }),
        el('button', { className: 'bear-repeat', text: '🔊', attrs: { type: 'button', 'aria-label': t('stand.repeat') }, onClick: onRepeat }),
      ]),
      status,
    ]),
  ]);

  return {
    node,
    canvas,
    say(text) {
      feedback.textContent = text;
      status.classList.toggle('is-empty', !text);
    },
    // Shows the token of the player whose turn it is ('child' or 'bear'), or none.
    setTurn(player) {
      const changed = !token.classList.contains(`is-${player}`);
      token.className = 'bear-token';
      if (!player) return;
      token.classList.add(`is-${player}`);
      if (changed) {
        // Restart the little pop animation.
        void token.offsetWidth;
        token.classList.add('is-new');
      }
    },
  };
}
