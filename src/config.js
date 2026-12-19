// 《斩光 · SLASH DRIFT》核心配置：视觉色板、三流派剑灵、8大敌机、3大星穹首领与18项肉鸽圣遗物

export const LOGICAL_W = 480;
export const TOP_HUD_H = 92;
export const SAVE_KEY = 'slash-drift-save-v1';

export const PALETTE = {
  bgDeep: '#060913',
  bgMid: '#0B1224',
  bgArena: '#080D1B',
  bgPanel: 'rgba(11, 18, 34, 0.88)',
  bgCard: 'rgba(16, 26, 48, 0.94)',
  bgCardHover: 'rgba(24, 38, 68, 0.98)',
  borderSubtle: 'rgba(148, 163, 184, 0.22)',
  borderGlow: 'rgba(56, 189, 248, 0.55)',
  gridLine: 'rgba(56, 189, 248, 0.11)',
  gridAccent: '#38BDF8',

  cyan: '#38BDF8',
  cyanBright: '#7DD3FC',
  coral: '#FB7185',
  crimson: '#F43F5E',
  gold: '#FBBF24',
  amber: '#F59E0B',
  emerald: '#34D399',
  violet: '#A78BFA',
  magenta: '#E879F9',
  ice: '#67E8F9',
  indigo: '#818CF8',

  ivory: '#F8FAFC',
  textMain: '#E2E8F0',
  textMuted: '#94A3B8',
  textDim: '#64748B',
};

export const TAG_META = {
  blade: { name: '剑意', color: PALETTE.cyan, icon: 'blade' },
  storm: { name: '雷鸣', color: PALETTE.gold, icon: 'storm' },
  frost: { name: '霜寂', color: PALETTE.ice, icon: 'frost' },
  blaze: { name: '炽焰', color: PALETTE.coral, icon: 'blaze' },
  chrono: { name: '时空', color: PALETTE.violet, icon: 'chrono' },
};

export const RARITY_META = {
  common: { label: '精粹', color: '#38BDF8', bg: 'rgba(56, 189, 248, 0.14)' },
  rare: { label: '秘术', color: '#A78BFA', bg: 'rgba(167, 139, 250, 0.16)' },
  epic: { label: '星穹', color: '#FBBF24', bg: 'rgba(251, 191, 36, 0.18)' },
};

export const BLADE_STYLES = [
  {
    id: 'azure',
    name: '青锋',
    en: 'AZURE',
    title: '疾电连斩 · 均衡流',
    desc: '最大充能 +1，轻灵长距连斩，上手即入心流',
    color: PALETTE.cyan,
    accent: PALETTE.cyanBright,
    maxHp: 5,
    maxCharges: 3,
    dashRange: 295,
    slashWidth: 27,
    damage: 100,
    rechargeTime: 1.55,
    startsWithRelic: null,
  },
  {
    id: 'crimson',
    name: '绯影',
    en: 'CRIMSON',
    title: '狂澜重刃 · 爆发流',
    desc: '超宽幅斩击 +35% 伤害，击杀引发烈焰震波',
    color: PALETTE.coral,
    accent: '#FDA4AF',
    maxHp: 5,
    maxCharges: 2,
    dashRange: 275,
    slashWidth: 35,
    damage: 135,
    rechargeTime: 1.45,
    startsWithRelic: null,
    killBurstRadius: 68,
    killBurstDamage: 38,
  },
  {
    id: 'prism',
    name: '流光',
    en: 'PRISM',
    title: '折光幻步 · 弹射流',
    desc: '自带【绝壁折光】墙壁反射，弹反伤害额外 +50%',
    color: PALETTE.violet,
    accent: '#DDD6FE',
    maxHp: 4,
    maxCharges: 2,
    dashRange: 315,
    slashWidth: 26,
    damage: 105,
    rechargeTime: 1.38,
    startsWithRelic: 'wall_ricochet',
    parryMult: 1.5,
  },
];

export const BLADE_MAP = Object.fromEntries(BLADE_STYLES.map((b) => [b.id, b]));

export const ENEMY_TYPES = {
  drone: {
    id: 'drone',
    name: '棱镜游魂',
    role: '追击杂兵',
    tip: '成群追击，极佳的连斩充能燃料',
    hp: 70,
    radius: 15,
    speed: 78,
    score: 100,
    color: '#FB7185',
    shape: 'diamond',
  },
  mini_shard: {
    id: 'mini_shard',
    name: '晶母碎影',
    role: '分裂快翼',
    tip: '由分裂晶母化出，轻触即碎，助推超高连击',
    hp: 38,
    radius: 11,
    speed: 112,
    score: 65,
    color: '#6EE7B7',
    shape: 'triangle',
  },
  lancer: {
    id: 'lancer',
    name: '穿云枪骑',
    role: '蓄力突刺',
    tip: '红线蓄力后高速冲锋；蓄力时斩击触发 2× 破招暴击',
    hp: 105,
    radius: 16,
    speed: 58,
    score: 160,
    color: '#F59E0B',
    shape: 'spear',
  },
  turret: {
    id: 'turret',
    name: '星炮核心',
    role: '弹幕炮台',
    tip: '发射可被【斩光弹反】的等离子球，反杀造成 3× 暴击',
    hp: 118,
    radius: 18,
    speed: 36,
    score: 180,
    color: '#E879F9',
    shape: 'hex',
  },
  aegis: {
    id: 'aegis',
    name: '玄盾守卫',
    role: '定向护盾',
    tip: '正面金盾格挡斩击；绕后或折光背刺触发 2.2× 弱点暴击',
    hp: 155,
    radius: 20,
    speed: 44,
    score: 230,
    color: '#FBBF24',
    shape: 'octagon',
  },
  bomber: {
    id: 'bomber',
    name: '爆裂星核',
    role: '连锁爆破',
    tip: '斩杀后 0.45 秒引爆大范围链式爆炸，清场利器',
    hp: 82,
    radius: 18,
    speed: 54,
    score: 190,
    color: '#F43F5E',
    shape: 'star',
  },
  splitter: {
    id: 'splitter',
    name: '分裂晶母',
    role: '增殖核心',
    tip: '被斩断后裂解为 3 枚晶母碎影，适合连斩续命',
    hp: 115,
    radius: 20,
    speed: 46,
    score: 210,
    color: '#34D399',
    shape: 'nested',
  },
  weaver: {
    id: 'weaver',
    name: '天罗光织',
    role: '激光织网',
    tip: '投射预警射线后发射激光；斩击冲刺期间完全无敌可穿光',
    hp: 132,
    radius: 18,
    speed: 32,
    score: 240,
    color: '#A78BFA',
    shape: 'obelisk',
  },
  anchor: {
    id: 'anchor',
    name: '引力奇点',
    role: '灵链增幅',
    tip: '链接强化周围敌人；优先斩碎奇点将震晕所有受链目标',
    hp: 165,
    radius: 21,
    speed: 28,
    score: 260,
    color: '#818CF8',
    shape: 'ring',
  },
};

export const BOSS_TYPES = [
  {
    id: 'solar_sentinel',
    wave: 5,
    name: '炽阳玄枢',
    en: 'SOLAR SENTINEL',
    subtitle: '星环护盾 · 弹反日轮',
    hp: 1150,
    radius: 36,
    color: '#FBBF24',
    accent: '#FB7185',
    score: 1500,
    petals: 3,
  },
  {
    id: 'void_weaver',
    wave: 10,
    name: '虚空织梦',
    en: 'VOID WEAVER',
    subtitle: '裂隙瞬移 · 十字光狱',
    hp: 1750,
    radius: 38,
    color: '#A78BFA',
    accent: '#38BDF8',
    score: 2400,
    petals: 0,
  },
  {
    id: 'crimson_leviathan',
    wave: 15,
    name: '断界龙枢',
    en: 'CRIMSON LEVIATHAN',
    subtitle: '四极龙晶 · 终焉斩界',
    hp: 2400,
    radius: 40,
    color: '#F43F5E',
    accent: '#FBBF24',
    score: 3600,
    petals: 4,
  },
];

export const RELICS = [
  {
    id: 'wall_ricochet',
    name: '绝壁折光',
    tag: 'chrono',
    rarity: 'rare',
    maxLevel: 3,
    desc: '斩击触壁反弹 +1 次，斩程 +16%，轻松打出折线背刺',
    short: '触壁反射 · 斩程+',
  },
  {
    id: 'echo_phantom',
    name: '残影追斩',
    tag: 'blade',
    rarity: 'epic',
    maxLevel: 3,
    desc: '每次斩击后 0.24 秒，青光残影沿原路径再斩一次（65%→115%）',
    short: '延迟残影二次斩',
  },
  {
    id: 'chain_lightning',
    name: '九霄连雷',
    tag: 'storm',
    rarity: 'rare',
    maxLevel: 3,
    desc: '斩中敌人时向周围 2/3/4 名目标降下连锁闪电',
    short: '命中传导连锁雷',
  },
  {
    id: 'blade_orbit',
    name: '周天飞刃',
    tag: 'blade',
    rarity: 'rare',
    maxLevel: 3,
    desc: '召唤 2/3/4 柄环绕等离子飞刃，自动切割近身敌机与弹幕',
    short: '环绕飞刃自动切',
  },
  {
    id: 'frost_nova',
    name: '玄冰爆裂',
    tag: 'frost',
    rarity: 'common',
    maxLevel: 3,
    desc: '落点绽放玄冰冲击波，冻结近身敌人并造成范围寒伤',
    short: '落点冰环冻结',
  },
  {
    id: 'singularity_pull',
    name: '黑洞归墟',
    tag: 'chrono',
    rarity: 'epic',
    maxLevel: 3,
    desc: '斩击落点短暂生成引力奇点，吸附敌群聚拢供下一刀全灭',
    short: '落点聚怪黑洞',
  },
  {
    id: 'parry_supernova',
    name: '弹反超新星',
    tag: 'storm',
    rarity: 'rare',
    maxLevel: 3,
    desc: '弹反敌弹裂变为 3 枚追踪星弹，并返还 +1 斩击充能',
    short: '弹反散射+返充能',
  },
  {
    id: 'cross_slash',
    name: '双生十字斩',
    tag: 'blade',
    rarity: 'rare',
    maxLevel: 3,
    desc: '单刀命中 2 名以上目标时，于中点迸发垂直星光十字斩',
    short: '多杀触发十字斩',
  },
  {
    id: 'blaze_wake',
    name: '赤焰残痕',
    tag: 'blaze',
    rarity: 'common',
    maxLevel: 3,
    desc: '斩击轨迹残留灼烧等离子火带 2.4 秒，持续炙烤穿越之敌',
    short: '斩痕燃火持续伤',
  },
  {
    id: 'time_weaver',
    name: '时停延展',
    tag: 'chrono',
    rarity: 'common',
    maxLevel: 3,
    desc: '瞄准时流速降至 8%，时停上限 +45%，瞄准斩暴击 +25%',
    short: '极慢时停+暴击',
  },
  {
    id: 'vampire_edge',
    name: '饮血锋芒',
    tag: 'blaze',
    rarity: 'epic',
    maxLevel: 3,
    desc: '每达成 12 连斩（升级降低门槛）回复 1 颗晶心并获瞬时护盾',
    short: '高连斩恢复生命',
  },
  {
    id: 'keen_edge',
    name: '无双锋锐',
    tag: 'blade',
    rarity: 'common',
    maxLevel: 3,
    desc: '斩击伤害 +30%，斩幅大幅加宽，切入敌阵更凌厉',
    short: '斩伤+30% · 刀幅+',
  },
  {
    id: 'overcharge_core',
    name: '聚能核心',
    tag: 'storm',
    rarity: 'common',
    maxLevel: 3,
    desc: '最大斩击充能 +1，充能恢复速度提升 32%',
    short: '充能上限+1 · 疾充',
  },
  {
    id: 'shatter_ice',
    name: '碎冰共振',
    tag: 'frost',
    rarity: 'rare',
    maxLevel: 3,
    desc: '斩杀受冰冻目标时迸射 6 枚穿透冰晶，冰冻易伤 +35%',
    short: '冻杀溅射穿透冰晶',
  },
  {
    id: 'meteor_slam',
    name: '星陨震波',
    tag: 'blaze',
    rarity: 'rare',
    maxLevel: 3,
    desc: '长距斩击落点轰出炽焰震波，造成重创并震碎玄盾',
    short: '长斩落点爆震破盾',
  },
  {
    id: 'shield_breaker',
    name: '破甲剑意',
    tag: 'blade',
    rarity: 'common',
    maxLevel: 3,
    desc: '斩击直接洞穿玄盾正面防护，对星穹首领伤害 +35%',
    short: '无视玄盾 · 首领克星',
  },
  {
    id: 'phase_aegis',
    name: '流光护盾',
    tag: 'chrono',
    rarity: 'rare',
    maxLevel: 3,
    desc: '每波自动生成可抵御 1 次伤害的折光护盾（满级每波 2 层）',
    short: '每波自动能量盾',
  },
  {
    id: 'fever_surge',
    name: '狂澜连舞',
    tag: 'storm',
    rarity: 'epic',
    maxLevel: 3,
    desc: '超载门槛降至 4 连击，连击保持时间 +45%，超载伤害 +45%',
    short: '极速超载 · 连击+',
  },
];

export const RELIC_MAP = Object.fromEntries(RELICS.map((r) => [r.id, r]));

// 手工调校的前 15 波节奏 + 16 波起无尽修罗波次生成器
export function buildWavePlan(wave) {
  if (wave % 5 === 0) {
    const idx = ((Math.floor(wave / 5) - 1) % BOSS_TYPES.length);
    const tier = Math.floor((wave - 1) / 15);
    const boss = BOSS_TYPES[idx];
    return {
      wave,
      isBoss: true,
      bossId: boss.id,
      bossTier: tier,
      title: tier > 0 ? `${boss.name} · 升阶 ${tier + 1}` : boss.name,
      subphases: [
        { delay: 0.5, enemies: [{ type: 'drone', count: 2 + tier }] },
      ],
    };
  }

  const presets = {
    1: [
      { delay: 0.25, enemies: [{ type: 'drone', count: 4 }, { type: 'turret', count: 1 }] },
      { delay: 3.4, enemies: [{ type: 'drone', count: 3 }, { type: 'bomber', count: 1 }] },
    ],
    2: [
      { delay: 0.25, enemies: [{ type: 'drone', count: 3 }, { type: 'lancer', count: 2 }] },
      { delay: 3.5, enemies: [{ type: 'turret', count: 2 }, { type: 'bomber', count: 1 }, { type: 'drone', count: 2 }] },
    ],
    3: [
      { delay: 0.25, enemies: [{ type: 'aegis', count: 2 }, { type: 'drone', count: 3 }] },
      { delay: 3.6, enemies: [{ type: 'splitter', count: 2 }, { type: 'turret', count: 1 }, { type: 'lancer', count: 1 }] },
    ],
    4: [
      { delay: 0.25, enemies: [{ type: 'weaver', count: 1 }, { type: 'drone', count: 4 }, { type: 'bomber', count: 1 }] },
      { delay: 3.8, enemies: [{ type: 'aegis', count: 2 }, { type: 'lancer', count: 2 }, { type: 'splitter', count: 1 }] },
    ],
    6: [
      { delay: 0.25, enemies: [{ type: 'anchor', count: 1 }, { type: 'drone', count: 4 }, { type: 'turret', count: 2 }] },
      { delay: 3.8, enemies: [{ type: 'lancer', count: 2 }, { type: 'bomber', count: 2 }, { type: 'aegis', count: 1 }] },
    ],
    7: [
      { delay: 0.25, enemies: [{ type: 'weaver', count: 2 }, { type: 'splitter', count: 2 }] },
      { delay: 4.0, enemies: [{ type: 'aegis', count: 2 }, { type: 'turret', count: 2 }, { type: 'drone', count: 3 }] },
    ],
    8: [
      { delay: 0.25, enemies: [{ type: 'anchor', count: 1 }, { type: 'bomber', count: 2 }, { type: 'lancer', count: 3 }] },
      { delay: 3.8, enemies: [{ type: 'splitter', count: 2 }, { type: 'weaver', count: 1 }, { type: 'aegis', count: 2 }] },
    ],
    9: [
      { delay: 0.25, enemies: [{ type: 'turret', count: 3 }, { type: 'aegis', count: 2 }, { type: 'drone', count: 3 }] },
      { delay: 4.0, enemies: [{ type: 'anchor', count: 1 }, { type: 'weaver', count: 2 }, { type: 'bomber', count: 2 }] },
    ],
  };

  if (presets[wave]) {
    return { wave, isBoss: false, subphases: presets[wave] };
  }

  // 波次 11+ 动态高能组合
  const scale = Math.min(8, Math.floor((wave - 6) / 2));
  const pool = ['drone', 'lancer', 'turret', 'aegis', 'bomber', 'splitter', 'weaver', 'anchor'];
  const pick = (offset) => pool[(wave * 3 + offset) % pool.length];
  return {
    wave,
    isBoss: false,
    subphases: [
      {
        delay: 0.25,
        enemies: [
          { type: pick(0), count: 2 + Math.floor(scale / 3) },
          { type: pick(2), count: 2 },
          { type: 'drone', count: 3 + Math.floor(scale / 2) },
        ],
      },
      {
        delay: 3.8,
        enemies: [
          { type: pick(4), count: 2 },
          { type: pick(5), count: 2 },
          { type: 'bomber', count: 1 + (wave % 2) },
          { type: 'anchor', count: 1 },
        ],
      },
    ],
  };
}
