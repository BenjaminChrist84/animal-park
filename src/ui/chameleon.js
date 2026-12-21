// The view of the chameleon's colours mini-game: a jungle card with the spoken prompt,
// the chameleon, and one stage per variant (hiding, finding, painting).
// Buttons and drags do not act on their own: they emit `select` commands (dragging a
// paint pot onto a thing sends the same two as tapping both), and the mini-game reacts
// to them (docs/adr/0001-input-as-generic-commands.md). For the keyboard, the view moves a focus between its buttons on `direction` and tells the game which one it is.
import './chameleon.css';
import { el, ANIMAL_ICONS } from './dom.js';
import { quitButton } from './closeButton.js';
import { readable } from './readAloud.js';
import { COMMANDS } from '../input/commands.js';
import { COLORS } from '../minigames/chameleon/colors.js';
import { attachDragToTarget } from './dragToTarget.js';
import { chameleonSvg, darken, placeSvg, thingSvg } from './chameleonArt.js';

const NEUTRAL_SKIN = '#f4e4c4';
const MUDDY = '#8a7560';
const FLASH_MS = 1200;

export const colorHex = (color, shade = 0) => COLORS[color].shades[shade];

// Static SVG markup from chameleonArt.js; never user input.
function svgNode(className, markup) {
  const node = el('div', { className, attrs: { 'aria-hidden': 'true' } });
  node.innerHTML = markup;
  return node;
}

function leaves() {
  const leaf = (className) => svgNode(`cham-leaf ${className}`, '<svg viewBox="0 0 100 60"><path d="M4 56 C10 12 60 -4 96 6 C90 40 50 64 4 56 Z" fill="currentColor"/><path d="M6 54 C36 40 66 22 94 8" fill="none" stroke="#fff" stroke-opacity="0.35" stroke-width="3"/></svg>');
  return [leaf('is-a'), leaf('is-b'), leaf('is-c'), leaf('is-d'), leaf('is-e')];
}

// Small stars that fly out of `container` for a moment.
function burst(container) {
  for (let i = 0; i < 8; i++) {
    const spark = el('span', { className: 'cham-spark', text: i % 2 ? '✦' : '★', attrs: { 'aria-hidden': 'true' } });
    const angle = (i / 8) * Math.PI * 2;
    spark.style.setProperty('--dx', `${Math.cos(angle) * 70}px`);
    spark.style.setProperty('--dy', `${Math.sin(angle) * 60}px`);
    container.append(spark);
    setTimeout(() => spark.remove(), 900);
  }
}

function restart(node, className) {
  node.classList.remove(className);
  void node.offsetWidth; // restart the animation on repeated taps
  node.classList.add(className);
}

function createCritter() {
  const node = svgNode('cham-critter-box', chameleonSvg());
  const svg = node.firstElementChild;
  return {
    node,
    // One colour, or two for stripes; `hidden` makes the outline melt into the colour.
    paint(colors, { hidden = false } = {}) {
      const [a, b] = colors;
      const hex = a ? colorHex(a) : NEUTRAL_SKIN;
      svg.style.setProperty('--skin', hex);
      svg.style.setProperty('--skin-line', a ? darken(hex, hidden ? 0.1 : 0.42) : '#b08d57');
      svg.style.setProperty('--skin-b', b ? colorHex(b) : hex);
      svg.classList.toggle('is-two', Boolean(b));
      node.classList.toggle('is-hidden', hidden);
    },
    paintHex(hex) {
      svg.style.setProperty('--skin', hex);
      svg.style.setProperty('--skin-line', darken(hex, 0.42));
      svg.classList.remove('is-two');
      node.classList.remove('is-hidden');
    },
    wiggle: () => restart(node, 'is-wiggle'),
    cheer: () => restart(node, 'is-cheer'),
  };
}

export function renderChameleonTask({ t, task, index, total, prompt, onRepeat, emit }) {
  const targets = []; // { node, target } in reading order, for keyboard focus
  let focused = null;
  const feedback = readable(el('p', { className: 'cham-feedback', attrs: { 'aria-live': 'polite' } }));

  function targetButton(target, className, { label, markup, text } = {}) {
    const node = el('button', {
      className,
      text,
      attrs: { type: 'button', ...(label ? { 'aria-label': label } : {}) },
      onClick: () => emit({ type: COMMANDS.SELECT, target }),
    });
    if (markup) node.innerHTML = markup;
    targets.push({ node, target });
    return node;
  }

  // A colour to choose: a round paint blob, or on reading steps a card with its name.
  function colorButton(color, words) {
    const name = t(`chameleon.color.${color}`);
    const button = words
      ? targetButton({ kind: 'color', value: color }, 'cham-color is-word', { text: name })
      : targetButton({ kind: 'color', value: color }, 'cham-color is-swatch', { label: name });
    button.dataset.color = color;
    if (!words) button.style.setProperty('--swatch', colorHex(color));
    return button;
  }

  const critter = createCritter();
  critter.paint([]);
  const api = {};
  let stage;
  let wireDrags = null; // paint: makes the pots draggable once `node` exists

  if (task.variant === 'camouflage') {
    const sparkBox = el('div', { className: 'cham-sparks' });
    const place = el('div', { className: 'cham-place', attrs: { 'data-place': task.place } }, [svgNode('cham-place-bg', placeSvg(task.place, colorHex(task.color))), critter.node, sparkBox]);
    const slots = task.mix ? [el('span', { className: 'cham-blob' }), el('span', { className: 'cham-blob' }), el('span', { className: 'cham-blob is-result', text: '?' })] : [];
    const mixer = task.mix && el('div', { className: 'cham-mixer', attrs: { 'aria-hidden': 'true' } }, [
      slots[0], el('span', { className: 'cham-op', text: '+' }), slots[1], el('span', { className: 'cham-op', text: '=' }), slots[2],
    ]);
    const palette = el('div', { className: 'cham-palette' }, task.options.map((color) => colorButton(color, task.words)));
    stage = el('div', { className: 'cham-stage' }, [place, el('div', { className: 'cham-tools' }, [mixer, palette])]);

    api.tryColor = (color, ok) => {
      critter.paint([color], { hidden: ok });
      if (ok) {
        critter.cheer();
        burst(sparkBox);
        for (const button of palette.children) {
          button.disabled = true;
          button.classList.toggle('is-picked', button.dataset.color === color);
        }
      } else {
        critter.wiggle();
        const button = palette.querySelector(`[data-color="${color}"]`);
        button.disabled = true;
        button.classList.add('is-tried');
      }
    };
    api.setMixSlots = (colors) => {
      slots.slice(0, 2).forEach((slot, i) => {
        slot.style.background = colors[i] ? colorHex(colors[i]) : '';
        slot.classList.toggle('is-filled', Boolean(colors[i]));
      });
      for (const button of palette.children) button.classList.toggle('is-picked', colors.includes(button.dataset.color));
    };
    api.showMix = (result, ok) => {
      const hex = result ? colorHex(result) : MUDDY;
      slots[2].textContent = '';
      slots[2].style.background = hex;
      slots[2].classList.add('is-filled');
      if (ok) {
        critter.paint([result], { hidden: true });
        critter.cheer();
        burst(sparkBox);
        for (const button of palette.children) button.disabled = true;
      } else {
        critter.paintHex(hex);
        critter.wiggle();
      }
    };
    api.clearMix = () => {
      api.setMixSlots([]);
      slots[2].textContent = '?';
      slots[2].style.background = '';
      slots[2].classList.remove('is-filled');
      critter.paint([]);
    };
  }

  if (task.variant === 'find') {
    critter.paint(task.colors);
    const targetCount = task.items.filter((item) => task.colors.includes(item.color)).length;
    const dots = Array.from({ length: targetCount }, () => el('span', { className: 'cham-dot' }));
    let foundCount = 0;
    const items = task.items.map((item, i) => {
      const button = targetButton({ kind: 'item', value: i }, 'cham-item', { markup: thingSvg(item.thing, colorHex(item.color, item.shade)) });
      button.style.setProperty('--tilt', `${((i * 37) % 17) - 8}deg`);
      return button;
    });
    const meadow = el('div', { className: 'cham-meadow' }, items);
    // Columns on wide and on tall screens, so that every thing fits without scrolling.
    const n = items.length;
    meadow.style.setProperty('--cols-wide', n <= 5 ? n : n <= 8 ? 4 : n <= 10 ? 5 : n <= 12 ? 6 : 7);
    meadow.style.setProperty('--cols-tall', n <= 6 ? 3 : n <= 12 ? 4 : 5);
    stage = el('div', { className: 'cham-stage' }, [
      el('div', { className: 'cham-guide' }, [critter.node, el('div', { className: 'cham-dots', attrs: { 'aria-hidden': 'true' } }, dots)]),
      meadow,
    ]);

    api.found = (i) => {
      const button = items[i];
      button.disabled = true;
      button.classList.add('is-found');
      button.append(el('span', { className: 'cham-check', text: '✓', attrs: { 'aria-hidden': 'true' } }));
      burst(button);
      dots[foundCount]?.classList.add('is-filled');
      dots[foundCount]?.style.setProperty('background', colorHex(task.items[i].color, task.items[i].shade));
      foundCount++;
      critter.cheer();
    };
    api.wrongItem = (i) => {
      restart(items[i], 'is-shake');
      critter.wiggle();
    };
    api.celebrate = () => critter.cheer();
  }

  if (task.variant === 'paint') {
    const areas = new Map(task.areas.map((thing) => [
      thing,
      targetButton({ kind: 'area', value: thing }, 'cham-area', { label: t(`chameleon.thing.${thing}`), markup: thingSvg(thing) }),
    ]));
    const palette = el('div', { className: 'cham-palette is-pots' }, task.palette.map((color) => colorButton(color, task.words)));
    stage = el('div', { className: 'cham-stage' }, [
      el('div', { className: `cham-paper is-${task.areas.length}` }, [...areas.values()]),
      el('div', { className: 'cham-tools' }, [el('div', { className: 'cham-painter' }, [critter.node]), palette]),
    ]);

    api.setBrush = (color) => {
      critter.paint([color]);
      for (const button of palette.children) button.classList.toggle('is-picked', button.dataset.color === color);
    };
    api.paintArea = (thing, color, ok) => {
      const button = areas.get(thing);
      const art = button.querySelector('svg');
      art.style.setProperty('--paint', colorHex(color));
      if (ok) {
        button.disabled = true;
        button.classList.add('is-painted');
        burst(button);
        critter.cheer();
      } else {
        restart(button, 'is-shake');
        critter.wiggle();
        setTimeout(() => art.style.setProperty('--paint', 'transparent'), FLASH_MS);
      }
    };
    api.celebrate = () => critter.cheer();
    // A paint pot can also be dragged onto a thing: pick the colour, then paint there.
    wireDrags = () => {
      const things = new Map([...areas].map(([thing, button]) => [button, thing]));
      for (const pot of palette.children) {
        attachDragToTarget(pot, {
          layer: node,
          targets: () => [...things.keys()],
          onDrop(area) {
            if (!pot.classList.contains('is-picked')) emit({ type: COMMANDS.SELECT, target: { kind: 'color', value: pot.dataset.color } });
            emit({ type: COMMANDS.SELECT, target: { kind: 'area', value: things.get(area) } });
          },
        });
      }
    };
  }

  const node = el('div', { className: `cham is-${task.variant}` }, [
    ...leaves(),
    el('div', { className: 'cham-header' }, [
      el('span', { className: 'cham-icon', text: ANIMAL_ICONS.chameleon }),
      el('span', { className: 'cham-progress', text: t('game.progress', { current: index + 1, total }) }),
      quitButton(t, emit),
    ]),
    el('div', { className: 'cham-card' }, [
      readable(el('div', { className: 'cham-prompt' }, [
        el('p', { text: prompt }),
        el('button', { className: 'cham-repeat', text: '🔊', attrs: { type: 'button', 'aria-label': t('stand.repeat') }, onClick: onRepeat }),
      ]), onRepeat),
      stage,
      feedback,
    ]),
  ]);
  wireDrags?.();

  function setFocus(entry) {
    focused?.node.classList.remove('is-focused');
    focused = entry;
    if (!entry) return;
    entry.node.classList.add('is-focused');
    entry.node.focus({ preventScroll: false });
  }

  const center = (node) => {
    const r = node.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };

  return {
    node,
    ...api,
    say(text) {
      feedback.textContent = text;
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
}
