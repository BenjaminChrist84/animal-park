// Turns the keyboard into commands (docs/adr/0001-input-as-generic-commands.md):
// arrow keys and WASD give `direction`, Enter and Space `confirm`, Escape `back`.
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
  target.addEventListener('keydown', (event) => {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || isTyping(event.target)) return;
    const direction = DIRECTION_KEYS[event.code];
    if (direction) {
      event.preventDefault();
      emit({ type: COMMANDS.DIRECTION, ...direction });
    } else if (event.code === 'Enter' || event.code === 'Space') {
      // A focused button handles Enter and Space itself, as a click.
      if (event.target?.tagName === 'BUTTON') return;
      event.preventDefault();
      emit({ type: COMMANDS.CONFIRM });
    } else if (event.code === 'Escape') {
      emit({ type: COMMANDS.BACK });
    }
  });
}
