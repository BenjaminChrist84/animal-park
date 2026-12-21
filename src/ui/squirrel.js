// The view of the squirrel's sorting mini-game: an autumn wood with a paper card that
// holds the spoken prompt, the squirrel, and one stage per variant (baskets to sort
// into, a row of places from small to big, or a row of pictures of which one is odd).
// Buttons and drags do not act on their own: they emit `select` commands (a drag the
// same two as tapping the thing and then its place), and the mini-game
// reacts to them (docs/adr/0001-input-as-generic-commands.md). For the keyboard, the
// view moves a focus between its buttons on `direction` and tells the game which one it is.
import './squirrel.css';
import { el, ANIMAL_ICONS } from './dom.js';
import { quitButton } from './closeButton.js';
import { readable } from './readAloud.js';
import { COMMANDS } from '../input/commands.js';
import { GROUPS } from '../minigames/squirrel/groups.js';
import { attachDragToTarget } from './dragToTarget.js';

function restart(node, className) {
  node.classList.remove(className);
  void node.offsetWidth; // restart the animation on repeated taps
  node.classList.add(className);
}

// Small nuts and stars that fly out of `container` for a moment.
function burst(container) {
  for (let i = 0; i < 8; i++) {
    const spark = el('span', { className: 'sq-spark', text: i % 2 ? '★' : '🌰', attrs: { 'aria-hidden': 'true' } });
    const angle = (i / 8) * Math.PI * 2;
    spark.style.setProperty('--dx', `${Math.cos(angle) * 60}px`);
    spark.style.setProperty('--dy', `${Math.sin(angle) * 50}px`);
    container.append(spark);
    setTimeout(() => spark.remove(), 900);
  }
}

const emoji = (text, className = 'sq-pic') => el('span', { className, text, attrs: { 'aria-hidden': 'true' } });

export function renderSquirrelView({ t, onRepeat, emit }) {
  let targets = []; // { node, target } of the current stage, for keyboard focus
  let focused = null;

  const promptText = el('p');
  const progress = el('span', { className: 'sq-progress' });
  const feedback = readable(el('p', { className: 'sq-feedback', attrs: { 'aria-live': 'polite' } }));
  const squirrel = el('div', { className: 'sq-guide', text: ANIMAL_ICONS.squirrel, attrs: { 'aria-hidden': 'true' } });
  const stage = el('div', { className: 'sq-stage' });

  function targetButton(target, className, children, label) {
    const node = el('button', {
      className,
      attrs: { type: 'button', ...(label ? { 'aria-label': label } : {}) },
      onClick: () => emit({ type: COMMANDS.SELECT, target }),
    }, children);
    targets.push({ node, target });
    return node;
  }

  // The buttons of a stage are made first (each joins `targets`), then shown.
  function clearStage() {
    setFocus(null);
    targets = [];
  }

  const leaves = ['🍂', '🍁', '🍃', '🍂', '🍁'].map((leaf, i) => el('span', { className: `sq-leaf is-${i}`, text: leaf, attrs: { 'aria-hidden': 'true' } }));
  const node = el('div', { className: 'sq' }, [
    ...leaves,
    el('div', { className: 'sq-hill is-a', attrs: { 'aria-hidden': 'true' } }),
    el('div', { className: 'sq-hill is-b', attrs: { 'aria-hidden': 'true' } }),
    el('div', { className: 'sq-header' }, [
      el('span', { className: 'sq-icon', text: ANIMAL_ICONS.squirrel }),
      progress,
      quitButton(t, emit),
    ]),
    el('div', { className: 'sq-card' }, [
      readable(el('div', { className: 'sq-prompt' }, [
        squirrel,
        promptText,
        el('button', { className: 'sq-repeat', text: '🔊', attrs: { type: 'button', 'aria-label': t('stand.repeat') }, onClick: onRepeat }),
      ]), onRepeat),
      stage,
      feedback,
    ]),
  ]);

  // The things to pick up, for sorting and ordering. Placed things leave an empty spot.
  function pile(task, sized) {
    const buttons = new Map();
    const area = el('div', { className: 'sq-pile' }, task.things.map((thing, i) => {
      const button = targetButton({ kind: 'thing', value: thing.id }, sized ? 'sq-thing is-sized' : 'sq-thing', [emoji(thing.picture)], t('squirrel.thing', { number: i + 1 }));
      if (sized) button.style.setProperty('--size', thing.size);
      buttons.set(thing.id, button);
      return button;
    }));
    return { area, buttons };
  }

  // The pile comes first, so the keyboard focus starts on a thing.
  function placingStage(task, buildPlaces) {
    const { area, buttons } = pile(task, task.variant === 'order');
    const { places, placeNodes, contentsOf } = buildPlaces();
    stage.replaceChildren(area, places);
    // A thing can also be dragged onto a basket or place: the same two taps.
    const placeTargets = new Map([...placeNodes.values()].map((place) => [place, targets.find((entry) => entry.node === place).target]));
    for (const [id, button] of buttons) {
      attachDragToTarget(button, {
        layer: node,
        targets: () => [...placeTargets.keys()],
        onDrop(place) {
          if (!button.classList.contains('is-picked')) emit({ type: COMMANDS.SELECT, target: { kind: 'thing', value: id } });
          emit({ type: COMMANDS.SELECT, target: placeTargets.get(place) });
        },
      });
    }
    const thingOf = (id) => task.things.find((thing) => thing.id === id);
    return {
      select(id) {
        for (const [thingId, button] of buttons) button.classList.toggle('is-picked', thingId === id);
      },
      put(id, target) {
        const button = buttons.get(id);
        button.disabled = true;
        button.classList.remove('is-picked');
        button.classList.add('is-gone');
        const thing = thingOf(id);
        const placed = emoji(thing.picture, 'sq-placed');
        if (task.variant === 'order') placed.style.setProperty('--size', thing.size);
        contentsOf(target).append(placed);
        placeNodes.get(target).classList.add('is-filled');
        if (task.variant === 'order') placeNodes.get(target).disabled = true;
        restart(placeNodes.get(target), 'is-pop');
      },
      reject(id, target) {
        restart(placeNodes.get(target), 'is-shake');
        restart(buttons.get(id), 'is-shake');
      },
      hintThings() {
        for (const button of buttons.values()) if (!button.disabled) restart(button, 'is-hop');
      },
      solved() {
        for (const place of placeNodes.values()) burst(place);
      },
    };
  }

  // --- Sort: baskets ---------------------------------------------------------------

  const showSort = (task) => placingStage(task, () => {
    const placeNodes = new Map();
    const contents = new Map();
    const places = el('div', { className: 'sq-baskets' }, task.groups.map((group) => {
      const inside = el('span', { className: 'sq-basket-contents' });
      contents.set(group, inside);
      const name = t(`squirrel.group.${group}`);
      const basket = targetButton({ kind: 'basket', value: group }, 'sq-basket', [
        el('span', { className: 'sq-basket-icon', text: GROUPS[group].icon, attrs: { 'aria-hidden': 'true' } }),
        el('span', { className: 'sq-basket-body' }, [inside]),
        el('span', { className: 'sq-basket-name', text: name }),
      ], t('squirrel.basket', { group: name }));
      placeNodes.set(group, basket);
      return basket;
    }));
    places.style.setProperty('--count', task.groups.length);
    return { places, placeNodes, contentsOf: (group) => contents.get(group) };
  });

  // --- Order: places from small to big ---------------------------------------------------

  const showOrder = (task) => placingStage(task, () => {
    const placeNodes = new Map();
    const row = el('div', { className: 'sq-places' }, Array.from({ length: task.places }, (_, i) => {
      const place = targetButton({ kind: 'place', value: i }, 'sq-place', [], t('squirrel.place', { number: i + 1 }));
      placeNodes.set(i, place);
      return place;
    }));
    row.style.setProperty('--count', task.places);
    // A wedge under the places shows the way: thin where the small things go.
    const wedge = el('div', { className: task.bigFirst ? 'sq-wedge is-big-first' : 'sq-wedge', attrs: { 'aria-hidden': 'true' } });
    const places = el('div', { className: 'sq-row' }, [row, wedge]);
    places.style.setProperty('--count', task.places);
    return { places, placeNodes, contentsOf: (i) => placeNodes.get(i) };
  });

  // --- What does not belong? --------------------------------------------------------------

  function showOdd(task) {
    const buttons = new Map();
    stage.replaceChildren(el('div', { className: 'sq-odd' }, task.pictures.map((picture, i) => {
      const button = targetButton({ kind: 'picture', value: picture }, 'sq-option', [emoji(picture)], t('squirrel.thing', { number: i + 1 }));
      buttons.set(picture, button);
      return button;
    })));
    return {
      answer(chosen, correct) {
        for (const button of buttons.values()) button.disabled = true;
        const right = buttons.get(task.answer);
        right.classList.add('is-right');
        if (correct) burst(right);
        else restart(buttons.get(chosen), 'is-wrong');
      },
    };
  }

  const STAGES = { sort: showSort, order: showOrder, odd: showOdd };

  function setFocus(entry) {
    focused?.node.classList.remove('is-focused');
    focused = entry;
    if (!entry) return;
    entry.node.classList.add('is-focused');
    entry.node.focus({ preventScroll: false });
  }

  const center = (target) => {
    const r = target.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };

  return {
    node,
    showTask(task, { index, total }) {
      progress.replaceChildren(t('game.progress', { current: index + 1, total }));
      clearStage();
      return STAGES[task.variant](task);
    },
    setPrompt(text) {
      promptText.textContent = text;
    },
    say(text) {
      feedback.textContent = text;
    },
    cheer: () => restart(squirrel, 'is-cheer'),
    wiggle: () => restart(squirrel, 'is-wiggle'),
    // Moves the keyboard focus to the nearest button in a direction.
    moveFocus(dx, dy) {
      const usable = targets.filter((entry) => !entry.node.disabled && entry.node.isConnected);
      if (usable.length === 0) return setFocus(null);
      if (!focused || focused.node.disabled || !usable.includes(focused)) return setFocus(usable[0]);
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
      return focused && !focused.node.disabled && focused.node.isConnected ? focused.target : null;
    },
  };
}
