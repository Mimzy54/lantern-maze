// Maze generation: recursive backtracker (perfect maze), then a few walls are
// knocked down to add loops, which makes routes feel fair instead of punishing.
import { makeRng, shuffle } from './random.js';

export const DIRS = [
  { name: 'up', dx: 0, dy: -1, wall: 'n', opp: 's' },
  { name: 'right', dx: 1, dy: 0, wall: 'e', opp: 'w' },
  { name: 'down', dx: 0, dy: 1, wall: 's', opp: 'n' },
  { name: 'left', dx: -1, dy: 0, wall: 'w', opp: 'e' },
];

export function generateMaze(cols, rows, seed, loopFactor = 0.06) {
  const rng = makeRng(seed);
  const cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      cells.push({ x, y, walls: { n: true, e: true, s: true, w: true }, seen: false });
    }
  }
  const at = (x, y) => cells[y * cols + x];
  const stack = [at(0, 0)];
  at(0, 0).seen = true;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = DIRS
      .map((d) => ({ d, n: (cur.x + d.dx >= 0 && cur.y + d.dy >= 0 && cur.x + d.dx < cols && cur.y + d.dy < rows) ? at(cur.x + d.dx, cur.y + d.dy) : null }))
      .filter((o) => o.n && !o.n.seen);
    if (!options.length) { stack.pop(); continue; }
    const { d, n } = options[Math.floor(rng() * options.length)];
    cur.walls[d.wall] = false;
    n.walls[d.opp] = false;
    n.seen = true;
    stack.push(n);
  }
  // Knock down a few extra walls to create loops.
  const extra = Math.floor(cols * rows * loopFactor);
  for (let i = 0; i < extra; i++) {
    const c = cells[Math.floor(rng() * cells.length)];
    const d = DIRS[Math.floor(rng() * DIRS.length)];
    const nx = c.x + d.dx, ny = c.y + d.dy;
    if (nx >= 0 && ny >= 0 && nx < cols && ny < rows) {
      c.walls[d.wall] = false;
      at(nx, ny).walls[d.opp] = false;
    }
  }
  return { cols, rows, cells, at };
}

// Breadth-first distances from (sx, sy); used to place the gate far away and
// fireflies off the direct path, and to score the player's route.
export function distances(maze, sx, sy) {
  const { cols, rows, at } = maze;
  const dist = new Array(cols * rows).fill(-1);
  const q = [[sx, sy]];
  dist[sy * cols + sx] = 0;
  while (q.length) {
    const [x, y] = q.shift();
    const c = at(x, y);
    for (const d of DIRS) {
      if (c.walls[d.wall]) continue;
      const nx = x + d.dx, ny = y + d.dy;
      if (dist[ny * cols + nx] === -1) { dist[ny * cols + nx] = dist[y * cols + x] + 1; q.push([nx, ny]); }
    }
  }
  return dist;
}

export function buildLevel(level, seed) {
  const size = Math.min(11 + level * 2, 31);          // 13, 15, 17, 19, 21, ... 31
  const cols = size, rows = size;
  const maze = generateMaze(cols, rows, seed, 0.05 + Math.min(level, 6) * 0.008);
  const dist = distances(maze, 0, 0);
  // Gate: the reachable cell farthest from the start.
  let gate = { x: cols - 1, y: rows - 1 }, best = -1;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    if (dist[y * cols + x] > best) { best = dist[y * cols + x]; gate = { x, y }; }
  }
  // Fireflies: spread out, away from start and gate, preferring dead ends.
  const rng = makeRng(seed ^ 0x9e3779b9);
  const deadEnds = [], others = [];
  for (const c of maze.cells) {
    if ((c.x === 0 && c.y === 0) || (c.x === gate.x && c.y === gate.y)) continue;
    const open = DIRS.filter((d) => !c.walls[d.wall]).length;
    (open === 1 ? deadEnds : others).push(c);
  }
  shuffle(rng, deadEnds); shuffle(rng, others);
  const want = 3;
  const flies = [];
  for (const pool of [deadEnds, others]) {
    for (const c of pool) {
      if (flies.length >= want) break;
      if (flies.every((f) => Math.abs(f.x - c.x) + Math.abs(f.y - c.y) >= 4)) flies.push({ x: c.x, y: c.y, got: false });
    }
  }
  // Par: a greedy nearest-firefly tour, then to the gate, padded 15%.
  let px = 0, py = 0, tour = 0;
  const remaining = [...flies];
  while (remaining.length) {
    const dmap = distances(maze, px, py);
    remaining.sort((a, b) => dmap[a.y * cols + a.x] - dmap[b.y * cols + b.x]);
    const next = remaining.shift();
    tour += dmap[next.y * cols + next.x];
    px = next.x; py = next.y;
  }
  tour += distances(maze, px, py)[gate.y * cols + gate.x];
  const par = Math.round(tour * 1.15);
  return { level, seed, maze, start: { x: 0, y: 0 }, gate, flies, par, shortest: best, tour };
}
