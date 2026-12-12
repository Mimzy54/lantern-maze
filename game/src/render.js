// Drawing Lantern Maze on its square canvas.
//
// Three layers tell the story of a run: the stone walls, the warm circle the
// lantern throws around the player, and a small map in the corner that fills
// in cell by cell as the maze is explored. Cells the player has walked stay
// faintly remembered; everything else falls into darkness unless a map peek
// is active, which lights the whole board for a breath.
const BOARD = 620;

export function draw(ctx, state, now) {
  const { levelData, player, visited, peekUntil } = state;
  const { maze, gate, flies } = levelData;
  const cell = BOARD / maze.cols;
  const peeking = now < peekUntil;
  const unlocked = flies.every((f) => f.got);

  paintFloor(ctx, maze, cell);
  paintTrail(ctx, maze, visited, cell);

  const lit = (x, y) =>
    peeking ||
    visited.has(y * maze.cols + x) ||
    Math.hypot(x - player.x, y - player.y) <= 3.1;

  if (lit(gate.x, gate.y)) {
    paintGate(ctx, gate.x * cell, gate.y * cell, cell, unlocked, now);
  }
  for (const fly of flies) {
    if (fly.got || !lit(fly.x, fly.y)) continue;
    const cx = fly.x * cell + cell / 2;
    const cy = fly.y * cell + cell / 2;
    paintFirefly(ctx, cx, cy, cell, now, fly.x * 7 + fly.y * 13);
  }

  paintWalls(ctx, maze, cell, lit);
  if (!peeking) paintDarkness(ctx, player, cell);
  paintBearer(ctx, player, cell, now);
  paintMinimap(ctx, state, peeking);
}

function paintFloor(ctx, maze, cell) {
  ctx.clearRect(0, 0, BOARD, BOARD);
  ctx.fillStyle = '#121830';
  ctx.fillRect(0, 0, BOARD, BOARD);
  ctx.fillStyle = 'rgba(160,180,255,0.045)';
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      if ((x + y) % 2 === 0) ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }
}

function paintTrail(ctx, maze, visited, cell) {
  ctx.fillStyle = 'rgba(255,190,70,0.13)';
  for (const index of visited) {
    const x = index % maze.cols;
    const y = Math.floor(index / maze.cols);
    const inset = cell * 0.24;
    ctx.fillRect(x * cell + inset, y * cell + inset, cell - inset * 2, cell - inset * 2);
  }
}

function paintWalls(ctx, maze, cell, lit) {
  ctx.strokeStyle = '#8595d6';
  ctx.lineWidth = Math.max(2, cell * 0.11);
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(95,115,225,0.55)';
  ctx.shadowBlur = 5;
  ctx.beginPath();
  for (const c of maze.cells) {
    if (!lit(c.x, c.y)) continue;
    const x0 = c.x * cell;
    const y0 = c.y * cell;
    const x1 = x0 + cell;
    const y1 = y0 + cell;
    if (c.walls.n) { ctx.moveTo(x0, y0); ctx.lineTo(x1, y0); }
    if (c.walls.w) { ctx.moveTo(x0, y0); ctx.lineTo(x0, y1); }
    if (c.x === maze.cols - 1 && c.walls.e) { ctx.moveTo(x1, y0); ctx.lineTo(x1, y1); }
    if (c.y === maze.rows - 1 && c.walls.s) { ctx.moveTo(x0, y1); ctx.lineTo(x1, y1); }
  }
  ctx.stroke();
  ctx.shadowBlur = 0;
}

function paintDarkness(ctx, player, cell) {
  const px = player.x * cell + cell / 2;
  const py = player.y * cell + cell / 2;
  const radius = 3.1 * cell;
  const shade = ctx.createRadialGradient(px, py, radius * 0.22, px, py, radius * 1.3);
  shade.addColorStop(0, 'rgba(3,5,15,0)');
  shade.addColorStop(0.62, 'rgba(3,5,15,0.42)');
  shade.addColorStop(1, 'rgba(3,5,15,0.97)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, BOARD, BOARD);
}

function paintGate(ctx, x, y, cell, open, now) {
  const pulse = 0.5 + 0.5 * Math.sin(now / 300);
  ctx.save();
  ctx.fillStyle = open
    ? `rgba(70,255,165,${0.24 + pulse * 0.22})`
    : 'rgba(255,110,110,0.20)';
  ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
  ctx.strokeStyle = open ? '#46ffb0' : '#ff7d7d';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x + cell * 0.18, y + cell * 0.1, cell * 0.64, cell * 0.8);
  ctx.beginPath();
  ctx.moveTo(x + cell * 0.5, y + cell * 0.1);
  ctx.lineTo(x + cell * 0.5, y + cell * 0.9);
  ctx.stroke();
  ctx.fillStyle = open ? '#46ffb0' : '#ffc0c0';
  ctx.font = `bold ${Math.max(11, cell * 0.34)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(open ? '➜' : '🔒', x + cell / 2, y + cell / 2);
  ctx.restore();
}

function paintFirefly(ctx, cx, cy, cell, now, phase) {
  const bob = Math.sin(now / 260 + phase) * cell * 0.09;
  const glow = ctx.createRadialGradient(cx, cy + bob, 0, cx, cy + bob, cell * 0.58);
  glow.addColorStop(0, 'rgba(255,232,135,0.9)');
  glow.addColorStop(1, 'rgba(255,232,135,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy + bob, cell * 0.58, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffec8f';
  ctx.beginPath();
  ctx.arc(cx, cy + bob, Math.max(2.5, cell * 0.11), 0, Math.PI * 2);
  ctx.fill();
}

function paintBearer(ctx, player, cell, now) {
  const cx = player.x * cell + cell / 2;
  const cy = player.y * cell + cell / 2;
  const flicker = 0.92 + 0.08 * Math.sin(now / 85);
  const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, cell * 1.15 * flicker);
  halo.addColorStop(0, 'rgba(255,196,64,0.52)');
  halo.addColorStop(1, 'rgba(255,196,64,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, cell * 1.15 * flicker, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd25e';
  ctx.beginPath();
  ctx.arc(cx, cy, cell * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff7da';
  ctx.beginPath();
  ctx.arc(cx, cy, cell * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a5a00';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, cell * 0.3, 0, Math.PI * 2);
  ctx.stroke();
}

// The corner map: explored cells appear as the player walks, the bearer is a
// bright dot, collected ground stays gold, and the gate shows once its cell
// has been seen (or while peeking).
function paintMinimap(ctx, state, peeking) {
  const { levelData, player, visited } = state;
  const { maze, gate, flies } = levelData;
  const size = 118;
  const x0 = BOARD - size - 12;
  const y0 = 12;
  const step = size / maze.cols;

  ctx.save();
  ctx.fillStyle = 'rgba(7,10,24,0.82)';
  ctx.strokeStyle = 'rgba(170,185,255,0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x0 - 6, y0 - 6, size + 12, size + 24, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#aab6e8';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('MAP · fills as you go', x0, y0 + size + 14);

  for (const index of visited) {
    const x = index % maze.cols;
    const y = Math.floor(index / maze.cols);
    ctx.fillStyle = 'rgba(255,196,64,0.75)';
    ctx.fillRect(x0 + x * step, y0 + y * step, Math.max(2, step - 0.5), Math.max(2, step - 0.5));
  }
  if (peeking) {
    ctx.strokeStyle = 'rgba(150,170,255,0.5)';
    ctx.lineWidth = 1;
    for (const c of maze.cells) {
      const cx = x0 + c.x * step;
      const cy = y0 + c.y * step;
      ctx.beginPath();
      if (c.walls.n) { ctx.moveTo(cx, cy); ctx.lineTo(cx + step, cy); }
      if (c.walls.w) { ctx.moveTo(cx, cy); ctx.lineTo(cx, cy + step); }
      ctx.stroke();
    }
  }
  for (const fly of flies) {
    if (fly.got) continue;
    if (!peeking && !visited.has(fly.y * maze.cols + fly.x)) continue;
    ctx.fillStyle = '#ffe982';
    ctx.beginPath();
    ctx.arc(x0 + (fly.x + 0.5) * step, y0 + (fly.y + 0.5) * step, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (peeking || visited.has(gate.y * maze.cols + gate.x)) {
    ctx.fillStyle = flies.every((f) => f.got) ? '#46ffb0' : '#ff7d7d';
    ctx.fillRect(x0 + gate.x * step, y0 + gate.y * step, Math.max(3, step), Math.max(3, step));
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x0 + (player.x + 0.5) * step, y0 + (player.y + 0.5) * step, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
