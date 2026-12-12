// Canvas rendering: stone maze, lantern light radius, fireflies, gate, player.
// The darkness is the game: only cells near the player (or visited) are lit,
// unless the player spends a map peek.
const TILE = 620; // canvas is 620x620 logical units

export function draw(ctx, state, now) {
  const { levelData, player, visited, peekUntil } = state;
  const { maze, gate, flies } = levelData;
  const cell = TILE / maze.cols;
  const peeking = now < peekUntil;

  ctx.clearRect(0, 0, TILE, TILE);
  // floor
  ctx.fillStyle = '#131a33';
  ctx.fillRect(0, 0, TILE, TILE);
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let y = 0; y < maze.rows; y++) for (let x = 0; x < maze.cols; x++) {
    if ((x + y) % 2 === 0) ctx.fillRect(x * cell, y * cell, cell, cell);
  }

  const lightR = 3.1; // lantern radius in cells
  const lit = (x, y) => peeking || visited.has(y * maze.cols + x) ||
    Math.hypot(x - player.x, y - player.y) <= lightR;

  // visited trail
  ctx.fillStyle = 'rgba(255,196,64,0.10)';
  for (const idx of visited) {
    const x = idx % maze.cols, y = Math.floor(idx / maze.cols);
    ctx.fillRect(x * cell + cell * 0.22, y * cell + cell * 0.22, cell * 0.56, cell * 0.56);
  }

  // gate
  if (lit(gate.x, gate.y)) drawGate(ctx, gate.x * cell, gate.y * cell, cell, flies.every((f) => f.got), now);

  // fireflies
  for (const f of flies) {
    if (f.got || !lit(f.x, f.y)) continue;
    drawFly(ctx, f.x * cell + cell / 2, f.y * cell + cell / 2, cell, now, f.x * 7 + f.y * 13);
  }

  // walls
  ctx.strokeStyle = '#7f8fd0';
  ctx.lineWidth = Math.max(2, cell * 0.11);
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(90,110,220,0.55)';
  ctx.shadowBlur = 5;
  ctx.beginPath();
  for (const c of maze.cells) {
    if (!lit(c.x, c.y)) continue;
    const x0 = c.x * cell, y0 = c.y * cell, x1 = x0 + cell, y1 = y0 + cell;
    if (c.walls.n) { ctx.moveTo(x0, y0); ctx.lineTo(x1, y0); }
    if (c.walls.w) { ctx.moveTo(x0, y0); ctx.lineTo(x0, y1); }
    if (c.x === maze.cols - 1 && c.walls.e) { ctx.moveTo(x1, y0); ctx.lineTo(x1, y1); }
    if (c.y === maze.rows - 1 && c.walls.s) { ctx.moveTo(x0, y1); ctx.lineTo(x1, y1); }
  }
  ctx.stroke();
  ctx.shadowBlur = 0;

  // darkness with a lantern hole
  if (!peeking) {
    const px = player.x * cell + cell / 2, py = player.y * cell + cell / 2;
    const r = lightR * cell;
    const g = ctx.createRadialGradient(px, py, r * 0.25, px, py, r * 1.25);
    g.addColorStop(0, 'rgba(4,6,16,0)');
    g.addColorStop(0.65, 'rgba(4,6,16,0.45)');
    g.addColorStop(1, 'rgba(4,6,16,0.96)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, TILE, TILE);
  }

  drawPlayer(ctx, player, cell, now);
}

function drawGate(ctx, x, y, cell, open, now) {
  const pulse = 0.5 + 0.5 * Math.sin(now / 300);
  ctx.save();
  ctx.fillStyle = open ? `rgba(80,255,170,${0.25 + pulse * 0.2})` : 'rgba(255,120,120,0.18)';
  ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
  ctx.strokeStyle = open ? '#4dffb0' : '#ff7a7a';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x + cell * 0.18, y + cell * 0.12, cell * 0.64, cell * 0.76);
  ctx.beginPath();
  ctx.moveTo(x + cell * 0.5, y + cell * 0.12);
  ctx.lineTo(x + cell * 0.5, y + cell * 0.88);
  ctx.stroke();
  ctx.fillStyle = open ? '#4dffb0' : '#ffb3b3';
  ctx.font = `bold ${Math.max(11, cell * 0.34)}px sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(open ? '➜' : '🔒', x + cell / 2, y + cell / 2);
  ctx.restore();
}

function drawFly(ctx, cx, cy, cell, now, phase) {
  const bob = Math.sin(now / 260 + phase) * cell * 0.08;
  const glow = ctx.createRadialGradient(cx, cy + bob, 0, cx, cy + bob, cell * 0.55);
  glow.addColorStop(0, 'rgba(255,230,130,0.85)');
  glow.addColorStop(1, 'rgba(255,230,130,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(cx, cy + bob, cell * 0.55, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe982';
  ctx.beginPath(); ctx.arc(cx, cy + bob, Math.max(2.5, cell * 0.11), 0, Math.PI * 2); ctx.fill();
}

function drawPlayer(ctx, player, cell, now) {
  const cx = player.x * cell + cell / 2, cy = player.y * cell + cell / 2;
  const flicker = 0.9 + 0.1 * Math.sin(now / 90);
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, cell * 1.1 * flicker);
  glow.addColorStop(0, 'rgba(255,196,64,0.5)');
  glow.addColorStop(1, 'rgba(255,196,64,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(cx, cy, cell * 1.1 * flicker, 0, Math.PI * 2); ctx.fill();
  // little lantern-bearer: hooded circle with a bright core
  ctx.fillStyle = '#ffd25e';
  ctx.beginPath(); ctx.arc(cx, cy, cell * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath(); ctx.arc(cx, cy, cell * 0.16, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, cell * 0.3, 0, Math.PI * 2); ctx.stroke();
}
