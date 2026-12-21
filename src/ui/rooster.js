// The view of the rooster's telling-the-time mini-game: a farm in the morning sun,
// the rooster with a speech bubble, and a board with the task (pictures of the day,
// alarm clocks, a digital clock). Buttons, taps and drags only emit commands; the
// mini-game reacts to them (docs/adr/0001-input-as-generic-commands.md).
import { el, ANIMAL_ICONS } from './dom.js';
import { COMMANDS } from '../input/commands.js';
import { digitalTime, hourOf, minuteOf } from '../minigames/rooster/time.js';
import { hourAngle, minuteAngle } from '../minigames/rooster/hands.js';
import { attachDragToTarget } from './dragToTarget.js';
import './rooster.css';

const SVG_NS = 'http://www.w3.org/2000/svg';

export const ACTIVITY_PICTURES = {
  wakeUp: '⏰',
  breakfast: '🥣',
  kindergarten: '🎒',
  lunch: '🍝',
  play: '🧸',
  dinner: '🍲',
  bath: '🛁',
  sleep: '🛌',
};
const PART_PICTURES = { morning: '🌅', noon: '☀️', evening: '🌇', night: '🌙' };

function svg(tag, attrs = {}, children = []) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  for (const child of children) node.append(child);
  return node;
}

// Static drawings without any user text, so innerHTML is safe here.
function drawing(className, markup) {
  const node = el('div', { className, attrs: { 'aria-hidden': 'true' } });
  node.innerHTML = markup;
  return node;
}

const ROOSTER_SVG = `
<svg viewBox="0 0 200 200" class="rooster-svg">
  <ellipse cx="104" cy="190" rx="52" ry="7" fill="rgb(0 0 0 / 0.12)"/>
  <g fill="none" stroke="#f4a300" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M94 148 L90 184 M90 184 l-12 4 M90 184 l2 6 M90 184 l12 2"/>
    <path d="M118 148 L120 184 M120 184 l-10 5 M120 184 l5 6 M120 184 l13 1"/>
  </g>
  <g class="rooster-tail">
    <path d="M66 128 C 22 132, 6 92, 18 64 C 32 98, 52 112, 80 114 Z" fill="#264653"/>
    <path d="M70 120 C 22 108, 12 52, 40 26 C 44 66, 60 90, 82 100 Z" fill="#1d7a68"/>
    <path d="M74 112 C 34 90, 36 40, 64 20 C 58 58, 70 84, 90 98 Z" fill="#2a9d8f"/>
    <path d="M80 106 C 56 80, 64 40, 90 30 C 80 62, 86 84, 98 98 Z" fill="#e76f51"/>
  </g>
  <path d="M58 116 C 56 82, 98 70, 130 80 C 158 90, 162 132, 136 150 C 114 166, 74 162, 60 140 Z" fill="#e9893f"/>
  <path d="M98 152 C 132 154, 152 134, 150 106 C 142 134, 120 146, 92 146 Z" fill="#f6c28b"/>
  <g class="rooster-wing">
    <path d="M76 112 C 88 92, 122 96, 128 118 C 120 138, 94 140, 78 128 Z" fill="#c8642a"/>
    <path d="M88 116 C 98 112, 110 114, 118 122 M86 124 C 96 122, 106 124, 112 130" fill="none" stroke="#a84f1e" stroke-width="3" stroke-linecap="round"/>
  </g>
  <g class="rooster-head">
    <path d="M116 102 C 112 72, 120 48, 140 42 C 160 46, 162 72, 152 102 Z" fill="#f0a04b"/>
    <circle cx="146" cy="50" r="21" fill="#f4b157"/>
    <path d="M126 38 C 122 24, 134 18, 139 28 C 138 14, 153 12, 154 26 C 160 14, 174 20, 167 34 C 160 40, 134 42, 126 38 Z" fill="#e63946"/>
    <path d="M161 45 L184 52 L161 56 Z" fill="#ffb703"/>
    <path class="rooster-beak-lower" d="M161 55 L179 56 L161 62 Z" fill="#fb8500"/>
    <path d="M156 61 C 152 78, 168 80, 166 63 Z" fill="#e63946"/>
    <circle cx="151" cy="45" r="6" fill="#fff"/>
    <circle class="rooster-pupil" cx="153" cy="45" r="3.4" fill="#2b2d42"/>
    <circle cx="154.4" cy="43.6" r="1.2" fill="#fff"/>
    <circle cx="145" cy="57" r="4.5" fill="#ff8fa3" opacity="0.55"/>
  </g>
  <g class="rooster-notes" font-size="22" font-weight="800" fill="#e63946">
    <text x="176" y="30">♪</text><text x="188" y="14">♫</text>
  </g>
</svg>`;

const SCENERY_SVG = `
<svg viewBox="0 0 1200 800" preserveAspectRatio="xMidYMax slice">
  <g class="rooster-sun" transform="translate(1040 130)">
    <g class="rooster-rays" stroke="#ffd166" stroke-width="10" stroke-linecap="round">
      <path d="M0 -112 V-92 M0 112 V92 M-112 0 H-92 M112 0 H92 M-79 -79 l14 14 M79 79 l-14 -14 M-79 79 l14 -14 M79 -79 l-14 14"/>
    </g>
    <circle r="72" fill="#ffd166"/>
    <circle r="58" fill="#ffe08a"/>
  </g>
  <g class="rooster-cloud" fill="#fff" opacity="0.9">
    <ellipse cx="220" cy="140" rx="70" ry="28"/><ellipse cx="270" cy="120" rx="50" ry="34"/><ellipse cx="180" cy="128" rx="40" ry="26"/>
  </g>
  <g class="rooster-cloud is-slow" fill="#fff" opacity="0.8">
    <ellipse cx="700" cy="90" rx="60" ry="22"/><ellipse cx="740" cy="74" rx="40" ry="28"/>
  </g>
  <path d="M0 560 C 200 470, 420 480, 600 540 C 800 600, 1000 470, 1200 500 V800 H0 Z" fill="#a8d672"/>
  <g transform="translate(70 420)">
    <path d="M0 60 L60 10 L120 60 V160 H0 Z" fill="#d1495b"/>
    <path d="M-8 64 L60 4 L128 64" fill="none" stroke="#fff3e0" stroke-width="8" stroke-linejoin="round"/>
    <rect x="38" y="88" width="44" height="72" fill="#8c2f39"/>
    <path d="M38 88 L82 160 M82 88 L38 160" stroke="#fff3e0" stroke-width="5"/>
    <circle cx="60" cy="50" r="12" fill="#fff3e0"/>
  </g>
  <path d="M0 640 C 260 590, 520 600, 760 640 C 960 672, 1100 620, 1200 610 V800 H0 Z" fill="#7cc35a"/>
  <g fill="#c98c4f">
    <rect x="0" y="668" width="1200" height="12" rx="6"/><rect x="0" y="700" width="1200" height="12" rx="6"/>
  </g>
  <g fill="#b07636">
    ${Array.from({ length: 16 }, (_, i) => `<path d="M${20 + i * 78} 728 V664 l10 -12 l10 12 V728 Z"/>`).join('')}
  </g>
  <g>
    ${Array.from({ length: 14 }, (_, i) => `<circle cx="${40 + i * 86 + (i % 3) * 14}" cy="${756 + (i % 2) * 18}" r="7" fill="${['#ff8fa3', '#ffd166', '#fff', '#cdb4db'][i % 4]}"/>`).join('')}
  </g>
</svg>`;

// --- Clocks -----------------------------------------------------------------

// Rotates `node` to `angle`, the shorter way round from where it stands now, so a
// hand never spins backwards across twelve.
function turnTo(node, angle, state) {
  const current = state.angle ?? angle;
  const delta = ((angle - current) % 360 + 540) % 360 - 180;
  state.angle = current + delta;
  node.style.transform = `rotate(${state.angle}deg)`;
}

// A red alarm clock with bells and feet: numbers 1–12, a short red hour hand
// and a long blue minute hand. `minuteNumbers` writes 5, 10 … 55 on the rim.
export function createClock({ total = 0, minuteNumbers = false, className = '' } = {}) {
  const face = [
    svg('g', { class: 'clock-bells' }, [
      svg('path', { d: 'M-78 -96 a34 34 0 0 1 48 -34 Z', transform: 'rotate(-8)' }),
      svg('path', { d: 'M78 -96 a34 34 0 0 0 -48 -34 Z', transform: 'rotate(8)' }),
      svg('rect', { x: -6, y: -122, width: 12, height: 18, rx: 4 }),
    ]),
    svg('g', { class: 'clock-feet' }, [
      svg('path', { d: 'M-62 78 L-80 112', 'stroke-width': 12 }),
      svg('path', { d: 'M62 78 L80 112', 'stroke-width': 12 }),
    ]),
    svg('circle', { class: 'clock-rim', r: 100 }),
    svg('circle', { class: 'clock-face', r: 86 }),
  ];
  for (let i = 0; i < 60; i++) {
    const big = i % 5 === 0;
    face.push(svg('line', { class: big ? 'clock-tick is-hour' : 'clock-tick', y1: -84, y2: big ? -74 : -79, transform: `rotate(${i * 6})` }));
  }
  for (let h = 1; h <= 12; h++) {
    const a = (h / 12) * Math.PI * 2;
    face.push(svg('text', { class: 'clock-number', x: (Math.sin(a) * 60).toFixed(1), y: (-Math.cos(a) * 60).toFixed(1) }));
    face[face.length - 1].textContent = String(h);
    if (minuteNumbers) {
      const label = svg('text', { class: 'clock-minute', x: (Math.sin(a) * 93).toFixed(1), y: (-Math.cos(a) * 93).toFixed(1) });
      label.textContent = String((h * 5) % 60).padStart(2, '0');
      face.push(label);
    }
  }
  const hourHand = svg('path', { class: 'clock-hand is-hour', d: 'M-6 10 L-6 -36 Q0 -50 6 -36 L6 10 Z' });
  const minuteHand = svg('path', { class: 'clock-hand is-minute', d: 'M-4 12 L-4 -62 Q0 -76 4 -62 L4 12 Z' });
  const ghost = svg('g', { class: 'clock-ghost' }, [
    svg('path', { class: 'clock-hand is-hour', d: 'M-6 10 L-6 -36 Q0 -50 6 -36 L6 10 Z' }),
    svg('path', { class: 'clock-hand is-minute', d: 'M-4 12 L-4 -62 Q0 -76 4 -62 L4 12 Z' }),
  ]);
  const node = svg('svg', { viewBox: '-118 -134 236 250', class: `clock ${className}`.trim(), role: 'img' }, [
    ...face,
    ghost,
    hourHand,
    minuteHand,
    svg('circle', { class: 'clock-cap', r: 8 }),
    svg('circle', { class: 'clock-cap-dot', r: 3 }),
  ]);
  const hourState = {};
  const minuteState = {};

  function set(value) {
    turnTo(hourHand, hourAngle(value), hourState);
    turnTo(minuteHand, minuteAngle(value), minuteState);
    node.dataset.total = String(value);
    node.setAttribute('aria-label', digitalTime(value));
  }
  set(total);

  return {
    node,
    set,
    // Pale hands at another time, such as the child's wrong try.
    showGhost(value) {
      ghost.children[0].style.transform = `rotate(${hourAngle(value)}deg)`;
      ghost.children[1].style.transform = `rotate(${minuteAngle(value)}deg)`;
      ghost.classList.add('is-shown');
    },
    // Where a pointer is on the face: angle as part of a turn (0 at twelve), and radius.
    locate(clientX, clientY) {
      const point = new DOMPoint(clientX, clientY).matrixTransform(node.getScreenCTM().inverse());
      const turn = (Math.atan2(point.x, -point.y) / (Math.PI * 2) + 1) % 1;
      return { turn, radius: Math.hypot(point.x, point.y) };
    },
  };
}

function digitalClock(total) {
  return el('div', { className: 'rooster-digital', attrs: { role: 'img', 'aria-label': digitalTime(total) } }, [
    el('span', { text: String(hourOf(total)) }),
    el('span', { className: 'rooster-digital-colon', text: ':' }),
    el('span', { text: String(minuteOf(total)).padStart(2, '0') }),
  ]);
}

// --- Board per task ---------------------------------------------------------

function activityCard(t, id, className = '') {
  return el('div', { className: `rooster-picture ${className}`.trim() }, [
    el('span', { className: 'rooster-emoji', text: ACTIVITY_PICTURES[id], attrs: { 'aria-hidden': 'true' } }),
    el('span', { className: 'rooster-picture-name', text: t(`rooster.activity.${id}`) }),
  ]);
}

function optionButton({ value, className, children, label, emit }) {
  return el('button', {
    className: `rooster-option ${className}`,
    attrs: { type: 'button', 'data-value': String(value), 'aria-label': label },
    onClick: () => emit({ type: COMMANDS.SELECT, target: { kind: 'choice', value } }),
  }, children);
}

function choices({ t, task, labelOf, emit, settings }) {
  return task.options.map((value) => {
    const label = labelOf(value);
    if (task.variant === 'day' && task.kind === 'when') {
      return optionButton({ value, label, emit, className: `is-part is-${value}`, children: [
        el('span', { className: 'rooster-emoji', text: PART_PICTURES[value], attrs: { 'aria-hidden': 'true' } }),
        el('span', { className: 'rooster-option-text', text: label }),
      ] });
    }
    if (task.variant === 'day') {
      return optionButton({ value, label, emit, className: 'is-picture', children: [
        el('span', { className: 'rooster-emoji', text: ACTIVITY_PICTURES[value], attrs: { 'aria-hidden': 'true' } }),
        el('span', { className: 'rooster-option-text', text: label }),
      ] });
    }
    if (task.kind === 'findClock' || task.kind === 'findDigital') {
      const clock = createClock({ total: value });
      return optionButton({ value, label: String(task.options.indexOf(value) + 1), emit, className: 'is-clock', children: [clock.node] });
    }
    return optionButton({ value, label, emit, className: `is-text${task.labels === 'digital' ? ' is-digital' : ''}`, children: [
      el('span', { className: 'rooster-option-text', text: label }),
    ] });
  });
}

// What is shown above the answers.
function display({ t, task, settings }) {
  switch (task.kind) {
    case 'when':
      return activityCard(t, task.activity, 'is-big');
    case 'after':
    case 'before': {
      const known = activityCard(t, task.activity, 'is-big');
      const unknown = el('div', { className: 'rooster-picture is-big is-unknown' }, [el('span', { className: 'rooster-emoji', text: '?' })]);
      const arrow = el('span', { className: 'rooster-arrow', text: '➜', attrs: { 'aria-hidden': 'true' } });
      return el('div', { className: 'rooster-sequence' }, task.kind === 'after' ? [known, arrow, unknown] : [unknown, arrow, known]);
    }
    case 'earlier':
    case 'later':
      return el('div', { className: 'rooster-daybar', attrs: { 'aria-hidden': 'true' } }, [
        el('span', { text: '🌅' }), el('span', { className: 'rooster-daybar-line' }), el('span', { text: '🌙' }),
      ]);
    case 'nameTime':
    case 'nameDigital':
    case 'hourLater':
      return createClock({ total: task.clock, minuteNumbers: settings.minuteNumbers, className: 'is-big' }).node;
    case 'findDigital':
      return digitalClock(task.time);
    default:
      return null;
  }
}

// The picture row of the day: numbered slots from morning to night, and the cards.
function orderBoard({ t, task, emit }) {
  const slots = task.cards.map((_, i) => el('div', { className: 'rooster-slot' }, [el('span', { className: 'rooster-slot-number', text: String(i + 1) })]));
  const cards = task.cards.map((id) => optionButton({ value: id, label: t(`rooster.activity.${id}`), emit, className: 'is-picture is-card', children: [
    el('span', { className: 'rooster-emoji', text: ACTIVITY_PICTURES[id], attrs: { 'aria-hidden': 'true' } }),
    el('span', { className: 'rooster-option-text', text: t(`rooster.activity.${id}`) }),
  ] }));
  const row = el('div', { className: 'rooster-slots' }, slots);
  const node = el('div', { className: 'rooster-order', attrs: { style: `--cards: ${task.cards.length}` } }, [
    el('div', { className: 'rooster-strip' }, [
      el('span', { className: 'rooster-strip-end', text: '🌅', attrs: { 'aria-hidden': 'true' } }),
      row,
      el('span', { className: 'rooster-strip-end', text: '🌙', attrs: { 'aria-hidden': 'true' } }),
    ]),
    el('div', { className: 'rooster-options is-cards' }, cards),
  ]);
  // A card can also be dragged onto the row: like a tap, it goes into the next slot.
  task.cards.forEach((id, i) => attachDragToTarget(cards[i], {
    layer: node,
    targets: () => [row],
    onDrop: () => emit({ type: COMMANDS.SELECT, target: { kind: 'choice', value: id } }),
  }));
  return node;
}

// The clock the child sets: drag a hand (or tap where it should point), or use − and +.
function setBoard({ t, task, emit, settings }) {
  const clock = createClock({ total: task.start, minuteNumbers: settings.minuteNumbers, className: 'is-big is-settable' });
  const hoursOnly = task.stepMinutes >= 60;
  const direction = (x, z) => () => emit({ type: COMMANDS.DIRECTION, x, z });
  const control = (hand, label, back, forward) => el('div', { className: `rooster-control is-${hand}` }, [
    el('button', { className: 'rooster-step', text: '−', attrs: { type: 'button', 'aria-label': `${label} −` }, onClick: back }),
    el('span', { className: 'rooster-control-label' }, [el('span', { className: 'rooster-hand-swatch' }), el('span', { text: label })]),
    el('button', { className: 'rooster-step', text: '+', attrs: { type: 'button', 'aria-label': `${label} +` }, onClick: forward }),
  ]);

  let dragging = null;
  const handAt = ({ turn, radius }) => {
    if (hoursOnly) return 'hour';
    const angle = (deg) => Math.min(Math.abs(turn * 360 - deg), 360 - Math.abs(turn * 360 - deg));
    const total = Number(clock.node.dataset.total);
    const nearHour = angle(hourAngle(total)) < 28;
    const nearMinute = angle(minuteAngle(total)) < 28;
    if (nearHour && (!nearMinute || radius < 52)) return 'hour';
    if (nearMinute) return 'minute';
    return radius < 52 ? 'hour' : 'minute';
  };
  const move = (event) => {
    const spot = clock.locate(event.clientX, event.clientY);
    emit({ type: COMMANDS.SELECT, target: { kind: 'hand', hand: dragging, turn: spot.turn } });
  };
  clock.node.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    clock.node.setPointerCapture?.(event.pointerId);
    dragging = handAt(clock.locate(event.clientX, event.clientY));
    clock.node.classList.add(`is-dragging-${dragging}`);
    move(event);
  });
  clock.node.addEventListener('pointermove', (event) => dragging && move(event));
  const release = () => {
    if (!dragging) return;
    clock.node.classList.remove(`is-dragging-${dragging}`);
    dragging = null;
  };
  clock.node.addEventListener('pointerup', release);
  clock.node.addEventListener('pointercancel', release);

  const controls = el('div', { className: 'rooster-controls' }, [
    control('hour', t('rooster.hand.hour'), direction(0, 1), direction(0, -1)),
    !hoursOnly && control('minute', t('rooster.hand.minute'), direction(-1, 0), direction(1, 0)),
    el('button', { className: 'primary rooster-confirm', text: `✔ ${t('rooster.set.confirm')}`, attrs: { type: 'button' }, onClick: () => emit({ type: COMMANDS.CONFIRM }) }),
  ]);
  const node = el('div', { className: 'rooster-set' }, [el('div', { className: 'rooster-clock-holder' }, [clock.node]), controls]);
  return { node, clock };
}

// Builds the board of a task and returns what the game needs to show feedback.
export function renderRoosterBoard({ t, task, settings, labelOf, emit }) {
  let node;
  let clock = null;
  if (task.kind === 'order') node = orderBoard({ t, task, emit });
  else if (task.variant === 'set') ({ node, clock } = setBoard({ t, task, emit, settings }));
  else {
    const shown = display({ t, task, settings });
    const options = choices({ t, task, labelOf, emit, settings });
    const layout = task.kind === 'findClock' || task.kind === 'findDigital' ? 'is-clocks' : task.variant === 'day' ? 'is-pictures' : 'is-texts';
    node = el('div', { className: `rooster-choice is-${task.kind}` }, [
      shown && el('div', { className: 'rooster-display' }, [shown]),
      // Four answers may stand in two rows of two (see rooster.css).
      el('div', { className: `rooster-options ${layout}${options.length === 4 ? ' is-four' : ''}`, attrs: { style: `--count: ${options.length}` } }, options),
    ]);
  }
  const buttons = () => [...node.querySelectorAll('.rooster-option:not(:disabled)')];
  const button = (value) => node.querySelector(`.rooster-option[data-value="${CSS.escape(String(value))}"]`);

  return {
    node,
    // Values of the answers that can still be chosen, in the order shown.
    values: () => buttons().map((b) => b.dataset.value),
    focus(index) {
      for (const [i, b] of buttons().entries()) b.classList.toggle('is-focused', i === index);
    },
    mark({ value, answer, correct }) {
      for (const b of node.querySelectorAll('.rooster-option')) {
        b.disabled = true;
        b.classList.remove('is-focused');
        if (b.dataset.value === String(answer)) b.classList.add('is-correct');
        else if (b.dataset.value === String(value)) b.classList.add('is-wrong');
        else b.classList.add('is-other');
      }
      if (!correct) node.classList.add('has-wrong');
    },
    // A card of the day goes into the next slot.
    place(id, index) {
      const card = button(id);
      const slot = node.querySelectorAll('.rooster-slot')[index];
      card.disabled = true;
      card.classList.add('is-used');
      card.classList.remove('is-focused');
      slot.append(el('span', { className: 'rooster-emoji', text: ACTIVITY_PICTURES[id], attrs: { 'aria-hidden': 'true' } }));
      slot.classList.add('is-filled');
    },
    shake(id) {
      const card = button(id);
      card.classList.remove('is-shaking');
      void card.offsetWidth; // restart the animation on repeated taps
      card.classList.add('is-shaking');
    },
    finishOrder() {
      node.classList.add('is-done');
    },
    setTime(total) {
      clock.set(total);
    },
    // After a wrong time the hands turn to the right one; the child's try stays as pale hands.
    lockClock({ value, answer, correct }) {
      node.classList.add(correct ? 'is-right' : 'is-wrong');
      for (const b of node.querySelectorAll('button')) b.disabled = true;
      clock.node.classList.add('is-locked');
      if (correct) return;
      clock.showGhost(value);
      setTimeout(() => clock.set(answer), 500);
    },
  };
}

// --- The frame around the board ---------------------------------------------

export function renderRoosterView({ t, animal, variant, onRepeat, emit }) {
  const bubbleText = el('p', { className: 'rooster-bubble-text' });
  const eggs = el('div', { className: 'rooster-eggs' });
  const boardHolder = el('div', { className: 'rooster-board' });
  const host = el('div', { className: 'rooster-host' }, [
    el('div', { className: 'rooster-bubble', attrs: { 'aria-live': 'polite' } }, [
      bubbleText,
      el('button', { className: 'quiz-repeat rooster-repeat', text: '🔊', attrs: { type: 'button', 'aria-label': t('stand.repeat') }, onClick: onRepeat }),
    ]),
    drawing('rooster-character', ROOSTER_SVG),
  ]);

  const node = el('div', { className: `rooster is-${variant}` }, [
    drawing('rooster-scenery', SCENERY_SVG),
    el('div', { className: 'rooster-header' }, [
      el('span', { className: 'quiz-animal', text: ANIMAL_ICONS[animal] }),
      eggs,
      el('button', { className: 'rooster-quit', text: t('game.quit'), attrs: { type: 'button' }, onClick: () => emit({ type: COMMANDS.BACK }) }),
    ]),
    el('div', { className: 'rooster-stage' }, [host, boardHolder]),
  ]);
  const character = host.querySelector('.rooster-character');

  // Restarts a one-off animation class on the rooster.
  function act(name) {
    character.classList.remove('is-crowing', 'is-sorry');
    void character.offsetWidth;
    character.classList.add(name);
  }

  return {
    node,
    say(text, mood = '') {
      bubbleText.textContent = text;
      host.dataset.mood = mood;
    },
    setBoard(board) {
      boardHolder.replaceChildren(board);
    },
    setProgress(index, total) {
      eggs.setAttribute('aria-label', t('game.progress', { current: index + 1, total }));
      eggs.replaceChildren(...Array.from({ length: total }, (_, i) =>
        el('span', { className: `rooster-egg${i < index ? ' is-done' : i === index ? ' is-current' : ''}` })));
    },
    crow: () => act('is-crowing'),
    sorry: () => act('is-sorry'),
  };
}
