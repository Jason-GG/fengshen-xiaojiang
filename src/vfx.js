// 《斩光 · SLASH DRIFT》视觉特效引擎：弹簧时空网格、斩光拖尾、多边形断体、冲击波、连锁闪电与镜头反馈

class SpringGrid {
  constructor(arena) {
    this.cols = 11;
    this.rows = 16;
    this.points = [];
    this.rebuild(arena);
  }

  rebuild(arena) {
    this.arena = arena;
    this.points = [];
    for (let r = 0; r <= this.rows; r++) {
      for (let c = 0; c <= this.cols; c++) {
        const bx = arena.x + (arena.w * c) / this.cols;
        const by = arena.y + (arena.h * r) / this.rows;
        this.points.push({ bx, by, x: bx, y: by, vx: 0, vy: 0, glow: 0 });
      }
    }
  }

  impulse(x, y, radius, force, glowBoost = 1) {
    const rSq = radius * radius;
    for (const p of this.points) {
      const dx = p.x - x;
      const dy = p.y - y;
      const dSq = dx * dx + dy * dy;
      if (dSq < rSq && dSq > 1) {
        const d = Math.sqrt(dSq);
        const f = (1 - d / radius) * force;
        p.vx += (dx / d) * f;
        p.vy += (dy / d) * f;
        p.glow = Math.min(1, p.glow + (1 - d / radius) * glowBoost);
      }
    }
  }

  impulseSegment(x1, y1, x2, y2, radius, force) {
    const steps = 4;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      this.impulse(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, radius, force, 0.7);
    }
  }

  step(dt) {
    const stiffness = 120;
    const damping = Math.pow(0.015, dt);
    for (const p of this.points) {
      const fx = (p.bx - p.x) * stiffness;
      const fy = (p.by - p.y) * stiffness;
      p.vx = (p.vx + fx * dt) * damping;
      p.vy = (p.vy + fy * dt) * damping;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.glow > 0) p.glow = Math.max(0, p.glow - dt * 1.9);
    }
  }

  draw(ctx, accentColor = '#38BDF8') {
    const cols = this.cols + 1;
    ctx.save();
    ctx.lineWidth = 1;

    // 水平网格线
    for (let r = 0; r <= this.rows; r++) {
      ctx.beginPath();
      let rowGlow = 0;
      for (let c = 0; c <= this.cols; c++) {
        const p = this.points[r * cols + c];
        if (p.glow > rowGlow) rowGlow = p.glow;
        if (c === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = rowGlow > 0.12 ? accentColor : 'rgba(56, 189, 248, 0.085)';
      ctx.globalAlpha = rowGlow > 0.12 ? 0.1 + rowGlow * 0.28 : 1;
      ctx.stroke();
    }

    // 垂直网格线
    for (let c = 0; c <= this.cols; c++) {
      ctx.beginPath();
      let colGlow = 0;
      for (let r = 0; r <= this.rows; r++) {
        const p = this.points[r * cols + c];
        if (p.glow > colGlow) colGlow = p.glow;
        if (r === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = colGlow > 0.12 ? accentColor : 'rgba(56, 189, 248, 0.085)';
      ctx.globalAlpha = colGlow > 0.12 ? 0.1 + colGlow * 0.28 : 1;
      ctx.stroke();
    }

    // 发光交点星芒
    for (const p of this.points) {
      if (p.glow > 0.18) {
        ctx.globalAlpha = p.glow * 0.65;
        ctx.fillStyle = accentColor;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.5 + p.glow * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

export class VFXSystem {
  constructor(arena) {
    this.grid = new SpringGrid(arena);
    this.stars = Array.from({ length: 54 }, (_, i) => ({
      x: ((i * 97) % 480),
      y: ((i * 173) % 920),
      r: 0.7 + (i % 3) * 0.55,
      speed: 6 + (i % 5) * 4,
      phase: i * 0.9,
      color: i % 7 === 0 ? '#7DD3FC' : i % 11 === 0 ? '#DDD6FE' : '#E2E8F0',
    }));
    this.slashes = [];
    this.halves = [];
    this.rings = [];
    this.particles = [];
    this.bolts = [];
    this.texts = [];
    this.banners = [];
    this.shake = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.flashAlpha = 0;
    this.flashColor = '#38BDF8';
    this.time = 0;
  }

  resize(arena) {
    this.grid.rebuild(arena);
  }

  reset(arena) {
    this.grid.rebuild(arena);
    this.slashes = [];
    this.halves = [];
    this.rings = [];
    this.particles = [];
    this.bolts = [];
    this.texts = [];
    this.banners = [];
    this.shake = 0;
    this.flashAlpha = 0;
  }

  kick(amount, angle = null) {
    this.shake = Math.min(18, Math.max(this.shake, amount));
    if (angle !== null) {
      this.shakeX += Math.cos(angle) * amount * 0.55;
      this.shakeY += Math.sin(angle) * amount * 0.55;
    }
  }

  flash(color, alpha = 0.22) {
    this.flashColor = color;
    this.flashAlpha = Math.max(this.flashAlpha, alpha);
  }

  addSlash(segments, color, width, isEcho = false) {
    for (const seg of segments) {
      this.slashes.push({
        x1: seg.x1,
        y1: seg.y1,
        x2: seg.x2,
        y2: seg.y2,
        color,
        width: isEcho ? width * 0.72 : width,
        life: isEcho ? 0.26 : 0.34,
        maxLife: isEcho ? 0.26 : 0.34,
        isEcho,
      });
      this.grid.impulseSegment(seg.x1, seg.y1, seg.x2, seg.y2, 85, isEcho ? 120 : 210);
      // 沿刀痕洒出星光碎屑
      const n = isEcho ? 6 : 12;
      for (let i = 0; i < n; i++) {
        const t = Math.random();
        const px = seg.x1 + (seg.x2 - seg.x1) * t;
        const py = seg.y1 + (seg.y2 - seg.y1) * t;
        const perp = seg.angle + (Math.random() < 0.5 ? 1 : -1) * (Math.PI / 2 + (Math.random() - 0.5) * 0.7);
        const spd = 40 + Math.random() * 140;
        this.particles.push({
          x: px,
          y: py,
          vx: Math.cos(perp) * spd,
          vy: Math.sin(perp) * spd,
          r: 1.5 + Math.random() * 2.2,
          color: i % 3 === 0 ? '#F8FAFC' : color,
          life: 0.28 + Math.random() * 0.24,
          maxLife: 0.52,
        });
      }
    }
  }

  addCutHalves(x, y, radius, color, cutAngle, isBoss = false) {
    const perp = cutAngle + Math.PI / 2;
    const sepSpeed = isBoss ? 125 : 88;
    for (const side of [-1, 1]) {
      this.halves.push({
        x: x + Math.cos(perp) * side * 3,
        y: y + Math.sin(perp) * side * 3,
        vx: Math.cos(perp) * side * sepSpeed + Math.cos(cutAngle) * 35,
        vy: Math.sin(perp) * side * sepSpeed + Math.sin(cutAngle) * 35,
        angle: cutAngle,
        rotSpeed: side * (2.6 + Math.random() * 2.2),
        radius,
        side,
        color,
        life: isBoss ? 0.85 : 0.48,
        maxLife: isBoss ? 0.85 : 0.48,
      });
    }
    this.addRing(x, y, radius * 0.5, isBoss ? radius * 4.5 : radius * 2.6, color, isBoss ? 0.55 : 0.3);
    this.burst(x, y, color, isBoss ? 36 : 14, isBoss ? 260 : 175);
    this.grid.impulse(x, y, isBoss ? 190 : 95, isBoss ? 420 : 195, isBoss ? 1 : 0.75);
  }

  addRing(x, y, r0, r1, color, duration = 0.35, width = 3) {
    this.rings.push({ x, y, r0, r1, color, life: duration, maxLife: duration, width });
  }

  burst(x, y, color, count = 12, maxSpeed = 180) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      const spd = 35 + Math.random() * maxSpeed;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 1.6 + Math.random() * 2.6,
        color: i % 4 === 0 ? '#F8FAFC' : color,
        life: 0.25 + Math.random() * 0.32,
        maxLife: 0.57,
      });
    }
  }

  addLightning(x1, y1, x2, y2, color = '#FBBF24') {
    const pts = [{ x: x1, y: y1 }];
    const steps = 5;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / len;
    const ny = dx / len;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const jitter = (Math.random() - 0.5) * 24;
      pts.push({ x: x1 + dx * t + nx * jitter, y: y1 + dy * t + ny * jitter });
    }
    pts.push({ x: x2, y: y2 });
    this.bolts.push({ pts, color, life: 0.24, maxLife: 0.24 });
  }

  addText(x, y, text, color = '#F8FAFC', size = 16, duration = 0.65) {
    let tx = Math.max(46, Math.min(434, x + (Math.random() - 0.5) * 10));
    let ty = y;
    // 自动错位防叠字（保证连斩标与伤害数字清晰分离）
    for (let pass = 0; pass < 4; pass++) {
      const clash = this.texts.some((t) => Math.abs(t.x - tx) < 62 && Math.abs(t.y - ty) < 24);
      if (!clash) break;
      ty -= 24;
    }
    this.texts.push({
      x: tx,
      y: Math.max(118, ty),
      vy: -48,
      text,
      color,
      size,
      life: duration,
      maxLife: duration,
    });
  }

  addBanner(text, color = '#38BDF8') {
    this.banners.push({ text, color, life: 1.4, maxLife: 1.4 });
  }

  handleEvents(events) {
    for (const ev of events) {
      if (ev.type === 'slash') {
        this.addSlash(ev.segments, ev.color, ev.width, ev.isEcho);
        if (!ev.isEcho) {
          const ang = ev.segments[0] ? ev.segments[0].angle : 0;
          this.kick(ev.kills >= 2 ? 9 : ev.kills > 0 ? 5.5 : 3, ang);
          if (ev.kills >= 3) this.flash(ev.color, 0.16);
        }
      } else if (ev.type === 'enemyCut') {
        this.addCutHalves(ev.x, ev.y, ev.radius, ev.color, ev.cutAngle, ev.isBoss);
      } else if (ev.type === 'parry') {
        this.addRing(ev.x, ev.y, 6, 56, '#38BDF8', 0.34, 3.5);
        this.burst(ev.x, ev.y, '#7DD3FC', 14, 210);
        this.addText(ev.x, ev.y - 16, '弹反 PARRY!', '#38BDF8', 17, 0.72);
        this.flash('#38BDF8', 0.16);
        this.kick(6.5);
      } else if (ev.type === 'shieldBlock') {
        this.burst(ev.x, ev.y, '#FBBF24', 10, 160);
        this.addText(ev.x, ev.y - 18, '正面格挡 · 绕后斩!', '#FBBF24', 13, 0.75);
      } else if (ev.type === 'explosion') {
        this.addRing(ev.x, ev.y, 10, ev.radius, ev.color || '#F43F5E', 0.42, 4);
        this.burst(ev.x, ev.y, ev.color || '#F43F5E', 22, 240);
        this.grid.impulse(ev.x, ev.y, ev.radius * 1.35, 340, 1);
        this.kick(8.5);
      } else if (ev.type === 'frostNova') {
        this.addRing(ev.x, ev.y, 8, ev.radius, '#67E8F9', 0.38, 3.5);
        this.burst(ev.x, ev.y, '#67E8F9', 16, 170);
      } else if (ev.type === 'lightning') {
        this.addLightning(ev.x1, ev.y1, ev.x2, ev.y2, '#FBBF24');
      } else if (ev.type === 'damageText') {
        const txt = ev.label ? `${ev.label} ${ev.value}` : `${ev.value}`;
        this.addText(ev.x, ev.y, txt, ev.color || '#F8FAFC', ev.crit ? 18 : 14, ev.crit ? 0.78 : 0.56);
      } else if (ev.type === 'multiKill') {
        const label = ev.count >= 4 ? `★ ${ev.count} 连瞬斩！` : `${ev.count} 连斩！`;
        this.addText(ev.x, ev.y - 30, label, '#FBBF24', 20, 0.9);
      } else if (ev.type === 'overdriveStart') {
        this.addBanner('OVERDRIVE · 斩光超载！', '#FBBF24');
        this.flash('#FBBF24', 0.14);
      } else if (ev.type === 'bannerPop') {
        this.addBanner(ev.text, ev.color || '#38BDF8');
      } else if (ev.type === 'playerHurt') {
        this.flash('#F43F5E', 0.32);
        this.kick(13);
        this.addRing(ev.x, ev.y, 10, 95, '#F43F5E', 0.42, 4);
        this.burst(ev.x, ev.y, '#FB7185', 20, 220);
      } else if (ev.type === 'barrierBreak') {
        this.flash('#38BDF8', 0.22);
        this.kick(7);
        this.addRing(ev.x, ev.y, 12, 78, '#67E8F9', 0.38, 3.5);
        this.addText(ev.x, ev.y - 22, '护盾抵挡!', '#67E8F9', 16, 0.75);
      } else if (ev.type === 'heal') {
        this.addRing(ev.x, ev.y, 8, 52, '#34D399', 0.45, 3);
        this.addText(ev.x, ev.y - 22, '+1 晶心', '#34D399', 16, 0.85);
      } else if (ev.type === 'bossDefeat') {
        this.flash('#FBBF24', 0.34);
        this.kick(16);
        this.addBanner(`首领斩落 · ${ev.name}`, '#FBBF24');
      } else if (ev.type === 'spark') {
        this.burst(ev.x, ev.y, ev.color || '#38BDF8', 6, 110);
      }
    }
  }

  step(dt, H) {
    this.time += dt;
    this.grid.step(dt);

    for (const s of this.stars) {
      s.y += s.speed * dt;
      if (s.y > H + 10) {
        s.y = -10;
        s.x = (s.x + 137) % 480;
      }
    }

    if (this.shake > 0.1) {
      this.shake *= Math.pow(0.001, dt);
      this.shakeX = (Math.random() - 0.5) * 2 * this.shake;
      this.shakeY = (Math.random() - 0.5) * 2 * this.shake;
    } else {
      this.shake = 0;
      this.shakeX = 0;
      this.shakeY = 0;
    }

    if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.4);

    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].life -= dt;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }

    for (let i = this.halves.length - 1; i >= 0; i--) {
      const h = this.halves[i];
      h.life -= dt;
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      h.vx *= Math.pow(0.08, dt);
      h.vy *= Math.pow(0.08, dt);
      h.angle += h.rotSpeed * dt;
      if (h.life <= 0) this.halves.splice(i, 1);
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].life -= dt;
      if (this.rings[i].life <= 0) this.rings.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.06, dt);
      p.vy *= Math.pow(0.06, dt);
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.bolts.length - 1; i >= 0; i--) {
      this.bolts[i].life -= dt;
      if (this.bolts[i].life <= 0) this.bolts.splice(i, 1);
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      t.y += t.vy * dt;
      t.vy *= Math.pow(0.25, dt);
      if (t.life <= 0) this.texts.splice(i, 1);
    }

    for (let i = this.banners.length - 1; i >= 0; i--) {
      this.banners[i].life -= dt;
      if (this.banners[i].life <= 0) this.banners.splice(i, 1);
    }
  }

  drawStars(ctx) {
    ctx.save();
    for (const s of this.stars) {
      const twinkle = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(this.time * 2.2 + s.phase));
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawEffects(ctx) {
    ctx.save();

    // 断体两半
    for (const h of this.halves) {
      const a = Math.max(0, h.life / h.maxLife);
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.rotate(h.angle);
      ctx.globalAlpha = a * 0.9;
      ctx.fillStyle = h.color;
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      if (h.side > 0) {
        ctx.arc(0, 0, h.radius * 0.92, 0, Math.PI);
      } else {
        ctx.arc(0, 0, h.radius * 0.92, Math.PI, Math.PI * 2);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 炽白切口锋芒高光
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-h.radius * 0.92, 0);
      ctx.lineTo(h.radius * 0.92, 0);
      ctx.stroke();
      ctx.restore();
    }

    // 斩光光带（外晕 + 炽白刀心）
    ctx.lineCap = 'round';
    for (const s of this.slashes) {
      const p = Math.max(0, s.life / s.maxLife);
      ctx.save();
      ctx.globalAlpha = p * (s.isEcho ? 0.55 : 0.85);
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width * p * 0.9;
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
      ctx.stroke();

      ctx.globalAlpha = p;
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = Math.max(2, s.width * p * 0.34);
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
      ctx.stroke();
      ctx.restore();
    }

    // 连锁闪电
    for (const b of this.bolts) {
      const p = Math.max(0, b.life / b.maxLife);
      ctx.save();
      ctx.globalAlpha = p;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      b.pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.restore();
    }

    // 冲击波环
    for (const r of this.rings) {
      const p = 1 - r.life / r.maxLife;
      const rad = r.r0 + (r.r1 - r.r0) * (1 - Math.pow(1 - p, 3));
      ctx.save();
      ctx.globalAlpha = (1 - p) * 0.85;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = Math.max(1, r.width * (1 - p * 0.6));
      ctx.beginPath();
      ctx.arc(r.x, r.y, Math.max(1, rad), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 霓虹粒子
    for (const pt of this.particles) {
      const p = Math.max(0, pt.life / pt.maxLife);
      ctx.globalAlpha = p;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r * (0.4 + p * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }

    // 飘浮伤害与提示字
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const t of this.texts) {
      const p = Math.max(0, t.life / t.maxLife);
      const scale = p > 0.8 ? 1 + (p - 0.8) * 1.6 : 1;
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.scale(scale, scale);
      ctx.globalAlpha = Math.min(1, p * 1.4);
      ctx.font = `800 ${t.size}px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(4, 7, 16, 0.95)';
      ctx.lineWidth = 4.8;
      ctx.strokeText(t.text, 0, 0);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, 0, 0);
      ctx.restore();
    }

    ctx.restore();
  }
}
