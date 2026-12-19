// 《理想之城 · POCKET MAYOR》视觉粒子、建造光柱、水电脉动、传送门转场与滨海生态动效系统
export class VFXSystem {
  constructor() {
    this.particles = [];
    this.popups = [];
    this.banners = [];
    this.beams = []; // 建造金色/碧蓝垂直光柱
    this.rings = []; // 地表扩散冲击环
    this.networkPulses = []; // 水电建设后沿路网扩散的能量波
    this.hudFlyers = []; // 领奖飞向顶部资金栏的金币流光
    this.tileBounces = new Map(); // idx -> { t, dur }
    this.clouds = [];
    this.birds = [];
    this.portal = null; // { phase: 'in'|'out', t, dur, onMid }
    this.time = 0;
    this._initClouds();
    this._initBirds();
  }

  _initClouds() {
    this.clouds = [];
    for (let i = 0; i < 5; i++) {
      this.clouds.push({
        x: Math.random() * 560 - 40,
        y: 110 + Math.random() * 260,
        r: 22 + Math.random() * 24,
        speed: 3.5 + Math.random() * 5,
        alpha: 0.1 + Math.random() * 0.08,
      });
    }
  }

  _initBirds() {
    this.birds = [];
    for (let i = 0; i < 5; i++) {
      this.birds.push({
        x: Math.random() * 520 - 20,
        y: 520 + Math.random() * 180,
        vx: 14 + Math.random() * 12,
        vy: -3 + Math.random() * 6,
        phase: Math.random() * Math.PI * 2,
        size: 3.2 + Math.random() * 1.8,
      });
    }
  }

  reset() {
    this.particles = [];
    this.popups = [];
    this.banners = [];
    this.beams = [];
    this.rings = [];
    this.networkPulses = [];
    this.hudFlyers = [];
    this.tileBounces.clear();
  }

  startPortal(onMid) {
    this.portal = { phase: 'in', t: 0, dur: 0.42, onMid, firedMid: false };
  }

  addBanner(text, color = '#38BDF8', sub = '') {
    this.banners.unshift({ text, sub, color, t: 0, dur: 2.8 });
    if (this.banners.length > 2) this.banners.length = 2;
  }

  addPopup(gx, gy, text, color = '#FBBF24', size = 14) {
    this.popups.push({
      gx,
      gy,
      ox: (Math.random() - 0.5) * 14,
      oy: -20,
      vy: -30,
      text,
      color,
      size,
      t: 0,
      dur: 1.45,
    });
    if (this.popups.length > 40) this.popups.shift();
  }

  addBeam(gx, gy, color = '#FDE047') {
    this.beams.push({ gx, gy, color, t: 0, dur: 0.68 });
    if (this.beams.length > 14) this.beams.shift();
  }

  addRing(gx, gy, color = '#34D399', maxR = 1.65) {
    this.rings.push({ gx, gy, color, maxR, t: 0, dur: 0.56 });
    if (this.rings.length > 16) this.rings.shift();
  }

  addNetworkPulse(gx, gy, kind = 'power') {
    this.networkPulses.push({
      gx,
      gy,
      kind,
      color: kind === 'power' ? '#FACC15' : '#38BDF8',
      t: 0,
      dur: 1.15,
    });
    if (this.networkPulses.length > 6) this.networkPulses.shift();
  }

  spawnHudCoins(fromX, fromY, toX = 320, toY = 26, count = 8) {
    for (let i = 0; i < count; i++) {
      this.hudFlyers.push({
        x0: fromX + (Math.random() - 0.5) * 34,
        y0: fromY + (Math.random() - 0.5) * 20,
        x1: toX,
        y1: toY,
        delay: i * 0.045,
        t: 0,
        dur: 0.55 + Math.random() * 0.14,
      });
    }
  }

  spawnBurst(gx, gy, color, count = 12, kind = 'spark') {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = kind === 'dust' ? 18 + Math.random() * 30 : 28 + Math.random() * 48;
      this.particles.push({
        gx,
        gy,
        ox: (Math.random() - 0.5) * 10,
        oy: -6 + (Math.random() - 0.5) * 6,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd * 0.55 - (kind === 'confetti' ? 58 : 28),
        g: kind === 'dust' ? 38 : 96,
        r: kind === 'dust' ? 3.8 + Math.random() * 3.8 : 2.3 + Math.random() * 2.6,
        color,
        kind,
        t: 0,
        dur: 0.48 + Math.random() * 0.36,
      });
    }
    if (this.particles.length > 220) {
      this.particles.splice(0, this.particles.length - 220);
    }
  }

  bounceTile(idx) {
    this.tileBounces.set(idx, { t: 0, dur: 0.4 });
  }

  getTileScale(idx) {
    const b = this.tileBounces.get(idx);
    if (!b) return 1;
    const p = Math.min(1, b.t / b.dur);
    // Q 弹落位弹性曲线（微微过冲后柔和收稳）
    return 0.58 + 0.42 * (1 - Math.cos(p * Math.PI * 1.75) * (1 - p));
  }

  handleEvents(events) {
    if (!events || !events.length) return;
    for (const ev of events) {
      if (ev.type === 'build') {
        this.bounceTile(ev.idx);
        this.spawnBurst(ev.x, ev.y, ev.isRoad ? '#E2E8F0' : ev.color || '#F8FAFC', ev.isRoad ? 6 : 14, 'dust');
        this.addRing(ev.x, ev.y, ev.isRoad ? '#FDE68A' : ev.color || '#34D399', ev.isRoad ? 0.95 : 1.75);
        if (!ev.isRoad) {
          this.addBeam(ev.x, ev.y, ev.networkPulse === 'water' ? '#38BDF8' : '#FDE047');
        }
        if (ev.networkPulse) {
          this.addNetworkPulse(ev.x, ev.y, ev.networkPulse);
        }
        if (ev.popDelta > 0) {
          this.addPopup(ev.x, ev.y, `👥 +${ev.popDelta}`, '#7DD3FC', 14);
        } else if (ev.powerGen > 0) {
          this.addPopup(ev.x, ev.y, `⚡ +${ev.powerGen}`, '#FDE047', 14);
        } else if (ev.waterGen > 0) {
          this.addPopup(ev.x, ev.y, `💧 +${ev.waterGen}`, '#38BDF8', 14);
        } else if (ev.cost > 0) {
          this.addPopup(ev.x, ev.y, `-$${ev.cost}`, '#FDE68A', 13);
        }
      } else if (ev.type === 'bulldoze') {
        this.spawnBurst(ev.x, ev.y, '#CBD5E1', 14, 'dust');
        this.addRing(ev.x, ev.y, '#FB7185', 1.25);
        if (ev.refund > 0) this.addPopup(ev.x, ev.y, `+$${ev.refund}`, '#86EFAC', 13);
      } else if (ev.type === 'upgrade') {
        this.bounceTile(ev.idx);
        this.addBeam(ev.x, ev.y, '#FBBF24');
        this.addRing(ev.x, ev.y, '#FDE047', 2.0);
        this.spawnBurst(ev.x, ev.y, '#FBBF24', 16, 'confetti');
        this.addPopup(ev.x, ev.y, `★ Lv.${ev.level}`, '#FDE047', 15);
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
        this.addBeam(ev.hallX, ev.hallY, '#FDE047');
        this.spawnBurst(ev.hallX, ev.hallY, '#FBBF24', 28, 'confetti');
        this.spawnHudCoins(240, 320, 320, 26, 10);
        this.addBanner(`晋升 Lv.${ev.tier} · ${ev.title}！`, '#FBBF24', `市长建设拨款 +$${ev.grant.toLocaleString()}`);
      } else if (ev.type === 'questClaim') {
        this.addBeam(ev.hallX, ev.hallY, '#34D399');
        this.spawnBurst(ev.hallX, ev.hallY, '#34D399', 20, 'confetti');
        this.spawnHudCoins(120, 620, 320, 26, 9);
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
    for (const bd of this.birds) {
      bd.phase += dt * 7.5;
      bd.x += bd.vx * dt;
      bd.y += bd.vy * dt + Math.sin(bd.phase * 0.35) * 3 * dt;
      if (bd.x > 530) {
        bd.x = -35;
        bd.y = 480 + Math.random() * 200;
      }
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
      pop.vy *= 0.93;
    }
    for (let i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].t += dt;
      if (this.beams[i].t >= this.beams[i].dur) this.beams.splice(i, 1);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].t += dt;
      if (this.rings[i].t >= this.rings[i].dur) this.rings.splice(i, 1);
    }
    for (let i = this.networkPulses.length - 1; i >= 0; i--) {
      this.networkPulses[i].t += dt;
      if (this.networkPulses[i].t >= this.networkPulses[i].dur) this.networkPulses.splice(i, 1);
    }
    for (let i = this.hudFlyers.length - 1; i >= 0; i--) {
      const f = this.hudFlyers[i];
      if (f.delay > 0) {
        f.delay -= dt;
        continue;
      }
      f.t += dt;
      if (f.t >= f.dur) this.hudFlyers.splice(i, 1);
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
    if (this.portal) {
      this.portal.t += dt;
      if (this.portal.phase === 'in' && this.portal.t >= this.portal.dur) {
        if (!this.portal.firedMid && typeof this.portal.onMid === 'function') {
          this.portal.firedMid = true;
          this.portal.onMid();
        }
        this.portal.phase = 'out';
        this.portal.t = 0;
      } else if (this.portal.phase === 'out' && this.portal.t >= this.portal.dur) {
        this.portal = null;
      }
    }
  }
}
