// The grown-up squirrel at its stand, built in code in the chunky, cute style of
// models.js, with the building blocks of modelKit.js. Faces +z.
// Returns a controller: { object, update(dt, time) }.
import { placeholderCritter } from '../modelKit.js';

// Not built yet: a round body in the squirrel's colour.
export function createSquirrel() {
  return placeholderCritter(0xc8642a);
}
