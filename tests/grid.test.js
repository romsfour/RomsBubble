import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BUBBLE_RADIUS as R, COLS, ROW_HEIGHT } from '../src/config.js';
import {
  addTopRow,
  cellCenter,
  colorsOnBoard,
  createGrid,
  emptyRow,
  getCell,
  isEmpty,
  isShifted,
  neighbors,
  occupiedCells,
  randomRow,
  removeCells,
  setCell,
} from '../src/grid.js';

const row = (...colors) => [...colors, ...Array(COLS - colors.length).fill(null)];
const sortCells = (cells) =>
  [...cells].sort((a, b) => a.row - b.row || a.col - b.col).map(({ row: r, col: c }) => ({ row: r, col: c }));

test('rows alternate between straight and shifted, following the parity', () => {
  const even = createGrid([], 0);
  const odd = createGrid([], 1);
  assert.deepEqual([0, 1, 2].map((r) => isShifted(even, r)), [false, true, false]);
  assert.deepEqual([0, 1, 2].map((r) => isShifted(odd, r)), [true, false, true]);
});

test('cellCenter places straight and shifted rows', () => {
  const grid = createGrid([], 0);
  assert.deepEqual(cellCenter(grid, 0, 0), { x: R, y: R });
  assert.deepEqual(cellCenter(grid, 0, 2), { x: R + 4 * R, y: R });
  assert.deepEqual(cellCenter(grid, 1, 0), { x: 2 * R, y: R + ROW_HEIGHT });
});

test('neighbors of a straight-row cell use the columns to the left below and above', () => {
  const grid = createGrid([], 0);
  assert.deepEqual(sortCells(neighbors(grid, 2, 3)), [
    { row: 1, col: 2 },
    { row: 1, col: 3 },
    { row: 2, col: 2 },
    { row: 2, col: 4 },
    { row: 3, col: 2 },
    { row: 3, col: 3 },
  ]);
});

test('neighbors of a shifted-row cell use the columns to the right below and above', () => {
  const grid = createGrid([], 0);
  assert.deepEqual(sortCells(neighbors(grid, 1, 3)), [
    { row: 0, col: 3 },
    { row: 0, col: 4 },
    { row: 1, col: 2 },
    { row: 1, col: 4 },
    { row: 2, col: 3 },
    { row: 2, col: 4 },
  ]);
});

test('neighbors never leave the board on the sides or above the ceiling', () => {
  const grid = createGrid([], 0);
  assert.deepEqual(sortCells(neighbors(grid, 0, 0)), [
    { row: 0, col: 1 },
    { row: 1, col: 0 },
  ]);
  assert.ok(neighbors(createGrid([], 0), 1, COLS - 1).every((cell) => cell.col < COLS));
});

test('setCell returns a new grid, grows it when needed, and leaves the original untouched', () => {
  const grid = createGrid([row('red')], 0);
  const next = setCell(grid, 2, 1, 'blue');
  assert.equal(getCell(next, 2, 1), 'blue');
  assert.equal(next.rows.length, 3);
  assert.equal(getCell(next, 0, 0), 'red');
  assert.equal(grid.rows.length, 1);
  assert.equal(getCell(grid, 2, 1), null);
});

test('getCell returns null outside the stored rows', () => {
  const grid = createGrid([row('red')], 0);
  assert.equal(getCell(grid, 5, 0), null);
  assert.equal(getCell(grid, 0, -1), null);
});

test('removeCells empties the cells and trims empty rows at the bottom', () => {
  const grid = createGrid([row('red', 'blue'), row('green')], 0);
  const next = removeCells(grid, [{ row: 1, col: 0 }, { row: 0, col: 1 }]);
  assert.deepEqual(next.rows, [row('red')]);
  assert.equal(getCell(grid, 1, 0), 'green');
});

test('addTopRow pushes rows down and flips parity so bubbles keep their horizontal position', () => {
  const grid = createGrid([row('red')], 0);
  const before = cellCenter(grid, 0, 0);
  const next = addTopRow(grid, row('blue'));
  assert.equal(next.parity, 1);
  assert.equal(getCell(next, 1, 0), 'red');
  assert.equal(cellCenter(next, 1, 0).x, before.x);
  assert.equal(getCell(next, 0, 0), 'blue');
});

test('occupiedCells, colorsOnBoard and isEmpty describe the content', () => {
  const grid = createGrid([row('red', 'blue', 'red'), row(null, 'green')], 0);
  assert.equal(occupiedCells(grid).length, 4);
  assert.deepEqual(occupiedCells(grid)[3], { row: 1, col: 1, color: 'green' });
  assert.deepEqual([...colorsOnBoard(grid)].sort(), ['blue', 'green', 'red']);
  assert.equal(isEmpty(grid), false);
  assert.equal(isEmpty(createGrid([emptyRow()], 0)), true);
});

test('randomRow fills every column with one of the given colors', () => {
  const values = [0, 0.5, 0.99];
  let index = 0;
  const rng = () => values[index++ % values.length];
  const result = randomRow(['red', 'blue'], rng);
  assert.equal(result.length, COLS);
  assert.deepEqual(result.slice(0, 3), ['red', 'blue', 'blue']);
});

test('createGrid copies the rows it receives', () => {
  const source = [row('red')];
  const grid = createGrid(source, 0);
  assert.notEqual(grid.rows[0], source[0]);
});
