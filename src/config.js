// 《理想之城 · POCKET MAYOR》核心配置：22项市政设施、3大地图、5级市长头衔、法令、任务与事件
export const LOGICAL_W = 480;
export const TOP_HUD_H = 92;
export const DOCK_H = 152;
export const BASE_GRID_SIZE = 12; // 初始核心城区 12×12（3×3 = 9 个核心地块）
export const SECTOR_SIZE = 4; // 每个可扩建领土地块 4×4（16 格）
export const SECTORS_PER_SIDE = 5; // 满版图 5×5 = 25 个地块（9 核心 + 16 扩建区）
export const MAX_GRID_SIZE = SECTOR_SIZE * SECTORS_PER_SIDE; // 20×20 = 400 格
export const GRID_SIZE = MAX_GRID_SIZE;
export const ISO_TW = 32; // 等距菱形半宽
export const ISO_TH = 16; // 等距菱形半高
export const DEFAULT_ZOOM = 1.02; // 移动端满屏沉浸默认缩放
export const GUIDELINE_REWARD = 500; // 新手引导完成建城嘉奖

// 初始已解锁的 3×3 核心城区（0..11 × 0..11）
export const CORE_SECTOR_IDS = [
  '0,0', '1,0', '2,0',
  '0,1', '1,1', '2,1',
  '0,2', '1,2', '2,2',
];

// 16 块可逐步扩建的 4×4 城市新领土（内环 7 块 + 外环大都会 9 块，总版图从 12×12 扩展至 20×20！）
export const LAND_SECTORS = [
  // ---- 内环扩建带（Ring 1：紧邻初始 12×12 东翼与南岸）----
  { id: '3,0', sx: 3, sy: 0, ring: 1, cost: 800, reqTier: 1, badge: '🌲', name: '东麓松林区', desc: '背倚苍松缓坡的清新东翼平地，适合拓展花园社区与新能源电站。' },
  { id: '3,1', sx: 3, sy: 1, ring: 1, cost: 800, reqTier: 1, badge: '🏙', name: '东城商贸平原', desc: '直连市政中轴大道的宽阔平坦新区，最适合布局现代 CBD 与公交枢纽。' },
  { id: '0,3', sx: 0, sy: 3, ring: 1, cost: 800, reqTier: 1, badge: '🛣', name: '南门迎宾新区', desc: '紧邻西部高速廊道南延的门户用地，交通高效便捷，适合产商融合。' },
  { id: '1,3', sx: 1, sy: 3, ring: 1, cost: 950, reqTier: 1, badge: '🌊', name: '晴湾滨海走廊', desc: '面向南部水岸的景观新区，适合规划亲水步道、文娱广场与高档住宅。' },
  { id: '3,2', sx: 3, sy: 2, ring: 1, cost: 1100, reqTier: 2, badge: '⛵', name: '东湾海景半岛', desc: '环抱内湾碧水的海景半岛，紧邻天然水岸可激活滨水增产与地价溢价。' },
  { id: '2,3', sx: 2, sy: 3, ring: 1, cost: 1100, reqTier: 2, badge: '🌴', name: '南岬生态绿洲', desc: '连接海湾与南岸的生态绿洲组团，适合公园群落、学校与观光文旅。' },
  { id: '3,3', sx: 3, sy: 3, ring: 1, cost: 1400, reqTier: 2, badge: '✨', name: '璀璨海湾岛心', desc: '东南双轴交汇的海湾核心地块，视野开阔，是地标摩天群首选。' },
  // ---- 外环大都会扩建带（Ring 2：国际名城 20×20 终极版图）----
  { id: '4,0', sx: 4, sy: 0, ring: 2, cost: 1600, reqTier: 3, badge: '🔬', name: '东北科创谷', desc: '静谧开阔的东北高地，适合大学城、零碳生态科创园与光伏矩阵。' },
  { id: '4,1', sx: 4, sy: 1, ring: 2, cost: 1600, reqTier: 3, badge: '🏢', name: '东郊总部基地', desc: '宽广规整的大都会东扩腹地，可容纳成片 Lv.3 商业与高密住宅组团。' },
  { id: '0,4', sx: 0, sy: 4, ring: 2, cost: 1600, reqTier: 3, badge: '🚌', name: '西南交通枢纽', desc: '紧贴区域高速南段的综合开发新区，打造南部副中心交通门户。' },
  { id: '1,4', sx: 1, sy: 4, ring: 2, cost: 1800, reqTier: 3, badge: '🏖', name: '南湾度假长滩', desc: '坐拥绵长黄金沙滩的滨海度假带，文旅地标与海景洋房收益极佳。' },
  { id: '4,2', sx: 4, sy: 2, ring: 2, cost: 1900, reqTier: 3, badge: '⚓', name: '东方航运港区', desc: '面向东海的广阔滨海平原，适合现代智造产业与滨水泵站群。' },
  { id: '2,4', sx: 2, sy: 4, ring: 2, cost: 1900, reqTier: 3, badge: '🎡', name: '碧海观光新区', desc: '南临碧海的阳光旅游新城，布局体育中心与市民广场可引爆客流。' },
  { id: '4,3', sx: 4, sy: 3, ring: 2, cost: 2200, reqTier: 4, badge: '🗼', name: '翡翠灯塔岬角', desc: '视野横跨东海与内湾的黄金岬角，天际线地标与生态植物园绝佳选址。' },
  { id: '3,4', sx: 3, sy: 4, ring: 2, cost: 2200, reqTier: 4, badge: '🌅', name: '黄金沙滩湾畔', desc: '绝美日落海岸线与细腻金沙，构筑大都会最令人向往的滨海豪宅区。' },
  { id: '4,4', sx: 4, sy: 4, ring: 2, cost: 2800, reqTier: 4, badge: '👑', name: '天际传奇海角', desc: '大都会版图的终极滨海明珠，双面观海，见证国际名城的传奇封顶！' },
].map((sec) => ({
  ...sec,
  x0: sec.sx * SECTOR_SIZE,
  y0: sec.sy * SECTOR_SIZE,
  x1: (sec.sx + 1) * SECTOR_SIZE - 1,
  y1: (sec.sy + 1) * SECTOR_SIZE - 1,
}));

export const LAND_SECTOR_BY_ID = Object.fromEntries(LAND_SECTORS.map((s) => [s.id, s]));

export const SAVE_KEY = 'pocket-mayor-save-v1';
export const DAY_DURATION = 3.6; // 1x 速度下每个城市日秒数

export const CATEGORIES = [
  { id: 'roads', name: '道路', icon: '🛣', color: '#64748B' },
  { id: 'zones', name: '分区', icon: '🏘', color: '#10B981' },
  { id: 'utilities', name: '水电', icon: '⚡', color: '#F59E0B' },
  { id: 'services', name: '服务', icon: '🏥', color: '#EF4444' },
  { id: 'leisure', name: '文娱', icon: '🌳', color: '#22C55E' },
  { id: 'landmarks', name: '地标', icon: '🗼', color: '#A855F7' },
];

export const OVERLAY_MODES = [
  { id: 'normal', name: '实景', short: '实景', color: '#38BDF8' },
  { id: 'power', name: '电网', short: '电力', color: '#FBBF24' },
  { id: 'water', name: '水网', short: '水务', color: '#38BDF8' },
  { id: 'services', name: '服务', short: '服务', color: '#F87171' },
  { id: 'landvalue', name: '地价', short: '地价', color: '#F59E0B' },
  { id: 'pollution', name: '生态', short: '生态', color: '#A3E635' },
  { id: 'happiness', name: '幸福', short: '幸福', color: '#34D399' },
];

// 五维城市评级档位（综合宜居/经济/生态/交通/科教 0..100 均分）
export const CITY_GRADES = [
  { grade: 'S', min: 85, title: '世界理想名城', color: '#FBBF24' },
  { grade: 'A', min: 72, title: '宜居标杆都市', color: '#34D399' },
  { grade: 'B', min: 58, title: '稳健成长新城', color: '#38BDF8' },
  { grade: 'C', min: 0, title: '起步规划小镇', color: '#94A3B8' },
];

// 22 类建筑专属风格档案（每栋建筑独有建筑流派、主题色系、专属音效类型与特色互动说明）
export const BUILDING_STYLES = {
  road: { arch: '现代沥青城市干道', badge: '🛣', theme: '#475569', soft: '#1E293B', sound: 'road', uxRole: 'transit' },
  avenue: { arch: '法式梧桐林荫大道', badge: '🌿', theme: '#10B981', soft: '#064E3B', sound: 'leisure', uxRole: 'transit' },
  bus_stop: { arch: '玻璃拱顶 TOD 公交枢纽', badge: '🚌', theme: '#0284C7', soft: '#0C4A6E', sound: 'service', uxRole: 'transit' },
  residential: {
    arch: '田园洋房 · 欧陆红砖 · 垂直森林',
    lvArch: ['田园红顶双拼洋房', '欧陆红砖花园公寓', '垂直森林空中云筑'],
    badge: '🏡',
    theme: '#10B981',
    soft: '#064E3B',
    sound: 'residential',
    uxRole: 'residential',
  },
  commercial: {
    arch: '文创街铺 · 玻璃商街 · 双子 CBD',
    lvArch: ['街角咖啡文创商铺', '玻璃幕墙潮流商场', '停机坪流线金融双塔'],
    badge: '🏬',
    theme: '#3B82F6',
    soft: '#1E3A8A',
    sound: 'commercial',
    uxRole: 'commercial',
  },
  industrial: {
    arch: '红砖工坊 · 精密智造 · 生态科创',
    lvArch: ['红砖蒸汽制造工坊', '银蓝锯齿精密智造厂', '零碳垂直生态科创谷'],
    badge: '🏭',
    theme: '#F59E0B',
    soft: '#78350F',
    sound: 'industrial',
    uxRole: 'industrial',
  },
  wind_turbine: { arch: '北欧极简白色风电塔', badge: '🌬', theme: '#38BDF8', soft: '#0C4A6E', sound: 'power', uxRole: 'power' },
  solar_plant: { arch: '蓝晶光伏矩阵电站', badge: '☀', theme: '#2563EB', soft: '#1E3A8A', sound: 'power', uxRole: 'power' },
  power_plant: { arch: '工业红白双烟囱电厂', badge: '⚡', theme: '#EA580C', soft: '#7C2D12', sound: 'industrial', uxRole: 'power' },
  water_tower: { arch: '经典蓝白高架重力水塔', badge: '💧', theme: '#0EA5E9', soft: '#0C4A6E', sound: 'water', uxRole: 'water' },
  water_pump: { arch: '现代银罐海绵净水厂', badge: '💧', theme: '#0284C7', soft: '#082F49', sound: 'water', uxRole: 'water' },
  fire_station: { arch: '美式红砖拱门消防局', badge: '🚒', theme: '#DC2626', soft: '#7F1D1D', sound: 'service', uxRole: 'service' },
  police_station: { arch: '现代蓝盾警政署', badge: '🚓', theme: '#2563EB', soft: '#1E3A8A', sound: 'service', uxRole: 'service' },
  hospital: { arch: '白翼停机坪三甲医疗中心', badge: '🏥', theme: '#F43F5E', soft: '#881337', sound: 'service', uxRole: 'service' },
  school: { arch: '红砖钟楼育才学院', badge: '🏫', theme: '#D97706', soft: '#78350F', sound: 'service', uxRole: 'service' },
  university: { arch: '穹顶博雅理工学府', badge: '🎓', theme: '#7C3AED', soft: '#4C1D95', sound: 'landmark', uxRole: 'service' },
  park: { arch: '樱花锦鲤和风社区公园', badge: '🌸', theme: '#16A34A', soft: '#14532D', sound: 'leisure', uxRole: 'leisure' },
  plaza: { arch: '魔方艺术喷泉市民广场', badge: '⛲', theme: '#0D9488', soft: '#134E4A', sound: 'leisure', uxRole: 'leisure' },
  stadium: { arch: '银弧流线型国际体育中心', badge: '🏟', theme: '#E11D48', soft: '#881337', sound: 'landmark', uxRole: 'leisure' },
  city_hall: {
    arch: '新古典议政厅 · 金顶议会大厦',
    lvArch: ['新古典柱廊市政厅', '双翼钟楼古典市政大厦', '鎏金穹顶国际议政厅'],
    badge: '🏛',
    theme: '#CA8A04',
    soft: '#713F12',
    sound: 'landmark',
    uxRole: 'landmark',
  },
  tower: { arch: '天际球形观光电视塔', badge: '🗼', theme: '#9333EA', soft: '#581C87', sound: 'landmark', uxRole: 'landmark' },
  central_park: { arch: '维多利亚玻璃穹顶生态植物园', badge: '🌿', theme: '#059669', soft: '#064E3B', sound: 'landmark', uxRole: 'landmark' },
};

export const TAX_LEVELS = [
  { rate: 5, label: '低税 5%', happyDelta: 8, demandBonus: 14, mult: 0.72, desc: '吸引新市民快速入驻' },
  { rate: 8, label: '标准 8%', happyDelta: 0, demandBonus: 0, mult: 1.0, desc: '财政与民意稳健均衡' },
  { rate: 12, label: '高税 12%', happyDelta: -10, demandBonus: -16, mult: 1.38, desc: '快速筹资但降低满意度' },
];

// 22 项可建造市政设施（严格覆盖 6 大类：道路3 / 分区3 / 水电5 / 服务5 / 文娱3 / 地标3）
export const FACILITIES = [
  // ---- 1. 道路与交通 (3) ----
  {
    id: 'road',
    cat: 'roads',
    name: '柏油大道',
    short: '柏油路',
    cost: 20,
    upkeep: 0,
    tier: 1,
    isRoad: true,
    paintable: true,
    powerUse: 0,
    waterUse: 0,
    color: '#475569',
    accent: '#CBD5E1',
    tag: '联通水电车流',
    desc: '城市动脉：连接建筑与市政厅，自动生成路口、斑马线与车流。',
  },
  {
    id: 'avenue',
    cat: 'roads',
    name: '林荫大道',
    short: '林荫道',
    cost: 60,
    upkeep: 2,
    tier: 2,
    isRoad: true,
    paintable: true,
    powerUse: 1,
    waterUse: 1,
    happyBonus: 5,
    scrub: 8,
    radius: 1.8,
    color: '#334155',
    accent: '#34D399',
    tag: '+幸福 减噪降污',
    desc: '中央绿化带主干道，提升沿线幸福度并净化周边工业污染。',
  },
  {
    id: 'bus_stop',
    cat: 'roads',
    name: '公交枢纽',
    short: '公交站',
    cost: 180,
    upkeep: 10,
    tier: 2,
    needsRoad: true,
    powerUse: 6,
    waterUse: 2,
    serviceType: 'transit',
    radius: 3.6,
    happyBonus: 6,
    color: '#0284C7',
    accent: '#38BDF8',
    tag: '3.6格商业增收',
    desc: '高效公交接驳站，显著提升半径 3.6 格内商业收益与市民出行满意度。',
  },

  // ---- 2. 城市分区 (3，均支持自动升级 Lv.1 -> Lv.2 -> Lv.3) ----
  {
    id: 'residential',
    cat: 'zones',
    name: '住宅区',
    short: '住宅区',
    cost: 100,
    upkeep: 0,
    tier: 1,
    zone: 'R',
    needsRoad: true,
    powerUse: 5,
    waterUse: 5,
    popCap: [30, 76, 160],
    taxBase: [18, 46, 98],
    color: '#10B981',
    accent: '#A7F3D0',
    tag: '自动升级·人口',
    desc: '市民家园：通水电路后自动从温馨洋房升级为花园公寓与天际住宅楼。',
  },
  {
    id: 'commercial',
    cat: 'zones',
    name: '商业街',
    short: '商业街',
    cost: 130,
    upkeep: 0,
    tier: 1,
    zone: 'C',
    needsRoad: true,
    powerUse: 7,
    waterUse: 5,
    jobsCap: [18, 48, 108],
    taxBase: [28, 72, 152],
    color: '#3B82F6',
    accent: '#93C5FD',
    tag: '高额税收·就业',
    desc: '繁华商圈：提供大量服务业岗位与高额商业税收，紧邻公交与广场更佳。',
  },
  {
    id: 'industrial',
    cat: 'zones',
    name: '产业园',
    short: '产业园',
    cost: 140,
    upkeep: 0,
    tier: 1,
    zone: 'I',
    needsRoad: true,
    powerUse: 9,
    waterUse: 7,
    jobsCap: [24, 60, 125],
    taxBase: [34, 82, 165],
    pollution: 16,
    radius: 2.6,
    color: '#F59E0B',
    accent: '#FDE68A',
    tag: '强力产税·可转科创',
    desc: '工业与智造基地：产税强劲但有轻度污染；有理工学院覆盖后自动蜕变为清洁科创园。',
  },

  // ---- 3. 水电能源 (5) ----
  {
    id: 'wind_turbine',
    cat: 'utilities',
    name: '风力电站',
    short: '风力电',
    cost: 220,
    upkeep: 10,
    tier: 1,
    powerGen: 48,
    powerUse: 0,
    waterUse: 0,
    color: '#E2E8F0',
    accent: '#38BDF8',
    tag: '+48⚡ 洁净',
    desc: '绿色风车机组，洁净零排放，适合早期起步或零散供电补齐。',
  },
  {
    id: 'solar_plant',
    cat: 'utilities',
    name: '光伏电站',
    short: '光伏电',
    cost: 460,
    upkeep: 18,
    tier: 2,
    powerGen: 105,
    powerUse: 0,
    waterUse: 2,
    color: '#1D4ED8',
    accent: '#FBBF24',
    tag: '+105⚡ 洁净',
    desc: '高效太阳能光伏矩阵，大功率洁净供电，是现代都市主力电源。',
  },
  {
    id: 'power_plant',
    cat: 'utilities',
    name: '火力电厂',
    short: '火电厂',
    cost: 360,
    upkeep: 24,
    tier: 1,
    powerGen: 175,
    powerUse: 0,
    waterUse: 8,
    pollution: 28,
    radius: 3.0,
    color: '#EA580C',
    accent: '#FB923C',
    tag: '+175⚡ 高产',
    desc: '超高性价比巨量发电厂，会产生烟尘污染，请远离住宅区布局。',
  },
  {
    id: 'water_tower',
    cat: 'utilities',
    name: '城市水塔',
    short: '水塔',
    cost: 190,
    upkeep: 8,
    tier: 1,
    waterGen: 64,
    powerUse: 4,
    waterUse: 0,
    color: '#0EA5E9',
    accent: '#BAE6FD',
    tag: '+64💧 通用',
    desc: '经典高架蓄水塔，为全城提供稳定清洁的日常自来水供应。',
  },
  {
    id: 'water_pump',
    cat: 'utilities',
    name: '滨水泵站',
    short: '水泵站',
    cost: 420,
    upkeep: 16,
    tier: 2,
    waterGen: 145,
    waterfrontBonusGen: 45,
    powerUse: 10,
    waterUse: 0,
    color: '#0284C7',
    accent: '#7DD3FC',
    tag: '+145💧 临水+',
    desc: '大型现代化净水泵站；紧邻河道或海岸建造时额外增产 +45 kL！',
  },

  // ---- 4. 公共服务 (5) ----
  {
    id: 'fire_station',
    cat: 'services',
    name: '消防局',
    short: '消防局',
    cost: 320,
    upkeep: 16,
    tier: 1,
    needsRoad: true,
    powerUse: 8,
    waterUse: 8,
    serviceType: 'fire',
    radius: 4.2,
    happyBonus: 7,
    color: '#DC2626',
    accent: '#FCA5A5',
    tag: '消防 4.2格',
    desc: '扑灭火灾隐患、守护居民与工厂安全，提升范围内地价与幸福度。',
  },
  {
    id: 'police_station',
    cat: 'services',
    name: '警察局',
    short: '警察局',
    cost: 350,
    upkeep: 18,
    tier: 2,
    needsRoad: true,
    powerUse: 8,
    waterUse: 6,
    serviceType: 'police',
    radius: 4.2,
    happyBonus: 9,
    color: '#2563EB',
    accent: '#93C5FD',
    tag: '治安 4.2格',
    desc: '维护治安、降低犯罪率，是商业街与住宅区迈向 Lv.3 的关键支撑。',
  },
  {
    id: 'hospital',
    cat: 'services',
    name: '中心医院',
    short: '大医院',
    cost: 560,
    upkeep: 28,
    tier: 3,
    needsRoad: true,
    powerUse: 14,
    waterUse: 14,
    serviceType: 'health',
    radius: 4.6,
    happyBonus: 13,
    color: '#F43F5E',
    accent: '#FECDD3',
    tag: '医疗 4.6格',
    desc: '配备楼顶停机坪的三甲医院，极大提高市民健康度与人口成长上限。',
  },
  {
    id: 'school',
    cat: 'services',
    name: '育才学校',
    short: '学校',
    cost: 340,
    upkeep: 16,
    tier: 2,
    needsRoad: true,
    powerUse: 8,
    waterUse: 6,
    serviceType: 'edu',
    radius: 4.2,
    happyBonus: 10,
    color: '#D97706',
    accent: '#FDE68A',
    tag: '教育 4.2格',
    desc: '优质学区学校，提升周边地价、促进高素质市民安家并提高商业效率。',
  },
  {
    id: 'university',
    cat: 'services',
    name: '理工学院',
    short: '大学',
    cost: 820,
    upkeep: 36,
    tier: 3,
    needsRoad: true,
    powerUse: 18,
    waterUse: 14,
    serviceType: 'edu',
    isUniversity: true,
    radius: 5.5,
    globalHappy: 6,
    happyBonus: 12,
    color: '#7C3AED',
    accent: '#DDD6FE',
    tag: '全城科创',
    desc: '顶尖学府：赋予全城教育与税收加成，并让产业园转型为低污染科创园！',
  },

  // ---- 5. 生态与文娱 (3) ----
  {
    id: 'park',
    cat: 'leisure',
    name: '街心公园',
    short: '公园',
    cost: 120,
    upkeep: 4,
    tier: 1,
    powerUse: 2,
    waterUse: 3,
    serviceType: 'park',
    radius: 2.8,
    happyBonus: 11,
    scrub: 18,
    color: '#16A34A',
    accent: '#86EFAC',
    tag: '+11☺ 强力吸污',
    desc: '绿树成荫的社区公园，大幅净化工业污染并让周边住宅更快升级。',
  },
  {
    id: 'plaza',
    cat: 'leisure',
    name: '市民广场',
    short: '广场',
    cost: 280,
    upkeep: 10,
    tier: 2,
    needsRoad: true,
    powerUse: 6,
    waterUse: 6,
    serviceType: 'park',
    radius: 3.6,
    happyBonus: 14,
    scrub: 12,
    tourism: 26,
    color: '#0D9488',
    accent: '#99F6E4',
    tag: '+14☺ 喷泉商圈',
    desc: '中心音乐喷泉广场，吸引市民与游客消费，显著拉升周边地价。',
  },
  {
    id: 'stadium',
    cat: 'leisure',
    name: '体育中心',
    short: '体育馆',
    cost: 960,
    upkeep: 40,
    tier: 3,
    needsRoad: true,
    powerUse: 22,
    waterUse: 16,
    serviceType: 'park',
    radius: 5.0,
    globalHappy: 8,
    happyBonus: 14,
    tourism: 115,
    color: '#E11D48',
    accent: '#FDA4AF',
    tag: '全城+8☺ 赛事创收',
    desc: '现代化综合体育场，承接大型赛事与演唱会，带来可观文旅收入！',
  },

  // ---- 6. 城市地标 (3) ----
  {
    id: 'city_hall',
    cat: 'landmarks',
    name: '市政厅',
    short: '市政厅',
    cost: 600,
    upkeep: 0,
    tier: 1,
    unique: true,
    indestructible: true,
    powerGen: 24,
    waterGen: 24,
    powerUse: 0,
    waterUse: 0,
    globalHappy: 5,
    radius: 3.5,
    happyBonus: 8,
    color: '#CA8A04',
    accent: '#FEF08A',
    tag: '城市核心·可升级',
    desc: '你的市长办公中枢：自带应急水电与每日财政拨款，升级可提高市政拨款！',
  },
  {
    id: 'tower',
    cat: 'landmarks',
    name: '观光电视塔',
    short: '观光塔',
    cost: 1600,
    upkeep: 45,
    tier: 4,
    unique: true,
    needsRoad: true,
    powerUse: 24,
    waterUse: 10,
    globalHappy: 11,
    radius: 5.5,
    happyBonus: 16,
    tourism: 230,
    color: '#9333EA',
    accent: '#F5D0FE',
    tag: '地标·全城+11☺',
    desc: '高耸入云的天际观光塔，极大提升城市声望与每日观光旅游营收。',
  },
  {
    id: 'central_park',
    cat: 'landmarks',
    name: '生态植物园',
    short: '植物园',
    cost: 1350,
    upkeep: 34,
    tier: 4,
    unique: true,
    needsRoad: true,
    powerUse: 14,
    waterUse: 18,
    serviceType: 'park',
    globalHappy: 10,
    globalScrub: 12,
    radius: 5.2,
    happyBonus: 18,
    scrub: 36,
    tourism: 155,
    color: '#059669',
    accent: '#A7F3D0',
    tag: '玻璃穹顶·全城净绿',
    desc: '玻璃生态温室地标，强力净化全城空气污染并大幅提升市民幸福感。',
  },
];

export const FACILITY_MAP = Object.fromEntries(FACILITIES.map((f) => [f.id, f]));

// 5 级市长头衔与里程碑解锁
export const MAYOR_TIERS = [
  {
    tier: 1,
    title: '初创小镇',
    en: 'HAMLET',
    popReq: 0,
    happyReq: 0,
    grant: 0,
    badgeColor: '#38BDF8',
    reqText: '起步阶段：铺路、通水电、建家园',
    unlockText: '道路、三大分区、风电/火电、水塔、公园、消防局',
  },
  {
    tier: 2,
    title: '活力镇区',
    en: 'TOWN',
    popReq: 80,
    happyReq: 62,
    facilityReq: ['fire_station'],
    grant: 1500,
    badgeColor: '#34D399',
    reqText: '人口 ≥ 80 · 幸福 ≥ 62% · 建有消防局',
    unlockText: '林荫大道、公交枢纽、光伏电站、滨水泵站、警察局、学校、市民广场',
  },
  {
    tier: 3,
    title: '繁华都市',
    en: 'CITY',
    popReq: 260,
    happyReq: 70,
    facilityReq: ['police_station', 'school'],
    grant: 3000,
    badgeColor: '#FBBF24',
    reqText: '人口 ≥ 260 · 幸福 ≥ 70% · 建有警察局与学校',
    unlockText: '中心医院、理工学院、体育中心',
  },
  {
    tier: 4,
    title: '现代都会',
    en: 'METROPOLIS',
    popReq: 580,
    happyReq: 76,
    facilityReq: ['hospital', 'university'],
    grant: 5500,
    badgeColor: '#C084FC',
    reqText: '人口 ≥ 580 · 幸福 ≥ 76% · 建有中心医院与理工学院',
    unlockText: '观光电视塔、生态植物园',
  },
  {
    tier: 5,
    title: '国际名城',
    en: 'MEGAPOLIS',
    popReq: 1050,
    happyReq: 82,
    anyFacilityReq: ['tower', 'central_park'],
    grant: 10000,
    badgeColor: '#F43F5E',
    reqText: '人口 ≥ 1050 · 幸福 ≥ 82% · 建成至少 1 座奇观地标',
    unlockText: '荣膺「传奇市长」金勋章，开启无尽理想大都会建设！',
  },
];

// 8 项市长专项引导任务（每完成一项立刻可领取专项经费）
export const MAYOR_QUESTS = [
  {
    id: 'first_homes',
    title: '安居乐业',
    desc: '铺设道路并建成至少 3 处住宅区',
    reward: 450,
    check: (s) => s.counts.residential >= 3 && s.roadCount >= 4,
    progress: (s) => `${Math.min(3, s.counts.residential)}/3 住宅`,
  },
  {
    id: 'power_water',
    title: '水电无忧',
    desc: '建造水电设施并保障全城电力与供水充足',
    reward: 500,
    check: (s) => s.powerFacilities >= 1 && s.waterFacilities >= 1 && s.powerSupply >= s.powerDemand && s.waterSupply >= s.waterDemand,
    progress: (s) =>
      `电${s.powerFacilities >= 1 && s.powerSupply >= s.powerDemand ? '✓' : `${s.powerSupply}/${s.powerDemand}`} 水${s.waterFacilities >= 1 && s.waterSupply >= s.waterDemand ? '✓' : `${s.waterSupply}/${s.waterDemand}`}`,
  },
  {
    id: 'work_shop',
    title: '商工并举',
    desc: '建成 2 处商业街与 2 处产业园',
    reward: 650,
    check: (s) => s.counts.commercial >= 2 && s.counts.industrial >= 2,
    progress: (s) => `商${Math.min(2, s.counts.commercial)}/2 产${Math.min(2, s.counts.industrial)}/2`,
  },
  {
    id: 'green_safe',
    title: '宜居防线',
    desc: '建造 1 座消防局与 2 处公园/广场',
    reward: 800,
    check: (s) => s.counts.fire_station >= 1 && s.counts.park + s.counts.plaza >= 2,
    progress: (s) => `消防${Math.min(1, s.counts.fire_station)}/1 绿地${Math.min(2, s.counts.park + s.counts.plaza)}/2`,
  },
  {
    id: 'expand_land',
    title: '开疆拓土',
    desc: '完成至少 1 次城市领土扩建（解锁 4×4 新区）',
    reward: 600,
    check: (s) => (s.expandedSectors || 0) >= 1,
    progress: (s) => `${Math.min(1, s.expandedSectors || 0)}/1 新区`,
  },
  {
    id: 'upgrade_skyline',
    title: '拔地而起',
    desc: '至少 4 处分区自然升级至 Lv.2 或以上',
    reward: 1100,
    check: (s) => s.lv2PlusZones >= 4,
    progress: (s) => `${Math.min(4, s.lv2PlusZones)}/4 高阶区`,
  },
  {
    id: 'civic_trio',
    title: '民生齐全',
    desc: '同时拥有警察局、学校与中心医院',
    reward: 1600,
    check: (s) => s.counts.police_station >= 1 && s.counts.school >= 1 && s.counts.hospital >= 1,
    progress: (s) => `${[s.counts.police_station, s.counts.school, s.counts.hospital].filter((n) => n > 0).length}/3 设施`,
  },
  {
    id: 'tech_city',
    title: '科教兴城',
    desc: '建有理工学院且市民幸福度达到 80%',
    reward: 2200,
    check: (s) => s.counts.university >= 1 && s.happiness >= 80,
    progress: (s) => `大学${s.counts.university ? '✓' : '✗'} · 幸福${Math.round(s.happiness)}%`,
  },
  {
    id: 'grand_landmark',
    title: '地标荣耀',
    desc: '建成观光电视塔或生态植物园',
    reward: 3500,
    check: (s) => s.counts.tower >= 1 || s.counts.central_park >= 1,
    progress: (s) => `${s.counts.tower + s.counts.central_park >= 1 ? '1/1' : '0/1'} 地标`,
  },
];

// 5 项市政法令（可在市政面板实时开关）
export const POLICIES = [
  {
    id: 'green_subsidy',
    name: '绿色环保补贴',
    tier: 1,
    upkeep: 28,
    happyBonus: 6,
    pollutionMult: 0.72,
    desc: '全城污染 -28%，市民幸福 +6',
  },
  {
    id: 'free_transit',
    name: '免费公共交通',
    tier: 2,
    upkeep: 42,
    happyBonus: 8,
    commercialMult: 1.15,
    desc: '商业税收 +15%，市民幸福 +8',
  },
  {
    id: 'business_grant',
    name: '招商引资计划',
    tier: 2,
    upkeep: 36,
    industrialMult: 1.22,
    commercialMult: 1.1,
    desc: '产业税收 +22%，商业税收 +10%',
  },
  {
    id: 'universal_care',
    name: '全民健康保障',
    tier: 3,
    upkeep: 65,
    happyBonus: 11,
    growthMult: 1.35,
    desc: '分区升级速度 +35%，市民幸福 +11',
  },
  {
    id: 'night_market',
    name: '星光夜经济',
    tier: 3,
    upkeep: 30,
    tourismMult: 1.4,
    commercialMult: 1.12,
    happyBonus: 4,
    desc: '文旅收入 +40%，商业 +12%，幸福 +4',
  },
];

// 8 项市民请愿 / 城市随机事件
export const CITY_EVENTS = [
  {
    id: 'tech_fair',
    title: '创客科技嘉年华',
    desc: '本地青年创业者希望举办为期一周的科技集市，向市长申请场地与补贴支持。',
    choiceA: { label: '资助举办 (-$380)', cash: -380, happy: 9, buffDays: 6, incomeMult: 1.2, result: '嘉年华火爆全城，幸福与商业双双飙升！' },
    choiceB: { label: '收取展位费 (+$460)', cash: 460, happy: -2, buffDays: 0, incomeMult: 1.0, result: '市财政入账 $460，活动平顺落幕。' },
  },
  {
    id: 'green_day',
    title: '全民植树生态日',
    desc: '环保志愿者倡议在全城开展义务植树与社区美化活动。',
    choiceA: { label: '采购树苗 (-$260)', cash: -260, happy: 10, buffDays: 8, incomeMult: 1.05, result: '全城绿意盎然，空气更清新，市民点赞！' },
    choiceB: { label: '市民自发组织 ($0)', cash: 0, happy: 3, buffDays: 0, incomeMult: 1.0, result: '志愿者们在社区种下了新绿。' },
  },
  {
    id: 'fire_alert',
    title: '工业区火情警报',
    desc: '一处仓库电线短路引发火情！消防系统覆盖情况将决定处置成本。',
    requiresService: 'fire',
    choiceA: { label: '消防紧急出警', cash: -220, cashIfCovered: 320, happy: 5, happyIfCovered: 8, buffDays: 0, incomeMult: 1.0, result: '消防官兵火速扑灭险情！' },
    choiceB: { label: '企业自行处理', cash: 0, cashIfCovered: 180, happy: -7, happyIfCovered: 3, buffDays: 0, incomeMult: 1.0, result: '火情虽已控制，但市民呼吁加强消防覆盖。' },
  },
  {
    id: 'music_fest',
    title: '夏日滨海音乐节',
    desc: '知名乐团计划来我市举办露天音乐节，预计吸引周边大量游客！',
    choiceA: { label: '官方合办 (-$500)', cash: -500, happy: 11, buffDays: 7, incomeMult: 1.28, result: '全城沸腾！酒店商圈爆满，文旅收入大涨！' },
    choiceB: { label: '颁发许可 (+$350)', cash: 350, happy: 4, buffDays: 0, incomeMult: 1.0, result: '轻松收获场地许可费与好评！' },
  },
  {
    id: 'investor_visit',
    title: '跨国总部考察团',
    desc: '一家明星科技集团正在考察我市营商环境，考虑设立区域研发中心。',
    choiceA: { label: '税收减免引凤 (-$300)', cash: -300, happy: 6, buffDays: 8, incomeMult: 1.24, result: '企业正式落户！带动连续数日产税高增长。' },
    choiceB: { label: '按标准招商 (+$600)', cash: 600, happy: 1, buffDays: 0, incomeMult: 1.0, result: '签订标准合作协议，首笔招商金入账。' },
  },
  {
    id: 'marathon',
    title: '国际城市马拉松',
    desc: '体育局提议沿城市大道举办首届半程马拉松赛，展现城市风貌。',
    choiceA: { label: '高规格承办 (-$420)', cash: -420, happy: 12, buffDays: 6, incomeMult: 1.18, result: '赛事直播传遍全国，市民自豪感爆棚！' },
    choiceB: { label: '举办社区健康跑 (-$80)', cash: -80, happy: 5, buffDays: 0, incomeMult: 1.0, result: '轻巧温馨的市民健身活动广受好评。' },
  },
  {
    id: 'storm_test',
    title: '强降雨排水大考',
    desc: '气象台发布强对流暴雨预警，考验城市基础设施与应急准备。',
    requiresService: 'health',
    choiceA: { label: '全面防汛调度 (-$240)', cash: -240, cashIfCovered: 260, happy: 6, happyIfCovered: 9, buffDays: 0, incomeMult: 1.0, result: '城市安然度过暴雨，市政应急获盛赞！' },
    choiceB: { label: '常规值守 ($0)', cash: 0, cashIfCovered: 100, happy: -6, happyIfCovered: 2, buffDays: 0, incomeMult: 1.0, result: '局部路面积水已退去，部分市民略有怨言。' },
  },
  {
    id: 'edu_award',
    title: '青年学者科研突破',
    desc: '本市师生在新能源与城市规划竞赛中斩获金奖！',
    choiceA: { label: '设立市长奖学金 (-$320)', cash: -320, happy: 10, buffDays: 7, incomeMult: 1.16, result: '全城掀起了崇尚科创与实干的新风尚！' },
    choiceB: { label: '公开表彰嘉奖 (+$280)', cash: 280, happy: 5, buffDays: 0, incomeMult: 1.0, result: '上级拨付科教奖励金，市民欢欣鼓舞！' },
  },
  {
    id: 'hearing_tod',
    title: '听证会：老街堵车怎么治？',
    isHearing: true,
    knowledgeNote: '诱发需求定律：单纯拓宽车道只会引来更多私家车，TOD 公交与林荫步行才是治堵良策。',
    desc: '市中心早晚高峰拥堵，规划听证会上出现「发展公交林荫道」与「拆除公园扩宽马路」两种方案。',
    choiceA: { label: '优先公交与林荫道 (-$260)', cash: -260, happy: 11, buffDays: 7, incomeMult: 1.18, result: '规划专家一致赞赏！遵循 TOD 原则，商圈客流与通行双丰收！' },
    choiceB: { label: '缩减绿化拓宽车道 (+$180)', cash: 180, happy: -5, buffDays: 0, incomeMult: 1.0, result: '短期省了预算，但「诱发需求」令私家车激增，市民颇有怨言。' },
  },
  {
    id: 'hearing_sponge',
    title: '听证会：海绵城市防涝改造',
    isHearing: true,
    knowledgeNote: '海绵城市通过透水铺装与公园湿地蓄水缓排，比单纯修深排污管更具长期生态价值。',
    desc: '雨季临近，水务局建议在社区广场与公园增设雨水花园与透水铺装，打造海绵城市。',
    choiceA: { label: '建设海绵绿地系统 (-$300)', cash: -300, happy: 10, buffDays: 8, incomeMult: 1.15, result: '暴雨被公园湿地温柔吸纳并循环利用，荣获国家级海绵城市示范奖！' },
    choiceB: { label: '暂缓改造维持现状 ($0)', cash: 0, happy: -3, buffDays: 0, incomeMult: 1.0, result: '省下了当下经费，但雨季内涝风险依然存在。' },
  },
];

// 3 大特色可扩建海滨/河流地形地图（初始 12×12 核心，可逐步拓城至 20×20 大都会）
export const MAPS = [
  {
    id: 'sunny_bay',
    name: '晴湾半岛',
    en: 'SUNNY BAY',
    desc: '南临碧海、北倚苍松，地势平坦开阔，支持东扩南拓至 20×20 滨海大都会。',
    startCash: 3400,
    tourismBonus: 1.0,
    color: '#0EA5E9',
    cityHallPos: [5, 4],
    highwayRow: 5,
    starterRoads: [
      [5, 5],
      [4, 5],
      [6, 5],
      [5, 6],
    ],
    // 返回 'grass' | 'water' | 'sand' | 'hill'（完整覆盖 20×20 可扩建世界，全部新区陆路连通）
    terrainAt(x, y) {
      // 1) 晴湾核心内湾泻湖（(10,11),(11,10),(11,11),(12,11)）——开局即享滨水加成，且南/东主通道完全畅通
      if ((x === 10 && y === 11) || (x === 11 && (y === 10 || y === 11)) || (x === 12 && y === 11)) {
        return 'water';
      }
      // 2) 外环东南碧海海岸线（20×20 版图外缘）
      if (y === 19 && x >= 8) return 'water';
      if (x === 19 && y >= 14) return 'water';
      // 3) 细腻金沙滩（紧贴内湾与外环海岸）
      if (
        (x === 9 && y === 11) ||
        (x === 10 && y === 10) ||
        (x === 11 && y === 9) ||
        (x === 12 && (y === 10 || y === 12)) ||
        (x === 13 && y === 11) ||
        ((x === 10 || x === 11) && y === 12) ||
        (y === 18 && x >= 8 && x <= 18) ||
        (x === 18 && y >= 14 && y <= 18)
      ) {
        return 'sand';
      }
      // 4) 西北与东北苍松缓坡
      if (x + y <= 3) return 'hill';
      if (x >= 17 && y <= 2 && x - y >= 16) return 'hill';
      return 'grass';
    },
  },
  {
    id: 'twin_rivers',
    name: '双河绿谷',
    en: 'TWIN RIVERS',
    desc: '清澈双河穿城汇流并向南东延伸，滨水泵站与亲水新区可享超高水岸加成。',
    startCash: 3600,
    tourismBonus: 1.08,
    color: '#10B981',
    cityHallPos: [4, 4],
    highwayRow: 5,
    starterRoads: [
      [4, 5],
      [3, 5],
      [5, 5],
      [6, 5],
    ],
    terrainAt(x, y) {
      // 主河道贯穿南北（第 7 列，y=5..6 与 y=14..15 留天然陆桥保证全城东西贯通）
      if (x === 7 && y !== 5 && y !== 6 && y !== 14 && y !== 15) return 'water';
      if (x === 8 && (y <= 2 || (y >= 9 && y <= 11) || y >= 17)) return 'water';
      // 东扩新区景观支流（第 15 列，y=13..14 留天然陆桥）
      if (x === 15 && y >= 8 && y <= 19 && y !== 13 && y !== 14) return 'water';
      if (y === 19 && (x === 7 || x === 8 || x === 15)) return 'water';
      // 滨河浅滩
      if (
        (x === 6 && y !== 5 && y !== 6 && y !== 14 && y !== 15) ||
        (x === 8 && y >= 3 && y <= 8) ||
        (x === 14 && y >= 8 && y <= 18 && y !== 13 && y !== 14)
      ) {
        return 'sand';
      }
      if ((x <= 1 && y <= 2) || (x >= 18 && y <= 2)) return 'hill';
      return 'grass';
    },
  },
  {
    id: 'emerald_coast',
    name: '翡翠群岛',
    en: 'EMERALD COAST',
    desc: '三面环海的阳光度假群岛，东扩南拓解锁珊瑚海湾，文旅观光收入 +20%！',
    startCash: 3800,
    tourismBonus: 1.2,
    color: '#8B5CF6',
    cityHallPos: [5, 5],
    highwayRow: 6,
    starterRoads: [
      [5, 6],
      [4, 6],
      [6, 6],
      [5, 7],
    ],
    terrainAt(x, y) {
      // 核心区景观海湾（保留 x=4..7 南部陆堤与 y=3..8 东部陆堤连通全部新区）
      if (x === 0 && y >= 9 && y <= 11) return 'water';
      if (y === 0 && x >= 9 && x <= 11) return 'water';
      if (x === 11 && (y <= 2 || (y >= 9 && y <= 11))) return 'water';
      if (y === 11 && ((x >= 1 && x <= 3) || (x >= 8 && x <= 10))) return 'water';
      // 东南扩建区翡翠中心泻湖（四面沙滩环绕、陆路贯通）
      if ((x === 14 || x === 15) && (y === 14 || y === 15)) return 'water';
      // 外环度假海湾
      if (y === 19 && (x <= 5 || x >= 12)) return 'water';
      if (x === 19 && (y <= 4 || y >= 13)) return 'water';
      // 金沙滩岸线
      if (
        (y === 10 && ((x >= 1 && x <= 3) || (x >= 8 && x <= 10))) ||
        (x === 10 && (y <= 2 || (y >= 9 && y <= 10))) ||
        (y === 1 && x >= 9 && x <= 10) ||
        ((x === 13 || x === 16) && y >= 13 && y <= 16) ||
        ((y === 13 || y === 16) && x >= 14 && x <= 15) ||
        (y === 18 && (x <= 5 || x >= 12)) ||
        (x === 18 && (y <= 4 || y >= 13))
      ) {
        return 'sand';
      }
      if (x <= 2 && y <= 1) return 'hill';
      return 'grass';
    },
  },
];

export const MAP_BY_ID = Object.fromEntries(MAPS.map((m) => [m.id, m]));
