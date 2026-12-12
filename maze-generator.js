// Maze carving (recursive backtracker + braided loops), placement and breadth-first pathfinding.
import { makeSeededRandom, shuffleInPlace } from "./seeded-random.js";
export const DIRS = [
  { name: "north", dx: 0, dy: -1, wall: 0, opposite: 2 },
  { name: "east", dx: 1, dy: 0, wall: 1, opposite: 3 },
  { name: "south", dx: 0, dy: 1, wall: 2, opposite: 0 },
  { name: "west", dx: -1, dy: 0, wall: 3, opposite: 1 },
];
export function cellKey(x, y) { return x + "," + y; }
export function generateMaze(level) {
  const rng = makeSeededRandom(level.seed);
  const { cols, rows } = level;
  const cells = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++)
    cells.push({ x, y, walls: [true, true, true, true], visited: false });
  const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows) ? null : cells[y * cols + x];
  const stack = [at(0, rows - 1)];
  stack[0].visited = true;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = DIRS.filter(d => { const n = at(cur.x + d.dx, cur.y + d.dy); return n && !n.visited; });
    if (!options.length) { stack.pop(); continue; }
    const dir = options[Math.floor(rng() * options.length)];
    const next = at(cur.x + dir.dx, cur.y + dir.dy);
    cur.walls[dir.wall] = false; next.walls[dir.opposite] = false; next.visited = true;
    stack.push(next);
  }
  // Braid in loops so a chase or a broken wall can genuinely change the route.
  let braided = 0, guard = 0;
  while (braided < level.loops && guard++ < 600) {
    const c = cells[Math.floor(rng() * cells.length)];
    const dir = DIRS[Math.floor(rng() * 4)];
    const n = at(c.x + dir.dx, c.y + dir.dy);
    if (n && c.walls[dir.wall]) { c.walls[dir.wall] = false; n.walls[dir.opposite] = false; braided++; }
  }
  const start = { x: 0, y: rows - 1 };
  const dist = bfsDistances(cells, cols, rows, start);
  let exit = start, best = -1;
  for (const c of cells) { const d = dist.get(cellKey(c.x, c.y)) ?? 0; if (d > best) { best = d; exit = { x: c.x, y: c.y }; } }
  const deadEnds = cells.filter(c => c.walls.filter(w => !w).length === 1 &&
    !(c.x === start.x && c.y === start.y) && !(c.x === exit.x && c.y === exit.y));
  shuffleInPlace(rng, deadEnds);
  const taken = new Set([cellKey(start.x, start.y), cellKey(exit.x, exit.y)]);
  const place = (count, pool) => {
    const out = [];
    for (const c of pool) {
      if (out.length >= count) break;
      const k = cellKey(c.x, c.y);
      if (!taken.has(k)) { taken.add(k); out.push({ x: c.x, y: c.y, taken: false }); }
    }
    return out;
  };
  const shuffled = shuffleInPlace(rng, [...cells]);
  const far = shuffled.filter(c => (dist.get(cellKey(c.x, c.y)) ?? 0) > best * 0.35);
  const keys = place(level.keys, [...deadEnds, ...far]);
  const stars = place(level.stars, [...deadEnds, ...far]);
  const oils = place(2, far);
  const thorns = place(level.thorns, shuffled.filter(c => (dist.get(cellKey(c.x, c.y)) ?? 0) > 4));
  const sentrySpawns = place(level.sentries, far.filter(c => (dist.get(cellKey(c.x, c.y)) ?? 0) > best * 0.45));
  return { cols, rows, cells, at, start, exit, keys, stars, oils, thorns, sentrySpawns, solution: findPath(cells, cols, rows, start, exit), rng };
}
export function openNeighbours(cells, cols, rows, cell) {
  const out = [];
  for (const d of DIRS) {
    const nx = cell.x + d.dx, ny = cell.y + d.dy;
    if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
    if (!cells[cell.y * cols + cell.x].walls[d.wall]) out.push({ x: nx, y: ny, dir: d });
  }
  return out;
}
export function bfsDistances(cells, cols, rows, from) {
  const dist = new Map([[cellKey(from.x, from.y), 0]]);
  const queue = [from];
  while (queue.length) {
    const cur = queue.shift();
    for (const n of openNeighbours(cells, cols, rows, cur)) {
      const k = cellKey(n.x, n.y);
      if (!dist.has(k)) { dist.set(k, dist.get(cellKey(cur.x, cur.y)) + 1); queue.push(n); }
    }
  }
  return dist;
}
export function findPath(cells, cols, rows, from, to) {
  const prev = new Map([[cellKey(from.x, from.y), null]]);
  const queue = [from];
  while (queue.length) {
    const cur = queue.shift();
    if (cur.x === to.x && cur.y === to.y) break;
    for (const n of openNeighbours(cells, cols, rows, cur)) {
      const k = cellKey(n.x, n.y);
      if (!prev.has(k)) { prev.set(k, cur); queue.push({ x: n.x, y: n.y }); }
    }
  }
  if (!prev.has(cellKey(to.x, to.y))) return [];
  const path = []; let cur = { x: to.x, y: to.y };
  while (cur) { path.unshift(cur); cur = prev.get(cellKey(cur.x, cur.y)); }
  return path;
}
