// The grown-up dog at its stand, built in code in the chunky, cute style of
// models.js, with the building blocks of modelKit.js. Faces +z.
// Returns a controller: { object, update(dt, time) }.
import { placeholderCritter } from '../modelKit.js';

// Not built yet: a round body in the dog's colour.
export function createDog() {
  return placeholderCritter(0xd9a25c);
}
