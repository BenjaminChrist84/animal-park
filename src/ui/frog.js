// The view of the frog's tune game: a pond with the big frog on a stone, a row of
// little frogs on lily pads, and dots for how long the tune is already.
// Buttons do not act on their own: they emit `select` commands, and the mini-game
// reacts to them (docs/adr/0001-input-as-generic-commands.md). For the keyboard, the
// view moves a focus between the frogs on `direction` and tells the game which one it is.
import './frog.css';
import { el, ANIMAL_ICONS } from './dom.js';
import { quitButton } from './closeButton.js';
import { readable } from './readAloud.js';
import { COMMANDS } from '../input/commands.js';

// One colour per frog, from the lowest tone (left) to the highest (right).
export const FROG_COLORS = ['#4fbf4a', '#f5c518', '#3b8beb', '#e8553e', '#9b5de5', '#ff9f1c'];

// A cute frog seen from the front; its colours come from CSS variables.
// Static markup; never user input.
const FROG_SVG = `<svg viewBox="0 0 120 100" aria-hidden="true">
  <ellipse class="frog-shadow" cx="60" cy="92" rx="40" ry="6"/>
  <ellipse class="frog-leg" cx="26" cy="80" rx="18" ry="11"/>
  <ellipse class="frog-leg" cx="94" cy="80" rx="18" ry="11"/>
  <ellipse class="frog-body" cx="60" cy="62" rx="40" ry="30"/>
  <ellipse class="frog-belly" cx="60" cy="72" rx="24" ry="17"/>
  <ellipse class="frog-throat" cx="60" cy="70" rx="15" ry="10"/>
  <circle class="frog-body" cx="38" cy="32" r="16"/>
  <circle class="frog-body" cx="82" cy="32" r="16"/>
  <circle class="frog-eye" cx="38" cy="31" r="11"/>
  <circle class="frog-eye" cx="82" cy="31" r="11"/>
  <circle class="frog-pupil" cx="40" cy="33" r="6"/>
  <circle class="frog-pupil" cx="80" cy="33" r="6"/>
  <circle class="frog-glint" cx="42" cy="30" r="2"/>
  <circle class="frog-glint" cx="82" cy="30" r="2"/>
  <ellipse class="frog-cheek" cx="30" cy="56" rx="6" ry="4"/>
  <ellipse class="frog-cheek" cx="90" cy="56" rx="6" ry="4"/>
  <path class="frog-smile" d="M40 52 Q60 64 80 52"/>
  <ellipse class="frog-mouth" cx="60" cy="56" rx="11" ry="7"/>
  <ellipse class="frog-hand" cx="40" cy="88" rx="9" ry="5"/>
  <ellipse class="frog-hand" cx="80" cy="88" rx="9" ry="5"/>
</svg>`;

const PAD_SVG = `<svg viewBox="0 0 160 60" aria-hidden="true">
  <path class="frog-pad" d="M80 32 L128.9 12.1 A76 26 0 1 1 93.2 6.4 Z"/>
  <path class="frog-pad-vein" d="M80 32 L14 34 M80 32 L44 52 M80 32 L112 55 M80 32 L150 36 M80 32 L40 12"/>
</svg>`;

function svgNode(className, markup) {
  const node = el('div', { className, attrs: { 'aria-hidden': 'true' } });
  node.innerHTML = markup;
  return node;
}

function restart(node, className) {
  node.classList.remove(className);
  void node.offsetWidth; // restart the animation on repeated taps
  node.classList.add(className);
}

// A music note that floats up out of `container` for a moment.
function floatNote(container, color) {
  const note = el('span', { className: 'frog-note', text: Math.random() < 0.5 ? '♪' : '♫', attrs: { 'aria-hidden': 'true' } });
  note.style.color = color;
  note.style.setProperty('--drift', `${Math.round((Math.random() - 0.5) * 50)}px`);
  container.append(note);
  setTimeout(() => note.remove(), 1100);
}

export function renderFrogGame({ t, frogs, targetLength, muted, emit }) {
  const targets = []; // { node, target } in reading order, for keyboard focus
  let focused = null;

  const bubble = readable(el('p', { className: 'frog-bubble', attrs: { 'aria-live': 'polite' } }));
  const bigFrog = svgNode('frog-art', FROG_SVG);
  const bigBox = el('div', { className: 'frog-big' }, [bigFrog, el('div', { className: 'frog-stone' })]);
  bigBox.style.setProperty('--frog', '#3fa34d');
  bigBox.style.setProperty('--frog-light', '#c8efb4');

  const frogButtons = Array.from({ length: frogs }, (_, i) => {
    const button = el('button', {
      className: 'frog-little',
      attrs: { type: 'button', 'aria-label': t('frog.frog', { number: i + 1 }) },
      onClick: () => emit({ type: COMMANDS.SELECT, target: { kind: 'frog', value: i } }),
    }, [svgNode('frog-pad-box', PAD_SVG), svgNode('frog-art', FROG_SVG)]);
    button.style.setProperty('--frog', FROG_COLORS[i]);
    button.style.setProperty('--frog-light', `color-mix(in srgb, ${FROG_COLORS[i]} 35%, white)`);
    targets.push({ node: button, target: { kind: 'frog', value: i } });
    return button;
  });

  const listenButton = el('button', {
    className: 'frog-listen',
    text: `👂 ${t('frog.listenAgain')}`,
    attrs: { type: 'button' },
    onClick: () => emit({ type: COMMANDS.SELECT, target: { kind: 'action', value: 'listen' } }),
  });
  targets.push({ node: listenButton, target: { kind: 'action', value: 'listen' } });

  const dots = Array.from({ length: targetLength }, () => el('span', { className: 'frog-dot', attrs: { 'aria-hidden': 'true' } }));
  const progressLabel = el('span', { className: 'frog-progress-label' });
  const mutedHint = readable(el('p', { className: 'frog-muted', text: `🔇 ${t('frog.mutedHint')}` }), t('frog.mutedHint'));

  const pond = el('div', { className: `frog-pond is-${frogs}` }, frogButtons);
  const node = el('div', { className: 'frog' }, [
    el('div', { className: 'frog-header' }, [
      el('span', { className: 'frog-icon', text: ANIMAL_ICONS.frog }),
      el('div', { className: 'frog-progress' }, [el('div', { className: 'frog-dots' }, dots), progressLabel]),
      quitButton(t, emit),
    ]),
    el('div', { className: 'frog-top' }, [bigBox, el('div', { className: 'frog-talk' }, [bubble, listenButton, mutedHint])]),
    pond,
    el('div', { className: 'frog-reeds', attrs: { 'aria-hidden': 'true' } }),
  ]);

  function setFocus(entry) {
    focused?.node.classList.remove('is-focused');
    focused = entry;
    if (!entry) return;
    entry.node.classList.add('is-focused');
    entry.node.focus({ preventScroll: true });
  }

  const center = (target) => {
    const r = target.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };

  const api = {
    node,
    say(text) {
      bubble.textContent = text;
    },
    // Frog `frog` sings for `ms`: it hops, its throat puffs, it glows and a note floats up.
    sing(frog, ms = 450) {
      const button = frogButtons[frog];
      button.style.setProperty('--sing-ms', `${ms}ms`);
      restart(button, 'is-singing');
      floatNote(button, FROG_COLORS[frog]);
      clearTimeout(button.singTimer);
      button.singTimer = setTimeout(() => button.classList.remove('is-singing'), ms);
    },
    bigFrogSings() {
      restart(bigBox, 'is-singing');
      clearTimeout(bigBox.singTimer);
      bigBox.singTimer = setTimeout(() => bigBox.classList.remove('is-singing'), 380);
    },
    oops(frog) {
      restart(frogButtons[frog], 'is-wrong');
      restart(bigBox, 'is-shaking');
    },
    cheer() {
      restart(bigBox, 'is-cheering');
    },
    // While it is not the child's turn, the frogs look calm and taps are ignored.
    setTurn(turn) {
      node.classList.toggle('is-turn', turn);
      listenButton.disabled = !turn;
    },
    // `done` tones of the tune are mastered.
    setProgress(done) {
      dots.forEach((dot, i) => dot.classList.toggle('is-done', i < done));
      progressLabel.textContent = t('frog.progress', { current: done, total: targetLength });
    },
    setMutedHint(isMuted) {
      mutedHint.hidden = !isMuted;
    },
    // Moves the keyboard focus to the nearest button in a direction.
    moveFocus(dx, dy) {
      const usable = targets.filter((entry) => !entry.node.disabled);
      if (usable.length === 0) return setFocus(null);
      if (!focused || focused.node.disabled) return setFocus(usable[0]);
      const from = center(focused.node);
      let best = null;
      let bestScore = Infinity;
      for (const entry of usable) {
        if (entry === focused) continue;
        const to = center(entry.node);
        const along = (to.x - from.x) * dx + (to.y - from.y) * dy;
        if (along <= 4) continue;
        const across = Math.abs((to.x - from.x) * dy - (to.y - from.y) * dx);
        const score = along + across * 2.5;
        if (score < bestScore) {
          bestScore = score;
          best = entry;
        }
      }
      if (best) setFocus(best);
    },
    focusedTarget() {
      return focused && !focused.node.disabled ? focused.target : null;
    },
  };
  api.setMutedHint(muted);
  api.setTurn(false);
  return api;
}
