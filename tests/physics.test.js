import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BUBBLE_RADIUS as R, COLS, MIN_AIM_ANGLE, SHOOTER } from '../src/config.js';
import { cellCenter, createGrid } from '../src/grid.js';
import { aimAngle, isAimPoint, pathLength, pointAlongPath, traceShot } from '../src/physics.js';

const row = (...colors) => [...colors, ...Array(COLS - colors.length).fill(null)];
const close = (actual, expected, tolerance = 1e-6) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not close to ${expected}`);

test('aimAngle points straight up when the finger is right above the shooter', () => {
  close(aimAngle(SHOOTER, { x: SHOOTER.x, y: 0 }), Math.PI / 2);
});

test('aimAngle refuses near-horizontal shots on both sides', () => {
  close(aimAngle(SHOOTER, { x: SHOOTER.x + 300, y: SHOOTER.y - 1 }), MIN_AIM_ANGLE);
  close(aimAngle(SHOOTER, { x: SHOOTER.x - 300, y: SHOOTER.y - 1 }), Math.PI - MIN_AIM_ANGLE);
});

test('isAimPoint only accepts points clearly above the shooter', () => {
  assert.equal(isAimPoint({ x: 10, y: 100 }), true);
  assert.equal(isAimPoint({ x: SHOOTER.x, y: SHOOTER.y }), false);
  assert.equal(isAimPoint({ x: SHOOTER.x, y: SHOOTER.y + 30 }), false);
});

test('a straight shot on an empty board sticks to the nearest ceiling cell', () => {
  const grid = createGrid([], 0);
  const trace = traceShot(grid, SHOOTER, Math.PI / 2);
  assert.deepEqual(trace.target, { row: 0, col: 4 });
  assert.deepEqual(trace.path[0], SHOOTER);
  assert.deepEqual(trace.path.at(-1), cellCenter(grid, 0, 4));
});

test('a shot bounces on the left wall and keeps going up', () => {
  const grid = createGrid([], 0);
  const angle = (120 * Math.PI) / 180;
  const trace = traceShot(grid, SHOOTER, angle);
  const bounce = trace.path[1];
  close(bounce.x, R);
  close(bounce.y, SHOOTER.y - (SHOOTER.x - R) * Math.tan(Math.PI - angle));
  assert.deepEqual(trace.target, { row: 0, col: 4 });
});

test('a shot bounces on the right wall too', () => {
  const grid = createGrid([], 0);
  const trace = traceShot(grid, SHOOTER, (60 * Math.PI) / 180);
  assert.ok(trace.path.length >= 3);
  close(trace.path[1].x, (COLS * 2 + 1) * R - R);
});

test('a shot hitting a full row sticks just below it, in the nearest empty cell', () => {
  const grid = createGrid([Array(COLS).fill('red')], 0);
  const trace = traceShot(grid, SHOOTER, Math.PI / 2);
  assert.deepEqual(trace.target, { row: 1, col: 3 });
  assert.deepEqual(trace.path.at(-1), cellCenter(grid, 1, 3));
});

test('a shot slips past a lone bubble that is not on its way', () => {
  const grid = createGrid([row('red')], 0);
  const trace = traceShot(grid, SHOOTER, Math.PI / 2);
  assert.deepEqual(trace.target, { row: 0, col: 4 });
});

test('pathLength and pointAlongPath walk the polyline', () => {
  const path = [
    { x: 0, y: 0 },
    { x: 3, y: 4 },
    { x: 3, y: 10 },
  ];
  assert.equal(pathLength(path), 11);
  assert.deepEqual(pointAlongPath(path, 0), { x: 0, y: 0 });
  assert.deepEqual(pointAlongPath(path, 7), { x: 3, y: 6 });
  assert.deepEqual(pointAlongPath(path, 50), { x: 3, y: 10 });
});
