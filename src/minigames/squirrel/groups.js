// The things of the squirrel's sorting games: emoji pictures in groups, and the sets
// of groups that may meet in one task. Groups of one set never share a thing that
// could belong to both, so every thing has exactly one right basket.
//
// The name of a group is the text `squirrel.group.<id>`; it must fit the sentence
// "Alle anderen sind {group}." ("Alla de andra är {group}."). `icon` is the picture on
// the basket; it is not among the group's things, so it does not give one away.

export const GROUPS = {
  // Broad groups: clearly different kinds of things.
  animals: { icon: '🐾', things: ['🐶', '🐱', '🐮', '🐷', '🐴', '🐑', '🐰', '🦁', '🐻', '🐸', '🐘', '🐵'] },
  fruit: { icon: '🍎', things: ['🍌', '🍐', '🍒', '🍓', '🍇', '🍋', '🍉', '🍑', '🍍'] },
  vehicles: { icon: '🚦', things: ['🚗', '🚌', '🚂', '🚲', '🚜', '✈️', '⛵', '🚀', '🚒', '🚁'] },
  clothes: { icon: '👕', things: ['👖', '👗', '🧦', '🧢', '👟', '🧤', '🧣', '🎩', '👢'] },
  toys: { icon: '🧸', things: ['⚽', '🎈', '🧩', '🪁', '🎲', '🏀', '🪀', '🛹'] },
  // Closer groups: kinds within one family (food, animals, vehicles).
  vegetables: { icon: '🥕', things: ['🌽', '🥦', '🥒', '🥔', '🧅', '🧄', '🥬'] },
  sweets: { icon: '🍭', things: ['🍦', '🍰', '🍬', '🍫', '🍩', '🍪', '🧁', '🎂'] },
  birds: { icon: '🐦', things: ['🦉', '🦜', '🐓', '🦅', '🕊️', '🐤', '🦢', '🦩'] },
  seaAnimals: { icon: '🌊', things: ['🐟', '🐳', '🐙', '🦀', '🐬', '🦈', '🐠', '🦑'] },
  bugs: { icon: '🐞', things: ['🐝', '🦋', '🐜', '🐛', '🐌', '🦗', '🕷️'] },
  furry: { icon: '🐻', things: ['🐶', '🐱', '🐭', '🐰', '🦁', '🦊', '🐯', '🐨', '🐼'] },
  wheels: { icon: '🚗', things: ['🚌', '🚲', '🚜', '🚒', '🚑', '🛵', '🚓', '🚕'] },
  boats: { icon: '⚓', things: ['⛵', '🚢', '🚤', '🛶', '⛴️', '🛥️'] },
  // Subtle groups: across families, by colour or by being hot or cold.
  red: { icon: '🔴', things: ['🍎', '🍓', '🚒', '❤️', '🍒', '🌹', '🍅', '🎈'] },
  yellow: { icon: '🟡', things: ['🍌', '🌻', '🍋', '🌽', '🐤', '⭐', '🧀', '🌼'] },
  green: { icon: '🟢', things: ['🥦', '🐸', '🥒', '🍀', '🌲', '🍏', '🐢', '🥬', '🌵'] },
  hot: { icon: '☀️', things: ['🔥', '☕', '🍲', '🌋', '🕯️', '🍵'] },
  cold: { icon: '❄️', things: ['⛄', '🍦', '🧊', '🏔️', '🥶', '🌨️'] },
};

// Sets of groups that may meet in one task, from clearly different to close.
export const LEVELS = ['broad', 'close', 'subtle'];
export const SETS = [
  { level: 'broad', groups: ['animals', 'fruit', 'vehicles', 'clothes', 'toys'] },
  { level: 'close', groups: ['fruit', 'vegetables', 'sweets'] },
  { level: 'close', groups: ['birds', 'seaAnimals', 'bugs', 'furry'] },
  { level: 'close', groups: ['wheels', 'boats'] },
  { level: 'subtle', groups: ['red', 'yellow', 'green'] },
  { level: 'subtle', groups: ['hot', 'cold'] },
];

// The things to put in order by size: pictures that look fine small and big.
export const SIZE_THINGS = ['🌰', '🍎', '🐻', '🌳', '🎈', '🍄', '⭐', '🐟', '🏠', '🧸', '🐢', '🌻', '🥕', '🚗', '🐘', '🎁'];

// Things in the order of their real size, from small to big, each clearly bigger
// than the one before. A task takes some of them, keeping their order.
export const REAL_SIZE_CHAINS = [
  ['🐜', '🐭', '🐱', '🐑', '🐄', '🐘', '🐳'],
  ['🐞', '🐸', '🐇', '🐕', '🐴', '🦒'],
  ['🌱', '🌷', '🌻', '🌳', '⛰️'],
  ['🛴', '🚲', '🚗', '🚌', '🚢'],
  ['🍒', '🍎', '🍍', '🍉'],
];

export const pick = (list, random = Math.random) => list[Math.floor(random() * list.length)];

export function shuffle(list, random = Math.random) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// The sets of the given levels with at least `count` groups.
export function setsFor(levels, count) {
  return SETS.filter((set) => levels.includes(set.level) && set.groups.length >= count);
}
