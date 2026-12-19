// 《理想之城 · POCKET MAYOR》视觉粒子与反馈系统（建造落尘、升级星辉、浮动金币/人口文字、拆除碎屑与庆典横幅）
export class VFXSystem {
  constructor() {
    this.particles = [];
    this.popups = [];
    this.banners = [];
    this.tileBounces = new Map(); // idx -> { t, dur }
    this.clouds = [];
    this.time = 0;
    this._initClouds();
  }

  _initClouds() {
    this.clouds = [];
    for (let i = 0; i < 6; i++) {
      this.clouds.push({
        x: Math.random() * 560 - 40,
        y: 120 + Math.random() * 240,
        r: 22 + Math.random() * 24,
        speed: 4 + Math.random() * 6,
        alpha: 0.14 + Math.random() * 0.12,
      });
    }
  }

  reset() {
    this.particles = [];
    this.popups = [];
    this.banners = [];
    this.tileBounces.clear();
  }

  addBanner(text, color = '#38BDF8', sub = '') {
    this.banners.unshift({ text, sub, color, t: 0, dur: 2.9 });
    if (this.banners.length > 2) this.banners.length = 2;
  }

  addPopup(gx, gy, text, color = '#FBBF24', size = 14) {
    this.popups.push({
      gx,
      gy,
      ox: (Math.random() - 0.5) * 14,
      oy: -18,
      vy: -26,
      text,
      color,
      size,
      t: 0,
      dur: 1.35,
    });
    if (this.popups.length > 36) this.popups.shift();
  }

  spawnBurst(gx, gy, color, count = 10, kind = 'spark') {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = kind === 'dust' ? 16 + Math.random() * 28 : 26 + Math.random() * 44;
      this.particles.push({
        gx,
        gy,
        ox: (Math.random() - 0.5) * 10,
        oy: -6 + (Math.random() - 0.5) * 6,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd * 0.55 - (kind === 'confetti' ? 54 : 26),
        g: kind === 'dust' ? 40 : 95,
        r: kind === 'dust' ? 3.5 + Math.random() * 3.5 : 2.2 + Math.random() * 2.5,
        color,
        kind,
        t: 0,
        dur: 0.45 + Math.random() * 0.35,
      });
    }
    if (this.particles.length > 180) {
      this.particles.splice(0, this.particles.length - 180);
    }
  }

  bounceTile(idx) {
    this.tileBounces.set(idx, { t: 0, dur: 0.36 });
  }

  getTileScale(idx) {
    const b = this.tileBounces.get(idx);
    if (!b) return 1;
    const p = Math.min(1, b.t / b.dur);
    // 弹性 Q 弹落位曲线
    return 0.65 + 0.35 * (1 - Math.cos(p * Math.PI * 1.5) * (1 - p));
  }

  handleEvents(events) {
    if (!events || !events.length) return;
    for (const ev of events) {
      if (ev.type === 'build') {
        this.bounceTile(ev.idx);
        this.spawnBurst(ev.x, ev.y, ev.color || '#F8FAFC', ev.isRoad ? 5 : 10, 'dust');
        if (ev.cost > 0) this.addPopup(ev.x, ev.y, `-$${ev.cost}`, '#FDE68A', 13);
      } else if (ev.type === 'bulldoze') {
        this.spawnBurst(ev.x, ev.y, '#CBD5E1', 12, 'dust');
        if (ev.refund > 0) this.addPopup(ev.x, ev.y, `+$${ev.refund}`, '#86EFAC', 13);
      } else if (ev.type === 'upgrade') {
        this.bounceTile(ev.idx);
        this.spawnBurst(ev.x, ev.y, '#FBBF24', 14, 'confetti');
        this.addPopup(ev.x, ev.y, `★ Lv.${ev.level}`, '#FBBF24', 14);
      } else if (ev.type === 'dayTick') {
        if (ev.net !== 0) {
          this.addPopup(
            ev.hallX,
            ev.hallY,
            `${ev.net >= 0 ? '+' : '-'}$${Math.abs(Math.round(ev.net))}`,
            ev.net >= 0 ? '#4ADE80' : '#FB7185',
            14
          );
        }
      } else if (ev.type === 'tierUp') {
        this.spawnBurst(ev.hallX, ev.hallY, '#FBBF24', 24, 'confetti');
        this.addBanner(`晋升 Lv.${ev.tier} · ${ev.title}！`, '#FBBF24', `市长建设拨款 +$${ev.grant.toLocaleString()}`);
      } else if (ev.type === 'questClaim') {
        this.spawnBurst(ev.hallX, ev.hallY, '#34D399', 18, 'confetti');
        this.addBanner(`达成目标：${ev.title}`, '#34D399', `专项奖励 +$${ev.reward.toLocaleString()}`);
      } else if (ev.type === 'eventNotice') {
        this.addBanner(`市民请愿：${ev.title}`, '#38BDF8', '点击左侧请愿徽章做出市长决策');
      } else if (ev.type === 'toast') {
        this.addBanner(ev.text, ev.color || '#F8FAFC', ev.sub || '');
      }
    }
  }

  step(dt) {
    this.time += dt;
    for (const c of this.clouds) {
      c.x += c.speed * dt;
      if (c.x > 540) c.x = -60;
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.t += dt;
      if (p.t >= p.dur) {
        this.particles.splice(i, 1);
        continue;
      }
      p.ox += p.vx * dt;
      p.oy += p.vy * dt;
      p.vy += p.g * dt;
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.t += dt;
      if (pop.t >= pop.dur) {
        this.popups.splice(i, 1);
        continue;
      }
      pop.oy += pop.vy * dt;
      pop.vy *= 0.94;
    }
    for (let i = this.banners.length - 1; i >= 0; i--) {
      const b = this.banners[i];
      b.t += dt;
      if (b.t >= b.dur) this.banners.splice(i, 1);
    }
    for (const [idx, b] of this.tileBounces.entries()) {
      b.t += dt;
      if (b.t >= b.dur) this.tileBounces.delete(idx);
    }
  }
}
