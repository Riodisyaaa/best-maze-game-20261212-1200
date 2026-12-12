// All sound is synthesised with WebAudio oscillators — no audio files, no network.
export class LanternAudio {
  constructor() { this.ctx = null; this.muted = false; }
  ensureContext() {
    if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.ctx = null; } }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
  }
  tone(freq, dur, type = "sine", gain = 0.08, slideTo = null, delay = 0) {
    if (this.muted) return; this.ensureContext(); if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator(), amp = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(this.ctx.destination); osc.start(t0); osc.stop(t0 + dur + 0.02);
  }
  step() { this.tone(210 + Math.random() * 40, 0.05, "triangle", 0.018); }
  bumpWall() { this.tone(95, 0.09, "square", 0.05, 60); }
  collectStar() { this.tone(880, 0.12, "sine", 0.07); this.tone(1318, 0.16, "sine", 0.06, null, 0.07); }
  collectKey() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.14, "triangle", 0.07, null, i * 0.08)); }
  breakWall() { this.tone(140, 0.22, "sawtooth", 0.09, 45); this.tone(70, 0.3, "square", 0.06, 40, 0.03); }
  pulse() { this.tone(440, 0.45, "sine", 0.06, 1320); }
  hurt() { this.tone(330, 0.25, "sawtooth", 0.08, 110); }
  thorn() { this.tone(1200, 0.08, "square", 0.04, 500); }
  unlock() { [392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.18, "triangle", 0.07, null, i * 0.09)); }
  winFanfare() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => this.tone(f, 0.24, "triangle", 0.08, null, i * 0.13)); }
  toggleMute() { this.muted = !this.muted; return this.muted; }
}
