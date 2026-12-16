// Views of the rabbit's jump-and-run: the course map, the running course and the
// carrot line on the result card. Buttons emit commands; the game reacts to them
// (docs/adr/0001-input-as-generic-commands.md).
import './rabbit.css';
import { el, ANIMAL_ICONS } from './dom.js';
import { COMMANDS } from '../input/commands.js';
import { courseThumbnail, spriteIcon } from '../minigames/rabbit/art/icons.js';

const icon = (name, className) => {
  const canvas = spriteIcon(name);
  canvas.className = `rabbit-icon ${className ?? ''}`;
  canvas.setAttribute('aria-hidden', 'true');
  return canvas;
};

const quitButton = (t, emit) =>
  el('button', { className: 'rabbit-quit', text: t('game.quit'), attrs: { type: 'button' }, onClick: () => emit({ type: COMMANDS.BACK }) });

// cards: what the map shows per course (see courseCard in minigames/rabbit/progress.js).
export function renderRabbitMap({ t, cards, suggested, onRepeat, emit }) {
  const buttons = cards.map((card) => {
    const name = t(`rabbit.course.${card.number}`);
    const label = [t('rabbit.course.label', { number: card.number }), name];
    if (!card.open) label.push(t('rabbit.locked'));
    if (card.done) label.push(t('rabbit.done'));
    if (card.bestCarrots > 0) label.push(t('rabbit.carrots', { count: card.bestCarrots, total: card.totalCarrots }));
    if (card.golden) label.push(t('rabbit.golden'));

    const thumb = courseThumbnail(card.number);
    thumb.className = 'rabbit-thumb';
    const classes = ['rabbit-card', card.open ? '' : 'is-locked', card.done ? 'is-done' : '', card.number === suggested ? 'is-suggested' : ''];
    return el('button', {
      className: classes.filter(Boolean).join(' '),
      attrs: { type: 'button', 'aria-label': label.join(', '), ...(card.open ? {} : { disabled: '' }), style: `--i:${card.number - 1}` },
      onClick: () => emit({ type: COMMANDS.SELECT, target: { kind: 'course', number: card.number } }),
    }, [
      el('span', { className: 'rabbit-frame' }, [
        thumb,
        card.number === suggested && card.open ? icon('idle', 'rabbit-here') : null,
        card.open ? null : el('span', { className: 'rabbit-lock', text: '🔒', attrs: { 'aria-hidden': 'true' } }),
        el('span', { className: 'rabbit-number', text: String(card.number), attrs: { 'aria-hidden': 'true' } }),
      ]),
      el('span', { className: 'rabbit-name', text: name, attrs: { 'aria-hidden': 'true' } }),
      el('span', { className: 'rabbit-record', attrs: { 'aria-hidden': 'true' } }, [
        el('span', { className: `rabbit-star${card.done ? ' is-filled' : ''}`, text: '★' }),
        card.golden ? icon('golden', 'is-golden') : icon('carrot'),
        el('span', { text: card.open ? `${card.bestCarrots}/${card.totalCarrots}` : '–' }),
      ]),
    ]);
  });

  const node = el('div', { className: 'rabbit rabbit-map' }, [
    el('div', { className: 'rabbit-sky', attrs: { 'aria-hidden': 'true' } }),
    el('div', { className: 'rabbit-bar' }, [
      quitButton(t, emit),
      el('span', { className: 'rabbit-badge', text: ANIMAL_ICONS.rabbit, attrs: { 'aria-hidden': 'true' } }),
      el('h2', { className: 'rabbit-title', text: t('rabbit.map.title') }),
      el('button', { className: 'rabbit-repeat', text: '🔊', attrs: { type: 'button', 'aria-label': t('stand.repeat') }, onClick: onRepeat }),
      el('span', { className: 'rabbit-spacer' }),
    ]),
    el('div', { className: 'rabbit-path' }, buttons),
  ]);

  return {
    node,
    // Highlights the course the arrow keys chose.
    focus(number) {
      buttons.forEach((button, i) => button.classList.toggle('is-focused', i + 1 === number));
    },
  };
}

const clock = (seconds) => {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export function renderRabbitRun({ t, number, totalCarrots, timer, emit }) {
  const canvas = el('canvas', { className: 'rabbit-canvas' });
  const count = el('span', { className: 'rabbit-count', text: `0/${totalCarrots}` });
  const carrots = el('span', { className: 'rabbit-carrots', attrs: { 'aria-label': t('rabbit.carrots', { count: 0, total: totalCarrots }) } }, [icon('carrot'), count]);
  const time = el('span', { className: 'rabbit-timer', attrs: { 'aria-label': t('rabbit.time'), role: 'timer' } });
  const banner = el('p', { className: 'rabbit-banner', attrs: { 'aria-live': 'polite' } });

  const node = el('div', { className: 'rabbit rabbit-run' }, [
    canvas,
    el('div', { className: 'rabbit-bar' }, [
      quitButton(t, emit),
      el('span', { className: 'rabbit-course', text: `${number} · ${t(`rabbit.course.${number}`)}` }),
      carrots,
      timer !== null ? time : null,
    ]),
    banner,
  ]);

  let shownTime = null;
  return {
    node,
    canvas,
    setCarrots(n) {
      count.textContent = `${n}/${totalCarrots}`;
      carrots.setAttribute('aria-label', t('rabbit.carrots', { count: n, total: totalCarrots }));
      carrots.classList.remove('is-bump');
      void carrots.offsetWidth; // restart the little hop
      carrots.classList.add('is-bump');
    },
    setTime(seconds) {
      if (seconds === null) return;
      const text = `⏱ ${clock(seconds)}`;
      if (text === shownTime) return;
      shownTime = text;
      time.textContent = text;
      time.classList.toggle('is-low', seconds <= 10);
    },
    // A big message in the middle (ready, pause, hints); null hides it.
    say(text, { small = false } = {}) {
      banner.textContent = text ?? '';
      banner.classList.toggle('is-shown', Boolean(text));
      banner.classList.toggle('is-small', small);
    },
  };
}

// The carrots of the finished run on the result card.
export function renderRabbitDetail({ t, carrots, total, newBest, golden }) {
  return el('div', { className: 'rabbit-detail' }, [
    el('p', { className: 'rabbit-detail-count' }, [
      icon(golden ? 'golden' : 'carrot', golden ? 'is-golden' : ''),
      el('span', { text: t('rabbit.carrots', { count: carrots, total }) }),
    ]),
    golden ? el('p', { className: 'rabbit-detail-badge is-golden', text: t('rabbit.result.golden') }) : null,
    !golden && newBest ? el('p', { className: 'rabbit-detail-badge', text: t('rabbit.result.record') }) : null,
  ]);
}
