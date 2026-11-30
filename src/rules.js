import { MAX_ROWS, MIN_CLUSTER, POINTS_PER_DROP, POINTS_PER_POP } from './config.js';
import { cellKey, getCell, neighbors, occupiedCells, removeCells } from './grid.js';

// Breadth-first search from `seeds`, following neighbors accepted by `accept`.
function floodFill(grid, seeds, accept) {
  const seen = new Set(seeds.map(cellKey));
  const queue = [...seeds];
  const found = [];
  while (queue.length > 0) {
    const cell = queue.shift();
    found.push(cell);
    const fresh = neighbors(grid, cell.row, cell.col).filter(
      (next) => !seen.has(cellKey(next)) && accept(next),
    );
    fresh.forEach((next) => seen.add(cellKey(next)));
    queue.push(...fresh);
  }
  return found;
}

export function findCluster(grid, start) {
  const color = getCell(grid, start.row, start.col);
  if (color === null) {
    return [];
  }
  return floodFill(grid, [start], (cell) => getCell(grid, cell.row, cell.col) === color);
}

export function findFloating(grid) {
  const anchors = occupiedCells(grid)
    .filter((cell) => cell.row === 0)
    .map(({ row, col }) => ({ row, col }));
  const attached = new Set(
    floodFill(grid, anchors, (cell) => getCell(grid, cell.row, cell.col) !== null).map(cellKey),
  );
  return occupiedCells(grid).filter((cell) => !attached.has(cellKey(cell)));
}

// Applies the rules after a bubble lands on `cell`.
export function resolvePlacement(grid, cell) {
  const cluster = findCluster(grid, cell);
  if (cluster.length < MIN_CLUSTER) {
    return { grid, popped: [], dropped: [] };
  }
  const color = getCell(grid, cell.row, cell.col);
  const popped = cluster.map(({ row, col }) => ({ row, col, color }));
  const afterPop = removeCells(grid, cluster);
  const dropped = findFloating(afterPop);
  return { grid: removeCells(afterPop, dropped), popped, dropped };
}

export function scoreFor({ popped, dropped }) {
  return popped.length * POINTS_PER_POP + dropped.length * POINTS_PER_DROP;
}

export function isGameOver(grid) {
  return grid.rows.some((cells, row) => row >= MAX_ROWS && cells.some((value) => value !== null));
}
