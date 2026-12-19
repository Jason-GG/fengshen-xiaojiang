// 封神小将 3.0 · 封神天命（三选一肉鸽强化）、封神羁绊与 5×3 阵法邻格共鸣系统

// =========================================================================
// 1. 封神阵营与兵种羁绊（实时检测 5×3 阵地，激活即享强力全军特效）
// =========================================================================
export const FACTION_BONDS = [
  {
    id: 'lishi',
    name: '李氏神威',
    short: '李氏',
    icon: '🔥',
    color: '#FF6B42',
    heroes: ['nezha', 'jinzha', 'muzha'],
    tiers: [
      { need: 2, label: '2人', desc: '全军攻击+18%，近战附带莲火灼烧(18/s)' },
      { need: 3, label: '3人', desc: '全军攻击+35%，武将濒死触发【莲花重生】回复55%血量！' },
    ],
  },
  {
    id: 'chanjiao',
    name: '阐教金仙',
    short: '阐教',
    icon: '⚡',
    color: '#4CE8FF',
    heroes: ['jiangziya', 'yangjian', 'leizhenzi'],
    tiers: [
      { need: 2, label: '2人', desc: '灵力恢复+30%，武将奥义怒气获取+28%' },
      { need: 3, label: '3人', desc: '每6秒召唤九霄天雷劈击3名敌军(140伤+眩晕)！' },
    ],
  },
  {
    id: 'jinguo',
    name: '巾帼仙姿',
    short: '巾帼',
    icon: '💠',
    color: '#FF85C8',
    heroes: ['dengchanyu', 'longji'],
    tiers: [
      { need: 2, label: '2人', desc: '远程攻击额外弹射1次，每5秒全军回血8%' },
    ],
  },
  {
    id: 'yinshang',
    name: '殷商铁骑',
    short: '殷商',
    icon: '⚔️',
    color: '#F5B841',
    heroes: ['wenzhong', 'shengongbao', 'tuxingsun', 'huangtianhua'],
    tiers: [
      { need: 2, label: '2人', desc: '全军暴击率+22%，暴击伤害+30%' },
      { need: 3, label: '3人', desc: '击杀敌军触发4秒狂热（攻速+28%，移速+20%）！' },
    ],
  },
  {
    id: 'vanguard',
    name: '铁壁先锋',
    short: '铁壁',
    icon: '🛡️',
    color: '#5CE5A0',
    troops: ['shield', 'blade'],
    tiers: [
      { need: 2, label: '2营', desc: '前排兵种血量+25%，反伤18%' },
      { need: 4, label: '4营', desc: '前排兵种血量+50%，反伤30%且出兵加速15%' },
    ],
  },
  {
    id: 'volley',
    name: '穿云神射',
    short: '神射',
    icon: '🏹',
    color: '#9BE86B',
    troops: ['archer', 'spear'],
    tiers: [
      { need: 2, label: '2营', desc: '远程与突刺攻速+20%，暴伤+22%' },
      { need: 4, label: '4营', desc: '攻速+38%，弓兵额外齐射+1支神箭' },
    ],
  },
];

export const BOND_MAP = Object.fromEntries(FACTION_BONDS.map((b) => [b.id, b]));

export const HERO_FACTION = {
  nezha: 'lishi',
  jinzha: 'lishi',
  muzha: 'lishi',
  jiangziya: 'chanjiao',
  yangjian: 'chanjiao',
  leizhenzi: 'chanjiao',
  dengchanyu: 'jinguo',
  longji: 'jinguo',
  wenzhong: 'yinshang',
  shengongbao: 'yinshang',
  tuxingsun: 'yinshang',
  huangtianhua: 'yinshang',
};

// =========================================================================
// 2. 封神天命 · 三选一肉鸽强化（战中爆发构筑，每局爽感不同）
// =========================================================================
export const ROGUELIKE_BLESSINGS = [
  {
    id: 'fire_split',
    name: '三昧真火分裂',
    rarity: 'legendary',
    icon: '🔥',
    color: '#FF5E3A',
    tag: '烈焰构筑',
    desc: '武将与远程攻击额外溅射2道烈焰火球，灼烧目标每秒24点伤害',
  },
  {
    id: 'chain_thunder',
    name: '九霄连锁天雷',
    rarity: 'legendary',
    icon: '⚡',
    color: '#4CE8FF',
    tag: '雷霆构筑',
    desc: '武将每3次攻击必引天雷连锁劈击5名敌军，造成120雷伤并眩晕',
  },
  {
    id: 'frost_volley',
    name: '冰封万箭齐发',
    rarity: 'epic',
    icon: '❄️',
    color: '#63D2FF',
    tag: '箭雨构筑',
    desc: '弓兵与远程武将齐射三发冰箭，附带40%寒冰减速与+25%射伤',
  },
  {
    id: 'lotus_shield',
    name: '金钟反伤爆盾',
    rarity: 'epic',
    icon: '🛡️',
    color: '#F5C445',
    tag: '反伤构筑',
    desc: '前排单位反弹35%伤害，阵亡时引爆金钟造成130范围真伤',
  },
  {
    id: 'god_frenzy',
    name: '封神暴走奥义',
    rarity: 'legendary',
    icon: '👑',
    color: '#FFB830',
    tag: '奥义构筑',
    desc: '全体封神武将攻速+42%、奥义怒气充能+85%，大招连发无双！',
  },
  {
    id: 'spirit_surge',
    name: '灵泉涌动',
    rarity: 'rare',
    icon: '🍑',
    color: '#5CE5A0',
    tag: '经济构筑',
    desc: '立即获得+18灵力，灵力回复+45%，且召唤消耗永久降低2点',
  },
  {
    id: 'execute_blade',
    name: '诛仙斩杀剑气',
    rarity: 'epic',
    icon: '⚔️',
    color: '#FF4E78',
    tag: '斩杀构筑',
    desc: '攻击38%血量以下敌人必定触发+85%暴击斩杀，附带血红剑气',
  },
  {
    id: 'vampiric_sash',
    name: '混天嗜血汲取',
    rarity: 'rare',
    icon: '🩸',
    color: '#E8558A',
    tag: '续航构筑',
    desc: '我方全体将士攻击吸取24%生命值，主营立即回复360血量',
  },
  {
    id: 'meteor_rain',
    name: '天降流星火雨',
    rarity: 'legendary',
    icon: '☄️',
    color: '#FF8438',
    tag: '天灾构筑',
    desc: '每6.5秒天降3颗陨火砸向敌军密集处，每颗造成160范围爆伤',
  },
  {
    id: 'double_barrack',
    name: '兵贵神速',
    rarity: 'epic',
    icon: '🚩',
    color: '#7CE86B',
    tag: '人海构筑',
    desc: '所有兵营每次出兵数量+1名，且出兵冷却缩短20%',
  },
  {
    id: 'altar_dominion',
    name: '封神台威压',
    rarity: 'rare',
    icon: '☯️',
    color: '#C084FC',
    tag: '据点构筑',
    desc: '占领中央封神台速度翻倍，控台期间每秒对敌军降下95点天威伤害',
  },
  {
    id: 'crit_nova',
    name: '暴击星火连爆',
    rarity: 'epic',
    icon: '✨',
    color: '#FFE066',
    tag: '暴击构筑',
    desc: '全军暴击率+26%，每次暴击触发85点范围鎏金冲击波！',
  },
];

export const BLESSING_MAP = Object.fromEntries(ROGUELIKE_BLESSINGS.map((b) => [b.id, b]));

// =========================================================================
// 3. 实时计算 5×3 阵地羁绊与邻格共鸣连线
// =========================================================================
export function computeActiveBonds(grid) {
  const heroSet = new Set();
  const troopCounts = { shield: 0, blade: 0, archer: 0, spear: 0 };

  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      const cell = grid[r][c];
      if (!cell || !cell.unlocked) continue;
      if (cell.kind === 'hero' && cell.heroId) {
        heroSet.add(cell.heroId);
      } else if (cell.kind === 'troop' && cell.troopId) {
        troopCounts[cell.troopId] = (troopCounts[cell.troopId] || 0) + 1;
      }
    }
  }

  const results = [];
  for (const bond of FACTION_BONDS) {
    let count = 0;
    if (bond.heroes) {
      for (const hid of bond.heroes) {
        if (heroSet.has(hid)) count++;
      }
    } else if (bond.troops) {
      for (const tid of bond.troops) {
        count += troopCounts[tid] || 0;
      }
    }
    let activeTier = 0;
    let activeTierObj = null;
    for (let i = 0; i < bond.tiers.length; i++) {
      if (count >= bond.tiers[i].need) {
        activeTier = i + 1;
        activeTierObj = bond.tiers[i];
      }
    }
    results.push({
      ...bond,
      count,
      maxNeed: bond.tiers[bond.tiers.length - 1].need,
      nextNeed: bond.tiers[Math.min(bond.tiers.length - 1, activeTier)].need,
      activeTier,
      activeTierObj,
    });
  }

  results.sort((a, b) => b.activeTier - a.activeTier || b.count - a.count);
  return results;
}

// 计算背包式「阵法邻格共鸣连线」：盾护弓、刀刺合击、武将统帅光环
export function computeFormationLinks(grid, side = 'player') {
  const rows = grid.length;
  const cols = rows > 0 ? grid[0].length : 0;
  const links = [];
  const cellBuffs = new Map(); // "r,c" -> { atkMult, hpMult, spawnSpeedMult, rangeMult, tags[] }

  const ensureBuff = (r, c) => {
    const k = `${r},${c}`;
    if (!cellBuffs.has(k)) {
      cellBuffs.set(k, { atkMult: 1, hpMult: 1, spawnSpeedMult: 1, rangeMult: 1, tags: [] });
    }
    return cellBuffs.get(k);
  };

  // 玩家侧 r=0 靠前排（面向敌方），r=2 靠后排；敌方侧 r=2 靠前排
  const backOffset = side === 'player' ? 1 : -1;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = grid[r][c];
      if (!cell || !cell.unlocked || cell.kind === 'empty' || cell.kind === 'campfire') continue;

      // 1. 盾护弓连线（盾兵在前，弓兵紧贴其后）
      if (cell.kind === 'troop' && cell.troopId === 'shield') {
        const br = r + backOffset;
        if (br >= 0 && br < rows) {
          const behind = grid[br][c];
          if (behind && behind.unlocked && behind.kind === 'troop' && behind.troopId === 'archer') {
            links.push({
              kind: 'guard_archer',
              label: '盾护连射',
              color: '#5CE5A0',
              r1: r,
              c1: c,
              r2: br,
              c2: c,
            });
            const b1 = ensureBuff(r, c);
            b1.hpMult += 0.22;
            b1.tags.push('护阵');
            const b2 = ensureBuff(br, c);
            b2.atkMult += 0.25;
            b2.rangeMult += 0.16;
            b2.tags.push('连射');
          }
        }
      }

      // 2. 刀刺合击连线（刀兵与枪刺横向相邻）
      if (cell.kind === 'troop' && (cell.troopId === 'blade' || cell.troopId === 'spear')) {
        if (c + 1 < cols) {
          const right = grid[r][c + 1];
          if (
            right &&
            right.unlocked &&
            right.kind === 'troop' &&
            ((cell.troopId === 'blade' && right.troopId === 'spear') ||
              (cell.troopId === 'spear' && right.troopId === 'blade'))
          ) {
            links.push({
              kind: 'blade_spear',
              label: '锋矢合击',
              color: '#FF7058',
              r1: r,
              c1: c,
              r2: r,
              c2: c + 1,
            });
            const b1 = ensureBuff(r, c);
            b1.atkMult += 0.2;
            b1.spawnSpeedMult += 0.15;
            b1.tags.push('合击');
            const b2 = ensureBuff(r, c + 1);
            b2.atkMult += 0.2;
            b2.spawnSpeedMult += 0.15;
            b2.tags.push('合击');
          }
        }
      }

      // 3. 武将统帅光环（武将赋能上下左右邻格兵营）
      if (cell.kind === 'hero') {
        const dirs = [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ];
        for (const [dr, dc] of dirs) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
          const nb = grid[nr][nc];
          if (nb && nb.unlocked && nb.kind === 'troop') {
            links.push({
              kind: 'hero_aura',
              label: '统帅鼓舞',
              color: '#FFE066',
              r1: r,
              c1: c,
              r2: nr,
              c2: nc,
            });
            const bn = ensureBuff(nr, nc);
            bn.atkMult += 0.16;
            bn.spawnSpeedMult += 0.2;
            bn.tags.push('统帅');
          } else if (nb && nb.unlocked && nb.kind === 'hero' && (nr > r || (nr === r && nc > c))) {
            // 同阵营双武将相邻额外羁绊连线
            if (HERO_FACTION[cell.heroId] && HERO_FACTION[cell.heroId] === HERO_FACTION[nb.heroId]) {
              links.push({
                kind: 'faction_sync',
                label: '同门共鸣',
                color: '#4CE8FF',
                r1: r,
                c1: c,
                r2: nr,
                c2: nc,
              });
              const b1 = ensureBuff(r, c);
              b1.atkMult += 0.18;
              b1.hpMult += 0.15;
              const b2 = ensureBuff(nr, nc);
              b2.atkMult += 0.18;
              b2.hpMult += 0.15;
            }
          }
        }
      }
    }
  }

  return { links, cellBuffs };
}

// 随机抽取 3 张不同的「封神天命」肉鸽强化卡（优先未拥有，必出至少 1 张史诗/传说）
export function rollBlessingChoices(ownedIds = [], rng = Math.random) {
  const ownedSet = new Set(ownedIds);
  const avail = ROGUELIKE_BLESSINGS.filter((b) => !ownedSet.has(b.id));
  const pool = avail.length >= 3 ? [...avail] : [...ROGUELIKE_BLESSINGS];

  // 洗牌
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const high = pool.filter((b) => b.rarity === 'legendary' || b.rarity === 'epic');
  const picked = [];
  if (high.length > 0) picked.push(high[0]);
  for (const item of pool) {
    if (picked.length >= 3) break;
    if (!picked.includes(item)) picked.push(item);
  }
  return picked.slice(0, 3);
}
