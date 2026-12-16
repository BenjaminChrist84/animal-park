// How the bear chooses its column (see steps.js):
//   playful  mostly random, takes a win only now and then
//   wins     takes a win when it sees one, otherwise random near the middle
//   blocks   also blocks the child's win, and avoids giving the child a win
//   thinks   looks `depth` discs ahead (minimax with alpha-beta)
import { other } from './board.js';

function pick(random, items) {
  return items[Math.floor(random() * items.length)];
}

// Columns near the middle a little more often: that is how people play too.
function nearMiddle(board, columns, random) {
  const middle = (board.columns - 1) / 2;
  const weighted = columns.flatMap((c) => Array(Math.max(1, board.columns - Math.round(Math.abs(c - middle) * 2))).fill(c));
  return pick(random, weighted);
}

const winningColumns = (board, player) => board.validColumns().filter((c) => board.wouldWin(c, player));

// Columns after which the child cannot win straight away.
function safeColumns(board) {
  return board.validColumns().filter((c) => {
    board.drop(c, 'bear');
    const givesWin = winningColumns(board, 'child').length > 0;
    board.undo(c);
    return !givesWin;
  });
}

function score(board) {
  let total = 0;
  for (const [child, bear] of board.windowCounts()) {
    if (bear > 0 && child > 0) continue;
    if (bear) total += bear === board.connect - 1 ? 5 : bear === board.connect - 2 ? 2 : 0;
    if (child) total -= child === board.connect - 1 ? 6 : child === board.connect - 2 ? 2 : 0;
  }
  const middle = Math.floor(board.columns / 2);
  for (let r = 0; r < board.rows; r++) if (board.at(middle, r) === 'bear') total += 2;
  return total;
}

const WIN = 1e6;

function minimax(board, depth, alpha, beta, player, lastMove) {
  if (lastMove && board.lineThrough(lastMove.column, lastMove.row)) {
    // The previous player has just won; earlier wins weigh more.
    return other(player) === 'bear' ? WIN + depth : -WIN - depth;
  }
  if (depth === 0 || board.isFull()) return score(board);

  const columns = board.validColumns();
  let best = player === 'bear' ? -Infinity : Infinity;
  for (const column of columns) {
    const row = board.drop(column, player);
    const value = minimax(board, depth - 1, alpha, beta, other(player), { column, row });
    board.undo(column);
    if (player === 'bear') {
      best = Math.max(best, value);
      alpha = Math.max(alpha, value);
    } else {
      best = Math.min(best, value);
      beta = Math.min(beta, value);
    }
    if (alpha >= beta) break;
  }
  return best;
}

export function chooseBearColumn(board, { bear, depth = 2 }, random = Math.random) {
  const columns = board.validColumns();
  const wins = winningColumns(board, 'bear');

  if (bear === 'playful') {
    if (wins.length && random() < 0.4) return wins[0];
    return pick(random, columns);
  }
  if (wins.length) return wins[0];
  if (bear === 'wins') return nearMiddle(board, columns, random);

  const blocks = winningColumns(board, 'child');
  if (blocks.length) return blocks[0];
  const safe = safeColumns(board);
  const candidates = safe.length ? safe : columns;
  if (bear === 'blocks') return nearMiddle(board, candidates, random);

  // thinks: the best value; among equals, a random one near the middle.
  let bestValue = -Infinity;
  let best = [];
  for (const column of candidates) {
    const row = board.drop(column, 'bear');
    const value = minimax(board, depth - 1, -Infinity, Infinity, 'child', { column, row });
    board.undo(column);
    if (value > bestValue) {
      bestValue = value;
      best = [column];
    } else if (value === bestValue) {
      best.push(column);
    }
  }
  return nearMiddle(board, best, random);
}

// The columns where the bear would win with its next disc (for the warning hint).
export const bearThreats = (board) => winningColumns(board, 'bear');
