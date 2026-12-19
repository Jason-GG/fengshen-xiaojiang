// 封神小将 3.0 · 封神无双 全新国漫玄金角色立绘、实景双桥灵坛战场、Boss 王座与肉鸽三选一渲染引擎
import {
  W,
  GRID_COLS,
  GRID_ROWS,
  HERO_MAP,
  TROOP_MAP,
  RARITIES,
  TIER_RARITY,
  getTroopTierByCopies,
} from './config.js';
import {
  FONT_SANS,
  FONT_CALLI,
  fillRR,
  strokeRR,
  circle,
  ellipse,
  drawStar,
  drawCleanText,
  strokeTextBold,
  drawLacquerCapsule,
  drawLacquerMedallion,
  drawPillBadge,
  drawHeroAvatar,
  drawWeaponArt,
  drawTroopMiniEmblem,
  drawCampfire,
  drawCornerFiligree,
  drawCelestialPagoda,
  drawInkMountainLayer,
} from './draw.js';

const TAU = Math.PI * 2;

// =========================================================================
// 1. 精致国漫 Q 版全身武将立绘（告别白圆头与火柴人！多层次铠甲 + 动态丝带 + 星瞳 + 发光神兵）
// =========================================================================
export function drawAnimeHeroBody(ctx, heroId, cx, cy, scale = 1, t = 0, opts = {}) {
  const hero = HERO_MAP[heroId] || HERO_MAP.nezha;
  const { facing = 1, swing = 0, hitFlash = 0, star = 1, weaponId = null, showPedestal = false, flourish = 0 } = opts;
  const hover = Math.sin(t * 3.4) * 3.2 * scale;
  const sway = Math.sin(t * 2.4) * 0.04;
  const actSwing = Math.sin(swing * Math.PI) * 0.65;

  ctx.save();
  ctx.translate(cx, cy + hover);
  ctx.scale(scale, scale);

  // 可选：华丽莲台玄金法阵底座（首页展示用）
  if (showPedestal) {
    ctx.save();
    ctx.translate(0, 56 - hover);
    // 莲台圣光柱
    const beam = ctx.createLinearGradient(0, -145, 0, 12);
    beam.addColorStop(0, 'rgba(255, 224, 120, 0)');
    beam.addColorStop(0.65, `${hero.accent}28`);
    beam.addColorStop(1, `${hero.accent}68`);
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(-64, -145);
    ctx.lineTo(64, -145);
    ctx.lineTo(96, 12);
    ctx.lineTo(-96, 12);
    ctx.closePath();
    ctx.fill();

    // 旋转八卦鎏金玉盘
    const pG = ctx.createRadialGradient(0, 0, 10, 0, 0, 112);
    pG.addColorStop(0, '#26445A');
    pG.addColorStop(0.68, '#102234');
    pG.addColorStop(1, '#08111B');
    ellipse(ctx, 0, 8, 112, 34, 'rgba(0,0,0,0.45)');
    ellipse(ctx, 0, 0, 108, 30, pG);
    ctx.strokeStyle = '#FFE066';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 108, 30, 0, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(104, 240, 232, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 84, 22, 0, 0, TAU);
    ctx.stroke();

    // 动态旋转符文刻度
    for (let i = 0; i < 12; i++) {
      const a = t * 0.45 + (i * TAU) / 12;
      const x1 = Math.cos(a) * 66;
      const y1 = Math.sin(a) * 17;
      const x2 = Math.cos(a) * 96;
      const y2 = Math.sin(a) * 25;
      ctx.strokeStyle = i % 3 === 0 ? '#FFE066' : 'rgba(128, 236, 255, 0.45)';
      ctx.lineWidth = i % 3 === 0 ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 角色背后灵气圣环 + 星阶旋转光晕
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const auraR = 46 + star * 4 + flourish * 12;
  const ag = ctx.createRadialGradient(0, -6, 6, 0, -6, auraR);
  ag.addColorStop(0, `${hero.accent}55`);
  ag.addColorStop(0.6, `${hero.color}26`);
  ag.addColorStop(1, 'rgba(0,0,0,0)');
  circle(ctx, 0, -6, auraR, ag);

  // 背后仙环（哪吒风火轮光轨 / 杨戬银弧 / 雷震子雷翼）
  ctx.strokeStyle = `${hero.accent}88`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -10, 38, t * 1.2, t * 1.2 + Math.PI * 1.45);
  ctx.stroke();
  ctx.restore();

  // 飘动披风 / 混天绫 / 雷震子巨翼（动态贝塞尔物理摆动！）
  const wave1 = Math.sin(t * 5.2) * 10;
  const wave2 = Math.cos(t * 4.4) * 8;
  if (heroId === 'leizhenzi') {
    // 雷震子：震撼风雷双翼！
    const flap = Math.sin(t * 7) * 0.22;
    for (const sx of [-1, 1]) {
      ctx.save();
      ctx.scale(sx, 1);
      ctx.rotate(-0.18 + flap);
      const wg = ctx.createLinearGradient(10, -20, 62, -48);
      wg.addColorStop(0, '#2C56C8');
      wg.addColorStop(0.65, '#4CC9F0');
      wg.addColorStop(1, '#FFF0A0');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.moveTo(10, -8);
      ctx.quadraticCurveTo(36, -48, 66, -34);
      ctx.lineTo(54, -14);
      ctx.lineTo(60, -2);
      ctx.lineTo(42, 4);
      ctx.lineTo(44, 14);
      ctx.quadraticCurveTo(24, 12, 10, 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#FFE88A';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }
  } else {
    // 飘逸国漫披风与仙气飘带（哪吒为炽红混天绫）
    const capeCol = heroId === 'nezha' ? '#E62E24' : hero.color;
    const capeG = ctx.createLinearGradient(0, -14, 0, 38);
    capeG.addColorStop(0, capeCol);
    capeG.addColorStop(1, '#1A1020');
    ctx.fillStyle = capeG;
    ctx.beginPath();
    ctx.moveTo(-16, -6);
    ctx.quadraticCurveTo(-34 - wave1 * 0.5, 14, -26 + wave2 * 0.6, 36);
    ctx.quadraticCurveTo(0, 28 + wave1 * 0.25, 26 - wave2 * 0.6, 36);
    ctx.quadraticCurveTo(34 + wave1 * 0.5, 14, 16, -6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = hero.accent || '#FFE066';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 仙气丝带双翼弧
    ctx.strokeStyle = heroId === 'nezha' ? '#FF4E36' : `${hero.accent}CC`;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, -2);
    ctx.bezierCurveTo(-42, -28 + wave1, -56, 4 + wave2, -46, 22 - wave1 * 0.5);
    ctx.moveTo(12, -2);
    ctx.bezierCurveTo(42, -28 - wave1, 56, 4 - wave2, 46, 22 + wave1 * 0.5);
    ctx.stroke();
  }

  // 哪吒脚踏熊熊烈焰风火轮
  if (heroId === 'nezha') {
    for (const sx of [-16, 16]) {
      ctx.save();
      ctx.translate(sx, 36);
      ctx.rotate(t * 7 * (sx > 0 ? 1 : -1));
      ctx.globalCompositeOperation = 'lighter';
      const fg = ctx.createRadialGradient(0, 0, 2, 0, 0, 14);
      fg.addColorStop(0, '#FFF8B8');
      fg.addColorStop(0.55, '#FF7A28');
      fg.addColorStop(1, 'rgba(255, 56, 24, 0)');
      circle(ctx, 0, 0, 14, fg);
      ctx.strokeStyle = '#FFE066';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, 9.5, 0, TAU);
      ctx.stroke();
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * -9, Math.sin(a) * -9);
        ctx.lineTo(Math.cos(a) * 9, Math.sin(a) * 9);
        ctx.stroke();
      }
      ctx.restore();
    }
  } else {
    // 英雄足下祥云气波
    ellipse(ctx, 0, 36, 22, 6.5, `${hero.accent}44`);
    // 战靴
    fillRR(ctx, -14, 24, 10, 13, 4, '#1B2230');
    fillRR(ctx, 4, 24, 10, 13, 4, '#1B2230');
    strokeRR(ctx, -14, 24, 10, 13, 4, '#FFE066', 1.1);
    strokeRR(ctx, 4, 24, 10, 13, 4, '#FFE066', 1.1);
  }

  // ===== 立体多层次战甲躯干 =====
  ctx.save();
  ctx.rotate(sway);

  // 战裙摆（梯形流金裙甲）
  const skirtG = ctx.createLinearGradient(0, 8, 0, 30);
  skirtG.addColorStop(0, hero.color);
  skirtG.addColorStop(1, '#1A1C2C');
  ctx.fillStyle = skirtG;
  ctx.beginPath();
  ctx.moveTo(-14, 8);
  ctx.lineTo(14, 8);
  ctx.lineTo(20, 29);
  ctx.lineTo(6, 25);
  ctx.lineTo(0, 31);
  ctx.lineTo(-6, 25);
  ctx.lineTo(-20, 29);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#FFE07A';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // 胸甲与护心宝镜
  const torsoG = ctx.createLinearGradient(-14, -10, 14, 14);
  torsoG.addColorStop(0, hero.accent || '#FFE066');
  torsoG.addColorStop(0.35, hero.color);
  torsoG.addColorStop(1, '#1B2230');
  fillRR(ctx, -15, -8, 30, 20, 8, torsoG);
  strokeRR(ctx, -15, -8, 30, 20, 8, '#FFE496', 1.6);
  // 护心玉镜
  circle(ctx, 0, 1, 5.2, '#102432');
  circle(ctx, 0, 1, 3.6, hero.accent || '#7CE8FF');
  circle(ctx, -1.2, -0.5, 1.4, '#FFFFFF');

  // 左右雕花肩甲
  for (const sx of [-1, 1]) {
    ctx.save();
    ctx.translate(sx * 17, -4);
    ctx.rotate(sx * 0.25);
    const pG = ctx.createLinearGradient(0, -8, 0, 8);
    pG.addColorStop(0, '#FFF0A8');
    pG.addColorStop(0.5, hero.color);
    pG.addColorStop(1, '#261818');
    ctx.fillStyle = pG;
    ctx.beginPath();
    ctx.ellipse(0, 0, 8.5, 6.2, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#FFE066';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }

  // ===== 精致国漫头部（瓜子脸 + 星瞳 + 立体碎发 + 专属冠饰） =====
  const headY = -24;
  const hairCol = heroId === 'jiangziya' ? '#E4ECF2' : heroId === 'wenzhong' ? '#2A2530' : '#161822';

  // 后发发髻轮廓
  ctx.fillStyle = hairCol;
  ctx.beginPath();
  ctx.ellipse(0, headY - 3, 21, 19.5, 0, 0, TAU);
  ctx.fill();

  // 脸颊立体柔和渐变
  const faceG = ctx.createRadialGradient(-4, headY - 3, 2, 0, headY + 2, 19);
  faceG.addColorStop(0, '#FFF6E8');
  faceG.addColorStop(0.75, '#FFE2C2');
  faceG.addColorStop(1, '#E6B78D');
  ctx.fillStyle = faceG;
  ctx.beginPath();
  ctx.moveTo(-16, headY - 4);
  ctx.quadraticCurveTo(-17, headY + 12, 0, headY + 16.5);
  ctx.quadraticCurveTo(17, headY + 12, 16, headY - 4);
  ctx.quadraticCurveTo(0, headY - 17, -16, headY - 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(72, 42, 28, 0.45)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // 淡淡腮红
  ellipse(ctx, -10, headY + 6, 3.6, 2, 'rgba(248, 110, 102, 0.34)');
  ellipse(ctx, 10, headY + 6, 3.6, 2, 'rgba(248, 110, 102, 0.34)');

  // 灵动大眼与星光高光
  for (const sx of [-1, 1]) {
    const ex = sx * 7;
    const ey = headY + 1.5;
    ellipse(ctx, ex, ey, 4, 4.4, '#FFFFFF');
    ellipse(ctx, ex, ey + 0.4, 3.2, 3.6, '#181A28');
    ellipse(ctx, ex, ey + 1.3, 2.2, 1.9, hero.color);
    circle(ctx, ex - 1.2, ey - 1.3, 1.35, '#FFFFFF');
    circle(ctx, ex + 1.1, ey + 1.3, 0.7, '#FFFFFF');
    // 英气剑眉
    ctx.strokeStyle = '#181620';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ex - sx * 4.5, ey - 5.2);
    ctx.lineTo(ex + sx * 3.8, ey - 3.6);
    ctx.stroke();
  }

  // 自信微笑
  ctx.strokeStyle = '#8A3E30';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, headY + 8, 3.4, 0.16 * Math.PI, 0.84 * Math.PI);
  ctx.stroke();

  // 层次国漫碎刘海
  ctx.fillStyle = hairCol;
  ctx.beginPath();
  ctx.moveTo(-18.5, headY - 6);
  ctx.quadraticCurveTo(-14, headY - 22, 0, headY - 22);
  ctx.quadraticCurveTo(14, headY - 22, 18.5, headY - 6);
  ctx.lineTo(10, headY - 9.5);
  ctx.lineTo(5, headY - 3);
  ctx.lineTo(0, headY - 10);
  ctx.lineTo(-5, headY - 3);
  ctx.lineTo(-10, headY - 9.5);
  ctx.closePath();
  ctx.fill();

  // 角色专属冠饰与神印
  if (heroId === 'nezha') {
    for (const sx of [-1, 1]) {
      circle(ctx, sx * 16, headY - 16, 7.2, '#161822');
      ctx.strokeStyle = '#FF4836';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(sx * 16, headY - 16, 7.2, 0, TAU);
      ctx.stroke();
      // 发髻红丝飘带
      ctx.strokeStyle = '#FF4836';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(sx * 21, headY - 14);
      ctx.quadraticCurveTo(sx * 32, headY - 18 + wave1 * 0.4, sx * 36, headY - 4 + wave2 * 0.4);
      ctx.stroke();
    }
    ctx.fillStyle = '#FF3828';
    ctx.beginPath();
    ctx.moveTo(0, headY - 7);
    ctx.lineTo(2.4, headY - 3.5);
    ctx.lineTo(0, headY - 0.5);
    ctx.lineTo(-2.4, headY - 3.5);
    ctx.closePath();
    ctx.fill();
  } else if (heroId === 'yangjian') {
    fillRR(ctx, -12, headY - 27, 24, 11, 4, '#E0F2FF');
    strokeRR(ctx, -12, headY - 27, 24, 11, 4, '#4CC9F0', 1.5);
    // 眉心鎏金天眼
    ellipse(ctx, 0, headY - 4.2, 2.2, 4.4, '#FFE066');
    ellipse(ctx, 0, headY - 4.2, 1.1, 2.8, '#5CEEFF');
  } else if (heroId === 'jiangziya') {
    fillRR(ctx, -9, headY - 30, 18, 13, 4, '#6A58D4');
    strokeRR(ctx, -9, headY - 30, 18, 13, 4, '#FFE066', 1.5);
    circle(ctx, 0, headY - 23, 3.2, '#FFE066');
    ctx.fillStyle = '#F2F6FA';
    ctx.beginPath();
    ctx.moveTo(-9, headY + 13);
    ctx.quadraticCurveTo(0, headY + 34, 9, headY + 13);
    ctx.closePath();
    ctx.fill();
  } else if (heroId === 'dengchanyu' || heroId === 'longji') {
    ctx.fillStyle = '#FFE066';
    ctx.beginPath();
    ctx.moveTo(-14, headY - 17);
    ctx.lineTo(-7, headY - 29);
    ctx.lineTo(0, headY - 21);
    ctx.lineTo(7, headY - 29);
    ctx.lineTo(14, headY - 17);
    ctx.closePath();
    ctx.fill();
    circle(ctx, 0, headY - 19, 3.4, hero.accent);
  } else {
    fillRR(ctx, -14, headY - 26, 28, 9, 4, hero.accent || '#FFE066');
    strokeRR(ctx, -14, headY - 26, 28, 9, 4, '#261808', 1.2);
    circle(ctx, 0, headY - 21.5, 3.2, hero.color);
  }

  // ===== 右手斜持发光专属神兵（带挥砍动作摆幅！） =====
  const wid = weaponId || hero.signatureWeapon || 'huojianqiang';
  ctx.save();
  ctx.translate(18 * facing, 2);
  ctx.rotate((0.35 - actSwing) * facing + Math.sin(t * 3.2) * 0.08);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const wg = ctx.createRadialGradient(0, -14, 2, 0, -14, 22);
  wg.addColorStop(0, `${hero.accent}78`);
  wg.addColorStop(1, 'rgba(0,0,0,0)');
  circle(ctx, 0, -14, 22, wg);
  ctx.restore();
  drawWeaponArt(ctx, wid, 0, -8, 48);
  ctx.restore();

  // 受击白闪
  if (hitFlash > 0.05) {
    ctx.globalAlpha = hitFlash * 0.55;
    circle(ctx, 0, -4, 28, '#FFFFFF');
  }

  ctx.restore();
  ctx.restore();
}

// =========================================================================
// 2. 首页「昆仑仙宫·鎏金莲台」绝美背景
// =========================================================================
export function drawLobbyBg3(ctx, H, t = 0) {
  // 深邃紫青仙穹渐变
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#070E1E');
  sky.addColorStop(0.26, '#132744');
  sky.addColorStop(0.52, '#1D425C');
  sky.addColorStop(0.75, '#112638');
  sky.addColorStop(1, '#060C16');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // 封神天门旭日圣辉
  const sunY = H * 0.34;
  const sunG = ctx.createRadialGradient(W * 0.5, sunY, 14, W * 0.5, sunY, W * 0.72);
  sunG.addColorStop(0, 'rgba(255, 240, 174, 0.76)');
  sunG.addColorStop(0.32, 'rgba(248, 168, 64, 0.34)');
  sunG.addColorStop(0.65, 'rgba(64, 200, 198, 0.14)');
  sunG.addColorStop(1, 'rgba(12, 26, 44, 0)');
  ctx.fillStyle = sunG;
  ctx.fillRect(0, 0, W, H * 0.75);

  // 缓转仙光放射线
  ctx.save();
  ctx.translate(W * 0.5, sunY);
  ctx.rotate(t * 0.035);
  for (let i = 0; i < 14; i++) {
    ctx.rotate(TAU / 14);
    const rg = ctx.createLinearGradient(0, 0, 0, -250);
    rg.addColorStop(0, 'rgba(255, 236, 160, 0.14)');
    rg.addColorStop(1, 'rgba(255, 236, 160, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(6, 0);
    ctx.lineTo(24, -250);
    ctx.lineTo(-24, -250);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 璀璨仙穹星辰
  ctx.save();
  for (let i = 0; i < 36; i++) {
    const sx = ((i * 97 + 19) % (W - 20)) + 10;
    const sy = ((i * 53 + 13) % Math.round(H * 0.34)) + 12;
    const tw = 0.3 + 0.7 * Math.abs(Math.sin(t * (1.2 + (i % 4) * 0.45) + i * 1.9));
    ctx.globalAlpha = tw * 0.85;
    circle(ctx, sx, sy, i % 5 === 0 ? 1.8 : 1.05, i % 3 === 0 ? '#FFE89E' : '#B8F0FF');
  }
  ctx.restore();

  // 远山昆仑群峰与宫阙飞檐
  drawInkMountainLayer(
    ctx,
    H * 0.44,
    [
      [70, H * 0.3],
      [166, H * 0.38],
      [246, H * 0.27],
      [348, H * 0.36],
      [430, H * 0.29],
      [W, H * 0.34],
    ],
    '#18354C',
    '#2B576E',
    0.85,
    'rgba(255, 224, 146, 0.48)'
  );
  drawCelestialPagoda(ctx, 76, H * 0.37, 0.75);
  drawCelestialPagoda(ctx, W - 76, H * 0.38, 0.72);
  drawCelestialPagoda(ctx, W * 0.5, H * 0.31, 0.62);

  drawInkMountainLayer(
    ctx,
    H * 0.54,
    [
      [56, H * 0.43],
      [172, H * 0.51],
      [294, H * 0.44],
      [414, H * 0.49],
      [W, H * 0.44],
    ],
    '#102436',
    '#1A3C50',
    0.92,
    'rgba(245, 198, 108, 0.3)'
  );

  // 飘升仙灯与流动金尘
  ctx.save();
  for (let i = 0; i < 8; i++) {
    const span = H * 0.52;
    const ly = H * 0.58 - ((t * (10 + i * 2) + i * 68) % span);
    const lx = 34 + i * 58 + Math.sin(t * 0.9 + i) * 14;
    const g = ctx.createRadialGradient(lx, ly, 1, lx, ly, 14);
    g.addColorStop(0, 'rgba(255, 240, 168, 0.85)');
    g.addColorStop(1, 'rgba(255, 190, 68, 0)');
    circle(ctx, lx, ly, 14, g);
    circle(ctx, lx, ly, 2.2, '#FFF8D6');
  }
  ctx.restore();
}

// =========================================================================
// 3. 3.0 实景「昆仑双桥·中央封神灵坛」战斗舞台（告别空荡暗蓝网格！）
// =========================================================================
export function drawBattleArena3(ctx, H, t, metrics, battle) {
  const { fieldTop, fieldBottom } = metrics;
  const midY = Math.round((fieldTop + fieldBottom) / 2);
  const overdrive = Boolean(battle && battle.overdrive);

  // 1. 天空与大地全景渐变（55秒天劫狂暴自动燃起绯红炽金天幕！）
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  if (overdrive) {
    bg.addColorStop(0, '#2B0D18');
    bg.addColorStop(0.28, '#281322');
    bg.addColorStop(0.5, '#1D182A');
    bg.addColorStop(0.76, '#141B28');
    bg.addColorStop(1, '#090F18');
  } else {
    bg.addColorStop(0, '#141E2E');
    bg.addColorStop(0.28, '#162C3C');
    bg.addColorStop(0.5, '#133242');
    bg.addColorStop(0.76, '#102434');
    bg.addColorStop(1, '#08111B');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 2. 昆仑演武场石板纹路与对称封神符阵（赋予南北战区丰富立体质感，告别纯色地板！）
  ctx.save();
  ctx.strokeStyle = overdrive ? 'rgba(255, 168, 96, 0.08)' : 'rgba(148, 224, 232, 0.075)';
  ctx.lineWidth = 1;
  for (let gx = 48; gx < W; gx += 48) {
    ctx.beginPath();
    ctx.moveTo(gx, fieldTop);
    ctx.lineTo(gx, fieldBottom);
    ctx.stroke();
  }
  for (let gy = fieldTop + 36; gy < fieldBottom; gy += 44) {
    ctx.beginPath();
    ctx.moveTo(28, gy);
    ctx.lineTo(W - 28, gy);
    ctx.stroke();
  }
  // 南北微光石阶阵环
  for (const ry of [fieldTop + 46, fieldBottom - 46]) {
    ctx.strokeStyle = overdrive ? 'rgba(255, 140, 80, 0.14)' : 'rgba(245, 200, 96, 0.12)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(W / 2, ry, 138, 26, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();

  // 两侧昆仑悬崖石壁与云雾景深
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? 0 : W;
    const xIn = side < 0 ? 34 : W - 34;
    const g = ctx.createLinearGradient(x0, 0, xIn, 0);
    g.addColorStop(0, 'rgba(6, 12, 20, 0.88)');
    g.addColorStop(1, 'rgba(6, 12, 20, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(Math.min(x0, xIn), fieldTop - 20, 34, fieldBottom - fieldTop + 40);
  }

  // 3. 战场中景：碧玉灵河横贯中场（水波星辉微动）
  const riverH = 54;
  const rg = ctx.createLinearGradient(0, midY - riverH / 2, 0, midY + riverH / 2);
  if (overdrive) {
    rg.addColorStop(0, 'rgba(180, 52, 34, 0.25)');
    rg.addColorStop(0.5, 'rgba(248, 124, 48, 0.34)');
    rg.addColorStop(1, 'rgba(180, 52, 34, 0.25)');
  } else {
    rg.addColorStop(0, 'rgba(26, 118, 148, 0.24)');
    rg.addColorStop(0.5, 'rgba(54, 188, 212, 0.34)');
    rg.addColorStop(1, 'rgba(26, 118, 148, 0.24)');
  }
  ctx.fillStyle = rg;
  ctx.fillRect(0, midY - riverH / 2, W, riverH);

  // 流动波光
  ctx.save();
  ctx.strokeStyle = overdrive ? 'rgba(255, 210, 120, 0.26)' : 'rgba(160, 245, 255, 0.26)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 6; i++) {
    const ry = midY - 18 + i * 7;
    const rx = ((t * (26 + i * 4) + i * 90) % (W + 100)) - 100;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.quadraticCurveTo(rx + 28, ry - 3, rx + 56, ry);
    ctx.stroke();
  }
  ctx.restore();

  // 4. 左右双玉石金边战桥（引导左右两路兵线交锋）
  for (const bx of [104, W - 104]) {
    const bw = 68;
    const bh = riverH + 22;
    fillRR(ctx, bx - bw / 2, midY - bh / 2, bw, bh, 8, 'rgba(28, 46, 60, 0.88)');
    strokeRR(ctx, bx - bw / 2, midY - bh / 2, bw, bh, 8, 'rgba(242, 198, 96, 0.52)', 1.5);
    // 桥面石砖纹理
    ctx.strokeStyle = 'rgba(160, 215, 224, 0.16)';
    ctx.lineWidth = 1;
    for (let y = midY - bh / 2 + 12; y < midY + bh / 2 - 6; y += 12) {
      ctx.beginPath();
      ctx.moveTo(bx - bw / 2 + 6, y);
      ctx.lineTo(bx + bw / 2 - 6, y);
      ctx.stroke();
    }
  }

  // 5. 中央核心据点：旋转太极八卦「封神灵坛」（实时展示玩家/敌方占领进度！）
  const ctrl = battle ? battle.altarControl || 0 : 0; // -100..+100
  const owner = battle ? battle.altarOwner : null;
  const altarR = 48;

  ctx.save();
  ctx.translate(W / 2, midY);

  // 灵坛光晕底盘
  const glowCol =
    owner === 'player'
      ? 'rgba(72, 238, 190, 0.42)'
      : owner === 'enemy'
      ? 'rgba(255, 86, 76, 0.42)'
      : 'rgba(248, 206, 98, 0.28)';
  const ag = ctx.createRadialGradient(0, 0, 8, 0, 0, altarR + 28);
  ag.addColorStop(0, glowCol);
  ag.addColorStop(1, 'rgba(0, 0, 0, 0)');
  circle(ctx, 0, 0, altarR + 28, ag);

  // 玉石八卦底座
  circle(ctx, 0, 0, altarR, 'rgba(14, 28, 40, 0.92)');
  ctx.strokeStyle = owner === 'player' ? '#5CEEC0' : owner === 'enemy' ? '#FF6B5E' : 'rgba(245, 200, 96, 0.65)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, altarR, 0, TAU);
  ctx.stroke();

  // 缓转八卦外圈符线
  ctx.save();
  ctx.rotate(t * (owner ? 0.55 : 0.22));
  ctx.strokeStyle = owner === 'player' ? 'rgba(92, 240, 192, 0.45)' : owner === 'enemy' ? 'rgba(255, 110, 98, 0.45)' : 'rgba(245, 200, 96, 0.35)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 28, Math.sin(a) * 28);
    ctx.lineTo(Math.cos(a) * 42, Math.sin(a) * 42);
    ctx.stroke();
  }
  ctx.restore();

  // 实时占领进度弧（绿色/青色=我方进度，赤红=敌方进度）
  if (Math.abs(ctrl) > 2) {
    const pct = Math.min(1, Math.abs(ctrl) / 100);
    ctx.strokeStyle = ctrl > 0 ? '#52F5B4' : '#FF5C52';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, altarR + 4, -Math.PI / 2, -Math.PI / 2 + TAU * pct);
    ctx.stroke();
  }

  // 灵坛中心太极徽标与状态字
  ctx.font = `900 11px ${FONT_CALLI}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = owner === 'player' ? '#7CFFD2' : owner === 'enemy' ? '#FFA8A0' : '#FFE896';
  ctx.fillText(owner === 'player' ? '我方控坛' : owner === 'enemy' ? '敌方控坛' : '封神灵坛', 0, -5);
  ctx.font = `800 9.5px ${FONT_SANS}`;
  ctx.fillStyle = 'rgba(255, 248, 224, 0.85)';
  ctx.fillText(owner ? '灵力+65% ⚡' : '争夺+灵力', 0, 10);
  ctx.restore();

  // 6. 55 秒天劫狂暴：边缘炽红战火火花！
  if (overdrive) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 16; i++) {
      const ex = (i * 37 + Math.sin(t * 2 + i) * 20 + W) % W;
      const ey = fieldBottom - ((t * (44 + (i % 5) * 10) + i * 48) % Math.max(80, fieldBottom - fieldTop));
      circle(ctx, ex, ey, 2.2, i % 2 === 0 ? '#FF8838' : '#FFE066');
    }
    ctx.restore();
  }
}

// =========================================================================
// 4. 顶部 Boss 镇守王座（闯关模式渲染高大威严 Boss + 护盾 + 血条）
// =========================================================================
export function drawBossCitadel3(ctx, cx, cy, chapter, enemySide, t = 0) {
  const isBoss = Boolean(chapter);
  const hp = enemySide.hp;
  const maxHp = enemySide.maxHp;
  const shield = enemySide.bossShieldHp || 0;
  const accent = isBoss ? chapter.bossAccent : '#FF7B72';
  const color = isBoss ? chapter.bossColor : '#B82A24';

  ctx.save();

  // 顶部墨金城阙横座
  const barW = 296;
  const barX = cx - barW / 2;
  const barY = cy + 16;

  // Boss 光轮剪影（位于血条正上方，霸气外露）
  const hover = Math.sin(t * 2.6) * 2.5;
  ctx.save();
  ctx.translate(cx, cy - 12 + hover);
  const bg = ctx.createRadialGradient(0, 0, 4, 0, 0, 42);
  bg.addColorStop(0, `${accent}78`);
  bg.addColorStop(1, 'rgba(0,0,0,0)');
  circle(ctx, 0, 0, 42, bg);

  // 背后旋转魔神法轮
  ctx.save();
  ctx.rotate(-t * 0.8);
  ctx.strokeStyle = `${accent}AA`;
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  ctx.arc(0, 0, 28, 0, TAU);
  ctx.stroke();
  ctx.restore();

  // Boss 威严精绘立绘头像（铠甲肩饰 + 威眉炯目 + 鎏金皇冠）
  const headBg = ctx.createRadialGradient(-4, -5, 3, 0, 0, 23);
  headBg.addColorStop(0, accent);
  headBg.addColorStop(0.55, color);
  headBg.addColorStop(1, '#120810');
  circle(ctx, 0, 0, 23, headBg);
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, 21.5, 0, TAU);
  ctx.clip();
  // 铠甲肩领
  ctx.fillStyle = '#241422';
  ctx.beginPath();
  ctx.arc(0, 22, 18, Math.PI, TAU);
  ctx.fill();
  ctx.strokeStyle = '#FFE066';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // 威严面容
  const bf = ctx.createRadialGradient(-2, -1, 2, 0, 2, 14);
  bf.addColorStop(0, '#F6DEC8');
  bf.addColorStop(1, '#C49678');
  circle(ctx, 0, 2, 12.5, bf);
  // 怒目剑眉与霸气炽瞳
  ctx.strokeStyle = '#1E0E14';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-8, -3.5);
  ctx.lineTo(-2.5, -1);
  ctx.moveTo(8, -3.5);
  ctx.lineTo(2.5, -1);
  ctx.stroke();
  ellipse(ctx, -5, 1.5, 3, 2, '#FF3B2E');
  ellipse(ctx, 5, 1.5, 3, 2, '#FF3B2E');
  circle(ctx, -5.5, 1, 1.1, '#FFF8B8');
  circle(ctx, 4.5, 1, 1.1, '#FFF8B8');
  // 帝王胡须轮廓
  ctx.fillStyle = '#241A24';
  ctx.beginPath();
  ctx.moveTo(-8, 9);
  ctx.quadraticCurveTo(0, 17, 8, 9);
  ctx.lineTo(5, 14);
  ctx.lineTo(0, 16);
  ctx.lineTo(-5, 14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#FFE066';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, 23, 0, TAU);
  ctx.stroke();
  // 尖角鎏金魔神战冠
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(-15, -14);
  ctx.lineTo(-10, -27);
  ctx.lineTo(-4, -17);
  ctx.lineTo(0, -30);
  ctx.lineTo(4, -17);
  ctx.lineTo(10, -27);
  ctx.lineTo(15, -14);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#FFE896';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // 半血仙盾光罩
  if (shield > 0) {
    ctx.strokeStyle = '#7CE8FF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 31, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();

  // Boss 名称与高质感赤金血条
  drawLacquerCapsule(ctx, barX, barY, barW, 24, {
    radius: 12,
    border: shield > 0 ? '#7CE8FF' : 'rgba(255, 138, 118, 0.85)',
    bgTop: '#2B1218',
    bgBot: '#15080D',
  });
  const ratio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
  if (ratio > 0) {
    const fg = ctx.createLinearGradient(barX, barY, barX + barW, barY);
    fg.addColorStop(0, '#FF4838');
    fg.addColorStop(0.65, '#E02848');
    fg.addColorStop(1, '#FF8848');
    fillRR(ctx, barX + 3, barY + 3, Math.max(14, (barW - 6) * ratio), 18, 9, fg);
  }
  if (shield > 0) {
    const sr = Math.min(1, shield / Math.max(1, maxHp * 0.2));
    fillRR(ctx, barX + 3, barY + 3, (barW - 6) * sr, 5, 3, 'rgba(124, 238, 255, 0.88)');
  }
  ctx.font = `900 11.5px ${FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = isBoss
    ? `👑 ${chapter.bossName} · ${Math.ceil(hp)}/${maxHp}${shield > 0 ? ` 🛡+${Math.ceil(shield)}` : ''}`
    : `⚔️ ${enemySide.name} · ${Math.ceil(hp)}/${maxHp}`;
  drawCleanText(ctx, label, cx, barY + 12.5, '#FFF8E4', 'rgba(16, 6, 8, 0.92)', 1.4);

  ctx.restore();
}

// =========================================================================
// 5. Boss 预警红圈（地面红色符文阵 + 倒计时填充，视觉张力十足！）
// =========================================================================
export function drawTelegraphs3(ctx, telegraphs, yMapper, t = 0) {
  if (!telegraphs || !telegraphs.length) return;
  ctx.save();
  for (const tg of telegraphs) {
    const sy = yMapper(tg.y);
    const prog = Math.max(0, Math.min(1, 1 - tg.timer / Math.max(0.01, tg.duration)));
    const rx = tg.radius;
    const ry = tg.radius * 0.58;
    const pulse = 0.65 + Math.sin(t * 20) * 0.3;

    // 外圈警戒红环
    ctx.fillStyle = `rgba(255, 42, 42, ${0.14 + prog * 0.2})`;
    ctx.beginPath();
    ctx.ellipse(tg.x, sy, rx, ry, 0, 0, TAU);
    ctx.fill();

    // 随倒计时扩张的即将引爆实心圈
    ctx.fillStyle = `rgba(255, 76, 48, ${0.22 + prog * 0.36})`;
    ctx.beginPath();
    ctx.ellipse(tg.x, sy, rx * prog, ry * prog, 0, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = `rgba(255, 224, 102, ${pulse})`;
    ctx.lineWidth = 2.4;
    ctx.setLineDash([8, 5]);
    ctx.beginPath();
    ctx.ellipse(tg.x, sy, rx, ry, 0, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);

    // 中心预警标签
    ctx.font = `900 11px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawCleanText(ctx, `⚠️ ${tg.skillName}`, tg.x, sy, '#FFE88A', 'rgba(84, 8, 8, 0.95)', 1.6);
  }
  ctx.restore();
}

// =========================================================================
// 6. 战场上 3.0 精绘士兵与封神武将单位（带盔甲、披风、星环与状态特效）
// =========================================================================
export function drawUnit3(ctx, u, x, y, t = 0) {
  if (u.isHero) {
    // 封神武将：使用全新国漫 Q 版全身立绘！
    ctx.save();
    ellipse(ctx, x, y + 15, 19, 6.5, 'rgba(0,0,0,0.42)');
    // 阵营区分光环
    ctx.strokeStyle = u.side === 'player' ? '#5CEEC0' : '#FF5A52';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(x, y + 14, 18, 6, 0, 0, TAU);
    ctx.stroke();

    drawAnimeHeroBody(ctx, u.heroId, x, y - 4, 0.52 + (u.level - 1) * 0.04, t, {
      facing: u.side === 'player' ? 1 : -1,
      swing: u.swingAnim || 0,
      hitFlash: u.hitFlash || 0,
      star: u.level || 1,
      weaponId: u.weaponId,
    });

    // 状态视觉提示（灼烧/冰冻/眩晕）
    if (u.burnTimer > 0) {
      circle(ctx, x + Math.sin(t * 14) * 8, y - 8, 4.5, 'rgba(255, 112, 34, 0.85)');
    }
    if (u.stunTimer > 0) {
      ctx.font = `900 12px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFE866';
      ctx.fillText('⚡晕', x, y - 34);
    }

    // 头顶鎏金名牌 + 星级 + 血条
    const hpW = 42;
    const hpY = y - 32;
    fillRR(ctx, x - hpW / 2, hpY, hpW, 5.5, 3, 'rgba(10, 14, 22, 0.88)');
    const r = Math.max(0, Math.min(1, u.hp / Math.max(1, u.maxHp)));
    fillRR(ctx, x - hpW / 2 + 1, hpY + 1, (hpW - 2) * r, 3.5, 2, u.side === 'player' ? '#52F5B4' : '#FF5A52');
    if (u.shieldHp > 0) {
      fillRR(ctx, x - hpW / 2 + 1, hpY + 1, (hpW - 2) * Math.min(1, u.shieldHp / u.maxHp), 2, 1, '#7CE8FF');
    }
    ctx.font = `900 10px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    drawCleanText(
      ctx,
      `${u.name}${u.level > 1 ? `★${u.level}` : ''}`,
      x,
      hpY - 6,
      u.side === 'player' ? '#FFF2B2' : '#FFB8B2',
      'rgba(10, 14, 20, 0.92)',
      1.5
    );
    ctx.restore();
    return;
  }

  // ===== 普通装甲 Q 版精锐士兵（有头盔、铠甲、盾/刀/弓/长枪与阵营高辨识度！） =====
  const isP = u.side === 'player';
  const bob = Math.abs(Math.sin(u.walkPhase || 0)) * 2.8;
  const swing = Math.sin((u.swingAnim || 0) * Math.PI) * 0.75;
  const tier = u.level || 1;
  const rar = RARITIES[TIER_RARITY[Math.min(4, tier - 1)]];

  ctx.save();
  ctx.translate(x, y - bob);

  // 脚底投影与星级光环
  ellipse(ctx, 0, 11 + bob, 11, 4.2, 'rgba(0,0,0,0.38)');
  if (tier >= 2) {
    ctx.strokeStyle = rar.color;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 10 + bob, 10.5, 4, 0, 0, TAU);
    ctx.stroke();
  }

  // 披风背影
  ctx.fillStyle = isP ? '#1B5E6E' : '#7D1E26';
  ctx.beginPath();
  ctx.moveTo(-7, -2);
  ctx.lineTo(7, -2);
  ctx.lineTo(10, 10);
  ctx.lineTo(-10, 10);
  ctx.closePath();
  ctx.fill();

  // 立体铠甲身体
  const bodyCol = isP ? '#228A7A' : '#C4342E';
  fillRR(ctx, -7.5, -2, 15, 11, 4.5, bodyCol);
  strokeRR(ctx, -7.5, -2, 15, 11, 4.5, tier >= 3 ? '#FFE066' : 'rgba(255,244,200,0.55)', 1.1);

  // 头部与战盔
  circle(ctx, 0, -7, 6.2, '#FFE4C4');
  // 金属战盔顶罩
  ctx.fillStyle = isP ? '#284B64' : '#4E1E26';
  ctx.beginPath();
  ctx.arc(0, -8, 6.8, Math.PI, TAU);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#FFE07A';
  ctx.lineWidth = 1;
  ctx.stroke();
  // 盔缨
  ctx.fillStyle = isP ? '#5CEEC0' : '#FF725E';
  ctx.beginPath();
  ctx.moveTo(0, -14.5);
  ctx.lineTo(3, -18.5);
  ctx.lineTo(-2, -16);
  ctx.closePath();
  ctx.fill();
  // 炯炯双目
  circle(ctx, -2.1, -6.6, 1.1, '#1A1A24');
  circle(ctx, 2.1, -6.6, 1.1, '#1A1A24');

  // 兵种专属兵器（盾/刀/弓/刺）
  ctx.save();
  ctx.rotate(swing * (isP ? -1 : 1));
  if (u.troopId === 'shield') {
    fillRR(ctx, -12, -5, 8, 12, 3, '#E0A838');
    strokeRR(ctx, -12, -5, 8, 12, 3, '#FFF0A8', 1.2);
  } else if (u.troopId === 'blade') {
    ctx.strokeStyle = '#E8F4FF';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(7, 2);
    ctx.lineTo(15, -10);
    ctx.stroke();
  } else if (u.troopId === 'archer') {
    ctx.strokeStyle = '#F5C445';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(8, -2, 7.5, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#D4B8FF';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(6, 6);
    ctx.lineTo(14, -14);
    ctx.stroke();
  }
  ctx.restore();

  // 迷你清晰血条（仅受伤时显示保持战场清爽）
  if (u.hp < u.maxHp) {
    fillRR(ctx, -10, -21, 20, 3.2, 1.5, 'rgba(10, 14, 22, 0.85)');
    fillRR(ctx, -9.5, -20.5, 19 * Math.max(0, u.hp / u.maxHp), 2.2, 1, isP ? '#52F5B4' : '#FF5A52');
  }
  if (u.hitFlash > 0.1) {
    ctx.globalAlpha = u.hitFlash * 0.5;
    circle(ctx, 0, -2, 11, '#FFFFFF');
  }
  ctx.restore();
}

// =========================================================================
// 7. 5×3 现代玉金阵地棋盘（含发光邻格共鸣连线 + 合成升星高亮 + 星级宝石）
// =========================================================================
export function drawFormationBoard3(ctx, playerSide, gridLayout, opts = {}) {
  const { x0, y0, cellW, cellH, gap = 4 } = gridLayout;
  const { hoverCell = null, selectedSource = null, draggingItem = null, t = 0 } = opts;
  const boardW = GRID_COLS * cellW + (GRID_COLS - 1) * gap + 12;
  const boardH = GRID_ROWS * cellH + (GRID_ROWS - 1) * gap + 12;

  ctx.save();
  // 阵地底座：玄金雕花玉台
  drawLacquerCapsule(ctx, x0 - 6, y0 - 6, boardW, boardH, {
    radius: 14,
    border: 'rgba(245, 200, 96, 0.58)',
    bgTop: 'rgba(16, 30, 44, 0.92)',
    bgBot: 'rgba(8, 16, 26, 0.96)',
  });

  const cellCenter = (r, c) => ({
    x: x0 + c * (cellW + gap) + cellW / 2,
    y: y0 + r * (cellH + gap) + cellH / 2,
  });

  // 1. 绘制 5×3 格子与单位卡面
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const cell = playerSide.grid[r][c];
      const cx = x0 + c * (cellW + gap);
      const cy = y0 + r * (cellH + gap);
      const isSelected = selectedSource && selectedSource.kind === 'board' && selectedSource.r === r && selectedSource.c === c;
      const isHovered = hoverCell && hoverCell.r === r && hoverCell.c === c;

      // 是否与当前拖拽/选中的卡牌同类（高亮提示“合成升星 ★+1”）
      const canMergeHint =
        draggingItem &&
        ((draggingItem.kind === 'hero' && cell.kind === 'hero' && cell.heroId === draggingItem.heroId) ||
          (draggingItem.kind === 'troop' && cell.kind === 'troop' && cell.troopId === draggingItem.troopId));

      if (cell.isCampfire) {
        fillRR(ctx, cx, cy, cellW, cellH, 9, 'rgba(66, 32, 16, 0.9)');
        strokeRR(ctx, cx, cy, cellW, cellH, 9, '#F5C445', 1.6);
        drawCampfire(ctx, cx + cellW / 2, cy + cellH / 2 + 2, 17, t);
        continue;
      }

      const rar = RARITIES[TIER_RARITY[Math.min(4, (cell.level || 1) - 1)]];
      const tileBg =
        cell.kind === 'hero'
          ? 'rgba(72, 26, 20, 0.92)'
          : cell.kind === 'troop'
          ? 'rgba(20, 44, 58, 0.92)'
          : 'rgba(18, 34, 48, 0.62)';
      fillRR(ctx, cx, cy, cellW, cellH, 9, tileBg);

      let borderCol =
        cell.kind === 'empty'
          ? 'rgba(116, 174, 190, 0.25)'
          : cell.kind === 'hero'
          ? '#FFE066'
          : cell.level >= 2
          ? rar.color
          : 'rgba(130, 204, 214, 0.55)';
      let borderW = cell.kind === 'empty' ? 1.1 : 1.8;

      if (canMergeHint) {
        borderCol = '#52F5B4';
        borderW = 2.6 + Math.sin(t * 10) * 0.6;
      } else if (isSelected || isHovered) {
        borderCol = '#FFE87A';
        borderW = 2.5;
      }
      strokeRR(ctx, cx + 0.5, cy + 0.5, cellW - 1, cellH - 1, 9, borderCol, borderW);

      if (cell.kind === 'empty') {
        ctx.font = `700 10px ${FONT_SANS}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(148, 202, 214, 0.34)';
        ctx.fillText(r === 0 ? '前排' : r === 1 ? '中军' : '后阵', cx + cellW / 2, cy + cellH / 2);
        continue;
      }

      // 出兵充能底条
      const ratio = Math.max(0, Math.min(1, cell.spawnTimer / Math.max(0.1, cell.spawnInterval)));
      fillRR(ctx, cx + 4, cy + cellH - 6, (cellW - 8) * ratio, 3.2, 1.6, cell.kind === 'hero' ? '#FFE066' : '#5CEEC0');

      if (cell.kind === 'hero') {
        const hero = HERO_MAP[cell.heroId];
        drawHeroAvatar(ctx, cell.heroId, cx + 22, cy + cellH / 2 - 2, 16);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = `900 12px ${FONT_CALLI}`;
        drawCleanText(ctx, hero ? hero.name : '武将', cx + 41, cy + cellH / 2 - 7, '#FFF4C0', 'rgba(16,8,6,0.9)', 1.2);
        ctx.font = `900 10px ${FONT_SANS}`;
        ctx.fillStyle = '#FFE066';
        ctx.fillText('★'.repeat(Math.min(5, cell.level || 1)), cx + 41, cy + cellH / 2 + 8);
      } else if (cell.kind === 'troop') {
        const spec = TROOP_MAP[cell.troopId];
        drawTroopMiniEmblem(ctx, cell.troopId, cx + 22, cy + cellH / 2 - 2, 14, true);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = `900 12px ${FONT_CALLI}`;
        drawCleanText(ctx, spec ? spec.name : '兵营', cx + 40, cy + cellH / 2 - 7, '#F0FAFF', 'rgba(10,16,24,0.9)', 1.2);
        ctx.font = `900 10px ${FONT_SANS}`;
        ctx.fillStyle = cell.level >= 2 ? rar.color : '#8EC8D6';
        ctx.fillText(`${'★'.repeat(Math.min(5, cell.level || 1))} ×${cell.copies}`, cx + 40, cy + cellH / 2 + 8);
      }

      if (canMergeHint) {
        drawPillBadge(ctx, cx + cellW - 38, cy - 5, 40, 14, '合成★', {
          bg: '#168A5B',
          border: '#8CFFD0',
          textColor: '#FFFFFF',
          fontSize: 8.5,
        });
      }
      if (cell.flash > 0.05) {
        ctx.save();
        ctx.globalAlpha = cell.flash * 0.4;
        fillRR(ctx, cx, cy, cellW, cellH, 9, '#FFF5B8');
        ctx.restore();
      }
    }
  }

  // 2. 绘制背包式「邻格边界共鸣光桥」（精准连接在相邻两格共享缝隙处，绝不遮挡格子文字与头像！）
  if (playerSide.formationLinks && playerSide.formationLinks.length > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const lnk of playerSide.formationLinks) {
      const p1 = cellCenter(lnk.r1, lnk.c1);
      const p2 = cellCenter(lnk.r2, lnk.c2);
      const mx = (p1.x + p2.x) / 2;
      const my = (p1.y + p2.y) / 2;
      const horiz = lnk.r1 === lnk.r2;
      const col = lnk.color || '#FFE066';
      const pulse = 0.72 + Math.sin(t * 7 + mx * 0.05) * 0.25;

      // 发光能量桥段（仅横跨边界 14px，干净利落！）
      ctx.strokeStyle = col;
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.globalAlpha = pulse;
      ctx.beginPath();
      if (horiz) {
        ctx.moveTo(mx - 8, my);
        ctx.lineTo(mx + 8, my);
      } else {
        ctx.moveTo(mx, my - 7);
        ctx.lineTo(mx, my + 7);
      }
      ctx.stroke();

      // 中心璀璨菱形共鸣节点
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(mx, my - 4.2);
      ctx.lineTo(mx + 4.2, my);
      ctx.lineTo(mx, my + 4.2);
      ctx.lineTo(mx - 4.2, my);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
}

// =========================================================================
// 8. 拖拽瞄准神通光圈（精准预览爆炸范围与锁定敌军）
// =========================================================================
export function drawSpellReticle3(ctx, sx, sy, radius, art, t = 0) {
  ctx.save();
  const rx = radius;
  const ry = radius * 0.62;
  const col = art?.color || '#FF7638';
  ctx.fillStyle = `${col}36`;
  ctx.beginPath();
  ctx.ellipse(sx, sy, rx, ry, 0, 0, TAU);
  ctx.fill();

  ctx.strokeStyle = '#FFE066';
  ctx.lineWidth = 2.6;
  ctx.setLineDash([9, 5]);
  ctx.beginPath();
  ctx.ellipse(sx, sy, rx, ry, 0, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);

  // 十字星瞄准中心
  const pulse = 10 + Math.sin(t * 12) * 2.5;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sx - pulse, sy);
  ctx.lineTo(sx + pulse, sy);
  ctx.moveTo(sx, sy - pulse);
  ctx.lineTo(sx, sy + pulse);
  ctx.stroke();

  drawPillBadge(ctx, sx - 54, sy - ry - 22, 108, 20, `松手释放 · ${art?.name || '神通'}`, {
    bg: 'rgba(18, 28, 40, 0.94)',
    border: '#FFE066',
    textColor: '#FFF5C4',
    fontSize: 10.5,
  });
  ctx.restore();
}

// =========================================================================
// 9. 「封神天命 · 三选一」肉鸽肉感强化弹层（3张璀璨悬浮仙牌）
// =========================================================================
export function drawBlessingDraftModal3(ctx, H, pending, t, addBtn, onPick) {
  if (!pending || !pending.choices) return;
  ctx.save();
  // 深邃星海半透明遮罩
  ctx.fillStyle = 'rgba(6, 10, 20, 0.82)';
  ctx.fillRect(0, 0, W, H);

  // 顶部璀璨标题
  const topY = Math.max(76, Math.round(H * 0.12));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 30px ${FONT_CALLI}`;
  strokeTextBold(ctx, '封神天命 · 三选一', W / 2, topY, '#FFE88A', 'rgba(14, 18, 28, 0.95)', 4.5);

  drawPillBadge(ctx, W / 2 - 110, topY + 24, 220, 24, `✦ ${pending.reason || '天降奇遇'} · 点选立即生效 ✦`, {
    bg: 'rgba(26, 42, 62, 0.92)',
    border: 'rgba(245, 200, 96, 0.72)',
    textColor: '#FFF4C8',
    fontSize: 11,
  });

  // 3 张竖排发光天命大卡（单手大屏极易阅读与点选）
  const cardW = W - 44;
  const cardH = 128;
  const gap = 16;
  const startY = topY + 70;

  pending.choices.forEach((b, idx) => {
    const cy = startY + idx * (cardH + gap);
    const cx = 22;
    const isLeg = b.rarity === 'legendary';
    const isEpic = b.rarity === 'epic';
    const borderCol = isLeg ? '#FFE066' : isEpic ? '#C084FC' : '#5CEEC0';
    const bgTop = isLeg ? '#3C2214' : isEpic ? '#2A1944' : '#13323E';
    const bgBot = isLeg ? '#1A0E0C' : isEpic ? '#140C24' : '#0A1A24';

    // 柔和脉冲外光
    ctx.save();
    ctx.shadowColor = borderCol;
    ctx.shadowBlur = isLeg ? 18 : 10;
    drawLacquerCapsule(ctx, cx, cy, cardW, cardH, {
      radius: 16,
      border: borderCol,
      bgTop,
      bgBot,
    });
    ctx.restore();

    drawCornerFiligree(ctx, cx, cy, cardW, cardH, 8, borderCol, 6);

    // 左侧发光图标徽章
    const ix = cx + 52;
    const iy = cy + cardH / 2;
    drawLacquerMedallion(ctx, ix, iy, 32, { border: borderCol, bgTop: b.color + '44', bgBot: '#101824' });
    ctx.font = `900 28px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(b.icon || '✦', ix, iy + 2);

    // 右侧标题、品质标、构筑标签与清晰描述
    ctx.textAlign = 'left';
    ctx.font = `900 20px ${FONT_CALLI}`;
    drawCleanText(ctx, b.name, cx + 98, cy + 34, '#FFF8DC', 'rgba(10,12,18,0.9)', 1.4);

    const rarName = isLeg ? '传说天命' : isEpic ? '史诗天命' : '稀有天命';
    drawPillBadge(ctx, cx + cardW - 86, cy + 20, 72, 22, rarName, {
      bg: isLeg ? '#C96A10' : isEpic ? '#7834B8' : '#1C8A62',
      border: borderCol,
      textColor: '#FFFFFF',
      fontSize: 10.5,
    });

    drawPillBadge(ctx, cx + 98, cy + 54, 72, 18, b.tag || '战力强化', {
      bg: 'rgba(14, 24, 36, 0.85)',
      border: `${borderCol}88`,
      textColor: borderCol,
      fontSize: 9.5,
    });

    // 自动换行说明文案
    ctx.font = `700 12.5px ${FONT_SANS}`;
    ctx.fillStyle = '#E8F2F8';
    const maxChars = 19;
    const line1 = b.desc.slice(0, maxChars);
    const line2 = b.desc.slice(maxChars);
    ctx.fillText(line1, cx + 98, cy + 88);
    if (line2) ctx.fillText(line2, cx + 98, cy + 107);

    addBtn(cx, cy, cardW, cardH, `天命:${b.id}`, () => onPick(b.id));
  });

  ctx.restore();
}
