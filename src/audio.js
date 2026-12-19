// 《斩光 · SLASH DRIFT》程序化 WebAudio 合成音效（零外部音频文件，支持 H5 与微信小游戏）

const PENTATONIC = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66, 1318.51, 1479.98, 1760.0];

export class SoundEngine {
  constructor(platform) {
    this.platform = platform;
    this.ctx = null;
    this.enabled = true;
  }

  setEnabled(on) {
    this.enabled = Boolean(on);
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

  _tone({ freq = 440, endFreq = null, type = 'sine', dur = 0.14, gain = 0.12, delay = 0 } = {}) {
    if (!this.enabled) return;
    this.unlock();
    const c = this.ctx;
    if (!c) return;
    try {
      const now = c.currentTime + delay;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, freq), now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
      }
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), now + Math.min(0.015, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g);
      g.connect(c.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch (e) {
      /* ignore */
    }
  }

  playAimStart() {
    this._tone({ freq: 320, endFreq: 190, type: 'sine', dur: 0.11, gain: 0.06 });
  }

  playSlash(kills = 0) {
    // 刀光清啸 + 低频破空
    this._tone({ freq: 980, endFreq: 240, type: 'triangle', dur: 0.13, gain: 0.12 });
    this._tone({ freq: 260, endFreq: 95, type: 'sawtooth', dur: 0.09, gain: 0.06 });
    if (kills > 0) {
      this._tone({ freq: 1480, endFreq: 880, type: 'sine', dur: 0.08, gain: 0.09, delay: 0.02 });
    }
  }

  playCombo(combo) {
    const idx = Math.min(PENTATONIC.length - 1, Math.max(0, combo - 1));
    const f = PENTATONIC[idx];
    this._tone({ freq: f, endFreq: f * 1.03, type: 'triangle', dur: 0.16, gain: 0.1 });
  }

  playParry() {
    // 晶莹清脆的弹反金铃
    this._tone({ freq: 1174.66, endFreq: 1760, type: 'sine', dur: 0.2, gain: 0.14 });
    this._tone({ freq: 2349.32, endFreq: 1760, type: 'triangle', dur: 0.16, gain: 0.08, delay: 0.02 });
  }

  playExplosion() {
    this._tone({ freq: 150, endFreq: 42, type: 'sawtooth', dur: 0.24, gain: 0.13 });
    this._tone({ freq: 95, endFreq: 36, type: 'sine', dur: 0.28, gain: 0.12 });
  }

  playHurt() {
    this._tone({ freq: 190, endFreq: 68, type: 'sawtooth', dur: 0.22, gain: 0.14 });
  }

  playPick() {
    this._tone({ freq: 587.33, type: 'triangle', dur: 0.12, gain: 0.1 });
    this._tone({ freq: 880, type: 'sine', dur: 0.16, gain: 0.11, delay: 0.06 });
    this._tone({ freq: 1174.66, type: 'sine', dur: 0.22, gain: 0.1, delay: 0.12 });
  }

  playBossWarning() {
    this._tone({ freq: 185, endFreq: 146, type: 'sawtooth', dur: 0.24, gain: 0.09 });
    this._tone({ freq: 185, endFreq: 110, type: 'sawtooth', dur: 0.3, gain: 0.1, delay: 0.26 });
  }

  playClick() {
    this._tone({ freq: 740, endFreq: 980, type: 'sine', dur: 0.065, gain: 0.07 });
  }

  handleEvents(events) {
    for (const ev of events) {
      if (ev.type === 'aimStart') this.playAimStart();
      else if (ev.type === 'slash' && !ev.isEcho) this.playSlash(ev.kills);
      else if (ev.type === 'combo') this.playCombo(ev.combo);
      else if (ev.type === 'parry') this.playParry();
      else if (ev.type === 'explosion' || ev.type === 'bossDefeat') this.playExplosion();
      else if (ev.type === 'playerHurt') this.playHurt();
      else if (ev.type === 'relicPicked') this.playPick();
      else if (ev.type === 'bossWarning') this.playBossWarning();
    }
  }
}
