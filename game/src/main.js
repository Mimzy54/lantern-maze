// Lantern Maze: game state, input, timer, levels, scoring, screenshot modes.
import { buildLevel, DIRS } from './maze.js';
import { draw } from './render.js';
import { sfx, setSound, soundOn } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot'); // start | play | end — used for screenshots

const state = {
  level: 1,
  levelData: null,
  player: { x: 0, y: 0 },
  visited: new Set(),
  moves: 0,
  startedAt: 0,
  elapsed: 0,
  running: false,
  paused: false,
  peekUntil: 0,
  peekCost: 0,
  won: false,
};

function fmt(ms) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function bestKey(level) { return `lantern-maze-best-${level}`; }
function bestFor(level) {
  try { const v = localStorage.getItem(bestKey(level)); return v ? JSON.parse(v) : null; } catch { return null; }
}

function loadLevel(level, seedOverride) {
  const seed = seedOverride ?? ((Date.now() % 2147483647) ^ (level * 2654435761)) >>> 0;
  state.level = level;
  state.levelData = buildLevel(level, seed);
  state.player = { ...state.levelData.start };
  state.visited = new Set([0]);
  state.moves = 0;
  state.elapsed = 0;
  state.peekCost = 0;
  state.peekUntil = 0;
  state.won = false;
  state.paused = false;
  state.startedAt = performance.now();
  state.running = true;
  $('screen-start').hidden = true;
  $('screen-win').hidden = true;
  $('screen-pause').hidden = true;
  updateHud();
}

function updateHud() {
  const flies = state.levelData ? state.levelData.flies : [];
  $('hud-level').textContent = state.level;
  $('hud-flies').textContent = `${flies.filter((f) => f.got).length}/${flies.length}`;
  $('hud-moves').textContent = state.moves;
  const best = bestFor(state.level);
  $('hud-best').textContent = best ? fmt(best.time) : '—';
}

function tryMove(name) {
  if (!state.running || state.paused || state.won) return;
  const d = DIRS.find((x) => x.name === name);
  const cell = state.levelData.maze.at(state.player.x, state.player.y);
  if (cell.walls[d.wall]) { sfx.bump(); return; }
  state.player.x += d.dx; state.player.y += d.dy;
  state.moves++;
  state.visited.add(state.player.y * state.levelData.maze.cols + state.player.x);
  sfx.step();
  for (const f of state.levelData.flies) {
    if (!f.got && f.x === state.player.x && f.y === state.player.y) {
      f.got = true; sfx.fly();
      if (state.levelData.flies.every((x) => x.got)) sfx.unlock();
    }
  }
  const { gate } = state.levelData;
  if (state.player.x === gate.x && state.player.y === gate.y && state.levelData.flies.every((f) => f.got)) win();
  updateHud();
}

function win() {
  state.won = true;
  state.running = false;
  state.elapsed = performance.now() - state.startedAt + state.peekCost;
  sfx.win();
  const { par, tour } = state.levelData;
  const ratio = state.moves / Math.max(par, 1);
  const stars = ratio <= 1.15 ? 3 : ratio <= 1.6 ? 2 : 1;
  const prev = bestFor(state.level);
  const isBest = !prev || state.elapsed < prev.time;
  if (isBest) { try { localStorage.setItem(bestKey(state.level), JSON.stringify({ time: state.elapsed, moves: state.moves })); } catch { /* private mode */ } }
  $('hud-time').textContent = fmt(state.elapsed);
  $('win-title').textContent = state.level >= 5 ? `Level ${state.level} cleared — deeper still!` : `Level ${state.level} escaped!`;
  $('win-stars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
  $('win-stats').textContent =
    `Time ${fmt(state.elapsed)} · ${state.moves} moves (best route ${tour} steps, par ${par}).` +
    (isBest ? ' New best time!' : ` Best: ${fmt(prev.time)}.`);
  $('btn-next').textContent = `Next: Level ${state.level + 1}`;
  $('screen-win').hidden = false;
  updateHud();
}

function peek() {
  if (!state.running || state.paused || state.won) return;
  state.peekUntil = performance.now() + 1800;
  state.peekCost += 3000; // a peek costs 3 seconds
  sfx.peek();
}

function togglePause(force) {
  if (!state.running && !state.paused) return;
  state.paused = force ?? !state.paused;
  if (state.paused) { state.elapsed = performance.now() - state.startedAt; $('screen-pause').hidden = false; }
  else { state.startedAt = performance.now() - state.elapsed; $('screen-pause').hidden = true; }
}

// --- input ---
const KEYMAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
addEventListener('keydown', (e) => {
  if (KEYMAP[e.code]) { e.preventDefault(); tryMove(KEYMAP[e.code]); }
  else if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
  else if (e.code === 'KeyR') loadLevel(state.level);
  else if (e.code === 'KeyM') peek();
  else if (e.code === 'Enter' || e.code === 'Space') {
    if (!$('screen-start').hidden) loadLevel(1);
    else if (!$('screen-win').hidden) loadLevel(state.level + 1);
  }
});
document.querySelectorAll('#pad button').forEach((b) => {
  b.addEventListener('click', () => tryMove(b.dataset.dir));
});
let touchStart = null;
canvas.addEventListener('touchstart', (e) => { touchStart = e.touches[0]; }, { passive: true });
canvas.addEventListener('touchend', (e) => {
  if (!touchStart) return;
  const t = e.changedTouches[0];
  const dx = t.clientX - touchStart.clientX, dy = t.clientY - touchStart.clientY;
  if (Math.hypot(dx, dy) > 24) tryMove(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
  touchStart = null;
}, { passive: true });

$('btn-start').addEventListener('click', () => loadLevel(1));
$('btn-next').addEventListener('click', () => loadLevel(state.level + 1));
$('btn-replay').addEventListener('click', () => loadLevel(state.level, state.levelData.seed));
$('btn-restart').addEventListener('click', () => loadLevel(state.level));
$('btn-restart2').addEventListener('click', () => loadLevel(state.level));
$('btn-pause').addEventListener('click', () => togglePause());
$('btn-resume').addEventListener('click', () => togglePause(false));
$('btn-map').addEventListener('click', peek);
$('btn-sound').addEventListener('click', () => { setSound(!soundOn); $('btn-sound').textContent = soundOn ? '🔊 Sound on' : '🔇 Sound off'; });

// --- screenshot staging (?shot=start|play|end&seed=1) ---
function stageShot() {
  const seed = Number(params.get('seed') || 1);
  loadLevel(2, seed);
  if (shotMode === 'start') {
    state.running = false;
    $('screen-start').hidden = false;
  } else if (shotMode === 'play') {
    // walk a visible trail: mark a path of visited cells and light fireflies
    const { maze } = state.levelData;
    for (let i = 0; i < maze.cols * 3; i++) state.visited.add(i);
    state.player = { x: Math.floor(maze.cols / 3), y: Math.floor(maze.rows / 3) };
    state.peekUntil = performance.now() + 600000; // screenshot: show the whole maze lit
    state.moves = 24;
    state.elapsed = 47000;
    state.startedAt = performance.now() - state.elapsed;
    updateHud();
  } else if (shotMode === 'end') {
    state.levelData.flies.forEach((f) => { f.got = true; });
    state.player = { ...state.levelData.gate };
    state.moves = state.levelData.par;
    state.startedAt = performance.now() - 83000;
    win();
  }
}

// --- main loop ---
function frame(now) {
  if (state.levelData) {
    if (state.running && !state.paused) $('hud-time').textContent = fmt(now - state.startedAt + state.peekCost);
    draw(ctx, state, now);
  }
  requestAnimationFrame(frame);
}

if (shotMode) stageShot();
else {
  // preload a maze behind the start screen so the first paint already glows
  state.levelData = buildLevel(1, 20261212);
  state.visited = new Set([0]);
  updateHud();
}
requestAnimationFrame(frame);
