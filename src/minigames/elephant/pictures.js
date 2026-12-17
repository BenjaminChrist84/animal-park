// The pictures of the elephant's games: emoji borrowed from the owl's words, sorted
// into kinds. On higher steps a round uses only one kind, so the pictures look more alike.
import { PICTURES } from '../owl/pictures.js';

export const KINDS = {
  animals: ['dog', 'cat', 'mouse', 'cow', 'pig', 'horse', 'sheep', 'chicken', 'duck', 'fish', 'owl', 'fox', 'bear', 'lion', 'tiger', 'monkey', 'frog', 'snail', 'rabbit', 'turtle', 'whale', 'penguin', 'butterfly', 'crab'],
  food: ['apple', 'banana', 'pear', 'cherry', 'strawberry', 'grapes', 'lemon', 'carrot', 'corn', 'tomato', 'egg', 'bread', 'cheese', 'milk', 'cake', 'iceCream', 'pizza', 'mushroom'],
  things: ['sun', 'moon', 'star', 'rainbow', 'tree', 'flower', 'house', 'car', 'bus', 'train', 'boat', 'plane', 'bike', 'rocket', 'ball', 'teddy', 'balloon', 'book', 'key', 'clock', 'umbrella', 'hat', 'shoe', 'crown', 'drum', 'guitar', 'gift', 'snowman'],
};

export const ALL_PICTURES = Object.values(KINDS).flat();

export const emojiOf = (id) => PICTURES[id];

export const pick = (list, random = Math.random) => list[Math.floor(random() * list.length)];

export function shuffle(list, random = Math.random) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// `count` different pictures: of one random kind, or of all kinds mixed. Pictures in
// `avoid` are left out as long as enough others remain.
export function drawPictures(count, { sameKind = false, avoid = [], random = Math.random } = {}) {
  const pool = sameKind ? KINDS[pick(Object.keys(KINDS), random)] : ALL_PICTURES;
  const fresh = pool.filter((id) => !avoid.includes(id));
  return shuffle(fresh.length >= count ? fresh : pool, random).slice(0, count);
}

export const kindOf = (id) => Object.keys(KINDS).find((kind) => KINDS[kind].includes(id));
