import { describe, expect, it } from 'vitest';
import { attachKeyboardInput } from './keyboardInput.js';

// A stand-in for `window`: collects the listeners and replays fake key events.
function setup() {
  const emitted = [];
  const listeners = {};
  attachKeyboardInput({ addEventListener: (type, fn) => (listeners[type] = fn) }, { emit: (c) => emitted.push(c) });
  const event = (code, { target = { tagName: 'BODY' }, ...extra } = {}) => ({ code, target, repeat: false, preventDefault() {}, ...extra });
  const press = (code, options) => listeners.keydown(event(code, options));
  const lift = (code, options) => listeners.keyup(event(code, options));
  const blur = () => listeners.blur();
  return { emitted, press, lift, blur };
}

describe('attachKeyboardInput', () => {
  it('turns arrows and WASD into directions', () => {
    const { emitted, press } = setup();
    press('ArrowUp');
    press('KeyD');
    expect(emitted).toEqual([{ type: 'direction', x: 0, z: -1 }, { type: 'direction', x: 1, z: 0 }]);
  });

  it('gives confirm, back and undo', () => {
    const { emitted, press } = setup();
    press('Enter');
    press('Escape');
    press('Backspace');
    press('Delete');
    expect(emitted.map((c) => c.type)).toEqual(['confirm', 'back', 'undo', 'undo']);
  });

  it('ignores typing in a text field, held-down keys and Enter on a button', () => {
    const { emitted, press } = setup();
    press('KeyW', { target: { tagName: 'INPUT' } });
    press('ArrowLeft', { repeat: true });
    press('Enter', { target: { tagName: 'BUTTON' } });
    expect(emitted).toEqual([]);
  });

  it('reports letting go of a key that gave a command, once', () => {
    const { emitted, press, lift } = setup();
    press('Space');
    press('ArrowUp');
    lift('Space');
    lift('ArrowUp');
    lift('ArrowUp');
    lift('KeyQ');
    expect(emitted.slice(2)).toEqual([
      { type: 'release', of: 'confirm' },
      { type: 'release', of: 'direction', x: 0, z: -1 },
    ]);
  });

  it('reports no release for a key it ignored', () => {
    const { emitted, press, lift } = setup();
    press('Enter', { target: { tagName: 'BUTTON' } });
    lift('Enter');
    press('Escape');
    lift('Escape');
    expect(emitted).toEqual([{ type: 'back' }]);
  });

  it('releases held keys when the window loses focus', () => {
    const { emitted, press, blur } = setup();
    press('ArrowLeft');
    blur();
    blur();
    expect(emitted).toEqual([
      { type: 'direction', x: -1, z: 0 },
      { type: 'release', of: 'direction', x: -1, z: 0 },
    ]);
  });
});
