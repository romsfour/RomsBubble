import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COLS, MAX_ROWS, POINTS_PER_DROP, POINTS_PER_POP } from '../src/config.js';
import { createGrid, emptyRow, getCell, setCell } from '../src/grid.js';
import { findCluster, findFloating, isGameOver, resolvePlacement, scoreFor } from '../src/rules.js';

const row = (...colors) => [...colors, ...Array(COLS - colors.length).fill(null)];
const keys = (cells) => cells.map((c) => `${c.row}:${c.col}`).sort();

test('findCluster returns the connected cells of the same color', () => {
  // Row 1 is shifted: (1,0) touches (0,0) and (0,1).
  const grid = createGrid([row('red', 'red', 'blue', 'red'), row('red', 'blue')], 0);
  assert.deepEqual(keys(findCluster(grid, { row: 0, col: 0 })), ['0:0', '0:1', '1:0']);
});

test('findCluster returns nothing for an empty cell', () => {
  const grid = createGrid([row('red')], 0);
  assert.deepEqual(findCluster(grid, { row: 0, col: 3 }), []);
});

test('findFloating returns bubbles no longer attached to the ceiling', () => {
  const grid = createGrid([row('red'), row(null, null, null, 'blue'), row(null, null, null, 'green')], 0);
  assert.deepEqual(keys(findFloating(grid)), ['1:3', '2:3']);
});

test('findFloating keeps bubbles hanging through a chain', () => {
  const grid = createGrid([row('red'), row('blue'), row('green')], 0);
  assert.deepEqual(findFloating(grid), []);
});

test('resolvePlacement pops a cluster of 3 and drops what hangs from it', () => {
  // (0,0) red, (0,1) red, (1,0) red [placed], (2,0)... (2,1) blue hangs from (1,0) only.
  const base = createGrid([row('red', 'red', 'blue'), row(), row(null, 'blue')], 0);
  const withHanger = setCell(base, 1, 0, 'red');
  const result = resolvePlacement(withHanger, { row: 1, col: 0 });
  assert.deepEqual(keys(result.popped), ['0:0', '0:1', '1:0']);
  assert.equal(result.popped[0].color, 'red');
  assert.deepEqual(keys(result.dropped), ['2:1']);
  assert.equal(getCell(result.grid, 0, 2), 'blue');
  assert.equal(getCell(result.grid, 2, 1), null);
});

test('resolvePlacement changes nothing for a group smaller than 3', () => {
  const grid = createGrid([row('red', 'blue'), row('red')], 0);
  const result = resolvePlacement(grid, { row: 1, col: 0 });
  assert.deepEqual(result.popped, []);
  assert.deepEqual(result.dropped, []);
  assert.equal(result.grid, grid);
});

test('scoreFor counts popped and dropped bubbles', () => {
  const cell = { row: 0, col: 0, color: 'red' };
  assert.equal(scoreFor({ popped: [cell, cell, cell], dropped: [cell] }), 3 * POINTS_PER_POP + POINTS_PER_DROP);
});

test('isGameOver is true only when a bubble reaches the last allowed row', () => {
  const rows = Array.from({ length: MAX_ROWS }, () => emptyRow());
  const safe = setCell(createGrid(rows, 0), MAX_ROWS - 1, 0, 'red');
  assert.equal(isGameOver(safe), false);
  assert.equal(isGameOver(setCell(safe, MAX_ROWS, 2, 'blue')), true);
});
