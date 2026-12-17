// 轻量 WebAudio 合成音效（无外部音频文件，兼容 H5 与微信小游戏 wx.createWebAudioContext）
export class Sfx {
  constructor(ctx) {
    this.ctx = ctx;
    this.muted = false;
    this._lastClash = 0;
    this._lastArrow = 0;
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
      const { type = 'sine', delay = 0, vol = 0.45, slideTo = null, attack = 0.008 } = opts;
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
    this.tone(580, 0.06, { type: 'triangle', vol: 0.3 });
    this.tone(880, 0.04, { type: 'sine', vol: 0.14, delay: 0.02 });
  }

  select() {
    this.tone(520, 0.055, { type: 'sine', vol: 0.24 });
    this.tone(740, 0.05, { type: 'sine', vol: 0.15, delay: 0.025 });
  }

  invalid() {
    this.tone(190, 0.11, { type: 'sawtooth', vol: 0.15, slideTo: 120 });
    this.tone(150, 0.12, { type: 'sawtooth', vol: 0.12, delay: 0.07, slideTo: 100 });
  }

  // 战鼓召唤
  summon() {
    this.tone(135, 0.18, { type: 'triangle', vol: 0.45, slideTo: 65 });
    this.tone(523.25, 0.12, { type: 'triangle', vol: 0.25, delay: 0.04 });
    this.tone(659.25, 0.14, { type: 'sine', vol: 0.22, delay: 0.09 });
  }

  // 铁锹扩建
  shovel() {
    this.tone(160, 0.14, { type: 'square', vol: 0.22, slideTo: 72 });
    this.tone(420, 0.08, { type: 'triangle', vol: 0.2, delay: 0.03, slideTo: 240 });
    this.tone(680, 0.1, { type: 'sine', vol: 0.16, delay: 0.07 });
  }

  // 落子安营
  place() {
    this.tone(320, 0.08, { type: 'triangle', vol: 0.28, slideTo: 200 });
    this.tone(640, 0.06, { type: 'sine', vol: 0.16, delay: 0.02 });
  }

  // 兵营合并升阶
  merge(level = 2) {
    const base = 440 + Math.min(4, level) * 75;
    this.tone(base, 0.15, { type: 'triangle', vol: 0.34 });
    this.tone(base * 1.25, 0.16, { type: 'triangle', vol: 0.3, delay: 0.06 });
    this.tone(base * 1.5, 0.2, { type: 'sine', vol: 0.26, delay: 0.12 });
  }

  // 封神武将双字合体登场（铜锣 + 号角）
  heroEnter() {
    this.tone(110, 0.48, { type: 'sawtooth', vol: 0.28, slideTo: 82 });
    this.tone(220, 0.42, { type: 'triangle', vol: 0.35, slideTo: 196 });
    const fanfare = [392, 523.25, 659.25, 783.99];
    fanfare.forEach((f, i) => {
      this.tone(f, 0.24, { type: 'triangle', vol: 0.32, delay: 0.06 + i * 0.065 });
      this.tone(f * 2, 0.14, { type: 'sine', vol: 0.12, delay: 0.08 + i * 0.065 });
    });
  }

  // 刀剑交锋（节流避免密集杂音）
  clash() {
    const now = this.ctx.currentTime || 0;
    if (now - this._lastClash < 0.09) return;
    this._lastClash = now;
    this.tone(920, 0.045, { type: 'square', vol: 0.09, slideTo: 380 });
    this.tone(1480, 0.035, { type: 'triangle', vol: 0.08, delay: 0.01, slideTo: 720 });
  }

  // 箭矢破空
  arrow() {
    const now = this.ctx.currentTime || 0;
    if (now - this._lastArrow < 0.12) return;
    this._lastArrow = now;
    this.tone(680, 0.06, { type: 'sine', vol: 0.09, slideTo: 320 });
  }

  // 神兵特技爆发
  weaponProc() {
    this.tone(280, 0.22, { type: 'sawtooth', vol: 0.22, slideTo: 120 });
    this.tone(784, 0.16, { type: 'triangle', vol: 0.28, delay: 0.03 });
    this.tone(1174.66, 0.2, { type: 'sine', vol: 0.22, delay: 0.08 });
  }

  // 主动神通释放
  spell() {
    this.tone(180, 0.35, { type: 'sawtooth', vol: 0.24, slideTo: 620 });
    this.tone(523.25, 0.22, { type: 'triangle', vol: 0.3, delay: 0.05, slideTo: 1046.5 });
    this.tone(880, 0.26, { type: 'sine', vol: 0.2, delay: 0.12 });
  }

  // 金币/回收叮当
  coin() {
    this.tone(1174.66, 0.1, { type: 'sine', vol: 0.28 });
    this.tone(1567.98, 0.14, { type: 'triangle', vol: 0.24, delay: 0.055 });
  }

  recycle() {
    [987.77, 1174.66, 1318.5, 1567.98].forEach((f, i) => {
      this.tone(f, 0.12, { type: 'triangle', vol: 0.24, delay: i * 0.055 });
    });
  }

  // 凯旋
  win() {
    const seq = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568];
    seq.forEach((f, i) => {
      this.tone(f, 0.3, { type: 'triangle', vol: 0.34, delay: i * 0.095 });
      this.tone(f / 2, 0.34, { type: 'sine', vol: 0.15, delay: i * 0.095 });
    });
    this.tone(130, 0.45, { type: 'triangle', vol: 0.3, slideTo: 90, delay: 0.02 });
  }

  // 惜败
  lose() {
    [392, 349.23, 293.66, 220].forEach((f, i) =>
      this.tone(f, 0.32, { type: 'triangle', vol: 0.26, delay: i * 0.16 })
    );
  }
}
