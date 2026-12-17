import { describe, expect, it } from 'vitest';
import { MAX_STEP, MIN_STEP, STEP_SETTINGS, pieceCount, settingsFor, startStepForAge, stepChange } from './steps.js';
import { HELP_AFTER_TRIES, createPuzzleRound, cutPieces, drawPictures, trayOrder } from './puzzle.js';
import { FIELD, PICTURES, pictureById } from './pictures.js';
import { fitLayout } from './layout.js';
import { applyRoundResult } from '../progress.js';
import { game } from './index.js';
import de from '../../i18n/de.json';
import sv from '../../i18n/sv.json';

const STEPS = Array.from({ length: MAX_STEP - MIN_STEP + 1 }, (_, i) => i + MIN_STEP);

function seeded(seed = 1) {
  let a = seed;
  return () => {
    a = (a * 16807) % 2147483647;
    return a / 2147483647;
  };
}

function memoryStore() {
  const steps = new Map();
  const stars = new Map();
  return {
    getStep: (p, a) => steps.get(`${p}/${a}`),
    setStep: (p, a, s) => steps.set(`${p}/${a}`, s),
    getStars: (p, a) => stars.get(`${p}/${a}`) ?? 0,
    addStar: (p, a) => {
      stars.set(`${p}/${a}`, (stars.get(`${p}/${a}`) ?? 0) + 1);
      return stars.get(`${p}/${a}`);
    },
  };
}

// Puts every piece of the current picture on its place; returns the last outcome.
function solvePuzzle(round) {
  let outcome;
  for (const piece of [...round.puzzle.tray]) {
    round.select(piece);
    outcome = round.place(piece);
  }
  return outcome;
}

function solveRound(round) {
  while (solvePuzzle(round) === 'puzzleDone') round.nextPuzzle();
}

describe('beaver difficulty steps', () => {
  it('cuts the pictures into 4, 6, 9, 12 and 16 pieces, then 16, 20 and 24 without a preview', () => {
    expect(STEPS.map(pieceCount)).toEqual([4, 6, 9, 12, 16, 16, 20, 24]);
    expect(STEPS.map((step) => settingsFor(step).preview > 0)).toEqual([true, true, true, true, true, false, false, false]);
  });

  it('shows the preview fainter as the steps go up', () => {
    for (let i = 1; i < STEPS.length; i++) expect(settingsFor(STEPS[i]).preview).toBeLessThanOrEqual(settingsFor(STEPS[i - 1]).preview);
  });

  it('plays about the same number of pieces per round: more pictures when they are small', () => {
    expect(STEPS.map((step) => settingsFor(step).puzzles)).toEqual([3, 3, 2, 2, 1, 1, 1, 1]);
    for (const step of STEPS) {
      const pieces = pieceCount(step) * settingsFor(step).puzzles;
      expect(pieces).toBeGreaterThanOrEqual(12);
      expect(pieces).toBeLessThanOrEqual(24);
    }
  });

  it('keeps the pieces close to square', () => {
    for (const { cols, rows } of Object.values(STEP_SETTINGS)) {
      const ratio = (FIELD.width / cols) / (FIELD.height / rows);
      expect(ratio).toBeGreaterThan(0.6);
      expect(ratio).toBeLessThan(1.6);
    }
  });

  it('starts 4-year-olds with 4 pieces and adds a step per year', () => {
    expect([4, 5, 6, 7, 8, 9, 10].map(startStepForAge)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(startStepForAge(2)).toBe(1);
    expect(startStepForAge(14)).toBe(7);
  });

  it('goes up with at most one mistake, stays with more, and goes down when stopped', () => {
    expect(stepChange({ completed: true, mistakes: 0 })).toBe(1);
    expect(stepChange({ completed: true, mistakes: 1 })).toBe(1);
    expect(stepChange({ completed: true, mistakes: 2 })).toBe(0);
    expect(stepChange({ completed: false, mistakes: 0 })).toBe(-1);
  });

  it('is what the registry needs', () => {
    expect(game).toMatchObject({ maxStep: MAX_STEP });
    expect(typeof game.start).toBe('function');
    expect(game.startStepForAge(6)).toBe(3);
  });
});

describe('beaver pieces', () => {
  it('cuts neighbours so that a tab always meets a hole, with flat outer edges', () => {
    for (const [cols, rows] of [[2, 2], [3, 2], [4, 3], [6, 4]]) {
      const pieces = cutPieces(cols, rows, seeded(cols * rows));
      expect(pieces).toHaveLength(cols * rows);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const piece = pieces[r * cols + c];
          expect(piece.top === 0).toBe(r === 0);
          expect(piece.bottom === 0).toBe(r === rows - 1);
          expect(piece.left === 0).toBe(c === 0);
          expect(piece.right === 0).toBe(c === cols - 1);
          if (c < cols - 1) expect(piece.right).toBe(-pieces[r * cols + c + 1].left);
          if (r < rows - 1) expect(piece.bottom).toBe(-pieces[(r + 1) * cols + c].top);
        }
      }
    }
  });

  it('never puts the tray in the finished order', () => {
    for (let seed = 1; seed < 40; seed++) {
      const order = trayOrder(4, seeded(seed));
      expect([...order].sort()).toEqual([0, 1, 2, 3]);
      expect(order).not.toEqual([0, 1, 2, 3]);
    }
  });
});

describe('beaver pictures', () => {
  it('has enough different pictures for a round, each with a name in both languages', () => {
    expect(new Set(PICTURES.map((p) => p.id)).size).toBe(PICTURES.length);
    expect(PICTURES.length).toBeGreaterThanOrEqual(Math.max(...STEPS.map((s) => settingsFor(s).puzzles)) * 2);
    for (const picture of PICTURES) {
      expect(de[picture.nameKey], picture.id).toBeTruthy();
      expect(sv[picture.nameKey], picture.id).toBeTruthy();
    }
  });

  it('shows something of its own on every piece, even of the biggest puzzle', () => {
    for (const picture of PICTURES) {
      for (const { cols, rows } of Object.values(STEP_SETTINGS)) {
        const cellWidth = FIELD.width / cols;
        const cellHeight = FIELD.height / rows;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const inside = picture.items.some(([, x, y]) => x >= c * cellWidth && x < (c + 1) * cellWidth && y >= r * cellHeight && y < (r + 1) * cellHeight);
            expect(inside, `${picture.id} ${cols}x${rows} piece ${r},${c}`).toBe(true);
          }
        }
      }
    }
  });

  it('keeps everything inside the picture', () => {
    for (const picture of PICTURES) {
      for (const [, x, y, size] of picture.items) {
        expect(x - size / 2).toBeGreaterThanOrEqual(0);
        expect(x + size / 2).toBeLessThanOrEqual(FIELD.width);
        expect(y - size / 2).toBeGreaterThanOrEqual(0);
        expect(y + size / 2).toBeLessThanOrEqual(FIELD.height);
      }
    }
  });

  it('draws different pictures for one round', () => {
    const ids = drawPictures(3, seeded(5));
    expect(new Set(ids).size).toBe(3);
    for (const id of ids) expect(pictureById(id)).toBeTruthy();
  });
});

describe('beaver puzzle round', () => {
  it('keeps a piece on its right place and finishes a picture with the last one', () => {
    const round = createPuzzleRound({ step: 1, random: seeded(2), pictures: ['farm', 'sea', 'pond'] });
    expect(round.puzzleCount).toBe(3);
    expect(round.puzzle.tray).toHaveLength(4);
    const [first] = round.puzzle.tray;
    expect(round.select(first)).toBe('selected');
    expect(round.place(first)).toBe('right');
    expect(round.puzzle.placed.has(first)).toBe(true);
    expect(round.puzzle.tray).not.toContain(first);
    expect(round.select(first)).toBe(null);
    expect(solvePuzzle(round)).toBe('puzzleDone');
    expect(round.puzzleDone).toBe(true);
    expect(round.nextPuzzle()).toBe(true);
    expect(round.index).toBe(1);
    expect(round.puzzle.picture).toBe('sea');
    expect(round.puzzle.tray).toHaveLength(4);
    expect(solvePuzzle(round)).toBe('puzzleDone');
    round.nextPuzzle();
    expect(solvePuzzle(round)).toBe('roundDone');
    expect(round.completed).toBe(true);
    expect(round.nextPuzzle()).toBe(false);
    expect(round.result()).toMatchObject({ completed: true, mistakes: 0, total: 12, stepChange: 1, messageKey: 'beaver.result.perfect' });
  });

  it('counts a wrong place as one mistake and sends the piece back', () => {
    const round = createPuzzleRound({ step: 2, random: seeded(4) });
    const piece = round.puzzle.tray[0];
    const wrong = (piece + 1) % 6;
    round.select(piece);
    expect(round.place(wrong)).toBe('wrong');
    expect(round.mistakes).toBe(1);
    expect(round.selected).toBe(null);
    expect(round.puzzle.tray).toContain(piece);
    expect(round.puzzle.placed.size).toBe(0);
  });

  it('asks for a piece first when a place is tapped with none chosen, without a mistake', () => {
    const round = createPuzzleRound({ step: 1, random: seeded(6) });
    expect(round.place(0)).toBe('noPiece');
    expect(round.mistakes).toBe(0);
  });

  it('ignores places that are taken and lets the child put a chosen piece down again', () => {
    const round = createPuzzleRound({ step: 1, random: seeded(8) });
    const [a, b] = round.puzzle.tray;
    round.select(a);
    round.place(a);
    round.select(b);
    expect(round.place(a)).toBe(null);
    expect(round.selected).toBe(b);
    expect(round.select(b)).toBe('deselected');
    expect(round.selected).toBe(null);
  });

  it('lights up the right place after a piece went wrong twice', () => {
    const round = createPuzzleRound({ step: 3, random: seeded(10) });
    const piece = round.puzzle.tray[0];
    const wrong = (piece + 1) % 9;
    for (let i = 0; i < HELP_AFTER_TRIES; i++) {
      round.select(piece);
      expect(round.helpPlace).toBe(null);
      round.place(wrong);
    }
    round.select(piece);
    expect(round.helpPlace).toBe(piece);
  });

  it('completes with mistakes too: a star, and the step stays with more than one mistake', () => {
    const round = createPuzzleRound({ step: 5, random: seeded(12) });
    const piece = round.puzzle.tray[0];
    for (let i = 0; i < 2; i++) {
      round.select(piece);
      round.place((piece + 1) % 16);
    }
    solveRound(round);
    expect(round.result()).toMatchObject({ completed: true, mistakes: 2, stepChange: 0, messageKey: 'beaver.result.done' });
  });

  it('has not started before the first tap, and stopping goes down a step', () => {
    const round = createPuzzleRound({ step: 1 });
    expect(round.started).toBe(false);
    round.select(round.puzzle.tray[0]);
    expect(round.started).toBe(true);
    expect(round.result()).toMatchObject({ completed: false, stepChange: -1 });
  });

  it('gives a star for a finished round and moves the step by the beaver rule', () => {
    const store = memoryStore();
    const startStep = startStepForAge(7);
    const round = createPuzzleRound({ step: startStep, random: seeded(14) });
    solveRound(round);
    const outcome = applyRoundResult(store, { profileId: 'p', animal: 'beaver', result: round.result(), startStep, maxStep: MAX_STEP });
    expect(outcome).toMatchObject({ starEarned: true, stars: 1, previousStep: 4, step: 5 });
  });
});

describe('beaver layout', () => {
  it('puts the tray beside the frame on wide screens and below it on phones', () => {
    const wide = fitLayout({ width: 1000, height: 560, cols: 4, rows: 3, count: 12 });
    expect(wide.side).toBe(true);
    const phone = fitLayout({ width: 360, height: 620, cols: 4, rows: 3, count: 12 });
    expect(phone.side).toBe(false);
    expect(phone.boardWidth).toBeLessThanOrEqual(360);
  });

  it('fits the frame and the whole tray into the room there is', () => {
    for (const step of STEPS) {
      const { cols, rows } = settingsFor(step);
      for (const [width, height] of [[360, 620], [1000, 560], [1280, 640]]) {
        const layout = fitLayout({ width, height, cols, rows, count: cols * rows });
        expect(layout.boardWidth, `step ${step} ${width}x${height}`).toBeGreaterThanOrEqual(220);
        expect(layout.boardWidth * 0.75).toBeLessThanOrEqual(height);
      }
    }
  });
});
