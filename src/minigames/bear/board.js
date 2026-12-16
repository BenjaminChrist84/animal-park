// A Connect Four board: discs drop into columns and stack from the bottom.
// Row 0 is the bottom row. Players are 'child' and 'bear'; empty cells are null.

export const PLAYERS = ['child', 'bear'];
export const other = (player) => (player === 'child' ? 'bear' : 'child');

const LINES = [[1, 0], [0, 1], [1, 1], [1, -1]];

export function createBoard({ columns, rows, connect }) {
  const cells = Array.from({ length: columns }, () => Array(rows).fill(null));
  const heights = Array(columns).fill(0);

  // Every window of `connect` cells in a line, worked out once: the bear judges positions by them.
  const windowCells = [];
  for (const [dc, dr] of LINES) {
    for (let c = 0; c < columns; c++) {
      for (let r = 0; r < rows; r++) {
        const endC = c + dc * (connect - 1);
        const endR = r + dr * (connect - 1);
        if (endC < 0 || endC >= columns || endR < 0 || endR >= rows) continue;
        windowCells.push(Array.from({ length: connect }, (_, i) => [c + dc * i, r + dr * i]));
      }
    }
  }

  const board = {
    columns,
    rows,
    connect,
    at: (column, row) => cells[column]?.[row] ?? null,
    canDrop: (column) => column >= 0 && column < columns && heights[column] < rows,
    validColumns: () => heights.flatMap((h, c) => (h < rows ? [c] : [])),
    isFull: () => heights.every((h) => h === rows),

    // Puts a disc in and returns the row it lands in.
    drop(column, player) {
      if (!board.canDrop(column)) throw new Error(`Column ${column} is full`);
      const row = heights[column]++;
      cells[column][row] = player;
      return row;
    },

    // Takes the top disc out again (used by the bear to think ahead).
    undo(column) {
      cells[column][--heights[column]] = null;
    },

    // The cells of a line of `connect` through (column, row), or null.
    lineThrough(column, row) {
      const player = board.at(column, row);
      if (!player) return null;
      for (const [dc, dr] of LINES) {
        const line = [[column, row]];
        for (const sign of [1, -1]) {
          let c = column + dc * sign;
          let r = row + dr * sign;
          while (board.at(c, r) === player) {
            line.push([c, r]);
            c += dc * sign;
            r += dr * sign;
          }
        }
        if (line.length >= connect) return line;
      }
      return null;
    },

    // True if dropping in `column` would make `player` win.
    wouldWin(column, player) {
      if (!board.canDrop(column)) return false;
      const row = board.drop(column, player);
      const wins = board.lineThrough(column, row) !== null;
      board.undo(column);
      return wins;
    },

    // Counts the discs of each player in every window: [[child, bear], ...].
    windowCounts() {
      return windowCells.map((window) => {
        let child = 0;
        let bear = 0;
        for (const [c, r] of window) {
          const value = cells[c][r];
          if (value === 'child') child++;
          else if (value === 'bear') bear++;
        }
        return [child, bear];
      });
    },
  };
  return board;
}
