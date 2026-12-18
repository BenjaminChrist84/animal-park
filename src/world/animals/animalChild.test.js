import { describe, expect, it } from 'vitest';
import { ANIMAL_CHILD_LOOKS, classifyBodyColor, repaintColor } from './animalChild.js';

const rgb = (hex) => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];

describe('repainting the girl body for an animal child', () => {
  it('tells skin, shirt, trousers, shoes and soles apart in the atlas colours', () => {
    for (const skin of [0xeeb993, 0xcc875f, 0xe4ab84, 0xe7af89, 0xe0a57e]) expect(classifyBodyColor(...rgb(skin))).toBe('skin');
    for (const shirt of [0xf2ce86, 0xdba458, 0xe8bc72, 0xefc87f, 0xdfab5f]) expect(classifyBodyColor(...rgb(shirt))).toBe('shirt');
    for (const trousers of [0x714bc5, 0x9065d9, 0xa072e3, 0x623ebb]) expect(classifyBodyColor(...rgb(trousers))).toBe('trousers');
    for (const shoes of [0x3d3d44, 0x41414a, 0x3a3a3f]) expect(classifyBodyColor(...rgb(shoes))).toBe('shoes');
    for (const soles of [0xcfcfe1, 0xeaeaf2]) expect(classifyBodyColor(...rgb(soles))).toBe('soles');
  });

  it('turns skin and trousers into fur and the shirt into the avatar shirt colour', () => {
    const fox = ANIMAL_CHILD_LOOKS.fox;
    expect(repaintColor(...rgb(0xeeb993), fox)).toEqual(rgb(fox.fur));
    expect(repaintColor(...rgb(0x9065d9), fox)).toEqual(rgb(fox.fur));
    expect(repaintColor(...rgb(0xf2ce86), fox)).toEqual(rgb(fox.shirt));
  });

  it('keeps darker shades of the model darker', () => {
    const cat = ANIMAL_CHILD_LOOKS.cat;
    const light = repaintColor(...rgb(0xeeb993), cat);
    const shaded = repaintColor(...rgb(0xcc875f), cat);
    expect(shaded[0]).toBeLessThan(light[0]);
  });
});
