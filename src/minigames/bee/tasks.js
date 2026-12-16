// One task of the bee's mini-game for a variant and a difficulty step, and the rules for
// laying pieces into slots (honeycomb boards and pictures).
import { settingsFor } from './steps.js';
import { createHoneycombTask } from './honeycomb.js';
import { createPatternTask } from './patterns.js';
import { createBuildTask, fitsSlot } from './pictures.js';

const GENERATORS = { honeycomb: createHoneycombTask, pattern: createPatternTask, build: createBuildTask };

export function createBeeTask(variant, step, random = Math.random) {
  return GENERATORS[variant](settingsFor(step), random);
}

// Tracks which piece lies in which slot. A piece goes only into an empty slot it fits.
export function createPlacement(task) {
  const filled = new Map(); // slot index -> piece id
  const pieceById = new Map(task.pieces.map((piece) => [piece.id, piece]));
  const placed = () => new Set(filled.values());

  return {
    get done() {
      return filled.size === task.slots.length;
    },
    isPlaced: (id) => placed().has(id),
    isFilled: (index) => filled.has(index),
    freePieces: () => task.pieces.filter((piece) => !placed().has(piece.id)),
    emptySlots: () => task.slots.map((_, i) => i).filter((i) => !filled.has(i)),

    // 'placed', or 'wrong' when the piece does not fit; a filled slot or a used piece is 'busy'.
    place(id, index) {
      const piece = pieceById.get(id);
      const slot = task.slots[index];
      if (!piece || !slot || filled.has(index) || placed().has(id)) return 'busy';
      if (!fitsSlot(piece, slot)) return 'wrong';
      filled.set(index, id);
      return 'placed';
    },
  };
}
