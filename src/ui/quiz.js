// Views for quiz mini-games. Buttons do not act on their own: they emit commands,
// and the mini-game reacts to the commands (docs/adr/0001-input-as-generic-commands.md).
import { el, ANIMAL_ICONS } from './dom.js';
import { COMMANDS } from '../input/commands.js';
import { MEDAL_STARS } from '../storage/store.js';

const SYMBOLS = { 'fox.task.plus': '+', 'fox.task.minus': '−', 'fox.task.times': '·' };

function equation(task, t) {
  const symbol = task.promptKey === 'fox.task.divide' ? t('fox.symbol.divide') : SYMBOLS[task.promptKey];
  return el('p', { className: 'quiz-equation', text: `${task.params.a} ${symbol} ${task.params.b} = ?` });
}

function picture({ emoji, groups }) {
  const parts = [];
  groups.forEach((count, i) => {
    if (i > 0) parts.push(el('span', { className: 'quiz-plus', text: '+' }));
    parts.push(el('span', { className: 'quiz-group', text: emoji.repeat(count) }));
  });
  return el('div', { className: 'quiz-picture', attrs: { 'aria-hidden': 'true' } }, parts);
}

function header({ t, animal, text, emit }) {
  return el('div', { className: 'quiz-header' }, [
    el('span', { className: 'quiz-animal', text: ANIMAL_ICONS[animal] }),
    el('span', { className: 'quiz-progress', text }),
    el('button', { text: t('game.quit'), attrs: { type: 'button' }, onClick: () => emit({ type: COMMANDS.BACK }) }),
  ]);
}

export function renderQuizTask({ t, animal, task, index, total, onRepeat, emit }) {
  const options = task.options.map((value) =>
    el('button', {
      className: 'quiz-option',
      text: String(value),
      attrs: { type: 'button', 'data-value': String(value) },
      onClick: () => emit({ type: COMMANDS.SELECT, target: { kind: 'choice', value } }),
    }),
  );

  return el('div', { className: 'quiz' }, [
    header({ t, animal, text: t('game.progress', { current: index + 1, total }), emit }),
    el('div', { className: 'quiz-card' }, [
      el('div', { className: 'quiz-prompt' }, [
        el('p', { text: t(task.promptKey, task.params) }),
        el('button', { className: 'quiz-repeat', text: '🔊', attrs: { type: 'button', 'aria-label': t('stand.repeat') }, onClick: onRepeat }),
      ]),
      task.picture ? picture(task.picture) : equation(task, t),
      el('div', { className: 'quiz-options' }, options),
      el('p', { className: 'quiz-feedback', attrs: { 'aria-live': 'polite' } }),
    ]),
  ]);
}

// Colours the chosen and the correct answer and locks the buttons until the next task.
export function showAnswer(node, { value, answer, message }) {
  for (const button of node.querySelectorAll('.quiz-option')) {
    button.disabled = true;
    const buttonValue = Number(button.dataset.value);
    if (buttonValue === answer) button.classList.add('is-correct');
    else if (buttonValue === value) button.classList.add('is-wrong');
  }
  node.querySelector('.quiz-feedback').textContent = message;
}

export function renderQuizResult({ t, animal, message, stars, medalText, emit }) {
  const slots = Array.from({ length: MEDAL_STARS }, (_, i) =>
    el('span', { className: `quiz-star${i < stars ? ' is-filled' : ''}`, text: '★' }),
  );
  const action = (value) => () => emit({ type: COMMANDS.SELECT, target: { kind: 'action', value } });

  return el('div', { className: 'quiz' }, [
    el('div', { className: 'quiz-card quiz-result' }, [
      el('div', { className: 'quiz-animal-big', text: ANIMAL_ICONS[animal] }),
      el('p', { className: 'quiz-message', text: message }),
      el('div', { className: 'quiz-stars', attrs: { 'aria-label': `${Math.min(stars, MEDAL_STARS)} / ${MEDAL_STARS}` } }, slots),
      medalText && el('p', { className: 'quiz-medal' }, [el('span', { text: '🏅' }), el('span', { text: medalText })]),
      el('div', { className: 'actions' }, [
        el('button', { text: t('game.done'), attrs: { type: 'button' }, onClick: action('done') }),
        el('button', { className: 'primary', text: t('game.playAgain'), attrs: { type: 'button' }, onClick: action('again') }),
      ]),
    ]),
  ]);
}
