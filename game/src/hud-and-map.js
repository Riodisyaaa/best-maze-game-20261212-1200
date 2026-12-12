// Side panel: timer, steps, score, tools, legend, and the map that fills as you explore.
import { panel, roundRect, drawEmberStar } from "./renderer-maze.js";
import { cellKey } from "./maze-generator.js";
import { formatClock } from "./level-definitions.js";
import { exploredPercent } from "./game-state.js";

export const BUTTONS = [
  { id: "pulse", label: "◉ PULSE [Space]", x: 892, y: 566, w: 168, h: 40 },
  { id: "pick", label: "⛏ BREAK [X]", x: 1072, y: 566, w: 168, h: 40 },
  { id: "chalk", label: "✕ CHALK [C]", x: 892, y: 614, w: 168, h: 40 },
  { id: "pause", label: "❚❚ PAUSE [P]", x: 1072, y: 614, w: 168, h: 40 },
];
export function drawTopBar(ctx, run, muted) {
  const grad = ctx.createLinearGradient(0, 0, 1280, 84);
  grad.addColorStop(0, "#18224a"); grad.addColorStop(0.6, "#241a45"); grad.addColorStop(1, "#3a2418");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 1280, 84);
  ctx.fillStyle = "#ffd34d"; ctx.font = "900 34px Georgia,serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillText("🏮 EMBERWICK", 26, 34);
  ctx.fillStyle = "#cdd8ff"; ctx.font = "600 16px system-ui,sans-serif";
  ctx.fillText("The Lantern Cartographer — ink the map, dodge sentries, open the EXIT gate", 28, 64);
  ctx.textAlign = "right"; ctx.fillStyle = "#ffffff"; ctx.font = "800 20px system-ui,sans-serif";
  ctx.fillText(run.level.name, 1252, 30);
  ctx.fillStyle = "#9fb2e8"; ctx.font = "600 15px system-ui,sans-serif";
  ctx.fillText(`Par ${formatClock(run.level.par)} · Sound ${muted ? "OFF [M]" : "ON [M]"} · Restart [R]`, 1252, 60);
}
export function drawSidePanel(ctx, run, now, hoverId) {
  panel(ctx, 880, 92, 376, 684, "#141b33", "#3b4a7a");
  statBox(ctx, 896, 108, 168, "⏱ TIME", formatClock(run.time), run.time <= run.level.par ? "#7CFC9A" : "#ffb35c");
  statBox(ctx, 1076, 108, 164, "👣 STEPS", String(run.steps), "#ffffff");
  statBox(ctx, 896, 176, 168, "★ SCORE", String(run.score), "#ffd34d");
  statBox(ctx, 1076, 176, 164, "🗝 KEYS", `${run.keysHeld} / ${run.level.keys}`, run.keysHeld >= run.level.keys ? "#7CFC9A" : "#ffe98a");
  // Hearts and lantern oil.
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.font = "800 16px system-ui,sans-serif"; ctx.fillStyle = "#ffb3c1";
  ctx.fillText("♥".repeat(run.hearts) + "♡".repeat(Math.max(0, 3 - run.hearts)) + "  hearts", 898, 262);
  ctx.fillStyle = "#ffd9a0"; ctx.fillText("🏮 oil", 1080, 262);
  ctx.fillStyle = "#2a3358"; roundRect(ctx, 1132, 252, 108, 16, 8); ctx.fill();
  ctx.fillStyle = run.oil > 25 ? "#ffb35c" : "#ff6b81"; roundRect(ctx, 1132, 252, Math.max(4, 108 * run.oil / 100), 16, 8); ctx.fill();
  drawFillingMap(ctx, run, now);
  drawToolsAndLegend(ctx, run, hoverId);
}
function statBox(ctx, x, y, w, label, value, color) {
  panel(ctx, x, y, w, 58, "#1c2650", "#46579c");
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#9fb2e8"; ctx.font = "800 14px system-ui,sans-serif"; ctx.fillText(label, x + 14, y + 17);
  ctx.fillStyle = color; ctx.font = "900 27px system-ui,sans-serif"; ctx.fillText(value, x + 14, y + 42);
}
export function drawFillingMap(ctx, run, now) {
  const x = 896, y = 292, w = 344, h = 196;
  panel(ctx, x, y, w, h, "#0d1330", "#46579c");
  ctx.fillStyle = "#ffffff"; ctx.font = "900 17px system-ui,sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillText("🗺 MAP (fills as you go)", x + 14, y + 20);
  ctx.fillStyle = "#7CFC9A"; ctx.textAlign = "right"; ctx.fillText(exploredPercent(run) + "% inked", x + w - 14, y + 20);
  const maze = run.maze, cs = Math.min((w - 28) / maze.cols, (h - 56) / maze.rows);
  const ox = x + (w - cs * maze.cols) / 2, oy = y + 38 + (h - 48 - cs * maze.rows) / 2;
  for (const cell of maze.cells) {
    const cx = ox + cell.x * cs, cy = oy + cell.y * cs;
    const seen = run.explored.has(cellKey(cell.x, cell.y));
    ctx.fillStyle = seen ? "#e8d9ae" : "#1a2247";
    ctx.fillRect(cx, cy, cs - 0.6, cs - 0.6);
    if (seen) {
      ctx.strokeStyle = "#5a4a2a"; ctx.lineWidth = Math.max(1, cs * 0.16);
      ctx.beginPath();
      if (cell.walls[0]) { ctx.moveTo(cx, cy); ctx.lineTo(cx + cs, cy); }
      if (cell.walls[3]) { ctx.moveTo(cx, cy); ctx.lineTo(cx, cy + cs); }
      if (cell.walls[2]) { ctx.moveTo(cx, cy + cs); ctx.lineTo(cx + cs, cy + cs); }
      if (cell.walls[1]) { ctx.moveTo(cx + cs, cy); ctx.lineTo(cx + cs, cy + cs); }
      ctx.stroke();
    }
  }
  ctx.fillStyle = "rgba(15,118,110,0.55)";
  for (const k of run.trail) { const [tx, ty] = k.split(",").map(Number); ctx.fillRect(ox + tx * cs + cs * 0.3, oy + ty * cs + cs * 0.3, cs * 0.4, cs * 0.4); }
  for (const k of maze.keys) if (!k.taken) { ctx.fillStyle = "#d99a16"; ctx.beginPath(); ctx.arc(ox + (k.x + .5) * cs, oy + (k.y + .5) * cs, Math.max(2.4, cs * 0.3), 0, 7); ctx.fill(); }
  const e = maze.exit, blink = 0.6 + Math.sin(now * 5) * 0.4;
  ctx.fillStyle = run.keysHeld >= run.level.keys ? `rgba(46,204,113,${blink})` : `rgba(255,211,77,${blink})`;
  ctx.fillRect(ox + e.x * cs - 1, oy + e.y * cs - 1, cs + 2, cs + 2);
  ctx.fillStyle = "#0b1020"; ctx.font = `900 ${Math.max(8, cs * 0.72)}px system-ui,sans-serif`; ctx.textAlign = "center";
  ctx.fillText("E", ox + (e.x + .5) * cs, oy + (e.y + .55) * cs);
  const p = run.player;
  ctx.fillStyle = "#0f766e"; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(ox + (p.px + .5) * cs, oy + (p.py + .5) * cs, Math.max(3.4, cs * 0.42), 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#cdd8ff"; ctx.font = "600 13px system-ui,sans-serif"; ctx.textAlign = "left";
  ctx.fillText("● you   E = EXIT gate   ● gold = key   pale = explored", x + 14, y + h - 12);
}
function drawToolsAndLegend(ctx, run, hoverId) {
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff"; ctx.font = "900 16px system-ui,sans-serif";
  ctx.fillText(`TOOLS  ⛏ pickaxe ×${run.picks}   ◉ pulse ×${run.pulses}   ✕ chalk ${run.chalk.size}`, 896, 510);
  ctx.fillStyle = "#cdd8ff"; ctx.font = "600 14.5px system-ui,sans-serif";
  wrapText(ctx, run.time < run.messageUntil ? run.message : "WASD / arrows move · click a corridor to ink a path · Shift is not needed, your feet are quick.", 896, 534, 344, 19, 2);
  for (const b of BUTTONS) {
    const active = hoverId === b.id;
    panel(ctx, b.x, b.y, b.w, b.h, active ? "#2c3a75" : "#1c2650", active ? "#ffd34d" : "#46579c");
    ctx.fillStyle = "#ffffff"; ctx.font = "800 15px system-ui,sans-serif"; ctx.textAlign = "center";
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
  }
  ctx.textAlign = "left"; ctx.fillStyle = "#9fb2e8"; ctx.font = "600 13.5px system-ui,sans-serif";
  ctx.fillText("★ star +150   🌵 thorns +3s   👁 sentry = −1 heart", 896, 682);
  ctx.fillText("Dead ends hide keys & stars. Wrong turns cost time —", 896, 704);
  ctx.fillText("but a pickaxe or pulse can rewrite the route.", 896, 724);
  ctx.fillStyle = "#ffd34d"; ctx.font = "800 14px system-ui,sans-serif";
  ctx.fillText(run.keysHeld >= run.level.keys ? "➜ EXIT GATE OPEN — go, cartographer!" : `➜ Find ${run.level.keys - run.keysHeld} more key(s) to open EXIT`, 896, 752);
}
export function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(" "); let line = "", lines = 0;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxWidth && line) {
      ctx.fillText(line.trim(), x, y + lines * lineHeight); lines++; line = "";
      if (lines >= maxLines) return;
    }
    line += word + " ";
  }
  if (line.trim() && lines < maxLines) ctx.fillText(line.trim(), x, y + lines * lineHeight);
}
export function drawTitleOverlay(ctx, run, now) {
  dim(ctx, 0.62);
  panel(ctx, 150, 150, 600, 500, "rgba(16,22,48,0.96)", "#ffd34d");
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffd34d"; ctx.font = "900 52px Georgia,serif"; ctx.fillText("🏮 EMBERWICK", 450, 212);
  ctx.fillStyle = "#ffffff"; ctx.font = "700 21px system-ui,sans-serif";
  ctx.fillText("The Lantern Cartographer", 450, 252);
  ctx.fillStyle = "#cdd8ff"; ctx.font = "600 17px system-ui,sans-serif";
  const lines = [
    "Explore a living maze by lantern light. Your MAP fills",
    "as you walk — dead ends hide keys and ember stars.",
    "Open the glowing EXIT gate before sentries catch you.",
    "",
    "WASD / Arrows — move        Click — ink a path there",
    "SPACE — reveal pulse        X — break a wall (pickaxe)",
    "C — chalk mark              P — pause   R — restart   M — mute",
    "",
    "8 depths, each bigger, with more sentries, thorns & locks.",
  ];
  lines.forEach((l, i) => ctx.fillText(l, 450, 300 + i * 27));
  const pulse = 0.85 + Math.sin(now * 4) * 0.15;
  ctx.fillStyle = `rgba(255,211,77,${pulse})`; roundRect(ctx, 300, 566, 300, 54, 12); ctx.fill();
  ctx.fillStyle = "#241a05"; ctx.font = "900 22px system-ui,sans-serif"; ctx.fillText("▶  START MAPPING", 450, 594);
}
export function drawWonOverlay(ctx, run, now) {
  dim(ctx, 0.55);
  panel(ctx, 190, 170, 520, 450, "rgba(13,38,28,0.97)", "#7CFC9A");
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#7CFC9A"; ctx.font = "900 44px Georgia,serif"; ctx.fillText("EXIT REACHED!", 450, 232);
  ctx.fillStyle = "#ffffff"; ctx.font = "700 20px system-ui,sans-serif";
  ctx.fillText(run.level.name + " — map inked " + exploredPercent(run) + "%", 450, 276);
  for (let i = 0; i < 3; i++) drawEmberStar(ctx, 390 + i * 60, 326, i < run.rating ? 24 : 13, now + i);
  ctx.fillStyle = "#ffd34d"; ctx.font = "800 17px system-ui,sans-serif";
  ctx.fillText(run.rating + " / 3 star rating", 450, 362);
  ctx.fillStyle = "#e6fff0"; ctx.font = "700 21px system-ui,sans-serif";
  const rows = [
    `⏱ Time  ${formatClock(run.finishedAt)}   (par ${formatClock(run.level.par)})`,
    `👣 Steps  ${run.steps}        🗝 Keys  ${run.keysHeld}/${run.level.keys}`,
    `★ Ember stars  ${run.starsGot}/${run.level.stars}     ♥ Hearts  ${run.hearts}/3`,
    `SCORE  ${run.score}`,
  ];
  rows.forEach((r, i) => ctx.fillText(r, 450, 382 + i * 38));
  ctx.fillStyle = "#7CFC9A"; roundRect(ctx, 300, 540, 300, 52, 12); ctx.fill();
  ctx.fillStyle = "#06240f"; ctx.font = "900 21px system-ui,sans-serif";
  ctx.fillText(run.levelIndex >= 7 ? "▶  PLAY AGAIN" : "▶  NEXT DEPTH  [Enter]", 450, 567);
}
export function drawPausedOrLostOverlay(ctx, run) {
  dim(ctx, 0.6);
  panel(ctx, 230, 250, 440, 280, "rgba(16,22,48,0.97)", run.mode === "lost" ? "#ff6b81" : "#9fb2e8");
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = run.mode === "lost" ? "#ff8fa3" : "#ffffff"; ctx.font = "900 40px Georgia,serif";
  ctx.fillText(run.mode === "lost" ? "LANTERN OUT" : "❚❚ PAUSED", 450, 322);
  ctx.fillStyle = "#cdd8ff"; ctx.font = "600 18px system-ui,sans-serif";
  ctx.fillText(run.mode === "lost" ? `The sentries got you at ${formatClock(run.time)}, ${run.steps} steps in.` : "Your map waits, half-inked.", 450, 372);
  ctx.fillText(run.mode === "lost" ? "Press R or click to try this depth again." : "Press P or click to keep mapping.", 450, 406);
  ctx.fillStyle = "#ffd34d"; ctx.font = "900 20px system-ui,sans-serif";
  ctx.fillText(`SCORE ${run.score} · MAP ${exploredPercent(run)}% inked`, 450, 458);
}
function dim(ctx, alpha) { ctx.fillStyle = `rgba(5,8,20,${alpha})`; ctx.fillRect(0, 84, 880, 716); }
