// The grown-up penguin at its stand, built in code in the chunky, cute style of
// models.js, with the building blocks of modelKit.js. Faces +z.
// Returns a controller: { object, update(dt, time) }.
import { placeholderCritter } from '../modelKit.js';

// Not built yet: a round body in the penguin's colour.
export function createPenguin() {
  return placeholderCritter(0x2b3a55);
}
