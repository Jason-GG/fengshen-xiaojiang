// 封神小将 · 狂墨刀客（Daoke Ink-Blade Wuxia）江湖大厅、福利契帖与冷铁战术战斗 UI 渲染器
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
  fillChamfer,
  strokeChamfer,
  drawBrushStroke,
  drawInkSplatter,
  drawBladeIcon,
  circle,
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

const BOND_CHOP_MAP = {
  lishi: '焰',
  chanjiao: '雷',
  jinguo: '岚',
  yinshang: '煞',
  vanguard: '盾',
  volley: '矢',
};

// =========================================================================
// 1. 刀客江湖大厅（血月孤峰 + 狂草书名朱印 + 江湖战帖双卡 + 血墨断刃战令 + 玄铁四腰牌）
// =========================================================================
export function renderHome3(game, ctx) {
  const H = game.H;
  const save = game.save;
  const badges = getHomeBadges(save);
  const vip = isVipActive(save);
  const power = computeCombatPower(save);
  const rank = getRankByStars(save.stars);
  const winRate = getWinRate(save);
  const welfareHasDot = Boolean(
    badges.signin || badges.quest || badges.idle || badges.firstCharge || badges.vipDaily
  );

  drawLobbyBg3(ctx, H, game.time);

  // ===== 顶栏：八角玄铁肖像 + 铜钱 + 仙玉 + 酒葫芦体力 + 机关设置 =====
  const showHeroId = save.showcaseHeroId || 'nezha';
  drawHeroAvatar(ctx, showHeroId, 34, 36, 20);
  if (vip) {
    drawSealStamp(ctx, 48, 52, '尊', 16);
  }

  // 铜钱玄铁条
  drawLacquerCapsule(ctx, 62, 20, 92, 30, { border: 'rgba(207, 162, 88, 0.62)' });
  drawCoinIcon(ctx, 77, 35, 9.5);
  ctx.fillStyle = '#EFE6D2';
  ctx.font = `800 13.5px ${FONT_SANS}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(save.coins), 92, 35.5);

  // 灵玉玄铁条
  drawLacquerCapsule(ctx, 160, 20, 106, 30, { border: 'rgba(124, 196, 178, 0.56)' });
  drawJadeIcon(ctx, 175, 35, 9.5);
  ctx.fillStyle = '#D4EDE6';
  ctx.font = `800 13.5px ${FONT_SANS}`;
  ctx.fillText(String(save.jade || 0), 190, 35.5);
  fillChamfer(ctx, 243, 27, 16, 16, 3.5, '#2A5A52');
  strokeChamfer(ctx, 243, 27, 16, 16, 3.5, '#7CC4B2', 1);
  ctx.fillStyle = '#F2E7CF';
  ctx.font = `900 12.5px ${FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText('+', 251, 35.5);
  game._addBtn(160, 15, 106, 40, '仙玉充值', () => {
    game.overlay = 'mall';
  });

  // 江湖酒葫芦体力条
  drawLacquerCapsule(ctx, 272, 20, 114, 30, { border: 'rgba(207, 162, 88, 0.54)' });
  drawStaminaIcon(ctx, 287, 35, 9.2);
  ctx.fillStyle = '#EAE0C8';
  ctx.font = `800 13px ${FONT_SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText(`${save.stamina}/${MAX_STAMINA}`, 301, 35.5);
  fillChamfer(ctx, 363, 27, 16, 16, 3.5, '#7D1B15');
  strokeChamfer(ctx, 363, 27, 16, 16, 3.5, '#E0523B', 1);
  ctx.fillStyle = '#F5ECD8';
  ctx.font = `900 12.5px ${FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText('+', 371, 35.5);
  game._addBtn(352, 14, 38, 42, '补充体力', () => {
    if (save.stamina >= MAX_STAMINA) {
      game.showToast('酒葫芦已满（30/30），拔刀出征！');
      return;
    }
    game.runRewardedAd('stamina_refill', () => {
      save.stamina = Math.min(MAX_STAMINA, save.stamina + 15);
      game.persist();
      game._playSfx('coin');
      game.showToast(`饮酒回气！体力恢复至 ${save.stamina}/${MAX_STAMINA}`);
    });
  });

  // 右上八角铁钮：设置
  drawLacquerMedallion(ctx, 444, 35, 17.5, { border: 'rgba(207, 162, 88, 0.72)' });
  drawGearIcon(ctx, 444, 35, 11.5);
  game._addBtn(422, 13, 46, 46, '设置', () => {
    game.overlay = 'settings';
  });

  // ===== 顶中狂草书法主标题 + 枯笔墨痕 + 朱砂篆印「无双」 =====
  ctx.save();
  drawBrushStroke(ctx, W / 2 - 116, 108, W / 2 + 118, 104, 7.5, '#8C1A14', 0.62);
  drawInkSplatter(ctx, W / 2 + 96, 86, 22, 'rgba(196, 37, 28, 0.4)', 3);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 38px ${FONT_CALLI}`;
  const titleG = ctx.createLinearGradient(0, 72, 0, 112);
  titleG.addColorStop(0, '#F7EFE0');
  titleG.addColorStop(0.58, '#E6C98E');
  titleG.addColorStop(1, '#A67532');
  strokeTextBold(ctx, '封神小将', W / 2 - 18, 93, titleG, 'rgba(8, 6, 5, 0.98)', 5.2);
  drawSealStamp(ctx, W / 2 + 80, 91, '无双', 28);
  ctx.restore();

  // 段位 + 战力合一极简玄铁牌匾（点击直达封神榜，零 Emoji！）
  const statW = 282;
  drawLacquerCapsule(ctx, W / 2 - statW / 2, 122, statW, 28, {
    radius: 6,
    border: 'rgba(207, 162, 88, 0.64)',
    bgTop: 'rgba(24, 19, 16, 0.92)',
    bgBot: 'rgba(11, 9, 8, 0.96)',
  });
  drawBladeIcon(ctx, 'banner', W / 2 - 118, 136, 6.8, '#CFA258');
  ctx.font = `800 12.5px ${FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#EED49B';
  ctx.fillText(`${rank.name} ★${save.stars}   ｜   战力 ${power.toLocaleString()}`, W / 2 + 6, 136.5);
  game._addBtn(W / 2 - statW / 2, 118, statW, 36, '排行榜', () => {
    game.overlay = 'leaderboard';
  });

  // ===== 全屏中央视觉焦点：5.5头身硬派水墨刀客 + 孤崖断石底座（背衬大漠血月！） =====
  const heroObj = HERO_MAP[showHeroId] || HEROES[0];
  const eqWid = (save.heroLoadout && save.heroLoadout[heroObj.id]) || heroObj.signatureWeapon;
  const eqWeapon = WEAPON_MAP[eqWid] || WEAPON_MAP.huojianqiang;
  const eqLv = (save.weapons[eqWid] && save.weapons[eqWid].level) || 1;
  const stageY = Math.round(H * 0.44);

  drawAnimeHeroBody(ctx, heroObj.id, W / 2, stageY, 1.66, game.time, {
    weaponId: eqWid,
    showPedestal: true,
    flourish: game.heroFlourish,
    star: Math.min(5, eqLv),
  });

  // 点击刀客触发出刃台词与泼墨火花
  game._addBtn(W / 2 - 86, stageY - 92, 172, 170, '互动神将', () => {
    game.heroFlourish = 1;
    game.heroSpeech = heroObj.quote;
    game.heroSpeechTimer = 2.6;
    game._playSfx('weaponProc');
    game.spawnInkBurst(W / 2, stageY - 12, '#C4251C', 16);
  });

  if (game.heroSpeech) {
    const bw = Math.min(256, Math.max(154, game.heroSpeech.length * 14 + 34));
    drawLacquerCapsule(ctx, W / 2 - bw / 2, stageY - 118, bw, 28, {
      radius: 6,
      border: '#CFA258',
      bgTop: 'rgba(22, 18, 15, 0.96)',
      bgBot: 'rgba(10, 8, 7, 0.98)',
    });
    ctx.font = `800 12px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#F5ECD8';
    ctx.fillText(`「${game.heroSpeech}」`, W / 2, stageY - 103.5);
  }

  // 左右极简寒铁切角切换箭头
  for (const dir of [-1, 1]) {
    const ax = W / 2 + dir * 152;
    const ay = stageY + 6;
    drawLacquerMedallion(ctx, ax, ay, 16, { border: 'rgba(207, 162, 88, 0.65)' });
    ctx.strokeStyle = '#EED49B';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(ax - dir * 3, ay - 5.5);
    ctx.lineTo(ax + dir * 3.5, ay);
    ctx.lineTo(ax - dir * 3, ay + 5.5);
    ctx.stroke();
    game._addBtn(ax - 22, ay - 22, 44, 44, dir < 0 ? '上一神将' : '下一神将', () => {
      const idx = HEROES.findIndex((h) => h.id === heroObj.id);
      const next = HEROES[(idx + dir + HEROES.length) % HEROES.length];
      save.showcaseHeroId = next.id;
      game.heroFlourish = 0.8;
      game.heroSpeech = `${next.name}拔刀待命！`;
      game.heroSpeechTimer = 1.9;
      game.persist();
    });
  }

  // 刀客名讳与绝学玄铁铭牌
  const plateY = stageY + 122;
  drawLacquerCapsule(ctx, W / 2 - 158, plateY, 316, 32, {
    radius: 7,
    border: 'rgba(207, 162, 88, 0.78)',
    bgTop: 'rgba(24, 19, 16, 0.96)',
    bgBot: 'rgba(10, 9, 8, 0.98)',
  });
  ctx.font = `900 13px ${FONT_CALLI}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#F5ECD8';
  ctx.fillText(
    `${heroObj.name} · ${eqWeapon.name}Lv.${eqLv} · 绝学【${heroObj.ultName}】`,
    W / 2,
    plateY + 16.5
  );

  // 三枚锐利切角暗铁特色腰签（彻底告别荧光紫绿圆气泡与 Emoji！）
  const featY = plateY + 40;
  drawPillBadge(ctx, W / 2 - 148, featY, 92, 21, '天命三选一', {
    bg: 'rgba(24, 19, 16, 0.92)',
    border: 'rgba(207, 162, 88, 0.56)',
    textColor: '#EED49B',
    dotColor: '#CFA258',
    fontSize: 10,
  });
  drawPillBadge(ctx, W / 2 - 46, featY, 92, 21, '羁绊共鸣', {
    bg: 'rgba(20, 26, 24, 0.92)',
    border: 'rgba(124, 196, 178, 0.52)',
    textColor: '#CBE8DF',
    dotColor: '#7CC4B2',
    fontSize: 10,
  });
  drawPillBadge(ctx, W / 2 + 56, featY, 92, 21, '主动奥义', {
    bg: 'rgba(34, 16, 14, 0.92)',
    border: 'rgba(196, 37, 28, 0.65)',
    textColor: '#F5C4BC',
    dotColor: '#D93829',
    fontSize: 10,
  });

  // ===== 双模式「江湖战帖」硬派玄铁卡片（封神闯关 vs 演武排位） =====
  const modeY = H - 294;
  const modeH = 92;
  const modeW = 218;
  const isCamp = save.gameMode !== 'arena';
  const ch = getChapterByIndex(save.campaignChapter || 0);
  const clearedSet = new Set(save.clearedChapters || []);
  const isCleared = clearedSet.has(ch.id);

  // 左卡：封神闯关（悬赏战帖）
  drawLacquerCapsule(ctx, 16, modeY, modeW, modeH, {
    radius: 8,
    border: isCamp ? '#CFA258' : 'rgba(148, 132, 108, 0.36)',
    bgTop: isCamp ? 'rgba(54, 18, 15, 0.96)' : 'rgba(22, 19, 16, 0.9)',
    bgBot: isCamp ? 'rgba(20, 9, 9, 0.98)' : 'rgba(11, 10, 9, 0.95)',
  });
  if (isCamp) drawCornerFiligree(ctx, 16, modeY, modeW, modeH, 8, '#CFA258', 5);
  drawBladeIcon(ctx, 'crossed_blades', 34, modeY + 23, 7.8, isCamp ? '#EED49B' : '#9C8D78');
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `900 16.5px ${FONT_CALLI}`;
  drawCleanText(ctx, '封神闯关', 46, modeY + 23.5, '#F5ECD8', 'rgba(10, 6, 5, 0.95)', 1.2);
  drawPillBadge(ctx, 146, modeY + 13, 78, 20, isCleared ? '已斩破' : `${ch.chapterLabel}首领`, {
    bg: isCleared ? '#235A4E' : '#9E1F18',
    border: isCleared ? '#7CC4B2' : '#CFA258',
    textColor: '#F5ECD8',
    fontSize: 9.5,
  });
  ctx.font = `800 12px ${FONT_SANS}`;
  ctx.fillStyle = '#E8C684';
  ctx.fillText(`${ch.location} · ${ch.bossName}`, 28, modeY + 50);
  ctx.font = `700 10.5px ${FONT_SANS}`;
  ctx.fillStyle = '#B8AC96';
  ctx.fillText(`首破赠 ${WEAPON_MAP[ch.firstClearWeapon]?.name || '神兵'} +${ch.rewardJade}玉`, 28, modeY + 72);

  game._addBtn(16, modeY, modeW - 56, modeH, '选择闯关模式', () => {
    save.gameMode = 'campaign';
    game.persist();
  });
  // 右下铁角切换章节
  for (const [idx, dir] of [
    [0, -1],
    [1, 1],
  ]) {
    const bx = 180 + idx * 26;
    const by = modeY + 56;
    fillChamfer(ctx, bx, by, 22, 24, 4, 'rgba(14, 12, 10, 0.95)');
    strokeChamfer(ctx, bx, by, 22, 24, 4, 'rgba(207, 162, 88, 0.68)', 1.1);
    ctx.strokeStyle = '#E8C684';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(bx + 11 - dir * 2.5, by + 8);
    ctx.lineTo(bx + 11 + dir * 2.8, by + 12);
    ctx.lineTo(bx + 11 - dir * 2.5, by + 16);
    ctx.stroke();
    game._addBtn(bx - 2, by - 4, 26, 32, dir < 0 ? '上一章' : '下一章', () => {
      save.gameMode = 'campaign';
      save.campaignChapter =
        (Number(save.campaignChapter || 0) + dir + CAMPAIGN_CHAPTERS.length) % CAMPAIGN_CHAPTERS.length;
      game.persist();
    });
  }

  // 右卡：演武排位（江湖演武令）
  drawLacquerCapsule(ctx, 246, modeY, modeW, modeH, {
    radius: 8,
    border: !isCamp ? '#7CC4B2' : 'rgba(148, 132, 108, 0.36)',
    bgTop: !isCamp ? 'rgba(22, 42, 38, 0.96)' : 'rgba(22, 19, 16, 0.9)',
    bgBot: !isCamp ? 'rgba(11, 18, 17, 0.98)' : 'rgba(11, 10, 9, 0.95)',
  });
  if (!isCamp) drawCornerFiligree(ctx, 246, modeY, modeW, modeH, 8, '#7CC4B2', 5);
  drawBladeIcon(ctx, 'banner', 264, modeY + 23, 7.6, !isCamp ? '#A8E2D2' : '#9C8D78');
  ctx.textAlign = 'left';
  ctx.font = `900 16.5px ${FONT_CALLI}`;
  drawCleanText(ctx, '演武排位', 276, modeY + 23.5, '#F0EAE0', 'rgba(8, 12, 10, 0.95)', 1.2);
  drawPillBadge(ctx, 386, modeY + 13, 68, 20, '1v1决斗', {
    bg: '#1F4A42',
    border: '#7CC4B2',
    textColor: '#E8F6F2',
    fontSize: 9.5,
  });
  ctx.font = `800 12px ${FONT_SANS}`;
  ctx.fillStyle = '#9AD6C6';
  ctx.fillText(`${rank.name} · ★${save.stars}`, 258, modeY + 50);
  ctx.font = `700 10.5px ${FONT_SANS}`;
  ctx.fillStyle = '#B8AC96';
  ctx.fillText(`当前胜率 ${winRate}% · 问鼎封神榜`, 258, modeY + 72);
  game._addBtn(246, modeY, modeW, modeH, '选择排位模式', () => {
    save.gameMode = 'arena';
    game.persist();
  });

  // ===== 血墨断刃主 CTA 战令 =====
  const ctaY = H - 180;
  const btnW = 262;
  const btnH = 56;
  const btnX = Math.round(W / 2 - btnW / 2);
  const ctaText = isCamp ? `拔刀斩 · ${ch.bossName}` : '拔刀演武对决';
  drawCloudScrollButton(ctx, btnX, ctaY, btnW, btnH, ctaText, {
    bgTop: isCamp ? '#B8251C' : '#2C6A5E',
    bgMid: isCamp ? '#7C1510' : '#1A423C',
    bgBot: isCamp ? '#420A08' : '#0E2421',
    fontSize: 23,
    sheenTime: game.time,
  });
  game._addBtn(btnX - 10, ctaY, btnW + 20, btnH, '开始游戏', () => game.startMatchmaking());

  // 嵌于刃底的酒葫芦消耗牌
  const costW = 94;
  const costY = ctaY + btnH - 2;
  drawLacquerCapsule(ctx, W / 2 - costW / 2, costY, costW, 22, {
    radius: 5,
    border: '#CFA258',
    bgTop: '#1A1612',
    bgBot: '#0B0908',
  });
  drawStaminaIcon(ctx, W / 2 - 20, costY + 11, 7.6);
  ctx.font = `800 11.5px ${FONT_SANS}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#EAE0C8';
  ctx.fillText(`消耗 x${ENTRY_STAMINA_COST}`, W / 2 - 8, costY + 11.5);

  // ===== 底部四枚「墨铁腰牌」硬派导航坞 =====
  const navY = H - 80;
  const navH = 66;
  const navW = 106;
  const navGap = 8;
  const navX0 = 16;

  const tabs = [
    {
      title: '福利中心',
      sub: '契帖/历练',
      btn: '福利中心',
      dot: welfareHasDot,
      drawIcon: (ix, iy) => drawLobbyIcon(ctx, 'signin', ix, iy, 13, game.time),
      cb: () => (game.overlay = 'welfare'),
    },
    {
      title: '神通商店',
      sub: '秘传刀法',
      btn: '神通商店',
      dot: false,
      drawIcon: (ix, iy) => drawDivineArtIcon(ctx, DIVINE_ART_MAP.fengshenzhujian, ix, iy, 13),
      cb: () => game.openShop(false),
    },
    {
      title: '封神宝匣',
      sub: getFreeAdGachaLeft(save) > 0 ? '免费启匣' : '十连必史诗',
      btn: '封神宝匣',
      dot: badges.gacha,
      accent: true,
      drawIcon: (ix, iy) => drawChestIcon(ctx, ix, iy + 1, 11.5),
      cb: () => (game.overlay = 'gacha'),
    },
    {
      title: '武器背包',
      sub: '十二名刃',
      btn: '武器背包',
      dot: badges.warehouse,
      drawIcon: (ix, iy) => drawWeaponArt(ctx, 'huojianqiang', ix, iy, 28),
      cb: () => game.openWarehouse(),
    },
  ];

  tabs.forEach((tb, idx) => {
    const x = navX0 + idx * (navW + navGap);
    drawLacquerCapsule(ctx, x, navY, navW, navH, {
      radius: 8,
      border: tb.accent ? '#CFA258' : 'rgba(176, 146, 98, 0.45)',
      bgTop: tb.accent ? 'rgba(54, 20, 15, 0.96)' : 'rgba(24, 20, 17, 0.94)',
      bgBot: tb.accent ? 'rgba(22, 10, 9, 0.98)' : 'rgba(11, 10, 9, 0.98)',
    });
    // 顶部细金/朱砂腰牌饰条
    ctx.fillStyle = tb.accent ? '#C4251C' : 'rgba(207, 162, 88, 0.42)';
    ctx.fillRect(x + 18, navY + 1, navW - 36, 2);

    tb.drawIcon(x + navW / 2, navY + 22);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 12.5px ${FONT_CALLI}`;
    drawCleanText(ctx, tb.title, x + navW / 2, navY + 44, '#F2E7CF', 'rgba(6, 5, 4, 0.95)', 1);
    ctx.font = `700 9.5px ${FONT_SANS}`;
    ctx.fillStyle = tb.accent ? '#E8C684' : '#968975';
    ctx.fillText(tb.sub, x + navW / 2, navY + 57);
    if (tb.dot) drawRedDot(ctx, x + navW - 10, navY + 10, game.time);
    game._addBtn(x, navY, navW, navH, tb.btn, tb.cb);
  });
}

// =========================================================================
// 2. 「封神福利契帖」弹层（统一古宣玄铁刀客质感）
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

  drawScrollModal(ctx, mx, my, mw, mh, '封神福利契帖');

  const items = [
    {
      icon: 'signin',
      title: '七日问道豪礼',
      desc: '累计签契免费领传说火尖枪与海量灵玉',
      btn: '七日签到',
      dot: badges.signin,
      cb: () => (game.overlay = 'signin'),
    },
    {
      icon: 'quest',
      title: '封神令 · 江湖历练',
      desc: '斩阵破敌达成历练，解锁封神战令千玉厚赏',
      btn: '每日历练',
      dot: badges.quest,
      cb: () => (game.overlay = 'quest'),
    },
    {
      icon: 'idle',
      title: `聚宝鼎挂机收益${idleSt.coins > 0 ? ` (+${idleSt.coins}钱)` : ''}`,
      desc: '离线自动聚财，随时一键领取铜钱与名刃碎片',
      btn: '聚宝盆',
      dot: badges.idle,
      cb: () => (game.overlay = 'idle'),
    },
    {
      icon: 'mall',
      title: save.firstCharged ? '灵玉特惠黑市' : '首充 ¥6 传说名刃礼',
      desc: save.firstCharged ? '免广侠客令与高返利灵玉礼匣' : '立得火尖枪Lv.3 + 300灵玉 + 玄金名框',
      btn: '特惠商城入口',
      dot: badges.firstCharge || badges.vipDaily,
      cb: () => (game.overlay = save.firstCharged ? 'mall' : 'firstCharge'),
    },
    {
      icon: 'share',
      title: '飞鸽传书 · 邀友领玉',
      desc: '一键邀微信道友论剑，立即获赠 40 灵玉',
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
      radius: 8,
      border: it.dot ? '#CFA258' : 'rgba(138, 112, 74, 0.52)',
      bgTop: '#241E19',
      bgBot: '#13100E',
    });
    drawLobbyIcon(ctx, it.icon, rx + 28, ry + 28, 15, game.time);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `900 14.5px ${FONT_CALLI}`;
    ctx.fillStyle = '#F5ECD8';
    ctx.fillText(it.title, rx + 54, ry + 20);
    ctx.font = `700 10.5px ${FONT_SANS}`;
    ctx.fillStyle = '#B8AC96';
    ctx.fillText(it.desc, rx + 54, ry + 39);
    drawPillBadge(ctx, rx + rw - 66, ry + 16, 56, 24, '前往 ›', {
      bg: it.dot ? '#A8231A' : '#2E261E',
      border: '#CFA258',
      textColor: '#F5ECD8',
      fontSize: 11,
    });
    if (it.dot) drawRedDot(ctx, rx + rw - 10, ry + 12, game.time);
    game._addBtn(rx, ry, rw, 56, it.btn, it.cb);
  });

  drawWoodenButton(ctx, W / 2 - 74, my + mh - 50, 148, 38, '收卷关闭', {
    bgTop: '#2E261F',
    bgBot: '#16120F',
    border: '#CFA258',
    textColor: '#F2E7CF',
    fontSize: 16,
  });
  game._addBtn(W / 2 - 74, my + mh - 50, 148, 38, '关闭福利', () => {
    game.overlay = null;
  });
}

// =========================================================================
// 3. 硬派刀客实时战斗界面（玄石校场 + 寒铁HUD + 零Emoji羁绊 + 玄铁点将盘）
// =========================================================================
export function renderPlaying3(game, ctx) {
  const H = game.H;
  const b = game.battle;
  if (!b) return;
  const metrics = game._getDynamicArenaMetrics();
  const yMap = (ay) => game.arenaToScreenY(ay);

  // 1. 古战场石台 · 寒江墨渡 · 刻石灵坛
  drawBattleArena3(ctx, H, game.time, metrics, b);

  // 2. 顶部玄铁魔将王座与冷铁 HUD
  drawBossCitadel3(ctx, W / 2, metrics.enemyCitadelY, b.chapter, b.sides.enemy, game.time);

  // 左上：玄铁计时牌 + 设置 + 1×/2× 战速
  const mins = Math.floor(b.timeLeft / 60);
  const secs = Math.floor(b.timeLeft % 60);
  const timeStr = b.overdrive ? '天劫狂暴' : `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  drawLacquerCapsule(ctx, 8, 12, 70, 24, {
    radius: 6,
    border: b.overdrive ? '#E03A28' : 'rgba(207, 162, 88, 0.72)',
    bgTop: b.overdrive ? '#68120E' : '#1E1A16',
    bgBot: b.overdrive ? '#300807' : '#0E0C0A',
  });
  ctx.font = `900 ${b.overdrive ? 10.5 : 12}px ${FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = b.overdrive ? '#F5C4A0' : '#EFE6D2';
  ctx.fillText(timeStr, 43, 24.5);

  drawLacquerMedallion(ctx, 24, 58, 14, { border: 'rgba(207, 162, 88, 0.68)' });
  drawGearIcon(ctx, 24, 58, 9.5);
  game._addBtn(6, 40, 36, 36, '设置', () => {
    game.overlay = 'settings';
  });

  const isFast = game.battleSpeed >= 2;
  drawLacquerCapsule(ctx, 44, 45, 44, 26, {
    radius: 6,
    border: isFast ? '#CFA258' : 'rgba(156, 144, 122, 0.55)',
    bgTop: isFast ? '#6B3412' : '#1E1A16',
    bgBot: isFast ? '#341508' : '#0E0C0A',
  });
  ctx.font = `900 11px ${FONT_SANS}`;
  ctx.fillStyle = isFast ? '#F5E0A8' : '#D6DEE2';
  ctx.fillText(isFast ? '2×' : '1×', 66, 58.5);
  game._addBtn(42, 42, 48, 32, '战斗加速', () => {
    game.battleSpeed = game.battleSpeed >= 2 ? 1 : 2;
    game.showToast(`已切换为 ${game.battleSpeed}× 疾速拔刀`);
  });

  // 右上：自动奥义铁牌 + 血墨连斩计数
  drawLacquerCapsule(ctx, W - 82, 12, 74, 24, {
    radius: 6,
    border: b.autoUlt ? '#7CC4B2' : 'rgba(156, 144, 122, 0.48)',
    bgTop: b.autoUlt ? '#1B3E38' : '#1E1A16',
    bgBot: b.autoUlt ? '#0D1E1C' : '#0E0C0A',
  });
  ctx.font = `800 10.5px ${FONT_SANS}`;
  ctx.fillStyle = b.autoUlt ? '#B8E8DA' : '#C8BCA8';
  ctx.fillText(b.autoUlt ? '奥义:自动' : '奥义:手动', W - 45, 24.5);
  game._addBtn(W - 84, 10, 78, 28, '自动奥义', () => {
    b.autoUlt = !b.autoUlt;
    game.save.autoUlt = b.autoUlt;
    game.persist();
    game.showToast(b.autoUlt ? '已开启【自动出奥义】' : '已切换为【手动点将出奥义】');
  });

  if (b.comboCount >= 2) {
    drawInkSplatter(ctx, W - 48, 56, 22, 'rgba(196, 37, 28, 0.42)', b.comboCount);
    drawLacquerCapsule(ctx, W - 88, 44, 80, 24, {
      radius: 5,
      border: '#D93829',
      bgTop: 'rgba(114, 22, 16, 0.96)',
      bgBot: 'rgba(46, 9, 8, 0.98)',
    });
    ctx.font = `900 12px ${FONT_CALLI}`;
    ctx.fillStyle = '#F5E4B8';
    ctx.fillText(`连斩 ×${b.comboCount}`, W - 48, 56.5);
  }

  // 残血绝境救援提示（零 Emoji）
  if (b.crisisRescueAvailable && !b.crisisRescueUsed) {
    const rx = W - 118;
    const ry = 74;
    drawLacquerCapsule(ctx, rx, ry, 110, 28, {
      radius: 6,
      border: '#CFA258',
      bgTop: '#9E1F18',
      bgBot: '#4E0C0A',
    });
    ctx.font = `900 11px ${FONT_CALLI}`;
    ctx.fillStyle = '#F5ECD8';
    ctx.fillText('绝境天兵救驾', rx + 55, ry + 14.5);
    game._addBtn(rx, ry, 110, 30, '绝境天兵', () => {
      game.runRewardedAd('battle_rescue', () => {
        const r = b.triggerCrisisRescue();
        if (r.ok) game.showToast(`天兵破围！主营回气 +${r.healAmt}，哪吒助阵！`, '#EED49B');
      });
    });
  }

  // 3. 地面杀阵 + Boss 破阵预警
  game.vfx.renderGroundZones(ctx, yMap);
  drawTelegraphs3(ctx, b.telegraphs, yMap, game.time);

  // 4. 战场单位（按纵深 y 排序）
  const sortedUnits = [...b.units].sort((u1, u2) => u1.y - u2.y);
  for (const u of sortedUnits) {
    drawUnit3(ctx, u, u.x, yMap(u.y), game.time);
  }

  // 5. 寒铁飞矢与剑气弹道
  for (const p of b.projectiles) {
    const sy = yMap(p.y);
    const ang = Math.atan2(p.ty - p.y, p.tx - p.x);
    ctx.save();
    ctx.translate(p.x, sy);
    ctx.rotate(ang);
    if (p.fromHero || p.isFrost) {
      ctx.strokeStyle = p.isFrost ? '#A8DCE0' : '#E03A28';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(6, 0);
      ctx.stroke();
      ctx.fillStyle = '#F6EFE0';
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(2, -3.5);
      ctx.lineTo(2, 3.5);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.strokeStyle = '#D6DEE2';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-11, 0);
      ctx.lineTo(7, 0);
      ctx.stroke();
      ctx.fillStyle = '#E8C684';
      ctx.fillRect(5, -1.5, 3, 3);
    }
    ctx.restore();
  }

  // 6. 战场特效 + 狂墨刀光 VFX
  for (const ef of b.effects) {
    drawBattleEffect(ctx, ef, yMap, game.time);
  }
  game.vfx.renderWorldVfx(ctx);

  // 7. 掉落武器签 + 硬派暴击/斩击伤害数字（零 Emoji！）
  for (const ld of b.lootDrops) {
    drawLootTag(ctx, ld, ld.x, yMap(ld.y));
  }
  for (const d of b.damageNums) {
    const sy = yMap(d.y);
    const prog = 1 - d.timer / Math.max(0.01, d.duration);
    const popScale = d.crit ? (prog < 0.2 ? 0.9 + prog * 3.0 : Math.max(1.0, 1.48 - (prog - 0.2) * 0.68)) : 1;
    const alpha = Math.max(0.15, Math.min(1, d.timer / 0.24));
    ctx.save();
    ctx.translate(d.x, sy);
    ctx.scale(popScale, popScale);
    ctx.globalAlpha = alpha;
    ctx.font = `900 ${d.crit ? 15 : 11}px ${d.crit ? FONT_CALLI : FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    strokeTextBold(
      ctx,
      d.crit ? `斩${d.val}` : String(d.val),
      0,
      0,
      d.crit ? '#EED49B' : '#EAE0C8',
      d.side === 'player' ? 'rgba(68, 12, 8, 0.96)' : 'rgba(18, 10, 10, 0.96)',
      2.6
    );
    ctx.restore();
  }

  // 8. 玩家玄铁血条 + 武将主动「奥义绝学」八角铁牌
  const p = b.sides.player;
  const hpY = metrics.playerHpY;
  drawBaseHpBar(ctx, 16, hpY + 3, 174, 19, p.hp, p.maxHp, true);

  const ultSlots = Object.values(p.heroUlts || {})
    .sort((a, z) => (z.ready ? 1 : 0) - (a.ready ? 1 : 0) || z.level - a.level || z.rage - a.rage)
    .slice(0, 3);
  ultSlots.forEach((slot, idx) => {
    const hero = HERO_MAP[slot.heroId];
    if (!hero) return;
    const ux = 212 + idx * 88;
    const uy = hpY + 12;
    const ready = slot.ready && p.ultGlobalCd <= 0;
    const pulse = ready ? 0.78 + Math.sin(game.time * 10) * 0.22 : 1;

    drawLacquerCapsule(ctx, ux - 16, hpY - 2, 82, 28, {
      radius: 6,
      border: ready ? `rgba(232, 198, 132, ${pulse})` : 'rgba(148, 132, 108, 0.42)',
      bgTop: ready ? '#6E1812' : '#1E1A16',
      bgBot: ready ? '#320A08' : '#0E0C0A',
    });
    drawHeroAvatar(ctx, slot.heroId, ux, uy, 12);

    // 怒气外框进度条
    const pct = Math.max(0, Math.min(1, slot.rage / 100));
    ctx.strokeStyle = ready ? '#EED49B' : '#7CC4B2';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(ux, uy, 13.5, -Math.PI / 2, -Math.PI / 2 + TAU * pct);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `900 10.5px ${FONT_CALLI}`;
    ctx.fillStyle = ready ? '#F5E4B8' : '#B8AC96';
    ctx.fillText(ready ? '奥义!' : `${Math.floor(slot.rage)}%`, ux + 18, uy + 0.5);

    game._addBtn(ux - 18, hpY - 4, 86, 32, `奥义:${hero.name}`, () => {
      const res = b.castHeroUltimate('player', slot.heroId);
      if (!res.ok) game.showToast(res.reason || '刀意积蓄中…', '#EED49B');
    });
  });

  // 9. 实时激活羁绊与天命腰牌条（使用单字篆印替代 Emoji！）
  const by = metrics.bondBarY;
  const shownBonds = (p.activeBonds || []).filter((x) => x.count > 0).slice(0, 4);
  let bxCursor = 16;
  for (const bd of shownBonds) {
    const active = bd.activeTier > 0;
    const chop = BOND_CHOP_MAP[bd.id] || '阵';
    const txt = `[${chop}]${bd.short} ${bd.count}/${bd.nextNeed}`;
    const pw = Math.max(70, txt.length * 8.2 + 12);
    if (bxCursor + pw > W - 86) break;
    drawPillBadge(ctx, bxCursor, by, pw, 22, txt, {
      bg: active ? 'rgba(42, 26, 18, 0.96)' : 'rgba(20, 17, 15, 0.88)',
      border: active ? '#CFA258' : 'rgba(132, 118, 98, 0.42)',
      textColor: active ? '#F5ECD8' : '#9E9280',
      fontSize: 9.8,
    });
    bxCursor += pw + 5;
  }
  drawPillBadge(ctx, W - 82, by, 68, 22, `天命 ${p.blessings.length}/3`, {
    bg: p.blessings.length > 0 ? 'rgba(84, 20, 16, 0.96)' : 'rgba(20, 17, 15, 0.88)',
    border: p.blessings.length > 0 ? '#D93829' : 'rgba(132, 118, 98, 0.42)',
    textColor: '#F5ECD8',
    dotColor: p.blessings.length > 0 ? '#E8C684' : null,
    fontSize: 9.8,
  });

  // 10. 5×3 玄铁点将盘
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

  // 11. 底部手牌托盘与冷铁操控坞
  renderBattleControls3(game, ctx, b);

  // 新手极简引导条（零 Emoji）
  if (!game.save.guideDone && b.elapsed < 10 && !b.pendingBlessings) {
    const gy = game.layout.trayY - 34;
    drawLacquerCapsule(ctx, 20, gy, W - 40, 24, {
      radius: 6,
      border: '#CFA258',
      bgTop: 'rgba(26, 20, 16, 0.96)',
      bgBot: 'rgba(12, 10, 9, 0.98)',
    });
    ctx.font = `800 11px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#EED49B';
    ctx.fillText('轻点兵牌上阵淬星 · 拖曳绝学斩阵 · 满怒点将出奥义', W / 2, gy + 12.5);
  }

  if (game.dragState && (game.dragState.kind === 'tray' || game.dragState.kind === 'board')) {
    drawTrayItem3(game, ctx, game.dragState.item, game.dragState.x - 28, game.dragState.y - 28, 56, true);
  }

  if (game.spellDrag && game.spellDrag.moved) {
    drawSpellReticle3(ctx, game.spellDrag.x, game.spellDrag.y, 112, game.spellDrag.art, game.time);
  }

  // 12. 最高优先：天命秘籍三选一弹层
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

  // 底部黑铁手牌槽坞
  drawLacquerCapsule(ctx, 12, trayY - 6, W - 24, traySize + 12, {
    radius: 8,
    border: 'rgba(207, 162, 88, 0.45)',
    bgTop: 'rgba(22, 18, 15, 0.94)',
    bgBot: 'rgba(10, 9, 8, 0.98)',
  });

  // 左侧真气赤炎火芯仪（替代卡通粉红桃子！）
  const peachX = 44;
  const peachY = trayY + traySize / 2;
  drawLacquerMedallion(ctx, peachX, peachY, 21, { border: '#CFA258', bgTop: '#261D17', bgBot: '#100D0B' });
  drawPeachIcon(ctx, peachX, peachY - 3, 14);
  drawPillBadge(ctx, peachX - 18, peachY + 10, 36, 16, String(Math.floor(p.spirit)), {
    bg: '#14110E',
    border: '#CFA258',
    textColor: '#F5E4B8',
    fontSize: 11,
  });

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

    fillChamfer(ctx, sx, trayY, traySize, traySize, 6, '#14110E');
    strokeChamfer(
      ctx,
      sx + 0.5,
      trayY + 0.5,
      traySize - 1,
      traySize - 1,
      6,
      canStarUp ? '#7CC4B2' : item?.kind === 'hero' ? '#CFA258' : 'rgba(148, 134, 112, 0.4)',
      canStarUp ? 2.2 : 1.4
    );
    if (item && !isDraggingThis) {
      drawTrayItem3(game, ctx, item, sx, trayY, traySize, false, canStarUp);
    }
  }

  // ===== 底层硬派玄铁交互区：[一键合成] + [召唤援军] + [2 枚秘传绝学] =====
  // 1. 左：淬刃一键合成
  drawWoodenButton(ctx, mergeBtn.x, mergeBtn.y, mergeBtn.w, mergeBtn.h, '', {
    bgTop: '#2D5E54',
    bgBot: '#15322D',
    border: '#7CC4B2',
    radius: 7,
  });
  drawBladeIcon(ctx, 'merge_blades', mergeBtn.x + 17, mergeBtn.y + 19, 6.5, '#D2EFE6');
  ctx.font = `900 14.5px ${FONT_CALLI}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  drawCleanText(ctx, '一键合成', mergeBtn.x + mergeBtn.w / 2 + 6, mergeBtn.y + 19, '#F5ECD8', 'rgba(6, 16, 14, 0.92)', 1.2);
  ctx.font = `700 9.5px ${FONT_SANS}`;
  ctx.fillStyle = '#A6DDD0';
  ctx.fillText('淬星/补阵', mergeBtn.x + mergeBtn.w / 2, mergeBtn.y + 37);
  game._addBtn(mergeBtn.x, mergeBtn.y, mergeBtn.w, mergeBtn.h, '一键合成', () => {
    const res = b.autoMergeAll('player');
    if (res.ok) {
      game._playSfx('merge', 3);
      game.showToast(`淬刃合阵！强化了 ${res.mergeCount} 处战阵！`, '#A6E0CE');
    } else {
      game._playSfx('invalid');
      game.showToast('暂无可淬升兵牌，点选召唤补充援军！', '#EED49B');
    }
  });

  // 2. 中：暗金血铁「召唤援军」主战牌
  const cost = b.getSummonCost('player');
  const canAfford = p.spirit >= cost;
  drawWoodenButton(ctx, summonBtn.x, summonBtn.y, summonBtn.w, summonBtn.h, '', {
    bgTop: canAfford ? '#C89242' : '#4A433C',
    bgBot: canAfford ? '#7A4614' : '#26221E',
    border: canAfford ? '#EED49B' : '#3A342E',
    disabled: !canAfford,
    sheenTime: canAfford ? game.time : 0,
    radius: 8,
  });
  ctx.font = `900 19px ${FONT_CALLI}`;
  drawCleanText(
    ctx,
    '召唤援军',
    summonBtn.x + summonBtn.w / 2,
    summonBtn.y + 18,
    canAfford ? '#1E0E04' : '#C8C0B4',
    canAfford ? 'rgba(248, 232, 194, 0.32)' : 'rgba(8, 7, 6, 0.6)',
    0.8
  );
  drawPeachIcon(ctx, summonBtn.x + summonBtn.w / 2 - 14, summonBtn.y + 37.5, 8.2);
  ctx.font = `900 14px ${FONT_SANS}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = canAfford ? '#1E0E04' : '#E8B8B0';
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
        game.showToast('真气不足，抢占中央灵坛可大幅聚气！', '#F5B0A6');
      }
    },
    !canAfford
  );

  // 3. 右：2 枚黑铁秘传神通印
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
      radius: 7,
      border: ready ? '#CFA258' : 'rgba(124, 114, 102, 0.4)',
      bgTop: ready ? '#30201A' : '#1A1714',
      bgBot: ready ? '#140D0B' : '#0E0C0A',
    });
    drawDivineArtIcon(ctx, art, bx + 22, by + bh / 2, 12.5);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    if (!ready) {
      fillChamfer(ctx, bx + 1.5, by + 1.5, bw - 3, bh - 3, 5.5, 'rgba(8, 7, 6, 0.72)');
      ctx.font = `900 15px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#EAE0C8';
      ctx.fillText(`${Math.ceil(slot.cooldown)}s`, ax, by + bh / 2);
    } else {
      ctx.font = `900 12px ${FONT_CALLI}`;
      ctx.fillStyle = '#F5E4B8';
      ctx.fillText(art.shortName, bx + 40, by + 18);
      ctx.font = `700 9px ${FONT_SANS}`;
      ctx.fillStyle = '#B8AC96';
      ctx.fillText('拖/点放', bx + 40, by + 34);
    }
    game.spellButtons.push({ x: bx, y: by, w: bw, h: bh, artId: art.id, art, disabled: !ready });
  });
}

export function drawTrayItem3(game, ctx, item, x, y, size, floating, canStarUp = false) {
  ctx.save();
  if (floating) {
    ctx.globalAlpha = 0.96;
    fillChamfer(ctx, x + 2, y + 4, size, size, 6, 'rgba(4, 3, 3, 0.6)');
    fillChamfer(ctx, x, y, size, size, 6, '#241C16');
    strokeChamfer(ctx, x, y, size, size, 6, '#EED49B', 2.2);
  }
  const cx = x + size / 2;

  if (item.kind === 'hero') {
    const hero = HERO_MAP[item.heroId];
    const hg = ctx.createLinearGradient(x, y, x + size, y + size);
    hg.addColorStop(0, '#4E1A14');
    hg.addColorStop(1, '#140C0B');
    fillChamfer(ctx, x + 2.5, y + 2.5, size - 5, size - 5, 5, hg);
    strokeChamfer(ctx, x + 2.5, y + 2.5, size - 5, size - 5, 5, canStarUp ? '#7CC4B2' : '#CFA258', 1.8);
    drawHeroAvatar(ctx, item.heroId, cx, y + size * 0.4, size * 0.26);
    fillChamfer(ctx, x + 4, y + size - 16, size - 8, 13, 3, 'rgba(10, 8, 7, 0.92)');
    ctx.font = `900 9.5px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#F2DFB4';
    ctx.fillText(hero ? hero.name : '名将', cx, y + size - 9.5);
  } else if (item.kind === 'troop') {
    const spec = TROOP_MAP[item.troopId];
    const copies = Math.max(1, item.copies || 1);
    const tier = getTroopTierByCopies(copies);
    const rar = RARITIES[TIER_RARITY[Math.min(4, tier - 1)]];
    const bgMap = { 1: '#221E1A', 2: '#1C2E28', 3: '#1E2A36', 4: '#321E2E', 5: '#4A2C12' };
    fillChamfer(ctx, x + 2.5, y + 2.5, size - 5, size - 5, 5, bgMap[tier] || '#221E1A');
    strokeChamfer(ctx, x + 2.5, y + 2.5, size - 5, size - 5, 5, canStarUp ? '#7CC4B2' : rar.color, 1.6);
    drawTroopMiniEmblem(ctx, item.troopId, cx, y + size * 0.4, size * 0.27, true);
    fillChamfer(ctx, x + 4, y + size - 16, size - 8, 13, 3, 'rgba(10, 8, 7, 0.92)');
    ctx.font = `800 9.5px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#EAE0C8';
    ctx.fillText(spec ? spec.name : '兵营', cx, y + size - 9.5);
  }

  if (canStarUp && !floating) {
    drawPillBadge(ctx, x + size - 24, y - 4, 26, 13, '★+', {
      bg: '#235A4E',
      border: '#A6E0CE',
      textColor: '#F5ECD8',
      fontSize: 8.5,
    });
  }
  ctx.restore();
}
