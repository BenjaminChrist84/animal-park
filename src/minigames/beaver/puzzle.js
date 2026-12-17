// The beaver's puzzles as plain state, without timers or DOM.
//
// A picture is cut into cols x rows pieces. Piece number i belongs on place
// number i (places are counted row by row from the top left). Neighbouring
// pieces interlock: where one has a tab, the other has a hole.
//
// The child taps a piece, then a place. The right place keeps the piece; a wrong
// place is one mistake, and the piece goes back. A round is a few pictures in a
// row (see steps.js); finishing them all completes the round and earns a star.
import { settingsFor, stepChange } from './steps.js';
import { PICTURES } from './pictures.js';

export function shuffle(list, random = Math.random) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// The outline of every piece: for each side 0 (flat, at the border of the picture),
// 1 (a tab sticking out) or -1 (a hole). Returns pieces[i] = { top, right, bottom, left }.
export function cutPieces(cols, rows, random = Math.random) {
  const side = () => (random() < 0.5 ? 1 : -1);
  // vertical[r][c]: the edge right of piece (r, c); horizontal[r][c]: the edge below it.
  const vertical = Array.from({ length: rows }, () => Array.from({ length: cols - 1 }, side));
  const horizontal = Array.from({ length: rows - 1 }, () => Array.from({ length: cols }, side));
  const pieces = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      pieces.push({
        top: r === 0 ? 0 : -horizontal[r - 1][c],
        right: c === cols - 1 ? 0 : vertical[r][c],
        bottom: r === rows - 1 ? 0 : horizontal[r][c],
        left: c === 0 ? 0 : -vertical[r][c - 1],
      });
    }
  }
  return pieces;
}

// The order of the pieces in the tray: shuffled, but never all in their own order.
export function trayOrder(count, random = Math.random) {
  const ids = Array.from({ length: count }, (_, i) => i);
  if (count < 2) return ids;
  let order = shuffle(ids, random);
  while (order.every((id, i) => id === i)) order = shuffle(ids, random);
  return order;
}

// `count` different pictures for a round.
export function drawPictures(count, random = Math.random) {
  return shuffle(PICTURES.map((picture) => picture.id), random).slice(0, count);
}

function createPuzzle({ picture, cols, rows, random }) {
  return {
    picture,
    cols,
    rows,
    edges: cutPieces(cols, rows, random),
    tray: trayOrder(cols * rows, random), // pieces not placed yet, in tray order
    placed: new Set(),
    wrongTries: new Map(), // piece -> wrong places tried
  };
}

// How often a piece may go to a wrong place before its right place lights up.
export const HELP_AFTER_TRIES = 2;

export function createPuzzleRound({ step, random = Math.random, pictures = null }) {
  const settings = settingsFor(step);
  const { cols, rows } = settings;
  const pictureIds = pictures ?? drawPictures(settings.puzzles, random);
  let index = 0;
  let puzzle = createPuzzle({ picture: pictureIds[0], cols, rows, random });
  let selected = null;
  let mistakes = 0;
  let started = false;
  let completed = false;

  return {
    get settings() { return settings; },
    get puzzle() { return puzzle; },
    get index() { return index; },
    get puzzleCount() { return pictureIds.length; },
    get pictures() { return pictureIds; },
    get selected() { return selected; },
    get mistakes() { return mistakes; },
    get started() { return started; },
    get completed() { return completed; },
    get puzzleDone() { return puzzle.placed.size === cols * rows; },

    // The place the selected piece lights up, once it went wrong often enough; else null.
    get helpPlace() {
      if (selected === null) return null;
      return (puzzle.wrongTries.get(selected) ?? 0) >= HELP_AFTER_TRIES ? selected : null;
    },

    // The child taps a piece in the tray. Returns 'selected', 'deselected' (tapped
    // again) or null (not in the tray).
    select(piece) {
      if (completed || !puzzle.tray.includes(piece)) return null;
      started = true;
      if (selected === piece) {
        selected = null;
        return 'deselected';
      }
      selected = piece;
      return 'selected';
    },

    // The child taps a place. Returns what happened:
    //   null          nothing (the place is taken, or the round is over)
    //   'noPiece'     no piece is chosen yet
    //   'wrong'       one mistake; the piece goes back into the tray
    //   'right'       the piece stays there
    //   'puzzleDone'  the last piece of this picture; nextPuzzle() starts the next one
    //   'roundDone'   the last piece of the last picture: the round is completed
    place(place) {
      if (completed || puzzle.placed.has(place) || place < 0 || place >= cols * rows) return null;
      if (selected === null) return 'noPiece';
      const piece = selected;
      selected = null;
      if (piece !== place) {
        mistakes += 1;
        puzzle.wrongTries.set(piece, (puzzle.wrongTries.get(piece) ?? 0) + 1);
        return 'wrong';
      }
      puzzle.placed.add(piece);
      puzzle.tray = puzzle.tray.filter((id) => id !== piece);
      if (puzzle.tray.length > 0) return 'right';
      if (index < pictureIds.length - 1) return 'puzzleDone';
      completed = true;
      return 'roundDone';
    },

    nextPuzzle() {
      if (!this.puzzleDone || index >= pictureIds.length - 1) return false;
      index += 1;
      selected = null;
      puzzle = createPuzzle({ picture: pictureIds[index], cols, rows, random });
      return true;
    },

    // The result for finishRound: a finished round always earns a star.
    result() {
      return {
        completed,
        mistakes,
        total: pictureIds.length * cols * rows,
        stepChange: stepChange({ completed, mistakes }),
        messageKey: completed ? (mistakes === 0 ? 'beaver.result.perfect' : 'beaver.result.done') : undefined,
      };
    },
  };
}

// How far a tab sticks out of a piece, as a share of the piece's shorter side.
export const TAB_SIZE = 0.22;
