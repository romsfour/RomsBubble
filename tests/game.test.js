import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CLEAR_BONUS,
  COLS,
  INITIAL_ROWS,
  MAX_ROWS,
  MISSES_BEFORE_NEW_ROW,
  NEXT_BUBBLE,
  POINTS_PER_POP,
  SHOOTER,
} from '../src/config.js';
import { colorsOnBoard, createGrid, getCell } from '../src/grid.js';
import { createRng } from '../src/random.js';
import {
  aimAt,
  cancelAim,
  createGame,
  isSwapPoint,
  pause,
  release,
  resume,
  shotPosition,
  swap,
  tick,
} from '../src/game.js';

const row = (...colors) => [...colors, ...Array(COLS - colors.length).fill(null)];
const STRAIGHT_UP = { x: SHOOTER.x, y: 0 };
const TOWARDS_COL_2 = { x: 100, y: 20 }; // center of cell (0, 2)

function shoot(state, point, rng = createRng(7)) {
  const fired = release(aimAt(state, point), point);
  return tick(fired, 2, rng);
}

test('a new game starts with full rows, no score and shooter colors taken from the board', () => {
  const state = createGame({ rng: createRng(1), best: 120 });
  assert.equal(state.status, 'playing');
  assert.equal(state.grid.rows.length, INITIAL_ROWS);
  assert.ok(state.grid.rows.every((cells) => cells.every((value) => value !== null)));
  assert.equal(state.score, 0);
  assert.equal(state.best, 120);
  assert.equal(state.missesLeft, MISSES_BEFORE_NEW_ROW);
  assert.ok(colorsOnBoard(state.grid).includes(state.current));
  assert.ok(colorsOnBoard(state.grid).includes(state.next));
});

test('aiming above the shooter shows a trajectory, aiming below cancels it', () => {
  const state = createGame({ rng: createRng(1) });
  const aiming = aimAt(state, STRAIGHT_UP);
  assert.ok(aiming.aim.trace.path.length >= 2);
  assert.equal(aimAt(aiming, { x: SHOOTER.x, y: SHOOTER.y + 20 }).aim, null);
  assert.equal(cancelAim(aiming).aim, null);
});

test('releasing fires the current bubble and empties the shooter while it flies', () => {
  const state = createGame({ rng: createRng(1) });
  const fired = release(aimAt(state, STRAIGHT_UP), STRAIGHT_UP);
  assert.equal(fired.shot.color, state.current);
  assert.equal(fired.current, null);
  assert.equal(fired.aim, null);
});

test('releasing in the cancel zone does not fire', () => {
  const state = createGame({ rng: createRng(1) });
  const below = { x: SHOOTER.x, y: SHOOTER.y + 20 };
  const result = release(aimAt(state, STRAIGHT_UP), below);
  assert.equal(result.shot, null);
  assert.equal(result.current, state.current);
});

test('the shot moves a bit each tick before landing', () => {
  const state = createGame({ rng: createRng(1), grid: createGrid([row('red')], 0) });
  const fired = release(aimAt(state, STRAIGHT_UP), STRAIGHT_UP);
  assert.deepEqual(shotPosition(fired), SHOOTER);
  const { state: moving, events } = tick(fired, 0.1, createRng(2));
  assert.ok(moving.shot.travelled > 0);
  assert.ok(shotPosition(moving).y < SHOOTER.y);
  assert.deepEqual(events, []);
  assert.equal(shotPosition(state), null);
});

test('three of a kind pop, score, and clearing the board gives a bonus and a new board', () => {
  const start = createGame({ rng: createRng(1), grid: createGrid([row('blue', 'blue')], 0) });
  const { state, events } = shoot({ ...start, current: 'blue' }, TOWARDS_COL_2);
  assert.ok(events.includes('pop'));
  assert.ok(events.includes('clear'));
  assert.equal(state.score, 3 * POINTS_PER_POP + CLEAR_BONUS);
  assert.equal(state.best, state.score);
  assert.equal(state.grid.rows.length, INITIAL_ROWS);
  assert.equal(state.shot, null);
  assert.ok(state.effects.length >= 3);
});

test('after a pop the shooter only offers colors still on the board', () => {
  const grid = createGrid([row('blue', 'blue', null, null, null, null, null, 'red')], 0);
  const start = { ...createGame({ rng: createRng(1), grid }), current: 'blue', next: 'blue' };
  const { state } = shoot(start, TOWARDS_COL_2);
  assert.equal(state.current, 'red');
  assert.equal(state.next, 'red');
});

test('a miss lands the bubble and counts down to a new row', () => {
  const grid = createGrid([row('red')], 0);
  const start = { ...createGame({ rng: createRng(1), grid }), current: 'red' };
  const { state, events } = shoot(start, STRAIGHT_UP);
  assert.equal(getCell(state.grid, 0, 4), 'red');
  assert.equal(state.missesLeft, MISSES_BEFORE_NEW_ROW - 1);
  assert.deepEqual(events, ['land']);
});

test('the last allowed miss adds a new row on top', () => {
  const grid = createGrid([row('red')], 0);
  const start = { ...createGame({ rng: createRng(1), grid }), current: 'red', missesLeft: 1 };
  const { state, events } = shoot(start, STRAIGHT_UP);
  assert.ok(events.includes('row'));
  assert.equal(state.grid.rows.length, 2);
  assert.equal(state.grid.parity, 1);
  assert.equal(state.missesLeft, MISSES_BEFORE_NEW_ROW);
});

test('the game ends when bubbles reach the bottom line', () => {
  const chain = Array.from({ length: MAX_ROWS }, (_, r) => row(r % 2 === 0 ? 'red' : 'blue'));
  const start = { ...createGame({ rng: createRng(1), grid: createGrid(chain, 0), best: 5 }), missesLeft: 1 };
  const { state, events } = shoot({ ...start, current: 'red' }, STRAIGHT_UP);
  assert.equal(state.status, 'over');
  assert.ok(events.includes('over'));
  assert.equal(state.previousBest, 5);
});

test('swap exchanges the two bubbles, but not while a shot is flying', () => {
  const state = { ...createGame({ rng: createRng(1) }), current: 'red', next: 'blue' };
  const swapped = swap(state);
  assert.equal(swapped.current, 'blue');
  assert.equal(swapped.next, 'red');
  const flying = release(aimAt(state, STRAIGHT_UP), STRAIGHT_UP);
  assert.equal(swap(flying), flying);
});

test('a paused game ignores ticks and input until resumed', () => {
  const state = createGame({ rng: createRng(1) });
  const fired = release(aimAt(state, STRAIGHT_UP), STRAIGHT_UP);
  const paused = pause(fired);
  assert.equal(paused.status, 'paused');
  assert.equal(tick(paused, 1, createRng(2)).state, paused);
  assert.equal(aimAt(paused, STRAIGHT_UP), paused);
  assert.equal(resume(paused).status, 'playing');
  assert.equal(resume(createGame({ rng: createRng(1) })).status, 'playing');
});

test('isSwapPoint recognises taps on the shooter and on the next bubble', () => {
  assert.equal(isSwapPoint(SHOOTER), true);
  assert.equal(isSwapPoint(NEXT_BUBBLE), true);
  assert.equal(isSwapPoint({ x: SHOOTER.x, y: 100 }), false);
});
