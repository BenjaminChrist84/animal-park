// Task generators of the elephant's memory mini-game, one per variant (see steps.js).
// A task carries picture ids only; the view draws them as emoji.
import { drawPictures, shuffle } from './pictures.js';
import { settingsFor } from './steps.js';

// The cards of a memory board: every picture twice, shuffled. `id` tells the cards apart.
export function createMemoryDeck(pairs, { sameKind = false, avoid = [], random = Math.random } = {}) {
  const pictures = drawPictures(pairs, { sameKind, avoid, random });
  return shuffle([...pictures, ...pictures], random).map((picture, id) => ({ id, picture }));
}

// The boards of a memory round, one deck per board. A board does not reuse the
// pictures of the board before it, so old places do not get in the way.
export function createMemoryDecks(step, random = Math.random) {
  const { boards, sameKind } = settingsFor(step);
  const decks = [];
  for (const pairs of boards) {
    const avoid = decks.at(-1)?.map((card) => card.picture) ?? [];
    decks.push(createMemoryDeck(pairs, { sameKind, avoid, random }));
  }
  return decks;
}

// "What is missing?": the child looks at `shown`; then one picture (`answer`) disappears.
// `after` is what comes back: the others in their places with a gap (null) where the
// missing one was, or, on steps with `shuffle`, in new places without a gap.
// `options` are the pictures to choose from: the missing one and pictures not shown.
// `promptKey`, `params` and `answer` let a round avoid asking the same task twice.
export function createMissingTask(step, random = Math.random) {
  const settings = settingsFor(step);
  const pictures = drawPictures(settings.show + settings.options - 1, { sameKind: settings.sameKind, random });
  const shown = pictures.slice(0, settings.show);
  const others = pictures.slice(settings.show);
  const gap = Math.floor(random() * shown.length);
  const answer = shown[gap];
  const rest = shown.filter((_, i) => i !== gap);
  const after = settings.shuffle ? shuffle(rest, random) : shown.map((id, i) => (i === gap ? null : id));
  return {
    variant: 'missing',
    promptKey: 'elephant.task.missing',
    params: {},
    shown,
    after,
    options: shuffle([answer, ...others], random),
    answer,
    lookMs: settings.lookMsPerPicture * settings.show,
  };
}
