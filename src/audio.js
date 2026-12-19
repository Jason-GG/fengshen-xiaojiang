// 《理想之城 · POCKET MAYOR》程序化 WebAudio 音效合成器（零外部音频文件）
export class SoundEngine {
  constructor(platform) {
    this.platform = platform;
    this.ctx = null;
    this.enabled = true;
    this._roadStreak = 0;
    this._lastRoadTs = 0;
  }

  setEnabled(flag) {
    this.enabled = !!flag;
  }

  unlock() {
    if (!this.enabled) return;
    if (!this.ctx && this.platform && typeof this.platform.createAudioContext === 'function') {
      this.ctx = this.platform.createAudioContext();
    }
    if (this.ctx && this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
      try {
        this.ctx.resume();
      } catch (e) {
        /* ignore */
      }
    }
  }

  _tone(freq, dur, type = 'sine', vol = 0.08, delay = 0, endFreq = null) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq && endFreq > 0) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, vol), now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch (e) {
      /* ignore */
    }
  }

  playClick() {
    this._tone(620, 0.05, 'triangle', 0.048, 0, 780);
  }

  playError() {
    this._tone(210, 0.11, 'sawtooth', 0.048, 0, 145);
  }

  playBuild(isRoad = false, networkPulse = null, soundKind = null) {
    if (isRoad) {
      const now = Date.now();
      this._roadStreak = now - this._lastRoadTs < 420 ? Math.min(7, this._roadStreak + 1) : 0;
      this._lastRoadTs = now;
      const pitch = 260 + this._roadStreak * 34;
      this._tone(pitch, 0.055, 'triangle', 0.058, 0, pitch * 1.24);
      return;
    }
    // 沉稳建造落地重音 + 建筑风格专属和声签名
    this._tone(148, 0.085, 'triangle', 0.082, 0, 80);
    if (networkPulse === 'power' || soundKind === 'power') {
      this._tone(440, 0.12, 'sine', 0.065, 0.03, 880);
      this._tone(659.25, 0.16, 'triangle', 0.06, 0.09, 1318.5);
    } else if (networkPulse === 'water' || soundKind === 'water') {
      this._tone(587.33, 0.09, 'sine', 0.06, 0.03, 783.99);
      this._tone(880, 0.14, 'sine', 0.06, 0.09, 1174.66);
    } else if (soundKind === 'residential') {
      // 温馨木琴双音
      this._tone(523.25, 0.1, 'triangle', 0.068, 0.03, 587.33);
      this._tone(659.25, 0.13, 'sine', 0.06, 0.08, 783.99);
    } else if (soundKind === 'commercial') {
      // 清亮玻璃铃琶音
      this._tone(659.25, 0.08, 'sine', 0.06, 0.02, 783.99);
      this._tone(987.77, 0.1, 'sine', 0.055, 0.06, 1174.66);
      this._tone(1318.5, 0.12, 'triangle', 0.048, 0.1, 1567.98);
    } else if (soundKind === 'industrial') {
      // 沉稳金属智造律动
      this._tone(196, 0.11, 'sawtooth', 0.042, 0.02, 165);
      this._tone(392, 0.11, 'triangle', 0.06, 0.07, 440);
    } else if (soundKind === 'service') {
      // 市政钟声清音
      this._tone(587.33, 0.11, 'triangle', 0.065, 0.02, 587.33);
      this._tone(880, 0.16, 'sine', 0.06, 0.09, 880);
    } else if (soundKind === 'leisure') {
      // 竖琴自然生态和弦
      this._tone(523.25, 0.12, 'sine', 0.055, 0.02);
      this._tone(659.25, 0.13, 'sine', 0.052, 0.06);
      this._tone(783.99, 0.16, 'sine', 0.05, 0.1);
    } else if (soundKind === 'landmark') {
      // 宏伟交响金辉和声
      [392, 523.25, 659.25, 1046.5].forEach((n, idx) => this._tone(n, 0.22, 'triangle', 0.065, idx * 0.055));
    } else {
      this._tone(523.25, 0.11, 'sine', 0.07, 0.04, 659.25);
      this._tone(783.99, 0.13, 'triangle', 0.05, 0.09, 1046.5);
    }
  }

  playDiscovery() {
    [523.25, 659.25, 783.99, 1174.66].forEach((n, i) => this._tone(n, 0.16, 'sine', 0.065, i * 0.065));
  }

  playFestival() {
    [587.33, 739.99, 880, 1174.66, 1479.98].forEach((n, i) => this._tone(n, 0.19, 'triangle', 0.07, i * 0.06));
  }

  playBulldoze() {
    this._tone(150, 0.14, 'sawtooth', 0.06, 0, 62);
    this._tone(110, 0.12, 'triangle', 0.05, 0.03, 52);
  }

  playUpgrade() {
    this._tone(523.25, 0.1, 'triangle', 0.07, 0);
    this._tone(659.25, 0.1, 'triangle', 0.07, 0.07);
    this._tone(783.99, 0.16, 'sine', 0.08, 0.14);
  }

  playCoin() {
    this._tone(987.77, 0.07, 'sine', 0.05, 0);
    this._tone(1318.5, 0.12, 'sine', 0.05, 0.05);
  }

  playStepComplete() {
    this._tone(587.33, 0.09, 'triangle', 0.065, 0);
    this._tone(880, 0.14, 'sine', 0.07, 0.07);
  }

  playPortal() {
    this._tone(392, 0.22, 'sine', 0.06, 0, 784);
    this._tone(523.25, 0.24, 'triangle', 0.055, 0.06, 1046.5);
  }

  playFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this._tone(n, 0.2, 'triangle', 0.08, i * 0.085));
  }

  playExpand() {
    // 沉稳拓土鼓点 + 明亮上升大三和弦
    this._tone(130.81, 0.14, 'triangle', 0.085, 0, 98);
    [392, 523.25, 659.25, 783.99, 1046.5].forEach((n, i) => {
      this._tone(n, 0.2, 'triangle', 0.072, 0.04 + i * 0.06);
    });
  }

  handleEvents(events) {
    if (!events || !events.length) return;
    let built = false;
    let upgraded = false;
    let bulldozed = false;
    let coin = false;
    let fanfare = false;

    for (const ev of events) {
      if (ev.type === 'build' && !built) {
        this.playBuild(ev.isRoad, ev.networkPulse, ev.soundKind);
        built = true;
      } else if (ev.type === 'bulldoze' && !bulldozed) {
        this.playBulldoze();
        bulldozed = true;
      } else if (ev.type === 'upgrade' && !upgraded) {
        this.playUpgrade();
        upgraded = true;
      } else if (ev.type === 'dayTick' && ev.net > 0 && !coin) {
        this.playCoin();
        coin = true;
      } else if (ev.type === 'discovery') {
        this.playDiscovery();
      } else if (ev.type === 'festival') {
        this.playFestival();
      } else if (ev.type === 'expandLand') {
        this.playExpand();
      } else if ((ev.type === 'tierUp' || ev.type === 'questClaim') && !fanfare) {
        this.playFanfare();
        fanfare = true;
      } else if (ev.type === 'eventNotice') {
        this._tone(660, 0.12, 'sine', 0.06, 0);
        this._tone(880, 0.16, 'sine', 0.06, 0.11);
      }
    }
  }
}
