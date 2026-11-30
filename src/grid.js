// Immutable hexagonal grid stored as rows of colors (null = empty).
// Every row has COLS cells; a "shifted" row is offset right by one radius.
// `parity` flips each time a row is added on top, so bubbles keep their x position.
import { BUBBLE_RADIUS, COLS, ROW_HEIGHT } from './config.js';
import { pick } from './random.js';

export const cellKey = ({ row, col }) => `${row}:${col}`;

export function emptyRow() {
  return Array(COLS).fill(null);
}

export function randomRow(colors, rng) {
  return Array.from({ length: COLS }, () => pick(colors, rng));
}

export function createGrid(rows, parity = 0) {
  return { rows: rows.map((cells) => [...cells]), parity };
}

export function isShifted(grid, row) {
  return (row + grid.parity) % 2 === 1;
}

export function cellCenter(grid, row, col) {
  const offset = isShifted(grid, row) ? BUBBLE_RADIUS : 0;
  return {
    x: BUBBLE_RADIUS + col * 2 * BUBBLE_RADIUS + offset,
    y: BUBBLE_RADIUS + row * ROW_HEIGHT,
  };
}

export function getCell(grid, row, col) {
  return grid.rows[row]?.[col] ?? null;
}

function isInside(row, col) {
  return row >= 0 && col >= 0 && col < COLS;
}

// Rows below the last stored row are valid neighbors: a shot can land there.
export function neighbors(grid, row, col) {
  const first = isShifted(grid, row) ? col : col - 1;
  const candidates = [
    [row, col - 1],
    [row, col + 1],
    [row - 1, first],
    [row - 1, first + 1],
    [row + 1, first],
    [row + 1, first + 1],
  ];
  return candidates.filter(([r, c]) => isInside(r, c)).map(([r, c]) => ({ row: r, col: c }));
}

export function setCell(grid, row, col, color) {
  const rowCount = Math.max(grid.rows.length, row + 1);
  const rows = Array.from({ length: rowCount }, (_, r) => {
    const cells = grid.rows[r] ?? emptyRow();
    return r === row ? cells.map((value, c) => (c === col ? color : value)) : cells;
  });
  return { ...grid, rows };
}

function trimBottom(rows) {
  const lastFilled = rows.findLastIndex((cells) => cells.some((value) => value !== null));
  return rows.slice(0, lastFilled + 1);
}

export function removeCells(grid, cells) {
  const removed = new Set(cells.map(cellKey));
  const rows = grid.rows.map((rowCells, row) =>
    rowCells.map((value, col) => (removed.has(cellKey({ row, col })) ? null : value)),
  );
  return { ...grid, rows: trimBottom(rows) };
}

export function addTopRow(grid, cells) {
  return { rows: [[...cells], ...grid.rows], parity: 1 - grid.parity };
}

export function occupiedCells(grid) {
  return grid.rows.flatMap((rowCells, row) =>
    rowCells.flatMap((color, col) => (color === null ? [] : [{ row, col, color }])),
  );
}

export function colorsOnBoard(grid) {
  return [...new Set(occupiedCells(grid).map((cell) => cell.color))];
}

export function isEmpty(grid) {
  return occupiedCells(grid).length === 0;
}
