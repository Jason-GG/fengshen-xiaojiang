// 封神小将 · 狂墨刀客（Daoke Ink-Blade Wuxia）硬派水墨武将、血月孤峰、古石战场与秘籍三选一引擎
import {
  W,
  GRID_COLS,
  GRID_ROWS,
  HERO_MAP,
  TROOP_MAP,
  RARITIES,
  TIER_RARITY,
} from './config.js';
import {
  FONT_SANS,
  FONT_CALLI,
  chamferRect,
  fillChamfer,
  strokeChamfer,
  drawBrushStroke,
  drawInkSplatter,
  drawBladeIcon,
  circle,
  ellipse,
  drawCleanText,
  strokeTextBold,
  drawLacquerCapsule,
  drawLacquerMedallion,
  drawPillBadge,
  drawSealStamp,
  drawHeroAvatar,
  drawWeaponArt,
  drawTroopMiniEmblem,
  drawCampfire,
  drawCornerFiligree,
} from './draw.js';

const TAU = Math.PI * 2;

// 肉鸽天命对应的硬派书法篆字印记（彻底取代系统 Emoji！）
const BLESSING_GLYPH_MAP = {
  fire_split: '焰',
  chain_thunder: '雷',
  frost_volley: '霜',
  thorns_aegis: '盾',
  meteor_rain: '陨',
  zhuxian_execute: '诛',
  ult_frenzy: '狂',
  spirit_surge: '泉',
  vanguard_steel: '岳',
  assassin_crit: '影',
  lotus_blessing: '莲',
  war_drum: '鼓',
};

// =========================================================================
// 1. 硬派水墨刀客全身立绘（5.5头身侠客修长身姿 + 铁甲札纹 + 狂草披风 + 寒铁神兵，告别低幼Q版圆头！）
// =========================================================================
export function drawAnimeHeroBody(ctx, heroId, cx, cy, scale = 1, t = 0, opts = {}) {
  const hero = HERO_MAP[heroId] || HERO_MAP.nezha;
  const {
    facing = 1,
    swing = 0,
    hitFlash = 0,
    star = 1,
    weaponId = null,
    showPedestal = false,
    flourish = 0,
  } = opts;
  const breathe = Math.sin(t * 2.8) * 1.6;
  const wind = Math.sin(t * 4.4);
  const wind2 = Math.cos(t * 3.6);
  const actSwing = Math.sin(swing * Math.PI) * 0.78;
  const isCrimson = heroId === 'nezha' || heroId === 'dengchanyu' || heroId === 'wenzhong';
  const sashColor = isCrimson
    ? '#B8231B'
    : heroId === 'yangjian' || heroId === 'longji'
    ? '#4B8E82'
    : heroId === 'leizhenzi'
    ? '#5C76A8'
    : '#9E3224';

  ctx.save();
  ctx.translate(cx, cy + breathe * scale);
  ctx.scale(scale, scale);

  // ===== 首页展示底座：孤崖断石 + 泼墨气场 + 竖排朱砂落款印 =====
  if (showPedestal) {
    ctx.save();
    ctx.translate(0, 56 - breathe);

    // 背后微淡泼墨气浪与竖排朱砂名印
    drawInkSplatter(ctx, -46, -86, 36, 'rgba(10, 9, 8, 0.52)', 5);
    drawInkSplatter(ctx, 48, -62, 28, 'rgba(196, 37, 28, 0.34)', 9);
    drawSealStamp(ctx, -78, -94, hero.name ? hero.name[0] : '刃', 22);

    // 干笔水墨气环（冷灰与残金交织）
    ctx.strokeStyle = 'rgba(207, 162, 88, 0.32)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 2, 92, 18, 0, t * 0.5, t * 0.5 + Math.PI * 1.45);
    ctx.stroke();

    // 斧劈皴黑色孤崖断石台（替代蓝色科幻发光圆盘！）
    const rockG = ctx.createLinearGradient(-98, -6, 98, 32);
    rockG.addColorStop(0, '#2A2520');
    rockG.addColorStop(0.42, '#171411');
    rockG.addColorStop(1, '#090807');
    ctx.fillStyle = rockG;
    ctx.beginPath();
    ctx.moveTo(-104, 14);
    ctx.lineTo(-76, -5);
    ctx.lineTo(-18, -9);
    ctx.lineTo(54, -6);
    ctx.lineTo(102, 10);
    ctx.lineTo(84, 24);
    ctx.lineTo(16, 28);
    ctx.lineTo(-68, 25);
    ctx.closePath();
    ctx.fill();

    // 岩石劈面受光冷边与裂缝
    ctx.strokeStyle = 'rgba(207, 162, 88, 0.45)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-104, 14);
    ctx.lineTo(-76, -5);
    ctx.lineTo(-18, -9);
    ctx.lineTo(54, -6);
    ctx.lineTo(102, 10);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(214, 222, 226, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-48, -6);
    ctx.lineTo(-32, 8);
    ctx.lineTo(-42, 22);
    ctx.moveTo(26, -6);
    ctx.lineTo(18, 12);
    ctx.lineTo(34, 25);
    ctx.stroke();

    // 断石脚底飘散墨烟与火烬
    drawBrushStroke(ctx, -110, 20, 110, 16, 12, '#070606', 0.84);
    for (let i = 0; i < 6; i++) {
      const ex = -64 + ((t * (18 + i * 5) + i * 31) % 132);
      const ey = 6 - ((t * (14 + i * 3) + i * 19) % 44);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(224, 72, 42, 0.72)' : 'rgba(232, 198, 132, 0.55)';
      ctx.fillRect(ex, ey, 3.2, 1.2);
    }
    ctx.restore();
  }

  // ===== 角色背后凌厉水墨刀意半弧 =====
  ctx.save();
  const auraAlpha = 0.28 + Math.min(0.4, star * 0.06 + flourish * 0.22);
  ctx.strokeStyle = `rgba(196, 37, 28, ${auraAlpha})`;
  ctx.lineWidth = 2.8 + flourish * 2.2;
  ctx.beginPath();
  ctx.arc(0, -14, 42 + flourish * 6, -Math.PI * 0.88 + wind * 0.08, Math.PI * 0.18 + wind * 0.08);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.scale(facing, 1);

  // ===== 狂风猎猎的残破黑墨披风 / 雷震子枯墨雷翼 / 哪吒血墨混天绫 =====
  if (heroId === 'leizhenzi') {
    const flap = Math.sin(t * 6.5) * 0.16;
    for (const sx of [-1, 1]) {
      ctx.save();
      ctx.scale(sx, 1);
      ctx.rotate(-0.14 + flap);
      const wg = ctx.createLinearGradient(8, -22, 68, -46);
      wg.addColorStop(0, '#0C0C0E');
      wg.addColorStop(0.6, '#232B34');
      wg.addColorStop(1, '#7D8C9A');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.moveTo(8, -16);
      ctx.lineTo(44, -52);
      ctx.lineTo(72, -38);
      ctx.lineTo(54, -22);
      ctx.lineTo(66, -12);
      ctx.lineTo(46, -4);
      ctx.lineTo(52, 10);
      ctx.lineTo(28, 6);
      ctx.lineTo(10, -2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(232, 198, 132, 0.72)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }
  } else {
    // 猎猎向左侧翻飞的残破黑墨披风（镖人/影之刃硬派剪影）
    const cloakG = ctx.createLinearGradient(-56, -24, 16, 48);
    cloakG.addColorStop(0, '#0A0908');
    cloakG.addColorStop(0.55, '#1D1714');
    cloakG.addColorStop(1, '#0A0908');
    ctx.fillStyle = cloakG;
    ctx.beginPath();
    ctx.moveTo(-12, -24);
    ctx.lineTo(13, -24);
    ctx.quadraticCurveTo(22, 12, 18 - wind * 4, 42);
    ctx.lineTo(6, 34);
    ctx.lineTo(-4 - wind2 * 5, 46);
    ctx.lineTo(-18, 36);
    ctx.lineTo(-34 - wind * 9, 44);
    ctx.lineTo(-26 - wind2 * 6, 26);
    ctx.lineTo(-46 - wind * 11, 22);
    ctx.quadraticCurveTo(-32, -4, -12, -24);
    ctx.closePath();
    ctx.fill();
    // 披风朱砂内衬暗边
    ctx.strokeStyle = sashColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-46 - wind * 11, 22);
    ctx.lineTo(-34 - wind * 9, 44);
    ctx.lineTo(-18, 36);
    ctx.stroke();

    // 哪吒标志：枯笔血红混天绫凌厉飞舞（流畅弧笔 + 墨影层次）
    if (heroId === 'nezha') {
      ctx.save();
      ctx.strokeStyle = 'rgba(10, 8, 8, 0.72)';
      ctx.lineWidth = 7.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-10, -18);
      ctx.bezierCurveTo(-40, -36 + wind * 8, -58, -8 + wind2 * 7, -48, 22 - wind * 6);
      ctx.moveTo(10, -18);
      ctx.bezierCurveTo(38, -32 - wind * 6, 54, -4 - wind2 * 7, 42, 24 + wind * 5);
      ctx.stroke();

      ctx.strokeStyle = '#B8231B';
      ctx.lineWidth = 4.6;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(232, 198, 132, 0.55)';
      ctx.lineWidth = 1.0;
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.strokeStyle = sashColor;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-10, -18);
      ctx.quadraticCurveTo(-36, -10 + wind * 6, -54, -2 + wind2 * 7);
      ctx.stroke();
    }
  }

  // ===== 弓步稳扎的下盘、玄铁护胫与战靴（或哪吒玄铁赤焰风火轮） =====
  ctx.fillStyle = '#0B0908';
  ctx.beginPath();
  ctx.moveTo(-11, 14);
  ctx.lineTo(-2, 14);
  ctx.quadraticCurveTo(-8, 30, -11, 44);
  ctx.lineTo(-22, 44);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#171311';
  ctx.beginPath();
  ctx.moveTo(2, 14);
  ctx.lineTo(12, 14);
  ctx.quadraticCurveTo(17, 30, 20, 44);
  ctx.lineTo(8, 44);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(207, 162, 88, 0.55)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-16, 30);
  ctx.lineTo(-7, 29);
  ctx.moveTo(7, 30);
  ctx.lineTo(17, 29);
  ctx.stroke();
  ctx.fillStyle = '#201A16';
  ctx.beginPath();
  ctx.moveTo(-24, 44);
  ctx.lineTo(-9, 44);
  ctx.lineTo(-7, 50);
  ctx.lineTo(-27, 50);
  ctx.closePath();
  ctx.moveTo(8, 44);
  ctx.lineTo(22, 44);
  ctx.lineTo(28, 50);
  ctx.lineTo(7, 50);
  ctx.closePath();
  ctx.fill();

  if (heroId === 'nezha') {
    for (const sx of [-18, 18]) {
      ctx.save();
      ctx.translate(sx, 48);
      ctx.rotate(t * 6.5 * (sx > 0 ? 1 : -1));
      const fg = ctx.createRadialGradient(0, 0, 2, 0, 0, 14);
      fg.addColorStop(0, 'rgba(244, 198, 118, 0.72)');
      fg.addColorStop(0.55, 'rgba(196, 37, 28, 0.58)');
      fg.addColorStop(1, 'rgba(196, 37, 28, 0)');
      circle(ctx, 0, 0, 14, fg);
      ctx.strokeStyle = '#9E7338';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.arc(0, 0, 8.2, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = '#C8D0D4';
      ctx.lineWidth = 1.3;
      for (let k = 0; k < 6; k++) {
        const a = (k * TAU) / 6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
        ctx.lineTo(Math.cos(a + 0.22) * 11.2, Math.sin(a + 0.22) * 11.2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // ===== 流畅泼墨战袍下摆与分段札甲躯干（告别僵硬细黄折线框！） =====
  const robeG = ctx.createLinearGradient(-16, 8, 18, 38);
  robeG.addColorStop(0, '#261E19');
  robeG.addColorStop(0.65, '#130F0D');
  robeG.addColorStop(1, '#080706');
  ctx.fillStyle = robeG;
  ctx.beginPath();
  ctx.moveTo(-13, 10);
  ctx.lineTo(13, 10);
  ctx.quadraticCurveTo(19, 22, 22, 35);
  ctx.quadraticCurveTo(11, 27, 6, 28);
  ctx.lineTo(0, 39);
  ctx.lineTo(-6, 28);
  ctx.quadraticCurveTo(-15, 30, -24 - wind * 3, 36);
  ctx.quadraticCurveTo(-17, 22, -13, 10);
  ctx.closePath();
  ctx.fill();
  // 极克制的血月侧光边
  ctx.strokeStyle = 'rgba(207, 134, 92, 0.34)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // 倒三角玄铁胸甲 + 沉稳青铜交领
  const torsoG = ctx.createLinearGradient(-16, -24, 16, 12);
  torsoG.addColorStop(0, '#382E28');
  torsoG.addColorStop(0.48, '#1B1613');
  torsoG.addColorStop(1, '#0B0908');
  ctx.fillStyle = torsoG;
  ctx.beginPath();
  ctx.moveTo(-17, -24);
  ctx.quadraticCurveTo(0, -27, 17, -24);
  ctx.lineTo(12, 11);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(207, 162, 88, 0.42)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // 汉风札甲暗纹与右衽玄金交领
  ctx.strokeStyle = 'rgba(207, 162, 88, 0.32)';
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.moveTo(-14, -14);
  ctx.lineTo(14, -14);
  ctx.moveTo(-13, -5);
  ctx.lineTo(13, -5);
  ctx.stroke();
  ctx.strokeStyle = '#CFA258';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-11, -24);
  ctx.lineTo(4, 3);
  ctx.moveTo(11, -24);
  ctx.lineTo(-1, -6);
  ctx.stroke();

  // 朱砂/玄青束腰战带与悬垂铁腰牌
  ctx.fillStyle = sashColor;
  ctx.fillRect(-13, 5, 26, 6);
  ctx.fillStyle = '#CFA258';
  ctx.fillRect(-4, 4.5, 8, 7);
  ctx.fillStyle = sashColor;
  ctx.beginPath();
  ctx.moveTo(-7, 11);
  ctx.lineTo(-2, 11);
  ctx.quadraticCurveTo(-5 - wind * 2, 20, -9 - wind * 4, 30);
  ctx.lineTo(-13 - wind * 4, 27);
  ctx.closePath();
  ctx.fill();

  // 左右曲面锻铁肩甲（柔和弧面 + 血月高光）
  for (const sx of [-1, 1]) {
    ctx.save();
    ctx.translate(sx * 16, -21);
    const pg = ctx.createLinearGradient(0, -8, 0, 6);
    pg.addColorStop(0, '#443830');
    pg.addColorStop(1, '#120E0C');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.moveTo(-sx * 4, -5);
    ctx.quadraticCurveTo(sx * 6, -10, sx * 14, -4);
    ctx.quadraticCurveTo(sx * 12, 5, sx * 3, 6);
    ctx.lineTo(-sx * 4, 3);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(207, 162, 88, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();
  }

  // ===== 左臂（侠客护身按剑势） =====
  ctx.fillStyle = '#151210';
  ctx.beginPath();
  ctx.moveTo(-15, -18);
  ctx.quadraticCurveTo(-24, -8, -21, 2);
  ctx.lineTo(-13, 6);
  ctx.lineTo(-10, -8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(182, 144, 88, 0.42)';
  ctx.lineWidth = 1.0;
  ctx.stroke();

  // ===== 5.5 头身精悍侠客头部（冷峻曲线下颌 + 额上水墨压影 + 寒芒狭目） =====
  const headY = -38;
  const hairCol = heroId === 'jiangziya' ? '#DCD6C8' : '#0A0908';

  // 后脑飘逸狂草长发
  ctx.fillStyle = hairCol;
  ctx.beginPath();
  ctx.moveTo(-7, headY - 9);
  ctx.quadraticCurveTo(-19, headY - 12, -29 - wind * 5, headY - 1);
  ctx.quadraticCurveTo(-21, headY + 3, -18 - wind2 * 4, headY + 6);
  ctx.quadraticCurveTo(-24, headY + 10, -32 - wind * 6, headY + 14);
  ctx.lineTo(-6, headY + 10);
  ctx.closePath();
  ctx.fill();

  // 削瘦曲线面庞
  const faceG = ctx.createLinearGradient(-9, headY - 8, 9, headY + 12);
  faceG.addColorStop(0, '#E8DAC0');
  faceG.addColorStop(0.65, '#C4AA86');
  faceG.addColorStop(1, '#755E47');
  ctx.fillStyle = faceG;
  ctx.beginPath();
  ctx.moveTo(-9, headY - 7);
  ctx.lineTo(9, headY - 7);
  ctx.quadraticCurveTo(9, headY + 6, 0, headY + 12.5);
  ctx.quadraticCurveTo(-9, headY + 6, -9, headY - 7);
  ctx.closePath();
  ctx.fill();

  // 额部阴影压低（极强江湖刀客冷峻氛围）
  ctx.fillStyle = 'rgba(10, 9, 8, 0.45)';
  ctx.fillRect(-9, headY - 7, 18, 7.5);

  // 寒芒狭长双目（冷冽战意）
  const eyeCol =
    heroId === 'nezha' ? '#FF4D32' : heroId === 'yangjian' || heroId === 'leizhenzi' ? '#B4E8E0' : '#E8C684';
  for (const sx of [-1, 1]) {
    const ex = sx * 4.2;
    const ey = headY + 1.2;
    ctx.strokeStyle = '#0A0908';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(ex - sx * 2.8, ey - 1.2);
    ctx.lineTo(ex + sx * 3.2, ey - 3.2);
    ctx.stroke();
    ctx.fillStyle = '#0A0908';
    ctx.fillRect(ex - 2.3, ey - 0.8, 4.6, 2.2);
    ctx.fillStyle = eyeCol;
    ctx.fillRect(ex - 0.9, ey - 0.5, 1.8, 1.4);
  }

  // 抿紧冷峻薄唇
  ctx.strokeStyle = '#4A2C22';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-2.8, headY + 7.2);
  ctx.lineTo(2.8, headY + 6.8);
  ctx.stroke();

  // 凌厉斜刘海
  ctx.fillStyle = hairCol;
  ctx.beginPath();
  ctx.moveTo(-11, headY - 4);
  ctx.lineTo(-8, headY - 14);
  ctx.lineTo(0, headY - 15.5);
  ctx.lineTo(9, headY - 13.5);
  ctx.lineTo(11, headY - 3);
  ctx.lineTo(4, headY - 6);
  ctx.lineTo(1, headY + 0.5);
  ctx.lineTo(-3, headY - 6);
  ctx.lineTo(-7, headY - 1);
  ctx.closePath();
  ctx.fill();

  // 角色专属冠饰/江湖斗笠/天眼
  if (heroId === 'jiangziya') {
    // 宽檐大斗笠（压住半面，绝世宗师刀客范儿！）
    ctx.fillStyle = '#3C3022';
    ctx.beginPath();
    ctx.moveTo(-28, headY - 4);
    ctx.lineTo(0, headY - 21);
    ctx.lineTo(28, headY - 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#CFA258';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    // 银白长须
    ctx.fillStyle = '#DCD6C8';
    ctx.beginPath();
    ctx.moveTo(-4, headY + 10);
    ctx.lineTo(0, headY + 26);
    ctx.lineTo(4, headY + 10);
    ctx.closePath();
    ctx.fill();
  } else if (heroId === 'nezha') {
    for (const sx of [-1, 1]) {
      ctx.fillStyle = '#0B0A09';
      ctx.beginPath();
      ctx.moveTo(sx * 6, headY - 12);
      ctx.lineTo(sx * 14, headY - 21);
      ctx.lineTo(sx * 14, headY - 10);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#C4251C';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(sx * 12, headY - 14);
      ctx.quadraticCurveTo(sx * 22, headY - 18 + wind * 3, sx * 28, headY - 8 + wind2 * 3);
      ctx.stroke();
    }
    ctx.fillStyle = '#E03A28';
    ctx.beginPath();
    ctx.moveTo(0, headY - 5);
    ctx.lineTo(1.8, headY - 1.5);
    ctx.lineTo(0, headY + 1.2);
    ctx.lineTo(-1.8, headY - 1.5);
    ctx.closePath();
    ctx.fill();
  } else if (heroId === 'yangjian') {
    ctx.fillStyle = '#C6D0D8';
    ctx.beginPath();
    ctx.moveTo(-9, headY - 12);
    ctx.lineTo(0, headY - 24);
    ctx.lineTo(9, headY - 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#CFA258';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    // 竖立银金天眼
    ctx.fillStyle = '#E8C684';
    ctx.fillRect(-1.1, headY - 5.2, 2.2, 4.8);
  } else if (heroId === 'dengchanyu' || heroId === 'longji') {
    // 侠女高束马尾与青铜剑钗
    ctx.fillStyle = '#0B0A09';
    ctx.beginPath();
    ctx.moveTo(-5, headY - 12);
    ctx.quadraticCurveTo(-24, headY - 24, -36 - wind * 5, headY - 8 + wind2 * 4);
    ctx.lineTo(-18, headY - 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#E8C684';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-14, headY - 15);
    ctx.lineTo(14, headY - 11);
    ctx.stroke();
  } else {
    // 铁冠/战额带
    ctx.fillStyle = '#2B2622';
    ctx.beginPath();
    ctx.moveTo(-10, headY - 10);
    ctx.lineTo(-7, headY - 20);
    ctx.lineTo(0, headY - 15);
    ctx.lineTo(7, headY - 20);
    ctx.lineTo(10, headY - 10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#CFA258';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    if (heroId === 'wenzhong') {
      ctx.fillStyle = '#E03A28';
      ctx.fillRect(-1, headY - 5, 2, 4.2);
    }
  }

  // ===== 右手斜上 45° 提枪/掣刀出鞘势（绝不横挡胸口，展露修长侠客身姿与寒铁锋芒！） =====
  const wid = weaponId || hero.signatureWeapon || 'huojianqiang';
  ctx.save();
  ctx.translate(22, -16);
  ctx.rotate(-0.22 - actSwing + Math.sin(t * 2.6) * 0.04);
  const wg = ctx.createRadialGradient(14, -22, 2, 14, -22, 28);
  wg.addColorStop(0, 'rgba(244, 232, 204, 0.34)');
  wg.addColorStop(0.55, 'rgba(196, 37, 28, 0.16)');
  wg.addColorStop(1, 'rgba(0, 0, 0, 0)');
  circle(ctx, 14, -22, 28, wg);
  drawWeaponArt(ctx, wid, 6, -12, 68);
  ctx.restore();

  // 受击锐白刀闪
  if (hitFlash > 0.05) {
    ctx.globalAlpha = hitFlash * 0.55;
    fillChamfer(ctx, -20, -48, 40, 92, 8, '#F6EFE0');
  }

  ctx.restore();
  ctx.restore();
}

// =========================================================================
// 2. 首页「大漠血月 · 孤峰墨境」硬派刀客水墨海报背景（告别卡通蓝山与小塔！）
// =========================================================================
export function drawLobbyBg3(ctx, H, t = 0) {
  // 1. 曜黑焦茶水墨夜穹
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#080706');
  sky.addColorStop(0.22, '#17110E');
  sky.addColorStop(0.44, '#2A1511');
  sky.addColorStop(0.68, '#14100D');
  sky.addColorStop(1, '#070606');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // 2. 巨幅残阳血月（刀客江湖标志性压迫感红日/血月！）
  const moonX = W * 0.5;
  const moonY = H * 0.33;
  const moonR = 104;

  // 外层血雾晕染
  const halo = ctx.createRadialGradient(moonX, moonY, moonR * 0.35, moonX, moonY, moonR * 2.5);
  halo.addColorStop(0, 'rgba(204, 46, 30, 0.52)');
  halo.addColorStop(0.45, 'rgba(148, 26, 18, 0.24)');
  halo.addColorStop(1, 'rgba(12, 9, 8, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, W, H * 0.72);

  // 血月本体（古宣暗红渐变 + 墨云横扫裂纹）
  ctx.save();
  const moonG = ctx.createRadialGradient(moonX - 18, moonY - 22, 10, moonX, moonY, moonR);
  moonG.addColorStop(0, '#E8704A');
  moonG.addColorStop(0.48, '#C42B1E');
  moonG.addColorStop(0.86, '#7E1510');
  moonG.addColorStop(1, '#4C0B09');
  circle(ctx, moonX, moonY, moonR, moonG);

  // 裁切至月内：横穿血月的残墨云带（水墨画高级质感！）
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonR, 0, TAU);
  ctx.clip();
  const drift = Math.sin(t * 0.25) * 14;
  drawBrushStroke(ctx, moonX - 130 + drift, moonY - 34, moonX + 120 + drift, moonY - 18, 16, '#140C0A', 0.42);
  drawBrushStroke(ctx, moonX - 110 - drift * 0.7, moonY + 26, moonX + 140 - drift * 0.7, moonY + 12, 22, '#0E0A09', 0.52);
  ctx.restore();

  // 血月边缘极淡残金冷晕
  ctx.strokeStyle = 'rgba(232, 184, 120, 0.28)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonR + 1.5, 0, TAU);
  ctx.stroke();

  // 3. 远景巨幅狂草淡墨背景字（封 / 刃）
  ctx.save();
  ctx.font = `900 180px ${FONT_CALLI}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(234, 224, 200, 0.032)';
  ctx.fillText('刃', W * 0.78, H * 0.27);
  ctx.font = `900 132px ${FONT_CALLI}`;
  ctx.fillText('封', W * 0.18, H * 0.24);
  ctx.restore();

  // 4. 传统水墨「斧劈皴」写意险峰（多级岩脊 + 斜劈阴面皴笔 + 山腰云岚，告别锯齿三角形！）
  const drawInkCragRange = (pts, topCol, botCol, rimCol, facetCol) => {
    ctx.save();
    const minY = Math.min(...pts.map((p) => p[1]));
    const g = ctx.createLinearGradient(0, minY, 0, H * 0.66);
    g.addColorStop(0, topCol);
    g.addColorStop(0.72, botCol);
    g.addColorStop(1, 'rgba(8, 7, 6, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.68);
    pts.forEach(([px, py]) => ctx.lineTo(px, py));
    ctx.lineTo(W, H * 0.68);
    ctx.closePath();
    ctx.fill();

    // 内部斧劈皴阴面岩壁层次
    if (facetCol) {
      ctx.fillStyle = facetCol;
      for (let i = 1; i < pts.length - 1; i++) {
        const [px, py] = pts[i];
        const [nx, ny] = pts[i + 1];
        if (py < pts[i - 1][1] && py < ny) {
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px + (nx - px) * 0.55, ny + 44);
          ctx.lineTo(px - 10, ny + 56);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    if (rimCol) {
      ctx.strokeStyle = rimCol;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
      ctx.stroke();
    }
    ctx.restore();
  };

  // 远层写意群崖（低矮让出中景血月，两侧雄浑高耸）
  drawInkCragRange(
    [
      [0, H * 0.39],
      [34, H * 0.34],
      [58, H * 0.31],
      [88, H * 0.36],
      [126, H * 0.39],
      [164, H * 0.42],
      [212, H * 0.44],
      [272, H * 0.44],
      [318, H * 0.41],
      [356, H * 0.36],
      [392, H * 0.38],
      [432, H * 0.3],
      [460, H * 0.33],
      [W, H * 0.36],
    ],
    '#231916',
    '#110D0B',
    'rgba(218, 128, 92, 0.24)',
    'rgba(8, 6, 6, 0.38)'
  );

  // 山腰飘渺水墨寒雾带
  const mistG = ctx.createLinearGradient(0, H * 0.39, 0, H * 0.56);
  mistG.addColorStop(0, 'rgba(216, 200, 174, 0)');
  mistG.addColorStop(0.5, 'rgba(216, 200, 174, 0.08)');
  mistG.addColorStop(1, 'rgba(8, 7, 6, 0)');
  ctx.fillStyle = mistG;
  ctx.fillRect(0, H * 0.39, W, H * 0.17);

  // 近层墨崖断坡
  drawInkCragRange(
    [
      [0, H * 0.48],
      [46, H * 0.43],
      [82, H * 0.46],
      [134, H * 0.51],
      [210, H * 0.5],
      [296, H * 0.52],
      [362, H * 0.46],
      [412, H * 0.43],
      [452, H * 0.47],
      [W, H * 0.45],
    ],
    '#14110F',
    '#080706',
    'rgba(207, 162, 88, 0.14)',
    'rgba(4, 3, 3, 0.45)'
  );

  // 5. 大漠疾风斜掠尘线与残火星子（冷冽江湖动势！）
  ctx.save();
  for (let i = 0; i < 14; i++) {
    const speed = 64 + (i % 5) * 28;
    const fx = W + 40 - ((t * speed + i * 79) % (W + 100));
    const fy = H * 0.12 + ((i * 53) % Math.round(H * 0.48)) + Math.sin(t * 2 + i) * 6;
    if (i % 3 === 0) {
      // 飘飞红叶/血烬
      ctx.fillStyle = 'rgba(218, 62, 36, 0.72)';
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(-0.45 + Math.sin(t * 3 + i) * 0.4);
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.lineTo(0, -1.8);
      ctx.lineTo(4.5, 0);
      ctx.lineTo(0, 1.8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      // 疾风细丝
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(232, 206, 158, 0.16)' : 'rgba(214, 222, 226, 0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + 22 + (i % 3) * 10, fy - 4);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// =========================================================================
// 3. 硬派古战场石台 · 寒江墨渡双桥 · 刻石八卦封神灵坛（告别荧光青圆圈！）
// =========================================================================
export function drawBattleArena3(ctx, H, t, metrics, battle) {
  const { fieldTop, fieldBottom } = metrics;
  const midY = Math.round((fieldTop + fieldBottom) / 2);
  const overdrive = Boolean(battle && battle.overdrive);

  // 1. 玄黑古石校场底景（55秒天劫狂暴燃起血墨风暴！）
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  if (overdrive) {
    bg.addColorStop(0, '#260A09');
    bg.addColorStop(0.32, '#1C0D0C');
    bg.addColorStop(0.54, '#140C0C');
    bg.addColorStop(0.78, '#100B0A');
    bg.addColorStop(1, '#080606');
  } else {
    bg.addColorStop(0, '#100E0C');
    bg.addColorStop(0.28, '#1A1613');
    bg.addColorStop(0.5, '#1D1915');
    bg.addColorStop(0.76, '#14110E');
    bg.addColorStop(1, '#090807');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 2. 沧桑玄武岩石板缝线 + 刀痕战损纹路
  ctx.save();
  ctx.strokeStyle = overdrive ? 'rgba(224, 72, 42, 0.08)' : 'rgba(207, 162, 88, 0.065)';
  ctx.lineWidth = 1;
  for (let gx = 48; gx < W; gx += 48) {
    ctx.beginPath();
    ctx.moveTo(gx, fieldTop);
    ctx.lineTo(gx, fieldBottom);
    ctx.stroke();
  }
  for (let gy = fieldTop + 36; gy < fieldBottom; gy += 44) {
    ctx.beginPath();
    ctx.moveTo(22, gy);
    ctx.lineTo(W - 22, gy);
    ctx.stroke();
  }

  // 古战场地刻暗纹（南北八角点将阵线）
  for (const ry of [fieldTop + 46, fieldBottom - 46]) {
    ctx.strokeStyle = overdrive ? 'rgba(224, 58, 40, 0.16)' : 'rgba(207, 162, 88, 0.11)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 120, ry);
    ctx.lineTo(W / 2 - 80, ry - 18);
    ctx.lineTo(W / 2 + 80, ry - 18);
    ctx.lineTo(W / 2 + 120, ry);
    ctx.lineTo(W / 2 + 80, ry + 18);
    ctx.lineTo(W / 2 - 80, ry + 18);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();

  // 两侧墨崖压暗景深
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? 0 : W;
    const xIn = side < 0 ? 32 : W - 32;
    const g = ctx.createLinearGradient(x0, 0, xIn, 0);
    g.addColorStop(0, 'rgba(4, 3, 3, 0.92)');
    g.addColorStop(1, 'rgba(4, 3, 3, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(Math.min(x0, xIn), fieldTop - 20, 32, fieldBottom - fieldTop + 40);
  }

  // 3. 中场寒江墨渡（黑墨寒潭 + 冷铁水纹，绝非亮蓝泳池水！）
  const riverH = 54;
  const rg = ctx.createLinearGradient(0, midY - riverH / 2, 0, midY + riverH / 2);
  if (overdrive) {
    rg.addColorStop(0, 'rgba(84, 14, 12, 0.48)');
    rg.addColorStop(0.5, 'rgba(136, 26, 18, 0.56)');
    rg.addColorStop(1, 'rgba(84, 14, 12, 0.48)');
  } else {
    rg.addColorStop(0, 'rgba(7, 7, 8, 0.72)');
    rg.addColorStop(0.5, 'rgba(24, 28, 30, 0.68)');
    rg.addColorStop(1, 'rgba(7, 7, 8, 0.72)');
  }
  ctx.fillStyle = rg;
  ctx.fillRect(0, midY - riverH / 2, W, riverH);

  // 寒江上下古石堤岸线
  ctx.strokeStyle = 'rgba(207, 162, 88, 0.24)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, midY - riverH / 2);
  ctx.lineTo(W, midY - riverH / 2);
  ctx.moveTo(0, midY + riverH / 2);
  ctx.lineTo(W, midY + riverH / 2);
  ctx.stroke();

  // 寒水冷波细痕
  ctx.save();
  ctx.strokeStyle = overdrive ? 'rgba(232, 138, 86, 0.24)' : 'rgba(214, 222, 226, 0.16)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 6; i++) {
    const ry = midY - 17 + i * 7;
    const rx = ((t * (22 + i * 4) + i * 94) % (W + 100)) - 100;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + 46, ry);
    ctx.stroke();
  }
  ctx.restore();

  // 4. 左右古铁断石战桥（硬朗 45° 切角石桥 + 桥头铜铆）
  for (const bx of [104, W - 104]) {
    const bw = 68;
    const bh = riverH + 22;
    fillChamfer(ctx, bx - bw / 2, midY - bh / 2, bw, bh, 6, '#1E1A16');
    strokeChamfer(ctx, bx - bw / 2, midY - bh / 2, bw, bh, 6, 'rgba(207, 162, 88, 0.5)', 1.4);
    ctx.strokeStyle = 'rgba(234, 224, 200, 0.1)';
    ctx.lineWidth = 1;
    for (let y = midY - bh / 2 + 12; y < midY + bh / 2 - 6; y += 12) {
      ctx.beginPath();
      ctx.moveTo(bx - bw / 2 + 6, y);
      ctx.lineTo(bx + bw / 2 - 6, y);
      ctx.stroke();
    }
  }

  // 5. 中央据点：刻石古铜「封神灵坛」（沉稳玄铁太极盘 + 克制暗金/青墨/血朱进度，告别荧光绿圆圈！）
  const ctrl = battle ? battle.altarControl || 0 : 0;
  const owner = battle ? battle.altarOwner : null;
  const altarR = 46;

  ctx.save();
  ctx.translate(W / 2, midY);

  // 低饱和水墨气晕
  const glowCol =
    owner === 'player'
      ? 'rgba(116, 184, 164, 0.24)'
      : owner === 'enemy'
      ? 'rgba(196, 37, 28, 0.34)'
      : 'rgba(207, 162, 88, 0.18)';
  const ag = ctx.createRadialGradient(0, 0, 10, 0, 0, altarR + 22);
  ag.addColorStop(0, glowCol);
  ag.addColorStop(1, 'rgba(0, 0, 0, 0)');
  circle(ctx, 0, 0, altarR + 22, ag);

  // 八角刻石底座
  fillChamfer(ctx, -altarR, -altarR, altarR * 2, altarR * 2, 22, 'rgba(16, 14, 12, 0.94)');
  strokeChamfer(
    ctx,
    -altarR,
    -altarR,
    altarR * 2,
    altarR * 2,
    22,
    owner === 'player' ? '#7CC4B2' : owner === 'enemy' ? '#D93829' : 'rgba(207, 162, 88, 0.68)',
    2.0
  );

  // 缓转古铜八卦刻线
  ctx.save();
  ctx.rotate(t * (owner ? 0.45 : 0.18));
  ctx.strokeStyle =
    owner === 'player'
      ? 'rgba(124, 196, 178, 0.42)'
      : owner === 'enemy'
      ? 'rgba(217, 56, 41, 0.45)'
      : 'rgba(207, 162, 88, 0.32)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 28, Math.sin(a) * 28);
    ctx.lineTo(Math.cos(a) * 39, Math.sin(a) * 39);
    ctx.stroke();
  }
  ctx.restore();

  // 克制锋利的占领进度弧（干净贴合八角石台外缘）
  if (Math.abs(ctrl) > 2) {
    const pct = Math.min(1, Math.abs(ctrl) / 100);
    ctx.strokeStyle = ctrl > 0 ? '#68B5A0' : '#D93829';
    ctx.lineWidth = 3.0;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.arc(0, 0, altarR + 5.5, -Math.PI / 2, -Math.PI / 2 + TAU * pct);
    ctx.stroke();
  }

  ctx.font = `900 11.5px ${FONT_CALLI}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = owner === 'player' ? '#B8E8DA' : owner === 'enemy' ? '#F5A49B' : '#E8C684';
  ctx.fillText(owner === 'player' ? '我方控坛' : owner === 'enemy' ? '敌方控坛' : '封神灵坛', 0, -5);
  ctx.font = `800 9.5px ${FONT_SANS}`;
  ctx.fillStyle = 'rgba(234, 224, 200, 0.82)';
  ctx.fillText(owner ? '真气+65%' : '争夺真气', 0, 10);
  ctx.restore();

  // 6. 天劫狂暴余烬飞灰
  if (overdrive) {
    ctx.save();
    for (let i = 0; i < 16; i++) {
      const ex = (i * 37 + Math.sin(t * 2 + i) * 20 + W) % W;
      const ey = fieldBottom - ((t * (48 + (i % 5) * 12) + i * 48) % Math.max(80, fieldBottom - fieldTop));
      ctx.fillStyle = i % 2 === 0 ? '#E03A28' : '#CFA258';
      ctx.fillRect(ex, ey, 3.2, 1.4);
    }
    ctx.restore();
  }
}

// =========================================================================
// 4. 顶部玄铁魔将王座（硬派带角铁盔魔将肖像 + 斜切血条，彻底移除皇冠/剑 Emoji！）
// =========================================================================
export function drawBossCitadel3(ctx, cx, cy, chapter, enemySide, t = 0) {
  const isBoss = Boolean(chapter);
  const hp = enemySide.hp;
  const maxHp = enemySide.maxHp;
  const shield = enemySide.bossShieldHp || 0;
  const accent = '#CFA258';

  ctx.save();
  const barW = 296;
  const barX = cx - barW / 2;
  const barY = cy + 16;

  // 魔将八角玄铁肖像座
  const hover = Math.sin(t * 2.4) * 1.8;
  ctx.save();
  ctx.translate(cx, cy - 12 + hover);

  drawInkSplatter(ctx, 0, 0, 34, 'rgba(196, 37, 28, 0.42)', 8);

  // 八角黑铁肖像框
  const r = 23;
  fillChamfer(ctx, -r, -r, r * 2, r * 2, 10, '#140E0D');
  ctx.save();
  chamferRect(ctx, -r + 1.5, -r + 1.5, r * 2 - 3, r * 2 - 3, 9);
  ctx.clip();

  // 血红背光
  const bg = ctx.createRadialGradient(0, -4, 3, 0, 0, r);
  bg.addColorStop(0, '#9E2018');
  bg.addColorStop(0.65, '#3A0E0C');
  bg.addColorStop(1, '#0E0909');
  ctx.fillStyle = bg;
  ctx.fillRect(-r, -r, r * 2, r * 2);

  // 玄铁重甲肩领
  ctx.fillStyle = '#120F0E';
  ctx.beginPath();
  ctx.moveTo(-22, 24);
  ctx.lineTo(-14, 10);
  ctx.lineTo(14, 10);
  ctx.lineTo(22, 24);
  ctx.closePath();
  ctx.fill();

  // 阴影覆面的铁盔魔将面容
  ctx.fillStyle = '#B89E82';
  ctx.beginPath();
  ctx.moveTo(-10, -8);
  ctx.lineTo(10, -8);
  ctx.lineTo(9, 7);
  ctx.lineTo(0, 14);
  ctx.lineTo(-9, 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(10, 8, 8, 0.62)';
  ctx.fillRect(-11, -9, 22, 10);

  // 慑人赤瞳与狰狞铁须
  ctx.fillStyle = '#FF3B28';
  ctx.fillRect(-7.5, -1, 5, 2.4);
  ctx.fillRect(2.5, -1, 5, 2.4);
  ctx.fillStyle = '#FFF0B8';
  ctx.fillRect(-5.8, -0.6, 1.8, 1.4);
  ctx.fillRect(4.2, -0.6, 1.8, 1.4);

  ctx.fillStyle = '#151210';
  ctx.beginPath();
  ctx.moveTo(-9, 7);
  ctx.lineTo(0, 19);
  ctx.lineTo(9, 7);
  ctx.lineTo(0, 12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  strokeChamfer(ctx, -r, -r, r * 2, r * 2, 10, shield > 0 ? '#A8DCE0' : accent, 2.0);

  // 尖锐玄铁弯角战冠
  ctx.fillStyle = '#2A221C';
  ctx.beginPath();
  ctx.moveTo(-16, -15);
  ctx.lineTo(-22, -29);
  ctx.lineTo(-7, -18);
  ctx.lineTo(0, -31);
  ctx.lineTo(7, -18);
  ctx.lineTo(22, -29);
  ctx.lineTo(16, -15);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#CFA258';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  if (shield > 0) {
    strokeChamfer(ctx, -r - 4, -r - 4, (r + 4) * 2, (r + 4) * 2, 12, '#A8DCE0', 2.2);
  }
  ctx.restore();

  // Boss 切角黑铁朱砂血条
  drawLacquerCapsule(ctx, barX, barY, barW, 24, {
    radius: 7,
    border: shield > 0 ? '#A8DCE0' : 'rgba(207, 162, 88, 0.78)',
    bgTop: '#24100E',
    bgBot: '#100808',
  });
  const ratio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
  if (ratio > 0) {
    const fg = ctx.createLinearGradient(barX, barY, barX + barW, barY);
    fg.addColorStop(0, '#781410');
    fg.addColorStop(0.55, '#C4251C');
    fg.addColorStop(1, '#E04B34');
    fillChamfer(ctx, barX + 3, barY + 3, Math.max(12, (barW - 6) * ratio), 18, 4, fg);
  }
  if (shield > 0) {
    const sr = Math.min(1, shield / Math.max(1, maxHp * 0.2));
    fillChamfer(ctx, barX + 3, barY + 3, (barW - 6) * sr, 4.5, 2, 'rgba(182, 224, 228, 0.85)');
  }
  drawBladeIcon(ctx, 'crossed_blades', barX + 16, barY + 12, 6.5, '#EED49B');
  ctx.font = `900 11.5px ${FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = isBoss
    ? `${chapter.bossName} · ${Math.ceil(hp)}/${maxHp}${shield > 0 ? `  [盾+${Math.ceil(shield)}]` : ''}`
    : `${enemySide.name} · ${Math.ceil(hp)}/${maxHp}`;
  drawCleanText(ctx, label, cx + 6, barY + 12.5, '#F5ECD8', 'rgba(12, 5, 5, 0.95)', 1.4);

  ctx.restore();
}

// =========================================================================
// 5. Boss 预警血墨阵（凌厉朱砂杀阵，零 Emoji）
// =========================================================================
export function drawTelegraphs3(ctx, telegraphs, yMapper, t = 0) {
  if (!telegraphs || !telegraphs.length) return;
  ctx.save();
  for (const tg of telegraphs) {
    const sy = yMapper(tg.y);
    const prog = Math.max(0, Math.min(1, 1 - tg.timer / Math.max(0.01, tg.duration)));
    const rx = tg.radius;
    const ry = tg.radius * 0.58;
    const pulse = 0.65 + Math.sin(t * 18) * 0.3;

    ctx.fillStyle = `rgba(196, 37, 28, ${0.15 + prog * 0.22})`;
    ctx.beginPath();
    ctx.ellipse(tg.x, sy, rx, ry, 0, 0, TAU);
    ctx.fill();

    ctx.fillStyle = `rgba(224, 58, 40, ${0.22 + prog * 0.34})`;
    ctx.beginPath();
    ctx.ellipse(tg.x, sy, rx * prog, ry * prog, 0, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = `rgba(238, 212, 155, ${pulse})`;
    ctx.lineWidth = 2.0;
    ctx.setLineDash([8, 5]);
    ctx.beginPath();
    ctx.ellipse(tg.x, sy, rx, ry, 0, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = `900 11px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawCleanText(ctx, `破阵预警 · ${tg.skillName}`, tg.x, sy, '#F5ECD8', 'rgba(68, 8, 6, 0.96)', 1.6);
  }
  ctx.restore();
}

// =========================================================================
// 6. 战场单位：修长刀客武将 + 铁笠/斗笠江湖死士（彻底告别微笑绿圆头小兵！）
// =========================================================================
export function drawUnit3(ctx, u, x, y, t = 0) {
  if (u.isHero) {
    ctx.save();
    ellipse(ctx, x, y + 19, 17, 5.2, 'rgba(0,0,0,0.52)');
    ctx.strokeStyle = u.side === 'player' ? 'rgba(124, 196, 178, 0.78)' : 'rgba(217, 56, 41, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(x, y + 18, 16, 4.8, 0, 0, TAU);
    ctx.stroke();

    drawAnimeHeroBody(ctx, u.heroId, x, y - 5, 0.45 + (u.level - 1) * 0.032, t, {
      facing: u.side === 'player' ? 1 : -1,
      swing: u.swingAnim || 0,
      hitFlash: u.hitFlash || 0,
      star: u.level || 1,
      weaponId: u.weaponId,
    });

    if (u.burnTimer > 0) {
      ctx.fillStyle = 'rgba(224, 72, 34, 0.85)';
      ctx.fillRect(x + Math.sin(t * 14) * 7 - 2, y - 12, 4, 4);
    }
    if (u.stunTimer > 0) {
      ctx.font = `900 11px ${FONT_CALLI}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#EED49B';
      ctx.fillText('眩', x, y - 38);
    }

    // 锋利切角黑铁小血条 + 书法名牌
    const hpW = 42;
    const hpY = y - 35;
    fillChamfer(ctx, x - hpW / 2, hpY, hpW, 5, 1.5, 'rgba(8, 7, 6, 0.92)');
    const r = Math.max(0, Math.min(1, u.hp / Math.max(1, u.maxHp)));
    fillChamfer(ctx, x - hpW / 2 + 1, hpY + 1, Math.max(2, (hpW - 2) * r), 3, 1, u.side === 'player' ? '#7CC4B2' : '#D93829');
    if (u.shieldHp > 0) {
      ctx.fillStyle = '#C6DCE0';
      ctx.fillRect(x - hpW / 2 + 1, hpY + 1, (hpW - 2) * Math.min(1, u.shieldHp / u.maxHp), 1.6);
    }
    ctx.font = `900 10px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    drawCleanText(
      ctx,
      `${u.name}${u.level > 1 ? `★${u.level}` : ''}`,
      x,
      hpY - 6,
      u.side === 'player' ? '#EFE6D2' : '#F5AEA4',
      'rgba(8, 6, 6, 0.96)',
      1.5
    );
    ctx.restore();
    return;
  }

  // ===== 硬派江湖铁笠/斗笠士兵（玄黑剪影 + 飞扬围巾 + 寒铁兵刃，零卡通大脸！） =====
  const isP = u.side === 'player';
  const bob = Math.abs(Math.sin(u.walkPhase || 0)) * 2.2;
  const swing = Math.sin((u.swingAnim || 0) * Math.PI) * 0.85;
  const tier = u.level || 1;
  const rar = RARITIES[TIER_RARITY[Math.min(4, tier - 1)]];
  const scarfCol = isP ? '#4B9B8A' : '#C4251C';

  ctx.save();
  ctx.translate(x, y - bob);

  // 脚底投影与星阶地环
  ellipse(ctx, 0, 12 + bob, 10, 3.4, 'rgba(0,0,0,0.48)');
  if (tier >= 2) {
    ctx.strokeStyle = rar.color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 11 + bob, 9.5, 3.2, 0, 0, TAU);
    ctx.stroke();
  }

  // 随风翻飞的窄长披风/残巾
  ctx.fillStyle = isP ? '#1B2A28' : '#3C100E';
  ctx.beginPath();
  ctx.moveTo(-6, -3);
  ctx.lineTo(6, -3);
  ctx.lineTo(10, 11);
  ctx.lineTo(-9, 10);
  ctx.closePath();
  ctx.fill();

  // 玄黑短打战衣与扎带
  ctx.fillStyle = isP ? '#191B1A' : '#261312';
  ctx.beginPath();
  ctx.moveTo(-6.5, -4);
  ctx.lineTo(6.5, -4);
  ctx.lineTo(5.2, 9);
  ctx.lineTo(-5.2, 9);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = tier >= 3 ? '#CFA258' : 'rgba(207, 162, 88, 0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // 阵营鲜明围巾领口（青墨 vs 血朱）
  ctx.fillStyle = scarfCol;
  ctx.fillRect(-6, -4.5, 12, 3);
  ctx.beginPath();
  ctx.moveTo(-5, -3);
  ctx.lineTo(-11, 2);
  ctx.lineTo(-8, 4.5);
  ctx.lineTo(-3, -1);
  ctx.closePath();
  ctx.fill();

  // 阴影覆面的侠客窄面
  ctx.fillStyle = '#0D0B0A';
  ctx.fillRect(-3.8, -8.5, 7.6, 4.5);
  // 斗笠阴影下的一丝寒芒眼点
  ctx.fillStyle = isP ? '#CFECE4' : '#FF5A48';
  ctx.fillRect(-2.4, -6.6, 1.8, 1);
  ctx.fillRect(0.8, -6.6, 1.8, 1);

  // 标志性硬派尖顶铁笠/竹斗笠（一眼即辨刀客风格！）
  ctx.fillStyle = isP ? '#2C2822' : '#3E1614';
  ctx.beginPath();
  ctx.moveTo(-11.5, -7.2);
  ctx.lineTo(0, -14.8);
  ctx.lineTo(11.5, -7.2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = isP ? '#CFA258' : '#E0523B';
  ctx.lineWidth = 1.05;
  ctx.stroke();

  // 兵种专属寒铁兵器
  ctx.save();
  ctx.rotate(swing * (isP ? -1 : 1));
  if (u.troopId === 'shield') {
    fillChamfer(ctx, -12, -6, 7.5, 13, 2, '#3A3128');
    strokeChamfer(ctx, -12, -6, 7.5, 13, 2, '#CFA258', 1.2);
  } else if (u.troopId === 'blade') {
    // 厚背冷铁斩马刀
    ctx.fillStyle = '#DCE4E8';
    ctx.beginPath();
    ctx.moveTo(6, 2);
    ctx.lineTo(15, -11);
    ctx.lineTo(17.5, -9);
    ctx.lineTo(8.5, 3);
    ctx.closePath();
    ctx.fill();
  } else if (u.troopId === 'archer') {
    ctx.strokeStyle = '#CFA258';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(8, -2, 7.5, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#D6DEE2';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(6, 6);
    ctx.lineTo(14.5, -14);
    ctx.stroke();
    ctx.fillStyle = '#C4251C';
    ctx.fillRect(11.5, -10, 3, 3);
  }
  ctx.restore();

  if (u.hp < u.maxHp) {
    ctx.fillStyle = 'rgba(8, 7, 6, 0.9)';
    ctx.fillRect(-10, -19, 20, 3);
    ctx.fillStyle = isP ? '#7CC4B2' : '#D93829';
    ctx.fillRect(-9.5, -18.5, 19 * Math.max(0, u.hp / u.maxHp), 2);
  }
  if (u.hitFlash > 0.1) {
    ctx.globalAlpha = u.hitFlash * 0.5;
    fillChamfer(ctx, -9, -14, 18, 24, 3, '#F6EFE0');
  }
  ctx.restore();
}

// =========================================================================
// 7. 5×3 玄铁点将盘（锻铁切角棋格 + 灼金/血铁邻格共鸣焊缝）
// =========================================================================
export function drawFormationBoard3(ctx, playerSide, gridLayout, opts = {}) {
  const { x0, y0, cellW, cellH, gap = 4 } = gridLayout;
  const { hoverCell = null, selectedSource = null, draggingItem = null, t = 0 } = opts;
  const boardW = GRID_COLS * cellW + (GRID_COLS - 1) * gap + 12;
  const boardH = GRID_ROWS * cellH + (GRID_ROWS - 1) * gap + 12;

  ctx.save();
  // 玄铁锻造点将盘底座
  drawLacquerCapsule(ctx, x0 - 6, y0 - 6, boardW, boardH, {
    radius: 10,
    border: 'rgba(207, 162, 88, 0.58)',
    bgTop: 'rgba(22, 18, 15, 0.95)',
    bgBot: 'rgba(10, 9, 8, 0.98)',
  });
  drawCornerFiligree(ctx, x0 - 6, y0 - 6, boardW, boardH, 9, 'rgba(207, 162, 88, 0.55)', 5);

  const cellCenter = (r, c) => ({
    x: x0 + c * (cellW + gap) + cellW / 2,
    y: y0 + r * (cellH + gap) + cellH / 2,
  });

  // 1. 5×3 切角玄铁兵牌格
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const cell = playerSide.grid[r][c];
      const cx = x0 + c * (cellW + gap);
      const cy = y0 + r * (cellH + gap);
      const isSelected =
        selectedSource && selectedSource.kind === 'board' && selectedSource.r === r && selectedSource.c === c;
      const isHovered = hoverCell && hoverCell.r === r && hoverCell.c === c;
      const canMergeHint =
        draggingItem &&
        ((draggingItem.kind === 'hero' && cell.kind === 'hero' && cell.heroId === draggingItem.heroId) ||
          (draggingItem.kind === 'troop' && cell.kind === 'troop' && cell.troopId === draggingItem.troopId));

      if (cell.isCampfire) {
        fillChamfer(ctx, cx, cy, cellW, cellH, 6, 'rgba(54, 22, 14, 0.92)');
        strokeChamfer(ctx, cx, cy, cellW, cellH, 6, '#CFA258', 1.5);
        drawCampfire(ctx, cx + cellW / 2, cy + cellH / 2 + 2, 17, t);
        continue;
      }

      const rar = RARITIES[TIER_RARITY[Math.min(4, (cell.level || 1) - 1)]];
      const tileBg =
        cell.kind === 'hero'
          ? 'rgba(58, 20, 16, 0.94)'
          : cell.kind === 'troop'
          ? 'rgba(26, 23, 20, 0.94)'
          : 'rgba(18, 15, 13, 0.78)';
      fillChamfer(ctx, cx, cy, cellW, cellH, 6, tileBg);

      let borderCol =
        cell.kind === 'empty'
          ? 'rgba(168, 146, 112, 0.22)'
          : cell.kind === 'hero'
          ? '#CFA258'
          : cell.level >= 2
          ? rar.color
          : 'rgba(156, 142, 120, 0.48)';
      let borderW = cell.kind === 'empty' ? 1.0 : 1.6;

      if (canMergeHint) {
        borderCol = '#7CC4B2';
        borderW = 2.4 + Math.sin(t * 10) * 0.5;
      } else if (isSelected || isHovered) {
        borderCol = '#EED49B';
        borderW = 2.2;
      }
      strokeChamfer(ctx, cx + 0.5, cy + 0.5, cellW - 1, cellH - 1, 6, borderCol, borderW);

      if (cell.kind === 'empty') {
        ctx.font = `700 10px ${FONT_CALLI}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(182, 164, 134, 0.34)';
        ctx.fillText(r === 0 ? '前排' : r === 1 ? '中军' : '后阵', cx + cellW / 2, cy + cellH / 2);
        continue;
      }

      // 出兵蓄力冷铁底条
      const ratio = Math.max(0, Math.min(1, cell.spawnTimer / Math.max(0.1, cell.spawnInterval)));
      ctx.fillStyle = cell.kind === 'hero' ? '#CFA258' : '#7CC4B2';
      ctx.fillRect(cx + 5, cy + cellH - 5, (cellW - 10) * ratio, 2.6);

      if (cell.kind === 'hero') {
        const hero = HERO_MAP[cell.heroId];
        drawHeroAvatar(ctx, cell.heroId, cx + 21, cy + cellH / 2 - 2, 15);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = `900 12px ${FONT_CALLI}`;
        drawCleanText(ctx, hero ? hero.name : '武将', cx + 40, cy + cellH / 2 - 7, '#F5ECD8', 'rgba(10,6,5,0.95)', 1.2);
        ctx.font = `900 10px ${FONT_SANS}`;
        ctx.fillStyle = '#E8C684';
        ctx.fillText('★'.repeat(Math.min(5, cell.level || 1)), cx + 40, cy + cellH / 2 + 8);
      } else if (cell.kind === 'troop') {
        const spec = TROOP_MAP[cell.troopId];
        drawTroopMiniEmblem(ctx, cell.troopId, cx + 21, cy + cellH / 2 - 2, 13.5, true);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = `900 12px ${FONT_CALLI}`;
        drawCleanText(ctx, spec ? spec.name : '兵营', cx + 39, cy + cellH / 2 - 7, '#EAE0C8', 'rgba(8,7,6,0.95)', 1.2);
        ctx.font = `900 10px ${FONT_SANS}`;
        ctx.fillStyle = cell.level >= 2 ? rar.color : '#A89E8E';
        ctx.fillText(`${'★'.repeat(Math.min(5, cell.level || 1))} ×${cell.copies}`, cx + 39, cy + cellH / 2 + 8);
      }

      if (canMergeHint) {
        drawPillBadge(ctx, cx + cellW - 38, cy - 5, 40, 14, '淬升★', {
          bg: '#235A4E',
          border: '#A6E0CE',
          textColor: '#F5ECD8',
          fontSize: 8.5,
        });
      }
      if (cell.flash > 0.05) {
        ctx.save();
        ctx.globalAlpha = cell.flash * 0.36;
        fillChamfer(ctx, cx, cy, cellW, cellH, 6, '#F2DFB4');
        ctx.restore();
      }
    }
  }

  // 2. 邻格边界共鸣赤金光桥
  if (playerSide.formationLinks && playerSide.formationLinks.length > 0) {
    ctx.save();
    for (const lnk of playerSide.formationLinks) {
      const p1 = cellCenter(lnk.r1, lnk.c1);
      const p2 = cellCenter(lnk.r2, lnk.c2);
      const mx = (p1.x + p2.x) / 2;
      const my = (p1.y + p2.y) / 2;
      const horiz = lnk.r1 === lnk.r2;
      const col = lnk.color || '#CFA258';
      const pulse = 0.72 + Math.sin(t * 7 + mx * 0.05) * 0.24;

      ctx.strokeStyle = col;
      ctx.lineWidth = 3.6;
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

      ctx.fillStyle = '#F6EFE0';
      ctx.beginPath();
      ctx.moveTo(mx, my - 4);
      ctx.lineTo(mx + 4, my);
      ctx.lineTo(mx, my + 4);
      ctx.lineTo(mx - 4, my);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
}

// =========================================================================
// 8. 拖拽瞄准神通杀阵准星（血朱古铜十字锋芒）
// =========================================================================
export function drawSpellReticle3(ctx, sx, sy, radius, art, t = 0) {
  ctx.save();
  const rx = radius;
  const ry = radius * 0.62;
  ctx.fillStyle = 'rgba(196, 37, 28, 0.22)';
  ctx.beginPath();
  ctx.ellipse(sx, sy, rx, ry, 0, 0, TAU);
  ctx.fill();

  ctx.strokeStyle = '#E8C684';
  ctx.lineWidth = 2.2;
  ctx.setLineDash([10, 5]);
  ctx.beginPath();
  ctx.ellipse(sx, sy, rx, ry, 0, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);

  const pulse = 11 + Math.sin(t * 12) * 2.5;
  ctx.strokeStyle = '#F5ECD8';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(sx - pulse, sy);
  ctx.lineTo(sx + pulse, sy);
  ctx.moveTo(sx, sy - pulse);
  ctx.lineTo(sx, sy + pulse);
  ctx.stroke();

  drawPillBadge(ctx, sx - 58, sy - ry - 22, 116, 20, `松手施放 · ${art?.name || '绝学'}`, {
    bg: 'rgba(16, 13, 11, 0.96)',
    border: '#CFA258',
    textColor: '#F5ECD8',
    fontSize: 10.5,
  });
  ctx.restore();
}

// =========================================================================
// 9. 「封神天命 · 秘籍残页三选一」（硬派水墨黑铁/残宣武学秘籍，零 Emoji！）
// =========================================================================
export function drawBlessingDraftModal3(ctx, H, pending, t, addBtn, onPick) {
  if (!pending || !pending.choices) return;
  ctx.save();
  ctx.fillStyle = 'rgba(5, 4, 4, 0.88)';
  ctx.fillRect(0, 0, W, H);

  // 顶部狂草墨痕与书名标题
  const topY = Math.max(76, Math.round(H * 0.12));
  drawBrushStroke(ctx, 52, topY + 10, W - 52, topY + 4, 14, '#7E1510', 0.55);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 31px ${FONT_CALLI}`;
  strokeTextBold(ctx, '封神天命 · 三选一', W / 2 - 12, topY, '#F2E7CF', 'rgba(8, 6, 5, 0.98)', 4.5);
  drawSealStamp(ctx, W / 2 + 126, topY - 2, '命', 24);

  drawPillBadge(ctx, W / 2 - 114, topY + 26, 228, 24, `${pending.reason || '江湖奇遇'} · 择一领悟`, {
    bg: 'rgba(24, 19, 16, 0.95)',
    border: 'rgba(207, 162, 88, 0.65)',
    textColor: '#E8C684',
    fontSize: 11,
  });

  // 3 卷玄铁秘籍残页大卡
  const cardW = W - 44;
  const cardH = 128;
  const gap = 16;
  const startY = topY + 72;

  pending.choices.forEach((b, idx) => {
    const cy = startY + idx * (cardH + gap);
    const cx = 22;
    const isLeg = b.rarity === 'legendary';
    const isEpic = b.rarity === 'epic';
    const borderCol = isLeg ? '#E8C684' : isEpic ? '#E87058' : '#7CC4B2';
    const tagTextCol = isLeg ? '#F2DFB4' : isEpic ? '#FFD0C2' : '#B8E8DA';
    const bgTop = isLeg ? '#2E1E12' : isEpic ? '#2E1312' : '#16201D';
    const bgBot = isLeg ? '#130D09' : isEpic ? '#140808' : '#0B100E';
    const glyph = BLESSING_GLYPH_MAP[b.id] || (b.name ? b.name[0] : '刃');

    drawLacquerCapsule(ctx, cx, cy, cardW, cardH, {
      radius: 10,
      border: borderCol,
      bgTop,
      bgBot,
    });
    drawCornerFiligree(ctx, cx, cy, cardW, cardH, 9, borderCol, 6);
    drawInkSplatter(ctx, cx + 52, cy + cardH / 2, 34, isLeg ? 'rgba(207, 162, 88, 0.2)' : 'rgba(196, 37, 28, 0.22)', idx + 3);

    // 左侧八角玄铁篆字秘籍印章（告别 Emoji 图标！）
    const ix = cx + 52;
    const iy = cy + cardH / 2;
    drawLacquerMedallion(ctx, ix, iy, 30, {
      border: borderCol,
      bgTop: isLeg ? '#422916' : isEpic ? '#3D1412' : '#1C2E2A',
      bgBot: '#0C0A09',
    });
    ctx.font = `900 30px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    strokeTextBold(ctx, glyph, ix, iy + 1, '#F5ECD8', 'rgba(8, 6, 5, 0.95)', 2.4);

    // 右侧秘籍名、朱砂品阶方印、流派标签与招式详述
    ctx.textAlign = 'left';
    ctx.font = `900 20px ${FONT_CALLI}`;
    drawCleanText(ctx, b.name, cx + 96, cy + 34, '#F5ECD8', 'rgba(6, 5, 4, 0.96)', 1.4);

    const rarName = isLeg ? '传说' : isEpic ? '史诗' : '稀有';
    drawSealStamp(ctx, cx + cardW - 34, cy + 31, rarName, 30);

    drawPillBadge(ctx, cx + 96, cy + 54, 74, 18, b.tag || '秘传刀意', {
      bg: 'rgba(12, 10, 9, 0.92)',
      border: borderCol,
      textColor: tagTextCol,
      fontSize: 9.5,
    });

    // 智能中文避头标点换行（绝不在行首出现孤立逗号/句号！）
    ctx.font = `700 12.5px ${FONT_SANS}`;
    ctx.fillStyle = '#E4D8C0';
    let cutIdx = 19;
    if (b.desc.length > cutIdx && '，。、；！：,.!'.includes(b.desc[cutIdx])) {
      cutIdx += 1;
    }
    const line1 = b.desc.slice(0, cutIdx);
    const line2 = b.desc.slice(cutIdx);
    ctx.fillText(line1, cx + 96, cy + 88);
    if (line2) ctx.fillText(line2, cx + 96, cy + 107);

    addBtn(cx, cy, cardW, cardH, `天命:${b.id}`, () => onPick(b.id));
  });

  ctx.restore();
}
