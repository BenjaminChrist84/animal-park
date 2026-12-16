// The view around the octopus maze: header, spoken prompt, pearl counter and the 3D canvas.
// The child steers by tapping cells or with the keyboard; buttons emit commands and
// the mini-game reacts to them (docs/adr/0001-input-as-generic-commands.md).
import { el, ANIMAL_ICONS } from './dom.js';
import { COMMANDS } from '../input/commands.js';
import './maze.css';

const DECOR_BUBBLES = 7;

export function renderMazeView({ t, animal, prompt, pearls, onRepeat, emit }) {
  const counter = el('span', { className: 'maze-pearls', attrs: { 'aria-label': t('octopus.pearls') } });
  const canvas = el('canvas', { className: 'maze-canvas' });
  const feedback = el('p', { className: 'maze-feedback', attrs: { 'aria-live': 'polite' } });
  // Bubbles drifting up along the screen edges, behind the panels.
  const bubbles = el(
    'div',
    { className: 'maze-bubbles', attrs: { 'aria-hidden': 'true' } },
    Array.from({ length: DECOR_BUBBLES }, (_, i) => el('span', { className: `maze-bubble maze-bubble-${i + 1}` })),
  );

  const node = el('div', { className: 'maze is-octopus' }, [
    canvas,
    bubbles,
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

  let shown = 0;

  return {
    node,
    canvas,
    setPearls(collected) {
      counter.replaceChildren(
        ...Array.from({ length: pearls }, (_, i) => {
          const fresh = i < collected && i >= shown ? ' is-new' : '';
          return el('span', { className: `maze-pearl${i < collected ? ' is-collected' : ''}${fresh}` });
        }),
      );
      shown = collected;
    },
    // Where pearl slot `index` sits on the canvas, as a screen point (-1..1).
    pearlSlot(index) {
      const slot = counter.children[index];
      if (!slot || !slot.isConnected) return null;
      const box = slot.getBoundingClientRect();
      const area = canvas.getBoundingClientRect();
      if (!area.width || !area.height) return null;
      return {
        x: ((box.left + box.width / 2 - area.left) / area.width) * 2 - 1,
        y: -((box.top + box.height / 2 - area.top) / area.height) * 2 + 1,
      };
    },
    // Shows a short message under the prompt; `happy` gives it the cheerful look.
    say(text, { happy = false } = {}) {
      feedback.textContent = text;
      feedback.classList.toggle('is-shown', Boolean(text));
      feedback.classList.toggle('is-happy', happy);
    },
  };
}
