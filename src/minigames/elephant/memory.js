// One memory board of the elephant: cards lie face down, two are turned over per try.
// A try that finds no pair is a mistake only if the child could have known better
// (GLOSSARY.md, "Round"; settled with the user):
//   - the second card had been seen before, so the child knew it was not the partner, or
//   - the partner of the first card had been seen before, so the child knew where it was.
// A try counts at most one mistake.
//
// A memory round is several boards played one after the other (see steps.js). Its
// mistakes are counted over the whole round, and it is completed when all boards are
// cleared with at most MAX_MISTAKES_PER_BOARD mistakes for each board it has: the user's
// "up to 3 mistakes still earn a star" was set for a round of one board, and a round of
// three small boards should not be stricter than one of a single board. A slip on one
// board can be made up for on the next.

export const MAX_MISTAKES_PER_BOARD = 3;

export const allowedMistakes = (boardCount) => MAX_MISTAKES_PER_BOARD * boardCount;

export function createMemoryBoard(cards) {
  const seen = new Set(); // ids of cards that were face up at least once
  const matched = new Set();
  let open = []; // ids of the cards face up in the current try (0, 1 or 2)
  let mistakes = 0;

  const card = (id) => cards[id];
  const partnerOf = (id) => cards.find((other) => other.id !== id && other.picture === card(id).picture).id;

  return {
    get mistakes() { return mistakes; },
    get open() { return [...open]; },
    get pairsFound() { return matched.size / 2; },
    get pairs() { return cards.length / 2; },
    get finished() { return matched.size === cards.length; },
    isMatched: (id) => matched.has(id),
    canTurn: (id) => open.length < 2 && !open.includes(id) && !matched.has(id) && Boolean(card(id)),

    // Turns a card face up. Returns what happened:
    //   'first'    first card of a try
    //   'pair'     second card, the partner of the first
    //   'noPair'   second card, not the partner; `mistake` tells whether it counts and
    //              `reason` why: 'seenCard' or 'seenPartner' (see above)
    // `cards` are the ids of the cards face up in this try.
    // Returns null when the card cannot be turned (already up, found, or two are up).
    turn(id) {
      if (!this.canTurn(id)) return null;
      open.push(id);
      if (open.length === 1) {
        seen.add(id);
        return { kind: 'first', mistake: false, cards: [id] };
      }
      const [first, second] = open;
      if (card(first).picture === card(second).picture) {
        matched.add(first);
        matched.add(second);
        seen.add(second);
        open = [];
        return { kind: 'pair', mistake: false, cards: [first, second] };
      }
      // `first` was added to `seen` when it was turned, so look at what was known before.
      const reason = seen.has(second) ? 'seenCard' : seen.has(partnerOf(first)) ? 'seenPartner' : null;
      seen.add(second);
      if (reason) mistakes++;
      return { kind: 'noPair', mistake: Boolean(reason), reason, cards: [first, second] };
    },

    // Turns the two cards of a try without a pair face down again.
    hide() {
      if (open.length === 2) open = [];
    },
  };
}

// A memory round: the boards of `decks` (one array of cards each), one after the other.
export function createMemoryRound(decks) {
  let index = 0;
  let board = createMemoryBoard(decks[0]);
  let earlierMistakes = 0; // on the boards already cleared
  const allowed = allowedMistakes(decks.length);
  const total = decks.reduce((sum, cards) => sum + cards.length / 2, 0);

  return {
    get board() { return board; },
    get index() { return index; },
    get boardCount() { return decks.length; },
    get cards() { return decks[index]; },
    get mistakes() { return earlierMistakes + board.mistakes; },
    get allowed() { return allowed; },
    // The current board is cleared and another one follows.
    get hasNextBoard() { return board.finished && index < decks.length - 1; },
    get finished() { return board.finished && index === decks.length - 1; },

    // Moves on to the next board once the current one is cleared.
    nextBoard() {
      if (!this.hasNextBoard) throw new Error('No next board yet');
      earlierMistakes += board.mistakes;
      index++;
      board = createMemoryBoard(decks[index]);
      return board;
    },

    result() {
      if (!this.finished) throw new Error('Round is not finished yet');
      const mistakes = this.mistakes;
      return { completed: mistakes <= allowed, mistakes, total };
    },
  };
}
