// 现代都市 9 项专用城防工事与军政设施 2.5D 高清等距矢量渲染器 + 建造卡片微缩图
// 视觉风格 100% 契合《理想之城 · POCKET MAYOR》明亮阳光现代大都会（钛白混凝土、拉丝钢、青蓝/赤红战术微光），零违和古代石墙！
import { ISO_TW, ISO_TH } from './config.js';

const DEFENSE_IDS = new Set([
  'defense_wall',
  'defense_gate',
  'sentry_turret',
  'emp_tower',
  'missile_battery',
  'armored_vault',
  'military_barracks',
  'armor_depot',
  'command_hq',
]);

export function isDefenseFacilityId(id) {
  return DEFENSE_IDS.has(id);
}

function lerpHex(hexA, hexB, t) {
  const k = t < 0 ? 0 : t > 1 ? 1 : t;
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(((a >> 16) & 255) * (1 - k) + ((b >> 16) & 255) * k);
  const g = Math.round(((a >> 8) & 255) * (1 - k) + ((b >> 8) & 255) * k);
  const bl = Math.round((a & 255) * (1 - k) + (b & 255) * k);
  return `rgb(${r},${g},${bl})`;
}

function isoDiamond(ctx, cx, cy, tw, th) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - th);
  ctx.lineTo(cx + tw, cy);
  ctx.lineTo(cx, cy + th);
  ctx.lineTo(cx - tw, cy);
  ctx.closePath();
}

function isoBox(ctx, cx, cy, tw, th, h, topCol, leftCol, rightCol) {
  // 左侧面
  ctx.beginPath();
  ctx.moveTo(cx - tw, cy);
  ctx.lineTo(cx, cy + th);
  ctx.lineTo(cx, cy + th - h);
  ctx.lineTo(cx - tw, cy - h);
  ctx.closePath();
  ctx.fillStyle = leftCol;
  ctx.fill();

  // 右侧面
  ctx.beginPath();
  ctx.moveTo(cx + tw, cy);
  ctx.lineTo(cx, cy + th);
  ctx.lineTo(cx, cy + th - h);
  ctx.lineTo(cx + tw, cy - h);
  ctx.closePath();
  ctx.fillStyle = rightCol;
  ctx.fill();

  // 顶面
  isoDiamond(ctx, cx, cy - h, tw, th);
  ctx.fillStyle = topCol;
  ctx.fill();
}

function drawWallSegment(ctx, sx, sy, tw, th, h, dirBit, topCol, leftCol, rightCol, shieldCol, lv) {
  // 等距四向偏移：N=(+0.5,-0.5), E=(+0.5,+0.5), S=(-0.5,+0.5), W=(-0.5,-0.5)
  // 在 (sx,sy) 中，gx+1 -> (+tw,+th), gy+1 -> (-tw,+th)
  // DIRS: N=(0,-1)=bit1 -> (+tw/2, -th/2); E=(1,0)=bit2 -> (+tw/2, +th/2); S=(0,1)=bit4 -> (-tw/2, +th/2); W=(-1,0)=bit8 -> (-tw/2, -th/2)
  const dirVec = {
    1: [tw * 0.46, -th * 0.46],
    2: [tw * 0.46, th * 0.46],
    4: [-tw * 0.46, th * 0.46],
    8: [-tw * 0.46, -th * 0.46],
  }[dirBit];
  if (!dirVec) return;
  const cx = sx + dirVec[0];
  const cy = sy + dirVec[1];
  const segTw = tw * 0.48;
  const segTh = th * 0.48;
  isoBox(ctx, cx, cy, segTw, segTh, h, topCol, leftCol, rightCol);
  if (lv >= 3 && shieldCol) {
    ctx.strokeStyle = shieldCol;
    ctx.lineWidth = Math.max(1.2, tw * 0.06);
    ctx.beginPath();
    ctx.moveTo(sx, sy - h - 2);
    ctx.lineTo(cx + dirVec[0] * 0.55, cy + dirVec[1] * 0.55 - h - 2);
    ctx.stroke();
  }
}

export function drawDefenseFacility25D(ctx, sx, sy, tw, th, b, night = 0, t = 0, isBlueprint = false, isMacroLOD = false) {
  const id = b.id;
  const lv = Math.max(1, Math.min(3, Math.floor(b.level || 1)));
  const s = tw / ISO_TW;
  const n = Math.min(0.75, Math.max(0, night || 0));

  const whiteTop = lerpHex('#F1F5F9', '#64748B', n);
  const concreteL = lerpHex('#CBD5E1', '#334155', n);
  const concreteR = lerpHex('#94A3B8', '#1E293B', n);
  const steelTop = lerpHex('#64748B', '#334155', n);
  const steelL = lerpHex('#475569', '#1E293B', n);
  const steelR = lerpHex('#334155', '#0F172A', n);
  const deckTop = lerpHex('#E2E8F0', '#475569', n);
  const cyanGlow = '#38BDF8';
  const redGlow = '#EF4444';
  const goldGlow = '#FBBF24';

  ctx.save();
  if (isBlueprint) ctx.globalAlpha = 0.84;

  // 1) 合金防壁（defense_wall）：四向自动拼接现代防爆钛钢墙 + Lv.3 电磁光盾屏障
  if (id === 'defense_wall') {
    const wm = b.wallMask || 0;
    const wallH = (lv === 1 ? 11 : lv === 2 ? 15 : 18) * s;
    const topC = lv === 1 ? concreteL : lv === 2 ? lerpHex('#94A3B8', '#475569', n) : lerpHex('#7DD3FC', '#0369A1', n * 0.5);
    const leftC = lv === 1 ? lerpHex('#94A3B8', '#334155', n) : lv === 2 ? steelL : lerpHex('#0284C7', '#0C4A6E', n * 0.6);
    const rightC = lv === 1 ? lerpHex('#64748B', '#1E293B', n) : lv === 2 ? steelR : lerpHex('#0369A1', '#082F49', n * 0.6);
    const shieldC = lv >= 3 ? `rgba(56, 189, 248, ${0.72 + 0.22 * Math.sin(t * 4.5)})` : null;

    if (!isMacroLOD) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      isoDiamond(ctx, sx, sy + 2 * s, tw * 0.88, th * 0.88);
      ctx.fill();
    }

    // 先画远端半段（N=1, W=8），再画中央立柱，再画近端半段（E=2, S=4）确保深度正确！
    if (wm & 1) drawWallSegment(ctx, sx, sy, tw, th, wallH * 0.86, 1, topC, leftC, rightC, shieldC, lv);
    if (wm & 8) drawWallSegment(ctx, sx, sy, tw, th, wallH * 0.86, 8, topC, leftC, rightC, shieldC, lv);

    // 中心强化防爆柱
    isoBox(ctx, sx, sy, tw * 0.44, th * 0.44, wallH, whiteTop, leftC, rightC);
    if (lv >= 2) {
      isoBox(ctx, sx, sy - wallH, tw * 0.34, th * 0.34, 3 * s, lv === 3 ? cyanGlow : '#38BDF8', steelL, steelR);
    }

    if (wm & 2) drawWallSegment(ctx, sx, sy, tw, th, wallH * 0.86, 2, topC, leftC, rightC, shieldC, lv);
    if (wm & 4) drawWallSegment(ctx, sx, sy, tw, th, wallH * 0.86, 4, topC, leftC, rightC, shieldC, lv);

    // 若为独立单段防壁，向左右微微展翼使视觉更厚实
    if (wm === 0) {
      isoBox(ctx, sx, sy, tw * 0.72, th * 0.36, wallH * 0.85, topC, leftC, rightC);
    }
    if (lv >= 3 && !isMacroLOD) {
      ctx.strokeStyle = shieldC;
      ctx.lineWidth = Math.max(1.2, 2 * s);
      isoDiamond(ctx, sx, sy - wallH - 3 * s, tw * 0.42, th * 0.42);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // 2) 装甲闸门（defense_gate）：可架于道路上的双柱门楼 + 脉冲蓝光闸幕
  if (id === 'defense_gate') {
    const h = (lv === 1 ? 18 : lv === 2 ? 22 : 26) * s;
    // 地面通行沥青底座
    isoDiamond(ctx, sx, sy + 1 * s, tw * 0.96, th * 0.96);
    ctx.fillStyle = lerpHex('#475569', '#1E293B', n);
    ctx.fill();
    // 两侧装甲门塔柱
    isoBox(ctx, sx - tw * 0.48, sy, tw * 0.28, th * 0.34, h, whiteTop, concreteL, steelR);
    isoBox(ctx, sx + tw * 0.48, sy, tw * 0.28, th * 0.34, h, whiteTop, concreteL, steelR);
    // 顶部装甲横梁
    isoBox(ctx, sx, sy - h + 4 * s, tw * 0.78, th * 0.44, 6.5 * s, lv === 3 ? '#0EA5E9' : steelTop, steelL, steelR);
    // 脉冲能量闸栏（友军通行，敌军拦停！）
    const pulse = 0.48 + 0.25 * Math.sin(t * 4.2);
    ctx.fillStyle = lv === 3 ? `rgba(56, 189, 248, ${pulse})` : `rgba(14, 165, 233, ${pulse * 0.85})`;
    ctx.beginPath();
    ctx.moveTo(sx - tw * 0.36, sy - 2 * s);
    ctx.lineTo(sx + tw * 0.36, sy - 2 * s);
    ctx.lineTo(sx + tw * 0.36, sy - h + 5 * s);
    ctx.lineTo(sx - tw * 0.36, sy - h + 5 * s);
    ctx.closePath();
    ctx.fill();
    // 门楼顶部警示灯
    ctx.fillStyle = lv === 3 ? goldGlow : cyanGlow;
    ctx.beginPath();
    ctx.arc(sx, sy - h - 4 * s, Math.max(1.8, 3.2 * s), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // 3) 脉冲哨戒塔（sentry_turret）：八角现代混凝土基座 + 自动旋转双联机炮塔
  if (id === 'sentry_turret') {
    const baseH = (12 + lv * 3) * s;
    isoBox(ctx, sx, sy + 2 * s, tw * 0.88, th * 0.88, 3.5 * s, deckTop, concreteL, concreteR);
    isoBox(ctx, sx, sy - 1.5 * s, tw * 0.56, th * 0.56, baseH, whiteTop, concreteL, steelR);
    // 旋转炮塔头
    const headY = sy - baseH - 2 * s;
    const gunTop = lv === 3 ? '#0EA5E9' : lv === 2 ? '#EF4444' : '#DC2626';
    isoBox(ctx, sx, headY, tw * 0.42, th * 0.42, 7.5 * s, gunTop, steelL, steelR);
    // 动态摆动双联脉冲炮管
    const sweep = Math.sin(t * 2.2 + sx * 0.05) * 0.45;
    const bx = Math.cos(sweep - 0.5) * 14 * s;
    const by = Math.sin(sweep - 0.5) * 7 * s;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = Math.max(1.5, 2.8 * s);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx - 2 * s, headY - 4 * s);
    ctx.lineTo(sx - 2 * s + bx, headY - 4 * s + by);
    if (lv >= 2) {
      ctx.moveTo(sx + 2.5 * s, headY - 2 * s);
      ctx.lineTo(sx + 2.5 * s + bx, headY - 2 * s + by);
    }
    ctx.stroke();
    // 炮口能量指示点
    ctx.fillStyle = lv === 3 ? '#38BDF8' : '#FCA5A5';
    ctx.beginPath();
    ctx.arc(sx - 2 * s + bx, headY - 4 * s + by, Math.max(1.4, 2.2 * s), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // 4) 电磁防空塔（emp_tower）：三环脉冲线圈 + 高频防空弧光顶球
  if (id === 'emp_tower') {
    const towerH = (19 + lv * 3.5) * s;
    isoBox(ctx, sx, sy + 2 * s, tw * 0.86, th * 0.86, 3.5 * s, deckTop, concreteL, concreteR);
    isoBox(ctx, sx, sy - 1.5 * s, tw * 0.46, th * 0.46, 9 * s, steelTop, steelL, steelR);
    // 中心绝缘铁塔柱
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(sx - 3 * s, sy - towerH - 6 * s, 6 * s, towerH - 3 * s);
    // 3 道紫青色电磁线圈环
    for (let i = 0; i < 3; i++) {
      const ry = sy - 12 * s - i * (4.6 + lv * 0.4) * s;
      const rad = (10 - i * 1.6) * s;
      ctx.strokeStyle = i === 2 ? '#38BDF8' : '#A855F7';
      ctx.lineWidth = Math.max(1.3, 2.4 * s);
      ctx.beginPath();
      ctx.ellipse(sx, ry, rad, rad * 0.48, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // 顶部脉冲电弧球
    const glowR = (4.5 + Math.sin(t * 6.5) * 1.1) * s;
    ctx.fillStyle = 'rgba(168, 85, 247, 0.32)';
    ctx.beginPath();
    ctx.arc(sx, sy - towerH - 8 * s, glowR * 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = lv === 3 ? '#67E8F9' : '#C084FC';
    ctx.beginPath();
    ctx.arc(sx, sy - towerH - 8 * s, glowR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // 5) 重型导弹堡（missile_battery，2×2）：倾斜发射井集群 + 装甲掩体 + 红色警戒灯
  if (id === 'missile_battery') {
    const bw = tw * 1.92;
    const bh = th * 1.92;
    isoBox(ctx, sx, sy + 5 * s, bw, bh, 6 * s, deckTop, concreteL, concreteR);
    // 主装甲厚壁堡垒主体
    isoBox(ctx, sx, sy - 1 * s, bw * 0.78, bh * 0.78, (14 + lv * 2.5) * s, steelTop, steelL, steelR);
    // 顶部白色斜顶掩体舱
    const topY = sy - (15 + lv * 2.5) * s;
    isoBox(ctx, sx - 8 * s, topY, tw * 0.65, th * 0.65, 9 * s, whiteTop, concreteL, concreteR);
    // 导弹发射联装阵列（Lv.1=2联 / Lv.2=4联 / Lv.3=6联）
    const podCount = lv === 1 ? 2 : lv === 2 ? 4 : 6;
    for (let i = 0; i < podCount; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const px = sx + (col - 0.3) * 7.5 * s + row * 4 * s;
      const py = topY - 4 * s + row * 4.5 * s - col * 2.5 * s;
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = Math.max(2, 4.4 * s);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px, py + 5 * s);
      ctx.lineTo(px + 5 * s, py - 7 * s);
      ctx.stroke();
      // 弹头红尖
      ctx.fillStyle = lv === 3 ? '#FBBF24' : '#EF4444';
      ctx.beginPath();
      ctx.arc(px + 5.5 * s, py - 7.5 * s, Math.max(1.4, 2.3 * s), 0, Math.PI * 2);
      ctx.fill();
    }
    // 警戒信标
    ctx.fillStyle = Math.sin(t * 5) > 0 ? redGlow : '#F97316';
    ctx.beginPath();
    ctx.arc(sx - 12 * s, topY - 10 * s, Math.max(1.6, 2.6 * s), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // 6) 地下金库（armored_vault）：梯形钛钢穹顶防爆库 + 鎏金密锁圆门
  if (id === 'armored_vault') {
    const h = (12 + lv * 2.5) * s;
    isoBox(ctx, sx, sy + 2 * s, tw * 0.9, th * 0.9, 3.5 * s, deckTop, concreteL, concreteR);
    isoBox(ctx, sx, sy - 1.5 * s, tw * 0.76, th * 0.76, h, steelTop, steelL, steelR);
    isoBox(ctx, sx, sy - h - 1.5 * s, tw * 0.56, th * 0.56, 5 * s, lv >= 2 ? '#F59E0B' : '#D97706', '#B45309', '#78350F');
    // 鎏金防爆金库轮锁标识
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(sx + 6 * s, sy - h * 0.45, Math.max(2.5, 4.8 * s), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = Math.max(1, 1.5 * s);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // 7) 战术兵营（military_barracks）：现代浅白双翼营房 + 翠绿战备停机坪 + 旗杆
  if (id === 'military_barracks') {
    const h = (14 + lv * 2.5) * s;
    isoBox(ctx, sx, sy + 2 * s, tw * 0.94, th * 0.94, 3 * s, deckTop, concreteL, concreteR);
    isoBox(ctx, sx - 3 * s, sy - 1 * s, tw * 0.66, th * 0.62, h, whiteTop, concreteL, concreteR);
    // 顶棚战备绿条带
    isoBox(ctx, sx - 3 * s, sy - h - 1 * s, tw * 0.62, th * 0.58, 3.2 * s, '#10B981', '#059669', '#047857');
    // 前坪绿色 "H" 战术集结坪
    if (!isMacroLOD) {
      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = Math.max(1, 1.6 * s);
      ctx.beginPath();
      ctx.ellipse(sx + 10 * s, sy + 2 * s, 6.5 * s, 3.4 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // 屋顶通信天线
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = Math.max(1, 1.4 * s);
    ctx.beginPath();
    ctx.moveTo(sx - 6 * s, sy - h - 4 * s);
    ctx.lineTo(sx - 6 * s, sy - h - 14 * s);
    ctx.stroke();
    ctx.fillStyle = '#34D399';
    ctx.fillRect(sx - 6 * s, sy - h - 14 * s, 7 * s, 4 * s);
    ctx.restore();
    return;
  }

  // 8) 装甲车库（armor_depot）：重型锯齿钢结构装甲机库 + 琥珀警示门楣 + 战车出入口
  if (id === 'armor_depot') {
    const h = (15 + lv * 2.5) * s;
    isoBox(ctx, sx, sy + 2 * s, tw * 0.94, th * 0.94, 3 * s, deckTop, concreteL, concreteR);
    isoBox(ctx, sx, sy - 1 * s, tw * 0.78, th * 0.72, h, steelTop, concreteL, steelR);
    // 琥珀色重装车库顶脊
    isoBox(ctx, sx, sy - h - 1 * s, tw * 0.72, th * 0.42, 4.5 * s, '#F59E0B', '#D97706', '#B45309');
    // 双车库深色装甲卷帘门
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.moveTo(sx + 3 * s, sy + 5 * s);
    ctx.lineTo(sx + 16 * s, sy - 1.5 * s);
    ctx.lineTo(sx + 16 * s, sy - 9.5 * s);
    ctx.lineTo(sx + 3 * s, sy - 3 * s);
    ctx.closePath();
    ctx.fill();
    // 屋顶吊装龙门与指示灯
    if (lv >= 2) {
      ctx.fillStyle = goldGlow;
      ctx.beginPath();
      ctx.arc(sx, sy - h - 7 * s, Math.max(1.6, 2.5 * s), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // 9) 战略指挥部（command_hq，2×2）：现代玻璃穹顶联合作战大厦 + 旋转天基雷达天线
  if (id === 'command_hq') {
    const bw = tw * 1.94;
    const bh = th * 1.94;
    const mainH = (22 + lv * 4) * s;
    isoBox(ctx, sx, sy + 5 * s, bw, bh, 5.5 * s, deckTop, concreteL, concreteR);
    // 下层宽阔指挥裙楼
    isoBox(ctx, sx, sy - 0.5 * s, bw * 0.82, bh * 0.82, 11 * s, whiteTop, concreteL, concreteR);
    // 上层天蓝玻璃指挥核心塔
    isoBox(
      ctx,
      sx,
      sy - 11.5 * s,
      bw * 0.52,
      bh * 0.52,
      mainH - 8 * s,
      lerpHex('#38BDF8', '#0284C7', n * 0.5),
      lerpHex('#0284C7', '#1E3A8A', n * 0.5),
      lerpHex('#1D4ED8', '#0F172A', n * 0.5)
    );
    // 顶部白钢冠顶 + 旋转相控阵雷达碟
    const roofY = sy - mainH - 4 * s;
    isoBox(ctx, sx, roofY, bw * 0.44, bh * 0.44, 3.5 * s, whiteTop, steelL, steelR);
    const rot = t * 1.9;
    const rx = Math.cos(rot) * 10 * s;
    const ry = Math.sin(rot) * 4 * s;
    ctx.strokeStyle = '#E0F2FE';
    ctx.lineWidth = Math.max(1.5, 2.6 * s);
    ctx.beginPath();
    ctx.moveTo(sx, roofY - 4 * s);
    ctx.lineTo(sx, roofY - 14 * s);
    ctx.moveTo(sx - rx, roofY - 13 * s - ry);
    ctx.lineTo(sx + rx, roofY - 13 * s + ry);
    ctx.stroke();
    // 轨道通信脉冲环
    ctx.strokeStyle = `rgba(56, 189, 248, ${0.4 + 0.45 * Math.sin(t * 4)})`;
    ctx.lineWidth = Math.max(1, 1.8 * s);
    ctx.beginPath();
    ctx.ellipse(sx, roofY - 14 * s, 9 * s, 4.5 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  ctx.restore();
}

// 建造抽屉、建筑检视卡与百科全书专用高清晰度微缩图标绘制
export function drawDefenseThumb25D(ctx, facId, cx, cy, maxW, maxH) {
  const is2x2 = facId === 'missile_battery' || facId === 'command_hq';
  const zoom = Math.min(maxW / (is2x2 ? 128 : 74), maxH / (is2x2 ? 96 : 62));
  const tw = ISO_TW * zoom;
  const th = ISO_TH * zoom;
  const fakeB = {
    id: facId,
    level: facId === 'defense_wall' ? 2 : 1,
    wallMask: facId === 'defense_wall' ? 1 | 4 : 0,
  };
  ctx.save();
  drawDefenseFacility25D(ctx, cx, cy + (is2x2 ? 11 * zoom : 14 * zoom), tw, th, fakeB, 0, 1.2, false, false);
  ctx.restore();
}
