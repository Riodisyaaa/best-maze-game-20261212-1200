// Emberwick entry point: wires state, renderer, HUD, input and audio into one loop.
// Screenshot modes (?shot=cover|start|tools|end) stage real gameplay states deterministically.
import { createRun, updateRun, usePickaxe, usePulse, dropChalk, clickPathTo, revealAround, say, burst, arriveAtCell } from "./game-state.js";
import { drawMazeWorld } from "./renderer-maze.js";
import { drawTopBar, drawSidePanel, drawTitleOverlay, drawWonOverlay, drawPausedOrLostOverlay } from "./hud-and-map.js";
import { InputControls, cellAtPixel } from "./input-controls.js";
import { LanternAudio } from "./audio-synth.js";
import { cellKey, DIRS } from "./maze-generator.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const status = document.getElementById("status");
const audio = new LanternAudio();
let run = createRun(0);
let last = performance.now(), frozenNow = null;

function startLevel(index) { run = createRun(index); run.mode = "playing"; say(run, run.level.name + " — find the key, ink the map, reach EXIT.", 4); }
function confirmAction() {
  audio.ensureContext();
  if (run.mode === "title") { run.mode = "playing"; say(run, "Map as you go: pale corridors are explored, ink-blue is unknown.", 4); }
  else if (run.mode === "won") startLevel(run.levelIndex >= 7 ? 0 : run.levelIndex + 1);
  else if (run.mode === "paused") run.mode = "playing";
  else if (run.mode === "lost") startLevel(run.levelIndex);
}
const input = new InputControls(canvas, {
  onAnyKey() { audio.ensureContext(); if (run.mode === "playing") run.pathQueue = []; if (run.mode === "title") confirmAction(); },
  onTool(id) {
    audio.ensureContext();
    if (id === "pause") { if (run.mode === "playing") run.mode = "paused"; else if (run.mode === "paused") run.mode = "playing"; return; }
    if (run.mode !== "playing") { confirmAction(); return; }
    if (id === "pulse") usePulse(run, audio);
    else if (id === "pick") usePickaxe(run, audio);
    else if (id === "chalk") dropChalk(run);
  },
  onRestart() { startLevel(run.levelIndex); },
  onMute() { const m = audio.toggleMute(); say(run, m ? "Sound off." : "Sound on.", 1.6); },
  onConfirm: confirmAction,
  onCanvasClick(px, py) {
    audio.ensureContext();
    if (run.mode !== "playing") { confirmAction(); return; }
    const cell = cellAtPixel(run, px, py);
    if (cell) clickPathTo(run, cell.x, cell.y);
  },
});

// Walk the real solution so staged screenshots show genuine explored map, trail and pickups.
function stageWalk(run, fraction, detourKeys = true) {
  const path = run.maze.solution;
  const stop = Math.max(2, Math.floor(path.length * fraction));
  run.mode = "playing";
  for (let i = 1; i <= stop && i < path.length; i++) {
    const prev = path[i - 1], cur = path[i];
    run.player.face = DIRS.find(d => prev.x + d.dx === cur.x && prev.y + d.dy === cur.y) || run.player.face;
    run.player.x = cur.x; run.player.y = cur.y; run.player.px = cur.x; run.player.py = cur.y;
    run.steps++; run.trail.push(cellKey(cur.x, cur.y));
    revealAround(run, cur.x, cur.y, 3);
    arriveAtCell(run, audio);
    if (run.mode !== "playing") run.mode = "playing";
  }
  if (detourKeys) for (const key of run.maze.keys) revealAround(run, key.x, key.y, 1);
  revealAround(run, run.maze.exit.x, run.maze.exit.y, 1);
}
function stageShot(name) {
  frozenNow = 12.4;
  if (name === "start") { run = createRun(0); run.mode = "title"; run.time = 0; }
  else if (name === "cover") {
    run = createRun(2); stageWalk(run, 0.58);
    run.time = 83; run.score += 640; run.oil = 72;
    // Guarantee the cover shows the key held and gate open, mid-run.
    for (const k of run.maze.keys) if (!k.taken) { k.taken = true; run.keysHeld++; }
    run.chalk.add(cellKey(run.player.x - 1, run.player.y));
    run.pulseAt = run.time - 0.45; run.pulseX = run.player.x; run.pulseY = run.player.y;
    run.exitArrowUntil = run.time + 4;
    say(run, "Key held — EXIT gate OPEN. Pulse arrow points the way; watch the map fill.", 99);
    burst(run, run.player.x, run.player.y, "#ffd34d", 16);
    for (const pt of run.particles) pt.born = run.time - 0.25;
  } else if (name === "tools") {
    run = createRun(3); stageWalk(run, 0.42);
    run.time = 117; run.score += 520; run.oil = 58; run.hearts = 2;
    // Break a real wall beside the player so the shortcut rubble shows.
    const p = run.player;
    for (const d of DIRS) {
      const cell = run.maze.at(p.x, p.y), nx = p.x + d.dx, ny = p.y + d.dy;
      if (cell.walls[d.wall] && nx > 0 && ny > 0 && nx < run.maze.cols - 1 && ny < run.maze.rows - 1) {
        p.face = d; usePickaxe(run, audio); break;
      }
    }
    run.chalk.add(cellKey(p.x, p.y)); run.chalk.add(cellKey(Math.max(0, p.x - 2), p.y));
    run.pulseAt = run.time - 0.55; run.pulseX = p.x; run.pulseY = p.y; run.exitArrowUntil = run.time + 4;
    say(run, "Pickaxe shortcut broken through! Pulse inks the map, chalk marks the dead end.", 99);
  } else if (name === "end") {
    run = createRun(2); stageWalk(run, 0.97);
    run.time = 88; run.score += 900; run.oil = 64;
    for (const k of run.maze.keys) if (!k.taken) { k.taken = true; run.keysHeld++; }
    for (const s of run.maze.stars.slice(0, 4)) if (!s.taken) { s.taken = true; run.starsGot++; }
    run.player.x = run.maze.exit.x; run.player.y = run.maze.exit.y;
    run.player.px = run.player.x; run.player.py = run.player.y;
    revealAround(run, run.player.x, run.player.y, 4);
    run.mode = "playing"; arriveAtCell(run, audio);
    for (const pt of run.particles) pt.born = run.time - 0.3;
  }
}
const shot = new URLSearchParams(location.search).get("shot");
if (shot) stageShot(shot);

function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - last) / 1000); last = nowMs;
  if (!shot) updateRun(run, dt, input.heldDirection(), audio);
  const now = frozenNow ?? nowMs / 1000;
  ctx.fillStyle = "#0b1020"; ctx.fillRect(0, 0, 1280, 800);
  drawTopBar(ctx, run, audio.muted);
  drawMazeWorld(ctx, run, now);
  drawSidePanel(ctx, run, now, input.hoverId);
  if (run.mode === "title") drawTitleOverlay(ctx, run, now);
  else if (run.mode === "won") drawWonOverlay(ctx, run, now);
  else if (run.mode === "paused" || run.mode === "lost") drawPausedOrLostOverlay(ctx, run);
  status.textContent = `${run.level.name}, time ${Math.floor(run.time)} seconds, ${run.steps} steps, keys ${run.keysHeld} of ${run.level.keys}`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
