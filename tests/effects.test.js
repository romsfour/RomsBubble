import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BOARD_HEIGHT, DROP_LIFT, GRAVITY, POP_DURATION, POP_STAGGER } from '../src/config.js';
import { createDropEffects, createPopEffects, isPending, updateEffects } from '../src/effects.js';
import { cellCenter, createGrid } from '../src/grid.js';

const grid = createGrid([], 0);
const cells = [
  { row: 0, col: 0, color: 'red' },
  { row: 0, col: 1, color: 'red' },
];

test('pop effects start one after the other at the cell centers', () => {
  const effects = createPopEffects(cells, grid);
  assert.equal(effects.length, 2);
  assert.deepEqual({ x: effects[1].x, y: effects[1].y }, cellCenter(grid, 0, 1));
  assert.equal(effects[0].age, 0);
  assert.equal(effects[1].age, -POP_STAGGER);
  assert.equal(isPending(effects[1]), true);
  assert.equal(isPending(effects[0]), false);
});

test('pop effects age and disappear when finished', () => {
  const [effect] = createPopEffects(cells.slice(0, 1), grid);
  const [older] = updateEffects([effect], POP_DURATION / 2);
  assert.equal(older.age, POP_DURATION / 2);
  assert.equal(effect.age, 0);
  assert.deepEqual(updateEffects([older], POP_DURATION), []);
});

test('drop effects jump a little, then fall with gravity until off screen', () => {
  const [drop] = createDropEffects(cells.slice(0, 1), grid);
  assert.equal(drop.vy, DROP_LIFT);
  const [moved] = updateEffects([drop], 0.05);
  assert.equal(moved.vy, DROP_LIFT + GRAVITY * 0.05);
  assert.ok(moved.y < drop.y, 'goes up first');
  const [later] = updateEffects([moved], 0.3);
  assert.ok(later.y > moved.y, 'then falls');
  const gone = updateEffects([{ ...drop, y: BOARD_HEIGHT + 100, vy: 10 }], 0.01);
  assert.deepEqual(gone, []);
});

test('drop effects spread away from the centre column', () => {
  const [left, right] = createDropEffects(
    [
      { row: 0, col: 0, color: 'red' },
      { row: 0, col: 7, color: 'red' },
    ],
    grid,
  );
  assert.ok(left.vx < 0);
  assert.ok(right.vx > 0);
});
