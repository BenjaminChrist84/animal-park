// Views for quiz mini-games. Buttons do not act on their own: they emit commands,
// and the mini-game reacts to the commands (docs/adr/0001-input-as-generic-commands.md).
// Each animal has its own look (`.quiz.is-fox`, `.quiz.is-owl`, see quiz.css): the fox a
// warm autumn forest with wooden number blocks, the owl a cosy night classroom with a
// chalkboard and letter blocks. The parrot's sunny jungle is in parrot.css.
import './quiz.css';
import { el, ANIMAL_ICONS } from './dom.js';
import { quitButton } from './closeButton.js';
import { readable } from './readAloud.js';
import { attachDragToTarget } from './dragToTarget.js';
import { COMMANDS } from '../input/commands.js';

const SYMBOLS = { 'fox.task.plus': '+', 'fox.task.minus': '−', 'fox.task.times': '·' };

// Per animal: the mark of a solved task in the progress trail, the scenery and the burst.
const THEMES = {
  fox: { trail: '🐾', scenery: ['🍂', '🍁', '🍄', '🍂', '🌰', '🍁'], ground: ['🌲', '🍄', '🌳', '🦔', '🌲'], burst: ['🍁', '🍂', '⭐'] },
  owl: { trail: '⭐', scenery: ['✨', '⭐', '✨', '🌟', '✨', '⭐'], ground: ['📚', '🕯️', '🪴', '🌍', '📚'], burst: ['⭐', '✨', '🌟'] },
  octopus: { trail: '🫧', scenery: ['🫧', '🐚', '🫧', '🐠', '🫧', '🐚'], ground: ['🪸', '🐚', '🌿', '⭐', '🪸'], burst: ['🫧', '⭐', '🐚'] },
  bear: { trail: '🍯', scenery: ['🌼', '🐝', '🌸', '🌼', '🐝', '🌸'], ground: ['🌻', '🍯', '🌷', '🪵', '🌻'], burst: ['🌼', '⭐', '🍯'] },
  parrot: { trail: '🪶', scenery: ['🌺', '🦋', '🍃', '🌺', '🦋', '🍃'], ground: ['🌴', '🍍', '🌺', '🥥', '🌴'], burst: ['🪶', '⭐', '🌺'] },
  rabbit: { trail: '🥕', scenery: ['☁️', '🦋', '🌼', '☁️', '🦋', '🌸'], ground: ['🥕', '🌷', '🍀', '🥕', '🌼'], burst: ['🥕', '⭐', '🌼'] },
  frog: { trail: '🎵', scenery: ['🎵', '🫧', '🎶', '🪷', '🎵', '🫧'], ground: ['🪷', '🌿', '🐸', '🪷', '🌿'], burst: ['🎵', '⭐', '🎶'] },
  squirrel: { trail: '🌰', scenery: ['🍂', '🍁', '🌰', '🍂', '🍃', '🍁'], ground: ['🌳', '🌰', '🍄', '🧺', '🌳'], burst: ['🌰', '⭐', '🍂'] },
  beaver: { trail: '🪵', scenery: ['🍃', '💧', '🍃', '🦋', '💧', '🍃'], ground: ['🪵', '🌾', '🪨', '🪵', '🌾'], burst: ['🪵', '⭐', '💧'] },
  penguin: { trail: '🐾', scenery: ['❄️', '🫧', '❄️', '✨', '❄️', '🫧'], ground: ['🧊', '🐟', '🧊', '⛄', '🧊'], burst: ['❄️', '⭐', '🐟'] },
  dog: { trail: '🐾', scenery: ['🦴', '🦋', '💛', '🦴', '🌼', '💛'], ground: ['🦴', '🎾', '🏠', '🌼', '🦴'], burst: ['🦴', '⭐', '💛'] },
};
const CONFETTI_COLOURS = ['#ff8c42', '#f5c518', '#3fa34d', '#4aa3df', '#e8577e', '#9b6ad6'];

const theme = (animal) => THEMES[animal] ?? THEMES.fox;
const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

// Floating leaves, stars or bubbles and things on the ground or shelf; only decoration.
function scenery(animal) {
  const { scenery: floating, ground } = theme(animal);
  return el('div', { className: 'quiz-scenery', attrs: { 'aria-hidden': 'true' } }, [
    ...floating.map((emoji, i) => el('span', { className: 'quiz-float', text: emoji, attrs: { style: `--i:${i}` } })),
    ...ground.map((emoji) => el('span', { className: 'quiz-prop', text: emoji })),
  ]);
}

// The animal on the card: it sits on a stump or a branch and reacts to answers.
function mascot(animal) {
  return el('div', { className: 'quiz-mascot', attrs: { 'aria-hidden': 'true' } }, [
    el('span', { className: 'quiz-mascot-face', text: ANIMAL_ICONS[animal] }),
    el('span', { className: 'quiz-mascot-mood' }),
    el('span', { className: 'quiz-perch' }),
  ]);
}

// Lets the animal hop for joy (`happy`) or tilt its head kindly (`comfort`).
function react(node, mood) {
  const figure = node.querySelector('.quiz-mascot');
  if (!figure) return;
  figure.querySelector('.quiz-mascot-mood').textContent = mood === 'happy' ? '✨' : '💛';
  figure.classList.remove('is-happy', 'is-comfort');
  void figure.offsetWidth; // restart the animation
  figure.classList.add(mood === 'happy' ? 'is-happy' : 'is-comfort');
}

// A little burst of confetti and the animal's emoji from the middle of `target`.
function burst(node, target, animal, count = 18) {
  if (calm() || !target || !node.isConnected) return;
  const box = node.getBoundingClientRect();
  const from = target.getBoundingClientRect();
  const x = from.left + from.width / 2 - box.left;
  const y = from.top + from.height / 2 - box.top;
  const emojis = theme(animal).burst;
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const distance = 70 + Math.random() * 90;
    const isEmoji = i % 3 === 0;
    const piece = el('span', {
      className: `quiz-confetti${isEmoji ? ' is-emoji' : ''}`,
      text: isEmoji ? emojis[i % emojis.length] : '',
      attrs: {
        'aria-hidden': 'true',
        style: [
          `left:${x}px`, `top:${y}px`,
          `--dx:${Math.cos(angle) * distance}px`, `--dy:${Math.sin(angle) * distance - 40}px`,
          `--spin:${Math.round(Math.random() * 720 - 360)}deg`,
          `--colour:${CONFETTI_COLOURS[i % CONFETTI_COLOURS.length]}`,
        ].join(';'),
      },
    });
    piece.addEventListener('animationend', () => piece.remove(), { once: true });
    node.append(piece);
  }
}

function equation(task, t) {
  const symbol = task.promptKey === 'fox.task.divide' ? t('fox.symbol.divide') : SYMBOLS[task.promptKey];
  const { a, b } = task.params;
  const parts = [
    el('span', { className: 'quiz-block', text: String(a) }),
    el('span', { className: 'quiz-sign', text: symbol }),
    el('span', { className: 'quiz-block', text: String(b) }),
    el('span', { className: 'quiz-sign', text: '=' }),
    el('span', { className: 'quiz-block is-unknown', text: '?' }),
  ];
  return el('p', { className: 'quiz-equation', attrs: { 'aria-label': `${a} ${symbol} ${b} = ?` } }, parts);
}

// Counting pictures are laid out like a ten frame (rows of five), so they are easy to count.
function picture({ emoji, groups }) {
  // One single object (the owl's word pictures) is drawn large.
  const single = groups.length === 1 && groups[0] === 1;
  if (single) return el('div', { className: 'quiz-picture is-single', attrs: { 'aria-hidden': 'true' } }, [el('span', { text: emoji })]);

  const parts = [];
  let n = 0;
  groups.forEach((count, i) => {
    if (i > 0) parts.push(el('span', { className: 'quiz-plus', text: '+' }));
    const items = Array.from({ length: count }, () => el('span', { className: 'quiz-item', text: emoji, attrs: { style: `--i:${n++}` } }));
    parts.push(el('span', { className: 'quiz-group', attrs: { style: `--cols:${Math.min(count, 5)}` } }, items));
  });
  return el('div', { className: 'quiz-picture', attrs: { 'aria-hidden': 'true' } }, parts);
}

// A big word, letter or gap word such as "H_nd". Gaps are drawn as empty boxes.
function word(text) {
  const letters = Array.from(text);
  return el('p', { className: `quiz-word${letters.length === 1 ? ' is-letter' : ''}` }, letters.map((letter) =>
    letter === '_' ? el('span', { className: 'quiz-gap', text: ' ' }) : el('span', { text: letter }),
  ));
}

// The empty boxes a spelling task fills letter by letter, on a little track.
function slots(count) {
  return el('div', { className: 'quiz-slots' }, Array.from({ length: count }, () => el('span', { className: 'quiz-slot' })));
}

// The progress trail: one paw print, star or bubble per task. The text stays for screen readers.
function trail({ animal, index, total, text }) {
  const marks = Array.from({ length: total }, (_, i) => {
    const state = i < index ? ' is-done' : i === index ? ' is-current' : '';
    return el('span', { className: `quiz-step${state}`, text: theme(animal).trail });
  });
  return el('div', { className: 'quiz-trail' }, [
    el('span', { className: 'quiz-progress', text }),
    el('span', { className: 'quiz-steps', attrs: { 'aria-hidden': 'true' } }, marks),
  ]);
}

function header({ t, animal, index, total, emit }) {
  return el('div', { className: 'quiz-header' }, [
    trail({ animal, index, total, text: t('game.progress', { current: index + 1, total }) }),
    quitButton(t, emit),
  ]);
}

// Where a letter tile can be dragged to, besides tapping it: in a spelling task onto the
// next empty slot, in a gap word such as "H_nd" onto the gap. A tap fills exactly that
// slot or gap, so a drop there emits the same `select` as the tap. Other tasks have
// no place to drop on and stay tap-only.
export function dropKind(task) {
  if (task.spell) return 'slot';
  if (typeof task.text === 'string' && task.text.includes('_')) return 'gap';
  return null;
}

function dropTargets(node, kind) {
  if (kind === 'slot') {
    const next = node.querySelector('.quiz-slot:not(.is-filled):not(.is-correct):not(.is-shown)');
    return next ? [next] : [];
  }
  return [...node.querySelectorAll('.quiz-gap')];
}

// `onSpeakFeedback` reads the feedback after an answer again when it is tapped, e.g.
// with a word in another language; without it the feedback's text is read.
export function renderQuizTask({ t, animal, task, index, total, onRepeat, onSpeakFeedback, emit, stage = null }) {
  const options = task.options.map((value, i) =>
    el('button', {
      className: `quiz-option${task.optionStyle ? ` is-${task.optionStyle}` : ''}`,
      text: String(task.optionLabels?.[i] ?? value),
      attrs: { type: 'button', 'data-value': String(value), style: `--i:${i}` },
      onClick: () => emit({ type: COMMANDS.SELECT, target: { kind: 'choice', value } }),
    }),
  );

  const node = el('div', { className: `quiz is-${animal}`, attrs: { 'data-animal': animal } }, [
    scenery(animal),
    header({ t, animal, index, total, emit }),
    el('div', { className: 'quiz-card' }, [
      el('div', { className: 'quiz-host' }, [
        mascot(animal),
        readable(el('div', { className: 'quiz-prompt' }, [
          el('p', { text: t(task.promptKey, task.params) }),
          el('button', { className: 'quiz-repeat', text: '🔊', attrs: { type: 'button', 'aria-label': t('stand.repeat') }, onClick: onRepeat }),
        ]), onRepeat),
      ]),
      el('div', { className: 'quiz-stage' }, stage ? [stage] : [
        // A big speaker for tasks that are heard, such as the parrot's words: it repeats them.
        task.listen && el('button', {
          className: 'quiz-listen',
          text: '🔊',
          attrs: { type: 'button', 'aria-label': t('stand.repeat') },
          onClick: onRepeat,
        }),
        task.picture && picture(task.picture),
        task.text && word(task.text),
        // Tasks with nothing else on the stage are the fox's sums without pictures.
        !task.picture && !task.text && !task.listen && equation(task, t),
        task.spell && slots(Array.from(task.answer).length),
      ]),
      el('div', { className: `quiz-options${task.spell ? ' is-tiles' : ''}` }, options),
      // A short hint for parents, e.g. that the device cannot read a language aloud.
      task.noteKey && readable(el('p', { className: 'quiz-note', text: t(task.noteKey) })),
      readable(el('p', { className: 'quiz-feedback', attrs: { 'aria-live': 'polite' } }), onSpeakFeedback),
    ]),
  ]);

  const kind = stage ? null : dropKind(task);
  if (kind) {
    node.classList.add(`has-drop-${kind}`);
    task.options.forEach((value, i) => attachDragToTarget(options[i], {
      layer: node,
      ghostClass: 'quiz-tile-ghost',
      targets: () => dropTargets(node, kind),
      onDrop: () => emit({ type: COMMANDS.SELECT, target: { kind: 'choice', value } }),
    }));
  }
  return node;
}

// A right letter of a spelling task: it flies from its tile into the next slot.
export function showSpelledLetter(node, { tile, index, letter }) {
  const button = node.querySelector(`.quiz-option[data-value="${tile}"]`);
  const slot = node.querySelectorAll('.quiz-slot')[index];
  if (!calm() && node.isConnected && button.animate) {
    const box = node.getBoundingClientRect();
    const from = button.getBoundingClientRect();
    const to = slot.getBoundingClientRect();
    const ghost = el('span', {
      className: 'quiz-ghost',
      text: letter,
      attrs: { 'aria-hidden': 'true', style: `left:${from.left - box.left}px;top:${from.top - box.top}px;width:${from.width}px;height:${from.height}px` },
    });
    node.append(ghost);
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);
    const scale = to.height / from.height;
    ghost.animate(
      [
        { transform: 'translate(0, 0) scale(1) rotate(0deg)' },
        { transform: `translate(${dx / 2}px, ${dy / 2 - 40}px) scale(${(1 + scale) / 2 + 0.1}) rotate(-8deg)`, offset: 0.5 },
        { transform: `translate(${dx}px, ${dy}px) scale(${scale}) rotate(0deg)` },
      ],
      { duration: 320, easing: 'ease-in-out' },
    ).finished.then(() => ghost.remove(), () => ghost.remove());
  }
  button.disabled = true;
  button.classList.add('is-used');
  slot.textContent = letter;
  slot.classList.add('is-filled');
}

// A wrong letter of a spelling task shakes; the tile stays usable.
export function showWrongTile(node, tile) {
  const button = node.querySelector(`.quiz-option[data-value="${tile}"]`);
  button.classList.remove('is-wrong', 'is-flash');
  void button.offsetWidth; // restart the animation on repeated taps
  button.classList.add('is-wrong', 'is-flash');
  button.addEventListener('animationend', () => button.classList.remove('is-wrong', 'is-flash'), { once: true });
  react(node, 'comfort');
}

// Colours the chosen and the correct answer and locks the buttons until the next task.
// In a spelling task `value` is the last tile tapped and the word is always complete.
export function showAnswer(node, { value, answer, correct, message }) {
  const slotNodes = node.querySelectorAll('.quiz-slot');
  let rightButton = null;
  for (const button of node.querySelectorAll('.quiz-option')) {
    button.disabled = true;
    const buttonValue = button.dataset.value;
    if (slotNodes.length > 0) {
      if (buttonValue === String(value)) button.classList.add(correct ? 'is-correct' : 'is-wrong');
    } else if (buttonValue === String(answer)) {
      button.classList.add('is-correct');
      rightButton = button;
    } else if (buttonValue === String(value)) button.classList.add('is-wrong', 'is-flash');
  }
  Array.from(answer).forEach((letter, i) => {
    if (!slotNodes[i]) return;
    slotNodes[i].textContent = letter;
    slotNodes[i].classList.add(correct ? 'is-correct' : 'is-shown');
  });
  const feedback = node.querySelector('.quiz-feedback');
  feedback.textContent = message;
  feedback.classList.add(correct ? 'is-correct' : 'is-wrong');
  node.querySelector('.quiz-step.is-current')?.classList.add('is-done');
  node.querySelector('.quiz-card')?.classList.add(correct ? 'is-correct' : 'is-wrong');

  const { animal } = node.dataset;
  react(node, correct ? 'happy' : 'comfort');
  if (correct) burst(node, slotNodes.length > 0 ? node.querySelector('.quiz-slots') : rightButton, animal);
}

// The end of a round. A round that earned a star shows one big star for this round,
// never a row of five (children read that as "1 of 5"), with `sumText`, the stars
// at this animal so far, in small text below it. Without a star there is no star at all.
// `medalText` names the medal this star completed. `allStarsText` praises a completed
// round when the avatar already had all stars: it shows the animal's medal instead.
// `newStand` names the animal whose stand the star just opened (challenge mode), and
// `newStandText` says so. Every text reads itself aloud when tapped.
export function renderQuizResult({ t, animal, message, starEarned = false, sumText = null, medalText = null, allStarsText = null, newStand = null, newStandText, detail = null, againText, emit }) {
  const action = (value) => () => emit({ type: COMMANDS.SELECT, target: { kind: 'action', value } });
  const celebrate = Boolean(starEarned || medalText || allStarsText);

  const node = el('div', { className: `quiz is-${animal} is-result${celebrate ? ' is-celebrating' : ''}` }, [
    scenery(animal),
    el('div', { className: 'quiz-card quiz-result' }, [
      el('div', { className: 'quiz-result-host' }, [mascot(animal)]),
      message && readable(el('p', { className: 'quiz-message', text: message })),
      detail,
      starEarned && el('div', { className: 'quiz-round-star' }, [
        el('span', { className: 'quiz-big-star', text: '★', attrs: { 'aria-hidden': 'true' } }),
        sumText && readable(el('p', { className: 'quiz-star-sum', text: sumText })),
      ]),
      medalText && el('div', { className: `quiz-medal${starEarned ? ' is-after-star' : ''}` }, [
        el('span', { className: 'quiz-medal-disc', attrs: { 'aria-hidden': 'true' } }, [
          el('span', { className: 'quiz-medal-rays' }),
          el('span', { className: 'quiz-medal-icon', text: '🏅' }),
        ]),
        readable(el('span', { className: 'quiz-medal-text', text: medalText })),
      ]),
      // The animal's medal, as in the medal collection.
      allStarsText && el('div', { className: 'quiz-medal is-all-stars' }, [
        el('span', { className: 'quiz-medal-disc', attrs: { 'aria-hidden': 'true' } }, [
          el('span', { className: 'quiz-medal-rays' }),
          el('span', { className: 'quiz-medal-icon quiz-medal-animal', text: ANIMAL_ICONS[animal] }),
        ]),
        readable(el('span', { className: 'quiz-medal-text', text: allStarsText })),
      ]),
      newStand && readable(el('div', { className: 'quiz-new-stand' }, [
        el('span', { className: 'quiz-new-stand-animal', text: ANIMAL_ICONS[newStand], attrs: { 'aria-hidden': 'true' } }),
        el('span', { className: 'quiz-new-stand-text', text: newStandText }),
      ]), newStandText),
      el('div', { className: 'actions' }, [
        el('button', { className: 'quiz-action', text: t('game.done'), attrs: { type: 'button' }, onClick: action('done') }),
        el('button', { className: 'quiz-action primary', text: againText ?? t('game.playAgain'), attrs: { type: 'button' }, onClick: action('again') }),
      ]),
    ]),
  ]);

  // Celebrate once the view is on screen and the star or the medal has popped in.
  if (celebrate) {
    const medal = medalText || allStarsText;
    setTimeout(() => {
      burst(node, node.querySelector(medal ? '.quiz-medal-disc' : '.quiz-big-star') ?? node.querySelector('.quiz-card'), animal, 26);
      node.querySelector('.quiz-mascot')?.classList.add('is-happy');
    }, medalText ? 1500 : 900);
  }
  return node;
}
