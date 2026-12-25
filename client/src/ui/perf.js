// Development performance panel (F3): frame rate, frame time, the worst frame
// in the last half second, simulation cost, draw calls and triangles.
export class PerfPanel {
  constructor(el, visible) {
    this.el = el;
    this.el.hidden = !visible;
    this.frames = 0;
    this.worst = 0;
    this.simMs = 0;
    this.simSteps = 0;
    this.windowStart = performance.now();
    this.text = '';
    this.fps = 0;
    addEventListener('keydown', (e) => {
      if (e.code === 'F3') { e.preventDefault(); this.el.hidden = !this.el.hidden; }
    });
  }

  addSim(ms) { this.simMs += ms; this.simSteps++; }

  frame(dt, renderer, extra) {
    this.frames++;
    this.worst = Math.max(this.worst, dt * 1000);
    const now = performance.now();
    const span = now - this.windowStart;
    if (span < 500) return;
    const info = renderer.info.render;
    this.fps = (this.frames * 1000) / span;
    this.text = [
      `fps     ${this.fps.toFixed(0)}`,
      `frame   ${(span / this.frames).toFixed(1)} ms  (worst ${this.worst.toFixed(1)})`,
      `sim     ${(this.simMs / Math.max(1, this.simSteps)).toFixed(2)} ms/step  ${(this.simSteps * 1000 / span).toFixed(0)}/s`,
      `draws   ${info.calls}   tris ${info.triangles}`,
      extra,
    ].join('\n');
    if (!this.el.hidden) this.el.textContent = this.text;
    this.frames = 0; this.worst = 0; this.simMs = 0; this.simSteps = 0;
    this.windowStart = now;
  }
}
