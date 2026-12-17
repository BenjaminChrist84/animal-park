// Turns the keyboard into commands (docs/adr/0001-input-as-generic-commands.md):
// arrow keys and WASD give `direction`, Enter and Space `confirm`, Escape `back`,
// Backspace and Delete `undo`.
// Letting go of a key that gave `direction` or `confirm` gives `release`.
// Keys typed into a text field (a child's name) are left alone.
import { COMMANDS } from './commands.js';

const DIRECTION_KEYS = {
  ArrowUp: { x: 0, z: -1 },
  KeyW: { x: 0, z: -1 },
  ArrowDown: { x: 0, z: 1 },
  KeyS: { x: 0, z: 1 },
  ArrowLeft: { x: -1, z: 0 },
  KeyA: { x: -1, z: 0 },
  ArrowRight: { x: 1, z: 0 },
  KeyD: { x: 1, z: 0 },
};

const isTyping = (target) => Boolean(target?.isContentEditable) || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target?.tagName);

export function attachKeyboardInput(target, { emit }) {
  // Keys whose press gave a command, so only their release is reported.
  const held = new Map();

  target.addEventListener('keydown', (event) => {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || isTyping(event.target)) return;
    const direction = DIRECTION_KEYS[event.code];
    if (direction) {
      event.preventDefault();
      held.set(event.code, { of: COMMANDS.DIRECTION, ...direction });
      emit({ type: COMMANDS.DIRECTION, ...direction });
    } else if (event.code === 'Enter' || event.code === 'Space') {
      // A focused button handles Enter and Space itself, as a click.
      if (event.target?.tagName === 'BUTTON') return;
      event.preventDefault();
      held.set(event.code, { of: COMMANDS.CONFIRM });
      emit({ type: COMMANDS.CONFIRM });
    } else if (event.code === 'Escape') {
      emit({ type: COMMANDS.BACK });
    } else if (event.code === 'Backspace' || event.code === 'Delete') {
      event.preventDefault();
      emit({ type: COMMANDS.UNDO });
    }
  });

  // Keys let go while the window had no focus never send keyup: release them all.
  target.addEventListener('blur', () => {
    for (const pressed of held.values()) emit({ type: COMMANDS.RELEASE, ...pressed });
    held.clear();
  });

  target.addEventListener('keyup', (event) => {
    const pressed = held.get(event.code);
    if (!pressed) return;
    held.delete(event.code);
    emit({ type: COMMANDS.RELEASE, ...pressed });
  });
}
