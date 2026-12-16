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
  // One single object (the owl's word pictures) is drawn large.
  const single = groups.length === 1 && groups[0] === 1;
  return el('div', { className: `quiz-picture${single ? ' is-single' : ''}`, attrs: { 'aria-hidden': 'true' } }, parts);
}

// A big word, letter or gap word such as "H_nd". Gaps are drawn as empty boxes.
function word(text) {
  return el('p', { className: 'quiz-word' }, Array.from(text).map((letter) =>
    letter === '_' ? el('span', { className: 'quiz-gap', text: '\u00a0' }) : el('span', { text: letter }),
  ));
}

// The empty boxes a spelling task fills letter by letter.
function slots(count) {
  return el('div', { className: 'quiz-slots' }, Array.from({ length: count }, () => el('span', { className: 'quiz-slot' })));
}

function header({ t, animal, text, emit }) {
  return el('div', { className: 'quiz-header' }, [
    el('span', { className: 'quiz-animal', text: ANIMAL_ICONS[animal] }),
    el('span', { className: 'quiz-progress', text }),
    el('button', { text: t('game.quit'), attrs: { type: 'button' }, onClick: () => emit({ type: COMMANDS.BACK }) }),
  ]);
}

export function renderQuizTask({ t, animal, task, index, total, onRepeat, emit }) {
  const options = task.options.map((value, i) =>
    el('button', {
      className: `quiz-option${task.optionStyle ? ` is-${task.optionStyle}` : ''}`,
      text: String(task.optionLabels?.[i] ?? value),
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
      task.picture && picture(task.picture),
      task.text && word(task.text),
      // Tasks with neither picture nor text are the fox's sums without pictures.
      !task.picture && !task.text && equation(task, t),
      task.spell && slots(Array.from(task.answer).length),
      el('div', { className: `quiz-options${task.spell ? ' is-tiles' : ''}` }, options),
      el('p', { className: 'quiz-feedback', attrs: { 'aria-live': 'polite' } }),
    ]),
  ]);
}

// A right letter of a spelling task: it moves from its tile into the next slot.
export function showSpelledLetter(node, { tile, index, letter }) {
  const button = node.querySelector(`.quiz-option[data-value="${tile}"]`);
  button.disabled = true;
  button.classList.add('is-used');
  node.querySelectorAll('.quiz-slot')[index].textContent = letter;
}

// A wrong letter of a spelling task flashes red; the tile stays usable.
export function showWrongTile(node, tile) {
  const button = node.querySelector(`.quiz-option[data-value="${tile}"]`);
  button.classList.remove('is-wrong');
  void button.offsetWidth; // restart the animation on repeated taps
  button.classList.add('is-wrong', 'is-flash');
  button.addEventListener('animationend', () => button.classList.remove('is-wrong', 'is-flash'), { once: true });
}

// Colours the chosen and the correct answer and locks the buttons until the next task.
// In a spelling task `value` is the last tile tapped and the word is always complete.
export function showAnswer(node, { value, answer, correct, message }) {
  const slotNodes = node.querySelectorAll('.quiz-slot');
  for (const button of node.querySelectorAll('.quiz-option')) {
    button.disabled = true;
    const buttonValue = button.dataset.value;
    if (slotNodes.length > 0) {
      if (buttonValue === String(value)) button.classList.add(correct ? 'is-correct' : 'is-wrong');
    } else if (buttonValue === String(answer)) button.classList.add('is-correct');
    else if (buttonValue === String(value)) button.classList.add('is-wrong');
  }
  Array.from(answer).forEach((letter, i) => {
    if (!slotNodes[i]) return;
    slotNodes[i].textContent = letter;
    slotNodes[i].classList.add(correct ? 'is-correct' : 'is-shown');
  });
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
