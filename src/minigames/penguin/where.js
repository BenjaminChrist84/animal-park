// "Where is ...?": a small snowy scene with the penguin (later also a snowman or a
// tree) and things around it. The task names one place in words, for example
// "Tap the fish to the left of the penguin", and the child taps that thing.
// Left and right are always seen from the child, on the screen.
//
// The scene is a grid: one reference thing in the middle of a 3 x 3 grid, or two
// of them one above the other in a 3 x 5 grid (that fits phones held upright too). Every place word points to exactly one slot next to a
// reference: a cell around it, or in front of / behind it (layers of its own cell).
// A slot holds one thing at most, so the answer is always unique. The other things
// lie only on clear places too: straight above, below, left or right of a reference
// (or in front of / behind it, and on the diagonals, once the step asks for those),
// never on a free cell somewhere else, where a child could not say where it is.
import { settingsFor } from './steps.js';

export const REFS = ['penguin', 'snowman', 'tree'];
export const THINGS = ['fish', 'star', 'ball', 'snowflake'];

export const REF_EMOJI = { penguin: '🐧', snowman: '⛄', tree: '🌲' };
export const THING_EMOJI = { fish: '🐟', star: '⭐', ball: '⚽', snowflake: '❄️' };

// Where each place word lies from its reference: column and row offset (rows grow
// downwards, as on the screen), or a layer of the reference's own cell.
export const RELATION_OFFSETS = {
  above: { dx: 0, dy: -1 },
  below: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
  front: { dx: 0, dy: 0, layer: 'front' },
  behind: { dx: 0, dy: 0, layer: 'behind' },
  aboveLeft: { dx: -1, dy: -1 },
  aboveRight: { dx: 1, dy: -1 },
  belowLeft: { dx: -1, dy: 1 },
  belowRight: { dx: 1, dy: 1 },
};

const SIDES = ['above', 'below', 'left', 'right'];

const pick = (list, random) => list[Math.floor(random() * list.length)];

function shuffle(list, random) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const slotKey = ({ col, row, layer = null }) => `${col},${row},${layer ?? ''}`;

export function slotOf(ref, relation) {
  const { dx, dy, layer = null } = RELATION_OFFSETS[relation];
  return { col: ref.col + dx, row: ref.row + dy, layer };
}

// A task: { promptKey, params, scene: { cols, rows, refs, items }, answer }.
// refs: [{ kind, col, row }]; items: [{ id, thing, col, row, layer }], `answer` is an item id.
export function createWhereTask(step, random = Math.random) {
  const { relations, refs: refCount, mixed, items: itemCount } = settingsFor(step).where;
  const cols = 3;
  const rows = refCount === 1 ? 3 : 5;
  const refs = refCount === 1
    ? [{ kind: 'penguin', col: 1, row: 1 }]
    : shuffle(['penguin', pick(REFS.slice(1), random)], random).map((kind, i) => ({ kind, col: 1, row: 1 + i * 2 }));
  const isRefCell = (col, row) => refs.some((ref) => ref.col === col && ref.row === row);
  const inside = ({ col, row }) => col >= 0 && col < cols && row >= 0 && row < rows;

  const ref = pick(refs, random);
  const relation = pick(relations, random);
  // In front of / behind a reference mainly when that is what is asked: the one asked
  // for and the other one to tell it apart. Otherwise the references stay clear, unless
  // the step wants more things than there are clear places (one reference, step 4).
  const askedLayer = Boolean(RELATION_OFFSETS[relation].layer);
  const layersOpen = relations.includes('front');
  const thing = mixed ? pick(THINGS, random) : 'fish';
  const target = slotOf(ref, relation);

  // Places for the other things: first the other asked-for places around the same
  // reference (the ones to tell apart), then the other clear places around it and
  // around the other reference.
  const taken = new Set([slotKey(target)]);
  const candidates = [];
  const add = (slot, spare = false) => {
    if (!inside(slot) || taken.has(slotKey(slot))) return;
    if (!slot.layer && isRefCell(slot.col, slot.row)) return;
    const onAsked = slot.col === ref.col && slot.row === ref.row;
    if (slot.layer && !(layersOpen && onAsked && (askedLayer || spare))) return;
    taken.add(slotKey(slot));
    candidates.push(slot);
  };
  for (const other of shuffle(relations, random)) add(slotOf(ref, other));
  const near = candidates.length;
  const clear = [...new Set([...SIDES, ...relations])];
  for (const each of shuffle(clear, random)) add(slotOf(ref, each));
  for (const other of refs.filter((r) => r !== ref)) for (const each of shuffle(clear, random)) add(slotOf(other, each));
  if (candidates.length < itemCount - 1) for (const each of shuffle(['front', 'behind'], random)) add(slotOf(ref, each), true);

  // Mostly places near the asked reference, mixed with a few from elsewhere.
  const wanted = itemCount - 1;
  const nearCount = Math.min(near, Math.max(1, Math.ceil(wanted * 0.6)));
  const chosen = [...candidates.slice(0, nearCount), ...shuffle(candidates.slice(nearCount), random)].slice(0, wanted);

  // Things: one kind, or a mix with at least one of the asked kind among the others
  // and at least one other kind.
  const others = THINGS.filter((each) => each !== thing);
  const distractorThings = chosen.map((_, i) => {
    if (!mixed) return thing;
    if (i === 0) return thing;
    if (i === 1) return pick(others, random);
    return random() < 0.4 ? thing : pick(others, random);
  });
  const placed = shuffle(
    [{ thing, ...target, isTarget: true }, ...chosen.map((slot, i) => ({ thing: distractorThings[i], ...slot, isTarget: false }))],
    random,
  );
  const items = placed.map(({ isTarget, ...item }, id) => ({ id, ...item, layer: item.layer ?? null }));
  const answer = placed.findIndex((item) => item.isTarget);

  return {
    promptKey: `penguin.where.${relation}`,
    params: { thing, ref: ref.kind },
    relation,
    scene: { cols, rows, refs, items },
    answer,
  };
}

// The things that fit the task's words: the asked kind in the asked place.
export function matchingItems(task) {
  const ref = task.scene.refs.find((each) => each.kind === task.params.ref);
  const slot = slotOf(ref, task.relation);
  return task.scene.items.filter((item) => item.thing === task.params.thing && slotKey(item) === slotKey(slot));
}
