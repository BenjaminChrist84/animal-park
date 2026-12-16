// The view around the bear's Connect Four: header, spoken prompt, a line of feedback
// and the 3D canvas. Buttons emit commands; the mini-game reacts to them
// (docs/adr/0001-input-as-generic-commands.md).
import { el, ANIMAL_ICONS } from './dom.js';
import { COMMANDS } from '../input/commands.js';

export function renderBearView({ t, animal, prompt, onRepeat, emit }) {
  const canvas = el('canvas', { className: 'maze-canvas' });
  const feedback = el('p', { className: 'maze-feedback', attrs: { 'aria-live': 'polite' } });

  const node = el('div', { className: 'maze is-bear' }, [
    canvas,
    el('div', { className: 'maze-top' }, [
      el('div', { className: 'quiz-header' }, [
        el('span', { className: 'quiz-animal', text: ANIMAL_ICONS[animal] }),
        el('span', { className: 'maze-spacer' }),
        el('button', { text: t('game.quit'), attrs: { type: 'button' }, onClick: () => emit({ type: COMMANDS.BACK }) }),
      ]),
      el('div', { className: 'maze-prompt' }, [
        el('p', { text: prompt }),
        el('button', { className: 'quiz-repeat', text: '🔊', attrs: { type: 'button', 'aria-label': t('stand.repeat') }, onClick: onRepeat }),
      ]),
      feedback,
    ]),
  ]);

  return {
    node,
    canvas,
    say(text) {
      feedback.textContent = text;
    },
  };
}
