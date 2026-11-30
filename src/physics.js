// Aiming and shot trajectory. A shot is traced once, up front: the path
// (with wall bounces) and the cell it will stick to. The game then simply
// animates the bubble along that path.
import {
  BOARD_WIDTH,
  BUBBLE_RADIUS,
  COLLISION_DISTANCE,
  COLS,
  MAX_TRACE_STEPS,
  MIN_AIM_ANGLE,
  SHOOTER,
  TRACE_STEP,
} from './config.js';
import { cellCenter, getCell, neighbors, occupiedCells } from './grid.js';

const LEFT_WALL = BUBBLE_RADIUS;
const RIGHT_WALL = BOARD_WIDTH - BUBBLE_RADIUS;
const CEILING = BUBBLE_RADIUS;

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Angle in radians: 0 = right, PI/2 = straight up (screen y grows downwards).
export function aimAngle(from, to) {
  const angle = Math.atan2(from.y - to.y, to.x - from.x);
  return Math.min(Math.max(angle, MIN_AIM_ANGLE), Math.PI - MIN_AIM_ANGLE);
}

// Releasing the finger below this line cancels the shot.
export function isAimPoint(point) {
  return point.y < SHOOTER.y - BUBBLE_RADIUS;
}

function wallBounce(position, dir, next) {
  const wall = next.x < LEFT_WALL ? LEFT_WALL : next.x > RIGHT_WALL ? RIGHT_WALL : null;
  if (wall === null) {
    return null;
  }
  const t = (wall - position.x) / dir.x;
  return { x: wall, y: position.y + dir.y * t };
}

function closestHit(bubbles, point) {
  const hits = bubbles.filter((bubble) => distance(bubble.center, point) < COLLISION_DISTANCE);
  if (hits.length === 0) {
    return null;
  }
  return hits.reduce((best, bubble) =>
    distance(bubble.center, point) < distance(best.center, point) ? bubble : best,
  );
}

function allEmptyCells(grid) {
  return Array.from({ length: grid.rows.length + 1 }, (_, row) =>
    Array.from({ length: COLS }, (__, col) => ({ row, col })),
  ).flat();
}

function nearestEmpty(grid, point, candidates) {
  const empty = candidates.filter((cell) => getCell(grid, cell.row, cell.col) === null);
  const pool = empty.length > 0 ? empty : allEmptyCells(grid).filter((cell) => getCell(grid, cell.row, cell.col) === null);
  return pool.reduce((best, cell) =>
    distance(cellCenter(grid, cell.row, cell.col), point) < distance(cellCenter(grid, best.row, best.col), point)
      ? cell
      : best,
  );
}

function ceilingCells() {
  return Array.from({ length: COLS }, (_, col) => ({ row: 0, col }));
}

export function traceShot(grid, origin, angle) {
  const bubbles = occupiedCells(grid).map((cell) => ({ ...cell, center: cellCenter(grid, cell.row, cell.col) }));
  const path = [origin];
  let position = origin;
  let dir = { x: Math.cos(angle), y: -Math.sin(angle) };
  for (let step = 0; step < MAX_TRACE_STEPS; step += 1) {
    const next = { x: position.x + dir.x * TRACE_STEP, y: position.y + dir.y * TRACE_STEP };
    const bounce = wallBounce(position, dir, next);
    if (bounce) {
      path.push(bounce);
      position = bounce;
      dir = { x: -dir.x, y: dir.y };
      continue;
    }
    const hit = closestHit(bubbles, next);
    if (hit || next.y <= CEILING) {
      const candidates = hit ? neighbors(grid, hit.row, hit.col) : ceilingCells();
      const target = nearestEmpty(grid, next, candidates);
      return { path: [...path, cellCenter(grid, target.row, target.col)], target };
    }
    position = next;
  }
  return null;
}

export function pathLength(path) {
  return path.slice(1).reduce((total, point, index) => total + distance(path[index], point), 0);
}

export function pointAlongPath(path, travelled) {
  let remaining = travelled;
  for (let index = 1; index < path.length; index += 1) {
    const from = path[index - 1];
    const to = path[index];
    const length = distance(from, to);
    if (remaining <= length) {
      if (length === 0) {
        return { ...to };
      }
      return { x: from.x + ((to.x - from.x) * remaining) / length, y: from.y + ((to.y - from.y) * remaining) / length };
    }
    remaining -= length;
  }
  return path.at(-1);
}
