// Turns a tap or click on the 3D view into a `select` command.
import { COMMANDS } from './commands.js';

const MAX_TAP_MOVEMENT_PX = 12;
const MAX_TAP_DURATION_MS = 600;

// `pick` resolves normalised screen coordinates to a target in the world.
export function attachPointerInput(element, { pick, emit }) {
  let down = null;

  element.addEventListener('pointerdown', (event) => {
    down = { x: event.clientX, y: event.clientY, time: performance.now() };
  });

  element.addEventListener('pointerup', (event) => {
    if (!down) return;
    const moved = Math.hypot(event.clientX - down.x, event.clientY - down.y);
    const duration = performance.now() - down.time;
    down = null;
    if (moved > MAX_TAP_MOVEMENT_PX || duration > MAX_TAP_DURATION_MS) return;

    const rect = element.getBoundingClientRect();
    const target = pick({
      x: ((event.clientX - rect.left) / rect.width) * 2 - 1,
      y: -((event.clientY - rect.top) / rect.height) * 2 + 1,
    });
    if (target) emit({ type: COMMANDS.SELECT, target });
  });
}
