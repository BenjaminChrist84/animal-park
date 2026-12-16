// The view around the octopus maze: header, spoken prompt, pearl counter and the 3D canvas.
// The child steers by tapping cells or with the keyboard; buttons emit commands and
// the mini-game reacts to them (docs/adr/0001-input-as-generic-commands.md).
import { el, ANIMAL_ICONS } from './dom.js';
import { COMMANDS } from '../input/commands.js';

export function renderMazeView({ t, animal, prompt, pearls, onRepeat, emit }) {
  const counter = el('span', { className: 'maze-pearls', attrs: { 'aria-label': t('octopus.pearls') } });
  const canvas = el('canvas', { className: 'maze-canvas' });
  const feedback = el('p', { className: 'maze-feedback', attrs: { 'aria-live': 'polite' } });

  const node = el('div', { className: 'maze' }, [
    canvas,
    el('div', { className: 'maze-top' }, [
      el('div', { className: 'quiz-header' }, [
        el('span', { className: 'quiz-animal', text: ANIMAL_ICONS[animal] }),
        pearls > 0 ? counter : el('span', { className: 'maze-spacer' }),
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
    setPearls(collected) {
      counter.replaceChildren(
        ...Array.from({ length: pearls }, (_, i) => el('span', { className: `maze-pearl${i < collected ? ' is-collected' : ''}` })),
      );
    },
    say(text) {
      feedback.textContent = text;
    },
  };
}
