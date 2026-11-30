// Game state as plain data. Every function returns a new state and never
// changes the one it receives. `tick` also returns the events of the frame
// (sounds, game over) so the shell can react to them.
import {
  CLEAR_BONUS,
  COLORS,
  INITIAL_ROWS,
  MISSES_BEFORE_NEW_ROW,
  NEXT_BUBBLE,
  NEXT_TOUCH_RADIUS,
  SHOOTER,
  SHOOTER_TOUCH_RADIUS,
  SHOT_SPEED,
} from './config.js';
import { createDropEffects, createPopEffects, updateEffects } from './effects.js';
import { addTopRow, colorsOnBoard, createGrid, isEmpty, randomRow, setCell } from './grid.js';
import { aimAngle, isAimPoint, pathLength, pointAlongPath, traceShot } from './physics.js';
import { pick } from './random.js';
import { isGameOver, resolvePlacement, scoreFor } from './rules.js';

function createInitialGrid(rng) {
  return createGrid(
    Array.from({ length: INITIAL_ROWS }, () => randomRow(COLORS, rng)),
    0,
  );
}

function shooterColor(grid, rng) {
  const colors = colorsOnBoard(grid);
  return pick(colors.length > 0 ? colors : COLORS, rng);
}

export function createGame({ rng, best = 0, grid = null }) {
  const board = grid ?? createInitialGrid(rng);
  return {
    status: 'playing',
    grid: board,
    score: 0,
    best,
    previousBest: best,
    missesLeft: MISSES_BEFORE_NEW_ROW,
    current: shooterColor(board, rng),
    next: shooterColor(board, rng),
    aim: null,
    shot: null,
    effects: [],
  };
}

const canAct = (state) => state.status === 'playing' && state.shot === null;

export function isSwapPoint(point) {
  const near = (center, radius) => Math.hypot(point.x - center.x, point.y - center.y) <= radius;
  return near(SHOOTER, SHOOTER_TOUCH_RADIUS) || near(NEXT_BUBBLE, NEXT_TOUCH_RADIUS);
}

export function aimAt(state, point) {
  if (!canAct(state)) {
    return state;
  }
  if (!isAimPoint(point)) {
    return { ...state, aim: null };
  }
  const angle = aimAngle(SHOOTER, point);
  return { ...state, aim: { angle, trace: traceShot(state.grid, SHOOTER, angle) } };
}

export function cancelAim(state) {
  return state.aim === null ? state : { ...state, aim: null };
}

export function release(state, point) {
  const aimed = aimAt(state, point);
  if (!canAct(aimed) || aimed.aim === null || aimed.aim.trace === null) {
    return cancelAim(aimed);
  }
  const { path, target } = aimed.aim.trace;
  const shot = { color: aimed.current, path, target, travelled: 0, length: pathLength(path) };
  return { ...aimed, aim: null, current: null, shot };
}

export function swap(state) {
  if (!canAct(state)) {
    return state;
  }
  return { ...state, current: state.next, next: state.current };
}

export function pause(state) {
  return state.status === 'playing' ? { ...state, status: 'paused', aim: null } : state;
}

export function resume(state) {
  return state.status === 'paused' ? { ...state, status: 'playing' } : state;
}

export function shotPosition(state) {
  return state.shot === null ? null : pointAlongPath(state.shot.path, state.shot.travelled);
}

export function tick(state, dt, rng) {
  if (state.status !== 'playing') {
    return { state, events: [] };
  }
  const effects = updateEffects(state.effects, dt);
  if (state.shot === null) {
    return { state: { ...state, effects }, events: [] };
  }
  const travelled = state.shot.travelled + SHOT_SPEED * dt;
  if (travelled < state.shot.length) {
    return { state: { ...state, effects, shot: { ...state.shot, travelled } }, events: [] };
  }
  return landShot({ ...state, effects }, rng);
}

// After a shot: clear the board, push a new row, or keep it as it is.
function updateBoard(grid, missesLeft, rng) {
  if (isEmpty(grid)) {
    return { grid: createInitialGrid(rng), missesLeft: MISSES_BEFORE_NEW_ROW, events: ['clear'], bonus: CLEAR_BONUS };
  }
  if (missesLeft <= 0) {
    const grown = addTopRow(grid, randomRow(COLORS, rng));
    return { grid: grown, missesLeft: MISSES_BEFORE_NEW_ROW, events: ['row'], bonus: 0 };
  }
  return { grid, missesLeft, events: [], bonus: 0 };
}

function landShot(state, rng) {
  const { color, target } = state.shot;
  const placed = setCell(state.grid, target.row, target.col, color);
  const { grid, popped, dropped } = resolvePlacement(placed, target);
  const isHit = popped.length > 0;
  const board = updateBoard(grid, isHit ? state.missesLeft : state.missesLeft - 1, rng);
  const score = state.score + scoreFor({ popped, dropped }) + board.bonus;
  const isOver = isGameOver(board.grid);
  const events = [
    isHit ? 'pop' : 'land',
    ...(dropped.length > 0 ? ['drop'] : []),
    ...board.events,
    ...(isOver ? ['over'] : []),
  ];
  const keepNext = colorsOnBoard(board.grid).includes(state.next);
  return {
    state: {
      ...state,
      status: isOver ? 'over' : 'playing',
      grid: board.grid,
      score,
      best: Math.max(state.best, score),
      missesLeft: board.missesLeft,
      shot: null,
      current: keepNext ? state.next : shooterColor(board.grid, rng),
      next: shooterColor(board.grid, rng),
      effects: [...state.effects, ...createPopEffects(popped, placed), ...createDropEffects(dropped, placed)],
    },
    events,
  };
}
