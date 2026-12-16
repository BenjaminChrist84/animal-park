// The colours of the chameleon's mini-game and what belongs to them: shades, colours
// that are easy to mix up, how colours mix, the places the chameleon hides on
// and the things it finds or paints. Only ids live here; the names are in i18n
// (chameleon.color.*, chameleon.place.*, chameleon.thing.*), the drawings in src/ui/.

// shades[0] is the colour itself; the others are lighter or darker variants with the same name.
// Shades never lean towards a neighbouring colour: no light red (looks pink), no dark pink
// (looks red), no dark yellow or light orange (look like each other).
export const COLORS = {
  red: { shades: ['#e63946', '#c62a3a', '#d92b2b'] },
  blue: { shades: ['#3a86ff', '#2563c9', '#6ea6ff'] },
  yellow: { shades: ['#ffd23f', '#ffdb55', '#ffe27a'] },
  green: { shades: ['#4cb963', '#2f9147', '#7dd58c'] },
  orange: { shades: ['#ff8c1a', '#e8710a', '#f57c0c'] },
  purple: { shades: ['#9b5de5', '#7b3fc4', '#b98af0'] },
  pink: { shades: ['#ff7eb6', '#ff92c4', '#ffa6cc'] },
  brown: { shades: ['#9c6644', '#7a4b2e', '#b9825c'] },
  black: { shades: ['#2b2d42', '#16171f', '#45475e'] },
  white: { shades: ['#ffffff', '#f4f1ea', '#fbfbfb'] },
  grey: { shades: ['#9aa0a6', '#7b8187', '#b8bdc2'] },
};

export const BASIC_COLORS = ['red', 'blue', 'yellow', 'green'];
export const MORE_COLORS = [...BASIC_COLORS, 'orange', 'purple'];
export const MANY_COLORS = [...MORE_COLORS, 'pink', 'brown'];
export const ALL_COLORS = Object.keys(COLORS);

// Colours a child easily mixes up; used for the harder steps.
export const NEAR_COLORS = {
  red: ['orange', 'pink', 'brown'],
  blue: ['purple', 'grey', 'green'],
  yellow: ['orange', 'white', 'green'],
  green: ['yellow', 'blue', 'brown'],
  orange: ['red', 'yellow', 'brown'],
  purple: ['pink', 'blue', 'red'],
  pink: ['red', 'purple', 'white'],
  brown: ['orange', 'red', 'black'],
  black: ['grey', 'brown', 'blue'],
  white: ['grey', 'yellow', 'pink'],
  grey: ['white', 'black', 'blue'],
};

// Which two paints give which colour.
export const MIXES = {
  green: ['blue', 'yellow'],
  orange: ['red', 'yellow'],
  purple: ['red', 'blue'],
  pink: ['red', 'white'],
  grey: ['black', 'white'],
};

// The colour two paints make, or null when they make a muddy brown nobody names.
export function mixOf(a, b) {
  const pair = [a, b].sort().join('+');
  const found = Object.entries(MIXES).find(([, parts]) => [...parts].sort().join('+') === pair);
  return found ? found[0] : null;
}

// Places the chameleon hides on, by colour.
export const PLACES = {
  green: ['leaf', 'grass'],
  red: ['apple'],
  blue: ['sky', 'water'],
  yellow: ['lemon'],
  orange: ['orangeFruit'],
  purple: ['plum'],
  pink: ['blossom'],
  brown: ['trunk'],
  black: ['cave'],
  white: ['snow'],
  grey: ['stone'],
};

// Things to find in a scene and to paint in a picture.
export const THINGS = ['ball', 'balloon', 'house', 'flower', 'butterfly', 'kite', 'car', 'hat', 'fish', 'umbrella', 'star', 'heart', 'boat', 'cup'];
