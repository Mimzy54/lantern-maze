// Lantern Maze — the run itself: levels, movement, clock and scoring.
//
// A run is simple to state and hard to walk: cross a maze you can only see a
// few steps of, gather its three fireflies so the gate unlocks, then leave
// through that gate. The clock and the move counter judge the run together —
// stars come from how close the walked route came to par, and the best time
// for each level is remembered in the browser.
import { buildLevel, DIRS } from './maze.js';
import { draw } from './render.js';
import { sfx, setSound, soundOn } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const el = (id) => document.getElementById(id);
const query = new URLSearchParams(location.search);
const shot = query.get('shot');

const run = {
  level: 1,
  data: null,
  player: { x: 0, y: 0 },
  visited: new Set(),
  moves: 0,
  clockStart: 0,
  frozenMs: 0,
  peekCostMs: 0,
  peekUntil: 0,
  playing: false,
  paused: false,
  escaped: false,
};

function clockText(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function storedBest(level) {
  try {
    const raw = localStorage.getItem(`lantern-maze-best-${level}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function rememberBest(level, time, moves) {
  try {
    localStorage.setItem(
      `lantern-maze-best-${level}`,
      JSON.stringify({ time, moves }),
    );
  } catch {
    // Private browsing may refuse storage; the run still counts on screen.
  }
}

function refreshHud() {
  const flies = run.data ? run.data.flies : [];
  el('hud-level').textContent = run.level;
  el('hud-flies').textContent = `${flies.filter((f) => f.got).length}/${flies.length}`;
  el('hud-moves').textContent = run.moves;
  const best = storedBest(run.level);
  el('hud-best').textContent = best ? clockText(best.time) : '—';
}

function startLevel(level, fixedSeed) {
  const seed = fixedSeed ??
    (((Date.now() % 2147483647) ^ (level * 2654435761)) >>> 0);
  run.level = level;
  run.data = buildLevel(level, seed);
  run.player = { ...run.data.start };
  run.visited = new Set([0]);
  run.moves = 0;
  run.frozenMs = 0;
  run.peekCostMs = 0;
  run.peekUntil = 0;
  run.escaped = false;
  run.paused = false;
  run.playing = true;
  run.clockStart = performance.now();
  el('screen-start').hidden = true;
  el('screen-win').hidden = true;
  el('screen-pause').hidden = true;
  refreshHud();
}

function elapsedNow(now) {
  return now - run.clockStart + run.peekCostMs;
}

function step(directionName) {
  if (!run.playing || run.paused || run.escaped) return;
  const direction = DIRS.find((d) => d.name === directionName);
  const cell = run.data.maze.at(run.player.x, run.player.y);
  if (cell.walls[direction.wall]) {
    sfx.bump();
    return;
  }
  run.player.x += direction.dx;
  run.player.y += direction.dy;
  run.moves += 1;
  run.visited.add(run.player.y * run.data.maze.cols + run.player.x);
  sfx.step();

  for (const fly of run.data.flies) {
    const caught = !fly.got && fly.x === run.player.x && fly.y === run.player.y;
    if (!caught) continue;
    fly.got = true;
    sfx.fly();
    if (run.data.flies.every((f) => f.got)) sfx.unlock();
  }

  const atGate =
    run.player.x === run.data.gate.x && run.player.y === run.data.gate.y;
  if (atGate && run.data.flies.every((f) => f.got)) finishRun();
  refreshHud();
}

function finishRun() {
  run.escaped = true;
  run.playing = false;
  const timeMs = elapsedNow(performance.now());
  sfx.win();

  const { par, tour } = run.data;
  const ratio = run.moves / Math.max(par, 1);
  const stars = ratio <= 1.15 ? 3 : ratio <= 1.6 ? 2 : 1;
  const previous = storedBest(run.level);
  const newBest = !previous || timeMs < previous.time;
  if (newBest) rememberBest(run.level, timeMs, run.moves);

  el('hud-time').textContent = clockText(timeMs);
  el('win-title').textContent =
    run.level >= 5
      ? `Level ${run.level} cleared — deeper still!`
      : `Level ${run.level} escaped!`;
  el('win-stars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
  el('win-stats').textContent =
    `Time ${clockText(timeMs)} · ${run.moves} moves ` +
    `(best route ${tour} steps, par ${par}).` +
    (newBest ? ' New best time!' : ` Best: ${clockText(previous.time)}.`);
  el('btn-next').textContent = `Next: Level ${run.level + 1}`;
  el('screen-win').hidden = false;
  refreshHud();
}

function peekAtMap() {
  if (!run.playing || run.paused || run.escaped) return;
  run.peekUntil = performance.now() + 1800;
  run.peekCostMs += 3000;
  sfx.peek();
}

function setPaused(want) {
  if (!run.playing && !run.paused) return;
  run.paused = want ?? !run.paused;
  if (run.paused) {
    run.frozenMs = performance.now() - run.clockStart;
    el('screen-pause').hidden = false;
  } else {
    run.clockStart = performance.now() - run.frozenMs;
    el('screen-pause').hidden = true;
  }
}

// Keyboard, pad and swipe all funnel into the same step function.
const KEYS = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};

addEventListener('keydown', (event) => {
  if (KEYS[event.code]) {
    event.preventDefault();
    step(KEYS[event.code]);
  } else if (event.code === 'KeyP' || event.code === 'Escape') {
    setPaused();
  } else if (event.code === 'KeyR') {
    startLevel(run.level);
  } else if (event.code === 'KeyM') {
    peekAtMap();
  } else if (event.code === 'Enter' || event.code === 'Space') {
    if (!el('screen-start').hidden) startLevel(1);
    else if (!el('screen-win').hidden) startLevel(run.level + 1);
  }
});

document.querySelectorAll('#pad button').forEach((button) => {
  button.addEventListener('click', () => step(button.dataset.dir));
});

let swipeFrom = null;
canvas.addEventListener('touchstart', (event) => {
  swipeFrom = event.touches[0];
}, { passive: true });
canvas.addEventListener('touchend', (event) => {
  if (!swipeFrom) return;
  const end = event.changedTouches[0];
  const dx = end.clientX - swipeFrom.clientX;
  const dy = end.clientY - swipeFrom.clientY;
  if (Math.hypot(dx, dy) > 24) {
    step(Math.abs(dx) > Math.abs(dy)
      ? (dx > 0 ? 'right' : 'left')
      : (dy > 0 ? 'down' : 'up'));
  }
  swipeFrom = null;
}, { passive: true });

el('btn-start').addEventListener('click', () => startLevel(1));
el('btn-next').addEventListener('click', () => startLevel(run.level + 1));
el('btn-replay').addEventListener('click', () => startLevel(run.level, run.data.seed));
el('btn-restart').addEventListener('click', () => startLevel(run.level));
el('btn-restart2').addEventListener('click', () => startLevel(run.level));
el('btn-pause').addEventListener('click', () => setPaused());
el('btn-resume').addEventListener('click', () => setPaused(false));
el('btn-map').addEventListener('click', peekAtMap);
el('btn-sound').addEventListener('click', () => {
  setSound(!soundOn);
  el('btn-sound').textContent = soundOn ? '🔊 Sound on' : '🔇 Sound off';
});

// Screenshot staging: ?shot=start|play|end&seed=N poses a real run for the
// camera — a lit board mid-exploration, the title screen, or the escape.
function poseForCamera() {
  const seed = Number(query.get('seed') || 1);
  startLevel(2, seed);
  if (shot === 'start') {
    run.playing = false;
    el('screen-start').hidden = false;
  } else if (shot === 'play') {
    const { maze } = run.data;
    for (let i = 0; i < maze.cols * 3; i += 1) run.visited.add(i);
    run.player = {
      x: Math.floor(maze.cols / 3),
      y: Math.floor(maze.rows / 3),
    };
    run.peekUntil = performance.now() + 600000;
    run.moves = 24;
    run.clockStart = performance.now() - 47000;
    refreshHud();
  } else if (shot === 'end') {
    run.data.flies.forEach((fly) => { fly.got = true; });
    run.player = { ...run.data.gate };
    run.moves = run.data.par;
    run.clockStart = performance.now() - 83000;
    finishRun();
  }
}

// render.js reads the run through this shape.
function viewState() {
  return {
    levelData: run.data,
    player: run.player,
    visited: run.visited,
    peekUntil: run.peekUntil,
  };
}

function frame(now) {
  if (run.data) {
    if (run.playing && !run.paused) {
      el('hud-time').textContent = clockText(elapsedNow(now));
    }
    draw(ctx, viewState(), now);
  }
  requestAnimationFrame(frame);
}

if (shot) {
  poseForCamera();
} else {
  run.data = buildLevel(1, 20261212);
  run.visited = new Set([0]);
  refreshHud();
}
requestAnimationFrame(frame);
