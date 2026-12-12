// Drawing the maze itself: stone walls, lantern light, exit gate, keys, sentries and chalk.
import { cellKey } from "./maze-generator.js";
import { lanternRadius } from "./game-state.js";

export const VIEW = { x: 24, y: 92, w: 832, h: 684 };
export function cellSizeFor(maze) { return Math.min(VIEW.w / maze.cols, VIEW.h / maze.rows); }
export function mazeOrigin(maze) {
  const cs = cellSizeFor(maze);
  return { cs, ox: VIEW.x + (VIEW.w - cs * maze.cols) / 2, oy: VIEW.y + (VIEW.h - cs * maze.rows) / 2 };
}
export function drawMazeWorld(ctx, run, now) {
  const { maze } = run, { cs, ox, oy } = mazeOrigin(maze);
  const shakeX = run.shake > 0 ? (Math.random() - 0.5) * run.shake * 14 : 0;
  const shakeY = run.shake > 0 ? (Math.random() - 0.5) * run.shake * 14 : 0;
  ctx.save(); ctx.translate(shakeX, shakeY);
  panel(ctx, VIEW.x - 6, VIEW.y - 6, VIEW.w + 12, VIEW.h + 12, "#141b33", "#3b4a7a");
  const p = run.player, radius = lanternRadius(run);
  for (const cell of maze.cells) {
    const x = ox + cell.x * cs, y = oy + cell.y * cs;
    const explored = run.explored.has(cellKey(cell.x, cell.y));
    const dist = Math.hypot(cell.x - p.px, cell.y - p.py);
    const lit = Math.max(0, 1 - dist / (radius + 1.6));
    // Floor: warm parchment where explored, deep ink-blue where the map is still blank.
    ctx.fillStyle = explored ? mix("#39406b", "#9a7648", lit * 0.85) : "#10162b";
    ctx.fillRect(x, y, cs + 0.5, cs + 0.5);
    if (explored && (cell.x + cell.y) % 2 === 0) { ctx.fillStyle = "rgba(255,220,160,0.05)"; ctx.fillRect(x, y, cs, cs); }
    if (run.broken.has(cellKey(cell.x, cell.y))) {
      ctx.fillStyle = "rgba(201,163,122,0.5)";
      for (let i = 0; i < 5; i++) ctx.fillRect(x + ((i * 37) % 10) / 10 * cs, y + ((i * 53) % 10) / 10 * cs, 3, 3);
    }
  }
  drawTrailAndChalk(ctx, run, ox, oy, cs);
  drawExitGate(ctx, run, ox, oy, cs, now);
  for (const t of maze.thorns) if (!t.taken && run.explored.has(cellKey(t.x, t.y))) drawThorns(ctx, ox + (t.x + .5) * cs, oy + (t.y + .5) * cs, cs);
  for (const o of maze.oils) if (!o.taken && run.explored.has(cellKey(o.x, o.y))) drawOilFlask(ctx, ox + (o.x + .5) * cs, oy + (o.y + .5) * cs, cs, now);
  for (const s of maze.stars) if (!s.taken && run.explored.has(cellKey(s.x, s.y))) drawEmberStar(ctx, ox + (s.x + .5) * cs, oy + (s.y + .5) * cs, cs * 0.34, now);
  for (const k of maze.keys) if (!k.taken) drawGoldenKey(ctx, ox + (k.x + .5) * cs, oy + (k.y + .5) * cs, cs, now, run.explored.has(cellKey(k.x, k.y)));
  drawWalls(ctx, run, ox, oy, cs);
  for (const s of run.sentries) if (run.explored.has(cellKey(Math.round(s.px), Math.round(s.py))) || Math.hypot(s.px - p.px, s.py - p.py) < 4)
    drawSentry(ctx, ox + (s.px + .5) * cs, oy + (s.py + .5) * cs, cs, now);
  drawLanternGlow(ctx, run, ox, oy, cs, now);
  drawCartographer(ctx, run, ox, oy, cs, now);
  drawPulseAndArrow(ctx, run, ox, oy, cs);
  drawParticlesAndFloaters(ctx, run, ox, oy, cs);
  ctx.restore();
}
export function panel(ctx, x, y, w, h, fill, stroke) {
  ctx.fillStyle = fill; roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = stroke; ctx.lineWidth = 2; roundRect(ctx, x, y, w, h, 14); ctx.stroke();
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function mix(a, b, t) {
  const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(",")})`;
}
function drawWalls(ctx, run, ox, oy, cs) {
  ctx.lineCap = "round";
  for (const cell of run.maze.cells) {
    const x = ox + cell.x * cs, y = oy + cell.y * cs;
    const explored = run.explored.has(cellKey(cell.x, cell.y));
    const segs = [];
    if (cell.walls[0]) segs.push([x, y, x + cs, y]);
    if (cell.walls[3]) segs.push([x, y, x, y + cs]);
    if (cell.y === run.maze.rows - 1 && cell.walls[2]) segs.push([x, y + cs, x + cs, y + cs]);
    if (cell.x === run.maze.cols - 1 && cell.walls[1]) segs.push([x + cs, y, x + cs, y + cs]);
    for (const [x1, y1, x2, y2] of segs) {
      ctx.strokeStyle = explored ? "#0d1226" : "#0a0f22"; ctx.lineWidth = Math.max(5, cs * 0.24);
      line(ctx, x1, y1, x2, y2);
      ctx.strokeStyle = explored ? "#5b6fb8" : "#26325c"; ctx.lineWidth = Math.max(3, cs * 0.14);
      line(ctx, x1, y1, x2, y2);
      ctx.strokeStyle = explored ? "rgba(190,205,255,0.55)" : "rgba(120,140,210,0.18)"; ctx.lineWidth = 1.4;
      line(ctx, x1, y1 - 1.5, x2, y2 - 1.5);
    }
  }
}
function line(ctx, x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
function drawTrailAndChalk(ctx, run, ox, oy, cs) {
  ctx.fillStyle = "rgba(255,240,200,0.5)";
  for (const k of run.trail.slice(-90)) {
    const [x, y] = k.split(",").map(Number);
    ctx.beginPath(); ctx.arc(ox + (x + .5) * cs, oy + (y + .5) * cs, Math.max(1.6, cs * 0.07), 0, 7); ctx.fill();
  }
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.4; ctx.lineCap = "round";
  for (const k of run.chalk) {
    const [x, y] = k.split(",").map(Number), cx = ox + (x + .5) * cs, cy = oy + (y + .5) * cs, r = cs * 0.24;
    line(ctx, cx - r, cy - r, cx + r, cy + r); line(ctx, cx + r, cy - r, cx - r, cy + r);
  }
}
function drawExitGate(ctx, run, ox, oy, cs, now) {
  const e = run.maze.exit, x = ox + e.x * cs, y = oy + e.y * cs;
  const open = run.keysHeld >= run.level.keys;
  const pulse = 0.75 + Math.sin(now * 4) * 0.25;
  const grad = ctx.createRadialGradient(x + cs / 2, y + cs / 2, 2, x + cs / 2, y + cs / 2, cs * 1.5);
  grad.addColorStop(0, open ? `rgba(124,252,154,${0.75 * pulse})` : `rgba(255,211,77,${0.55 * pulse})`);
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad; ctx.fillRect(x - cs, y - cs, cs * 3, cs * 3);
  ctx.fillStyle = open ? "#1d7a3d" : "#8a6a1d"; roundRect(ctx, x + 3, y + 3, cs - 6, cs - 6, 6); ctx.fill();
  ctx.strokeStyle = open ? "#7CFC9A" : "#ffd34d"; ctx.lineWidth = 3; roundRect(ctx, x + 3, y + 3, cs - 6, cs - 6, 6); ctx.stroke();
  ctx.fillStyle = "#ffffff"; ctx.font = `900 ${Math.max(10, cs * 0.27)}px system-ui,sans-serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(open ? "EXIT" : "🔒", x + cs / 2, y + cs / 2 - (open ? cs * 0.12 : 0));
  if (open) { ctx.font = `700 ${Math.max(9, cs * 0.26)}px system-ui,sans-serif`; ctx.fillText("OPEN →", x + cs / 2, y + cs * 0.72); }
  else { ctx.font = `800 ${Math.max(9, cs * 0.27)}px system-ui,sans-serif`; ctx.fillStyle = "#ffe98a"; ctx.fillText("EXIT", x + cs / 2, y + cs * 0.8); }
}
function drawGoldenKey(ctx, cx, cy, cs, now, explored) {
  const bob = Math.sin(now * 3 + cx) * cs * 0.05;
  ctx.save(); ctx.translate(cx, cy + bob); ctx.rotate(-0.5);
  ctx.globalAlpha = explored ? 1 : 0.35;
  ctx.strokeStyle = "#ffd34d"; ctx.lineWidth = Math.max(3, cs * 0.11); ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(-cs * 0.16, 0, cs * 0.15, 0, 7); ctx.stroke();
  line(ctx, -cs * 0.02, 0, cs * 0.3, 0); line(ctx, cs * 0.2, 0, cs * 0.2, cs * 0.16); line(ctx, cs * 0.3, 0, cs * 0.3, cs * 0.2);
  ctx.restore();
}
export function drawEmberStar(ctx, cx, cy, r, now) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.sin(now * 2 + cx) * 0.25);
  ctx.fillStyle = "#ffe98a"; ctx.strokeStyle = "#d99a16"; ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * 0.45 : r, a = -Math.PI / 2 + i * Math.PI / 5;
    i ? ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad) : ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
}
function drawThorns(ctx, cx, cy, cs) {
  ctx.strokeStyle = "#ff6b81"; ctx.lineWidth = 2.2; ctx.lineCap = "round";
  for (let i = -1; i <= 1; i++) {
    line(ctx, cx + i * cs * 0.22 - cs * 0.14, cy + cs * 0.24, cx + i * cs * 0.22, cy - cs * 0.26);
    line(ctx, cx + i * cs * 0.22 + cs * 0.14, cy + cs * 0.24, cx + i * cs * 0.22, cy - cs * 0.26);
  }
}
function drawOilFlask(ctx, cx, cy, cs, now) {
  ctx.fillStyle = "#ffb35c"; roundRect(ctx, cx - cs * 0.14, cy - cs * 0.1, cs * 0.28, cs * 0.36, 5); ctx.fill();
  ctx.fillStyle = "#fff2cf"; ctx.fillRect(cx - cs * 0.06, cy - cs * 0.24, cs * 0.12, cs * 0.14);
  ctx.fillStyle = `rgba(255,170,60,${0.5 + Math.sin(now * 5) * 0.2})`;
  ctx.beginPath(); ctx.arc(cx, cy + cs * 0.07, cs * 0.08, 0, 7); ctx.fill();
}
function drawSentry(ctx, cx, cy, cs, now) {
  const bob = Math.sin(now * 6 + cx * 0.1) * 2;
  ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.beginPath(); ctx.ellipse(cx, cy + cs * 0.34, cs * 0.3, cs * 0.1, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#3a1440"; roundRect(ctx, cx - cs * 0.3, cy - cs * 0.34 + bob, cs * 0.6, cs * 0.68, cs * 0.24); ctx.fill();
  ctx.strokeStyle = "#c65df0"; ctx.lineWidth = 2.4; roundRect(ctx, cx - cs * 0.3, cy - cs * 0.34 + bob, cs * 0.6, cs * 0.68, cs * 0.24); ctx.stroke();
  ctx.fillStyle = "#ff4d6d";
  ctx.beginPath(); ctx.arc(cx - cs * 0.13, cy - cs * 0.08 + bob, cs * 0.075, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + cs * 0.13, cy - cs * 0.08 + bob, cs * 0.075, 0, 7); ctx.fill();
  ctx.strokeStyle = "#ff8fa3"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy + cs * 0.16 + bob, cs * 0.13, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.fillStyle = "#c65df0";
  ctx.beginPath(); ctx.moveTo(cx - cs * 0.3, cy - cs * 0.3 + bob); ctx.lineTo(cx - cs * 0.42, cy - cs * 0.52 + bob); ctx.lineTo(cx - cs * 0.12, cy - cs * 0.38 + bob); ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx + cs * 0.3, cy - cs * 0.3 + bob); ctx.lineTo(cx + cs * 0.42, cy - cs * 0.52 + bob); ctx.lineTo(cx + cs * 0.12, cy - cs * 0.38 + bob); ctx.fill();
}
function drawLanternGlow(ctx, run, ox, oy, cs, now) {
  const p = run.player, cx = ox + (p.px + .5) * cs, cy = oy + (p.py + .5) * cs;
  const flicker = 1 + Math.sin(now * 9) * 0.03 + Math.sin(now * 23) * 0.02;
  const r = cs * (lanternRadius(run) + 1.15) * flicker;
  const grad = ctx.createRadialGradient(cx, cy, cs * 0.2, cx, cy, r);
  grad.addColorStop(0, "rgba(255,196,86,0.34)"); grad.addColorStop(0.55, "rgba(255,150,50,0.13)"); grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
}
function drawCartographer(ctx, run, ox, oy, cs, now) {
  const p = run.player;
  let cx = ox + (p.px + .5) * cs, cy = oy + (p.py + .5) * cs;
  if (p.bump > 0) { cx += p.face.dx * cs * 0.12 * (p.bump / 0.18); cy += p.face.dy * cs * 0.12 * (p.bump / 0.18); }
  const bob = p.moving ? Math.abs(Math.sin(now * 16)) * cs * 0.07 : Math.sin(now * 3) * 1.4;
  if (p.invuln > 0 && Math.floor(now * 10) % 2 === 0) ctx.globalAlpha = 0.45;
  ctx.fillStyle = "rgba(0,0,0,0.4)"; ctx.beginPath(); ctx.ellipse(cx, cy + cs * 0.36, cs * 0.3, cs * 0.1, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#0f766e"; roundRect(ctx, cx - cs * 0.27, cy - cs * 0.08 - bob, cs * 0.54, cs * 0.46, cs * 0.18); ctx.fill();
  ctx.strokeStyle = "#5eead4"; ctx.lineWidth = 2.2; roundRect(ctx, cx - cs * 0.27, cy - cs * 0.08 - bob, cs * 0.54, cs * 0.46, cs * 0.18); ctx.stroke();
  ctx.fillStyle = "#f2c79b"; ctx.beginPath(); ctx.arc(cx, cy - cs * 0.24 - bob, cs * 0.22, 0, 7); ctx.fill();
  ctx.fillStyle = "#134e4a"; ctx.beginPath(); ctx.arc(cx, cy - cs * 0.31 - bob, cs * 0.24, Math.PI, 0); ctx.fill();
  ctx.fillRect(cx - cs * 0.32, cy - cs * 0.33 - bob, cs * 0.64, cs * 0.07);
  ctx.fillStyle = "#17301f";
  ctx.beginPath(); ctx.arc(cx - cs * 0.08 + p.face.dx * 2, cy - cs * 0.22 - bob + p.face.dy * 2, 2.1, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + cs * 0.08 + p.face.dx * 2, cy - cs * 0.22 - bob + p.face.dy * 2, 2.1, 0, 7); ctx.fill();
  // The lantern, held toward the facing direction.
  const lx = cx + p.face.dx * cs * 0.42 + (p.face.dy !== 0 ? cs * 0.3 : 0);
  const ly = cy + p.face.dy * cs * 0.34 + cs * 0.08 - bob;
  ctx.fillStyle = "#3f2d12"; roundRect(ctx, lx - cs * 0.13, ly - cs * 0.17, cs * 0.26, cs * 0.34, 4); ctx.fill();
  ctx.fillStyle = "#ffd34d"; roundRect(ctx, lx - cs * 0.09, ly - cs * 0.11, cs * 0.18, cs * 0.22, 3); ctx.fill();
  ctx.fillStyle = "#fff7d6"; ctx.beginPath(); ctx.arc(lx, ly, cs * 0.055, 0, 7); ctx.fill();
  ctx.globalAlpha = 1;
}
function drawPulseAndArrow(ctx, run, ox, oy, cs) {
  const age = run.time - run.pulseAt;
  if (age >= 0 && age < 1.1) {
    ctx.strokeStyle = `rgba(94,234,212,${0.85 - age * 0.7})`; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(ox + (run.pulseX + .5) * cs, oy + (run.pulseY + .5) * cs, age * cs * 6, 0, 7); ctx.stroke();
    ctx.strokeStyle = `rgba(255,211,77,${0.6 - age * 0.45})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ox + (run.pulseX + .5) * cs, oy + (run.pulseY + .5) * cs, age * cs * 4.2, 0, 7); ctx.stroke();
  }
  if (run.time < run.exitArrowUntil) {
    const p = run.player, e = run.maze.exit;
    const cx = ox + (p.px + .5) * cs, cy = oy + (p.py + .5) * cs;
    const a = Math.atan2(e.y - p.py, e.x - p.px);
    ctx.save(); ctx.translate(cx + Math.cos(a) * cs * 0.95, cy + Math.sin(a) * cs * 0.95); ctx.rotate(a);
    ctx.fillStyle = "#ffd34d"; ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-9, -10); ctx.lineTo(-4, 0); ctx.lineTo(-9, 10); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}
function drawParticlesAndFloaters(ctx, run, ox, oy, cs) {
  for (const pt of run.particles) {
    const age = run.time - pt.born;
    ctx.globalAlpha = Math.max(0, 1 - age / pt.life); ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(ox + (pt.x + .5 + pt.vx * age) * cs, oy + (pt.y + .5 + pt.vy * age + age * age * 1.4) * cs, 3.2, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1; ctx.textAlign = "center"; ctx.font = "800 15px system-ui,sans-serif";
  for (const f of run.floaters) {
    const age = run.time - f.born;
    ctx.globalAlpha = Math.max(0, 1 - age / 1.6); ctx.fillStyle = f.color;
    ctx.fillText(f.text, ox + (f.x + .5) * cs, oy + (f.y + .1) * cs - age * 34);
  }
  ctx.globalAlpha = 1;
}
