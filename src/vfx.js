// 《理想之城 · POCKET MAYOR》参考视频级特效系统：
// 蓝色建造全息闪光 + 径向尘云 + 金色冲天光柱 + 烟花星火 + 飞向顶部 HUD 的人口/钞票/XP星光流 + 圆形天际线传送门
export class VFXSystem {
  constructor() {
    this.particles = [];
    this.popups = [];
    this.banners = [];
    this.beams = []; // 建造金色/碧蓝垂直光柱
    this.holograms = []; // 蓝色建造全息波纹（对应视频 00:22、00:33、00:42）
    this.rings = []; // 地表扩散冲击环
    this.networkPulses = []; // 水电建设后沿路网扩散的能量波
    this.hudFlyers = []; // 飞向顶部 HUD 的金币 / 绿钞 / XP粉星 / 蓝人口光球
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
    for (let i = 0; i < 4; i++) {
      this.clouds.push({
        x: Math.random() * 540 - 40,
        y: 120 + Math.random() * 260,
        r: 24 + Math.random() * 26,
        speed: 3.2 + Math.random() * 4.5,
        alpha: 0.08 + Math.random() * 0.06,
      });
    }
  }

  _initBirds() {
    this.birds = [];
    for (let i = 0; i < 4; i++) {
      this.birds.push({
        x: Math.random() * 520 - 20,
        y: 560 + Math.random() * 190,
        vx: 13 + Math.random() * 11,
        vy: -2.5 + Math.random() * 5,
        phase: Math.random() * Math.PI * 2,
        size: 3.2 + Math.random() * 1.6,
      });
    }
  }

  reset() {
    this.particles = [];
    this.popups = [];
    this.banners = [];
    this.beams = [];
    this.holograms = [];
    this.rings = [];
    this.networkPulses = [];
    this.hudFlyers = [];
    this.tileBounces.clear();
  }

  startPortal(onMid) {
    this.portal = { phase: 'in', t: 0, dur: 0.44, onMid, firedMid: false };
  }

  addBanner(text, color = '#38BDF8', sub = '') {
    this.banners.unshift({ text, sub, color, t: 0, dur: 2.6 });
    if (this.banners.length > 2) this.banners.length = 2;
  }

  addPopup(gx, gy, text, color = '#FBBF24', size = 14) {
    this.popups.push({
      gx,
      gy,
      ox: (Math.random() - 0.5) * 14,
      oy: -22,
      vy: -32,
      text,
      color,
      size,
      t: 0,
      dur: 1.4,
    });
    if (this.popups.length > 40) this.popups.shift();
  }

  addBeam(gx, gy, color = '#FEF08A') {
    this.beams.push({ gx, gy, color, t: 0, dur: 0.78 });
    if (this.beams.length > 14) this.beams.shift();
  }

  addHologram(gx, gy, color = '#38BDF8', fw = 1, fh = 1) {
    this.holograms.push({ gx, gy, color, fw, fh, t: 0, dur: 0.52 });
    if (this.holograms.length > 12) this.holograms.shift();
  }

  addRing(gx, gy, color = '#34D399', maxR = 1.8) {
    this.rings.push({ gx, gy, color, maxR, t: 0, dur: 0.58 });
    if (this.rings.length > 16) this.rings.shift();
  }

  addNetworkPulse(gx, gy, kind = 'power') {
    this.networkPulses.push({
      gx,
      gy,
      kind,
      color: kind === 'power' ? '#FACC15' : '#38BDF8',
      t: 0,
      dur: 1.25,
    });
    if (this.networkPulses.length > 6) this.networkPulses.shift();
  }

  // kind: 'coin' | 'bill' | 'xp' | 'pop'
  spawnHudFlyers(fromX, fromY, toX, toY, kind = 'coin', count = 6) {
    for (let i = 0; i < count; i++) {
      this.hudFlyers.push({
        x0: fromX + (Math.random() - 0.5) * 32,
        y0: fromY + (Math.random() - 0.5) * 20,
        x1: toX,
        y1: toY,
        kind,
        delay: i * 0.05,
        t: 0,
        dur: 0.58 + Math.random() * 0.16,
      });
    }
  }

  spawnHudCoins(fromX, fromY, toX = 420, toY = 90, count = 7) {
    this.spawnHudFlyers(fromX, fromY, toX, toY, 'coin', count);
  }

  spawnBurst(gx, gy, color, count = 14, kind = 'spark') {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = kind === 'dust' ? 22 + Math.random() * 34 : 32 + Math.random() * 58;
      this.particles.push({
        gx,
        gy,
        ox: (Math.random() - 0.5) * 10,
        oy: -6 + (Math.random() - 0.5) * 6,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd * 0.58 - (kind === 'confetti' ? 72 : kind === 'firework' ? 88 : 30),
        g: kind === 'dust' ? 32 : 108,
        r: kind === 'dust' ? 4.4 + Math.random() * 4.4 : 2.4 + Math.random() * 2.8,
        color,
        kind,
        t: 0,
        dur: 0.52 + Math.random() * 0.42,
      });
    }
    if (this.particles.length > 260) {
      this.particles.splice(0, this.particles.length - 260);
    }
  }

  bounceTile(idx) {
    this.tileBounces.set(idx, { t: 0, dur: 0.46 });
  }

  getTileScale(idx) {
    const b = this.tileBounces.get(idx);
    if (!b) return 1;
    const p = Math.min(1, b.t / b.dur);
    return 0.52 + 0.48 * (1 - Math.cos(p * Math.PI * 1.8) * (1 - p));
  }

  handleEvents(events, projectFn = null) {
    if (!events || !events.length) return;
    for (const ev of events) {
      if (ev.type === 'build') {
        this.bounceTile(ev.idx);
        this.spawnBurst(ev.x, ev.y, ev.isRoad ? '#E2E8F0' : '#F8FAFC', ev.isRoad ? 9 : 16, 'dust');
        this.addRing(ev.x, ev.y, ev.isRoad ? '#FDE68A' : ev.color || '#34D399', ev.isRoad ? 1.05 : 1.9);
        if (!ev.isRoad) {
          const [fw, fh] = Array.isArray(ev.footprint) ? ev.footprint : [1, 1];
          this.addHologram(ev.x, ev.y, '#38BDF8', fw, fh);
          this.addBeam(ev.x, ev.y, ev.networkPulse === 'water' ? '#38BDF8' : '#FEF08A');
          this.spawnBurst(ev.x, ev.y, '#FEF08A', 14, 'firework');
          if (projectFn) {
            const [sx, sy] = projectFn(ev.x, ev.y);
            if (ev.popDelta > 0) {
              this.spawnHudFlyers(sx, sy - 24, 178, 30, 'pop', 5);
            }
            this.spawnHudFlyers(sx, sy - 18, 36, 36, 'xp', 4);
          }
        }
        if (ev.networkPulse) {
          this.addNetworkPulse(ev.x, ev.y, ev.networkPulse);
        }
        if (ev.popDelta > 0) {
          this.addPopup(ev.x, ev.y, `👥 +${ev.popDelta}`, '#7DD3FC', 15);
        } else if (ev.powerGen > 0) {
          this.addPopup(ev.x, ev.y, `⚡ +${ev.powerGen}`, '#FDE047', 15);
        } else if (ev.waterGen > 0) {
          this.addPopup(ev.x, ev.y, `💧 +${ev.waterGen}`, '#38BDF8', 15);
        } else if (ev.cost > 0) {
          this.addPopup(ev.x, ev.y, `-$${ev.cost}`, '#FDE68A', 13);
        }
      } else if (ev.type === 'bulldoze') {
        this.spawnBurst(ev.x, ev.y, '#CBD5E1', 14, 'dust');
        this.addRing(ev.x, ev.y, '#FB7185', 1.25);
        if (ev.refund > 0) this.addPopup(ev.x, ev.y, `+$${ev.refund}`, '#86EFAC', 13);
      } else if (ev.type === 'upgrade') {
        this.bounceTile(ev.idx);
        this.addHologram(ev.x, ev.y, '#38BDF8');
        this.addBeam(ev.x, ev.y, '#FBBF24');
        this.addRing(ev.x, ev.y, '#FDE047', 2.1);
        this.spawnBurst(ev.x, ev.y, '#FBBF24', 18, 'confetti');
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
        this.spawnHudFlyers(240, 320, 412, 92, 'coin', 9);
        this.spawnHudFlyers(240, 320, 36, 36, 'xp', 6);
        this.addBanner(`晋升 Lv.${ev.tier} · ${ev.title}！`, '#FBBF24', `市长建设拨款 +$${ev.grant.toLocaleString()}`);
      } else if (ev.type === 'questClaim') {
        this.addBeam(ev.hallX, ev.hallY, '#34D399');
        this.spawnBurst(ev.hallX, ev.hallY, '#34D399', 18, 'confetti');
        if (ev.bills > 0) this.spawnHudFlyers(110, 740, 412, 62, 'bill', 5);
        if (ev.reward > 0) this.spawnHudFlyers(110, 740, 412, 92, 'coin', 6);
        this.spawnHudFlyers(110, 740, 36, 36, 'xp', 5);
      } else if (ev.type === 'discovery') {
        this.spawnHudFlyers(240, 340, 412, 52, 'xp', 6);
        this.addBanner(`🎓 ${ev.title}`, ev.color || '#34D399', `${ev.tip.slice(0, 26)} +$${ev.reward}`);
      } else if (ev.type === 'festival') {
        this.addBeam(ev.x, ev.y, '#F472B6');
        this.addRing(ev.x, ev.y, '#FDE047', 3.4);
        this.spawnBurst(ev.x, ev.y, '#F472B6', 24, 'firework');
        this.spawnBurst(ev.x, ev.y, '#FDE047', 18, 'confetti');
        this.addPopup(ev.x, ev.y, '🎆 市民盛会！', '#FDE047', 16);
        this.addBanner(`🎆 ${ev.name}盛会开幕！`, '#F472B6', '全城幸福 +8 · 3日文旅消费大幅升温');
      } else if (ev.type === 'ecoFilter') {
        this.addHologram(ev.x, ev.y, '#34D399');
        this.addRing(ev.x, ev.y, '#34D399', 2.2);
        this.spawnBurst(ev.x, ev.y, '#34D399', 16, 'spark');
        this.addPopup(ev.x, ev.y, '🌿 减污 -40%', '#4ADE80', 14);
      } else if (ev.type === 'expandLand') {
        this.addHologram(ev.centerX, ev.centerY, '#34D399');
        this.addBeam(ev.centerX, ev.centerY, '#FDE047');
        this.addRing(ev.centerX, ev.centerY, '#34D399', 3.6);
        this.spawnBurst(ev.centerX, ev.centerY, '#FDE047', 26, 'confetti');
        this.spawnBurst(ev.centerX, ev.centerY, '#86EFAC', 18, 'dust');
        if (Array.isArray(ev.tiles)) {
          for (const pt of ev.tiles) {
            if ((pt.x + pt.y) % 3 === 0) this.spawnBurst(pt.x, pt.y, '#A7F3D0', 4, 'dust');
          }
        }
        const tileCount = Array.isArray(ev.tiles) && ev.tiles.length ? ev.tiles.length : 64;
        this.addPopup(ev.centerX, ev.centerY, `🗺 +${tileCount}格「${ev.name}」`, '#4ADE80', 15);
        this.addBanner(
          `🗺 领土扩建成功：解锁「${ev.name}」`,
          '#34D399',
          `新增 ${tileCount} 格可建规划用地（版图 ${ev.unlockedSectors}/${ev.totalSectors} 区）`
        );
      } else if (ev.type === 'synergy') {
        this.addPopup(ev.x, ev.y, ev.label, ev.color || '#34D399', 13);
      } else if (ev.type === 'eventNotice') {
        this.addBanner(`市民请愿：${ev.title}`, '#38BDF8', '点击任务菜单批示市民请愿');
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
        bd.y = 540 + Math.random() * 200;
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
    for (let i = this.holograms.length - 1; i >= 0; i--) {
      this.holograms[i].t += dt;
      if (this.holograms[i].t >= this.holograms[i].dur) this.holograms.splice(i, 1);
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
