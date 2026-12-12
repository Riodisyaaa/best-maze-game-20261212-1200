// Keyboard and mouse: held direction, tool keys, clickable panel buttons and corridor clicks.
import { DIRS } from "./maze-generator.js";
import { BUTTONS } from "./hud-and-map.js";
import { mazeOrigin } from "./renderer-maze.js";

const KEY_DIRS = {
  ArrowUp: DIRS[0], KeyW: DIRS[0], ArrowRight: DIRS[1], KeyD: DIRS[1],
  ArrowDown: DIRS[2], KeyS: DIRS[2], ArrowLeft: DIRS[3], KeyA: DIRS[3],
};
export class InputControls {
  constructor(canvas, handlers) {
    this.held = []; this.handlers = handlers; this.hoverId = null; this.mouse = { x: 0, y: 0 };
    window.addEventListener("keydown", e => {
      if (KEY_DIRS[e.code]) { e.preventDefault(); if (!this.held.includes(e.code)) this.held.push(e.code); handlers.onAnyKey(); }
      else if (e.code === "Space") { e.preventDefault(); handlers.onTool("pulse"); }
      else if (e.code === "KeyX" || e.code === "KeyB") handlers.onTool("pick");
      else if (e.code === "KeyC") handlers.onTool("chalk");
      else if (e.code === "KeyP" || e.code === "Escape") handlers.onTool("pause");
      else if (e.code === "KeyR") handlers.onRestart();
      else if (e.code === "KeyM") handlers.onMute();
      else if (e.code === "Enter") handlers.onConfirm();
    });
    window.addEventListener("keyup", e => { this.held = this.held.filter(c => c !== e.code); });
    canvas.addEventListener("pointermove", e => {
      const p = this.toGameCoords(canvas, e); this.mouse = p;
      const b = BUTTONS.find(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
      this.hoverId = b ? b.id : null;
    });
    canvas.addEventListener("pointerdown", e => {
      const p = this.toGameCoords(canvas, e);
      const b = BUTTONS.find(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
      if (b) { handlers.onTool(b.id); return; }
      handlers.onCanvasClick(p.x, p.y);
    });
  }
  toGameCoords(canvas, e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * 1280 / r.width, y: (e.clientY - r.top) * 800 / r.height };
  }
  heldDirection() { return this.held.length ? KEY_DIRS[this.held[this.held.length - 1]] : null; }
}
export function cellAtPixel(run, px, py) {
  const { cs, ox, oy } = mazeOrigin(run.maze);
  const x = Math.floor((px - ox) / cs), y = Math.floor((py - oy) / cs);
  return (x >= 0 && y >= 0 && x < run.maze.cols && y < run.maze.rows) ? { x, y } : null;
}
