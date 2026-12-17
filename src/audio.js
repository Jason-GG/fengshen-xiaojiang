// 轻量 WebAudio 合成音效（无外部音频文件）
export class Sfx {
  constructor(ctx) {
    this.ctx = ctx;
    this.muted = false;
    this.master = ctx.createGain();
    this.master.gain.value = 0.24;
    this.master.connect(ctx.destination);
  }

  resume() {
    try {
      if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch (e) {
      /* ignore */
    }
  }

  tone(freq, dur, opts = {}) {
    if (this.muted) return;
    try {
      const { type = 'sine', delay = 0, vol = 0.5, slideTo = null, attack = 0.008 } = opts;
      const c = this.ctx;
      const t0 = c.currentTime + delay;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), t0);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      }
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.04);
    } catch (e) {
      /* ignore */
    }
  }

  click() {
    this.tone(660, 0.07, { type: 'triangle', vol: 0.32 });
    this.tone(990, 0.05, { type: 'sine', vol: 0.14, delay: 0.025 });
  }

  select() {
    this.tone(560, 0.06, { type: 'sine', vol: 0.26 });
    this.tone(760, 0.05, { type: 'sine', vol: 0.16, delay: 0.03 });
  }

  invalid() {
    this.tone(200, 0.12, { type: 'sawtooth', vol: 0.16, slideTo: 130 });
    this.tone(160, 0.14, { type: 'sawtooth', vol: 0.12, delay: 0.08, slideTo: 110 });
  }

  match(combo = 1) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
    const base = scale[Math.min(scale.length - 1, Math.max(0, combo - 1))];
    this.tone(base, 0.18, { type: 'triangle', vol: 0.42 });
    this.tone(base * 2, 0.12, { type: 'sine', vol: 0.16, delay: 0.03 });
    this.tone(base * 1.5, 0.16, { type: 'sine', vol: 0.14, delay: 0.06 });
  }

  special() {
    this.tone(480, 0.24, { type: 'triangle', vol: 0.34, slideTo: 1500 });
    this.tone(1320, 0.12, { type: 'sine', vol: 0.22, delay: 0.1 });
    this.tone(1760, 0.14, { type: 'sine', vol: 0.18, delay: 0.18 });
  }

  rainbow() {
    const notes = [659.25, 830.61, 987.77, 1318.5, 1661.2, 1975.5];
    notes.forEach((f, i) => {
      this.tone(f, 0.2, { type: 'triangle', vol: 0.3, delay: i * 0.055 });
      this.tone(f * 2, 0.12, { type: 'sine', vol: 0.1, delay: i * 0.055 + 0.02 });
    });
  }

  hammer() {
    this.tone(190, 0.16, { type: 'square', vol: 0.2, slideTo: 70 });
    this.tone(720, 0.1, { type: 'triangle', vol: 0.26, slideTo: 320, delay: 0.02 });
    this.tone(1080, 0.12, { type: 'sine', vol: 0.16, delay: 0.08 });
  }

  shuffle() {
    [392, 523.25, 659.25, 783.99].forEach((f, i) =>
      this.tone(f, 0.12, { type: 'triangle', vol: 0.2, delay: i * 0.05 })
    );
  }

  target() {
    this.tone(880, 0.09, { type: 'sine', vol: 0.17 });
    this.tone(1174.66, 0.11, { type: 'sine', vol: 0.14, delay: 0.055 });
  }

  star(i = 0) {
    const f = [783.99, 987.77, 1318.5][i] || 1046.5;
    this.tone(f, 0.28, { type: 'triangle', vol: 0.4 });
    this.tone(f * 2, 0.2, { type: 'sine', vol: 0.14, delay: 0.03 });
  }

  win() {
    const seq = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568];
    seq.forEach((f, i) => {
      this.tone(f, 0.32, { type: 'triangle', vol: 0.36, delay: i * 0.1 });
      this.tone(f / 2, 0.36, { type: 'sine', vol: 0.16, delay: i * 0.1 });
    });
    [523.25, 659.25, 783.99].forEach((f) =>
      this.tone(f, 1.1, { type: 'sine', vol: 0.14, delay: 0.62, attack: 0.08 })
    );
  }

  lose() {
    [392, 329.63, 261.63].forEach((f, i) =>
      this.tone(f, 0.34, { type: 'triangle', vol: 0.28, delay: i * 0.17 })
    );
  }
}
