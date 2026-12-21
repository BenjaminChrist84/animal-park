import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { STAND_LAYOUT } from '../parkLayout.js';
import { createBear } from './bear.js';
import { createFox } from './fox.js';
import { createRabbit } from './rabbit.js';

// Seen from the island camera at the stand, the awning's edge hides everything
// above about this height (stand space) where the animal sits, ears included.
const AWNING_LINE = 1.92;

const BUILDERS = { fox: createFox, rabbit: createRabbit, bear: createBear };

describe('the fox, the rabbit and the bear at their stands', () => {
  for (const [id, build] of Object.entries(BUILDERS)) {
    it(`fits the ${id} with its ears between the counter and the awning`, () => {
      const animal = build();
      animal.update(0.016, 0);
      const box = new THREE.Box3().setFromObject(animal.object);
      const { animalHeight } = STAND_LAYOUT.find((stand) => stand.id === id);
      expect(box.min.y).toBeGreaterThan(-0.05);
      expect(animalHeight + box.max.y).toBeLessThan(AWNING_LINE);
      // Its head shows above the counter (top 0.98).
      expect(animalHeight + box.max.y).toBeGreaterThan(1.6);
    });

    it(`lets the ${id} move on its own clock and close its eyes in its sleep`, () => {
      const animal = build();
      expect(() => {
        for (let i = 0; i < 20; i++) animal.update(0.05);
        animal.setSleep(1);
        animal.update(0.05, 3);
      }).not.toThrow();
    });
  }
});
