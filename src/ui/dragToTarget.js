// Lets a child drag a piece straight onto its target, as a second way next to "tap the
// piece, then tap the target". The helper only moves a floating copy of the piece and
// lights up the target under the finger; on a drop it calls `onDrop(target)`, and the
// view emits the same `select` commands as the two taps would
// (docs/adr/0001-input-as-generic-commands.md). So mistakes and feedback stay the same.
//
// - A press that moves less than DRAG_START_PX stays a tap: the piece's click handles it.
// - A drop on a target calls `onDrop(target)`.
// - A drop beside every target lets the piece snap back and calls nothing.
import './dragToTarget.css';

export const DRAG_START_PX = 9;
const SNAP_BACK_MS = 180;
const CLICK_AFTER_DRAG_MS = 500;

// Whether a press moved far enough from where it started to become a drag.
export function movedFarEnough(start, point, threshold = DRAG_START_PX) {
  return Math.hypot(point.x - start.x, point.y - start.y) > threshold;
}

// The target that holds `node` (or is it), walking up the tree; null if none does.
export function targetOf(node, isTarget) {
  for (let current = node; current; current = current.parentNode) {
    if (isTarget(current)) return current;
  }
  return null;
}

// What a press ends in: 'tap' when it never became a drag, otherwise 'drop' on a
// target or 'snapBack' beside every target (or when the browser cancelled it).
export function dropOutcome({ dragging, target, cancelled = false }) {
  if (!dragging) return 'tap';
  if (cancelled || !target) return 'snapBack';
  return 'drop';
}

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// A copy of the piece that follows the pointer. Canvases are copied with their pixels.
function makeGhost(piece, rect, className) {
  const ghost = piece.cloneNode(true);
  ghost.removeAttribute('id');
  ghost.setAttribute('aria-hidden', 'true');
  ghost.classList.remove('is-focused', 'is-focus', 'drag-source');
  ghost.classList.add('drag-ghost');
  if (className) ghost.classList.add(className);
  const from = piece.querySelectorAll('canvas');
  ghost.querySelectorAll('canvas').forEach((canvas, i) => canvas.getContext('2d')?.drawImage(from[i], 0, 0));
  // Inline, so the game's own transforms, transitions and animations of the piece do not
  // get in the way. It moves with `translate`, which a `scale` from `ghostClass` leaves alone.
  Object.assign(ghost.style, {
    left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px`,
    transform: 'none', transition: 'none', animation: 'none',
  });
  return ghost;
}

// `piece`      the element to drag (usually the piece's button)
// `targets`    () => the elements it may be dropped on right now; disabled ones are skipped
// `onDrop`     (target) => emit the commands of "tap piece, tap target"
// `onPress`    optional, called on every press (the bee picks its piece up on press)
// `canDrag`    optional, () => false while the piece may not move
// `layer`      where the floating copy goes, so the game's styles still reach it
// `ghostClass` an extra class for the floating copy
export function attachDragToTarget(piece, { targets, onDrop, onPress, canDrag = () => true, layer = document.body, ghostClass } = {}) {
  let press = null; // { id, x, y } while a pointer is down on the piece
  let ghost = null;
  let over = null;
  let clicksBlockedUntil = 0;

  piece.classList.add('drag-piece');

  const isTarget = (node) => node.nodeType === 1 && !node.disabled && targets().includes(node);

  function targetAt(x, y) {
    for (const node of document.elementsFromPoint(x, y)) {
      if (node === ghost || ghost?.contains(node)) continue;
      return targetOf(node, isTarget);
    }
    return null;
  }

  function highlight(target) {
    if (target === over) return;
    over?.classList.remove('is-drop-target');
    over = target;
    over?.classList.add('is-drop-target');
  }

  function lift() {
    ghost = makeGhost(piece, piece.getBoundingClientRect(), ghostClass);
    layer.append(ghost);
    piece.classList.add('drag-source');
  }

  function follow(event) {
    ghost.style.translate = `${event.clientX - press.x}px ${event.clientY - press.y}px`;
    highlight(targetAt(event.clientX, event.clientY));
  }

  function snapBack(copy) {
    if (reducedMotion()) return copy.remove();
    copy.style.transition = `translate ${SNAP_BACK_MS}ms ease-out`;
    copy.style.translate = '0 0';
    setTimeout(() => copy.remove(), SNAP_BACK_MS + 40);
  }

  function finish(event, cancelled) {
    if (!press || event.pointerId !== press.id) return;
    press = null;
    const dragging = Boolean(ghost);
    const target = dragging && !cancelled ? targetAt(event.clientX, event.clientY) : null;
    const outcome = dropOutcome({ dragging, target, cancelled });
    highlight(null);
    if (outcome === 'tap') return;
    // The browser still sends a click after a mouse drag; it must not count as a tap.
    clicksBlockedUntil = performance.now() + CLICK_AFTER_DRAG_MS;
    const copy = ghost;
    ghost = null;
    piece.classList.remove('drag-source');
    if (outcome === 'drop') {
      copy.remove();
      onDrop(target);
    } else snapBack(copy);
  }

  piece.addEventListener('pointerdown', (event) => {
    if (press || event.button > 0 || piece.disabled || !canDrag()) return;
    press = { id: event.pointerId, x: event.clientX, y: event.clientY };
    piece.setPointerCapture?.(event.pointerId);
    onPress?.();
  });
  piece.addEventListener('pointermove', (event) => {
    if (!press || event.pointerId !== press.id) return;
    if (!ghost) {
      if (!movedFarEnough(press, { x: event.clientX, y: event.clientY })) return;
      lift();
    }
    follow(event);
  });
  piece.addEventListener('pointerup', (event) => finish(event, false));
  piece.addEventListener('pointercancel', (event) => finish(event, true));
  piece.addEventListener('click', (event) => {
    if (performance.now() > clicksBlockedUntil) return;
    clicksBlockedUntil = 0;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, { capture: true });
}
