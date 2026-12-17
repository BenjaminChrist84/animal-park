// Where the frame and the tray of pieces go on the screen: side by side on wide
// screens, the tray under the frame on narrow ones, as big as both fit.
// Plain numbers, so it can be tested without a browser.
import { TAB_SIZE } from './puzzle.js';

export const PICTURE_ASPECT = 3 / 4; // height / width
const MAX_BOARD = 760;
const MIN_BOARD = 160;

// The size of one piece in the tray (with its tabs) for a frame `boardWidth` wide.
export function pieceSize(boardWidth, cols, rows, scale) {
  const cellWidth = boardWidth / cols;
  const cellHeight = (boardWidth * PICTURE_ASPECT) / rows;
  const margin = TAB_SIZE * Math.min(cellWidth, cellHeight);
  return { width: (cellWidth + 2 * margin) * scale, height: (cellHeight + 2 * margin) * scale };
}

function trayHeight(trayWidth, count, piece, gap) {
  const perRow = Math.max(1, Math.floor((trayWidth + gap) / (piece.width + gap)));
  return Math.ceil(count / perRow) * (piece.height + gap) - gap;
}

// width, height: the room there is; count: pieces in the tray at the start.
// Returns { side, boardWidth, pieceWidth, pieceHeight }; `side` puts the tray beside the frame.
export function fitLayout({ width, height, cols, rows, count, gap = 14, scale = 0.82 }) {
  const fits = (boardWidth, side) => {
    const piece = pieceSize(boardWidth, cols, rows, scale);
    const boardHeight = boardWidth * PICTURE_ASPECT;
    if (!side) return boardWidth <= width && boardHeight + gap + trayHeight(width, count, piece, gap) <= height;
    const trayWidth = width - boardWidth - gap;
    return trayWidth >= piece.width * 2 + gap && boardHeight <= height && trayHeight(trayWidth, count, piece, gap) <= height;
  };
  const largest = (side) => {
    for (let boardWidth = Math.min(width, MAX_BOARD); boardWidth >= MIN_BOARD; boardWidth -= 2) {
      if (fits(boardWidth, side)) return boardWidth;
    }
    return 0;
  };
  const stacked = largest(false);
  const beside = largest(true);
  const side = beside > stacked;
  // If nothing fits, the frame stays small and the page scrolls a little.
  const boardWidth = Math.max(stacked, beside) || Math.min(width, MIN_BOARD);
  const piece = pieceSize(boardWidth, cols, rows, scale);
  return { side, boardWidth, pieceWidth: piece.width, pieceHeight: piece.height };
}
