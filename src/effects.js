// Short-lived visual effects. Each update returns a new list; finished effects are dropped.
// A negative age means the effect has not started yet (the bubble is still drawn whole).
import {
  BOARD_HEIGHT,
  BUBBLE_DIAMETER,
  COLS,
  DROP_LIFT,
  DROP_SPREAD,
  GRAVITY,
  POP_DURATION,
  POP_STAGGER,
} from './config.js';
import { cellCenter } from './grid.js';

export function createPopEffects(cells, grid) {
  return cells.map((cell, index) => ({
    kind: 'pop',
    ...cellCenter(grid, cell.row, cell.col),
    color: cell.color,
    age: 0 - index * POP_STAGGER,
  }));
}

export function createDropEffects(cells, grid) {
  return cells.map((cell) => ({
    kind: 'drop',
    ...cellCenter(grid, cell.row, cell.col),
    color: cell.color,
    vx: (cell.col - (COLS - 1) / 2) * DROP_SPREAD,
    vy: DROP_LIFT,
    age: 0,
  }));
}

export function isPending(effect) {
  return effect.age < 0;
}

function step(effect, dt) {
  if (effect.kind !== 'drop') {
    return { ...effect, age: effect.age + dt };
  }
  const vy = effect.vy + GRAVITY * dt;
  return { ...effect, age: effect.age + dt, vy, x: effect.x + effect.vx * dt, y: effect.y + vy * dt };
}

function isAlive(effect) {
  return effect.kind === 'drop' ? effect.y < BOARD_HEIGHT + BUBBLE_DIAMETER : effect.age < POP_DURATION;
}

export function updateEffects(effects, dt) {
  return effects.map((effect) => step(effect, dt)).filter(isAlive);
}
