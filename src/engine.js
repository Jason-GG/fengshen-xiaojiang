// 《斩光 · SLASH DRIFT》纯无头游戏核心引擎（零 DOM/Canvas 依赖，支持单元测试、自动化模拟与 H5/微信小游戏共用）
import {
  LOGICAL_W,
  TOP_HUD_H,
  BLADE_MAP,
  BLADE_STYLES,
  ENEMY_TYPES,
  BOSS_TYPES,
  RELICS,
  RELIC_MAP,
  buildWavePlan,
} from './config.js';

export function createDefaultSave() {
  return {
    version: 1,
    bestScore: 0,
    bestWave: 0,
    bestCombo: 0,
    totalKills: 0,
    totalParries: 0,
    totalRuns: 0,
    selectedBlade: 'azure',
    soundOn: true,
    seenRelics: [],
    seenEnemies: ['drone', 'turret'],
    bossesDefeated: [],
    guideSeen: false,
  };
}

export function normalizeSave(raw) {
  const base = createDefaultSave();
  if (!raw || typeof raw !== 'object') return base;
  const out = { ...base, ...raw };
  if (!BLADE_MAP[out.selectedBlade]) out.selectedBlade = 'azure';
  out.seenRelics = Array.isArray(out.seenRelics) ? [...new Set(out.seenRelics)] : [];
  out.seenEnemies = Array.isArray(out.seenEnemies) ? [...new Set(out.seenEnemies)] : base.seenEnemies;
  out.bossesDefeated = Array.isArray(out.bossesDefeated) ? [...new Set(out.bossesDefeated)] : [];
  out.soundOn = out.soundOn !== false;
  return out;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function dist(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

function angleDiff(a, b) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// 计算点 (px, py) 到线段 (ax, ay)-(bx, by) 的最近距离与投影参数 t ∈ [0,1]
export function pointToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) {
    return { dist: Math.hypot(px - ax, py - ay), t: 0, cx: ax, cy: ay };
  }
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / lenSq, 0, 1);
  const cx = ax + dx * t;
  const cy = ay + dy * t;
  return { dist: Math.hypot(px - cx, py - cy), t, cx, cy };
}

// 带墙壁折光反弹的斩击路径几何计算
export function computeDashSegments(startX, startY, dirX, dirY, totalLen, bounds, maxBounces = 0) {
  const len = Math.hypot(dirX, dirY);
  if (len < 1e-5 || totalLen <= 1) return [];
  let dx = dirX / len;
  let dy = dirY / len;
  let cx = clamp(startX, bounds.left, bounds.right);
  let cy = clamp(startY, bounds.top, bounds.bottom);
  let rem = totalLen;
  let bouncesLeft = maxBounces;
  const segs = [];

  for (let iter = 0; iter <= maxBounces && rem > 1; iter++) {
    let tHit = rem;
    let hitX = false;
    let hitY = false;

    if (dx > 1e-6) {
      const tx = (bounds.right - cx) / dx;
      if (tx < tHit) {
        tHit = tx;
        hitX = true;
        hitY = false;
      }
    } else if (dx < -1e-6) {
      const tx = (bounds.left - cx) / dx;
      if (tx < tHit) {
        tHit = tx;
        hitX = true;
        hitY = false;
      }
    }

    if (dy > 1e-6) {
      const ty = (bounds.bottom - cy) / dy;
      if (ty < tHit) {
        tHit = ty;
        hitX = false;
        hitY = true;
      } else if (Math.abs(ty - tHit) < 1e-4 && (hitX || hitY)) {
        hitY = true;
      }
    } else if (dy < -1e-6) {
      const ty = (bounds.top - cy) / dy;
      if (ty < tHit) {
        tHit = ty;
        hitX = false;
        hitY = true;
      } else if (Math.abs(ty - tHit) < 1e-4 && (hitX || hitY)) {
        hitY = true;
      }
    }

    tHit = Math.max(0, tHit);
    const nx = clamp(cx + dx * tHit, bounds.left, bounds.right);
    const ny = clamp(cy + dy * tHit, bounds.top, bounds.bottom);
    if (Math.hypot(nx - cx, ny - cy) > 0.5) {
      segs.push({
        x1: cx,
        y1: cy,
        x2: nx,
        y2: ny,
        angle: Math.atan2(ny - cy, nx - cx),
        bounced: hitX || hitY,
      });
    }

    rem -= tHit;
    cx = nx;
    cy = ny;

    if ((hitX || hitY) && bouncesLeft > 0 && rem > 12) {
      if (hitX) dx = -dx;
      if (hitY) dy = -dy;
      bouncesLeft--;
    } else {
      break;
    }
  }
  return segs;
}

export class SlashEngine {
  constructor({ height = 844, bladeId = 'azure', save = null, rng = Math.random } = {}) {
    this.W = LOGICAL_W;
    this.H = Math.max(640, height);
    this.rng = rng;
    this.save = save || createDefaultSave();
    this.blade = BLADE_MAP[bladeId] || BLADE_STYLES[0];
    this.arena = this._computeArena(this.H);

    this.events = [];
    this.nextId = 1;

    // 圣遗物等级表
    this.relics = {};
    if (this.blade.startsWithRelic) {
      this.relics[this.blade.startsWithRelic] = 1;
      if (!this.save.seenRelics.includes(this.blade.startsWithRelic)) {
        this.save.seenRelics.push(this.blade.startsWithRelic);
      }
    }

    // 玩家状态
    this.player = {
      x: this.arena.cx,
      y: this.arena.y + this.arena.h * 0.72,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      radius: 14,
      hp: this.blade.maxHp,
      maxHp: this.blade.maxHp,
      barrier: 0,
      charges: this.blade.maxCharges,
      maxCharges: this.blade.maxCharges,
      rechargeTimer: 0,
      invuln: 0.6,
      dashAnim: 0,
      focus: 1,
      focusMax: 2.35,
      orbitAngle: 0,
      vampireCounter: 0,
    };

    // 瞄准与子弹时间状态
    this.aim = {
      active: false,
      pointerX: this.player.x,
      pointerY: this.player.y - 120,
      downX: 0,
      downY: 0,
      valid: false,
      segments: [],
      endX: this.player.x,
      endY: this.player.y,
      previewEnemyIds: [],
      previewBulletIds: [],
      previewShieldBlocks: [],
      totalLen: 0,
    };

    // 局内进度与状态
    this.state = 'playing'; // playing | drafting | victory | gameover
    this.endless = false;
    this.wave = 1;
    this.wavePlan = null;
    this.waveTimer = 0;
    this.waveBannerTimer = 0;
    this.waveBannerText = '';
    this.waveBannerSub = '';
    this.bossWarningTimer = 0;
    this.waveClearDelay = 0;
    this.timeScale = 1;
    this.elapsed = 0;
    this.hitstop = 0;

    // 实体池
    this.enemies = [];
    this.spawns = [];
    this.bullets = [];
    this.lasers = [];
    this.hazards = []; // bomber bombs, flame wakes, echo slashes, singularities
    this.orbs = []; // xp/score star motes

    // 计分与连斩
    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.maxCombo = 0;
    this.overdrive = false;
    this.kills = 0;
    this.parries = 0;
    this.dashes = 0;
    this.draftChoices = null;

    // 键盘微调输入
    this.keys = { up: false, down: false, left: false, right: false };

    this._syncPlayerStats();
    this.startWave(1);
  }

  _computeArena(H) {
    const padX = 18;
    const top = TOP_HUD_H + 8;
    const bottomPad = 20;
    const w = this.W - padX * 2;
    const h = Math.max(460, H - top - bottomPad);
    return {
      x: padX,
      y: top,
      w,
      h,
      cx: padX + w / 2,
      cy: top + h / 2,
      left: padX + 16,
      right: padX + w - 16,
      top: top + 16,
      bottom: top + h - 16,
    };
  }

  resize(H) {
    this.H = Math.max(640, H);
    this.arena = this._computeArena(this.H);
    this.player.x = clamp(this.player.x, this.arena.left, this.arena.right);
    this.player.y = clamp(this.player.y, this.arena.top, this.arena.bottom);
    for (const e of this.enemies) {
      e.x = clamp(e.x, this.arena.left, this.arena.right);
      e.y = clamp(e.y, this.arena.top, this.arena.bottom);
    }
  }

  emit(type, payload = {}) {
    this.events.push({ type, ...payload });
  }

  drainEvents() {
    if (!this.events.length) return [];
    const out = this.events;
    this.events = [];
    return out;
  }

  relicLevel(id) {
    return this.relics[id] || 0;
  }

  getDashRange() {
    const ric = this.relicLevel('wall_ricochet');
    return this.blade.dashRange * (1 + ric * 0.16);
  }

  getSlashWidth() {
    return this.blade.slashWidth + this.relicLevel('keen_edge') * 8;
  }

  getSlashDamage(isAimed = false) {
    let dmg = this.blade.damage * (1 + this.relicLevel('keen_edge') * 0.30);
    if (this.overdrive) {
      dmg *= 1.25 + this.relicLevel('fever_surge') * 0.25;
    }
    if (isAimed && this.relicLevel('time_weaver') > 0) {
      dmg *= 1 + 0.2 + this.relicLevel('time_weaver') * 0.12;
    }
    return Math.round(dmg);
  }

  getOverdriveThreshold() {
    const lv = this.relicLevel('fever_surge');
    return Math.max(3, 6 - lv * 2);
  }

  getComboDuration() {
    return 3.4 * (1 + this.relicLevel('fever_surge') * 0.42);
  }

  getRechargeTime() {
    const oc = this.relicLevel('overcharge_core');
    return this.blade.rechargeTime / (1 + oc * 0.32);
  }

  _syncPlayerStats() {
    const newMaxCharges = this.blade.maxCharges + this.relicLevel('overcharge_core');
    if (newMaxCharges > this.player.maxCharges) {
      this.player.charges += newMaxCharges - this.player.maxCharges;
    }
    this.player.maxCharges = newMaxCharges;
    this.player.charges = Math.min(this.player.charges, this.player.maxCharges);
    this.player.focusMax = 2.35 * (1 + this.relicLevel('time_weaver') * 0.45);
  }

  startWave(waveNum) {
    this.wave = waveNum;
    if (waveNum > this.save.bestWave) this.save.bestWave = waveNum;
    this.wavePlan = buildWavePlan(waveNum);
    this.waveTimer = 0;
    this.waveClearDelay = 0;
    this.spawns = [];
    this.lasers = [];

    // 流光护盾每波刷新
    const pa = this.relicLevel('phase_aegis');
    if (pa > 0) {
      this.player.barrier = Math.max(this.player.barrier, pa >= 3 ? 2 : 1);
    }

    // 充能补满一半以上，保持开波爽快
    this.player.charges = Math.max(this.player.charges, Math.min(this.player.maxCharges, 2));

    if (this.wavePlan.isBoss) {
      const bossSpec = BOSS_TYPES.find((b) => b.id === this.wavePlan.bossId) || BOSS_TYPES[0];
      this.bossWarningTimer = 1.15;
      this.waveBannerTimer = 2.2;
      this.waveBannerText = `第 ${waveNum} 波 · 星穹首领`;
      this.waveBannerSub = `${bossSpec.name} · ${bossSpec.subtitle}`;
      this.emit('bossWarning', { boss: bossSpec, wave: waveNum });
      this._queueBoss(bossSpec, this.wavePlan.bossTier || 0);
    } else {
      this.waveBannerTimer = 1.65;
      this.waveBannerText = `WAVE ${String(waveNum).padStart(2, '0')}`;
      this.waveBannerSub = waveNum === 1 ? '按住瞄准 · 松手斩光' : this.endless ? '无尽修罗 · 斩破虚空' : '清扫星穹敌阵';
      this.emit('waveStart', { wave: waveNum });
    }

    this._pendingSubphases = (this.wavePlan.subphases || []).map((sp) => ({
      ...sp,
      triggered: false,
    }));
  }

  _pickSpawnPoint(minDistFromPlayer = 120) {
    const a = this.arena;
    for (let i = 0; i < 18; i++) {
      const x = a.left + 22 + this.rng() * (a.w - 76);
      const y = a.top + 22 + this.rng() * (a.h - 76);
      if (dist(x, y, this.player.x, this.player.y) >= minDistFromPlayer) {
        return { x, y };
      }
    }
    return {
      x: a.cx + (this.rng() - 0.5) * 180,
      y: a.top + 90 + this.rng() * 140,
    };
  }

  _queueSubphase(sp) {
    for (const grp of sp.enemies) {
      for (let i = 0; i < grp.count; i++) {
        const pt = this._pickSpawnPoint(115);
        this.spawns.push({
          type: grp.type,
          x: pt.x,
          y: pt.y,
          timer: 0.65,
          maxTimer: 0.65,
          isBoss: false,
        });
      }
    }
  }

  _queueBoss(bossSpec, tier = 0) {
    this.spawns.push({
      type: bossSpec.id,
      x: this.arena.cx,
      y: this.arena.top + 115,
      timer: 1.05,
      maxTimer: 1.05,
      isBoss: true,
      bossSpec,
      tier,
    });
  }

  _spawnEnemy(type, x, y) {
    const spec = ENEMY_TYPES[type] || ENEMY_TYPES.drone;
    const waveScale = 1 + Math.max(0, this.wave - 1) * 0.085;
    const hp = Math.round(spec.hp * waveScale);
    if (!this.save.seenEnemies.includes(type) && type !== 'mini_shard') {
      this.save.seenEnemies.push(type);
    }
    const e = {
      id: this.nextId++,
      type,
      isBoss: false,
      name: spec.name,
      x: clamp(x, this.arena.left, this.arena.right),
      y: clamp(y, this.arena.top, this.arena.bottom),
      vx: 0,
      vy: 0,
      hp,
      maxHp: hp,
      radius: spec.radius,
      speed: spec.speed * (1 + Math.min(0.45, (this.wave - 1) * 0.025)),
      color: spec.color,
      shape: spec.shape,
      score: spec.score,
      angle: Math.atan2(this.player.y - y, this.player.x - x),
      aiTimer: 0.6 + this.rng() * 0.9,
      aiState: 'idle', // idle | windup | lunge | laser
      targetAngle: 0,
      frozen: 0,
      stunned: 0,
      flash: 0,
      empowered: false,
      shieldBroken: false,
      spin: this.rng() * Math.PI * 2,
    };
    this.enemies.push(e);
    this.emit('enemySpawn', { x: e.x, y: e.y, color: e.color, radius: e.radius });
    return e;
  }

  _spawnBoss(spec, tier, x, y) {
    const mult = 1 + tier * 0.65;
    const hp = Math.round(spec.hp * mult);
    const e = {
      id: this.nextId++,
      type: spec.id,
      isBoss: true,
      bossSpec: spec,
      name: spec.name,
      en: spec.en,
      x,
      y,
      vx: 0,
      vy: 0,
      hp,
      maxHp: hp,
      radius: spec.radius,
      speed: 48,
      color: spec.color,
      accent: spec.accent,
      shape: 'boss',
      score: Math.round(spec.score * mult),
      angle: Math.PI / 2,
      phase: 1,
      aiTimer: 1.1,
      attackIdx: 0,
      petalAngle: 0,
      petalsAlive: spec.petals || 0,
      petalNodes:
        spec.id === 'crimson_leviathan'
          ? Array.from({ length: 4 }, (_, i) => ({
              idx: i,
              hp: Math.round(180 * mult),
              maxHp: Math.round(180 * mult),
              alive: true,
              angleOffset: (i * Math.PI) / 2,
            }))
          : [],
      frozen: 0,
      stunned: 0,
      flash: 0,
      staggerTimer: 0,
      spin: 0,
    };
    this.enemies.push(e);
    this.emit('bossSpawn', { x, y, color: spec.color, name: spec.name });
    return e;
  }

  // ============ 瞄准与子弹时间 ============

  beginAim(x, y) {
    if (this.state !== 'playing') return;
    if (this.player.charges < 1) {
      this.emit('noCharge', { x: this.player.x, y: this.player.y });
      return;
    }
    this.aim.active = true;
    this.aim.downX = x;
    this.aim.downY = y;
    this.aim.pointerX = x;
    this.aim.pointerY = y;
    this._recomputeAim();
    this.emit('aimStart', { x: this.player.x, y: this.player.y });
  }

  updateAim(x, y) {
    if (!this.aim.active) return;
    this.aim.pointerX = x;
    this.aim.pointerY = y;
    this._recomputeAim();
  }

  cancelAim() {
    if (!this.aim.active) return;
    this.aim.active = false;
    this.aim.valid = false;
    this.aim.segments = [];
    this.aim.previewEnemyIds = [];
    this.aim.previewBulletIds = [];
    this.aim.previewShieldBlocks = [];
  }

  _recomputeAim() {
    const px = this.player.x;
    const py = this.player.y;
    const dx = this.aim.pointerX - px;
    const dy = this.aim.pointerY - py;
    const d = Math.hypot(dx, dy);

    // 如果按在角色正中心且未拖动，则视为取消态
    if (d < 24) {
      this.aim.valid = false;
      this.aim.segments = [];
      this.aim.previewEnemyIds = [];
      this.aim.previewBulletIds = [];
      this.aim.previewShieldBlocks = [];
      return;
    }

    const maxRange = this.getDashRange();
    // 延伸过光标一点 (+54px)，保证点在敌人身上能干脆利落“穿透斩断”而不是停在面前
    const desiredLen = clamp(d + 54, 96, maxRange);
    const bounces = this.relicLevel('wall_ricochet');
    const segs = computeDashSegments(px, py, dx, dy, desiredLen, this.arena, bounces);

    this.aim.valid = segs.length > 0;
    this.aim.segments = segs;
    this.aim.totalLen = segs.reduce((s, g) => s + dist(g.x1, g.y1, g.x2, g.y2), 0);
    if (segs.length > 0) {
      const last = segs[segs.length - 1];
      this.aim.endX = last.x2;
      this.aim.endY = last.y2;
      this.player.angle = segs[0].angle;
    }

    // 计算实时命中预览（目标锁定 + 弹反锁定 + 玄盾警示）
    const slashW = this.getSlashWidth();
    const hitEnemies = [];
    const shieldBlocks = [];
    const pierceShield = this.relicLevel('shield_breaker') > 0;

    for (const e of this.enemies) {
      for (const seg of segs) {
        const hit = pointToSegment(e.x, e.y, seg.x1, seg.y1, seg.x2, seg.y2);
        if (hit.dist <= e.radius + slashW * 0.58) {
          hitEnemies.push(e.id);
          if (!pierceShield && this._isFrontShieldBlocked(e, seg.angle)) {
            shieldBlocks.push(e.id);
          }
          break;
        }
      }
    }

    const hitBullets = [];
    for (const b of this.bullets) {
      if (b.friendly) continue;
      for (const seg of segs) {
        const hit = pointToSegment(b.x, b.y, seg.x1, seg.y1, seg.x2, seg.y2);
        if (hit.dist <= b.radius + slashW * 0.75) {
          hitBullets.push(b.id);
          break;
        }
      }
    }

    this.aim.previewEnemyIds = hitEnemies;
    this.aim.previewBulletIds = hitBullets;
    this.aim.previewShieldBlocks = shieldBlocks;
  }

  _isFrontShieldBlocked(enemy, slashAngle) {
    if (enemy.type !== 'aegis' || enemy.shieldBroken || enemy.frozen > 0 || enemy.stunned > 0) {
      return false;
    }
    // 玩家冲刺方向与敌人朝向相反时，说明正撞在盾牌正面
    const incomingAngle = slashAngle + Math.PI;
    return Math.abs(angleDiff(enemy.angle, incomingAngle)) < 1.08;
  }

  releaseAim() {
    if (!this.aim.active) return { dashed: false };
    this._recomputeAim();
    const wasValid = this.aim.valid && this.aim.segments.length > 0 && this.player.charges >= 1;
    const segs = this.aim.segments.slice();
    const totalLen = this.aim.totalLen;
    this.aim.active = false;
    this.aim.valid = false;
    this.aim.segments = [];
    this.aim.previewEnemyIds = [];
    this.aim.previewBulletIds = [];
    this.aim.previewShieldBlocks = [];

    if (!wasValid) return { dashed: false };

    return this._executeSlash(segs, totalLen, { isEcho: false, aimed: true });
  }

  // 直接指定方向斩击（供键盘、测试、AI 模拟使用）
  dashToward(tx, ty) {
    if (this.state !== 'playing' || this.player.charges < 1) return { dashed: false };
    this.beginAim(tx, ty);
    return this.releaseAim();
  }

  _executeSlash(segs, totalLen, { isEcho = false, aimed = false } = {}) {
    const slashW = this.getSlashWidth();
    const baseDmg = isEcho
      ? Math.round(this.getSlashDamage(false) * (0.45 + this.relicLevel('echo_phantom') * 0.23))
      : this.getSlashDamage(aimed);

    if (!isEcho) {
      this.player.charges = Math.max(0, this.player.charges - 1);
      this.dashes++;
      this.save.guideSeen = true;
      const last = segs[segs.length - 1];
      this.player.x = last.x2;
      this.player.y = last.y2;
      this.player.angle = last.angle;
      // 柔和余速滑行
      this.player.vx = Math.cos(last.angle) * 140;
      this.player.vy = Math.sin(last.angle) * 140;
      this.player.invuln = Math.max(this.player.invuln, 0.34);
      this.player.dashAnim = 0.22;
    }

    const hitEnemySet = new Set();
    let killsThisSlash = 0;
    let parriesThisSlash = 0;
    let shieldBlocked = false;
    let hitsThisSlash = 0;
    const hitPoints = [];

    const pierceShield = this.relicLevel('shield_breaker') > 0;

    // 1. 弹反敌方弹幕！
    for (const b of this.bullets) {
      if (b.friendly || b.dead) continue;
      for (const seg of segs) {
        const res = pointToSegment(b.x, b.y, seg.x1, seg.y1, seg.x2, seg.y2);
        if (res.dist <= b.radius + slashW * 0.78) {
          this._parryBullet(b, seg.angle);
          parriesThisSlash++;
          break;
        }
      }
    }

    // 2. 判定斩中敌人与 Boss 龙晶节点
    for (const e of this.enemies) {
      if (e.dead) continue;

      // 断界龙枢的外围龙晶节点
      if (e.isBoss && e.petalNodes && e.petalNodes.length) {
        for (const node of e.petalNodes) {
          if (!node.alive) continue;
          const na = e.petalAngle + node.angleOffset;
          const nx = e.x + Math.cos(na) * (e.radius + 32);
          const ny = e.y + Math.sin(na) * (e.radius + 32);
          for (const seg of segs) {
            const h = pointToSegment(nx, ny, seg.x1, seg.y1, seg.x2, seg.y2);
            if (h.dist <= 16 + slashW * 0.58) {
              node.hp -= baseDmg;
              this.emit('damageText', { x: nx, y: ny - 10, value: baseDmg, color: '#FBBF24', crit: true });
              if (node.hp <= 0) {
                node.alive = false;
                e.staggerTimer = 3.2;
                this.emit('explosion', { x: nx, y: ny, radius: 68, color: '#FBBF24' });
                this.emit('bannerPop', { text: '龙晶破碎 · 核心易伤！', color: '#FBBF24' });
              }
              break;
            }
          }
        }
      }

      for (const seg of segs) {
        const h = pointToSegment(e.x, e.y, seg.x1, seg.y1, seg.x2, seg.y2);
        if (h.dist <= e.radius + slashW * 0.6) {
          if (hitEnemySet.has(e.id)) break;
          hitEnemySet.add(e.id);
          hitsThisSlash++;
          hitPoints.push({ x: e.x, y: e.y, angle: seg.angle });

          let dmg = baseDmg;
          let label = null;
          let crit = false;

          // 检查炽阳玄枢的旋转护盾瓣
          if (e.isBoss && e.type === 'solar_sentinel' && !pierceShield && e.petalsAlive > 0) {
            const hitAng = Math.atan2(h.cy - e.y, h.cx - e.x);
            let blockedByPetal = false;
            for (let p = 0; p < e.petalsAlive; p++) {
              const pa = e.petalAngle + (p * Math.PI * 2) / e.petalsAlive;
              if (Math.abs(angleDiff(pa, hitAng)) < 0.42) {
                blockedByPetal = true;
                break;
              }
            }
            if (blockedByPetal) {
              dmg = Math.round(dmg * 0.4);
              label = '护瓣减伤';
            }
          }

          if (!pierceShield && this._isFrontShieldBlocked(e, seg.angle)) {
            dmg = Math.round(dmg * 0.25);
            shieldBlocked = true;
            label = '格挡';
            this.emit('shieldBlock', { x: e.x, y: e.y, angle: e.angle });
          } else {
            // 背刺判定（玄盾守卫）
            if (e.type === 'aegis' && !e.shieldBroken) {
              const incoming = seg.angle + Math.PI;
              if (Math.abs(angleDiff(e.angle, incoming)) > 1.85) {
                dmg = Math.round(dmg * 2.2);
                crit = true;
                label = '背刺!';
              }
            }
            // 穿云枪骑蓄力破招暴击
            if (e.type === 'lancer' && e.aiState === 'windup') {
              dmg = Math.round(dmg * 2.0);
              crit = true;
              label = '破招!';
              e.aiState = 'idle';
              e.aiTimer = 1.1;
            }
            // 首领破甲加成 / 易伤加成
            if (e.isBoss) {
              if (this.relicLevel('shield_breaker') > 0) {
                dmg = Math.round(dmg * (1 + this.relicLevel('shield_breaker') * 0.35));
              }
              if (e.staggerTimer > 0) {
                dmg = Math.round(dmg * 1.75);
                crit = true;
                label = '弱点!';
              }
            }
            // 冰冻易伤
            if (e.frozen > 0 && this.relicLevel('shatter_ice') > 0) {
              dmg = Math.round(dmg * (1 + 0.35 * this.relicLevel('shatter_ice')));
              crit = true;
            }
          }

          const killed = this._damageEnemy(e, dmg, {
            cutAngle: seg.angle,
            crit,
            label,
            source: isEcho ? 'echo' : 'slash',
          });
          if (killed) killsThisSlash++;

          // 九霄连雷
          const chainLv = this.relicLevel('chain_lightning');
          if (chainLv > 0) {
            this._triggerChainLightning(e, Math.round(baseDmg * (0.42 + chainLv * 0.12)), 1 + chainLv);
          }
          break;
        }
      }
    }

    // 3. 斩击特效与残痕
    this.emit('slash', {
      segments: segs,
      color: isEcho ? '#A78BFA' : this.blade.color,
      width: slashW,
      isEcho,
      kills: killsThisSlash,
      parries: parriesThisSlash,
      overdrive: this.overdrive,
    });

    if (!isEcho) {
      // 击杀返还斩击充能（核心心流循环！）
      if (killsThisSlash > 0) {
        const refund = Math.min(this.player.maxCharges - this.player.charges, Math.min(2, killsThisSlash));
        this.player.charges = Math.min(this.player.maxCharges, this.player.charges + refund);
        this.hitstop = Math.max(this.hitstop, killsThisSlash >= 2 ? 0.055 : 0.036);
      } else if (parriesThisSlash > 0) {
        this.player.charges = Math.min(this.player.maxCharges, this.player.charges + 1);
        this.hitstop = Math.max(this.hitstop, 0.045);
      } else if (hitsThisSlash > 0) {
        this.hitstop = Math.max(this.hitstop, 0.028);
      }

      // 残影追斩
      if (this.relicLevel('echo_phantom') > 0) {
        this.hazards.push({
          kind: 'echo_slash',
          segments: segs.map((s) => ({ ...s })),
          totalLen,
          timer: 0.24,
        });
      }

      // 赤焰残痕
      const blazeLv = this.relicLevel('blaze_wake');
      if (blazeLv > 0) {
        for (const seg of segs) {
          this.hazards.push({
            kind: 'blaze_wake',
            x1: seg.x1,
            y1: seg.y1,
            x2: seg.x2,
            y2: seg.y2,
            timer: 2.2 + blazeLv * 0.4,
            tick: 0.15,
            dmg: Math.round(24 + blazeLv * 14),
          });
        }
      }

      // 双生十字斩（单刀命中 2+ 目标）
      const crossLv = this.relicLevel('cross_slash');
      if (crossLv > 0 && hitPoints.length >= 2) {
        const mid = hitPoints[Math.floor(hitPoints.length / 2)];
        const perp = mid.angle + Math.PI / 2;
        const half = 95 + crossLv * 24;
        const cSeg = {
          x1: mid.x - Math.cos(perp) * half,
          y1: mid.y - Math.sin(perp) * half,
          x2: mid.x + Math.cos(perp) * half,
          y2: mid.y + Math.sin(perp) * half,
          angle: perp,
        };
        this._applyCrossSlash(cSeg, Math.round(baseDmg * (0.65 + crossLv * 0.2)));
      }

      // 落点圣遗物触发：玄冰爆裂 / 黑洞归墟 / 星陨震波
      const ex = this.player.x;
      const ey = this.player.y;

      const frostLv = this.relicLevel('frost_nova');
      if (frostLv > 0) {
        const r = 92 + frostLv * 18;
        this.emit('frostNova', { x: ex, y: ey, radius: r });
        for (const e of this.enemies) {
          if (!e.dead && dist(ex, ey, e.x, e.y) <= r + e.radius) {
            e.frozen = Math.max(e.frozen, (e.isBoss ? 0.7 : 1.7) + frostLv * 0.45);
            this._damageEnemy(e, Math.round(baseDmg * (0.35 + frostLv * 0.12)), {
              cutAngle: Math.atan2(e.y - ey, e.x - ex),
              source: 'frost',
            });
          }
        }
      }

      const singLv = this.relicLevel('singularity_pull');
      if (singLv > 0) {
        this.hazards.push({
          kind: 'singularity',
          x: ex,
          y: ey,
          radius: 130 + singLv * 25,
          strength: 240 + singLv * 70,
          timer: 0.75 + singLv * 0.2,
          maxTimer: 0.75 + singLv * 0.2,
        });
      }

      const meteorLv = this.relicLevel('meteor_slam');
      if (meteorLv > 0 && totalLen >= 160) {
        const r = 112 + meteorLv * 18;
        this.emit('explosion', { x: ex, y: ey, radius: r, color: '#F59E0B' });
        for (const e of this.enemies) {
          if (!e.dead && dist(ex, ey, e.x, e.y) <= r + e.radius) {
            if (e.type === 'aegis') e.shieldBroken = true;
            this._damageEnemy(e, Math.round(baseDmg * (0.62 + meteorLv * 0.2)), {
              cutAngle: Math.atan2(e.y - ey, e.x - ex),
              crit: true,
              label: '星陨',
              source: 'meteor',
            });
          }
        }
      }

      if (killsThisSlash >= 2) {
        this.emit('multiKill', { count: killsThisSlash, x: ex, y: ey });
      }
    }

    return {
      dashed: true,
      hits: hitsThisSlash,
      kills: killsThisSlash,
      parries: parriesThisSlash,
      shieldBlocked,
      segments: segs,
    };
  }

  _applyCrossSlash(seg, dmg) {
    this.emit('slash', {
      segments: [seg],
      color: '#FBBF24',
      width: 22,
      isEcho: true,
      kills: 0,
      parries: 0,
      overdrive: true,
    });
    for (const e of this.enemies) {
      if (e.dead) continue;
      const h = pointToSegment(e.x, e.y, seg.x1, seg.y1, seg.x2, seg.y2);
      if (h.dist <= e.radius + 16) {
        this._damageEnemy(e, dmg, { cutAngle: seg.angle, crit: true, label: '十字斩', source: 'cross' });
      }
    }
  }

  _parryBullet(b, slashAngle) {
    b.friendly = true;
    b.parried = true;
    this.parries++;
    this.save.totalParries++;

    // 优先锁向最近敌人，否则沿斩击方向轰回
    let target = null;
    let bestD = Infinity;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const d = dist(b.x, b.y, e.x, e.y);
      if (d < bestD) {
        bestD = d;
        target = e;
      }
    }
    const ang = target ? Math.atan2(target.y - b.y, target.x - b.x) : slashAngle;
    const spd = 470;
    b.vx = Math.cos(ang) * spd;
    b.vy = Math.sin(ang) * spd;
    b.damage = Math.round(185 * (this.blade.parryMult || 1));
    b.color = '#38BDF8';
    b.radius = 9;
    b.life = 2.5;

    this._addCombo(1, b.x, b.y);
    this.score += 120;
    this.emit('parry', { x: b.x, y: b.y, angle: ang });

    // 弹反超新星：额外裂变追踪星弹 + 返充能
    const psLv = this.relicLevel('parry_supernova');
    if (psLv > 0) {
      this.player.charges = Math.min(this.player.maxCharges, this.player.charges + 1);
      for (const offset of [-0.35, 0.35]) {
        const a2 = ang + offset;
        this.bullets.push({
          id: this.nextId++,
          x: b.x,
          y: b.y,
          vx: Math.cos(a2) * 430,
          vy: Math.sin(a2) * 430,
          radius: 6,
          color: '#FBBF24',
          friendly: true,
          parried: true,
          homing: true,
          damage: Math.round(95 + psLv * 35),
          life: 1.9,
        });
      }
    }
  }

  _triggerChainLightning(originEnemy, dmg, maxTargets) {
    const candidates = this.enemies
      .filter((e) => !e.dead && e.id !== originEnemy.id && dist(originEnemy.x, originEnemy.y, e.x, e.y) <= 165)
      .sort((a, b) => dist(originEnemy.x, originEnemy.y, a.x, a.y) - dist(originEnemy.x, originEnemy.y, b.x, b.y))
      .slice(0, maxTargets);

    for (const t of candidates) {
      this.emit('lightning', { x1: originEnemy.x, y1: originEnemy.y, x2: t.x, y2: t.y });
      this._damageEnemy(t, dmg, { cutAngle: Math.atan2(t.y - originEnemy.y, t.x - originEnemy.x), source: 'lightning' });
    }
  }

  _damageEnemy(e, dmg, { cutAngle = 0, crit = false, label = null, source = 'slash' } = {}) {
    if (e.dead) return false;
    e.hp -= dmg;
    e.flash = 0.14;
    this.emit('damageText', {
      x: e.x,
      y: e.y - e.radius - 6,
      value: dmg,
      crit,
      label,
      color: crit ? '#FBBF24' : '#F8FAFC',
    });

    if (e.hp > 0) {
      // Boss 50% 血量转入二阶段
      if (e.isBoss && e.phase === 1 && e.hp <= e.maxHp * 0.52) {
        e.phase = 2;
        this.emit('bossPhase', { x: e.x, y: e.y, name: e.name, color: e.accent || e.color });
        this.emit('bannerPop', { text: `${e.name} · 二阶段狂澜！`, color: '#FB7185' });
      }
      return false;
    }

    // 击杀！
    e.dead = true;
    this.kills++;
    this.save.totalKills++;
    this._addCombo(1, e.x, e.y);

    const mult = this.overdrive ? 2 : 1 + Math.min(1, this.combo * 0.08);
    this.score += Math.round(e.score * mult);

    this.emit('enemyCut', {
      x: e.x,
      y: e.y,
      radius: e.radius,
      color: e.color,
      shape: e.shape,
      cutAngle,
      isBoss: e.isBoss,
    });

    // 生成星尘光球（视觉奖赏）
    const orbCount = e.isBoss ? 14 : 3;
    for (let i = 0; i < orbCount; i++) {
      const a = this.rng() * Math.PI * 2;
      const spd = 45 + this.rng() * 90;
      this.orbs.push({
        x: e.x,
        y: e.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        color: e.isBoss ? '#FBBF24' : e.color,
        life: 6,
      });
    }

    // 绯影剑灵被动：击杀小爆震
    if (this.blade.killBurstRadius && source === 'slash') {
      this.emit('explosion', { x: e.x, y: e.y, radius: this.blade.killBurstRadius, color: this.blade.color });
      for (const other of this.enemies) {
        if (!other.dead && dist(e.x, e.y, other.x, other.y) <= this.blade.killBurstRadius + other.radius) {
          this._damageEnemy(other, this.blade.killBurstDamage, {
            cutAngle: Math.atan2(other.y - e.y, other.x - e.x),
            source: 'burst',
          });
        }
      }
    }

    // 碎冰共振
    const shatterLv = this.relicLevel('shatter_ice');
    if (shatterLv > 0 && e.frozen > 0) {
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6 + cutAngle;
        this.bullets.push({
          id: this.nextId++,
          x: e.x,
          y: e.y,
          vx: Math.cos(a) * 340,
          vy: Math.sin(a) * 340,
          radius: 5,
          color: '#67E8F9',
          friendly: true,
          damage: Math.round(52 + shatterLv * 24),
          life: 1.1,
        });
      }
    }

    // 爆裂星核：触发 0.42s 延迟连锁爆破
    if (e.type === 'bomber') {
      this.hazards.push({
        kind: 'bomber_blast',
        x: e.x,
        y: e.y,
        radius: 118,
        timer: 0.42,
        maxTimer: 0.42,
        dmg: 145,
      });
    }

    // 分裂晶母：裂解为 3 枚晶母碎影
    if (e.type === 'splitter') {
      for (let i = 0; i < 3; i++) {
        const a = cutAngle + (i - 1) * 1.1 + (this.rng() - 0.5) * 0.3;
        const child = this._spawnEnemy('mini_shard', e.x + Math.cos(a) * 20, e.y + Math.sin(a) * 20);
        child.vx = Math.cos(a) * 140;
        child.vy = Math.sin(a) * 140;
      }
    }

    // 引力奇点：震碎灵链并眩晕周围目标
    if (e.type === 'anchor') {
      this.emit('explosion', { x: e.x, y: e.y, radius: 165, color: '#818CF8' });
      for (const other of this.enemies) {
        if (!other.dead && dist(e.x, e.y, other.x, other.y) <= 175) {
          other.stunned = Math.max(other.stunned, 2.3);
        }
      }
    }

    // 首领击杀记录
    if (e.isBoss) {
      if (!this.save.bossesDefeated.includes(e.type)) {
        this.save.bossesDefeated.push(e.type);
      }
      if (this.relicLevel('vampire_edge') > 0 && this.player.hp < this.player.maxHp) {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 1);
      }
      this.hitstop = 0.09;
      this.emit('bossDefeat', { x: e.x, y: e.y, name: e.name, color: e.color });
    }

    return true;
  }

  _addCombo(delta, x, y) {
    this.combo += delta;
    this.comboTimer = this.getComboDuration();
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;

    const wasOverdrive = this.overdrive;
    if (this.combo >= this.getOverdriveThreshold()) {
      this.overdrive = true;
      if (!wasOverdrive) {
        this.emit('overdriveStart', { x, y, combo: this.combo });
      }
    }

    // 饮血锋芒
    const vampLv = this.relicLevel('vampire_edge');
    if (vampLv > 0) {
      const need = Math.max(7, 14 - vampLv * 2);
      this.player.vampireCounter += delta;
      if (this.player.vampireCounter >= need) {
        this.player.vampireCounter = 0;
        if (this.player.hp < this.player.maxHp) {
          this.player.hp++;
          this.emit('heal', { x: this.player.x, y: this.player.y });
        } else {
          this.player.barrier = Math.min(2, this.player.barrier + 1);
        }
      }
    }

    this.emit('combo', { combo: this.combo, overdrive: this.overdrive, x, y });
  }

  _hurtPlayer(sourceX, sourceY) {
    if (this.player.invuln > 0 || this.state !== 'playing') return false;

    if (this.player.barrier > 0) {
      this.player.barrier--;
      this.player.invuln = 0.85;
      this.emit('barrierBreak', { x: this.player.x, y: this.player.y });
      return false;
    }

    this.player.hp--;
    this.player.invuln = 1.15;
    this.combo = 0;
    this.overdrive = false;
    this.comboTimer = 0;
    this.hitstop = 0.07;

    // 击退与周围弹幕微清，防连续贴脸秒杀
    const ang = Math.atan2(this.player.y - sourceY, this.player.x - sourceX);
    this.player.vx = Math.cos(ang) * 190;
    this.player.vy = Math.sin(ang) * 190;
    for (const b of this.bullets) {
      if (!b.friendly && dist(this.player.x, this.player.y, b.x, b.y) < 92) {
        b.dead = true;
      }
    }

    this.emit('playerHurt', { x: this.player.x, y: this.player.y, hp: this.player.hp });

    if (this.player.hp <= 0) {
      this._finishRun('gameover');
    }
    return true;
  }

  _finishRun(mode) {
    this.state = mode;
    this.cancelAim();
    this.save.totalRuns++;
    if (this.score > this.save.bestScore) this.save.bestScore = this.score;
    if (this.wave > this.save.bestWave) this.save.bestWave = this.wave;
    if (this.maxCombo > this.save.bestCombo) this.save.bestCombo = this.maxCombo;
    this.emit(mode === 'victory' ? 'victory' : 'gameover', {
      score: this.score,
      wave: this.wave,
      maxCombo: this.maxCombo,
      kills: this.kills,
      parries: this.parries,
    });
  }

  continueEndless() {
    if (this.state !== 'victory') return false;
    this.endless = true;
    this.state = 'playing';
    this._openDraft();
    return true;
  }

  // ============ 三选一圣遗物肉鸽 ============

  _openDraft() {
    const eligible = RELICS.filter((r) => this.relicLevel(r.id) < r.maxLevel);
    if (!eligible.length) {
      this.startWave(this.wave + 1);
      return;
    }

    // 按稀有度加权抽取 3 个不重复选项
    const pool = eligible.slice();
    const picks = [];
    while (picks.length < 3 && pool.length > 0) {
      let totalW = 0;
      const weights = pool.map((r) => {
        let w = r.rarity === 'epic' ? 1.1 : r.rarity === 'rare' ? 1.5 : 1.9;
        // 轻微倾向于已有流派协同或升级
        if (this.relicLevel(r.id) > 0) w *= 1.25;
        totalW += w;
        return w;
      });
      let roll = this.rng() * totalW;
      let idx = 0;
      for (let i = 0; i < pool.length; i++) {
        roll -= weights[i];
        if (roll <= 0) {
          idx = i;
          break;
        }
      }
      const chosen = pool.splice(idx, 1)[0];
      picks.push({
        ...chosen,
        nextLevel: this.relicLevel(chosen.id) + 1,
      });
    }

    this.state = 'drafting';
    this.draftChoices = picks;
    this.cancelAim();
    this.emit('draftOpen', { choices: picks, wave: this.wave });
  }

  chooseRelic(relicId) {
    if (this.state !== 'drafting' || !this.draftChoices) return { ok: false };
    const picked = this.draftChoices.find((c) => c.id === relicId);
    if (!picked) return { ok: false };

    this.relics[relicId] = (this.relics[relicId] || 0) + 1;
    if (!this.save.seenRelics.includes(relicId)) {
      this.save.seenRelics.push(relicId);
    }
    this._syncPlayerStats();

    // 选完回满充能，开下一波！
    this.player.charges = this.player.maxCharges;
    this.draftChoices = null;
    this.state = 'playing';
    this.emit('relicPicked', { relic: RELIC_MAP[relicId], level: this.relics[relicId] });
    this.startWave(this.wave + 1);
    return { ok: true, relicId, level: this.relics[relicId] };
  }

  // ============ 帧更新循环 ============

  step(rawDt) {
    const dtReal = Math.min(rawDt, 0.05);
    if (this.state !== 'playing') return;

    // 命中顿帧（Hitstop）
    if (this.hitstop > 0) {
      this.hitstop = Math.max(0, this.hitstop - dtReal);
      return;
    }

    // 子弹时间控制
    const targetScale =
      this.aim.active && this.player.charges >= 1
        ? this.relicLevel('time_weaver') > 0
          ? 0.08
          : 0.15
        : 1.0;
    this.timeScale += (targetScale - this.timeScale) * Math.min(1, dtReal * 18);

    if (this.aim.active) {
      this.player.focus = Math.max(0, this.player.focus - dtReal / this.player.focusMax);
      this._recomputeAim();
      if (this.player.focus <= 0) {
        this.releaseAim();
      }
    } else {
      this.player.focus = Math.min(1, this.player.focus + dtReal * 0.85);
    }

    const dt = dtReal * this.timeScale;
    this.elapsed += dt;
    this.waveTimer += dt;
    if (this.waveBannerTimer > 0) this.waveBannerTimer = Math.max(0, this.waveBannerTimer - dtReal);
    if (this.bossWarningTimer > 0) this.bossWarningTimer = Math.max(0, this.bossWarningTimer - dtReal);

    // 玩家无敌、充能、柔滑漂移与键盘微步
    if (this.player.invuln > 0) this.player.invuln = Math.max(0, this.player.invuln - dtReal);
    if (this.player.dashAnim > 0) this.player.dashAnim = Math.max(0, this.player.dashAnim - dtReal);

    if (this.player.charges < this.player.maxCharges) {
      this.player.rechargeTimer += dtReal;
      const need = this.getRechargeTime();
      if (this.player.rechargeTimer >= need) {
        this.player.rechargeTimer -= need;
        this.player.charges++;
        this.emit('chargeReady', { x: this.player.x, y: this.player.y, charges: this.player.charges });
      }
    } else {
      this.player.rechargeTimer = 0;
    }

    // 桌面端键盘微调闪避（可选辅助，丝毫不干扰主瞄准操作）
    let kx = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
    let ky = (this.keys.down ? 1 : 0) - (this.keys.up ? 1 : 0);
    if (kx || ky) {
      const kl = Math.hypot(kx, ky);
      this.player.vx += (kx / kl) * 680 * dt;
      this.player.vy += (ky / kl) * 680 * dt;
    }

    this.player.x = clamp(this.player.x + this.player.vx * dt, this.arena.left, this.arena.right);
    this.player.y = clamp(this.player.y + this.player.vy * dt, this.arena.top, this.arena.bottom);
    const damp = Math.pow(0.02, dt);
    this.player.vx *= damp;
    this.player.vy *= damp;

    // 连击倒计时
    if (this.combo > 0) {
      this.comboTimer -= dtReal;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.overdrive = false;
      }
    }

    // 周天飞刃更新
    const orbitLv = this.relicLevel('blade_orbit');
    if (orbitLv > 0) {
      this.player.orbitAngle += dt * (3.6 + orbitLv * 0.45);
      const count = 1 + orbitLv;
      const orbitR = 54;
      for (let i = 0; i < count; i++) {
        const a = this.player.orbitAngle + (i * Math.PI * 2) / count;
        const bx = this.player.x + Math.cos(a) * orbitR;
        const by = this.player.y + Math.sin(a) * orbitR;
        for (const e of this.enemies) {
          if (!e.dead && dist(bx, by, e.x, e.y) <= e.radius + 11) {
            if (!e._orbitCd || this.elapsed - e._orbitCd > 0.32) {
              e._orbitCd = this.elapsed;
              this._damageEnemy(e, Math.round(34 + orbitLv * 14), { cutAngle: a + Math.PI / 2, source: 'orbit' });
            }
          }
        }
        for (const b of this.bullets) {
          if (!b.friendly && !b.dead && dist(bx, by, b.x, b.y) <= b.radius + 11) {
            b.dead = true;
            this.emit('spark', { x: b.x, y: b.y, color: '#38BDF8' });
          }
        }
      }
    }

    // 触发子波次刷新
    for (const sp of this._pendingSubphases) {
      if (!sp.triggered && (this.waveTimer >= sp.delay || (this.enemies.length === 0 && this.spawns.length === 0))) {
        sp.triggered = true;
        this._queueSubphase(sp);
      }
    }

    // 预警圈落地生怪
    for (let i = this.spawns.length - 1; i >= 0; i--) {
      const s = this.spawns[i];
      s.timer -= dt;
      if (s.timer <= 0) {
        this.spawns.splice(i, 1);
        if (s.isBoss) {
          this._spawnBoss(s.bossSpec, s.tier, s.x, s.y);
        } else {
          this._spawnEnemy(s.type, s.x, s.y);
        }
      }
    }

    this._stepEnemies(dt);
    this._stepBullets(dt);
    this._stepLasers(dt);
    this._stepHazards(dt, dtReal);
    this._stepOrbs(dt);

    // 清理已阵亡实体
    this.enemies = this.enemies.filter((e) => !e.dead);
    this.bullets = this.bullets.filter((b) => !b.dead);

    // 检查波次是否清场
    const allSubDone = this._pendingSubphases.every((sp) => sp.triggered);
    if (allSubDone && this.spawns.length === 0 && this.enemies.length === 0) {
      this.waveClearDelay += dtReal;
      // 吸取场上所有星尘光球
      for (const o of this.orbs) {
        const ang = Math.atan2(this.player.y - o.y, this.player.x - o.x);
        o.vx = Math.cos(ang) * 520;
        o.vy = Math.sin(ang) * 520;
      }
      if (this.waveClearDelay >= 0.7) {
        if (this.wave > this.save.bestWave) this.save.bestWave = this.wave;
        if (this.score > this.save.bestScore) this.save.bestScore = this.score;
        if (this.wave === 15 && !this.endless) {
          this._finishRun('victory');
        } else {
          this._openDraft();
        }
      }
    }
  }

  _stepEnemies(dt) {
    // 计算引力奇点的灵链增益
    const anchors = this.enemies.filter((e) => !e.dead && e.type === 'anchor' && e.frozen <= 0 && e.stunned <= 0);
    for (const e of this.enemies) {
      e.empowered = false;
      if (e.type !== 'anchor' && !e.isBoss) {
        for (const a of anchors) {
          if (dist(e.x, e.y, a.x, a.y) <= 175) {
            e.empowered = true;
            break;
          }
        }
      }
    }

    for (const e of this.enemies) {
      if (e.dead) continue;
      if (e.flash > 0) e.flash = Math.max(0, e.flash - dt);
      if (e.staggerTimer > 0) e.staggerTimer = Math.max(0, e.staggerTimer - dt);
      e.spin += dt * 1.4;

      if (e.frozen > 0) {
        e.frozen = Math.max(0, e.frozen - dt);
        continue;
      }
      if (e.stunned > 0) {
        e.stunned = Math.max(0, e.stunned - dt);
        continue;
      }

      const dx = this.player.x - e.x;
      const dy = this.player.y - e.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      const toPlayer = Math.atan2(dy, dx);
      const speedMult = e.empowered ? 1.28 : 1;

      if (e.isBoss) {
        this._stepBossAI(e, dt, dx, dy, d, toPlayer);
      } else if (e.type === 'drone' || e.type === 'mini_shard' || e.type === 'bomber' || e.type === 'splitter') {
        e.angle = toPlayer;
        e.vx += ((dx / d) * e.speed * speedMult - e.vx) * Math.min(1, dt * 4.5);
        e.vy += ((dy / d) * e.speed * speedMult - e.vy) * Math.min(1, dt * 4.5);
      } else if (e.type === 'aegis') {
        // 缓慢转身面向玩家，留给玩家绕后/折光背刺的窗口！
        const diff = angleDiff(e.angle, toPlayer);
        e.angle += clamp(diff, -1.65 * dt, 1.65 * dt);
        e.vx += ((dx / d) * e.speed * speedMult - e.vx) * Math.min(1, dt * 3);
        e.vy += ((dy / d) * e.speed * speedMult - e.vy) * Math.min(1, dt * 3);
      } else if (e.type === 'lancer') {
        e.aiTimer -= dt;
        if (e.aiState === 'idle') {
          e.angle = toPlayer;
          e.vx += ((dx / d) * e.speed * speedMult - e.vx) * Math.min(1, dt * 3);
          e.vy += ((dy / d) * e.speed * speedMult - e.vy) * Math.min(1, dt * 3);
          if (e.aiTimer <= 0 && d < 320) {
            e.aiState = 'windup';
            e.aiTimer = 0.82;
            e.targetAngle = toPlayer;
            e.vx *= 0.2;
            e.vy *= 0.2;
          }
        } else if (e.aiState === 'windup') {
          e.angle = e.targetAngle;
          e.vx *= 0.85;
          e.vy *= 0.85;
          if (e.aiTimer <= 0) {
            e.aiState = 'lunge';
            e.aiTimer = 0.52;
            e.vx = Math.cos(e.targetAngle) * 340 * speedMult;
            e.vy = Math.sin(e.targetAngle) * 340 * speedMult;
          }
        } else if (e.aiState === 'lunge') {
          if (e.aiTimer <= 0) {
            e.aiState = 'idle';
            e.aiTimer = 1.35;
          }
        }
      } else if (e.type === 'turret') {
        e.angle = toPlayer;
        // 保持中距离游走
        const desired = d < 150 ? -1 : d > 250 ? 1 : 0;
        e.vx += ((dx / d) * e.speed * desired - e.vx) * Math.min(1, dt * 3);
        e.vy += ((dy / d) * e.speed * desired - e.vy) * Math.min(1, dt * 3);
        e.aiTimer -= dt;
        if (e.aiTimer <= 0) {
          e.aiTimer = (e.empowered ? 1.85 : 2.35) + this.rng() * 0.4;
          this._spawnEnemyBullet(e.x, e.y, toPlayer, 152, '#E879F9');
        }
      } else if (e.type === 'weaver') {
        e.angle = toPlayer;
        const desired = d < 165 ? -1 : 0.4;
        e.vx += ((dx / d) * e.speed * desired - e.vx) * Math.min(1, dt * 2.5);
        e.vy += ((dy / d) * e.speed * desired - e.vy) * Math.min(1, dt * 2.5);
        e.aiTimer -= dt;
        if (e.aiTimer <= 0) {
          e.aiTimer = 3.1;
          this.lasers.push({
            id: this.nextId++,
            ownerId: e.id,
            x: e.x,
            y: e.y,
            angle: toPlayer,
            rotSpeed: (this.rng() < 0.5 ? 1 : -1) * 0.24,
            length: 520,
            charge: 1.05,
            active: 0.62,
            color: '#A78BFA',
          });
        }
      } else if (e.type === 'anchor') {
        // 缓慢靠近场中
        const toCx = this.arena.cx - e.x;
        const toCy = this.arena.cy - e.y;
        e.vx += (clamp(toCx, -30, 30) - e.vx) * Math.min(1, dt * 2);
        e.vy += (clamp(toCy, -30, 30) - e.vy) * Math.min(1, dt * 2);
      }

      // 敌机间柔和防重叠分离
      for (const other of this.enemies) {
        if (other === e || other.dead) continue;
        const sdx = e.x - other.x;
        const sdy = e.y - other.y;
        const sd = Math.hypot(sdx, sdy);
        const minSep = e.radius + other.radius + 4;
        if (sd > 0.1 && sd < minSep) {
          const push = (minSep - sd) * 3.5 * dt;
          e.x += (sdx / sd) * push;
          e.y += (sdy / sd) * push;
        }
      }

      e.x = clamp(e.x + e.vx * dt, this.arena.left, this.arena.right);
      e.y = clamp(e.y + e.vy * dt, this.arena.top, this.arena.bottom);

      // 与玩家碰撞伤害
      if (dist(e.x, e.y, this.player.x, this.player.y) <= e.radius + this.player.radius - 3) {
        this._hurtPlayer(e.x, e.y);
      }
    }
  }

  _stepBossAI(b, dt, dx, dy, d, toPlayer) {
    b.petalAngle += dt * (b.phase === 2 ? 1.55 : 0.95);
    b.aiTimer -= dt;

    // 优雅悬浮巡航（留足顶部首领血条视野区，防弹幕遮挡）
    const targetX = this.arena.cx + Math.sin(this.elapsed * 0.75) * 115;
    const targetY = this.arena.top + 165 + Math.cos(this.elapsed * 0.55) * 42;
    b.vx += (clamp(targetX - b.x, -90, 90) - b.vx) * Math.min(1, dt * 2.4);
    b.vy += (clamp(targetY - b.y, -70, 70) - b.vy) * Math.min(1, dt * 2.4);

    if (b.aiTimer <= 0) {
      b.attackIdx = (b.attackIdx + 1) % 3;
      const cdScale = b.phase === 2 ? 0.74 : 1.0;

      if (b.type === 'solar_sentinel') {
        if (b.attackIdx === 0) {
          // 环形日轮弹幕（全可弹反！）
          const count = b.phase === 2 ? 8 : 6;
          for (let i = 0; i < count; i++) {
            const a = toPlayer + (i * Math.PI * 2) / count;
            this._spawnEnemyBullet(b.x, b.y, a, 145, '#FBBF24');
          }
          b.aiTimer = 2.1 * cdScale;
        } else if (b.attackIdx === 1) {
          // 扫射激光
          this.lasers.push({
            id: this.nextId++,
            ownerId: b.id,
            x: b.x,
            y: b.y,
            angle: toPlayer - 0.35,
            rotSpeed: 0.45,
            length: 560,
            charge: 1.05,
            active: 0.75,
            color: '#FBBF24',
          });
          b.aiTimer = 2.4 * cdScale;
        } else {
          // 扇形三连可弹反日珠 + 召游魂
          for (const off of [-0.28, 0, 0.28]) {
            this._spawnEnemyBullet(b.x, b.y, toPlayer + off, 168, '#FB7185');
          }
          if (this.enemies.length < 4) {
            this._spawnEnemy('drone', b.x - 55, b.y + 35);
            this._spawnEnemy('drone', b.x + 55, b.y + 35);
          }
          b.aiTimer = 2.0 * cdScale;
        }
      } else if (b.type === 'void_weaver') {
        if (b.attackIdx === 0) {
          // 瞬移并留下爆裂星核
          this._spawnEnemy('bomber', b.x, b.y);
          b.x = this.arena.left + 60 + this.rng() * (this.arena.w - 150);
          b.y = this.arena.top + 80 + this.rng() * 170;
          this.emit('explosion', { x: b.x, y: b.y, radius: 60, color: '#A78BFA' });
          b.aiTimer = 1.6 * cdScale;
        } else if (b.attackIdx === 1) {
          // 十字双激光
          for (const off of [-0.4, 0.4]) {
            this.lasers.push({
              id: this.nextId++,
              ownerId: b.id,
              x: b.x,
              y: b.y,
              angle: toPlayer + off,
              rotSpeed: 0,
              length: 580,
              charge: 1.0,
              active: 0.65,
              color: '#A78BFA',
            });
          }
          b.aiTimer = 2.3 * cdScale;
        } else {
          for (let i = 0; i < (b.phase === 2 ? 7 : 5); i++) {
            this._spawnEnemyBullet(b.x, b.y, toPlayer + (i - 2) * 0.25, 160, '#38BDF8');
          }
          b.aiTimer = 1.9 * cdScale;
        }
      } else {
        // 断界龙枢
        if (b.attackIdx === 0) {
          const count = b.phase === 2 ? 10 : 7;
          for (let i = 0; i < count; i++) {
            this._spawnEnemyBullet(b.x, b.y, b.petalAngle + (i * Math.PI * 2) / count, 155, '#F43F5E');
          }
          b.aiTimer = 1.9 * cdScale;
        } else if (b.attackIdx === 1) {
          this.lasers.push({
            id: this.nextId++,
            ownerId: b.id,
            x: b.x,
            y: b.y,
            angle: toPlayer,
            rotSpeed: b.phase === 2 ? 0.55 : 0.35,
            length: 580,
            charge: 1.0,
            active: 0.8,
            color: '#F43F5E',
          });
          b.aiTimer = 2.3 * cdScale;
        } else {
          if (this.enemies.length < 5) {
            this._spawnEnemy('bomber', b.x + 65, b.y + 45);
            this._spawnEnemy('lancer', b.x - 65, b.y + 45);
          }
          b.aiTimer = 2.1 * cdScale;
        }
      }
    }
  }

  _spawnEnemyBullet(x, y, angle, speed, color) {
    this.bullets.push({
      id: this.nextId++,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 7,
      color,
      friendly: false,
      parried: false,
      damage: 1,
      life: 5.5,
    });
  }

  _stepBullets(dt) {
    for (const b of this.bullets) {
      if (b.dead) continue;
      b.life -= dt;
      if (b.life <= 0) {
        b.dead = true;
        continue;
      }

      // 追踪星弹微拐
      if (b.friendly && b.homing && this.enemies.length > 0) {
        let best = null;
        let bestD = Infinity;
        for (const e of this.enemies) {
          if (e.dead) continue;
          const d = dist(b.x, b.y, e.x, e.y);
          if (d < bestD) {
            bestD = d;
            best = e;
          }
        }
        if (best) {
          const curA = Math.atan2(b.vy, b.vx);
          const tgtA = Math.atan2(best.y - b.y, best.x - b.x);
          const spd = Math.hypot(b.vx, b.vy);
          const nextA = curA + clamp(angleDiff(curA, tgtA), -5.5 * dt, 5.5 * dt);
          b.vx = Math.cos(nextA) * spd;
          b.vy = Math.sin(nextA) * spd;
        }
      }

      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (
        b.x < this.arena.x - 16 ||
        b.x > this.arena.x + this.arena.w + 16 ||
        b.y < this.arena.y - 16 ||
        b.y > this.arena.y + this.arena.h + 16
      ) {
        b.dead = true;
        continue;
      }

      if (b.friendly) {
        for (const e of this.enemies) {
          if (e.dead) continue;
          if (dist(b.x, b.y, e.x, e.y) <= e.radius + b.radius) {
            b.dead = true;
            this._damageEnemy(e, b.damage || 150, {
              cutAngle: Math.atan2(b.vy, b.vx),
              crit: Boolean(b.parried),
              label: b.parried ? '弹反!' : null,
              source: 'parry',
            });
            break;
          }
        }
      } else {
        if (dist(b.x, b.y, this.player.x, this.player.y) <= b.radius + this.player.radius - 2) {
          b.dead = true;
          this._hurtPlayer(b.x, b.y);
        }
      }
    }
  }

  _stepLasers(dt) {
    for (let i = this.lasers.length - 1; i >= 0; i--) {
      const l = this.lasers[i];
      const owner = this.enemies.find((e) => e.id === l.ownerId && !e.dead);
      if (!owner) {
        this.lasers.splice(i, 1);
        continue;
      }
      l.x = owner.x;
      l.y = owner.y;
      if (l.charge > 0) {
        l.charge -= dt;
      } else {
        l.angle += l.rotSpeed * dt;
        l.active -= dt;
        const ex = l.x + Math.cos(l.angle) * l.length;
        const ey = l.y + Math.sin(l.angle) * l.length;
        const h = pointToSegment(this.player.x, this.player.y, l.x, l.y, ex, ey);
        if (h.dist <= this.player.radius + 7) {
          this._hurtPlayer(l.x, l.y);
        }
        if (l.active <= 0) {
          this.lasers.splice(i, 1);
        }
      }
    }
  }

  _stepHazards(dt, dtReal) {
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      if (h.kind === 'echo_slash') {
        h.timer -= dtReal;
        if (h.timer <= 0) {
          this.hazards.splice(i, 1);
          this._executeSlash(h.segments, h.totalLen, { isEcho: true });
        }
      } else if (h.kind === 'bomber_blast') {
        h.timer -= dt;
        if (h.timer <= 0) {
          this.hazards.splice(i, 1);
          this.emit('explosion', { x: h.x, y: h.y, radius: h.radius, color: '#F43F5E' });
          for (const e of this.enemies) {
            if (!e.dead && dist(h.x, h.y, e.x, e.y) <= h.radius + e.radius) {
              this._damageEnemy(e, h.dmg, {
                cutAngle: Math.atan2(e.y - h.y, e.x - h.x),
                crit: true,
                label: '爆破',
                source: 'bomber',
              });
            }
          }
        }
      } else if (h.kind === 'blaze_wake') {
        h.timer -= dt;
        h.tick -= dt;
        if (h.tick <= 0) {
          h.tick = 0.28;
          for (const e of this.enemies) {
            if (!e.dead) {
              const hit = pointToSegment(e.x, e.y, h.x1, h.y1, h.x2, h.y2);
              if (hit.dist <= e.radius + 14) {
                this._damageEnemy(e, h.dmg, { cutAngle: 0, source: 'blaze' });
              }
            }
          }
        }
        if (h.timer <= 0) this.hazards.splice(i, 1);
      } else if (h.kind === 'singularity') {
        h.timer -= dt;
        for (const e of this.enemies) {
          if (e.dead || e.isBoss) continue;
          const d = dist(h.x, h.y, e.x, e.y);
          if (d > 8 && d <= h.radius) {
            const pull = ((1 - d / h.radius) * h.strength) * dt;
            e.x += ((h.x - e.x) / d) * pull;
            e.y += ((h.y - e.y) / d) * pull;
          }
        }
        if (h.timer <= 0) this.hazards.splice(i, 1);
      }
    }
  }

  _stepOrbs(dt) {
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const o = this.orbs[i];
      o.life -= dt;
      const d = dist(o.x, o.y, this.player.x, this.player.y);
      if (d < 150) {
        const a = Math.atan2(this.player.y - o.y, this.player.x - o.x);
        o.vx += Math.cos(a) * 900 * dt;
        o.vy += Math.sin(a) * 900 * dt;
      }
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.vx *= Math.pow(0.18, dt);
      o.vy *= Math.pow(0.18, dt);
      if (d < 20 || o.life <= 0) {
        if (d < 20) this.score += 15;
        this.orbs.splice(i, 1);
      }
    }
  }

  // ============ 自动化测试 / 模拟机器人辅助策略 ============

  stepBot(dt) {
    if (this.state === 'drafting' && this.draftChoices && this.draftChoices.length) {
      this.chooseRelic(this.draftChoices[0].id);
      return;
    }
    if (this.state !== 'playing') return;
    if (this.player.charges < 1) return;

    // 优先寻找能一刀穿最多敌人的方向
    if (this.enemies.length > 0) {
      let bestTarget = this.enemies[0];
      let bestScore = -1;
      for (const e of this.enemies) {
        const d = dist(this.player.x, this.player.y, e.x, e.y);
        if (d > this.getDashRange() + 40) continue;
        let sc = 100 - d * 0.15;
        if (e.type === 'bomber' || e.type === 'anchor') sc += 45;
        if (e.isBoss) sc += 30;
        if (sc > bestScore) {
          bestScore = sc;
          bestTarget = e;
        }
      }
      if (bestTarget) {
        this.dashToward(bestTarget.x, bestTarget.y);
      }
    }
  }
}
