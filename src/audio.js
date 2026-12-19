// 轻量 WebAudio 国风五声合成音效与轻盈战乐（零外部音频文件，兼容 H5 与微信小游戏）
export class Sfx {
  constructor(ctx) {
    this.ctx = ctx;
    this.muted = false;
    this.bgmEnabled = true;
    this._lastClash = 0;
    this._lastArrow = 0;
    this._lastCrit = 0;
    this._bgmTimer = null;
    this._bgmStep = 0;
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
      const t0 = (c.currentTime || 0) + delay;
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

  // 国风五声轻快古筝/战鼓循环背景乐（仅在浏览器/真实音频时钟环境下运行）
  startBgm(mode = 'lobby') {
    this.stopBgm();
    if (!this.bgmEnabled || this.muted || typeof setInterval !== 'function') return;
    // 宫商角徵羽五声音阶 (D大调五声)
    const lobbyNotes = [293.66, 329.63, 392.0, 440.0, 587.33, 440.0, 392.0, 329.63];
    const battleNotes = [293.66, 440.0, 392.0, 587.33, 523.25, 440.0, 329.63, 440.0];
    const seq = mode === 'battle' ? battleNotes : lobbyNotes;
    const intervalMs = mode === 'battle' ? 360 : 560;
    this._bgmTimer = setInterval(() => {
      if (this.muted || !this.bgmEnabled) return;
      const idx = this._bgmStep++ % seq.length;
      const f = seq[idx];
      this.tone(f, mode === 'battle' ? 0.28 : 0.45, {
        type: 'triangle',
        vol: mode === 'battle' ? 0.075 : 0.06,
      });
      if (idx % 4 === 0) {
        // 轻柔战鼓低音
        this.tone(mode === 'battle' ? 98 : 110, 0.22, {
          type: 'sine',
          vol: mode === 'battle' ? 0.09 : 0.05,
          slideTo: 68,
        });
      }
    }, intervalMs);
  }

  stopBgm() {
    if (this._bgmTimer) {
      clearInterval(this._bgmTimer);
      this._bgmTimer = null;
    }
  }

  setBgmEnabled(enabled, mode = 'lobby') {
    this.bgmEnabled = Boolean(enabled);
    if (!this.bgmEnabled || this.muted) this.stopBgm();
    else this.startBgm(mode);
  }

  click() {
    this.tone(620, 0.055, { type: 'triangle', vol: 0.3 });
    this.tone(930, 0.04, { type: 'sine', vol: 0.14, delay: 0.02 });
  }

  select() {
    this.tone(540, 0.055, { type: 'sine', vol: 0.24 });
    this.tone(780, 0.05, { type: 'sine', vol: 0.16, delay: 0.024 });
  }

  invalid() {
    this.tone(190, 0.11, { type: 'sawtooth', vol: 0.15, slideTo: 120 });
    this.tone(150, 0.12, { type: 'sawtooth', vol: 0.12, delay: 0.07, slideTo: 100 });
  }

  // 战鼓召唤
  summon() {
    this.tone(140, 0.2, { type: 'triangle', vol: 0.48, slideTo: 64 });
    this.tone(523.25, 0.12, { type: 'triangle', vol: 0.26, delay: 0.04 });
    this.tone(659.25, 0.15, { type: 'sine', vol: 0.24, delay: 0.09 });
  }

  // 铁锹扩建
  shovel() {
    this.tone(160, 0.14, { type: 'square', vol: 0.22, slideTo: 72 });
    this.tone(420, 0.08, { type: 'triangle', vol: 0.2, delay: 0.03, slideTo: 240 });
    this.tone(680, 0.1, { type: 'sine', vol: 0.16, delay: 0.07 });
  }

  // 落子安营
  place() {
    this.tone(330, 0.08, { type: 'triangle', vol: 0.28, slideTo: 200 });
    this.tone(660, 0.06, { type: 'sine', vol: 0.17, delay: 0.02 });
  }

  // 兵营合并升阶
  merge(level = 2) {
    const base = 440 + Math.min(4, level) * 80;
    this.tone(base, 0.15, { type: 'triangle', vol: 0.34 });
    this.tone(base * 1.25, 0.16, { type: 'triangle', vol: 0.32, delay: 0.055 });
    this.tone(base * 1.5, 0.22, { type: 'sine', vol: 0.28, delay: 0.11 });
  }

  // 封神武将双字合体登场（铜锣 + 号角）
  heroEnter() {
    this.tone(110, 0.52, { type: 'sawtooth', vol: 0.3, slideTo: 78 });
    this.tone(220, 0.44, { type: 'triangle', vol: 0.38, slideTo: 196 });
    const fanfare = [392, 523.25, 659.25, 783.99, 1046.5];
    fanfare.forEach((f, i) => {
      this.tone(f, 0.24, { type: 'triangle', vol: 0.32, delay: 0.05 + i * 0.06 });
      this.tone(f * 2, 0.14, { type: 'sine', vol: 0.12, delay: 0.07 + i * 0.06 });
    });
  }

  // 暴击锐响
  crit() {
    const now = this.ctx.currentTime || 0;
    if (now - this._lastCrit < 0.08) return;
    this._lastCrit = now;
    this.tone(1320, 0.07, { type: 'triangle', vol: 0.22, slideTo: 680 });
    this.tone(1760, 0.09, { type: 'sine', vol: 0.18, delay: 0.025 });
  }

  // 绝境天兵救援号角
  rescue() {
    [293.66, 440, 587.33, 880, 1174.66].forEach((f, i) => {
      this.tone(f, 0.32, { type: 'triangle', vol: 0.35, delay: i * 0.065 });
    });
    this.tone(110, 0.5, { type: 'triangle', vol: 0.42, slideTo: 70 });
  }

  // 封神宝匣开箱音效
  gachaOpen(isLegend = false) {
    const seq = isLegend
      ? [392, 493.88, 587.33, 783.99, 987.77, 1174.66, 1567.98]
      : [440, 554.37, 659.25, 880, 1174.66];
    seq.forEach((f, i) => {
      this.tone(f, 0.28, { type: 'triangle', vol: isLegend ? 0.36 : 0.28, delay: i * 0.055 });
      if (isLegend) this.tone(f * 1.5, 0.16, { type: 'sine', vol: 0.14, delay: i * 0.055 + 0.03 });
    });
    if (isLegend) {
      this.tone(130.81, 0.58, { type: 'sawtooth', vol: 0.22, slideTo: 98, delay: 0.12 });
    }
  }

  // 仙玉/礼包购买成交提示音
  purchase() {
    [783.99, 1046.5, 1318.5, 1567.98, 2093].forEach((f, i) => {
      this.tone(f, 0.2, { type: 'sine', vol: 0.26, delay: i * 0.05 });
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
    this.tone(280, 0.22, { type: 'sawtooth', vol: 0.24, slideTo: 120 });
    this.tone(784, 0.16, { type: 'triangle', vol: 0.3, delay: 0.03 });
    this.tone(1174.66, 0.22, { type: 'sine', vol: 0.24, delay: 0.08 });
  }

  // 主动神通释放
  spell() {
    this.tone(180, 0.35, { type: 'sawtooth', vol: 0.26, slideTo: 620 });
    this.tone(523.25, 0.22, { type: 'triangle', vol: 0.32, delay: 0.05, slideTo: 1046.5 });
    this.tone(880, 0.26, { type: 'sine', vol: 0.22, delay: 0.12 });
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
      this.tone(f, 0.3, { type: 'triangle', vol: 0.36, delay: i * 0.09 });
      this.tone(f / 2, 0.34, { type: 'sine', vol: 0.16, delay: i * 0.09 });
    });
    this.tone(130, 0.45, { type: 'triangle', vol: 0.32, slideTo: 90, delay: 0.02 });
  }

  // 惜败
  lose() {
    [392, 349.23, 293.66, 220].forEach((f, i) =>
      this.tone(f, 0.32, { type: 'triangle', vol: 0.26, delay: i * 0.16 })
    );
  }

  // 封神天命三选一弹出（仙乐和弦）
  blessingOpen() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      this.tone(f, 0.24, { type: 'sine', vol: 0.24, slideTo: f * 1.03, delay: i * 0.045 })
    );
  }

  // 选定天命强化（鎏金爆发升调）
  blessingPick() {
    this.tone(587.33, 0.22, { type: 'triangle', vol: 0.3, slideTo: 1174.66 });
    this.tone(880, 0.28, { type: 'sine', vol: 0.26, slideTo: 1567.98, delay: 0.065 });
  }

  // 封神奥义大招释放（重鼓 + 极光冲击）
  ultimate() {
    this.tone(145, 0.42, { type: 'sawtooth', vol: 0.34, slideTo: 58 });
    this.tone(440, 0.26, { type: 'triangle', vol: 0.28, slideTo: 987.77, delay: 0.04 });
    this.tone(783.99, 0.32, { type: 'sine', vol: 0.25, slideTo: 1567.98, delay: 0.11 });
  }

  // 占领中央封神灵坛
  altarCapture() {
    [440, 554.37, 659.25, 880].forEach((f, i) =>
      this.tone(f, 0.24, { type: 'triangle', vol: 0.24, delay: i * 0.055 })
    );
  }

  // Boss 预警号角
  bossWarn() {
    this.tone(220, 0.2, { type: 'sawtooth', vol: 0.22, slideTo: 175 });
    this.tone(220, 0.24, { type: 'sawtooth', vol: 0.22, slideTo: 155, delay: 0.18 });
  }

  // Boss 重击轰爆
  bossSlam() {
    this.tone(118, 0.36, { type: 'sawtooth', vol: 0.34, slideTo: 38 });
    this.tone(240, 0.24, { type: 'triangle', vol: 0.24, slideTo: 70, delay: 0.03 });
  }

  // 55 秒天劫狂暴号角
  overdrive() {
    [329.63, 392.0, 493.88, 659.25].forEach((f, i) =>
      this.tone(f, 0.24, { type: 'sawtooth', vol: 0.24, slideTo: f * 1.05, delay: i * 0.07 })
    );
  }
}
