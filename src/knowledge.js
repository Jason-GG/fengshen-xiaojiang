// 《理想之城 · POCKET MAYOR》真实城市规划科学百科、现象发现、互动问答与《市长法典》规则手册

export const SCHOLAR_RANKS = [
  { min: 0, title: '见习城建员', en: 'Junior Planner', badge: '🌱', color: '#94A3B8' },
  { min: 5, title: '城市规划师', en: 'Urban Planner', badge: '📐', color: '#38BDF8' },
  { min: 11, title: '资深总建筑师', en: 'Chief Architect', badge: '🏛', color: '#A78BFA' },
  { min: 17, title: '联合国人居导师', en: 'UN-Habitat Laureate', badge: '🌍', color: '#FBBF24' },
];

export function getScholarRank(unlockedCount) {
  let pick = SCHOLAR_RANKS[0];
  for (const r of SCHOLAR_RANKS) {
    if (unlockedCount >= r.min) pick = r;
  }
  return pick;
}

// 22 张「一建筑一城规知识卡」—— 每一栋建筑都对应真实的现代城市规划与工程原理
export const CITY_KNOWLEDGE = {
  road: {
    id: 'road',
    cat: 'roads',
    concept: '路网连通性与「诱发需求」',
    en: 'Street Connectivity & Induced Demand',
    city: '巴塞罗那 · 扩展区棋盘路网',
    summary: '细密连通的棋盘路网比单一宽马路更能分散车流；单纯加宽道路往往只会诱发更多私家车，导致再度拥堵。',
    ruleTip: '保持道路与市政厅连通可享 +8% 税收，优先用十字网路而非死胡同，后期升级林荫大道缓解拥堵。',
  },
  avenue: {
    id: 'avenue',
    cat: 'roads',
    concept: '林荫廊道与「城市热岛降温」',
    en: 'Urban Tree Canopy & Cool Corridors',
    city: '巴黎 · 奥斯曼林荫大道',
    summary: '行道树冠层通过蒸腾与遮荫可让街道地表降温 3–6°C，同时阻隔汽车尾气与交通噪音，显著提升沿街地价。',
    ruleTip: 'Lv.2 可在柏油路上直接补差价升级为林荫大道，既提速交通通行度，又自带 1.8 格吸污净化效果。',
  },
  bus_stop: {
    id: 'bus_stop',
    cat: 'roads',
    concept: 'TOD 公交导向开发模式',
    en: 'Transit-Oriented Development (TOD)',
    city: '东京涩谷 & 巴西库里蒂巴 BRT',
    summary: '以公共交通站点为核心，在步行 400–800 米半径内高密度复合布局商业与居住，大幅降低私家车依赖并倍增商圈客流。',
    ruleTip: '将公交枢纽建在商业街与住宅交界处，3.6 格内商业税收最高 +22%，并显著拉升全城交通通行度！',
  },
  residential: {
    id: 'residential',
    cat: 'zones',
    concept: '「15 分钟生活圈」人本规划',
    en: 'The 15-Minute City',
    city: '巴黎 · 15分钟生活圈计划',
    summary: '城市规划学者卡洛斯·莫雷诺提出：市民步行或骑行 15 分钟内即可满足居住、医疗、教育、公园与购物需求，幸福感最高。',
    ruleTip: '住宅周边覆盖 ≥3 项公共服务/绿地即可激活「15分钟生活圈」协同，地价 +15%、升级 Lv.3 提速 +40%！',
  },
  commercial: {
    id: 'commercial',
    cat: 'zones',
    concept: '简·雅各布斯「街道眼」与混合用地',
    en: 'Eyes on the Street & Mixed-Use',
    city: '纽约格林威治村 & 台北街区',
    summary: '城市学家简·雅各布斯指出：沿街商铺与全天候人流形成天然的「街道眼」，既能提升社区治安，又能激发本地消费活力。',
    ruleTip: '商业街紧邻住宅、公交枢纽与广场时人流最旺；注意观察顶部 R/C/I 需求条，避免盲目过量修建。',
  },
  industrial: {
    id: 'industrial',
    cat: 'zones',
    concept: '邻避效应与「产城融合」转型',
    en: 'NIMBY & Post-Industrial Innovation',
    city: '德国鲁尔区转型 & 深圳南山',
    summary: '传统工厂因烟尘噪音引发居民抵触（邻避效应 NIMBY），必须与居住区隔开；引入高校科研后，老工业区可蜕变为零碳科创走廊。',
    ruleTip: '早期远离住宅并可为产业园「安装环保滤网」减污 40%；建理工学院后更会自动升级为绿色科创谷，产税 +28%！',
  },
  wind_turbine: {
    id: 'wind_turbine',
    cat: 'utilities',
    concept: '风道选址与零碳分布式电网',
    en: 'Renewable Microgrid & Wind Corridors',
    city: '丹麦哥本哈根 · 零碳风电城',
    summary: '风力发电完全零碳排放，与城市沿海风廊结合可为社区就近供电；多座分布式清洁电源还能提升城市电网抗灾韧性。',
    ruleTip: '零污染起步首选！当全城清洁能源（风电+光伏）占比达到 60% 时，自动激活「碳中和示范城」全城加成。',
  },
  solar_plant: {
    id: 'solar_plant',
    cat: 'utilities',
    concept: '城市光伏与「鸭子曲线」调峰',
    en: 'Solar Photovoltaics & Peak Shaving',
    city: '澳大利亚阿德莱德 · 光伏电网',
    summary: '光伏电站在日照高峰输出巨量绿电，有效削减白天空调用电峰值；搭配智能微电网与储能可化解傍晚负荷骤升的「鸭子曲线」。',
    ruleTip: 'Lv.2 主力零碳电源（+105 MW），用来逐步替换高污染火电厂，冲刺五维生态 S 级评级！',
  },
  power_plant: {
    id: 'power_plant',
    cat: 'utilities',
    concept: '火电下风向布局与能源转型',
    en: 'Downwind Siting & Coal Phase-Out',
    city: '伦敦 · 从雾都到清洁能源转型',
    summary: '工业化早期火力发电提供了廉价澎湃的电力，但颗粒物排放必须严格布置在城市下风向与隔离带外，并随城市富裕逐步去煤化。',
    ruleTip: '性价比极高（+175 MW），务必建在地图边缘并用公园/林荫道做绿肺隔离，中后期以光伏替换拿低碳奖励。',
  },
  water_tower: {
    id: 'water_tower',
    cat: 'utilities',
    concept: '高架重力供水与水压平衡',
    en: 'Hydrostatic Gravity Water Towers',
    city: '纽约曼哈顿 · 经典屋顶水塔群',
    summary: '水塔利用高度势能靠重力稳定维持自来水管网水压：夜间低谷蓄水、早晚高峰补压，即使短时停电也能保障居民与消防用水。',
    ruleTip: '无需临水即可稳定供水 +64 kL，是起步阶段快速保障全城水压的可靠基石。',
  },
  water_pump: {
    id: 'water_pump',
    cat: 'utilities',
    concept: '海绵城市与上游水源地保护',
    en: 'Sponge City & Upstream Water Intake',
    city: '深圳 & 武汉 · 海绵城市示范区',
    summary: '现代化水厂优先布局在清洁河湖岸线，通过生态湿地过滤雨水再回补水源（海绵城市理念），大幅降低长距离抽水能耗。',
    ruleTip: '紧邻河流或海湾水域建造时，立刻触发「滨水海绵取水」额外增产 +45 kL（总计 190 kL）！',
  },
  fire_station: {
    id: 'fire_station',
    cat: 'services',
    concept: '消防「黄金 5 分钟」响应等时圈',
    en: 'Golden 5-Minute Fire Isochrone',
    city: '现代都市消防网格标准',
    summary: '建筑起火后 5 分钟内是扑救黄金期，因此现代城市规划要求消防站按服务半径呈网格均布，确保任意街区 5 分钟内到场。',
    ruleTip: '覆盖半径 4.2 格，且拥有消防局后遇到工业火情请愿时能化险为夷反赚奖励！',
  },
  police_station: {
    id: 'police_station',
    cat: 'services',
    concept: 'CPTED 环境预防犯罪设计',
    en: 'Crime Prevention Through Environmental Design',
    city: '新加坡 · 社区警政与安全街区',
    summary: '高效警务网点配合明亮街灯、开放广场与清晰视线（CPTED 理论），能从源头大幅降低犯罪率并增强商业与居民投资信心。',
    ruleTip: '住宅与商业冲刺 Lv.3 摩天楼的关键公共服务之一，建议放在核心商圈与住宅交界处。',
  },
  hospital: {
    id: 'hospital',
    cat: 'services',
    concept: '分级诊疗与空中「黄金一小时」',
    en: 'Healthcare Accessibility & Helipad Golden Hour',
    city: '瑞士苏黎世 · 10分钟应急医疗网',
    summary: '大型医疗中心选址在交通干道旁并配备楼顶停机坪，可打通危重急救「黄金一小时」，极大提高城市预期寿命与抗灾韧性。',
    ruleTip: '拥有 4.6 格超大覆盖半径与 +13 幸福加成，还能在强降雨应急事件中保护市民安全。',
  },
  school: {
    id: 'school',
    cat: 'services',
    concept: '佩里「邻里单位」社区理论',
    en: 'Clarence Perry’s Neighborhood Unit',
    city: '英国花园城 & 现代学区规划',
    summary: '规划大师佩里提出以一所小学步行 5–10 分钟可达范围界定一个「邻里单位」，主干道绕行外围，保障孩童安全步行上学。',
    ruleTip: '建在住宅社区中心不仅显著抬升地价，还能为周边商业带来 +14% 高素质人才消费加成。',
  },
  university: {
    id: 'university',
    cat: 'services',
    concept: '锚定机构与硅谷「创新集群」',
    en: 'Anchor Institutions & Innovation Clusters',
    city: '旧金山湾区（斯坦福） & 波士顿',
    summary: '研究型大学是城市的「创新锚点」：源源不断输送工程师与创业团队，把周边传统制造业升级为低污染、高附加值的科创走廊。',
    ruleTip: '建造理工学院可令全城产业园自动转型为「生态科创谷」（污染 -72%、税收 +28%），立竿见影！',
  },
  park: {
    id: 'park',
    cat: 'leisure',
    concept: '「中央公园效应」与绿肺溢价',
    en: 'Central Park Effect & Green Premium',
    city: '纽约中央公园 & 成都公园城市',
    summary: '实证研究表明，公园周边 300 米内住宅地价平均溢价 10–20%，植被还能吸附 PM2.5、蓄滞暴雨径流并显著降低居民焦虑。',
    ruleTip: '将公园插在产业园与住宅之间可触发「绿肺隔离带」强力吸污，同时助力周边住宅快速进化 Lv.3。',
  },
  plaza: {
    id: 'plaza',
    cat: 'leisure',
    concept: '城市「第三空间」与公共客厅',
    en: 'Ray Oldenburg’s Third Place',
    city: '意大利锡耶纳贝壳广场 & 墨尔本联邦广场',
    summary: '在家庭（第一空间）与职场（第二空间）之外，免费开放的市民广场是促进陌生人交流、艺术展演与夜间消费的「城市客厅」。',
    ruleTip: '市民广场自带文旅日收入与高额地价拉升，并支持点击「举办市民盛会」瞬间点燃全城幸福！',
  },
  stadium: {
    id: 'stadium',
    cat: 'leisure',
    concept: '大型场馆赛后利用与避开「白象效应」',
    en: 'Mega-Event Legacy & Avoiding White Elephants',
    city: '伦敦伊丽莎白女王奥林匹克公园',
    summary: '如果大型体育场只在赛事期间开放，高额维护费会令它沦为「白象」；通过常态化演唱会、全民健身与文旅商圈联动才能持续造血。',
    ruleTip: '体育中心维护费较高，搭配「星光夜经济」法令与定期点击「举办城市盛会」可实现文旅大丰收！',
  },
  city_hall: {
    id: 'city_hall',
    cat: 'landmarks',
    concept: '霍华德「田园城市」与城市总规',
    en: 'Garden City Movement & Master Planning',
    city: '英国莱奇沃思 & 现代多中心都市',
    summary: '现代城市规划始于对工业污染的反思：通过明确功能分区、公共财政预算、税收杠杆与公众听证，让繁荣与宜居长期平衡。',
    ruleTip: '升级市政厅可解锁古典市政大厦与鎏金议政厅外观，并大幅提升每日财政拨款与应急水电储备。',
  },
  tower: {
    id: 'tower',
    cat: 'landmarks',
    concept: '凯文·林奇《城市意象》与地标锚点',
    en: 'Kevin Lynch’s Five Elements: Landmarks',
    city: '东京晴空塔 & 上海东方明珠',
    summary: '规划大师凯文·林奇提出城市由道路、边界、区域、节点与「地标」五要素构成；鲜明的天际线地标赋予城市方向感与文化名片。',
    ruleTip: '全城独一无二的摩天奇观，带来 +11 全城幸福与每日巨额观光旅游创收，是晋升国际名城的关键！',
  },
  central_park: {
    id: 'central_park',
    cat: 'landmarks',
    concept: '生态绿楔与亲生物城市设计',
    en: 'Biophilic Cities & Ecological Corridors',
    city: '新加坡滨海湾花园（云雾林）',
    summary: '亲生物城市将热带生态温室、雨水循环与垂直森林嵌入高密度都市中心，既为全城固碳降污，又成为享誉全球的生态文旅地标。',
    ruleTip: '全城降污 -12、局部吸污 -36，与高密度住宅和商业完美互补，轻松冲击五维全 S 评级！',
  },
};

export const KNOWLEDGE_ORDER = Object.keys(CITY_KNOWLEDGE);

// 8 大实时城市现象科普发现（玩家在城市中首次达成真实城规现象时自动弹出并奖励规划基金）
export const URBAN_DISCOVERIES = [
  {
    id: 'disc_nimby',
    title: '城市现象：邻避效应 (NIMBY)',
    short: '邻避效应',
    reward: 120,
    color: '#F59E0B',
    tip: '工业/火电烟尘波及住宅！现实规划需在两者间建公园/林荫道作「绿肺隔离带」。',
  },
  {
    id: 'disc_greenbelt',
    title: '城规妙招：绿肺隔离带生效！',
    short: '绿肺隔离',
    reward: 160,
    color: '#22C55E',
    tip: '绿化带成功吸附周边污染，既护佑居民健康又显著抬升社区地价！',
  },
  {
    id: 'disc_15min',
    title: '城规典范：15分钟生活圈达成！',
    short: '15分钟生活圈',
    reward: 220,
    color: '#10B981',
    tip: '住宅周边集齐多项步行可达公共服务，地价 +15% 且加速迈向 Lv.3！',
  },
  {
    id: 'disc_tod',
    title: '城规典范：TOD 公交导向商圈！',
    short: 'TOD 公交导向',
    reward: 200,
    color: '#38BDF8',
    tip: '公交枢纽赋能商业街客流与通行效率，商业税收最高提升 +22%！',
  },
  {
    id: 'disc_sponge',
    title: '城规妙招：滨水海绵取水！',
    short: '海绵城市取水',
    reward: 180,
    color: '#0EA5E9',
    tip: '滨水泵站临水布局激活 +45 kL 生态增产，体现海绵城市水资源循环智慧。',
  },
  {
    id: 'disc_innovation',
    title: '城规典范：产学研科创走廊！',
    short: '产学研科创',
    reward: 260,
    color: '#A78BFA',
    tip: '理工学院推动产业园升级为零碳科创谷，污染骤降 72% 且税收 +28%！',
  },
  {
    id: 'disc_cleangrid',
    title: '低碳里程碑：碳中和清洁电网！',
    short: '碳中和电网',
    reward: 240,
    color: '#34D399',
    tip: '风电与光伏占比突破 60%，全城荣膺低碳示范城并获生态幸福加成！',
  },
  {
    id: 'disc_landmark',
    title: '城市意象：天际线地标落成！',
    short: '天际线地标',
    reward: 300,
    color: '#C084FC',
    tip: '凯文·林奇《城市意象》中的地标锚点已树立，城市文旅声望大涨！',
  },
  {
    id: 'disc_expansion',
    title: '城规战略：多中心组团拓城！',
    short: '组团领土扩建',
    reward: 250,
    color: '#38BDF8',
    tip: '有序向外拓展新组团（4×4 新区），能避免市中心过度拥堵并延续绿楔生态！',
  },
];

// 10 道沉浸式城市规划互动问答（在《城市百科》随时可挑战，答对领 $200 规划奖学金）
export const KNOWLEDGE_QUIZZES = [
  {
    id: 'q_15min',
    q: '巴黎推行著名的「15分钟生活圈」城市理念，其核心目标是？',
    options: ['开车15分钟绕城一圈', '步行/骑行15分钟满足居住工作休闲需求', '每15分钟发一班地铁'],
    answer: 1,
    explain: '15分钟生活圈强调步行可达的混合功能社区，能减少通勤拥堵与碳排并显著提升幸福感。',
  },
  {
    id: 'q_tod',
    q: '城市规划术语「TOD（Transit-Oriented Development）」指的是？',
    options: ['以高速公路收费站为核心开发', '以公共交通枢纽为核心高密度复合开发', '把商业全部搬到远郊'],
    answer: 1,
    explain: '东京与库里蒂巴都是 TOD 典范：站点周边布局高密商圈与住宅，既聚客流又治堵。',
  },
  {
    id: 'q_uhi',
    q: '哪种布局最能有效缓解「城市热岛效应」并降低夏季街道温度？',
    options: ['铺满深色大面积沥青停车场', '连续林荫大道、街心公园与亲水绿廊', '将所有建筑刷成纯黑色'],
    answer: 1,
    explain: '树木遮荫与蒸腾效应配合水体风廊，可令局地气温降低 3–6°C。',
  },
  {
    id: 'q_water_tower',
    q: '纽约等大都市广泛采用高架水塔，它最核心的物理原理是？',
    options: ['利用高度重力势能稳定管网水压', '靠风力直接吹动水流', '只用来收集雨水浇花'],
    answer: 0,
    explain: '高架水塔利用静水压力在用水高峰补压，即使短暂断电仍可保持水压和消防供水。',
  },
  {
    id: 'q_eyes',
    q: '著名城市学者简·雅各布斯提出的「街道眼（Eyes on the Street）」强调？',
    options: ['处处装满围墙将小区完全封闭', '活跃沿街商铺与步行人流带来的天然社区安全感', '只在天空安装无人机'],
    answer: 1,
    explain: '有温度的沿街商业和活跃步行空间比冷冰冰的封闭围墙更能提升社区治安与归属感。',
  },
  {
    id: 'q_nimby',
    q: '居民反对把高污染电厂或工厂建在自家隔壁，这在城规中称为？',
    options: ['马太效应', '邻避效应（NIMBY）', '蝴蝶效应'],
    answer: 1,
    explain: 'NIMBY（Not In My Back Yard）提醒规划师要做好风向选址、绿化隔离带与清洁技术升级。',
  },
  {
    id: 'q_sponge',
    q: '中国深圳、武汉大力建设的「海绵城市」，主要解决什么城市难题？',
    options: ['让城市像海绵一样吸水蓄水，缓解内涝并循环利用雨水', '把所有道路都铺成软海绵', '限制城市建设高层建筑'],
    answer: 0,
    explain: '透水铺装、生态湿地公园与下凹绿地共同构成海绵城市，下雨吸水、干旱释水。',
  },
  {
    id: 'q_fire',
    q: '现代城市消防站按网格均布的「黄金 5 分钟」原则基于？',
    options: ['消防车5分钟就会没油', '起火后5分钟内是控制火势蔓延的黄金扑救窗', '消防员每5分钟换班'],
    answer: 1,
    explain: '消防等时圈选址直接决定了住宅与工厂的生命财产安全底线。',
  },
  {
    id: 'q_induced',
    q: '交通学中的「诱发需求（Induced Demand）」揭示了什么反直觉现象？',
    options: ['单纯拓宽公路往往吸引更多私家车，不久后依然拥堵', '修路越宽汽油越便宜', '公交站越多越容易堵车'],
    answer: 0,
    explain: '治堵根本在于发展公交枢纽（TOD）、步行街区与职住平衡，而不是无限拓宽车道。',
  },
  {
    id: 'q_lynch',
    q: '凯文·林奇在《城市意象》中总结的城市认知五要素不包括哪一项？',
    options: ['道路、边界、区域', '节点、地标', '股票交易大厅'],
    answer: 2,
    explain: '林奇五要素（道路/边界/区域/节点/地标）至今是全球城市设计与天际线规划的经典教材。',
  },
];

// 《市长法典》5 大完整规则标签（在游戏内一键可查，规则 100% 透明！）
export const MAYOR_RULEBOOK_TABS = [
  {
    id: 'core',
    short: '总则',
    title: '核心循环与胜负晋升法则',
    sections: [
      {
        head: '🏆 建城目标与五级晋升',
        body: '从 Lv.1 初创小镇起步，经活力镇区、繁华都市、现代都会，最终晋升 Lv.5「国际名城」。达成人口、幸福度与核心市政设施条件即自动晋升并获巨额拨款！',
      },
      {
        head: '🏅 五维城市评级（S / A / B / C）',
        body: '综合「宜居 · 经济 · 生态 · 交通 · 科教」五项 0~100 指标评定城市星级。Lv.5 且综合评级达 A/S 级即荣膺传奇理想之城！',
      },
      {
        head: '⚠ 财政赤字与市议会纾困法则',
        body: '若现金跌破 $0 进入赤字预警，可降维节流、调税或发债；若跌至 -$300 触发「市议会紧急纾困」可一键重组获 $1,200 救市金，绝不死档。',
      },
      {
        head: '🗺 城市领土扩建（12×12 → 20×20）',
        body: '开局拥有 12×12（9 块）核心城区；轻点边界外邻接「🔒/🔓」新区或从「服务 → 扩建领土」进入，可逐块解锁 16 块 4×4 新领土，版图扩容近 3 倍！',
      },
    ],
  },
  {
    id: 'rci',
    short: '分区',
    title: 'RCI 需求与分区进化规则',
    sections: [
      {
        head: '📊 顶部 R / C / I 需求晴雨表',
        body: '绿条(住 R)代表住房需求、蓝条(商 C)代表商圈需求、橙条(产 I)代表就业产值需求。跟着高需求条建设，税收与人口增速最快！',
      },
      {
        head: '🏢 自动进化（Lv.1 → Lv.2 → Lv.3）',
        body: '住宅/商业/产业接通道路、电力与供水后自动生长：幸福 ≥58% 升 Lv.2；幸福 ≥74% 且覆盖 ≥2 项服务或地价 ≥68 自动跃升 Lv.3 摩天形态！',
      },
      {
        head: '🏭 建筑专属升级与特色交互',
        body: '产业园点击可装「环保滤网」永久减污 40%；体育馆/广场可举办「市民盛会」引爆文旅；柏油路支持点击一键升级林荫大道！',
      },
    ],
  },
  {
    id: 'synergy',
    short: '协同',
    title: '六大空间协同加成法则',
    sections: [
      {
        head: '✨ 15分钟生活圈 & TOD 公交导向',
        body: '住宅周边覆盖 ≥3 项公共设施（公园/学校/医疗/消防/治安/公交）→ 地价 +15%、幸福 +10、升级 +40%；公交枢纽 3.6 格内商业产税最高 +22%！',
      },
      {
        head: '🌳 绿肺隔离带 & 滨水景观溢价',
        body: '公园、林荫道与植物园强力吸附工业与火电烟尘；临水住宅/公园/广场享水岸溢价，滨水泵站临水额外增产 +45 kL！',
      },
      {
        head: '🔬 产学研科创 & 碳中和清洁电网',
        body: '理工学院让产业园蜕变为绿色科创谷（污染 -72%、税收 +28%）；风电+光伏供电占比 ≥60% 激活「碳中和示范城」全城生态加成！',
      },
    ],
  },
  {
    id: 'infra',
    short: '基建',
    title: '水电、交通与 7 大数据视图',
    sections: [
      {
        head: '⚡💧 优先分配与实时管网',
        body: '水电由市政厅向外优先供给；一旦缺电或缺水，受损建筑幸福 -22 且停止生长。点击电厂/水塔自动点亮全城流动管网！',
      },
      {
        head: '🛣 交通通行度与连通加成',
        body: '与市政厅相连的道路享 +8% 路网连通税收加成；升级林荫大道与增设公交枢纽可大幅提升高密都市的交通通行度。',
      },
      {
        head: '🗺 7 大专业规划数据视图',
        body: '随时切换「实景 / 电网 / 水网 / 服务 / 地价 / 污染 / 幸福」7 种视图，像专业总规划师一样精准诊断每寸地块。',
      },
    ],
  },
  {
    id: 'finance',
    short: '财政',
    title: '税收、法令、请愿与城市百科',
    sections: [
      {
        head: '🏛 税率与市政法令杠杆',
        body: '5% 低税冲人口、8% 稳健均衡、12% 应急筹资；5 项市政法令可按需实时开关，搭配最多 2 笔市政建设债撬动早期腾飞。',
      },
      {
        head: '🔔 市民请愿与规划听证会',
        body: '城市发展中将触发随机市民请愿与城规听证会，完善的消防与医疗覆盖可把灾害危机化为丰厚财政嘉奖！',
      },
      {
        head: '🎓 边玩边学真实城市知识',
        body: '建造 22 种设施解锁对应真实城规知识卡，触发 8 大城市现象获规划奖金，还可在《城市百科》答题冲击「联合国人居导师」！',
      },
    ],
  },
];
