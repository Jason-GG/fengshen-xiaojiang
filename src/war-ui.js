// 《理想之城 · 都市争霸指挥中心》与 90 秒现代都市攻防战场 2.5D 渲染模块
// 支持 PvE 电脑城邦攻防双模式（6 座现代 AI 都市 + 迎战电脑突袭守城演习）与 PvP 真人全网对战！
import { FACILITY_MAP, ISO_TW, ISO_TH, MAX_GRID_SIZE } from './config.js';
import {
  TACTICAL_UNITS,
  TACTICAL_UNIT_MAP,
  COMMANDER_TACTICS,
  DEFENSE_TACTICS,
  getCityLeague,
  getAiRivalCities,
  summarizeCityDefense,
  getArmyCount,
  getMoraleMultiplier,
  REROLL_COST,
  computeVaultProtection,
} from './warfare.js';

const FONT = "'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', system-ui, sans-serif";

function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function isoDiamond(ctx, cx, cy, tw, th) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - th);
  ctx.lineTo(cx + tw, cy);
  ctx.lineTo(cx, cy + th);
  ctx.lineTo(cx - tw, cy);
  ctx.closePath();
}

// 纯 2.5D 等距战场坐标转换（独立于主地图 3D 视图状态，确保从 2.5D 或 3D 切入战场均 100% 精准居中与点选！）
export function battleGridToScreen(renderer, gx, gy, cam, H, W = renderer.W) {
  const vp = renderer.getViewport(H, W);
  const tw = ISO_TW * cam.zoom;
  const th = ISO_TH * cam.zoom;
  const sx = vp.cx + (gx - gy) * tw + cam.panX;
  const sy = vp.cy + (gx + gy - (MAX_GRID_SIZE - 1)) * th + cam.panY;
  return [sx, sy];
}

export function battleScreenToGridFloat(renderer, px, py, cam, H, W = renderer.W) {
  const vp = renderer.getViewport(H, W);
  const tw = ISO_TW * cam.zoom;
  const th = ISO_TH * cam.zoom;
  const dx = (px - vp.cx - cam.panX) / tw;
  const dy = (py - vp.cy - cam.panY) / th + (MAX_GRID_SIZE - 1);
  return { x: (dx + dy) * 0.5, y: (dy - dx) * 0.5 };
}

export function battleScreenToGrid(renderer, px, py, cam, H, W = renderer.W) {
  const f = battleScreenToGridFloat(renderer, px, py, cam, H, W);
  const gx = Math.round(f.x);
  const gy = Math.round(f.y);
  if (gx < 0 || gy < 0 || gx >= MAX_GRID_SIZE || gy >= MAX_GRID_SIZE) return null;
  return { x: gx, y: gy };
}

function getBattleVisibleRange(renderer, cam, H, W, margin = 3) {
  const corners = [
    battleScreenToGridFloat(renderer, -60, -90, cam, H, W),
    battleScreenToGridFloat(renderer, W + 60, -90, cam, H, W),
    battleScreenToGridFloat(renderer, -60, H + 140, cam, H, W),
    battleScreenToGridFloat(renderer, W + 60, H + 140, cam, H, W),
  ];
  let minGx = MAX_GRID_SIZE - 1;
  let maxGx = 0;
  let minGy = MAX_GRID_SIZE - 1;
  let maxGy = 0;
  for (const c of corners) {
    if (c.x < minGx) minGx = c.x;
    if (c.x > maxGx) maxGx = c.x;
    if (c.y < minGy) minGy = c.y;
    if (c.y > maxGy) maxGy = c.y;
  }
  return {
    minGx: Math.max(0, Math.floor(minGx) - margin),
    maxGx: Math.min(MAX_GRID_SIZE - 1, Math.ceil(maxGx) + margin),
    minGy: Math.max(0, Math.floor(minGy) - margin),
    maxGy: Math.min(MAX_GRID_SIZE - 1, Math.ceil(maxGy) + margin),
  };
}

function drawBattleRing(ctx, renderer, gx, gy, radius, color, cam, H, W) {
  const [sx, sy] = battleGridToScreen(renderer, gx, gy, cam, H, W);
  const rx = radius * ISO_TW * cam.zoom * 1.414;
  const ry = radius * ISO_TH * cam.zoom * 1.414;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(sx, sy, Math.max(4, rx), Math.max(2, ry), 0, 0, Math.PI * 2);
  ctx.fillStyle = `${color}1C`;
  ctx.fill();
  ctx.strokeStyle = `${color}AA`;
  ctx.lineWidth = 1.6;
  ctx.setLineDash([5, 4]);
  ctx.stroke();
  ctx.restore();
}

// =========================================================================
// 1. 《都市争霸指挥中心 · CITY CLASH COMMAND》四标签现代战术弹窗
// =========================================================================
export function renderWarRoomModal(renderer, ctx, game, H) {
  const W = renderer.W;
  const eng = game.engine;
  const war = eng.stats.war || {};
  const defInfo = war.defense || summarizeCityDefense([]);
  const league = war.league || getCityLeague(war.elo || 1000);
  const isWide = W >= 680;

  ctx.fillStyle = 'rgba(2, 6, 23, 0.84)';
  ctx.fillRect(0, 0, W, H);

  const mw = isWide ? Math.min(800, W - 24) : Math.min(462, W - 14);
  const mh = isWide ? Math.min(596, H - 18) : Math.min(760, H - 18);
  const mx = (W - mw) / 2;
  const my = (H - mh) / 2;

  roundRect(ctx, mx, my, mw, mh, 18);
  ctx.fillStyle = '#0B1324';
  ctx.fill();
  ctx.strokeStyle = 'rgba(14, 165, 233, 0.72)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // 顶部标题栏
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 ${isWide ? 18 : 15}px ${FONT}`;
  ctx.fillText(`${war.banner || '🏙'} 都市争霸指挥中心 · CITY CLASH`, mx + 18, my + 24, mw - 70);
  renderer._drawCloseBtn(ctx, mx + mw - 44, my + 10, () => game.closeOverlay());

  // 都市战网护照条
  const infoY = my + 42;
  const infoH = isWide ? 46 : 60;
  roundRect(ctx, mx + 14, infoY, mw - 28, infoH, 12);
  ctx.fillStyle = 'rgba(30, 41, 59, 0.94)';
  ctx.fill();
  ctx.strokeStyle = `${league.color}66`;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = league.color;
  ctx.font = `800 ${isWide ? 12 : 11}px ${FONT}`;
  ctx.fillText(
    `${league.badge} ${league.name} (Elo ${war.elo || 1000})  ·  ⚔ 战力 ${war.combatPower || 200}  ·  🪪 战码 ${war.cityId || ''}`,
    mx + 22,
    infoY + 16,
    mw - (isWide ? 175 : 152)
  );
  const shieldHrs = Math.ceil((war.shieldRemainingMs || 0) / 3600000);
  const moralePct = Math.round((getMoraleMultiplier(eng.stats.happiness) - 1) * 100);
  ctx.fillStyle = '#CBD5E1';
  ctx.font = `700 10.5px ${FONT}`;
  ctx.fillText(
    `📦 物资 ${war.warSupplies || 0} (+${war.dailySupplies || 12}/日) · 👥 编队 ${war.armyPop || 0}/${war.troopCap || 18} · 🏦 护财 ${Math.round((war.vaultProtectPct || 0.35) * 100)}% · 士气 ${moralePct >= 0 ? '+' : ''}${moralePct}%${shieldHrs > 0 ? ` · 🛡 护盾 ${shieldHrs}h` : ''}`,
    mx + 22,
    infoY + (isWide ? 34 : 38),
    mw - (isWide ? 175 : 152)
  );

  // 右侧全网同步 + 徽标切换按钮
  const syncW = isWide ? 76 : 64;
  const syncX = mx + mw - 20 - syncW;
  roundRect(ctx, syncX, infoY + (infoH - 30) / 2, syncW, 30, 8);
  ctx.fillStyle = game.warNet.online ? '#059669' : '#0284C7';
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 10.5px ${FONT}`;
  ctx.fillText('🌐 同步', syncX + syncW / 2, infoY + infoH / 2 + 0.5);
  renderer._addBtn(syncX, infoY + (infoH - 30) / 2, syncW, 30, '同步城邦', () => game.syncCityOnline({ silent: false }));

  const banW = 46;
  const banX = syncX - banW - 6;
  roundRect(ctx, banX, infoY + (infoH - 30) / 2, banW, 30, 8);
  ctx.fillStyle = '#334155';
  ctx.fill();
  ctx.fillStyle = '#F8FAFC';
  ctx.font = `800 11px ${FONT}`;
  ctx.fillText(`${war.banner || '🏙'}徽`, banX + banW / 2, infoY + infoH / 2 + 0.5);
  renderer._addBtn(banX, infoY + (infoH - 30) / 2, banW, 30, '切换军旗', () => game.cycleEmpireBanner());

  // 临时战损免费修复提示条（严格零永久毁城）
  let tabY = infoY + infoH + 8;
  if ((war.damagedCount || 0) > 0) {
    roundRect(ctx, mx + 14, tabY, mw - 28, 28, 8);
    ctx.fillStyle = 'rgba(180, 83, 9, 0.35)';
    ctx.fill();
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FDE68A';
    ctx.font = `700 10.5px ${FONT}`;
    ctx.fillText(`🔥 城市有 ${war.damagedCount} 处临时战损（绝不永久损毁，3日自动修复）`, mx + 22, tabY + 14.5, mw - 140);
    roundRect(ctx, mx + mw - 104, tabY + 4, 84, 20, 6);
    ctx.fillStyle = '#10B981';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 10px ${FONT}`;
    ctx.fillText('🛠 一键修复', mx + mw - 62, tabY + 14.5);
    renderer._addBtn(mx + mw - 104, tabY + 4, 84, 20, '一键修复战损', () => game.repairCityDamage());
    tabY += 34;
  }

  // 4 大清晰标签栏（电脑争霸 / 玩家对战 / 编队城防 / 战报天梯）
  const tabs = [
    { id: 'ai', label: '🤖 电脑争霸' },
    { id: 'pvp', label: '🌐 玩家对战' },
    { id: 'roster', label: `🎖 编队城防 (${war.armyCount || 0}/${war.garrisonCount || 0})` },
    { id: 'reports', label: `🏆 战报天梯 (${game.warInbox.length})` },
  ];
  const tGap = 6;
  const tW = Math.floor((mw - 28 - tGap * (tabs.length - 1)) / tabs.length);
  tabs.forEach((tb, i) => {
    const bx = mx + 14 + i * (tW + tGap);
    const active = game.warTab === tb.id;
    roundRect(ctx, bx, tabY, tW, 30, 9);
    ctx.fillStyle = active ? '#0284C7' : 'rgba(30, 41, 59, 0.9)';
    ctx.fill();
    ctx.strokeStyle = active ? '#7DD3FC' : 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = active ? 1.5 : 1;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${isWide ? 11.5 : 10}px ${FONT}`;
    ctx.fillText(tb.label, bx + tW / 2, tabY + 15.5, tW - 6);
    renderer._addBtn(bx, tabY, tW, 30, `征伐标签:${tb.id}`, () => game.setWarTab(tb.id));
  });

  const bodyY = tabY + 38;
  const footH = 42;
  const bodyH = my + mh - bodyY - footH - 10;

  // ---- TAB 1: 🤖 电脑争霸（6 座现代城防 AI 都市战役 + 三档迎战电脑攻城演习）----
  if (game.warTab === 'ai') {
    // 顶部横条：迎战 AI 电脑攻打我方城市（标准 / 精英 / 帝国总攻 5波！）
    const drillH = isWide ? 56 : 70;
    roundRect(ctx, mx + 14, bodyY, mw - 28, drillH, 12);
    ctx.fillStyle = 'rgba(12, 74, 110, 0.58)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#E0F2FE';
    ctx.font = `900 ${isWide ? 13 : 11.5}px ${FONT}`;
    ctx.fillText('🛡 守城保卫战 · 迎战 AI 电脑多波攻城（0损检验你的城防布局！）', mx + 24, bodyY + 17, mw - (isWide ? 316 : 40));
    ctx.fillStyle = '#94A3B8';
    ctx.font = `600 10px ${FONT}`;
    ctx.fillText(
      `当前城防：🧱防壁 ${defInfo.wallCount || 0} · 🚧闸门 ${defInfo.gateCount || 0} · 🗼哨戒 ${defInfo.sentryTurrets || 0} · 📡防空 ${defInfo.empTowers || 0} · 🚀导弹堡 ${defInfo.missileBatteries || 0} · 🚓警局 ${defInfo.policeTurrets || 0}`,
      mx + 24,
      bodyY + 35,
      mw - (isWide ? 316 : 40)
    );

    const dbW = isWide ? 90 : Math.floor((mw - 56) / 3);
    const dbH = 27;
    const dbY = isWide ? bodyY + 14 : bodyY + drillH - 31;
    const dGap = 6;
    const stdX = isWide ? mx + mw - 20 - dbW * 3 - dGap * 2 : mx + 22;
    const eltX = stdX + dbW + dGap;
    const invX = eltX + dbW + dGap;

    roundRect(ctx, stdX, dbY, dbW, dbH, 8);
    ctx.fillStyle = '#0284C7';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 10.5px ${FONT}`;
    ctx.fillText('🛡 标准守城', stdX + dbW / 2, dbY + dbH / 2 + 0.5);
    renderer._addBtn(stdX, dbY, dbW, dbH, '守城演习:standard', () => game.startAiDefenseDrill('standard'));

    roundRect(ctx, eltX, dbY, dbW, dbH, 8);
    ctx.fillStyle = '#DC2626';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('🔥 精英攻城', eltX + dbW / 2, dbY + dbH / 2 + 0.5);
    renderer._addBtn(eltX, dbY, dbW, dbH, '守城演习:elite', () => game.startAiDefenseDrill('elite'));

    roundRect(ctx, invX, dbY, dbW, dbH, 8);
    ctx.fillStyle = '#9333EA';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('💀 帝国总攻', invX + dbW / 2, dbY + dbH / 2 + 0.5);
    renderer._addBtn(invX, dbY, dbW, dbH, '守城演习:invasion', () => game.startAiDefenseDrill('invasion'));

    // 下方 6 座梯度现代 AI 电脑都市卡片网格
    const aiCities = getAiRivalCities();
    const clearedSet = new Set(war.clearedAiCities || []);
    const gridY = bodyY + drillH + 8;
    const gridH = bodyH - drillH - 8;

    if (isWide) {
      const cols = 3;
      const rows = 2;
      const cGap = 8;
      const cardW = Math.floor((mw - 28 - cGap * (cols - 1)) / cols);
      const cardH = Math.floor((gridH - cGap * (rows - 1)) / rows);
      aiCities.forEach((ai, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const cx = mx + 14 + col * (cardW + cGap);
        const cy = gridY + row * (cardH + cGap);
        _drawAiCityCard(renderer, ctx, game, ai, clearedSet.has(ai.cityId), cx, cy, cardW, cardH, true);
      });
    } else {
      const perPage = 3;
      const totalPages = Math.ceil(aiCities.length / perPage);
      const page = Math.max(0, Math.min(totalPages - 1, game.warAiPage || 0));
      const slice = aiCities.slice(page * perPage, (page + 1) * perPage);
      const navH = 26;
      const cGap = 7;
      const cardW = mw - 28;
      const cardH = Math.floor((gridH - navH - cGap * 2) / 3);
      slice.forEach((ai, i) => {
        const cy = gridY + i * (cardH + cGap);
        _drawAiCityCard(renderer, ctx, game, ai, clearedSet.has(ai.cityId), mx + 14, cy, cardW, cardH, false);
      });
      const navY = gridY + gridH - navH + 2;
      roundRect(ctx, mx + 14, navY, 84, 24, 7);
      ctx.fillStyle = page > 0 ? '#334155' : '#1E293B';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = page > 0 ? '#FFFFFF' : '#64748B';
      ctx.font = `800 10.5px ${FONT}`;
      ctx.fillText('◀ 上一页', mx + 56, navY + 12.5);
      renderer._addBtn(mx + 14, navY, 84, 24, 'AI上一页', () => { game.warAiPage = Math.max(0, page - 1); }, page <= 0);

      ctx.fillStyle = '#CBD5E1';
      ctx.font = `700 11px ${FONT}`;
      ctx.fillText(`AI 电脑都市 ${page + 1} / ${totalPages}`, mx + mw / 2, navY + 12.5);

      roundRect(ctx, mx + mw - 98, navY, 84, 24, 7);
      ctx.fillStyle = page < totalPages - 1 ? '#334155' : '#1E293B';
      ctx.fill();
      ctx.fillStyle = page < totalPages - 1 ? '#FFFFFF' : '#64748B';
      ctx.fillText('下一页 ▶', mx + mw - 56, navY + 12.5);
      renderer._addBtn(mx + mw - 98, navY, 84, 24, 'AI下一页', () => { game.warAiPage = Math.min(totalPages - 1, page + 1); }, page >= totalPages - 1);
    }
  } else if (game.warTab === 'pvp') {
    // ---- TAB 2: 🌐 真人玩家全网对战（±15% 公平战力匹配 + 好友战码切磋）----
    ctx.textAlign = 'left';
    ctx.fillStyle = '#94A3B8';
    ctx.font = `700 10.5px ${FONT}`;
    ctx.fillText(
      game.warStatusMsg || '匹配 ±15% 公平战力城市（20s 免费侦察，90s 现代攻城对抗）',
      mx + 16,
      bodyY + 8,
      mw - 32
    );
    const list = game.warOpponents || [];
    const cardY0 = bodyY + 24;
    const cGap = 8;
    const cols = isWide ? Math.min(3, Math.max(1, list.length)) : 1;
    const cardW = isWide ? Math.floor((mw - 28 - cGap * (cols - 1)) / cols) : mw - 28;
    const cardH = isWide ? bodyH - 28 : Math.min(132, Math.floor((bodyH - 26 - cGap * 2) / 3));

    list.slice(0, 3).forEach((opp, idx) => {
      const cx = isWide ? mx + 14 + idx * (cardW + cGap) : mx + 14;
      const cy = isWide ? cardY0 : cardY0 + idx * (cardH + cGap);
      const oppLg = getCityLeague(opp.elo || 1000);
      const garCnt = getArmyCount(opp.garrison);
      const dSum = summarizeCityDefense(opp.buildings || []);
      const vPct = Math.round(computeVaultProtection(opp.buildings || []) * 100);

      roundRect(ctx, cx, cy, cardW, cardH, 13);
      ctx.fillStyle = opp.isNpc ? 'rgba(30, 41, 59, 0.92)' : 'rgba(12, 58, 78, 0.94)';
      ctx.fill();
      ctx.strokeStyle = opp.isNpc ? 'rgba(56, 189, 248, 0.42)' : 'rgba(52, 211, 153, 0.78)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = opp.isNpc ? '#7DD3FC' : '#6EE7B7';
      ctx.font = `800 10px ${FONT}`;
      ctx.fillText(opp.isNpc ? '🤖 AI 电脑补位都市' : '🌐 全网真人玩家都市', cx + 12, cy + 16);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 ${isWide ? 14 : 13}px ${FONT}`;
      ctx.fillText(`${opp.banner || '🏙'} ${opp.cityName}`, cx + 12, cy + 36, cardW - 24);

      ctx.fillStyle = oppLg.color;
      ctx.font = `800 11px ${FONT}`;
      ctx.fillText(`${oppLg.badge} ${oppLg.name} · Elo ${opp.elo || 1000} · ⚔ ${opp.power || 300}`, cx + 12, cy + 56, cardW - 24);

      ctx.fillStyle = '#CBD5E1';
      ctx.font = `600 10.5px ${FONT}`;
      ctx.fillText(
        `🧱墙 ${dSum.wallCount || 0} · 🗼塔 ${dSum.turretTotal} · 🚀导弹 ${dSum.missileBatteries || 0} · 🛡守军 ${garCnt}`,
        cx + 12,
        cy + 76,
        cardW - 24
      );

      if (isWide) {
        const estCash = Math.round(Math.max(0, (opp.cash - 350) * (1 - vPct / 100) * 0.18));
        const estSup = Math.round(Math.max(0, (opp.warSupplies - 30) * (1 - vPct / 100) * 0.18));
        ctx.fillStyle = '#A7F3D0';
        ctx.font = `700 10.5px ${FONT}`;
        ctx.fillText(`💰 预计战利：约 $${estCash} · 📦${estSup}（护财 ${vPct}%）`, cx + 12, cy + 98, cardW - 24);
        ctx.fillStyle = '#94A3B8';
        ctx.font = `600 10px ${FONT}`;
        ctx.fillText(`🪪 战码：${opp.cityId} · Lv.${opp.mayorTier || 1} 市长`, cx + 12, cy + 118, cardW - 24);
        if (opp.intelTip) {
          ctx.fillStyle = '#FDE68A';
          ctx.font = `600 10px ${FONT}`;
          ctx.fillText(`💡 ${opp.intelTip}`, cx + 12, cy + 140, cardW - 24);
        }
      }

      const atkBtnY = isWide ? cy + cardH - 44 : cy + cardH - 34;
      const atkBtnX = isWide ? cx + 12 : cx + cardW - 116;
      const atkBtnW = isWide ? cardW - 24 : 104;
      const atkBtnH = isWide ? 34 : 26;
      roundRect(ctx, atkBtnX, atkBtnY, atkBtnW, atkBtnH, 9);
      ctx.fillStyle = '#0EA5E9';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 12px ${FONT}`;
      ctx.fillText('⚔ 侦察出征', atkBtnX + atkBtnW / 2, atkBtnY + atkBtnH / 2 + 0.5);
      renderer._addBtn(atkBtnX, atkBtnY, atkBtnW, atkBtnH, `出征:${opp.cityId}`, () =>
        game.startSiegeAgainst(opp, { friendly: false })
      );
    });
  } else if (game.warTab === 'roster') {
    // ---- TAB 3: 🎖 五大现代军团编成 & 城防工事实力总览（含一键整编 & 兵营/装甲厂科技增益）----
    const stripH = isWide ? 44 : 58;
    roundRect(ctx, mx + 14, bodyY, mw - 28, stripH, 10);
    ctx.fillStyle = 'rgba(15, 36, 60, 0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    const tech = defInfo.techBonus || { infantryMult: 1, armorMult: 1, barracksLv: 0, depotLv: 0 };
    const infPct = Math.round((tech.infantryMult - 1) * 100);
    const armPct = Math.round((tech.armorMult - 1) * 100);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#7DD3FC';
    ctx.font = `800 10px ${FONT}`;
    ctx.fillText(
      `🛡 城防工事：🧱防壁 ${defInfo.wallCount || 0} · 🗼哨戒 ${defInfo.sentryTurrets || 0} · 📡防空 ${defInfo.empTowers || 0} · 🚀导弹堡 ${defInfo.missileBatteries || 0} · 🏦金库 ${defInfo.armoredVaults || 0}`,
      mx + 22,
      bodyY + 14,
      mw - (isWide ? 245 : 38)
    );
    ctx.fillStyle = '#6EE7B7';
    ctx.font = `700 9.8px ${FONT}`;
    ctx.fillText(
      `🎖 兵营×${defInfo.barracksCount || 0}(步兵+${infPct}%) · 装甲厂×${defInfo.armorDepots || 0}(重装+${armPct}%) · 指挥部×${defInfo.commandHqs || 0}${defInfo.hasOrbitalRelay ? ' · 🛰轨道就绪' : ''}`,
      mx + 22,
      bodyY + (isWide ? 31 : 30),
      mw - (isWide ? 245 : 38)
    );

    const quickW = isWide ? 104 : 108;
    const mapBtnW = isWide ? 94 : 96;
    const btnRowY = isWide ? bodyY + (stripH - 26) / 2 : bodyY + stripH - 25;
    const mapBtnX = mx + mw - 20 - mapBtnW;
    const quickX = mapBtnX - quickW - 6;

    roundRect(ctx, quickX, btnRowY, quickW, 24, 7);
    ctx.fillStyle = '#059669';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 10px ${FONT}`;
    ctx.fillText('⚡ 一键整编军团', quickX + quickW / 2, btnRowY + 12.5);
    renderer._addBtn(quickX, btnRowY, quickW, 24, '一键整编军团', () => game.quickRecruitArmy(false));

    roundRect(ctx, mapBtnX, btnRowY, mapBtnW, 24, 7);
    ctx.fillStyle = '#0D9488';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('🗺 城防态势图', mapBtnX + mapBtnW / 2, btnRowY + 12.5);
    renderer._addBtn(mapBtnX, btnRowY, mapBtnW, 24, '查看城防图', () => game.openDefenseOverlay());

    const unlocked = eng.getUnlockedUnits();
    const listY = bodyY + stripH + 6;
    const rowH = Math.floor((bodyH - stripH - 8) / TACTICAL_UNITS.length);
    TACTICAL_UNITS.forEach((u, idx) => {
      const ry = listY + idx * rowH;
      const canRec = !!unlocked[u.id];
      const expCnt = eng.army[u.id] || 0;
      const garCnt = eng.garrison[u.id] || 0;

      roundRect(ctx, mx + 14, ry, mw - 28, rowH - 5, 10);
      ctx.fillStyle = canRec ? 'rgba(30, 41, 59, 0.94)' : 'rgba(15, 23, 42, 0.72)';
      ctx.fill();
      ctx.strokeStyle = canRec ? `${u.color}88` : 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 ${isWide ? 12.5 : 11.5}px ${FONT}`;
      ctx.fillText(`${u.icon} ${u.name}`, mx + 22, ry + 15);
      ctx.fillStyle = '#FDE68A';
      ctx.font = `700 10px ${FONT}`;
      ctx.fillText(`$${u.costCash} · 📦${u.costSupplies} · 👥${u.popCost}`, mx + (isWide ? 142 : 126), ry + 15, mw - 360);

      ctx.fillStyle = canRec ? '#94A3B8' : '#FCA5A5';
      ctx.font = `600 9.5px ${FONT}`;
      ctx.fillText(canRec ? u.roleDesc : `🔒 ${u.unlockHint}`, mx + 22, ry + 32, mw - (isWide ? 286 : 216));

      ctx.fillStyle = '#E2E8F0';
      ctx.font = `800 10.5px ${FONT}`;
      ctx.fillText(`⚔ 远征 ${expCnt}   🛡 守备 ${garCnt}`, mx + 22, ry + Math.min(rowH - 12, 48));

      const bw = isWide ? 56 : 44;
      const bh = 24;
      const by = ry + Math.floor((rowH - 5 - bh) / 2);
      const rx = mx + mw - 20;
      const actions = [
        { lbl: '+远征', id: `招募远征:${u.id}`, col: canRec ? '#0EA5E9' : '#334155', dis: !canRec, fn: () => game.recruitArmyUnit(u.id, false, 1) },
        { lbl: '+5', id: `招募五支:${u.id}`, col: canRec ? '#0284C7' : '#334155', dis: !canRec, fn: () => game.recruitArmyUnit(u.id, false, 5) },
        { lbl: '+守备', id: `招募守城:${u.id}`, col: canRec ? '#10B981' : '#334155', dis: !canRec, fn: () => game.recruitArmyUnit(u.id, true, 1) },
        { lbl: '⇄调防', id: `调防:${u.id}`, col: expCnt > 0 || garCnt > 0 ? '#475569' : '#1E293B', dis: expCnt <= 0 && garCnt <= 0, fn: () => game.transferArmyUnit(u.id, expCnt > 0 ? 'toGarrison' : 'toArmy') },
      ];
      actions.forEach((act, ai) => {
        const ax = rx - (actions.length - ai) * (bw + 4) + 4;
        roundRect(ctx, ax, by, bw, bh, 7);
        ctx.fillStyle = act.col;
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.fillStyle = act.dis ? '#64748B' : '#FFFFFF';
        ctx.font = `800 10px ${FONT}`;
        ctx.fillText(act.lbl, ax + bw / 2, by + bh / 2 + 0.5);
        renderer._addBtn(ax, by, bw, bh, act.id, act.fn, act.dis);
      });
    });
  } else if (game.warTab === 'reports') {
    // ---- TAB 4: 🏆 战报复仇 & 世界都市天梯 ----
    if (isWide) {
      const colGap = 10;
      const leftW = Math.floor((mw - 28 - colGap) * 0.54);
      const rightW = mw - 28 - colGap - leftW;
      _drawReportsList(renderer, ctx, game, mx + 14, bodyY, leftW, bodyH);
      _drawLeaderboardList(ctx, game, war, mx + 14 + leftW + colGap, bodyY, rightW, bodyH);
    } else {
      const subW = Math.floor((mw - 34) / 2);
      const isLadder = game.warReportsSub === 'ladder';
      roundRect(ctx, mx + 14, bodyY, subW, 26, 7);
      ctx.fillStyle = !isLadder ? '#0EA5E9' : '#1E293B';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 11px ${FONT}`;
      ctx.fillText(`📜 战报复仇 (${game.warInbox.length})`, mx + 14 + subW / 2, bodyY + 13.5);
      renderer._addBtn(mx + 14, bodyY, subW, 26, '战报子栏:inbox', () => game.setWarReportsSub('inbox'));

      roundRect(ctx, mx + 20 + subW, bodyY, subW, 26, 7);
      ctx.fillStyle = isLadder ? '#0EA5E9' : '#1E293B';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('🏆 世界都市天梯', mx + 20 + subW + subW / 2, bodyY + 13.5);
      renderer._addBtn(mx + 20 + subW, bodyY, subW, 26, '战报子栏:ladder', () => game.setWarReportsSub('ladder'));

      if (isLadder) _drawLeaderboardList(ctx, game, war, mx + 14, bodyY + 34, mw - 28, bodyH - 34);
      else _drawReportsList(renderer, ctx, game, mx + 14, bodyY + 34, mw - 28, bodyH - 34);
    }
  }

  // 底部常驻快捷按钮条
  const footY = my + mh - footH - 4;
  const fBtns = [
    { label: `🔄 换一批玩家 (-$${REROLL_COST})`, id: '换一批对手', col: '#334155', fn: () => { game.warTab = 'pvp'; game.refreshMatchmaking({ paid: true }); } },
    { label: '🤝 战码好友切磋', id: '战码约战', col: '#0284C7', fn: () => game.promptFriendChallenge() },
    { label: '🏗 建造城防工事/兵营', id: '前往军政建造', col: '#DC2626', fn: () => game.openDefenseBuild('defense_wall') },
  ];
  const fGap = 8;
  const fW = Math.floor((mw - 28 - fGap * (fBtns.length - 1)) / fBtns.length);
  fBtns.forEach((fb, i) => {
    const fx = mx + 14 + i * (fW + fGap);
    roundRect(ctx, fx, footY, fW, 34, 10);
    ctx.fillStyle = fb.col;
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${isWide ? 11.5 : 10}px ${FONT}`;
    ctx.fillText(fb.label, fx + fW / 2, footY + 17.5, fW - 8);
    renderer._addBtn(fx, footY, fW, 34, fb.id, fb.fn);
  });
}

function _drawAiCityCard(renderer, ctx, game, ai, cleared, cx, cy, cardW, cardH, isWide) {
  const lg = getCityLeague(ai.elo || 1000);
  const dSum = summarizeCityDefense(ai.buildings || []);
  const garCnt = getArmyCount(ai.garrison);

  roundRect(ctx, cx, cy, cardW, cardH, 12);
  ctx.fillStyle = cleared ? 'rgba(15, 42, 46, 0.92)' : 'rgba(22, 33, 52, 0.94)';
  ctx.fill();
  ctx.strokeStyle = cleared ? 'rgba(52, 211, 153, 0.6)' : 'rgba(148, 163, 184, 0.34)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = cleared ? '#6EE7B7' : '#38BDF8';
  ctx.font = `800 9.5px ${FONT}`;
  ctx.fillText(ai.archetype || `Lv.${ai.mayorTier} 现代都市`, cx + 10, cy + 14, cardW - 76);

  ctx.textAlign = 'right';
  ctx.fillStyle = cleared ? '#34D399' : '#FDE047';
  ctx.font = `800 9.5px ${FONT}`;
  ctx.fillText(cleared ? '✓ 已首破' : `🎁首胜+$${ai.firstClearCash || 400}`, cx + cardW - 10, cy + 14);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 ${isWide ? 13 : 12.5}px ${FONT}`;
  ctx.fillText(`${ai.banner || '🏙'} ${ai.cityName}`, cx + 10, cy + 32, cardW - 20);

  ctx.fillStyle = lg.color;
  ctx.font = `800 10.5px ${FONT}`;
  ctx.fillText(`${lg.badge} 战力 ${ai.power} · Elo ${ai.elo} · 🛡守军 ${garCnt}`, cx + 10, cy + 49, cardW - 20);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = `600 10px ${FONT}`;
  ctx.fillText(
    `🧱墙 ${dSum.wallCount || 0} · 🗼塔 ${dSum.sentryTurrets || 0} · 📡防空 ${dSum.empTowers || 0} · 🚀导弹 ${dSum.missileBatteries || 0}`,
    cx + 10,
    cy + 66,
    cardW - (isWide ? 20 : 112)
  );

  if (ai.intelTip && (isWide || cardH >= 96)) {
    ctx.fillStyle = '#FDE68A';
    ctx.font = `600 9.5px ${FONT}`;
    ctx.fillText(`💡 ${ai.intelTip}`, cx + 10, cy + (isWide ? 84 : 84), cardW - (isWide ? 20 : 112));
  }

  const bw = isWide ? cardW - 20 : 92;
  const bh = isWide ? 28 : 26;
  const bx = isWide ? cx + 10 : cx + cardW - bw - 10;
  const by = isWide ? cy + cardH - bh - 9 : cy + cardH - bh - 9;
  roundRect(ctx, bx, by, bw, bh, 8);
  ctx.fillStyle = '#0EA5E9';
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 11px ${FONT}`;
  ctx.fillText('⚔ 出征攻城', bx + bw / 2, by + bh / 2 + 0.5);
  renderer._addBtn(bx, by, bw, bh, `出征:${ai.cityId}`, () =>
    game.startSiegeAgainst(ai, { friendly: false })
  );
}

function _drawReportsList(renderer, ctx, game, x, y, w, h) {
  ctx.textAlign = 'left';
  ctx.fillStyle = '#94A3B8';
  ctx.font = `800 11px ${FONT}`;
  ctx.fillText('📜 近期攻防战报与 48h 复仇', x + 4, y + 10);

  const logs = game.warInbox || [];
  const startY = y + 20;
  const availH = h - 20;
  if (!logs.length) {
    roundRect(ctx, x, startY, w, availH, 10);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.55)';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94A3B8';
    ctx.font = `700 12px ${FONT}`;
    ctx.fillText('暂无战报，去「电脑争霸」或「玩家对战」打响第一战！', x + w / 2, startY + availH / 2, w - 20);
    return;
  }

  const show = logs.slice(0, 6);
  const rh = Math.min(54, Math.floor(availH / Math.max(1, show.length)));
  show.forEach((rep, i) => {
    const ry = startY + i * rh;
    const isDef = rep.role === 'defender';
    const isDrill = rep.mode === 'defense';
    const starsTxt = '★'.repeat(rep.stars || 0) + '☆'.repeat(Math.max(0, 3 - (rep.stars || 0)));
    const eloD = isDef ? rep.defenderEloDelta ?? rep.eloDelta ?? 0 : rep.attackerEloDelta ?? rep.eloDelta ?? 0;

    roundRect(ctx, x, ry, w, rh - 5, 9);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = isDrill ? '#34D399' : isDef ? '#38BDF8' : '#FCA5A5';
    ctx.font = `800 11px ${FONT}`;
    ctx.fillText(
      `${isDrill ? '🛡 守城演习' : isDef ? '🛡 守城' : '⚔ 攻城'} · ${isDef ? rep.attackerName : rep.defenderName}  ${starsTxt} (${rep.destructionPct}%)`,
      x + 10,
      ry + 16,
      w - 135
    );
    ctx.fillStyle = '#CBD5E1';
    ctx.font = `600 9.5px ${FONT}`;
    ctx.fillText(
      isDrill
        ? `演习嘉奖 +$${rep.lootCash || 0} / 📦${rep.lootSupplies || 0}（零战损）`
        : rep.friendly
          ? '好友切磋（0 战损）'
          : `战利 $${rep.lootCash || 0} / 📦${rep.lootSupplies || 0} · Elo ${eloD >= 0 ? '+' : ''}${eloD}`,
      x + 10,
      ry + 34,
      w - 135
    );

    let rightCursor = x + w - 8;
    if (rep.canRevenge) {
      rightCursor -= 56;
      roundRect(ctx, rightCursor, ry + 10, 54, 24, 6);
      ctx.fillStyle = '#DC2626';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 10px ${FONT}`;
      ctx.fillText('🔥复仇', rightCursor + 27, ry + 22.5);
      renderer._addBtn(rightCursor, ry + 10, 54, 24, `复仇:${rep.battleId}`, () =>
        game.challengeByWarCode(rep.attackerId, { friendly: false, revengeOf: rep.battleId })
      );
      rightCursor -= 4;
    }
    if (rep.replay && rep.replay.defenderSnapshot?.buildings) {
      rightCursor -= 56;
      roundRect(ctx, rightCursor, ry + 10, 54, 24, 6);
      ctx.fillStyle = '#0284C7';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 10px ${FONT}`;
      ctx.fillText('▶回放', rightCursor + 27, ry + 22.5);
      renderer._addBtn(rightCursor, ry + 10, 54, 24, `回放:${rep.battleId}`, () =>
        game.startSiegeAgainst(rep.replay.defenderSnapshot, { friendly: true, replay: { ...rep.replay, seed: rep.seed } })
      );
    }
  });
}

function _drawLeaderboardList(ctx, game, war, x, y, w, h) {
  ctx.textAlign = 'left';
  ctx.fillStyle = '#94A3B8';
  ctx.font = `800 11px ${FONT}`;
  ctx.fillText('🏆 世界现代都市争霸榜', x + 4, y + 10);

  const leaders = (game.warLeaderboard || []).slice(0, 8);
  const startY = y + 20;
  const availH = h - 20;
  const rh = Math.min(40, Math.floor(availH / Math.max(1, leaders.length)));
  leaders.forEach((ld, idx) => {
    const ry = startY + idx * rh;
    const lg = getCityLeague(ld.elo || 1000);
    const isSelf = ld.cityId === war.cityId;
    roundRect(ctx, x, ry, w, rh - 4, 8);
    ctx.fillStyle = isSelf ? 'rgba(14, 116, 144, 0.5)' : 'rgba(30, 41, 59, 0.88)';
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = idx < 3 ? '#FDE047' : '#94A3B8';
    ctx.font = `900 11.5px ${FONT}`;
    ctx.fillText(`#${idx + 1}`, x + 10, ry + (rh - 4) / 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 11.5px ${FONT}`;
    ctx.fillText(`${ld.banner || '🏙'} ${ld.cityName}${isSelf ? '（我）' : ''}`, x + 38, ry + (rh - 4) / 2, w - 165);
    ctx.textAlign = 'right';
    ctx.fillStyle = lg.color;
    ctx.font = `800 10.5px ${FONT}`;
    ctx.fillText(`${lg.badge} ${ld.elo} · ⚔${ld.power}`, x + w - 10, ry + (rh - 4) / 2);
  });
}

// =========================================================================
// 2. 90 秒现代都市实时攻防战场渲染与双模式战术 HUD（进攻 + AI 守城演习）
// =========================================================================
export function renderSiegeBattle(renderer, ctx, game, H) {
  const W = renderer.W;
  const battle = game.battle;
  const cam = game.battleCam;
  const t = game.vfx.time || 0;
  const tw = ISO_TW * cam.zoom;
  const th = ISO_TH * cam.zoom;
  const isDefense = battle.mode === 'defense';

  // 现代科技夜海深蓝背景
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#071B2E');
  bg.addColorStop(1, '#0E2E4A');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const vis = getBattleVisibleRange(renderer, cam, H, W, 3);
  const roadMap = new Map();
  for (const b of battle.defender.buildings || []) {
    const d = FACILITY_MAP[b.id];
    if (d?.isRoad || d?.isTrack) roadMap.set(`${b.x},${b.y}`, b);
  }

  // 1) 绘制真实 48×48 现代城市地形、公路/高速、跨河大桥与部署高亮
  for (let sum = vis.minGx + vis.minGy; sum <= vis.maxGx + vis.maxGy; sum++) {
    const xStart = Math.max(vis.minGx, sum - vis.maxGy);
    const xEnd = Math.min(vis.maxGx, sum - vis.minGy);
    for (let gx = xStart; gx <= xEnd; gx++) {
      const gy = sum - gx;
      const unlocked = battle._isUnlocked(gx, gy);
      const ter = battle._terrainAt(gx, gy);
      const [sx, sy] = battleGridToScreen(renderer, gx, gy, cam, H, W);

      isoDiamond(ctx, sx, sy, tw * 1.01, th * 1.01);
      if (ter === 'water') ctx.fillStyle = unlocked ? '#0EA5E9' : '#0B4F78';
      else if (ter === 'sand') ctx.fillStyle = unlocked ? '#EAB308' : '#78663B';
      else if (ter === 'hill') ctx.fillStyle = unlocked ? '#3F8E47' : '#234C2B';
      else ctx.fillStyle = unlocked ? '#6BBF59' : '#2E5B3A';
      ctx.fill();

      if (unlocked && !battle.isReplay && battle.phase !== 'finished') {
        if (!isDefense && battle.deployTileSet.has(`${gx},${gy}`)) {
          const pulse = 0.25 + 0.22 * Math.sin(t * 4.5 + (gx + gy) * 0.4);
          isoDiamond(ctx, sx, sy, tw * 0.9, th * 0.9);
          ctx.fillStyle = ter === 'sand' ? `rgba(250, 204, 21, ${pulse})` : `rgba(52, 211, 153, ${pulse})`;
          ctx.fill();
          ctx.strokeStyle = ter === 'sand' ? 'rgba(254, 240, 138, 0.78)' : 'rgba(110, 231, 183, 0.68)';
          ctx.lineWidth = 1;
          ctx.stroke();
        } else if (isDefense && battle.deployTileSet.has(`${gx},${gy}`)) {
          // 守城演习中用红色虚警标出 AI 敌军可能入境的边界与海滩！
          const pulse = 0.18 + 0.14 * Math.sin(t * 5 + (gx + gy) * 0.3);
          isoDiamond(ctx, sx, sy, tw * 0.88, th * 0.88);
          ctx.fillStyle = `rgba(244, 63, 94, ${pulse})`;
          ctx.fill();
        }
      }

      const rObj = roadMap.get(`${gx},${gy}`);
      if (rObj) {
        renderer._drawRoad(ctx, sx, sy, tw, th, rObj.roadMask || 15, rObj.id, 0, false, !!rObj.isBridge, 0, false, gx, gy);
      }
    }
  }

  // 2) 侦察 / 布防阶段：显示现代城市防务覆盖环（哨戒塔/防空塔/导弹堡/战略指挥部/警局/聚变/消防/医院）
  if (battle.phase === 'scout' || isDefense) {
    for (const tg of battle.targets) {
      if (tg.destroyed) continue;
      if (tg.isTower) {
        const ringCol = tg.isAntiAir ? '#A855F7' : tg.role === 'missile' ? '#F97316' : tg.splashRadius > 0 ? '#06B6D4' : '#EF4444';
        drawBattleRing(ctx, renderer, tg.cx, tg.cy, tg.attackRange, ringCol, cam, H, W);
      } else if (battle.phase === 'scout' && tg.isCommandAura) {
        drawBattleRing(ctx, renderer, tg.cx, tg.cy, tg.auraRadius, '#3B82F6', cam, H, W);
      } else if (battle.phase === 'scout' && tg.isRepairHub) {
        drawBattleRing(ctx, renderer, tg.cx, tg.cy, tg.armorRadius, '#F59E0B', cam, H, W);
      } else if (battle.phase === 'scout' && tg.isHealHub) {
        drawBattleRing(ctx, renderer, tg.cx, tg.cy, tg.healRadius, '#FB7185', cam, H, W);
      }
    }
  }

  // 3) 按等距深度绘制所有现代城市建筑目标（附血条、电站闪电标、EMP 瘫痪标）
  const sortedTargets = battle.targets.slice().sort((a, b) => a.cx + a.cy - (b.cx + b.cy));
  for (const tg of sortedTargets) {
    const [sx, sy] = battleGridToScreen(renderer, tg.cx, tg.cy, cam, H, W);
    if (tg.destroyed) {
      isoDiamond(ctx, sx, sy, tw * tg.fw * 0.72, th * tg.fh * 0.72);
      ctx.fillStyle = 'rgba(30, 41, 59, 0.74)';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.font = `700 ${Math.max(10, Math.round(13 * cam.zoom))}px ${FONT}`;
      ctx.fillText('💥', sx, sy - 4 * cam.zoom);
      continue;
    }
    renderer._drawFacility(
      ctx,
      sx,
      sy,
      tw,
      th,
      { id: tg.id, level: tg.level, cleanTech: tg.cleanTech, wallMask: tg.wallMask || 0, roadMask: tg.roadMask || 0 },
      0,
      t,
      false,
      false,
      tg.x,
      tg.y
    );

    const showBar = tg.hp < tg.maxHp || tg.isHall || tg.isTower || tg.isPower || tg.isRepairHub || tg.isHealHub;
    if (showBar) {
      const bw = Math.max(24, 34 * cam.zoom);
      const by = sy - (tg.isHall || tg.isTower ? 46 : 32) * cam.zoom;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
      ctx.fillRect(sx - bw / 2, by, bw, 4.5);
      ctx.fillStyle = tg.isHall
        ? '#FBBF24'
        : tg.isTower
          ? '#EF4444'
          : tg.isPower
            ? '#38BDF8'
            : tg.isRepairHub
              ? '#F59E0B'
              : '#34D399';
      ctx.fillRect(sx - bw / 2, by, Math.max(2, bw * (tg.hp / Math.max(1, tg.maxHp))), 4.5);

      // 关键战术节点图标微标
      let tagIcon = '';
      if (tg.stunLeft > 0) tagIcon = '⚡EMP';
      else if (tg.isPower) tagIcon = '⚡';
      else if (tg.isRepairHub) tagIcon = '🚒';
      else if (tg.isHealHub) tagIcon = '🏥';
      if (tagIcon) {
        ctx.textAlign = 'center';
        ctx.fillStyle = tg.stunLeft > 0 ? '#F43F5E' : '#E0F2FE';
        ctx.font = `800 ${Math.max(8.5, Math.round(10 * cam.zoom))}px ${FONT}`;
        ctx.fillText(tagIcon, sx, by - 5);
      }
    }
  }

  // 4) 绘制活跃现代战术编队与血条
  const aliveUnits = battle.units.filter((u) => u.alive).sort((a, b) => a.x + a.y - (b.x + b.y));
  for (const u of aliveUnits) {
    const [ux, uy] = battleGridToScreen(renderer, u.x, u.y, cam, H, W);
    const uDef = TACTICAL_UNIT_MAP[u.id] || TACTICAL_UNITS[0];
    const r = Math.max(6, (u.id === 'railgun' ? 11 : 8.5) * cam.zoom);
    const flyLift = u.canFlyWater ? 11 * cam.zoom : 0;
    const bob = Math.abs(Math.sin(t * 9 + u.uid)) * 2.5 * cam.zoom + flyLift;

    // 战术光环
    if (u.side === 'attacker' && battle.tacticActive.holo_shield > 0 && (u.id === 'vanguard' || u.id === 'railgun')) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ux, uy - bob - r * 0.4, r + 4, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (u.side === 'attacker' && battle.tacticActive.overdrive > 0) {
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.88)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(ux, uy - bob - r * 0.4, r + 6, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (u.slowLeft > 0) {
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ux, uy - bob - r * 0.4, r + 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
    ctx.beginPath();
    ctx.ellipse(ux, uy + 2, r * 0.9, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    // 进攻方（攻城时我方为暖色/专属色，守城时来犯 AI 为绯红），守方为青蓝
    const fillCol = isDefense
      ? u.side === 'defender'
        ? uDef.color
        : '#E11D48'
      : u.side === 'attacker'
        ? uDef.color
        : '#2563EB';
    ctx.fillStyle = fillCol;
    ctx.beginPath();
    ctx.arc(ux, uy - bob - r * 0.4, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = (isDefense ? u.side === 'defender' : u.side === 'attacker') ? '#E0F2FE' : '#FECDD3';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = `700 ${Math.max(9, Math.round(r * 1.15))}px ${FONT}`;
    ctx.fillText(uDef.icon, ux, uy - bob - r * 0.35);

    const hbw = Math.max(16, r * 2.2);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
    ctx.fillRect(ux - hbw / 2, uy - bob - r * 1.75, hbw, 3.2);
    ctx.fillStyle = (isDefense ? u.side === 'defender' : u.side === 'attacker') ? '#4ADE80' : '#FB7185';
    ctx.fillRect(ux - hbw / 2, uy - bob - r * 1.75, Math.max(1, hbw * (u.hp / Math.max(1, u.maxHp))), 3.2);
  }

  // 5) 绘制现代脉冲/导弹/防空弧光/等离子/电磁重炮弹道与爆破/轨道打击/EMP 特效
  for (const p of battle.projectiles) {
    const prog = 1 - p.ttl / Math.max(0.05, p.maxTtl);
    const px = p.x + (p.tx - p.x) * prog;
    const py = p.y + (p.ty - p.y) * prog;
    const [sx, sy] = battleGridToScreen(renderer, px, py, cam, H, W);
    const arc =
      Math.sin(prog * Math.PI) *
      (p.kind === 'missile' ? 42 : p.kind === 'plasma' ? 28 : p.kind === 'rail' ? 10 : 12) *
      cam.zoom;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(
      sx,
      sy - arc,
      p.kind === 'missile' ? 5.2 : p.kind === 'plasma' ? 4.8 : p.kind === 'rail' ? 3.8 : 2.6,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  for (const fx of battle.tacticFx) {
    const [sx, sy] = battleGridToScreen(renderer, fx.x, fx.y, cam, H, W);
    if (fx.type === 'breach') {
      const rad = (0.45 - Math.min(0.45, fx.ttl)) * 48 + 10;
      ctx.strokeStyle = '#F97316';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, sy - 6, rad, 0, Math.PI * 2);
      ctx.stroke();
    } else if (fx.type === 'orbital') {
      // 轨道精准打击：天降高能激光光柱 + EMP 震荡环
      ctx.save();
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.85)';
      ctx.lineWidth = Math.max(4, 14 * (fx.ttl / 1.8));
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, sy);
      ctx.stroke();
      const rad = (1.8 - fx.ttl) * 38 + 14;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, sy, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (fx.type === 'emp_wave' || fx.type === 'repair_wave' || fx.type === 'brownout') {
      const rad = (2.0 - Math.min(2, fx.ttl)) * 90 + 24;
      ctx.strokeStyle = fx.color || '#A855F7';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, sy, rad, 0, Math.PI * 2);
      ctx.stroke();
    } else if (fx.type === 'repair' || fx.type === 'heal' || fx.type === 'dispatch') {
      ctx.strokeStyle = fx.color || '#34D399';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy - 8, 14 + (1 - fx.ttl) * 10, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // 6) 顶部现代战术战况 HUD（含实时电网完好率与瘫痪警报！）
  const topW = Math.min(W - 18, 790);
  const topX = (W - topW) / 2;
  roundRect(ctx, topX, 10, topW, 50, 13);
  ctx.fillStyle = 'rgba(11, 19, 36, 0.94)';
  ctx.fill();
  ctx.strokeStyle = battle.powerBrownout ? '#F59E0B' : isDefense ? 'rgba(56, 189, 248, 0.78)' : 'rgba(14, 165, 233, 0.72)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const phaseTxt = battle.isReplay
    ? `▶ 确定性回放 ${Math.ceil(battle.battleLeft)}s`
    : isDefense
      ? battle.phase === 'scout'
        ? `🛡 警报 ${Math.ceil(battle.scoutLeft)}s（点击街道空降守军）`
        : `🛡 坚守倒计时 ${Math.ceil(battle.battleLeft)}s（点击街道派兵拦截）`
      : battle.phase === 'scout'
        ? `🔭 侦察 ${Math.ceil(battle.scoutLeft)}s（点击绿/金边部署特遣队）`
        : `⚔ 攻城倒计时 ${Math.ceil(battle.battleLeft)}s`;

  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 13px ${FONT}`;
  ctx.fillText(
    isDefense ? `🛡 守卫 ${battle.defender.cityName} · 迎战 ${battle.attackerName}` : `${battle.defender.banner || '🏙'} ${battle.defender.cityName}`,
    topX + 14,
    26,
    topW * 0.45
  );
  ctx.fillStyle = battle.phase === 'scout' ? '#FDE047' : '#7DD3FC';
  ctx.font = `800 10.5px ${FONT}`;
  ctx.fillText(phaseTxt, topX + 14, 45, topW * 0.48);

  // 中央电网状态 + 星级摧毁度
  const pwrPct = Math.round(battle.getPowerGridRatio() * 100);
  const stars = battle.getStars();
  const pct = battle.getDestructionPct();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FBBF24';
  ctx.font = `900 15px ${FONT}`;
  ctx.fillText('★'.repeat(stars) + '☆'.repeat(3 - stars), topX + topW * 0.64, 25);
  ctx.fillStyle = battle.powerBrownout ? '#FB923C' : '#67E8F9';
  ctx.font = `800 10.5px ${FONT}`;
  ctx.fillText(
    `摧毁 ${pct}% · ${battle.powerBrownout ? '⚠电网瘫痪-35%' : `⚡电网 ${pwrPct}%`}`,
    topX + topW * 0.64,
    45,
    topW * 0.34
  );

  const retW = 88;
  const retX = topX + topW - retW - 10;
  roundRect(ctx, retX, 20, retW, 30, 8);
  ctx.fillStyle = '#475569';
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 11.5px ${FONT}`;
  ctx.fillText(battle.isReplay ? '✕ 退出回放' : isDefense ? '🏳 结束演习' : '🏳 收兵结算', retX + retW / 2, 35.5);
  renderer._addBtn(retX, 20, retW, 30, '攻城收兵', () => (battle.isReplay ? game.exitBattleToCity() : game.retreatBattle()));

  // 7) 底部战术部署与指令栏（自动切换进攻编队+战术 / 守城增援+防务战术）
  if (!battle.isReplay && !game.battleResult) {
    const dockW = Math.min(W - 14, 790);
    const dockX = (W - dockW) / 2;
    const dockH = 82;
    const dockY = H - dockH - 8;
    roundRect(ctx, dockX, dockY, dockW, dockH, 14);
    ctx.fillStyle = 'rgba(11, 19, 36, 0.95)';
    ctx.fill();
    ctx.strokeStyle = isDefense ? 'rgba(52, 211, 153, 0.55)' : 'rgba(56, 189, 248, 0.52)';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    const tactics = isDefense ? DEFENSE_TACTICS : COMMANDER_TACTICS;
    const pool = isDefense ? battle.garrisonRemaining : battle.remainingArmy;
    const totalBtns = TACTICAL_UNITS.length + tactics.length;
    const gap = 6;
    const bw = Math.floor((dockW - 20 - gap * (totalBtns - 1)) / totalBtns);

    TACTICAL_UNITS.forEach((u, i) => {
      const bx = dockX + 10 + i * (bw + gap);
      const rem = pool[u.id] || 0;
      const sel = game.battleSelectedUnit === u.id;
      roundRect(ctx, bx, dockY + 8, bw, dockH - 16, 10);
      ctx.fillStyle = sel ? `${u.color}55` : 'rgba(30, 41, 59, 0.9)';
      ctx.fill();
      ctx.strokeStyle = sel ? '#FDE047' : rem > 0 ? u.color : 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = sel ? 2 : 1;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = rem > 0 ? '#FFFFFF' : '#64748B';
      ctx.font = `700 20px ${FONT}`;
      ctx.fillText(u.icon, bx + bw / 2, dockY + 28);
      ctx.fillStyle = rem > 0 ? '#FFFFFF' : '#64748B';
      ctx.font = `800 10px ${FONT}`;
      ctx.fillText(`${u.short} ×${rem}`, bx + bw / 2, dockY + 56, bw - 6);
      renderer._addBtn(bx, dockY + 8, bw, dockH - 16, `选择兵种:${u.id}`, () => game.selectBattleUnit(u.id), rem <= 0);
    });

    tactics.forEach((tc, i) => {
      const bx = dockX + 10 + (TACTICAL_UNITS.length + i) * (bw + gap);
      const cd = Math.ceil((isDefense ? battle.defTacticCd[tc.id] : battle.tacticCd[tc.id]) || 0);
      const active = ((isDefense ? battle.defTacticActive[tc.id] : battle.tacticActive[tc.id]) || 0) > 0;
      const locked = !isDefense && tc.reqRelay && !battle.hasOrbitalRelay;
      const dis = locked || cd > 0;
      roundRect(ctx, bx, dockY + 8, bw, dockH - 16, 10);
      ctx.fillStyle = active ? `${tc.color}66` : dis ? 'rgba(15, 23, 42, 0.78)' : 'rgba(12, 74, 110, 0.72)';
      ctx.fill();
      ctx.strokeStyle = active ? '#FFFFFF' : dis ? 'rgba(148, 163, 184, 0.22)' : tc.color;
      ctx.lineWidth = active ? 2 : 1.2;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = dis ? '#94A3B8' : '#FEF08A';
      ctx.font = `700 19px ${FONT}`;
      ctx.fillText(tc.icon, bx + bw / 2, dockY + 28);
      ctx.fillStyle = dis ? '#94A3B8' : '#E0F2FE';
      ctx.font = `800 10px ${FONT}`;
      ctx.fillText(locked ? '🔒需中继' : cd > 0 ? `${cd}s` : tc.short, bx + bw / 2, dockY + 56, bw - 6);
      renderer._addBtn(bx, dockY + 8, bw, dockH - 16, `战术:${tc.id}`, () => game.triggerBattleTactic(tc.id), dis);
    });
  }

  renderer._renderBanners(ctx, game);

  // 8) 战后结算战果卡（清晰区分进攻战果与守城演习嘉奖）
  if (game.battleResult) {
    const r = game.battleResult;
    const isDefRes = r.mode === 'defense';
    ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
    ctx.fillRect(0, 0, W, H);
    const cw = Math.min(450, W - 26);
    const ch = 324;
    const cx = (W - cw) / 2;
    const cy = (H - ch) / 2;
    roundRect(ctx, cx, cy, cw, ch, 18);
    ctx.fillStyle = '#0B1324';
    ctx.fill();
    ctx.strokeStyle = r.victory ? '#38BDF8' : '#64748B';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = r.victory ? '#FDE047' : '#CBD5E1';
    ctx.font = `900 21px ${FONT}`;
    ctx.fillText(
      isDefRes
        ? r.victory
          ? '🛡 守城大捷 · 都市铜墙铁壁！'
          : '⚠ AI 突破防线 · 优化城防再战！'
        : r.victory
          ? '🏆 都市攻防大捷 · VICTORY!'
          : '🛡 攻势受挫 · 守方成功抵御',
      W / 2,
      cy + 36
    );

    ctx.fillStyle = '#FBBF24';
    ctx.font = `900 30px ${FONT}`;
    const showStars = isDefRes ? (r.victory ? 3 : Math.max(0, 2 - r.stars)) : r.stars;
    ctx.fillText('★'.repeat(showStars) + '☆'.repeat(3 - showStars), W / 2, cy + 76);

    ctx.fillStyle = '#94A3B8';
    ctx.font = `700 11.5px ${FONT}`;
    ctx.fillText(
      isDefRes
        ? `${r.attackerName} · AI 破坏度 ${r.destructionPct}% · ${r.finishedReason}`
        : `${r.defenderName} · 摧毁度 ${r.destructionPct}%${r.powerBrownout ? ' · ⚡已瘫痪敌方电网' : ''} · ${r.serverVerified ? '✓ 全网服务端校验' : r.friendly ? '好友切磋(0损)' : 'AI 都市争霸'}`,
      W / 2,
      cy + 110,
      cw - 32
    );

    roundRect(ctx, cx + 20, cy + 128, cw - 40, 118, 12);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.92)';
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `800 13px ${FONT}`;
    ctx.fillText(
      isDefRes
        ? `🎁 守城演习嘉奖：+$${r.lootCash} 现金 · +${r.lootSupplies} 战略物资`
        : `💰 战利品：+$${r.lootCash} 现金 · +${r.lootSupplies} 战略物资`,
      W / 2,
      cy + 154
    );

    if (r.firstClearBonusCash > 0) {
      ctx.fillStyle = '#FDE047';
      ctx.font = `800 12.5px ${FONT}`;
      ctx.fillText(`🎉 首次攻克 AI 都市嘉奖：+$${r.firstClearBonusCash} · +${r.firstClearBonusSupplies} 物资！`, W / 2, cy + 180);
    } else if (!isDefRes) {
      ctx.fillStyle = r.attackerEloDelta >= 0 ? '#4ADE80' : '#F87171';
      ctx.font = `800 13px ${FONT}`;
      ctx.fillText(
        `🏅 争霸天梯 Elo：${r.attackerEloDelta >= 0 ? '+' : ''}${r.attackerEloDelta}${r.gloryMedals ? ' · 👑 +1 荣耀勋章' : ''}`,
        W / 2,
        cy + 180
      );
    } else {
      ctx.fillStyle = '#6EE7B7';
      ctx.font = `800 12px ${FONT}`;
      ctx.fillText(
        r.victory
          ? `🏅 守城胜场 +1${r.gloryMedals ? ' · 👑 精英防务勋章 +1' : ''} · 零兵力/零建筑战损`
          : '💡 提示：在核心区附近增设警察局、消防局与变电站可大幅提升城防！',
        W / 2,
        cy + 182,
        cw - 56
      );
    }

    ctx.fillStyle = '#94A3B8';
    ctx.font = `600 10.5px ${FONT}`;
    ctx.fillText(
      `市政护财 ${Math.round((r.vaultProtectPct || 0.35) * 100)}% · 建筑零永久损毁${r.shieldHours ? ` · 守方自动获 ${r.shieldHours}h 护盾` : ''}`,
      W / 2,
      cy + 216,
      cw - 56
    );

    roundRect(ctx, cx + 44, cy + ch - 54, cw - 88, 38, 12);
    ctx.fillStyle = '#10B981';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 14px ${FONT}`;
    ctx.fillText('🏙 返回我的城市', W / 2, cy + ch - 35);
    renderer._addBtn(cx + 44, cy + ch - 54, cw - 88, 38, '返回我的城市', () => game.exitBattleToCity());
  }
}
