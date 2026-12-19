// 《理想之城 · POCKET MAYOR》程序化 WebAudio 音效合成器（零外部音频文件）
export class SoundEngine {
  constructor(platform) {
    this.platform = platform;
    this.ctx = null;
    this.enabled = true;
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
    this._tone(580, 0.055, 'triangle', 0.05, 0, 740);
  }

  playError() {
    this._tone(210, 0.11, 'sawtooth', 0.05, 0, 150);
  }

  playBuild(isRoad = false) {
    if (isRoad) {
      this._tone(240, 0.05, 'triangle', 0.06, 0, 320);
    } else {
      this._tone(160, 0.08, 'triangle', 0.08, 0, 95);
      this._tone(523.25, 0.11, 'sine', 0.07, 0.04, 659.25);
    }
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

  playFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this._tone(n, 0.2, 'triangle', 0.08, i * 0.09));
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
        this.playBuild(ev.isRoad);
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
