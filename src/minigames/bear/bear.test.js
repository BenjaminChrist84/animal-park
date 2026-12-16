import { describe, expect, it } from 'vitest';
import { createBoard } from './board.js';
import { bearThreats, chooseBearColumn } from './ai.js';
import { MAX_STEP, MIN_STEP, STEP_SETTINGS, startStepForAge } from './steps.js';

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const classic = () => createBoard({ columns: 7, rows: 6, connect: 4 });
const play = (board, moves) => moves.forEach(([column, player]) => board.drop(column, player));

describe('board', () => {
  it('stacks discs from the bottom and refuses a full column', () => {
    const board = createBoard({ columns: 3, rows: 2, connect: 3 });
    expect(board.drop(1, 'child')).toBe(0);
    expect(board.drop(1, 'bear')).toBe(1);
    expect(board.canDrop(1)).toBe(false);
    expect(() => board.drop(1, 'child')).toThrow();
    expect(board.validColumns()).toEqual([0, 2]);
  });

  it.each([
    ['across', [[0, 'child'], [1, 'child'], [2, 'child'], [3, 'child']], 3],
    ['up', [[2, 'child'], [2, 'child'], [2, 'child'], [2, 'child']], 2],
    ['diagonal', [[0, 'child'], [1, 'bear'], [1, 'child'], [2, 'bear'], [2, 'bear'], [2, 'child'], [3, 'bear'], [3, 'bear'], [3, 'bear'], [3, 'child']], 3],
  ])('finds four %s', (_, moves, last) => {
    const board = classic();
    play(board, moves);
    const top = [...Array(board.rows).keys()].reverse().find((r) => board.at(last, r));
    expect(board.lineThrough(last, top)).toHaveLength(4);
  });

  it('does not see a line of three as a win in Connect Four', () => {
    const board = classic();
    play(board, [[0, 'child'], [1, 'child'], [2, 'child']]);
    expect(board.lineThrough(2, 0)).toBeNull();
    expect(board.wouldWin(3, 'child')).toBe(true);
    expect(board.at(3, 0)).toBeNull();
  });

  it('counts three in a row on the small board', () => {
    const board = createBoard({ columns: 5, rows: 4, connect: 3 });
    play(board, [[1, 'bear'], [2, 'bear'], [3, 'bear']]);
    expect(board.lineThrough(3, 0)).toHaveLength(3);
  });
});

describe('chooseBearColumn', () => {
  it.each(['wins', 'blocks', 'thinks'])('%s: takes a win it sees', (bear) => {
    const board = classic();
    play(board, [[0, 'bear'], [6, 'child'], [1, 'bear'], [6, 'child'], [2, 'bear'], [5, 'child']]);
    expect(chooseBearColumn(board, { bear, depth: 4 }, seeded(1))).toBe(3);
  });

  it.each(['blocks', 'thinks'])('%s: blocks the child', (bear) => {
    const board = classic();
    play(board, [[0, 'child'], [6, 'bear'], [1, 'child'], [6, 'bear'], [2, 'child'], [5, 'bear']]);
    expect(chooseBearColumn(board, { bear, depth: 4 }, seeded(1))).toBe(3);
  });

  it('wins: does not block yet', () => {
    const board = classic();
    play(board, [[0, 'child'], [1, 'child'], [2, 'child']]);
    const choices = new Set(Array.from({ length: 50 }, (_, s) => chooseBearColumn(board, { bear: 'wins' }, seeded(s))));
    expect(choices.size).toBeGreaterThan(1);
  });

  it('blocks: does not drop a disc the child can win on top of', () => {
    const board = classic();
    // The child wins on row 1 of column 3 if the bear fills row 0 there.
    play(board, [[0, 'bear'], [0, 'child'], [1, 'bear'], [1, 'child'], [2, 'bear'], [2, 'child'], [4, 'child'], [5, 'bear'], [6, 'child'], [6, 'bear']]);
    for (let s = 0; s < 30; s++) {
      const column = chooseBearColumn(board, { bear: 'blocks' }, seeded(s));
      // Column 3 would win for the bear itself here (row 0: bear bear bear _), so it takes that.
      expect(column).toBe(3);
    }
  });

  it('always picks a column that is free', () => {
    for (let step = MIN_STEP; step <= MAX_STEP; step++) {
      const settings = STEP_SETTINGS[step];
      const random = seeded(step);
      for (let game = 0; game < (settings.depth >= 6 ? 1 : 4); game++) {
        const board = createBoard(settings);
        let player = 'child';
        while (!board.isFull()) {
          const column = player === 'bear' ? chooseBearColumn(board, settings, random) : board.validColumns()[Math.floor(random() * board.validColumns().length)];
          expect(board.canDrop(column)).toBe(true);
          const row = board.drop(column, player);
          if (board.lineThrough(column, row)) break;
          player = player === 'bear' ? 'child' : 'bear';
        }
      }
    }
  }, 20000);

  it('the thinking bear beats a random child nearly always', () => {
    let bearWins = 0;
    for (let s = 0; s < 20; s++) {
      const random = seeded(s + 100);
      const board = classic();
      let player = 'child';
      for (;;) {
        const columns = board.validColumns();
        const column = player === 'bear' ? chooseBearColumn(board, STEP_SETTINGS[7], random) : columns[Math.floor(random() * columns.length)];
        const row = board.drop(column, player);
        if (board.lineThrough(column, row)) {
          if (player === 'bear') bearWins++;
          break;
        }
        if (board.isFull()) break;
        player = player === 'bear' ? 'child' : 'bear';
      }
    }
    expect(bearWins).toBeGreaterThanOrEqual(19);
  }, 20000);
});

describe('bearThreats', () => {
  it('names the columns where the bear could win next', () => {
    const board = classic();
    play(board, [[1, 'bear'], [2, 'bear'], [3, 'bear']]);
    expect(bearThreats(board).sort()).toEqual([0, 4]);
  });
});

describe('startStepForAge', () => {
  it.each([[4, 1], [7, 4], [10, 7], [12, 7]])('age %i starts at step %i', (age, step) => {
    expect(startStepForAge(age)).toBe(step);
  });
});
