// Turns pressing anywhere on an element into `confirm`, and letting go into `release`
// (docs/adr/0001-input-as-generic-commands.md). For games played with one button,
// such as the rabbit's jump-and-run, where holding longer jumps higher.
// With several fingers down, `release` comes when the last one is lifted.
import { COMMANDS } from './commands.js';

export function attachPressInput(element, { emit }) {
  const down = new Set();

  element.addEventListener('pointerdown', (event) => {
    if (event.button !== undefined && event.button > 0) return; // only the main mouse button
    event.preventDefault?.();
    // Keep getting this pointer's events, even when the finger slides off the element.
    try {
      element.setPointerCapture?.(event.pointerId);
    } catch {
      // Capturing is a nicety; some pointers cannot be captured.
    }
    const first = down.size === 0;
    down.add(event.pointerId);
    if (first) emit({ type: COMMANDS.CONFIRM });
  });

  const lift = (event) => {
    if (!down.delete(event.pointerId)) return;
    if (down.size === 0) emit({ type: COMMANDS.RELEASE, of: COMMANDS.CONFIRM });
  };
  element.addEventListener('pointerup', lift);
  element.addEventListener('pointercancel', lift);
  element.addEventListener('lostpointercapture', lift);
}
