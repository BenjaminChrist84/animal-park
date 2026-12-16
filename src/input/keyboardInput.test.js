import { describe, expect, it } from 'vitest';
import { attachKeyboardInput } from './keyboardInput.js';

// A stand-in for `window`: collects the listener and replays fake key events.
function setup() {
  const emitted = [];
  let listener = null;
  attachKeyboardInput({ addEventListener: (type, fn) => (listener = fn) }, { emit: (c) => emitted.push(c) });
  const press = (code, { target = { tagName: 'BODY' }, ...extra } = {}) =>
    listener({ code, target, repeat: false, preventDefault() {}, ...extra });
  return { emitted, press };
}

describe('attachKeyboardInput', () => {
  it('turns arrows and WASD into directions', () => {
    const { emitted, press } = setup();
    press('ArrowUp');
    press('KeyD');
    expect(emitted).toEqual([{ type: 'direction', x: 0, z: -1 }, { type: 'direction', x: 1, z: 0 }]);
  });

  it('gives confirm and back', () => {
    const { emitted, press } = setup();
    press('Enter');
    press('Escape');
    expect(emitted.map((c) => c.type)).toEqual(['confirm', 'back']);
  });

  it('ignores typing in a text field, held-down keys and Enter on a button', () => {
    const { emitted, press } = setup();
    press('KeyW', { target: { tagName: 'INPUT' } });
    press('ArrowLeft', { repeat: true });
    press('Enter', { target: { tagName: 'BUTTON' } });
    expect(emitted).toEqual([]);
  });
});
