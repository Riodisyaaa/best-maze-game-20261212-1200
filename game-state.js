// Run state and rules: movement, tools that change the route, hazards that make wrong turns cost.
import { generateMaze, findPath, openNeighbours, cellKey, DIRS } from "./maze-generator.js";
import { levelAt } from "./level-definitions.js";

export function createRun(levelIndex) {
  const level = levelAt(levelIndex);
  const maze = generateMaze(level);
  const run = {
    levelIndex, level, maze, mode: "title", time: 0, steps: 0, score: 0,
    hearts: 3, oil: 100, keysHeld: 0, starsGot: 0, picks: level.picks, pulses: level.pulses,
    player: { x: maze.start.x, y: maze.start.y, px: maze.start.x, py: maze.start.y, face: DIRS[1], moving: null, bump: 0, invuln: 0 },
    explored: new Set(), trail: [], chalk: new Set(), broken: new Set(),
    sentries: maze.sentrySpawns.map(s => ({ x: s.x, y: s.y, px: s.x, py: s.y, moving: null, wait: 0 })),
    message: "Find the key, then reach the glowing EXIT gate.", messageUntil: 6,
    pulseAt: -9, pulseX: 0, pulseY: 0, exitArrowUntil: 0, shake: 0, particles: [], floaters: [],
    pathQueue: [], finishedAt: 0, rating: 0, checkpoint: { ...maze.start },
  };
  revealAround(run, run.player.x, run.player.y, 3);
  return run;
}
export function lanternRadius(run) { return run.oil > 25 ? 3 : run.oil > 0 ? 2 : 1; }
export function revealAround(run, cx, cy, radius) {
  for (let y = cy - radius; y <= cy + radius; y++)
    for (let x = cx - radius; x <= cx + radius; x++)
      if (x >= 0 && y >= 0 && x < run.maze.cols && y < run.maze.rows &&
          Math.hypot(x - cx, y - cy) <= radius + 0.4) run.explored.add(cellKey(x, y));
}
export function exploredPercent(run) {
  return Math.round(100 * run.explored.size / (run.maze.cols * run.maze.rows));
}
export function say(run, text, seconds = 3.2) { run.message = text; run.messageUntil = run.time + seconds; }
export function addFloater(run, x, y, text, color) { run.floaters.push({ x, y, text, color, born: run.time }); }
export function burst(run, x, y, color, count = 18) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, v = 0.6 + Math.random() * 2.2;
    run.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.7, born: run.time, life: 0.7 + Math.random() * 0.6, color });
  }
}
export function tryStep(run, dir, audio) {
  const p = run.player;
  p.face = dir;
  const cell = run.maze.at(p.x, p.y);
  if (cell.walls[dir.wall]) {
    p.bump = 0.18; run.shake = Math.max(run.shake, 0.12); audio.bumpWall();
    say(run, run.picks > 0 ? "Solid wall. Press X to spend a pickaxe and break through." : "Solid wall — dead end. The map remembers it.", 2.2);
    return false;
  }
  p.moving = { fromX: p.x, fromY: p.y, toX: p.x + dir.dx, toY: p.y + dir.dy, t: 0 };
  p.x += dir.dx; p.y += dir.dy; run.steps++;
  run.trail.push(cellKey(p.x, p.y)); if (run.trail.length > 400) run.trail.shift();
  audio.step();
  return true;
}
export function arriveAtCell(run, audio) {
  const p = run.player, maze = run.maze;
  revealAround(run, p.x, p.y, lanternRadius(run));
  for (const key of maze.keys) if (!key.taken && key.x === p.x && key.y === p.y) {
    key.taken = true; run.keysHeld++; run.checkpoint = { x: p.x, y: p.y }; run.score += 250;
    burst(run, p.x, p.y, "#ffd34d", 22); addFloater(run, p.x, p.y, "KEY +250", "#ffd34d"); audio.collectKey();
    say(run, run.keysHeld >= run.level.keys ? "All keys held — the EXIT gate is open. Follow the gold glow!" :
      `Key ${run.keysHeld}/${run.level.keys}. The gate still needs ${run.level.keys - run.keysHeld} more.`, 3.6);
    if (run.keysHeld >= run.level.keys) audio.unlock();
  }
  for (const star of maze.stars) if (!star.taken && star.x === p.x && star.y === p.y) {
    star.taken = true; run.starsGot++; run.score += 150;
    burst(run, p.x, p.y, "#ffe98a", 14); addFloater(run, p.x, p.y, "EMBER STAR +150", "#ffe98a"); audio.collectStar();
  }
  for (const oil of maze.oils) if (!oil.taken && oil.x === p.x && oil.y === p.y) {
    oil.taken = true; run.oil = Math.min(100, run.oil + 55);
    addFloater(run, p.x, p.y, "LANTERN OIL +55", "#ffb35c"); audio.collectStar();
    say(run, "Oil flask: your lantern burns bright again.", 2.4);
  }
  for (const thorn of maze.thorns) if (!thorn.taken && thorn.x === p.x && thorn.y === p.y) {
    thorn.taken = true; run.time += 3; run.score = Math.max(0, run.score - 60); run.shake = 0.3;
    burst(run, p.x, p.y, "#ff6b81", 12); addFloater(run, p.x, p.y, "THORNS +3s", "#ff8fa3"); audio.thorn();
    say(run, "Thorn patch! A wrong turn costs 3 seconds and 60 points.", 3);
  }
  if (p.x === maze.exit.x && p.y === maze.exit.y) {
    if (run.keysHeld >= run.level.keys) finishLevel(run, audio);
    else { say(run, `The EXIT gate is locked — ${run.level.keys - run.keysHeld} key(s) still hidden in dead ends.`, 3.4); audio.bumpWall(); }
  }
}
export function finishLevel(run, audio) {
  run.mode = "won"; run.finishedAt = run.time;
  const timeBonus = Math.max(0, Math.round((run.level.par * 1.6 - run.time) * 8));
  const stepBonus = Math.max(0, 600 - run.steps * 2);
  run.score += 1000 + timeBonus + stepBonus + run.hearts * 200;
  run.rating = run.time <= run.level.par && run.hearts === 3 ? 3 : run.time <= run.level.par * 1.5 ? 2 : 1;
  burst(run, run.maze.exit.x, run.maze.exit.y, "#7CFC9A", 46);
  burst(run, run.player.x, run.player.y, "#ffd34d", 30);
  audio.winFanfare();
}
export function usePickaxe(run, audio) {
  const p = run.player, dir = p.face;
  const cell = run.maze.at(p.x, p.y);
  const nx = p.x + dir.dx, ny = p.y + dir.dy;
  if (run.picks <= 0) { say(run, "No pickaxes left. Dead ends hide the good stuff — check the map.", 2.6); return; }
  if (!cell.walls[dir.wall]) { say(run, "That way is already open — save the pickaxe.", 2.2); return; }
  if (nx < 0 || ny < 0 || nx >= run.maze.cols || ny >= run.maze.rows) { say(run, "The outer wall of Emberwick cannot be broken.", 2.4); return; }
  run.picks--; cell.walls[dir.wall] = false; run.maze.at(nx, ny).walls[dir.opposite] = false;
  run.broken.add(cellKey(nx, ny)); run.shake = 0.35; run.score = Math.max(0, run.score - 40);
  burst(run, (p.x + nx) / 2, (p.y + ny) / 2, "#c9a37a", 20); audio.breakWall();
  revealAround(run, nx, ny, 2);
  say(run, `Wall broken! A shortcut of your own making. Pickaxes left: ${run.picks}.`, 3);
}
export function usePulse(run, audio) {
  if (run.pulses <= 0) { say(run, "No reveal pulses left. Chalk (C) and the filling map must do.", 2.6); return; }
  run.pulses--; run.pulseAt = run.time; run.pulseX = run.player.x; run.pulseY = run.player.y;
  run.exitArrowUntil = run.time + 4;
  revealAround(run, run.player.x, run.player.y, 6);
  audio.pulse();
  say(run, "Reveal pulse! Nearby corridors ink themselves onto your map; gold arrow points to EXIT.", 3.4);
}
export function dropChalk(run) {
  const k = cellKey(run.player.x, run.player.y);
  if (run.chalk.has(k)) run.chalk.delete(k); else run.chalk.add(k);
  say(run, run.chalk.has(k) ? "Chalk X dropped — mark dead ends so you never re-walk them." : "Chalk mark rubbed out.", 2.2);
}
export function clickPathTo(run, tx, ty) {
  const path = findPath(run.maze.cells, run.maze.cols, run.maze.rows, run.player, { x: tx, y: ty });
  if (path.length > 1) { run.pathQueue = path.slice(1); say(run, `Path inked: ${path.length - 1} steps. Any key takes back control.`, 2.2); }
}
export function updateRun(run, dt, heldDir, audio) {
  if (run.mode !== "playing") return;
  run.time += dt;
  run.oil = Math.max(0, run.oil - dt * 0.55);
  const p = run.player;
  p.invuln = Math.max(0, p.invuln - dt); p.bump = Math.max(0, p.bump - dt);
  run.shake = Math.max(0, run.shake - dt);
  if (p.moving) {
    p.moving.t += dt * 6.4;
    const t = Math.min(1, p.moving.t), ease = t * t * (3 - 2 * t);
    p.px = p.moving.fromX + (p.moving.toX - p.moving.fromX) * ease;
    p.py = p.moving.fromY + (p.moving.toY - p.moving.fromY) * ease;
    if (t >= 1) { p.px = p.x; p.py = p.y; p.moving = null; arriveAtCell(run, audio); }
  } else if (heldDir) tryStep(run, heldDir, audio);
  else if (run.pathQueue.length) {
    const next = run.pathQueue.shift();
    const dir = DIRS.find(d => p.x + d.dx === next.x && p.y + d.dy === next.y);
    if (dir && !tryStep(run, dir, audio)) run.pathQueue = [];
  }
  updateSentries(run, dt, audio);
  run.particles = run.particles.filter(pt => run.time - pt.born < pt.life);
  run.floaters = run.floaters.filter(f => run.time - f.born < 1.6);
}
function updateSentries(run, dt, audio) {
  for (const s of run.sentries) {
    if (s.moving) {
      s.moving.t += dt * 2.5;
      const t = Math.min(1, s.moving.t);
      s.px = s.moving.fromX + (s.moving.toX - s.moving.fromX) * t;
      s.py = s.moving.fromY + (s.moving.toY - s.moving.fromY) * t;
      if (t >= 1) { s.px = s.x; s.py = s.y; s.moving = null; s.wait = 0.25; }
    } else {
      s.wait -= dt;
      if (s.wait <= 0) {
        const options = openNeighbours(run.maze.cells, run.maze.cols, run.maze.rows, s);
        // Sentries drift toward the lantern when close: a wrong turn can meet one head-on.
        options.sort((a, b) => Math.hypot(a.x - run.player.x, a.y - run.player.y) - Math.hypot(b.x - run.player.x, b.y - run.player.y));
        const near = Math.hypot(s.x - run.player.x, s.y - run.player.y) <= 4;
        const pick = near && options.length ? options[0] : options[Math.floor(Math.random() * options.length)];
        if (pick) { s.moving = { fromX: s.x, fromY: s.y, toX: pick.x, toY: pick.y, t: 0 }; s.x = pick.x; s.y = pick.y; }
      }
    }
    const p = run.player;
    if (p.invuln <= 0 && Math.hypot(s.px - p.px, s.py - p.py) < 0.45) {
      run.hearts--; p.invuln = 2; run.shake = 0.5; audio.hurt();
      burst(run, p.x, p.y, "#ff6b81", 24);
      if (run.hearts <= 0) { run.mode = "lost"; say(run, "The lantern goes out…", 4); }
      else {
        p.x = run.checkpoint.x; p.y = run.checkpoint.y; p.px = p.x; p.py = p.y; p.moving = null; run.pathQueue = [];
        say(run, `A sentry caught you! Back to your last key. Hearts left: ${run.hearts}.`, 3.6);
      }
    }
  }
}
