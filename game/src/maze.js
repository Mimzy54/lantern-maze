// Level construction for Lantern Maze.
//
// A level is a square grid of cells. Generation carves a spanning tree with an
// iterative depth-first walk, then opens a handful of extra passages so the
// player occasionally finds a shortcut instead of only dead ends. The exit is
// placed at the cell with the greatest walking distance from the entrance,
// and three fireflies are scattered through side passages. Par is derived
// from an actual route that visits every firefly before leaving, so the star
// rating compares the player with a route that really exists.
import { makeRng, shuffle } from './random.js';

export const DIRS = [
  { name: 'up', dx: 0, dy: -1, wall: 'n', opp: 's' },
  { name: 'right', dx: 1, dy: 0, wall: 'e', opp: 'w' },
  { name: 'down', dx: 0, dy: 1, wall: 's', opp: 'n' },
  { name: 'left', dx: -1, dy: 0, wall: 'w', opp: 'e' },
];

function blankGrid(cols, rows) {
  const cells = [];
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      cells.push({ x, y, walls: { n: true, e: true, s: true, w: true }, seen: false });
    }
  }
  return cells;
}

export function generateMaze(cols, rows, seed, loopFactor = 0.06) {
  const rng = makeRng(seed);
  const cells = blankGrid(cols, rows);
  const at = (x, y) => cells[y * cols + x];
  const inside = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows;

  // Carve the spanning tree.
  const stack = [at(0, 0)];
  at(0, 0).seen = true;
  while (stack.length > 0) {
    const here = stack[stack.length - 1];
    const fresh = [];
    for (const d of DIRS) {
      const nx = here.x + d.dx;
      const ny = here.y + d.dy;
      if (inside(nx, ny) && !at(nx, ny).seen) fresh.push({ d, next: at(nx, ny) });
    }
    if (fresh.length === 0) {
      stack.pop();
      continue;
    }
    const pick = fresh[Math.floor(rng() * fresh.length)];
    here.walls[pick.d.wall] = false;
    pick.next.walls[pick.d.opp] = false;
    pick.next.seen = true;
    stack.push(pick.next);
  }

  // Open a few loops so routes can cross themselves.
  const loops = Math.floor(cols * rows * loopFactor);
  for (let i = 0; i < loops; i += 1) {
    const cell = cells[Math.floor(rng() * cells.length)];
    const d = DIRS[Math.floor(rng() * DIRS.length)];
    const nx = cell.x + d.dx;
    const ny = cell.y + d.dy;
    if (!inside(nx, ny)) continue;
    cell.walls[d.wall] = false;
    at(nx, ny).walls[d.opp] = false;
  }

  return { cols, rows, cells, at };
}

// Walking distance from one cell to every other, breadth first.
export function distances(maze, sx, sy) {
  const { cols, rows, at } = maze;
  const dist = new Array(cols * rows).fill(-1);
  const queue = [[sx, sy]];
  dist[sy * cols + sx] = 0;
  for (let head = 0; head < queue.length; head += 1) {
    const [x, y] = queue[head];
    const cell = at(x, y);
    for (const d of DIRS) {
      if (cell.walls[d.wall]) continue;
      const nx = x + d.dx;
      const ny = y + d.dy;
      if (dist[ny * cols + nx] !== -1) continue;
      dist[ny * cols + nx] = dist[y * cols + x] + 1;
      queue.push([nx, ny]);
    }
  }
  return dist;
}

function farthestCell(maze, dist) {
  let gate = { x: maze.cols - 1, y: maze.rows - 1 };
  let best = -1;
  for (const cell of maze.cells) {
    const d = dist[cell.y * maze.cols + cell.x];
    if (d > best) {
      best = d;
      gate = { x: cell.x, y: cell.y };
    }
  }
  return { gate, best };
}

function scatterFireflies(maze, gate, seed) {
  const rng = makeRng(seed ^ 0x9e3779b9);
  const deadEnds = [];
  const corridors = [];
  for (const cell of maze.cells) {
    const isStart = cell.x === 0 && cell.y === 0;
    const isGate = cell.x === gate.x && cell.y === gate.y;
    if (isStart || isGate) continue;
    const openings = DIRS.filter((d) => !cell.walls[d.wall]).length;
    (openings === 1 ? deadEnds : corridors).push(cell);
  }
  shuffle(rng, deadEnds);
  shuffle(rng, corridors);
  const flies = [];
  for (const pool of [deadEnds, corridors]) {
    for (const cell of pool) {
      if (flies.length >= 3) break;
      const farEnough = flies.every(
        (f) => Math.abs(f.x - cell.x) + Math.abs(f.y - cell.y) >= 4,
      );
      if (farEnough) flies.push({ x: cell.x, y: cell.y, got: false });
    }
  }
  return flies;
}

// Length of a greedy route: nearest firefly first, then out of the gate.
function tourLength(maze, flies, gate) {
  const remaining = [...flies];
  let px = 0;
  let py = 0;
  let total = 0;
  while (remaining.length > 0) {
    const dist = distances(maze, px, py);
    remaining.sort(
      (a, b) => dist[a.y * maze.cols + a.x] - dist[b.y * maze.cols + b.x],
    );
    const next = remaining.shift();
    total += dist[next.y * maze.cols + next.x];
    px = next.x;
    py = next.y;
  }
  total += distances(maze, px, py)[gate.y * maze.cols + gate.x];
  return total;
}

export function buildLevel(level, seed) {
  const size = Math.min(11 + level * 2, 31);
  const loopFactor = 0.05 + Math.min(level, 6) * 0.008;
  const maze = generateMaze(size, size, seed, loopFactor);
  const { gate, best } = farthestCell(maze, distances(maze, 0, 0));
  const flies = scatterFireflies(maze, gate, seed);
  const tour = tourLength(maze, flies, gate);
  const par = Math.round(tour * 1.15);
  return {
    level,
    seed,
    maze,
    start: { x: 0, y: 0 },
    gate,
    flies,
    par,
    shortest: best,
    tour,
  };
}
