// 封神小将 3.0 · 封神无双 全新现代大厅、福利聚合中心与低摩擦战术战斗界面渲染器
import {
  W,
  HEROES,
  HERO_MAP,
  TROOP_MAP,
  WEAPON_MAP,
  DIVINE_ART_MAP,
  RARITIES,
  TIER_RARITY,
  ENTRY_STAMINA_COST,
  MAX_STAMINA,
  getTroopTierByCopies,
} from './config.js';
import { getRankByStars, getWinRate } from './meta.js';
import {
  isVipActive,
  computeCombatPower,
  getFreeAdGachaLeft,
  getIdleTreasuryStatus,
  getHomeBadges,
} from './monetization.js';
import { CAMPAIGN_CHAPTERS, getChapterByIndex } from './campaigns.js';
import {
  FONT_SANS,
  FONT_CALLI,
  fillRR,
  strokeRR,
  circle,
  drawStar,
  strokeTextBold,
  drawCleanText,
  drawCornerFiligree,
  drawLacquerCapsule,
  drawLacquerMedallion,
  drawPillBadge,
  drawSealStamp,
  drawCoinIcon,
  drawJadeIcon,
  drawChestIcon,
  drawRedDot,
  drawLobbyIcon,
  drawTroopMiniEmblem,
  drawPeachIcon,
  drawStaminaIcon,
  drawGearIcon,
  drawCloudScrollButton,
  drawHeroAvatar,
  drawWeaponArt,
  drawDivineArtIcon,
  drawLootTag,
  drawBaseHpBar,
  drawBattleEffect,
  drawScrollModal,
  drawWoodenButton,
} from './draw.js';
import {
  drawAnimeHeroBody,
  drawLobbyBg3,
  drawBattleArena3,
  drawBossCitadel3,
  drawTelegraphs3,
  drawUnit3,
  drawFormationBoard3,
  drawSpellReticle3,
  drawBlessingDraftModal3,
} from './art3.js';

const TAU = Math.PI * 2;

// =========================================================================
// 1. 现代清爽 · 主角聚焦型 3.0 首页大厅（彻底告别 8 枚侧边广告图标！）
// =========================================================================
export function renderHome3(game, ctx) {
  const H = game.H;
  const save = game.save;
  const badges = getHomeBadges(save);
  const vip = isVipActive(save);
  const power = computeCombatPower(save);
  const rank = getRankByStars(save.stars);
  const winRate = getWinRate(save);
  const welfareHasDot = Boolean(badges.signin || badges.quest || badges.idle || badges.firstCharge || badges.vipDaily);

  drawLobbyBg3(ctx, H, game.time);

  // ===== 顶栏：头像 + 金币 + 仙玉 + 体力 + 设置 =====
  drawLacquerCapsule(ctx, 12, 14, 44, 44, {
    radius: 13,
    border: save.goldFrame || vip ? '#FFE066' : '#E5B44C',
    bgTop: '#24384C',
    bgBot: '#0F1B28',
  });
  const showHeroId = save.showcaseHeroId || 'nezha';
  drawHeroAvatar(ctx, showHeroId, 34, 36, 17);
  if (vip) {
    drawPillBadge(ctx, 14, 51, 40, 14, 'VIP', {
      bg: '#F5C445',
      border: '#FFF7CC',
      textColor: '#3A1C04',
      fontSize: 9,
    });
  }

  // 金币胶囊
  drawLacquerCapsule(ctx, 62, 19, 92, 32, { border: 'rgba(245, 200, 96, 0.65)' });
  drawCoinIcon(ctx, 77, 35, 10);
  ctx.fillStyle = '#FFF5D0';
  ctx.font = `800 13.5px ${FONT_SANS}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(save.coins), 92, 35.5);

  // 仙玉胶囊
  drawLacquerCapsule(ctx, 160, 19, 106, 32, { border: 'rgba(76, 232, 224, 0.68)' });
  drawJadeIcon(ctx, 175, 35, 10);
  ctx.fillStyle = '#D8FFFF';
  ctx.font = `800 13.5px ${FONT_SANS}`;
  ctx.fillText(String(save.jade || 0), 190, 35.5);
  circle(ctx, 251, 35, 9.5, '#1AA8B8');
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 13px ${FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText('+', 251, 35.5);
  game._addBtn(160, 15, 106, 40, '仙玉充值', () => {
    game.overlay = 'mall';
  });

  // 体力胶囊
  drawLacquerCapsule(ctx, 272, 19, 114, 32, { border: 'rgba(94, 227, 159, 0.58)' });
  drawStaminaIcon(ctx, 287, 35, 9.5);
  ctx.fillStyle = '#E6FFF0';
  ctx.font = `800 13px ${FONT_SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText(`${save.stamina}/${MAX_STAMINA}`, 301, 35.5);
  circle(ctx, 371, 35, 9.5, '#1E9E62');
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 13px ${FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText('+', 371, 35.5);
  game._addBtn(352, 14, 38, 42, '补充体力', () => {
    if (save.stamina >= MAX_STAMINA) {
      game.showToast('体力已满（30/30），快去出征吧！');
      return;
    }
    game.runRewardedAd('stamina_refill', () => {
      save.stamina = Math.min(MAX_STAMINA, save.stamina + 15);
      game.persist();
      game._playSfx('coin');
      game.showToast(`灵葫充能！体力恢复至 ${save.stamina}/${MAX_STAMINA}`);
    });
  });

  // 右上设置按钮
  drawLacquerMedallion(ctx, 444, 35, 18.5, { border: 'rgba(245, 200, 96, 0.78)' });
  drawGearIcon(ctx, 444, 35, 12.5);
  game._addBtn(422, 13, 46, 46, '设置', () => {
    game.overlay = 'settings';
  });

  // ===== 顶中大气主标题 + 精简战力段位双联胶囊 =====
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 34px ${FONT_CALLI}`;
  const titleG = ctx.createLinearGradient(0, 74, 0, 112);
  titleG.addColorStop(0, '#FFFDF0');
  titleG.addColorStop(0.55, '#F8CC52');
  titleG.addColorStop(1, '#CC7414');
  strokeTextBold(ctx, '封神小将', W / 2 - 22, 94, titleG, 'rgba(10, 16, 28, 0.95)', 5);
  drawPillBadge(ctx, W / 2 + 52, 81, 46, 24, '无双', {
    bg: '#B8261E',
    border: '#FFE08A',
    textColor: '#FFF8DF',
    fontSize: 12.5,
  });
  ctx.restore();

  // 段位 + 战力合一清爽横条（点击可直达排行榜）
  const statW = 286;
  drawLacquerCapsule(ctx, W / 2 - statW / 2, 124, statW, 30, {
    radius: 15,
    border: 'rgba(245, 204, 96, 0.72)',
    bgTop: 'rgba(24, 40, 56, 0.9)',
    bgBot: 'rgba(11, 20, 32, 0.94)',
  });
  ctx.font = `900 12.5px ${FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFE88A';
  ctx.fillText(`🏆 ${rank.name} ★${save.stars}   ·   ⚡ 总战力 ${power.toLocaleString()}`, W / 2, 139.5);
  game._addBtn(W / 2 - statW / 2, 120, statW, 36, '排行榜', () => {
    game.overlay = 'leaderboard';
  });

  // ===== 全屏中央视觉焦点：3.0 精绘国漫全身封神大将 + 莲台玉盘（重心黄金比例铺满中场） =====
  const heroObj = HERO_MAP[showHeroId] || HEROES[0];
  const eqWid = (save.heroLoadout && save.heroLoadout[heroObj.id]) || heroObj.signatureWeapon;
  const eqWeapon = WEAPON_MAP[eqWid] || WEAPON_MAP.huojianqiang;
  const eqLv = (save.weapons[eqWid] && save.weapons[eqWid].level) || 1;
  const stageY = Math.round(H * 0.445);

  drawAnimeHeroBody(ctx, heroObj.id, W / 2, stageY, 1.72, game.time, {
    weaponId: eqWid,
    showPedestal: true,
    flourish: game.heroFlourish,
    star: Math.min(5, eqLv),
  });

  // 点击神将触发互动台词与金光特效
  game._addBtn(W / 2 - 86, stageY - 90, 172, 165, '互动神将', () => {
    game.heroFlourish = 1;
    game.heroSpeech = heroObj.quote;
    game.heroSpeechTimer = 2.6;
    game._playSfx('weaponProc');
    game.spawnInkBurst(W / 2, stageY - 12, heroObj.accent || '#FFE066', 16);
  });

  if (game.heroSpeech) {
    const bw = Math.min(250, Math.max(150, game.heroSpeech.length * 14 + 36));
    drawLacquerCapsule(ctx, W / 2 - bw / 2, stageY - 116, bw, 30, {
      radius: 15,
      border: '#FFE066',
      bgTop: 'rgba(26, 40, 56, 0.95)',
      bgBot: 'rgba(12, 22, 34, 0.97)',
    });
    ctx.font = `800 12px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFF6CE';
    ctx.fillText(`「${game.heroSpeech}」`, W / 2, stageY - 100.5);
  }

  // 左右切换武将鎏金箭头
  for (const dir of [-1, 1]) {
    const ax = W / 2 + dir * 148;
    const ay = stageY + 10;
    drawLacquerMedallion(ctx, ax, ay, 17, { border: 'rgba(245, 200, 96, 0.68)' });
    ctx.fillStyle = '#FFF0B8';
    ctx.font = `900 14px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(dir < 0 ? '◀' : '▶', ax, ay + 0.5);
    game._addBtn(ax - 22, ay - 22, 44, 44, dir < 0 ? '上一神将' : '下一神将', () => {
      const idx = HEROES.findIndex((h) => h.id === heroObj.id);
      const next = HEROES[(idx + dir + HEROES.length) % HEROES.length];
      save.showcaseHeroId = next.id;
      game.heroFlourish = 0.8;
      game.heroSpeech = `${next.name}听令！`;
      game.heroSpeechTimer = 1.9;
      game.persist();
    });
  }

  // 武将专属奥义铭牌（紧贴莲台前缘，均衡衔接下方模式选卡）
  const plateY = stageY + 122;
  drawLacquerCapsule(ctx, W / 2 - 154, plateY, 308, 34, {
    radius: 17,
    border: 'rgba(245, 200, 96, 0.82)',
    bgTop: 'rgba(22, 34, 48, 0.94)',
    bgBot: 'rgba(10, 18, 28, 0.96)',
  });
  ctx.font = `900 13px ${FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFF4C4';
  ctx.fillText(`${heroObj.name} · ${eqWeapon.name}Lv.${eqLv} · 奥义【${heroObj.ultName}】`, W / 2, plateY + 17.5);

  // 玩法特色微标胶囊（清晰点明 3.0 爽点：肉鸽三选一 · 羁绊共鸣 · 主动奥义）
  const featY = plateY + 42;
  drawPillBadge(ctx, W / 2 - 148, featY, 92, 22, '✦ 天命三选一', {
    bg: 'rgba(46, 26, 68, 0.88)',
    border: 'rgba(216, 162, 255, 0.65)',
    textColor: '#F4E0FF',
    fontSize: 10,
  });
  drawPillBadge(ctx, W / 2 - 46, featY, 92, 22, '🔗 羁绊共鸣', {
    bg: 'rgba(20, 56, 54, 0.88)',
    border: 'rgba(92, 238, 192, 0.65)',
    textColor: '#D0FFF0',
    fontSize: 10,
  });
  drawPillBadge(ctx, W / 2 + 56, featY, 92, 22, '🔥 主动奥义', {
    bg: 'rgba(72, 28, 18, 0.88)',
    border: 'rgba(255, 196, 92, 0.65)',
    textColor: '#FFF0C4',
    fontSize: 10,
  });

  // ===== 双模式精选卡片（封神闯关 Boss 战 vs 1v1 演武排位） =====
  const modeY = H - 294;
  const modeH = 92;
  const modeW = 218;
  const isCamp = save.gameMode !== 'arena';
  const ch = getChapterByIndex(save.campaignChapter || 0);
  const clearedSet = new Set(save.clearedChapters || []);
  const isCleared = clearedSet.has(ch.id);

  // 左卡：封神闯关（Boss 章节 + 左右翻章）
  drawLacquerCapsule(ctx, 16, modeY, modeW, modeH, {
    radius: 15,
    border: isCamp ? '#FFE066' : 'rgba(128, 178, 198, 0.42)',
    bgTop: isCamp ? 'rgba(84, 34, 22, 0.95)' : 'rgba(20, 34, 48, 0.88)',
    bgBot: isCamp ? 'rgba(34, 14, 14, 0.97)' : 'rgba(10, 18, 28, 0.94)',
  });
  if (isCamp) drawCornerFiligree(ctx, 16, modeY, modeW, modeH, 7, '#FFE066', 6);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `900 16px ${FONT_CALLI}`;
  drawCleanText(ctx, '⚔️ 封神闯关', 28, modeY + 23, '#FFF5C4', 'rgba(18,8,6,0.9)', 1.2);
  drawPillBadge(ctx, 144, modeY + 13, 80, 20, isCleared ? '✓ 已通关' : `${ch.chapterLabel}Boss`, {
    bg: isCleared ? '#1A8A5E' : '#C93224',
    border: '#FFE08A',
    textColor: '#FFFFFF',
    fontSize: 9.5,
  });
  ctx.font = `800 12px ${FONT_SANS}`;
  ctx.fillStyle = '#FFE896';
  ctx.fillText(`${ch.location} · ${ch.bossName}`, 28, modeY + 50);
  ctx.font = `700 10.5px ${FONT_SANS}`;
  ctx.fillStyle = '#C8DCE8';
  ctx.fillText(`首通赠 ${WEAPON_MAP[ch.firstClearWeapon]?.name || '神兵'} +${ch.rewardJade}玉`, 28, modeY + 72);

  // 点击主区域选中闯关模式
  game._addBtn(16, modeY, modeW - 56, modeH, '选择闯关模式', () => {
    save.gameMode = 'campaign';
    game.persist();
  });
  // 右下微按钮：切换章节 (◀ / ▶)
  for (const [idx, dir] of [
    [0, -1],
    [1, 1],
  ]) {
    const bx = 180 + idx * 26;
    const by = modeY + 56;
    fillRR(ctx, bx, by, 22, 24, 6, 'rgba(14, 24, 36, 0.92)');
    strokeRR(ctx, bx, by, 22, 24, 6, 'rgba(245, 200, 96, 0.72)', 1.1);
    ctx.font = `900 11px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFE896';
    ctx.fillText(dir < 0 ? '◀' : '▶', bx + 11, by + 12.5);
    game._addBtn(bx - 2, by - 4, 26, 32, dir < 0 ? '上一章' : '下一章', () => {
      save.gameMode = 'campaign';
      save.campaignChapter = (Number(save.campaignChapter || 0) + dir + CAMPAIGN_CHAPTERS.length) % CAMPAIGN_CHAPTERS.length;
      game.persist();
    });
  }

  // 右卡：1v1 演武排位
  drawLacquerCapsule(ctx, 246, modeY, modeW, modeH, {
    radius: 15,
    border: !isCamp ? '#5CEEC0' : 'rgba(128, 178, 198, 0.42)',
    bgTop: !isCamp ? 'rgba(20, 62, 68, 0.95)' : 'rgba(20, 34, 48, 0.88)',
    bgBot: !isCamp ? 'rgba(10, 28, 34, 0.97)' : 'rgba(10, 18, 28, 0.94)',
  });
  if (!isCamp) drawCornerFiligree(ctx, 246, modeY, modeW, modeH, 7, '#5CEEC0', 6);
  ctx.textAlign = 'left';
  ctx.font = `900 16px ${FONT_CALLI}`;
  drawCleanText(ctx, '🏆 演武排位', 258, modeY + 23, '#E8FFF6', 'rgba(8,18,22,0.9)', 1.2);
  drawPillBadge(ctx, 384, modeY + 13, 70, 20, '1v1竞技', {
    bg: '#1E7A8C',
    border: '#7CE8FF',
    textColor: '#FFFFFF',
    fontSize: 9.5,
  });
  ctx.font = `800 12px ${FONT_SANS}`;
  ctx.fillStyle = '#8CFFD8';
  ctx.fillText(`${rank.name} · ★${save.stars}`, 258, modeY + 50);
  ctx.font = `700 10.5px ${FONT_SANS}`;
  ctx.fillStyle = '#C8DCE8';
  ctx.fillText(`当前胜率 ${winRate}% · 冲刺封神榜`, 258, modeY + 72);
  game._addBtn(246, modeY, modeW, modeH, '选择排位模式', () => {
    save.gameMode = 'arena';
    game.persist();
  });

  // ===== 炽金主 CTA：「开始游戏」（闯关直入 Boss 激战，排位进入演武对决） =====
  const ctaY = H - 180;
  const btnW = 256;
  const btnH = 58;
  const btnX = Math.round(W / 2 - btnW / 2);
  const ctaText = isCamp ? `挑战 · ${ch.bossName}` : '开始演武对决';
  drawCloudScrollButton(ctx, btnX, ctaY, btnW, btnH, ctaText, {
    bgTop: isCamp ? '#F5A623' : '#26B89A',
    bgMid: isCamp ? '#D44816' : '#187E78',
    bgBot: isCamp ? '#8A1A10' : '#0E484C',
    fontSize: 24,
    sheenTime: game.time,
  });
  game._addBtn(btnX - 10, ctaY, btnW + 20, btnH, '开始游戏', () => game.startMatchmaking());

  // 体力微章紧嵌主按钮下沿
  const costW = 94;
  const costY = ctaY + btnH - 4;
  drawLacquerCapsule(ctx, W / 2 - costW / 2, costY, costW, 22, {
    border: '#FFE07A',
    bgTop: '#162836',
    bgBot: '#0C1722',
  });
  drawStaminaIcon(ctx, W / 2 - 20, costY + 11, 7.8);
  ctx.font = `800 12px ${FONT_SANS}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#E6FFF0';
  ctx.fillText(`消耗 x${ENTRY_STAMINA_COST}`, W / 2 - 8, costY + 11.5);

  // ===== 底部极简 4 栏现代导航坞（福利中心 / 神通商店 / 封神宝匣 / 武器背包） =====
  const navY = H - 80;
  const navH = 66;
  const navW = 106;
  const navGap = 8;
  const navX0 = 16;

  const tabs = [
    {
      title: '福利中心',
      sub: '签到/任务',
      btn: '福利中心',
      dot: welfareHasDot,
      drawIcon: (ix, iy) => drawLobbyIcon(ctx, 'signin', ix, iy, 13.5, game.time),
      cb: () => (game.overlay = 'welfare'),
    },
    {
      title: '神通商店',
      sub: '主被动法术',
      btn: '神通商店',
      dot: false,
      drawIcon: (ix, iy) => drawDivineArtIcon(ctx, DIVINE_ART_MAP.fengshenzhujian, ix, iy, 13.5),
      cb: () => game.openShop(false),
    },
    {
      title: '封神宝匣',
      sub: getFreeAdGachaLeft(save) > 0 ? '免费抽神兵' : '十连必史诗',
      btn: '封神宝匣',
      dot: badges.gacha,
      accent: true,
      drawIcon: (ix, iy) => drawChestIcon(ctx, ix, iy + 1, 11.5),
      cb: () => (game.overlay = 'gacha'),
    },
    {
      title: '武器背包',
      sub: '12将神兵',
      btn: '武器背包',
      dot: badges.warehouse,
      drawIcon: (ix, iy) => drawWeaponArt(ctx, 'huojianqiang', ix, iy, 28),
      cb: () => game.openWarehouse(),
    },
  ];

  tabs.forEach((tb, idx) => {
    const x = navX0 + idx * (navW + navGap);
    drawLacquerCapsule(ctx, x, navY, navW, navH, {
      radius: 14,
      border: tb.accent ? '#FFE066' : 'rgba(229, 180, 76, 0.58)',
      bgTop: tb.accent ? 'rgba(72, 34, 20, 0.94)' : 'rgba(22, 36, 50, 0.92)',
      bgBot: tb.accent ? 'rgba(30, 14, 12, 0.96)' : 'rgba(11, 19, 30, 0.96)',
    });
    tb.drawIcon(x + navW / 2, navY + 22);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 12.5px ${FONT_SANS}`;
    drawCleanText(ctx, tb.title, x + navW / 2, navY + 44, '#FFF5D0', 'rgba(8, 12, 18, 0.85)', 1);
    ctx.font = `700 9.5px ${FONT_SANS}`;
    ctx.fillStyle = tb.accent ? '#FFE07A' : '#8EB4C4';
    ctx.fillText(tb.sub, x + navW / 2, navY + 57);
    if (tb.dot) drawRedDot(ctx, x + navW - 10, navY + 10, game.time);
    game._addBtn(x, navY, navW, navH, tb.btn, tb.cb);
  });
}

// =========================================================================
// 2. 聚合型「福利中心」弹层（收纳签到/任务战令/聚宝盆/仙玉特惠/分享，让首页极度清爽！）
// =========================================================================
export function renderWelfareModal3(game, ctx) {
  const H = game.H;
  const save = game.save;
  const badges = getHomeBadges(save);
  const idleSt = getIdleTreasuryStatus(save);
  const mx = 22;
  const mw = W - 44;
  const mh = 430;
  const my = Math.round((H - mh) / 2);

  drawScrollModal(ctx, mx, my, mw, mh, '封神福利中心');

  const items = [
    {
      icon: 'signin',
      title: '七日登仙豪礼',
      desc: '累计签到免费领传说火尖枪与海量仙玉',
      btn: '七日签到',
      dot: badges.signin,
      cb: () => (game.overlay = 'signin'),
    },
    {
      icon: 'quest',
      title: '封神令 · 每日历练',
      desc: '完成对局合体任务，解锁封神战令千玉奖励',
      btn: '每日历练',
      dot: badges.quest,
      cb: () => (game.overlay = 'quest'),
    },
    {
      icon: 'idle',
      title: `聚宝盆挂机收益${idleSt.coins > 0 ? ` (+${idleSt.coins}金)` : ''}`,
      desc: '离线自动聚财，随时一键领取金币与神兵碎片',
      btn: '聚宝盆',
      dot: badges.idle,
      cb: () => (game.overlay = 'idle'),
    },
    {
      icon: 'mall',
      title: save.firstCharged ? '仙玉特惠商城' : '首充 ¥6 传说豪礼',
      desc: save.firstCharged ? '免广月卡与高返利仙玉礼盒' : '立得火尖枪Lv.3 + 300仙玉 + 鎏金龙框',
      btn: '特惠商城入口',
      dot: badges.firstCharge || badges.vipDaily,
      cb: () => (game.overlay = save.firstCharged ? 'mall' : 'firstCharge'),
    },
    {
      icon: 'share',
      title: '广邀道友 · 分享领玉',
      desc: '一键分享给微信好友，立即获赠 40 仙玉',
      btn: '分享有礼',
      dot: false,
      cb: () => {
        game.overlay = null;
        game.shareForReward();
      },
    },
  ];

  items.forEach((it, idx) => {
    const ry = my + 38 + idx * 66;
    const rx = mx + 16;
    const rw = mw - 32;
    drawLacquerCapsule(ctx, rx, ry, rw, 56, {
      radius: 13,
      border: it.dot ? '#FFE066' : 'rgba(186, 152, 92, 0.55)',
      bgTop: '#203244',
      bgBot: '#111C28',
    });
    drawLobbyIcon(ctx, it.icon, rx + 28, ry + 28, 16, game.time);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `900 14.5px ${FONT_SANS}`;
    ctx.fillStyle = '#FFF5D0';
    ctx.fillText(it.title, rx + 54, ry + 20);
    ctx.font = `700 10.5px ${FONT_SANS}`;
    ctx.fillStyle = '#9BC2D4';
    ctx.fillText(it.desc, rx + 54, ry + 39);
    drawPillBadge(ctx, rx + rw - 66, ry + 16, 56, 24, '前往 ›', {
      bg: it.dot ? '#D4421E' : '#1E5E72',
      border: '#FFE08A',
      textColor: '#FFFFFF',
      fontSize: 11,
    });
    if (it.dot) drawRedDot(ctx, rx + rw - 10, ry + 12, game.time);
    game._addBtn(rx, ry, rw, 56, it.btn, it.cb);
  });

  drawWoodenButton(ctx, W / 2 - 74, my + mh - 50, 148, 38, '关闭', {
    bgTop: '#33485C',
    bgBot: '#1A2734',
    border: '#E5B44C',
    textColor: '#FFF5D0',
    fontSize: 16,
  });
  game._addBtn(W / 2 - 74, my + mh - 50, 148, 38, '关闭福利', () => {
    game.overlay = null;
  });
}

// =========================================================================
// 3. 3.0 现代实景战斗界面（双桥灵坛 + Boss 王座 + 羁绊条 + 武将奥义 + 5×3 共鸣阵地）
// =========================================================================
export function renderPlaying3(game, ctx) {
  const H = game.H;
  const b = game.battle;
  if (!b) return;
  const metrics = game._getDynamicArenaMetrics();
  const yMap = (ay) => game.arenaToScreenY(ay);

  // 1. 实景双桥·中央封神灵坛战场底图
  drawBattleArena3(ctx, H, game.time, metrics, b);

  // 2. 顶部 Boss / 敌方主营王座与精简控制条
  drawBossCitadel3(ctx, W / 2, metrics.enemyCitadelY, b.chapter, b.sides.enemy, game.time);

  // 左上：计时/天劫狂暴微章 + 设置 + 免费 1×/2× 战斗加速
  const mins = Math.floor(b.timeLeft / 60);
  const secs = Math.floor(b.timeLeft % 60);
  const timeStr = b.overdrive ? '🔥狂暴' : `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  drawLacquerCapsule(ctx, 8, 12, 68, 24, {
    radius: 12,
    border: b.overdrive ? '#FF7A48' : 'rgba(245, 200, 96, 0.72)',
    bgTop: b.overdrive ? '#7A1A14' : '#1A2C3C',
    bgBot: b.overdrive ? '#3E0A0C' : '#0E1924',
  });
  ctx.font = `900 12px ${FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = b.overdrive ? '#FFE87A' : '#FFF2B2';
  ctx.fillText(timeStr, 42, 24.5);

  drawLacquerMedallion(ctx, 24, 58, 14.5, { border: 'rgba(229, 180, 76, 0.72)' });
  drawGearIcon(ctx, 24, 58, 10);
  game._addBtn(6, 40, 36, 36, '设置', () => {
    game.overlay = 'settings';
  });

  // 免费 1× / 2× 战速切换按钮（告别广告锁速！）
  const isFast = game.battleSpeed >= 2;
  drawLacquerCapsule(ctx, 44, 45, 44, 26, {
    radius: 13,
    border: isFast ? '#FFE066' : 'rgba(92, 232, 212, 0.65)',
    bgTop: isFast ? '#884810' : '#1A2D3C',
    bgBot: isFast ? '#482006' : '#0E1A24',
  });
  ctx.font = `900 11px ${FONT_SANS}`;
  ctx.fillStyle = isFast ? '#FFF2A8' : '#C8F8FF';
  ctx.fillText(isFast ? '2×' : '1×', 66, 58.5);
  game._addBtn(42, 42, 48, 32, '战斗加速', () => {
    game.battleSpeed = game.battleSpeed >= 2 ? 1 : 2;
    game.showToast(`已切换为 ${game.battleSpeed}× 疾速交锋`);
  });

  // 右上：自动奥义开关 + 连斩飞徽
  drawLacquerCapsule(ctx, W - 82, 12, 74, 24, {
    radius: 12,
    border: b.autoUlt ? '#5CEEC0' : 'rgba(180, 198, 212, 0.5)',
    bgTop: b.autoUlt ? '#165246' : '#1A2C3C',
    bgBot: b.autoUlt ? '#0C2D28' : '#0E1924',
  });
  ctx.font = `800 10.5px ${FONT_SANS}`;
  ctx.fillStyle = b.autoUlt ? '#8CFFD8' : '#C4D6E0';
  ctx.fillText(b.autoUlt ? '奥义:自动' : '奥义:手动', W - 45, 24.5);
  game._addBtn(W - 84, 10, 78, 28, '自动奥义', () => {
    b.autoUlt = !b.autoUlt;
    game.save.autoUlt = b.autoUlt;
    game.persist();
    game.showToast(b.autoUlt ? '已开启【自动释放封神奥义】' : '已切换为【手动点放奥义大招】');
  });

  if (b.comboCount >= 2) {
    drawLacquerCapsule(ctx, W - 88, 44, 80, 24, {
      radius: 12,
      border: '#FF8A4C',
      bgTop: 'rgba(138, 34, 16, 0.92)',
      bgBot: 'rgba(64, 14, 10, 0.94)',
    });
    ctx.font = `900 11.5px ${FONT_CALLI}`;
    ctx.fillStyle = '#FFE87A';
    ctx.fillText(`🔥 连斩×${b.comboCount}`, W - 48, 56.5);
  }

  // 残血绝境救援提示（仅 <=35% 血量时弹出，不占日常空间）
  if (b.crisisRescueAvailable && !b.crisisRescueUsed) {
    const rx = W - 118;
    const ry = 74;
    drawLacquerCapsule(ctx, rx, ry, 110, 28, {
      radius: 11,
      border: '#FFE066',
      bgTop: '#C92C22',
      bgBot: '#7A1412',
    });
    ctx.font = `900 11px ${FONT_SANS}`;
    ctx.fillStyle = '#FFF7D0';
    ctx.fillText('⚡绝境天兵救驾', rx + 55, ry + 14.5);
    game._addBtn(rx, ry, 110, 30, '绝境天兵', () => {
      game.runRewardedAd('battle_rescue', () => {
        const r = b.triggerCrisisRescue();
        if (r.ok) game.showToast(`天兵降临！主营回血 +${r.healAmt}，哪吒助阵！`, '#FFE88A');
      });
    });
  }

  // 3. 地面烧灼/冰霜区域 + Boss 红圈预警
  game.vfx.renderGroundZones(ctx, yMap);
  drawTelegraphs3(ctx, b.telegraphs, yMap, game.time);

  // 4. 战场单位（按纵深 y 排序，使用全新 3.0 角色立绘！）
  const sortedUnits = [...b.units].sort((u1, u2) => u1.y - u2.y);
  for (const u of sortedUnits) {
    drawUnit3(ctx, u, u.x, yMap(u.y), game.time);
  }

  // 5. 飞行流光弹道
  for (const p of b.projectiles) {
    const sy = yMap(p.y);
    const ang = Math.atan2(p.ty - p.y, p.tx - p.x);
    ctx.save();
    ctx.translate(p.x, sy);
    ctx.rotate(ang);
    ctx.globalCompositeOperation = 'lighter';
    if (p.fromHero || p.isFrost) {
      circle(ctx, 0, 0, 6.2, p.color || '#FFE066');
      circle(ctx, -7, 0, 3.8, 'rgba(255, 250, 200, 0.72)');
      circle(ctx, -13, 0, 2.2, 'rgba(255, 220, 120, 0.35)');
    } else {
      ctx.strokeStyle = p.color || '#7CE8FF';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-11, 0);
      ctx.lineTo(7, 0);
      ctx.stroke();
      circle(ctx, 7, 0, 2.8, '#FFF9D6');
    }
    ctx.restore();
  }

  // 6. 战场特效 + AAA 加色光效（刀光、闪电、冲击波、粒子）
  for (const ef of b.effects) {
    drawBattleEffect(ctx, ef, yMap, game.time);
  }
  game.vfx.renderWorldVfx(ctx);

  // 7. 实时战利品掉落与弹跳缩放暴击伤害飘字
  for (const ld of b.lootDrops) {
    drawLootTag(ctx, ld, ld.x, yMap(ld.y));
  }
  for (const d of b.damageNums) {
    const sy = yMap(d.y);
    const prog = 1 - d.timer / Math.max(0.01, d.duration);
    const popScale = d.crit ? (prog < 0.2 ? 0.9 + prog * 3.0 : Math.max(1.0, 1.5 - (prog - 0.2) * 0.7)) : 1;
    const alpha = Math.max(0.15, Math.min(1, d.timer / 0.24));
    ctx.save();
    ctx.translate(d.x, sy);
    ctx.scale(popScale, popScale);
    ctx.globalAlpha = alpha;
    ctx.font = `900 ${d.crit ? 15 : 11}px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    strokeTextBold(
      ctx,
      d.crit ? `⚡${d.val}` : String(d.val),
      0,
      0,
      d.crit ? '#FFE866' : '#FFFFFF',
      d.side === 'player' ? 'rgba(38, 16, 4, 0.94)' : 'rgba(72, 10, 14, 0.94)',
      2.6
    );
    ctx.restore();
  }

  // 8. 玩家血条 + 武将主动「奥义大招」发光头像按钮条
  const p = b.sides.player;
  const hpY = metrics.playerHpY;
  drawBaseHpBar(ctx, 16, hpY + 3, 174, 19, p.hp, p.maxHp, true);

  // 展示最多 3 位已上阵最高星武将的【奥义大招】徽章（怒气满 100% 鎏金脉动，轻点瞬间放全屏大招！）
  const ultSlots = Object.values(p.heroUlts || {})
    .sort((a, z) => (z.ready ? 1 : 0) - (a.ready ? 1 : 0) || z.level - a.level || z.rage - a.rage)
    .slice(0, 3);
  ultSlots.forEach((slot, idx) => {
    const hero = HERO_MAP[slot.heroId];
    if (!hero) return;
    const ux = 212 + idx * 88;
    const uy = hpY + 12;
    const ready = slot.ready && p.ultGlobalCd <= 0;
    const pulse = ready ? 0.8 + Math.sin(game.time * 10) * 0.2 : 1;

    drawLacquerCapsule(ctx, ux - 16, hpY - 2, 82, 28, {
      radius: 14,
      border: ready ? `rgba(255, 228, 96, ${pulse})` : 'rgba(130, 172, 196, 0.45)',
      bgTop: ready ? '#7A2816' : '#182838',
      bgBot: ready ? '#3C100C' : '#0E1824',
    });
    drawHeroAvatar(ctx, slot.heroId, ux, uy, 12.5);

    // 圆形怒气进度环
    const pct = Math.max(0, Math.min(1, slot.rage / 100));
    ctx.strokeStyle = ready ? '#FFE866' : '#5CEEC0';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(ux, uy, 13.5, -Math.PI / 2, -Math.PI / 2 + TAU * pct);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `900 10px ${FONT_SANS}`;
    ctx.fillStyle = ready ? '#FFF29C' : '#B8D4E4';
    ctx.fillText(ready ? '🔥奥义!' : `${Math.floor(slot.rage)}%`, ux + 17, uy + 0.5);

    game._addBtn(ux - 18, hpY - 4, 86, 32, `奥义:${hero.name}`, () => {
      const res = b.castHeroUltimate('player', slot.heroId);
      if (!res.ok) game.showToast(res.reason || '怒气积蓄中…', '#FFE8A0');
    });
  });

  // 9. 实时激活羁绊与肉鸽天命徽条（清晰显示每项羁绊进度）
  const by = metrics.bondBarY;
  const shownBonds = (p.activeBonds || []).filter((x) => x.count > 0).slice(0, 4);
  let bxCursor = 16;
  for (const bd of shownBonds) {
    const active = bd.activeTier > 0;
    const txt = `${bd.icon}${bd.short} ${bd.count}/${bd.nextNeed}`;
    const pw = Math.max(66, txt.length * 9 + 14);
    if (bxCursor + pw > W - 84) break;
    drawPillBadge(ctx, bxCursor, by, pw, 22, txt, {
      bg: active ? 'rgba(42, 74, 58, 0.94)' : 'rgba(18, 30, 44, 0.86)',
      border: active ? bd.color : 'rgba(120, 156, 176, 0.45)',
      textColor: active ? '#FFF8D6' : '#9EB8C8',
      fontSize: 10,
    });
    bxCursor += pw + 6;
  }
  // 右侧展示已获肉鸽天命数量
  drawPillBadge(ctx, W - 82, by, 68, 22, `✦天命 ${p.blessings.length}/3`, {
    bg: p.blessings.length > 0 ? 'rgba(84, 38, 112, 0.94)' : 'rgba(18, 30, 44, 0.86)',
    border: p.blessings.length > 0 ? '#D8A2FF' : 'rgba(120, 156, 176, 0.45)',
    textColor: '#F5E4FF',
    fontSize: 10,
  });

  // 10. 5×3 现代玉金共鸣阵地棋盘
  const activeDragItem =
    game.dragState && (game.dragState.kind === 'tray' || game.dragState.kind === 'board')
      ? game.dragState.item
      : game.selectedSource && game.selectedSource.kind === 'tray'
      ? p.tray[game.selectedSource.idx]
      : null;

  let hoverCell = null;
  if (game.dragState && (game.dragState.kind === 'tray' || game.dragState.kind === 'board')) {
    const hit = game._hitPlayerGrid(game.dragState.x, game.dragState.y);
    if (hit) hoverCell = hit;
  }

  drawFormationBoard3(ctx, p, game.layout.playerGrid, {
    hoverCell,
    selectedSource: game.selectedSource,
    draggingItem: activeDragItem,
    t: game.time,
  });

  // 11. 底部手牌托盘、一键合成、召唤与拖拽瞄准主动神通
  renderBattleControls3(game, ctx, b);

  // 新手轻量引导条（首次操作即自动消失）
  if (!game.save.guideDone && b.elapsed < 10 && !b.pendingBlessings) {
    const gy = game.layout.trayY - 34;
    drawLacquerCapsule(ctx, 20, gy, W - 40, 24, {
      radius: 12,
      border: '#FFE066',
      bgTop: 'rgba(16, 36, 52, 0.94)',
      bgBot: 'rgba(10, 20, 32, 0.96)',
    });
    ctx.font = `800 11px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFF3BE';
    ctx.fillText('👆 轻点手牌瞬间上阵/升星 · 拖拽神通瞄准敌群 · 怒气满点头像放奥义！', W / 2, gy + 12.5);
  }

  // 拖拽中的手牌浮卡
  if (game.dragState && (game.dragState.kind === 'tray' || game.dragState.kind === 'board')) {
    drawTrayItem3(game, ctx, game.dragState.item, game.dragState.x - 28, game.dragState.y - 28, 56, true);
  }

  // 拖拽瞄准中的主动神通准星！
  if (game.spellDrag && game.spellDrag.moved) {
    drawSpellReticle3(ctx, game.spellDrag.x, game.spellDrag.y, 112, game.spellDrag.art, game.time);
  }

  // 12. 最高优先：肉鸽「封神天命 · 三选一」强化弹窗（弹出时屏蔽底层按钮避免误触！）
  if (b.pendingBlessings) {
    game.buttons = [];
    drawBlessingDraftModal3(
      ctx,
      H,
      b.pendingBlessings,
      game.time,
      (x, y, w, h, label, cb) => game._addBtn(x, y, w, h, label, cb),
      (bid) => {
        b.chooseBlessing(bid, 'player');
      }
    );
  }
}

export function renderBattleControls3(game, ctx, b) {
  const p = b.sides.player;
  const { trayX0, trayY, traySize, trayGap, mergeBtn, summonBtn, spellX0 } = game.layout;

  // 底部手牌操控坞
  drawLacquerCapsule(ctx, 12, trayY - 6, W - 24, traySize + 12, {
    radius: 14,
    border: 'rgba(229, 180, 76, 0.45)',
    bgTop: 'rgba(20, 32, 44, 0.9)',
    bgBot: 'rgba(11, 18, 28, 0.94)',
  });

  // 左侧灵力仙桃仪
  const peachX = 44;
  const peachY = trayY + traySize / 2;
  drawLacquerMedallion(ctx, peachX, peachY, 22, { border: '#F2C65E', bgTop: '#293A48', bgBot: '#141F28' });
  drawPeachIcon(ctx, peachX, peachY - 3, 15);
  drawPillBadge(ctx, peachX - 18, peachY + 10, 36, 16, String(Math.floor(p.spirit)), {
    bg: '#16232E',
    border: '#F5CB69',
    textColor: '#FFF1A8',
    fontSize: 11,
  });

  // 5 格手牌卡（完整封神武将 + 精锐兵营，若与棋盘同名立即亮绿边提示“轻点升星★”！）
  const boardKeys = new Set();
  for (let r = 0; r < p.grid.length; r++) {
    for (let c = 0; c < p.grid[r].length; c++) {
      const cell = p.grid[r][c];
      if (cell.kind === 'hero') boardKeys.add(`H:${cell.heroId}`);
      else if (cell.kind === 'troop') boardKeys.add(`T:${cell.troopId}`);
    }
  }

  for (let i = 0; i < 5; i++) {
    const sx = trayX0 + i * (traySize + trayGap);
    const isDraggingThis = game.dragState && game.dragState.kind === 'tray' && game.dragState.idx === i;
    const item = p.tray[i];
    const key = item ? (item.kind === 'hero' ? `H:${item.heroId}` : `T:${item.troopId}`) : '';
    const canStarUp = Boolean(item && boardKeys.has(key));

    fillRR(ctx, sx, trayY, traySize, traySize, 9, '#152534');
    strokeRR(
      ctx,
      sx + 0.5,
      trayY + 0.5,
      traySize - 1,
      traySize - 1,
      9,
      canStarUp ? '#52F5B4' : item?.kind === 'hero' ? '#FFE066' : 'rgba(128, 178, 190, 0.42)',
      canStarUp ? 2.4 : 1.5
    );
    if (item && !isDraggingThis) {
      drawTrayItem3(game, ctx, item, sx, trayY, traySize, false, canStarUp);
    }
  }

  // ===== 底层 3 大极速交互区：[一键合成] + [召唤] + [2 枚拖拽瞄准神通] =====
  // 1. 左：一键合成（翡翠金光按钮，1秒合并全场重复兵种/武将并智能补阵！）
  drawWoodenButton(ctx, mergeBtn.x, mergeBtn.y, mergeBtn.w, mergeBtn.h, '', {
    bgTop: '#24A878',
    bgBot: '#126448',
    border: '#8CFFD0',
    radius: 12,
  });
  ctx.font = `900 14.5px ${FONT_CALLI}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  drawCleanText(ctx, '⚡一键合成', mergeBtn.x + mergeBtn.w / 2, mergeBtn.y + 19, '#FFFDF0', 'rgba(8,28,18,0.85)', 1.2);
  ctx.font = `700 9.5px ${FONT_SANS}`;
  ctx.fillStyle = '#B8FFE2';
  ctx.fillText('自动升星/补阵', mergeBtn.x + mergeBtn.w / 2, mergeBtn.y + 37);
  game._addBtn(mergeBtn.x, mergeBtn.y, mergeBtn.w, mergeBtn.h, '一键合成', () => {
    const res = b.autoMergeAll('player');
    if (res.ok) {
      game._playSfx('merge', 3);
      game.showToast(`⚡ 一键合成完成！强化了 ${res.mergeCount} 处战阵！`, '#8CFFD8');
    } else {
      game._playSfx('invalid');
      game.showToast('暂无可合并单位，点击召唤补充援军！', '#FFE8A0');
    }
  });

  // 2. 中：鎏金「召唤」主按钮
  const cost = b.getSummonCost('player');
  const canAfford = p.spirit >= cost;
  drawWoodenButton(ctx, summonBtn.x, summonBtn.y, summonBtn.w, summonBtn.h, '', {
    bgTop: canAfford ? '#F9D368' : '#7A8894',
    bgBot: canAfford ? '#C87618' : '#4E5A66',
    border: canAfford ? '#FFF0B8' : '#3A4450',
    disabled: !canAfford,
    sheenTime: canAfford ? game.time : 0,
    radius: 13,
  });
  ctx.font = `900 19px ${FONT_CALLI}`;
  drawCleanText(
    ctx,
    '召唤援军',
    summonBtn.x + summonBtn.w / 2,
    summonBtn.y + 18,
    canAfford ? '#361A06' : '#DCE4E8',
    canAfford ? 'rgba(255, 248, 220, 0.35)' : 'rgba(12, 16, 20, 0.45)',
    0.9
  );
  drawPeachIcon(ctx, summonBtn.x + summonBtn.w / 2 - 14, summonBtn.y + 37.5, 8.5);
  ctx.font = `900 14px ${FONT_SANS}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = canAfford ? '#2E1606' : '#FFE0DC';
  ctx.fillText(String(cost), summonBtn.x + summonBtn.w / 2 + 1, summonBtn.y + 38);
  game._addBtn(
    summonBtn.x,
    summonBtn.y,
    summonBtn.w,
    summonBtn.h,
    '召唤',
    () => {
      const res = b.summon('player');
      if (res.ok) {
        game._clearSelection();
        game._playSfx('summon');
      } else {
        game._playSfx('invalid');
        game.showToast('灵力不足，占领中央灵坛可大幅提速！', '#FFBEB8');
      }
    },
    !canAfford
  );

  // 3. 右：2 枚支持拖拽瞄准的主动神通（也可轻点自动精准释放）
  game.spellButtons = [];
  const activeSlots = p.activeArts.slice(0, 2);
  activeSlots.forEach((slot, idx) => {
    const art = DIVINE_ART_MAP[slot.artId];
    if (!art) return;
    const bw = 88;
    const bh = 50;
    const bx = spellX0 + idx * (bw + 8);
    const by = summonBtn.y;
    const ax = bx + bw / 2;
    const ready = slot.cooldown <= 0;

    drawLacquerCapsule(ctx, bx, by, bw, bh, {
      radius: 12,
      border: ready ? '#FFE066' : 'rgba(130, 146, 158, 0.42)',
      bgTop: ready ? '#303F56' : '#1E2832',
      bgBot: ready ? '#162030' : '#12181E',
    });
    drawDivineArtIcon(ctx, art, bx + 22, by + bh / 2, 13);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    if (!ready) {
      fillRR(ctx, bx + 1.5, by + 1.5, bw - 3, bh - 3, 10.5, 'rgba(10, 16, 22, 0.68)');
      ctx.font = `900 15px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(`${Math.ceil(slot.cooldown)}s`, ax, by + bh / 2);
    } else {
      ctx.font = `900 12px ${FONT_SANS}`;
      ctx.fillStyle = '#FFF4BE';
      ctx.fillText(art.shortName, bx + 40, by + 18);
      ctx.font = `700 9px ${FONT_SANS}`;
      ctx.fillStyle = '#8CE8FF';
      ctx.fillText('拖/点放', bx + 40, by + 34);
    }
    game.spellButtons.push({ x: bx, y: by, w: bw, h: bh, artId: art.id, art, disabled: !ready });
  });
}

export function drawTrayItem3(game, ctx, item, x, y, size, floating, canStarUp = false) {
  ctx.save();
  if (floating) {
    ctx.globalAlpha = 0.96;
    fillRR(ctx, x, y + 3, size, size, 10, 'rgba(6, 12, 18, 0.45)');
    fillRR(ctx, x, y, size, size, 10, '#1D3244');
    strokeRR(ctx, x, y, size, size, 10, '#FFE066', 2.4);
  }
  const cx = x + size / 2;

  if (item.kind === 'hero') {
    const hero = HERO_MAP[item.heroId];
    const hg = ctx.createLinearGradient(x, y, x + size, y + size);
    hg.addColorStop(0, hero ? hero.color : '#8C2A1A');
    hg.addColorStop(1, '#1E101A');
    fillRR(ctx, x + 2.5, y + 2.5, size - 5, size - 5, 7, hg);
    strokeRR(ctx, x + 2.5, y + 2.5, size - 5, size - 5, 7, canStarUp ? '#52F5B4' : '#FFE066', 2);
    drawHeroAvatar(ctx, item.heroId, cx, y + size * 0.4, size * 0.27);
    fillRR(ctx, x + 4, y + size - 16, size - 8, 13, 4, 'rgba(10, 16, 26, 0.88)');
    ctx.font = `900 9.5px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFE896';
    ctx.fillText(hero ? hero.name : '封神将', cx, y + size - 9.5);
  } else if (item.kind === 'troop') {
    const spec = TROOP_MAP[item.troopId];
    const copies = Math.max(1, item.copies || 1);
    const tier = getTroopTierByCopies(copies);
    const rar = RARITIES[TIER_RARITY[Math.min(4, tier - 1)]];
    const bgMap = { 1: '#1E3342', 2: '#184A3E', 3: '#1B3D64', 4: '#42225E', 5: '#6B3D0E' };
    fillRR(ctx, x + 2.5, y + 2.5, size - 5, size - 5, 7, bgMap[tier] || '#1E3342');
    strokeRR(ctx, x + 2.5, y + 2.5, size - 5, size - 5, 7, canStarUp ? '#52F5B4' : rar.color, 1.8);
    drawTroopMiniEmblem(ctx, item.troopId, cx, y + size * 0.4, size * 0.27, true);
    fillRR(ctx, x + 4, y + size - 16, size - 8, 13, 4, 'rgba(10, 16, 26, 0.86)');
    ctx.font = `800 9.5px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#E8FAFF';
    ctx.fillText(spec ? spec.name : '兵营', cx, y + size - 9.5);
  }

  if (canStarUp && !floating) {
    drawPillBadge(ctx, x + size - 24, y - 4, 26, 13, '★+', {
      bg: '#169664',
      border: '#9CFFE0',
      textColor: '#FFFFFF',
      fontSize: 8.5,
    });
  }
  ctx.restore();
}
