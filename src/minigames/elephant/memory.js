// One memory board of the elephant: cards lie face down, two are turned over per try.
// A try that finds no pair is a mistake only if the child could have known better
// (GLOSSARY.md, "Round"; settled with the user):
//   - the second card had been seen before, so the child knew it was not the partner, or
//   - the partner of the first card had been seen before, so the child knew where it was.
// A try counts at most one mistake. The board is completed when all pairs are found
// with at most MAX_MISTAKES mistakes.

export const MAX_MISTAKES = 3;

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

    result() {
      if (!this.finished) throw new Error('Board is not finished yet');
      return { completed: mistakes <= MAX_MISTAKES, mistakes, total: cards.length / 2 };
    },
  };
}
