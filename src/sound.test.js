import { describe, expect, it } from 'vitest';
import { createSound } from './sound.js';

function memoryStorage() {
  const data = new Map();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
}

describe('sound', () => {
  it('stores the mute switch per device and tells listeners such as the music', () => {
    const storage = memoryStorage();
    const sound = createSound(storage);
    const heard = [];
    const unsubscribe = sound.onMutedChange((muted) => heard.push(muted));
    expect(sound.muted).toBe(false);
    sound.toggleMuted();
    expect(heard).toEqual([true]);
    expect(createSound(storage).muted).toBe(true);
    unsubscribe();
    sound.toggleMuted();
    expect(heard).toEqual([true]);
  });
});
