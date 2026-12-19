// 封神小将 3.0 · AAA 级 Canvas 2D 战斗特效、打击停顿、镜头震动与奥义特写系统
import { W } from './config.js';

const FONT_CALLI = `'Kaiti SC', 'STKaiti', 'KaiTi', 'Songti SC', Georgia, serif`;
const FONT_SANS = `'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif`;

export class VfxSystem {
  constructor() {
    this.particles = [];
    this.slashes = [];
    this.bolts = [];
    this.rings = [];
    this.groundZones = [];
    this.ultCutIn = null;
    this.shakeAmp = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.hitStopTimer = 0;
    this.flashAlpha = 0;
    this.flashColor = '#FFF5CC';
  }

  reset() {
    this.particles = [];
    this.slashes = [];
    this.bolts = [];
    this.rings = [];
    this.groundZones = [];
    this.ultCutIn = null;
    this.shakeAmp = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.hitStopTimer = 0;
    this.flashAlpha = 0;
  }

  triggerShake(amp = 7) {
    this.shakeAmp = Math.min(18, Math.max(this.shakeAmp, amp));
  }

  triggerHitStop(sec = 0.04) {
    this.hitStopTimer = Math.max(this.hitStopTimer, Math.min(0.085, sec));
  }

  triggerFlash(color = '#FFF5CC', alpha = 0.35) {
    this.flashColor = color;
    this.flashAlpha = Math.max(this.flashAlpha, alpha);
  }

  triggerUltCutIn({ heroId, heroName, ultName, quote, color = '#FF6B3D', accent = '#FFE066', side = 'player' }) {
    this.ultCutIn = {
      heroId,
      heroName,
      ultName,
      quote,
      color,
      accent,
      side,
      timer: 1.45,
      duration: 1.45,
    };
    this.triggerHitStop(0.065);
    this.triggerShake(11);
    this.triggerFlash(accent, 0.38);
  }

  spawnBurst(x, y, color = '#FFE066', count = 14, opts = {}) {
    const speed = opts.speed || 150;
    const size = opts.size || 3.8;
    const life = opts.life || 0.45;
    const additive = opts.additive !== false;
    for (let i = 0; i < count; i++) {
      if (this.particles.length > 220) this.particles.shift();
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const spd = speed * (0.4 + Math.random() * 0.85);
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (opts.upward || 20),
        size: size * (0.65 + Math.random() * 0.7),
        color,
        life: life * (0.7 + Math.random() * 0.5),
        maxLife: life,
        gravity: opts.gravity ?? 120,
        additive,
        shape: opts.shape || 'spark',
      });
    }
  }

  spawnSlash(x, y, angle = 0, color = '#FFE066', radius = 34, width = 7) {
    if (this.slashes.length > 36) this.slashes.shift();
    this.slashes.push({
      x,
      y,
      angle,
      color,
      radius,
      width,
      life: 0.28,
      maxLife: 0.28,
    });
  }

  spawnRing(x, y, maxR = 72, color = '#FFE066', lineWidth = 4, life = 0.42) {
    if (this.rings.length > 32) this.rings.shift();
    this.rings.push({
      x,
      y,
      maxR,
      color,
      lineWidth,
      life,
      maxLife: life,
    });
  }

  spawnLightning(points, color = '#7CE8FF', life = 0.34) {
    if (!points || points.length < 2) return;
    if (this.bolts.length > 20) this.bolts.shift();
    // 预生成锯齿折线点，渲染更锋利
    const segments = [];
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      const steps = 5;
      const pts = [{ x: a.x, y: a.y }];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      const nx = -dy / len;
      const ny = dx / len;
      for (let s = 1; s < steps; s++) {
        const t = s / steps;
        const jit = (Math.random() - 0.5) * Math.min(26, len * 0.22);
        pts.push({ x: a.x + dx * t + nx * jit, y: a.y + dy * t + ny * jit });
      }
      pts.push({ x: b.x, y: b.y });
      segments.push(pts);
    }
    this.bolts.push({ segments, color, life, maxLife: life });
  }

  spawnGroundZone(x, y, radius, kind = 'fire', life = 2.6) {
    if (this.groundZones.length > 14) this.groundZones.shift();
    this.groundZones.push({ x, y, radius, kind, life, maxLife: life });
  }

  update(dt) {
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
    }
    if (this.shakeAmp > 0.15) {
      this.shakeAmp = Math.max(0, this.shakeAmp - dt * 36);
      this.shakeX = (Math.random() * 2 - 1) * this.shakeAmp;
      this.shakeY = (Math.random() * 2 - 1) * this.shakeAmp;
    } else {
      this.shakeAmp = 0;
      this.shakeX = 0;
      this.shakeY = 0;
    }
    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.8);
    }
    if (this.ultCutIn) {
      this.ultCutIn.timer -= dt;
      if (this.ultCutIn.timer <= 0) this.ultCutIn = null;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      p.vx *= 0.96;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].life -= dt;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].life -= dt;
      if (this.rings[i].life <= 0) this.rings.splice(i, 1);
    }
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      this.bolts[i].life -= dt;
      if (this.bolts[i].life <= 0) this.bolts.splice(i, 1);
    }
    for (let i = this.groundZones.length - 1; i >= 0; i--) {
      this.groundZones[i].life -= dt;
      if (this.groundZones[i].life <= 0) this.groundZones.splice(i, 1);
    }
  }

  renderGroundZones(ctx, yMapper) {
    if (!this.groundZones.length) return;
    ctx.save();
    for (const z of this.groundZones) {
      const sy = yMapper ? yMapper(z.y) : z.y;
      const a = Math.min(1, z.life / 0.6) * 0.55;
      const g = ctx.createRadialGradient(z.x, sy, 4, z.x, sy, z.radius);
      if (z.kind === 'frost') {
        g.addColorStop(0, `rgba(140, 235, 255, ${a})`);
        g.addColorStop(0.65, `rgba(52, 168, 224, ${a * 0.6})`);
        g.addColorStop(1, 'rgba(52, 168, 224, 0)');
      } else if (z.kind === 'thunder') {
        g.addColorStop(0, `rgba(168, 128, 255, ${a})`);
        g.addColorStop(0.65, `rgba(92, 180, 255, ${a * 0.55})`);
        g.addColorStop(1, 'rgba(92, 180, 255, 0)');
      } else {
        g.addColorStop(0, `rgba(255, 165, 62, ${a})`);
        g.addColorStop(0.6, `rgba(218, 56, 32, ${a * 0.65})`);
        g.addColorStop(1, 'rgba(218, 56, 32, 0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(z.x, sy, z.radius, z.radius * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  renderWorldVfx(ctx) {
    // 1. 冲击波扩散环
    if (this.rings.length) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const r of this.rings) {
        const prog = 1 - r.life / r.maxLife;
        const rad = 8 + r.maxR * Math.pow(prog, 0.72);
        ctx.globalAlpha = Math.max(0, (1 - prog) * 0.88);
        ctx.strokeStyle = r.color;
        ctx.lineWidth = Math.max(1, r.lineWidth * (1 - prog * 0.65));
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, rad, rad * 0.68, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. 刀客狂墨寒芒月牙刀光（黑墨飞溅残影 + 朱砂血刃 + 冷铁白芯！）
    if (this.slashes.length) {
      // 先在正常混合层绘黑墨残弧与溅墨点
      ctx.save();
      for (const s of this.slashes) {
        const prog = 1 - s.life / s.maxLife;
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.angle + prog * 0.55);
        ctx.globalAlpha = Math.max(0, (1 - prog) * 0.78);
        ctx.strokeStyle = '#0A0908';
        ctx.lineWidth = s.width * 1.45 * (1 - prog * 0.6);
        ctx.lineCap = 'butt';
        ctx.beginPath();
        ctx.arc(0, 0, s.radius * (0.76 + prog * 0.4), -1.25, 1.05);
        ctx.stroke();
        // 飞溅墨点
        ctx.fillStyle = '#0D0B0A';
        for (let k = 0; k < 3; k++) {
          const da = -0.7 + k * 0.75;
          const dr = s.radius * (0.95 + prog * 0.48) + k * 3;
          ctx.fillRect(Math.cos(da) * dr, Math.sin(da) * dr, 3.2, 1.6);
        }
        ctx.restore();
      }
      ctx.restore();

      // 再叠加冷铁白刃与朱砂血锋
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const s of this.slashes) {
        const prog = 1 - s.life / s.maxLife;
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.angle + prog * 0.55);
        ctx.globalAlpha = Math.max(0, 1 - prog);
        ctx.strokeStyle = s.color || '#D93829';
        ctx.lineWidth = s.width * 0.92 * (1 - prog * 0.7);
        ctx.lineCap = 'butt';
        ctx.beginPath();
        ctx.arc(0, 0, s.radius * (0.8 + prog * 0.36), -1.12, 0.92);
        ctx.stroke();
        ctx.strokeStyle = '#F7EFE0';
        ctx.lineWidth = Math.max(1.1, s.width * 0.36 * (1 - prog));
        ctx.beginPath();
        ctx.arc(0, 0, s.radius * (0.84 + prog * 0.36), -0.88, 0.68);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    // 3. 锯齿连锁闪电
    if (this.bolts.length) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const b of this.bolts) {
        const alpha = Math.max(0, b.life / b.maxLife);
        ctx.globalAlpha = alpha;
        for (const seg of b.segments) {
          ctx.strokeStyle = b.color;
          ctx.lineWidth = 5.5;
          ctx.lineJoin = 'round';
          ctx.beginPath();
          seg.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
          ctx.stroke();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2.0;
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 4. 粒子火花与莲花光屑
    if (this.particles.length) {
      ctx.save();
      for (const p of this.particles) {
        const a = Math.max(0, Math.min(1, p.life / p.maxLife));
        ctx.globalCompositeOperation = p.additive ? 'lighter' : 'source-over';
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        if (p.shape === 'diamond') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.life * 8);
          const s = p.size * (0.5 + a * 0.6);
          ctx.beginPath();
          ctx.moveTo(0, -s * 1.4);
          ctx.lineTo(s, 0);
          ctx.lineTo(0, s * 1.4);
          ctx.lineTo(-s, 0);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(0.8, p.size * a), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  renderScreenOverlay(ctx, H, drawHeroAvatarFn) {
    // 1. 暴击/大招闪屏光晕
    if (this.flashAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = this.flashAlpha * 0.6;
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    // 2. 硬派水墨刀客斜切「血墨奥义特写横幅」
    const u = this.ultCutIn;
    if (!u) return;
    const prog = 1 - u.timer / u.duration;
    const slideIn = prog < 0.16 ? prog / 0.16 : 1;
    const fadeOut = prog > 0.78 ? (1 - prog) / 0.22 : 1;
    const ease = 1 - Math.pow(1 - slideIn, 3);
    const cy = H * 0.36;

    ctx.save();
    ctx.globalAlpha = Math.max(0, fadeOut);
    ctx.translate((1 - ease) * (u.side === 'player' ? -W * 0.7 : W * 0.7), 0);

    // 浓墨血红斜切刀锋幕布
    ctx.beginPath();
    ctx.moveTo(0, cy - 42);
    ctx.lineTo(W, cy - 60);
    ctx.lineTo(W, cy + 42);
    ctx.lineTo(0, cy + 60);
    ctx.closePath();
    const bg = ctx.createLinearGradient(0, cy - 50, W, cy + 50);
    bg.addColorStop(0, '#090807');
    bg.addColorStop(0.45, '#5C110D');
    bg.addColorStop(0.7, '#241410');
    bg.addColorStop(1, '#090807');
    ctx.fillStyle = bg;
    ctx.fill();

    // 寒铁暗金上下刃边
    ctx.strokeStyle = '#CFA258';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(0, cy - 42);
    ctx.lineTo(W, cy - 60);
    ctx.moveTo(0, cy + 60);
    ctx.lineTo(W, cy + 42);
    ctx.stroke();

    // 极速冷铁干笔速度线
    ctx.save();
    ctx.strokeStyle = 'rgba(234, 224, 200, 0.26)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 8; i++) {
      const ly = cy - 34 + i * 11;
      const sx = ((prog * 760 + i * 87) % (W + 140)) - 140;
      ctx.beginPath();
      ctx.moveTo(sx, ly);
      ctx.lineTo(sx + 118, ly - 4.5);
      ctx.stroke();
    }
    ctx.restore();

    // 刀客八角铁框大肖像
    if (drawHeroAvatarFn) {
      drawHeroAvatarFn(ctx, u.heroId, 82, cy + 4, 34);
    }

    // 右侧朱砂方印「奥义」
    ctx.save();
    ctx.fillStyle = '#B8231B';
    ctx.fillRect(W - 58, cy - 34, 32, 32);
    ctx.strokeStyle = '#EED49B';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(W - 56, cy - 32, 28, 28);
    ctx.font = `900 13px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#F5ECD8';
    ctx.fillText('奥义', W - 42, cy - 17.5);
    ctx.restore();

    // 绝学名书法大字
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `900 12px ${FONT_CALLI}`;
    ctx.fillStyle = '#E8C684';
    ctx.fillText(`${u.heroName} · 刀意破阵`, 132, cy - 22);

    ctx.font = `900 29px ${FONT_CALLI}`;
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(8, 6, 5, 0.96)';
    ctx.strokeText(u.ultName, 130, cy + 8);
    ctx.fillStyle = '#F6EFE0';
    ctx.fillText(u.ultName, 130, cy + 8);

    if (u.quote) {
      ctx.font = `700 11.5px ${FONT_SANS}`;
      ctx.fillStyle = '#D8C7A4';
      ctx.fillText(`「${u.quote}」`, 132, cy + 32);
    }
    ctx.restore();
  }
}
