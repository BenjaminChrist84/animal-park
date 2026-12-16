import { describe, expect, it } from 'vitest';
import { attachPressInput } from './pressInput.js';

// A stand-in for an element: collects the listeners and replays fake pointer events.
function setup() {
  const emitted = [];
  const listeners = {};
  const element = { addEventListener: (type, fn) => (listeners[type] = fn), setPointerCapture() {} };
  attachPressInput(element, { emit: (c) => emitted.push(c) });
  const fire = (type, pointerId = 1, extra = {}) => listeners[type]({ pointerId, button: 0, preventDefault() {}, ...extra });
  return { emitted, fire };
}

describe('attachPressInput', () => {
  it('turns pressing into confirm and letting go into release', () => {
    const { emitted, fire } = setup();
    fire('pointerdown');
    fire('pointerup');
    expect(emitted).toEqual([{ type: 'confirm' }, { type: 'release', of: 'confirm' }]);
  });

  it('releases only when the last finger is lifted', () => {
    const { emitted, fire } = setup();
    fire('pointerdown', 1);
    fire('pointerdown', 2);
    fire('pointerup', 1);
    expect(emitted).toEqual([{ type: 'confirm' }]);
    fire('pointercancel', 2);
    fire('lostpointercapture', 2);
    expect(emitted).toEqual([{ type: 'confirm' }, { type: 'release', of: 'confirm' }]);
  });

  it('ignores the right mouse button', () => {
    const { emitted, fire } = setup();
    fire('pointerdown', 1, { button: 2 });
    fire('pointerup', 1);
    expect(emitted).toEqual([]);
  });
});
