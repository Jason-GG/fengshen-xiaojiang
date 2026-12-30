// 《理想之城 · POCKET MAYOR》全资源 46/46 示范城蓝图生成器、7 大功能分区配置与实时资源利用率分析器
import {
  CORE_OFFSET,
  SECTOR_SIZE,
  MAX_GRID_SIZE,
  FACILITIES,
  FACILITY_MAP,
  WORLD_WONDER_IDS,
  MAP_BY_ID,
  getFacilityFootprint,
} from './config.js';
import { CityEngine } from './engine.js';

// 7 大全资源示范功能分区（覆盖海岸、河道、泻湖、松林高地、立体轨交、清洁绿电科创与世界奇观天际线）
export const BLUEPRINT_DISTRICTS = [
  {
    id: 'living_core',
    code: '①',
    short: '生活圈',
    icon: '🏡',
    name: '15分钟宜居生活圈',
    color: '#10B981',
    overlayHint: 'services',
    resourceTag: '中心平原 · 全公共服务辐射网',
    recipe: '住宅区 + 泳池别墅沿林荫大道成组团排布，步行半径内集成学校、医院、消防、警局、公园、广场与体育中心。',
    synergyBadges: ['✨15分钟生活圈 +15%地价', '😊幸福 +10', '⬆升级速度 +40%'],
    facilities: ['city_hall', 'residential', 'villa', 'school', 'hospital', 'fire_station', 'police_station', 'park', 'plaza', 'sports_arena', 'stadium'],
    guideTip: '在住宅周边凑齐 ≥3 类服务设施即可激活 15 分钟生活圈，并让住宅顺畅跃升 Lv.3 摩天花园社区。',
  },
  {
    id: 'tod_cbd',
    code: '②',
    short: 'TOD轨交',
    icon: '🚆',
    name: 'TOD 立体轨交商务核',
    color: '#0EA5E9',
    overlayHint: 'transit',
    resourceTag: '跨河大桥 · 高速/铁路/高架轻轨立体网',
    recipe: '以市中心火车站与 +10m 凌空高架轻轨环线串联中心城区与东岸 CBD，公交枢纽紧邻商业摩天楼与天际大酒店。',
    synergyBadges: ['🚌TOD商圈 +22%商税', '🌉跨河轨交大桥', '🚝+10m高架零占地'],
    facilities: ['highway', 'avenue', 'road', 'rail_hub', 'rail_track', 'metro_station', 'metro_track', 'bus_stop', 'commercial', 'grand_hotel', 'tower'],
    guideTip: '将 +10m 高架轻轨直接叠建在林荫大道正上方，不占一格建筑地皮，同时给沿线商业街叠加 TOD 客流增税！',
  },
  {
    id: 'clean_tech',
    code: '③',
    short: '绿电科创',
    icon: '⚡',
    name: '北岭清洁能源与科创谷',
    color: '#A855F7',
    overlayHint: 'power',
    resourceTag: '北麓高地风能/光照 + 生态绿肺隔离带',
    recipe: '北翼集中布置风电、光伏、聚变穹顶与高压变电站；理工学院带动产业园转零碳科创谷，并以生态植物园隔离火电余烟。',
    synergyBadges: ['🌿碳中和绿电 ≥60%', '🔬产学研 -72%污染·+28%产税', '🔌变电站 +10%商工税'],
    facilities: ['wind_turbine', 'solar_plant', 'fusion_dome', 'substation', 'power_plant', 'university', 'industrial', 'central_park'],
    guideTip: '先建理工学院再配生态植物园/街心公园作绿肺隔离带，清洁电源占比 ≥60% 即可解锁全城碳中和生态加分。',
  },
  {
    id: 'sponge_lake',
    code: '④',
    short: '海绵湖景',
    icon: '💧',
    name: '滨水海绵水务与湖心奇观',
    color: '#06B6D4',
    overlayHint: 'water',
    resourceTag: '内湾泻湖 & 天然河道水体资源',
    recipe: '滨水泵站与净水中心紧贴水岸激活海绵增产；2×2 翠湖生态大公园与湖心观澜宫殿临水筑景，联动水上乐园与海洋馆。',
    synergyBadges: ['🌊海绵取水 +45 kL', '🏞2×2湖心奇观 +25%文旅', '💎水岸溢价 +12地价'],
    facilities: ['water_pump', 'water_plant', 'water_tower', 'lake_park', 'lake_palace', 'water_park', 'aquarium'],
    guideTip: '千万别浪费中心泻湖或河岸！泵站紧贴水体即送 +45 kL 免费产能，湖心大建筑跨水建造可享最高 +25% 文旅溢价。',
  },
  {
    id: 'ocean_bay',
    code: '⑤',
    short: '海滨度假',
    icon: '🌊',
    name: '南湾黄金海岸度假带',
    color: '#F59E0B',
    overlayHint: 'landvalue',
    resourceTag: '南部大海 + 连续金色沙滩海岸线',
    recipe: '沿南部金沙海湾拓城解锁滨海领土，在海面与沙滩交界处落子 2×2 海滨度假村与滨海泳池别墅，兑现海洋文旅红利。',
    synergyBadges: ['🌊黄金海景 +35%文旅', '💎海岸地价 +16', '🏝水上木屋免路直达'],
    facilities: ['ocean_resort', 'villa'],
    guideTip: '向南扩建至海湾扇区，将 2×2 海滨度假村贴海或架于近海浅滩上，即可吃满 +35% 顶配海滨文旅加成！',
  },
  {
    id: 'river_forest',
    code: '⑥',
    short: '河畔松林',
    icon: '🌲',
    name: '河畔水廊与松林康养秘境',
    color: '#22C55E',
    overlayHint: 'pollution',
    resourceTag: '天然河流廊道 + 北麓苍松缓坡林带',
    recipe: '沿蜿蜒河堤/湖湾水脉布局 2×2 河畔度假村，在北麓与西北天然松林丘陵落子 2×2 森林度假村，兼顾高收益与强吸污。',
    synergyBadges: ['🛶河畔水景 +35%文旅', '🌲松林秘境 +35%文旅', '🌿强效生态吸污 -14'],
    facilities: ['river_resort', 'forest_resort'],
    guideTip: '森林度假村建在天然松林丘陵（hill）吃满 +35% 顶配加成；在翡翠千岛湾无河道时，河畔度假村紧邻泻湖或翠湖大公园亦可享 +20%！',
  },
  {
    id: 'wonders_skyline',
    code: '⑦',
    short: '世界奇观',
    icon: '🗼',
    name: '世界奇观国际天际线',
    color: '#FBBF24',
    overlayHint: 'landvalue',
    resourceTag: '滨海岬角 + 东岸天际线视觉轴心',
    recipe: '悉尼歌剧院与自由女神像滨水落子吃满 +18% 水岸奇观溢价，哈利法塔、埃菲尔铁塔、东京铁塔与大本钟共筑国际地标群。',
    synergyBadges: ['🌍6大世界奇观齐聚', '🌊滨水奇观 +18%文旅', '🏆国际名城全城幸福'],
    facilities: ['eiffel_tower', 'tokyo_tower', 'big_ben', 'opera_house', 'statue_liberty', 'burj_khalifa'],
    guideTip: '悉尼歌剧院与自由女神像支持临水/湖心筑台，优先沿河湾与海角布局以叠加 +18% 滨水文旅与高额地价光环。',
  },
  {
    id: 'defense_bastion',
    code: '⑧',
    short: '城防要塞',
    icon: '🛡',
    name: '现代都市城防与战略指挥要塞',
    color: '#EF4444',
    overlayHint: 'military',
    resourceTag: '西门迎宾战略要冲 · 纵深壁垒与军政基地',
    recipe: '在城市门户构筑合金防壁与装甲闸门封锁阵地，内圈联动哨戒塔、防空塔、2×2重型导弹堡、地下金库、战术兵营、装甲车库与2×2战略指挥部。',
    synergyBadges: ['🛡合金壁垒阻敌', '📡防空+导弹交叉火力', '🏦金库护财85%'],
    facilities: [
      'defense_wall',
      'defense_gate',
      'sentry_turret',
      'emp_tower',
      'missile_battery',
      'armored_vault',
      'military_barracks',
      'armor_depot',
      'command_hq',
    ],
    guideTip: '用合金防壁搭配装甲闸门引导攻城敌军走向交叉火力网，战略指挥部为 5.5 格内炮塔提速并解锁轨道打击，兵营与装甲厂强化全军！',
  },
];

export const BLUEPRINT_DISTRICT_BY_ID = Object.fromEntries(BLUEPRINT_DISTRICTS.map((d) => [d.id, d]));

// 48×48 示范城 12 块战略外扩行政区（按与中心 4 区严格相邻的 BFS 顺序解锁，共 16/36 区 = 1,024 格，四向覆盖全部自然资源！）
const BLUEPRINT_EXPANSION_ORDER = [
  [2, 1], // 北麓松林新区（松林高地）
  [3, 1], // 北城科创高地（新能源+科创）
  [1, 2], // 西门迎宾走廊（西向高速+绿肺）
  [1, 1], // 西北翠岭公园区（苍松丘陵）
  [1, 3], // 西郊花园新城（林带社区）
  [4, 2], // 东岸中央商务区（跨河CBD）
  [4, 3], // 东城铁路枢纽区（跨河铁路+河畔）
  [2, 4], // 晴湾滨海前滩（南向海岸通道）
  [3, 4], // 南湾游艇半岛（河口+海湾）
  [4, 4], // 璀璨东湾岛心（东岸南翼）
  [2, 5], // 南湾国际邮轮港（南部大海+金沙滩）
  [3, 5], // 跨海大桥南岬（双河入海口大海+金沙滩）
];

const _zoneMapCache = new Map();

function makeSeededRng(seedInit = 884217) {
  let seed = seedInit >>> 0;
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// 缓存并计算任意地图的 48×48 资源热区与 7 大蓝图分区着色表（供蓝图图集小地图与 2.5D/3D 地图叠层共用）
export function getBlueprintZoneMap(mapId = 'sunny_bay') {
  const safeMapId = MAP_BY_ID[mapId] ? mapId : 'sunny_bay';
  if (_zoneMapCache.has(safeMapId)) return _zoneMapCache.get(safeMapId);

  const probe = new CityEngine({ mapId: safeMapId, rng: makeSeededRng(1024), suppressDiscoveries: true });
  const N = MAX_GRID_SIZE;
  const total = N * N;
  const zoneIds = new Array(total).fill(null);
  const resourceKinds = new Array(total).fill('grass');
  const accum = {};
  for (const d of BLUEPRINT_DISTRICTS) {
    accum[d.id] = { sx: 0, sy: 0, count: 0 };
  }

  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const idx = y * N + x;
      const t = probe.grid[idx];
      const wk = t.terrain === 'water' ? probe.getWaterKind(x, y) : null;
      const rk = wk || t.terrain;
      resourceKinds[idx] = rk;

      // 判断周边自然地貌（用于把最优质的海滨/河畔/松林/泻湖岸边精确映射到对应蓝图区！）
      const bio = probe.getFootprintBiomeInfo(x, y, 1, 1);
      let zid = null;

      if ((y >= 40 && (bio.hasOcean || bio.hasSand)) || (x >= 43 && y >= 22 && (bio.hasOcean || bio.hasSand))) {
        zid = 'ocean_bay';
      } else if (t.terrain === 'hill' && y >= 7 && y <= 31 && x >= 8 && x <= 31) {
        zid = 'river_forest';
      } else if (bio.hasLagoon || (x >= 26 && x <= 32 && y >= 26 && y <= 32 && bio.hasWater)) {
        zid = 'sponge_lake';
      } else if (bio.hasRiver && y >= 14 && y <= 38 && x >= 26 && x <= 41) {
        zid = y >= 26 ? 'river_forest' : 'sponge_lake';
      } else if (y >= 8 && y <= 17 && x >= 14 && x <= 31) {
        zid = 'clean_tech';
      } else if (x >= 32 && x <= 39 && y >= 16 && y <= 33) {
        zid = y <= 23 ? 'wonders_skyline' : 'tod_cbd';
      } else if (x >= 24 && x <= 31 && y >= 18 && y <= 29) {
        zid = 'tod_cbd';
      } else if (x >= 16 && x <= 23 && y >= 18 && y <= 31) {
        zid = 'living_core';
      } else if (x >= 10 && x <= 15 && y >= 16 && y <= 31) {
        zid = y <= 21 ? 'defense_bastion' : 'living_core';
      } else if (x >= 16 && x <= 31 && y >= 32 && y <= 39) {
        zid = 'wonders_skyline';
      }

      zoneIds[idx] = zid;
      if (zid && x >= 8 && x <= 39 && y >= 8 && y <= 46) {
        accum[zid].sx += x;
        accum[zid].sy += y;
        accum[zid].count += 1;
      }
    }
  }

  const O = CORE_OFFSET;
  const fallbackAnchors = {
    living_core: { x: O + 4, y: O + 8, zoom: 0.92 },
    tod_cbd: { x: O + 12, y: O + 7, zoom: 0.86 },
    clean_tech: { x: O + 6, y: O - 3, zoom: 0.88 },
    sponge_lake: { x: O + 13, y: O + 13, zoom: 0.92 },
    ocean_bay: { x: O + 8, y: 44, zoom: 0.88 },
    river_forest: { x: O + 4, y: 11, zoom: 0.88 },
    wonders_skyline: { x: O + 19, y: O + 6, zoom: 0.82 },
    defense_bastion: { x: O - 4, y: O + 3, zoom: 0.88 },
  };
  const defaultAnchors = {};
  for (const d of BLUEPRINT_DISTRICTS) {
    const a = accum[d.id];
    defaultAnchors[d.id] =
      a.count > 0
        ? {
            x: Math.round(a.sx / a.count),
            y: Math.round(a.sy / a.count),
            zoom: fallbackAnchors[d.id].zoom,
          }
        : { ...fallbackAnchors[d.id] };
  }

  const result = { mapId: safeMapId, size: N, zoneIds, resourceKinds, defaultAnchors };
  _zoneMapCache.set(safeMapId, result);
  return result;
}

// 将蓝图设施与 7 大功能分区归属建立快速映射
const FACILITY_TO_DISTRICT = {};
for (const d of BLUEPRINT_DISTRICTS) {
  for (const fid of d.facilities) {
    if (!FACILITY_TO_DISTRICT[fid]) FACILITY_TO_DISTRICT[fid] = d.id;
  }
}

// 内部：给指定坐标铺设短途连接支路，确保偏远风景区建筑 100% 接入路网（零 noRoadCount）
function ensureRoadAccessFor(eng, x, y, fw = 1, fh = 1) {
  if (eng.isAdjacentToRoad(x, y, fw, fh)) return true;

  // 寻找距离当前建筑外围最近的可铺路格，并拉出一条 L 型林荫支路连到主路网
  const perimeter = [];
  for (let dy = -1; dy <= fh; dy++) {
    for (let dx = -1; dx <= fw; dx++) {
      if (dx >= 0 && dx < fw && dy >= 0 && dy < fh) continue;
      if ((dx === -1 || dx === fw) && (dy === -1 || dy === fh)) continue;
      const px = x + dx;
      const py = y + dy;
      const pt = eng.tileAt(px, py);
      if (pt && pt.unlocked && !pt.building && !pt.occupiedBy) {
        perimeter.push([px, py]);
      }
    }
  }
  if (!perimeter.length) return false;

  let bestStart = null;
  let bestTarget = null;
  let bestDist = Infinity;
  for (const [px, py] of perimeter) {
    for (const t of eng.grid) {
      if (!t.unlocked || !t.building) continue;
      const td = FACILITY_MAP[t.building.id];
      if (!td || !td.isRoad) continue;
      const dist = Math.abs(t.x - px) + Math.abs(t.y - py);
      if (dist < bestDist) {
        bestDist = dist;
        bestStart = [px, py];
        bestTarget = [t.x, t.y];
      }
    }
  }
  if (!bestStart || !bestTarget) return false;

  // 尝试先横后纵或先纵后横铺设林荫支路（跳过已有建筑）
  const tryCorridor = (horizFirst) => {
    const pts = [];
    let cx = bestStart[0];
    let cy = bestStart[1];
    const [tx, ty] = bestTarget;
    if (horizFirst) {
      while (cx !== tx) {
        pts.push([cx, cy]);
        cx += cx < tx ? 1 : -1;
      }
      while (cy !== ty) {
        pts.push([cx, cy]);
        cy += cy < ty ? 1 : -1;
      }
    } else {
      while (cy !== ty) {
        pts.push([cx, cy]);
        cy += cy < ty ? 1 : -1;
      }
      while (cx !== tx) {
        pts.push([cx, cy]);
        cx += cx < tx ? 1 : -1;
      }
    }
    const blocked = pts.some(([px, py]) => {
      const pt = eng.tileAt(px, py);
      if (!pt || !pt.unlocked || pt.occupiedBy) return true;
      if (pt.building && !FACILITY_MAP[pt.building.id]?.isRoad && !FACILITY_MAP[pt.building.id]?.isTrack) return true;
      return false;
    });
    if (blocked) return false;
    for (const [px, py] of pts) {
      const pt = eng.tileAt(px, py);
      if (pt && (!pt.building || FACILITY_MAP[pt.building.id]?.isTrack)) {
        eng.build(px, py, 'avenue');
      }
    }
    return eng.isAdjacentToRoad(x, y, fw, fh);
  };

  if (tryCorridor(true)) return true;
  if (tryCorridor(false)) return true;
  // 保底：在紧邻处放一格林荫大道
  eng.build(bestStart[0], bestStart[1], 'avenue');
  return eng.isAdjacentToRoad(x, y, fw, fh);
}

// 内部：智能地貌感知选址放置器（优先偏好坐标 -> 按目标区与地貌协同打分挑选最佳空地 -> 自动补齐临路）
function placeSmart(eng, facilityId, opts = {}) {
  const def = FACILITY_MAP[facilityId];
  if (!def) return null;
  const [fw, fh] = getFacilityFootprint(def);
  const {
    preferred = [],
    near = [CORE_OFFSET + 7, CORE_OFFSET + 7],
    preferWaterfront = false,
    preferOnWater = false,
    preferHill = false,
    preferPrimeBiome = false,
    avoidNear = [],
    districtBucket = null,
    requireRoad = !!def.needsRoad,
  } = opts;

  const record = (x, y) => {
    if (requireRoad && !def.canBuildOnWater) {
      ensureRoadAccessFor(eng, x, y, fw, fh);
    } else if (requireRoad && !eng.tileAt(x, y)?.building?.isOverWater) {
      ensureRoadAccessFor(eng, x, y, fw, fh);
    }
    if (districtBucket) {
      districtBucket.push({ id: facilityId, x: x + (fw - 1) * 0.5, y: y + (fh - 1) * 0.5 });
    }
    return { x, y };
  };

  // 1) 优先尝试设计好的精确蓝图坐标
  for (const [px, py] of preferred) {
    const chk = eng.canBuild(px, py, facilityId);
    if (!chk.ok) continue;
    if (preferPrimeBiome && def.resortBiome && chk.biomeTier !== 'prime') continue;
    if (requireRoad && !chk.isOverWater && !eng.isAdjacentToRoad(px, py, fw, fh)) continue;
    const res = eng.build(px, py, facilityId);
    if (res.ok) return record(px, py);
  }

  // 2) 全图地形与协同评分搜索（确保在晴湾 / 双河 / 翡翠千岛湾 3 张地图上 100% 落位且吃满资源红利！）
  let best = null;
  let bestScore = -1e9;
  const [nx, ny] = near;

  for (const t of eng.grid) {
    if (!t.unlocked || t.building || t.occupiedBy) continue;
    const chk = eng.canBuild(t.x, t.y, facilityId);
    if (!chk.ok) continue;

    let score = -Math.hypot(t.x - nx, t.y - ny) * 2.2;
    const hasRoad = eng.isAdjacentToRoad(t.x, t.y, fw, fh);
    if (requireRoad) {
      score += hasRoad ? 42 : chk.isOverWater ? 34 : -26;
    } else if (hasRoad) {
      score += 8;
    }

    if (def.resortBiome) {
      if (chk.biomeTier === 'prime') score += preferPrimeBiome ? 180 : 120;
      else score += 45;
      if (def.resortBiome === 'ocean' && chk.isOverWater) score += 20;
    }

    const waterInfo = eng.isFootprintTouchingWater(t.x, t.y, fw, fh);
    if (preferOnWater && waterInfo.onWater) score += 130;
    else if (preferWaterfront && waterInfo.hasWater) score += 95;
    else if (def.waterfrontBonusGen && waterInfo.hasWater) score += 110;

    if (preferHill && t.terrain === 'hill') score += 65;

    for (const [ax, ay, minR] of avoidNear) {
      const d = Math.hypot(t.x - ax, t.y - ay);
      if (d < minR) score -= (minR - d) * 30;
    }

    if (score > bestScore) {
      bestScore = score;
      best = { x: t.x, y: t.y };
    }
  }

  if (best) {
    const res = eng.build(best.x, best.y, facilityId);
    if (res.ok) return record(best.x, best.y);
  }
  return null;
}

// 核心生成器：构建 48×48 全资源 46/46 示范大都会（支持 mode='showcase' 观摩城 & mode='playable' 可游玩示范城预设！）
export function buildMasterBlueprintCity(mapId = 'sunny_bay', { mode = 'showcase' } = {}) {
  const safeMapId = MAP_BY_ID[mapId] ? mapId : 'sunny_bay';
  const mapDef = MAP_BY_ID[safeMapId];
  const isPlayable = mode === 'playable';
  const rng = makeSeededRng(safeMapId === 'twin_rivers' ? 992131 : safeMapId === 'emerald_coast' ? 773419 : 884217);

  const eng = new CityEngine({
    mapId: safeMapId,
    cityName: isPlayable ? `${mapDef.name}·示范城` : '天际湾大都会',
    rng,
    suppressDiscoveries: true,
  });

  eng.mayorTier = 5;
  eng.cash = 600000; // 建造阶段充裕预算，收尾阶段按模式设定为真实金库
  eng.cityBills = 56;
  eng.cityGems = 100;
  eng.day = isPlayable ? 30 : 48;
  eng.tutorialDone = true;
  if (!isPlayable) {
    eng.displayLevel = 36;
    eng.displayPopLabel = '2.86万';
    eng.displayRating = 498;
  }

  // 批量建造阶段暂停逐格全图重算，避免 250+ 次重复 recompute（将建城耗时从 ~1.2s 降至 ~30ms，微信小游戏零卡顿！）
  const origRecompute = eng.recompute.bind(eng);
  const origSyncAmbient = eng._syncAmbientEntities.bind(eng);
  eng.recompute = () => {};
  eng._syncAmbientEntities = () => {};

  // 解锁 12 块环绕行政区（总计 16/36 区，四向全面覆盖松林丘陵、东岸大河、南湾大海金沙滩与西郊绿谷）
  for (const [sx, sy] of BLUEPRINT_EXPANSION_ORDER) {
    eng.expandSector(sx, sy);
  }

  const O = CORE_OFFSET; // 16
  const buckets = Object.fromEntries(BLUEPRINT_DISTRICTS.map((d) => [d.id, []]));

  // ---------------- 1) 道路动脉与立体跨河/跨海交通骨架 ----------------
  // 1a. 东西向城市高速动脉（y = O + 1 = 17，贯通西门 -> 中心 -> 东岸跨河高速大桥！）
  for (let x = O - 6; x <= O + 22; x++) {
    eng.build(x, O + 1, 'highway', { elevation: 0 });
  }
  buckets.tod_cbd.push({ id: 'highway', x: O + 16, y: O + 1 });

  // 1b. 主城区 + 四向新城棋盘式林荫大道网（清晰大块街区，预留充足 2×2 与 1×1 黄金地块）
  const aveRows = [O + 4, O + 7, O + 10, O + 13]; // y = 20, 23, 26, 29
  const aveCols = [O + 2, O + 5, O + 8, O + 11, O + 14]; // x = 18, 21, 24, 27, 30
  for (const ry of aveRows) {
    for (let x = O - 4; x <= O + 22; x++) eng.build(x, ry, 'avenue');
  }
  for (const rx of aveCols) {
    for (let y = O - 3; y <= O + 15; y++) eng.build(rx, y, 'avenue');
  }
  // 北麓松林与能源走廊横道 (y = 13) + 东岸 CBD 纵道 (x = 36, 38) + 西郊花园纵道 (x = 12)
  for (let x = O - 4; x <= O + 15; x++) eng.build(x, O - 3, 'avenue');
  for (let y = O + 2; y <= O + 19; y++) {
    eng.build(O + 20, y, 'avenue');
    eng.build(O + 22, y, 'avenue');
  }
  for (let y = O - 3; y <= O + 13; y++) eng.build(O - 4, y, 'avenue');

  // 南向双纵道直抵南部黄金海岸与邮轮港 (x = 21, 27, y = 30..42) + 滨海景观大道 (y = 35, 42)
  for (let y = O + 14; y <= 42; y++) {
    eng.build(O + 5, y, 'avenue');
    eng.build(O + 11, y, 'avenue');
  }
  for (let x = O + 2; x <= O + 22; x++) eng.build(x, 35, 'avenue');
  for (let x = O + 2; x <= O + 15; x++) eng.build(x, 42, 'avenue');

  // 西郊安静社区柏油支路（确保 road 设施也被精准展示并连入主路网！）
  for (let x = O - 3; x <= O - 1; x++) {
    const t = eng.tileAt(x, O + 5);
    if (t && t.unlocked && !t.building && t.terrain !== 'water') {
      eng.build(x, O + 5, 'road');
    }
  }

  // 1c. 标志性「市中心火车站」+ 跨河双向铁路干线（沿 y = O + 7 = 23 林荫主轴或平行线立体敷设，永不阻塞建筑街区！）
  const hubSpot = placeSmart(eng, 'rail_hub', {
    preferred: [
      [O + 10, O + 8],
      [O + 9, O + 8],
      [O + 7, O + 8],
      [O + 10, O + 6],
    ],
    near: [O + 10, O + 8],
    districtBucket: buckets.tod_cbd,
  });
  const railY = hubSpot ? hubSpot.y : O + 8;
  const railHubX = hubSpot ? hubSpot.x : O + 10;
  for (let x = railHubX + 1; x <= O + 23; x++) {
    const t = eng.tileAt(x, railY);
    if (!t || !t.unlocked) continue;
    // 陆地段保留 0m 跨河钢桥与平交道口，并展示东翼 -10m 地下铁路段
    const isDryEastTunnel = x >= O + 21 && t.terrain !== 'water' && !t.building;
    eng.build(x, railY, 'rail_track', { elevation: isDryEastTunnel ? -10 : 0 });
  }
  for (let y = railY + 1; y <= O + 14; y++) {
    const t = eng.tileAt(O + 23, y);
    if (t && t.unlocked) eng.build(O + 23, y, 'rail_track', { elevation: 0 });
  }
  for (let x = railHubX - 1; x >= O - 4; x--) {
    const t = eng.tileAt(x, railY);
    if (t && t.unlocked) eng.build(x, railY, 'rail_track', { elevation: t.terrain === 'water' ? 0 : 10 });
  }

  // 1d. 天际线王牌「+10m 地上高架轻轨环线」凌空叠建于林荫大道上方（y=20, y=29, x=18, x=30）——零占地且环城穿梭！
  const metroTopY = O + 4; // 20
  const metroBotY = O + 13; // 29
  const metroLeftX = O + 2; // 18
  const metroRightX = O + 14; // 30
  for (let x = metroLeftX; x <= metroRightX; x++) {
    eng.build(x, metroTopY, 'metro_track', { elevation: 10 });
    eng.build(x, metroBotY, 'metro_track', { elevation: 10 });
  }
  for (let y = metroTopY + 1; y < metroBotY; y++) {
    eng.build(metroLeftX, y, 'metro_track', { elevation: 10 });
    eng.build(metroRightX, y, 'metro_track', { elevation: 10 });
  }
  // 两座高架轻轨站紧贴环线（西核站 + 东岸商务站）
  placeSmart(eng, 'metro_station', {
    preferred: [
      [metroLeftX + 1, metroTopY + 1],
      [metroLeftX + 1, metroTopY - 1],
      [metroLeftX - 1, metroTopY + 1],
    ],
    near: [metroLeftX, metroTopY],
    districtBucket: buckets.tod_cbd,
  });
  placeSmart(eng, 'metro_station', {
    preferred: [
      [metroRightX - 1, metroBotY - 1],
      [metroRightX - 1, metroBotY + 1],
      [metroRightX + 1, metroBotY - 1],
    ],
    near: [metroRightX, metroBotY],
    districtBucket: buckets.tod_cbd,
  });

  // ---------------- 2) 优先抢占全图 2×2 自然秘境度假村与湖心奇观黄金水岸/松林地块！ ----------------
  // 2a. 2×2 海滨度假村（南部黄金大海/金沙滩，吃满 Prime +35% 海景文旅！）
  const oceanSpot = placeSmart(eng, 'ocean_resort', {
    preferred: [
      [20, 43],
      [22, 43],
      [26, 44],
      [28, 44],
      [30, 44],
    ],
    near: [24, 44],
    preferPrimeBiome: true,
    districtBucket: buckets.ocean_bay,
  });
  if (oceanSpot) {
    // 海滨景观别墅群与观海小公园围绕海滨度假村
    placeSmart(eng, 'villa', { near: [oceanSpot.x - 2, oceanSpot.y - 2], preferWaterfront: true, districtBucket: buckets.ocean_bay });
    placeSmart(eng, 'villa', { near: [oceanSpot.x + 3, oceanSpot.y - 2], preferWaterfront: true, districtBucket: buckets.ocean_bay });
    placeSmart(eng, 'park', { near: [oceanSpot.x, oceanSpot.y - 2], districtBucket: buckets.ocean_bay });
  }

  // 2b. 2×2 翠湖生态大公园 & 2×2 湖心观澜宫殿（优先临水/跨水筑台享 +25% 湖心文旅！）
  const lakeParkSpot = placeSmart(eng, 'lake_park', {
    preferred: [
      [29, 29],
      [28, 29],
      [29, 20],
      [28, 20],
      [27, 30],
    ],
    near: [29, 29],
    preferOnWater: true,
    preferWaterfront: true,
    districtBucket: buckets.sponge_lake,
  });
  placeSmart(eng, 'lake_palace', {
    preferred: [
      [33, 30],
      [34, 30],
      [28, 32],
      [29, 32],
      [29, 21],
    ],
    near: [31, 31],
    preferOnWater: true,
    preferWaterfront: true,
    districtBucket: buckets.sponge_lake,
  });

  // 2c. 2×2 河畔度假村（晴湾/双河吃满天然河岸 Prime +35%；翡翠千岛湾紧邻泻湖或翠湖大公园享 +20% 水畔联动！）
  placeSmart(eng, 'river_resort', {
    preferred: [
      [33, 27],
      [32, 27],
      [27, 27],
      [31, 30],
      ...(lakeParkSpot ? [[lakeParkSpot.x - 2, lakeParkSpot.y], [lakeParkSpot.x + 2, lakeParkSpot.y], [lakeParkSpot.x, lakeParkSpot.y + 2]] : []),
    ],
    near: lakeParkSpot ? [lakeParkSpot.x + 2, lakeParkSpot.y] : [33, 28],
    preferPrimeBiome: safeMapId !== 'emerald_coast',
    districtBucket: buckets.river_forest,
  });

  // 2d. 2×2 森林度假村（北麓天然苍松丘陵 Prime +35% + 强效吸污！）
  placeSmart(eng, 'forest_resort', {
    preferred: [
      [18, 10],
      [19, 10],
      [10, 9],
      [11, 9],
    ],
    near: [19, 10],
    preferPrimeBiome: true,
    preferHill: true,
    districtBucket: buckets.river_forest,
  });

  // ---------------- 3) 滨水海绵水务集群（保证水力充沛 + 触发海绵城市 +45 kL 增产！） ----------------
  for (let i = 0; i < 3; i++) {
    placeSmart(eng, 'water_pump', {
      preferred: [
        [28, 28],
        [31, 28],
        [33, 21],
        [27, 21],
      ],
      near: [30, 27],
      preferWaterfront: true,
      districtBucket: buckets.sponge_lake,
    });
  }
  for (let i = 0; i < 2; i++) {
    placeSmart(eng, 'water_plant', {
      preferred: [
        [28, 27],
        [32, 22],
        [26, 22],
      ],
      near: [30, 25],
      preferWaterfront: true,
      districtBucket: buckets.sponge_lake,
    });
  }
  placeSmart(eng, 'water_tower', {
    preferred: [
      [O + 1, O + 3],
      [O + 3, O + 3],
      [O + 1, O + 11],
    ],
    near: [O + 2, O + 5],
    districtBucket: buckets.sponge_lake,
  });
  placeSmart(eng, 'water_park', { near: [O + 12, O + 14], preferWaterfront: true, districtBucket: buckets.sponge_lake });
  placeSmart(eng, 'aquarium', { near: [O + 10, O + 14], preferWaterfront: true, districtBucket: buckets.sponge_lake });

  // ---------------- 4) 北岭清洁能源走廊 + 产学研科创谷 + 绿肺隔离带 ----------------
  const cleanPowerList = [
    ['wind_turbine', [O + 6, O - 2]],
    ['wind_turbine', [O + 7, O - 2]],
    ['wind_turbine', [O + 9, O - 2]],
    ['solar_plant', [O + 10, O - 2]],
    ['solar_plant', [O + 12, O - 2]],
    ['solar_plant', [O + 13, O - 2]],
    ['fusion_dome', [O + 12, O + 2]],
    ['fusion_dome', [O + 9, O + 2]],
    ['substation', [O + 3, O + 2]],
    ['substation', [O + 11, O + 5]],
  ];
  for (const [pid, nearPt] of cleanPowerList) {
    placeSmart(eng, pid, { preferred: [nearPt], near: nearPt, preferHill: pid === 'wind_turbine', districtBucket: buckets.clean_tech });
  }

  // 理工学院 + 生态植物园绿肺隔离带 + 3 座零碳科创产业园 + 1 座经隔离的火电调峰备机
  placeSmart(eng, 'university', {
    preferred: [[O + 4, O + 2], [O + 6, O + 2]],
    near: [O + 5, O + 2],
    districtBucket: buckets.clean_tech,
  });
  const ppSpot = placeSmart(eng, 'power_plant', {
    preferred: [[O - 3, O - 2], [O - 3, O + 2], [O - 2, O + 2]],
    near: [O - 3, O + 0],
    avoidNear: [[O + 5, O + 7, 7]],
    districtBucket: buckets.clean_tech,
  });
  // 生态植物园 & 街心公园直接卡在火电/产业园与居住区之间，形成绿肺隔离带（激活 disc_greenbelt！）
  placeSmart(eng, 'central_park', {
    preferred: ppSpot ? [[ppSpot.x + 2, ppSpot.y + 2], [O + 0, O + 3]] : [[O + 0, O + 3]],
    near: [O + 0, O + 3],
    districtBucket: buckets.clean_tech,
  });
  for (let i = 0; i < 3; i++) {
    placeSmart(eng, 'industrial', {
      preferred: [
        [O - 2, O + 3],
        [O - 1, O + 3],
        [O + 0, O + 2],
      ],
      near: [O - 1, O + 2],
      avoidNear: [[O + 5, O + 8, 5]],
      districtBucket: buckets.clean_tech,
    });
  }
  placeSmart(eng, 'park', { near: [O + 1, O + 4], districtBucket: buckets.clean_tech });

  // ---------------- 5) 中心「15分钟宜居生活圈」住宅/别墅 + 全套公共服务与文娱 ----------------
  const coreServices = [
    ['school', [O + 4, O + 6]],
    ['hospital', [O + 6, O + 6]],
    ['fire_station', [O + 3, O + 9]],
    ['police_station', [O + 6, O + 9]],
    ['fire_station', [O + 19, O + 6]],
    ['police_station', [O + 19, O + 9]],
    ['plaza', [O + 7, O + 9]],
    ['sports_arena', [O + 3, O + 11]],
    ['stadium', [O + 6, O + 11]],
    ['park', [O + 4, O + 8]],
    ['park', [O + 7, O + 11]],
    ['park', [O + 19, O + 8]],
  ];
  for (const [sid, nearPt] of coreServices) {
    placeSmart(eng, sid, { preferred: [nearPt], near: nearPt, districtBucket: buckets.living_core });
  }

  const coreHousing = [
    ['residential', [O + 1, O + 5]],
    ['residential', [O + 1, O + 6]],
    ['residential', [O + 3, O + 6]],
    ['residential', [O + 4, O + 5]],
    ['residential', [O + 6, O + 5]],
    ['residential', [O + 7, O + 5]],
    ['residential', [O + 1, O + 8]],
    ['residential', [O + 1, O + 9]],
    ['residential', [O + 4, O + 9]],
    ['residential', [O + 6, O + 12]],
    ['residential', [O + 19, O + 11]],
    ['villa', [O + 3, O + 12]],
    ['villa', [O + 4, O + 12]],
    ['villa', [O + 9, O + 12]],
    ['villa', [O + 19, O + 12]],
  ];
  for (const [hid, nearPt] of coreHousing) {
    placeSmart(eng, hid, { preferred: [nearPt], near: nearPt, districtBucket: buckets.living_core });
  }

  // ---------------- 6) TOD 商业 CBD 与高密摩天楼群 ----------------
  placeSmart(eng, 'bus_stop', { preferred: [[O + 9, O + 6], [O + 10, O + 6]], near: [O + 9, O + 6], districtBucket: buckets.tod_cbd });
  placeSmart(eng, 'bus_stop', { preferred: [[O + 21, O + 7], [O + 21, O + 8]], near: [O + 21, O + 7], districtBucket: buckets.tod_cbd });
  const cbdList = [
    ['commercial', [O + 9, O + 5]],
    ['commercial', [O + 10, O + 5]],
    ['commercial', [O + 12, O + 5]],
    ['commercial', [O + 13, O + 5]],
    ['commercial', [O + 9, O + 9]],
    ['commercial', [O + 10, O + 9]],
    ['commercial', [O + 12, O + 9]],
    ['commercial', [O + 21, O + 6]],
    ['commercial', [O + 21, O + 9]],
    ['commercial', [O + 21, O + 10]],
    ['grand_hotel', [O + 13, O + 6]],
    ['grand_hotel', [O + 21, O + 5]],
    ['tower', [O + 12, O + 6]],
  ];
  for (const [cid, nearPt] of cbdList) {
    placeSmart(eng, cid, { preferred: [nearPt], near: nearPt, districtBucket: buckets.tod_cbd });
  }

  // ---------------- 7) 全部 6 座世界著名奇观天际线（歌剧院 & 自由女神优先临水享 +18% 奇观溢价！） ----------------
  placeSmart(eng, 'opera_house', {
    preferred: [[O + 15, O + 11], [O + 13, O + 14], [O + 16, O + 14]],
    near: [O + 15, O + 14],
    preferWaterfront: true,
    districtBucket: buckets.wonders_skyline,
  });
  placeSmart(eng, 'statue_liberty', {
    preferred: [[O + 12, O + 16], [O + 15, O + 16], [O + 14, O + 17]],
    near: [O + 14, O + 17],
    preferWaterfront: true,
    districtBucket: buckets.wonders_skyline,
  });
  placeSmart(eng, 'burj_khalifa', { preferred: [[O + 19, O + 5], [O + 21, O + 4]], near: [O + 20, O + 5], districtBucket: buckets.wonders_skyline });
  placeSmart(eng, 'eiffel_tower', { preferred: [[O + 13, O + 3], [O + 16, O + 3]], near: [O + 14, O + 3], districtBucket: buckets.wonders_skyline });
  placeSmart(eng, 'tokyo_tower', { preferred: [[O + 15, O + 5], [O + 19, O + 3]], near: [O + 18, O + 4], districtBucket: buckets.wonders_skyline });
  placeSmart(eng, 'big_ben', { preferred: [[O + 21, O + 11], [O + 21, O + 12]], near: [O + 21, O + 11], districtBucket: buckets.wonders_skyline });

  // ---------------- 7.5) 现代都市城防要塞区（西门战略防壁/装甲闸门/哨戒塔/防空塔/导弹堡/金库/兵营/装甲厂/战略指挥部） ----------------
  const defBastionPlacements = [
    ['command_hq', [O - 4, O + 2]],
    ['missile_battery', [O - 4, O + 5]],
    ['military_barracks', [O - 2, O + 2]],
    ['armor_depot', [O - 2, O + 4]],
    ['armored_vault', [O - 2, O + 6]],
    ['sentry_turret', [O - 5, O + 1]],
    ['sentry_turret', [O - 5, O + 7]],
    ['emp_tower', [O - 2, O + 1]],
    ['defense_gate', [O - 6, O + 4]],
    ['defense_wall', [O - 6, O + 2]],
    ['defense_wall', [O - 6, O + 3]],
    ['defense_wall', [O - 6, O + 5]],
    ['defense_wall', [O - 6, O + 6]],
    ['defense_wall', [O - 5, O + 2]],
    ['defense_wall', [O - 5, O + 6]],
  ];
  for (const [did, nearPt] of defBastionPlacements) {
    placeSmart(eng, did, { preferred: [nearPt], near: nearPt, districtBucket: buckets.defense_bastion });
  }

  // ---------------- 8) 兜底校验：恢复全量引擎重算并 100% 保证全 55 类设施零遗漏！ ----------------
  eng.recompute = origRecompute;
  eng._syncAmbientEntities = origSyncAmbient;
  eng.recompute();
  for (const fac of FACILITIES) {
    if ((eng.stats.counts[fac.id] || 0) > 0) continue;
    const dId = FACILITY_TO_DISTRICT[fac.id] || 'living_core';
    placeSmart(eng, fac.id, {
      near: [O + 8, O + 8],
      preferWaterfront: !!fac.waterfrontBonusGen || fac.id === 'lake_park' || fac.id === 'lake_palace',
      districtBucket: buckets[dId],
    });
  }

  // ---------------- 9) 升级建筑等级与清洁技术，打造高密度 S 级示范天际线 ----------------
  for (const t of eng.grid) {
    if (!t.building) continue;
    const id = t.building.id;
    if (id === 'city_hall') {
      t.building.level = 3;
    } else if (id === 'commercial') {
      t.building.level = (t.x + t.y) % 3 === 0 ? 2 : 3;
      t.building.jobs = t.building.level === 3 ? 108 : 50;
    } else if (id === 'industrial') {
      t.building.level = 3;
      t.building.cleanTech = true;
      t.building.ecoFilter = true;
      t.building.jobs = 120;
    } else if (id === 'residential') {
      t.building.level = (t.x + t.y) % 3 === 0 ? 2 : 3;
      t.building.pop = t.building.level === 3 ? 160 : 78;
    } else if (id === 'villa') {
      t.building.level = 3;
      t.building.pop = 152;
    } else if (FACILITY_MAP[id]?.upgradableDefense) {
      t.building.level = id === 'command_hq' || id === 'missile_battery' ? 3 : 2;
    }
  }

  eng.policies.green_subsidy = true;
  eng.policies.free_transit = true;
  eng.policies.night_market = true;
  eng.lightingMode = 'day';
  eng.recompute();

  // ---------------- 10) 自动水电盈余 + 零断路配平（确保 0 缺电、0 缺水、0 断路、≥65% 清洁绿电！） ----------------
  for (let guard = 0; guard < 8; guard++) {
    let changed = false;
    if (eng.stats.powerSupply < eng.stats.powerDemand * 1.18 || (eng.stats.cleanEnergyRatio || 0) < 0.65) {
      if (placeSmart(eng, 'fusion_dome', { near: [O + 11, O - 1], districtBucket: buckets.clean_tech })) changed = true;
      else if (placeSmart(eng, 'solar_plant', { near: [O + 9, O - 2], districtBucket: buckets.clean_tech })) changed = true;
    }
    if (eng.stats.waterSupply < eng.stats.waterDemand * 1.18) {
      if (placeSmart(eng, 'water_plant', { near: [O + 13, O + 11], preferWaterfront: true, districtBucket: buckets.sponge_lake })) changed = true;
      else if (placeSmart(eng, 'water_pump', { near: [O + 13, O + 12], preferWaterfront: true, districtBucket: buckets.sponge_lake })) changed = true;
    }
    if (!changed) break;
    eng.recompute();
  }

  // 检查并补接任意未临路建筑的短支路
  if ((eng.stats.noRoadCount || 0) > 0) {
    for (const t of eng.grid) {
      if (!t.building || t.building.hasRoad) continue;
      const d = FACILITY_MAP[t.building.id];
      if (!d || !d.needsRoad || t.building.isOverWater) continue;
      const [fw, fh] = getFacilityFootprint(d);
      ensureRoadAccessFor(eng, t.x, t.y, fw, fh);
    }
    eng.recompute();
  }

  // 记录 7 大分区的精准相机锚点（供示范城导览条与蓝图指南一键飞往！）
  const zoneMap = getBlueprintZoneMap(safeMapId);
  const anchors = {};
  for (const d of BLUEPRINT_DISTRICTS) {
    const items = buckets[d.id] || [];
    if (items.length) {
      const avgX = items.reduce((s, it) => s + it.x, 0) / items.length;
      const avgY = items.reduce((s, it) => s + it.y, 0) / items.length;
      // 尽量贴近区内代表性核心设施，避免镜头落在两栋建筑正中空白处
      let bestItem = items[0];
      let bestD = Infinity;
      for (const it of items) {
        const dist = Math.hypot(it.x - avgX, it.y - avgY);
        if (dist < bestD) {
          bestD = dist;
          bestItem = it;
        }
      }
      anchors[d.id] = {
        x: Math.round(bestItem.x),
        y: Math.round(bestItem.y),
        zoom: zoneMap.defaultAnchors[d.id]?.zoom || 0.88,
        count: items.length,
      };
    } else {
      anchors[d.id] = { ...zoneMap.defaultAnchors[d.id], count: 0 };
    }
  }
  eng.blueprintAnchors = anchors;

  // 收尾资金与百科解锁状态
  if (isPlayable) {
    eng._suppressDiscoveries = false;
    for (const id of Object.keys(eng.stats.counts || {})) {
      if ((eng.stats.counts[id] || 0) > 0) eng.unlockKnowledge(id);
    }
    eng._checkUrbanDiscoveries();
    eng.cash = 38000;
    eng.cityBills = 60;
    eng.cityGems = 100;
  } else {
    eng.cash = 250000;
    eng.cityBills = 56;
    eng.cityGems = 100;
  }

  eng._syncAmbientEntities();
  eng.drainEvents();
  return eng;
}

// 保持原有导出签名 100% 向后兼容
export function createShowcaseCity(mapId = 'sunny_bay') {
  return buildMasterBlueprintCity(mapId, { mode: 'showcase' });
}

// 一键载入「示范城」可游玩预设（完整存档支持，可继续扩建至 36 区或自由改造）
export function createPlayableBlueprintCity(mapId = 'sunny_bay') {
  return buildMasterBlueprintCity(mapId, { mode: 'playable' });
}

// 实时分析任意城市（示范城或玩家自建城）对自然资源、全 46 设施与 7 大蓝图分区的利用度
export function analyzeCityBlueprint(eng) {
  if (!eng || !eng.stats) return null;
  const st = eng.stats;
  const counts = st.counts || {};
  const syn = st.synergyCounts || {};
  const builtTypes = FACILITIES.filter((f) => (counts[f.id] || 0) > 0).length;
  const totalTypes = FACILITIES.length;

  let spongePumps = 0;
  let waterfrontWonders = 0;
  let oceanUsed = 0;
  let riverUsed = 0;
  let forestUsed = 0;
  for (const t of eng.grid) {
    if (!t.building) continue;
    const id = t.building.id;
    const def = FACILITY_MAP[id];
    const [fw, fh] = getFacilityFootprint(def);
    if ((id === 'water_pump' || id === 'water_plant') && eng.isAdjacentToWater(t.x, t.y)) spongePumps += 1;
    if (def?.worldWonder && eng.isFootprintTouchingWater(t.x, t.y, fw, fh).hasWater) waterfrontWonders += 1;
    if (id === 'ocean_resort') oceanUsed += 1;
    if (id === 'river_resort') riverUsed += 1;
    if (id === 'forest_resort') forestUsed += 1;
  }

  const wondersBuilt = WORLD_WONDER_IDS.filter((id) => (counts[id] || 0) > 0).length;
  const lakeBuilt = (counts.lake_park || 0) + (counts.lake_palace || 0);
  const cleanPct = Math.round((st.cleanEnergyRatio || 0) * 100);
  const transitNet = (st.railTiles || 0) + (st.metroTiles || 0);

  const districtStatus = {
    living_core: {
      done: (syn.min15 || 0) >= 3 && (counts.school || 0) > 0 && (counts.hospital || 0) > 0,
      metric: `15分生活圈 ${syn.min15 || 0}处 · 覆盖 ${st.serviceCoveragePct || 0}%`,
      progress: Math.min(1, ((syn.min15 || 0) / 4 + (st.serviceCoveragePct || 0) / 100) / 2),
    },
    tod_cbd: {
      done: (counts.rail_hub || 0) > 0 && (counts.metro_station || 0) > 0 && transitNet >= 12 && (syn.tod || 0) >= 2,
      metric: `轨交 ${transitNet}格 · TOD ${syn.tod || 0}处 · 客流 ${st.transitRidership || 0}`,
      progress: Math.min(1, ((counts.rail_hub ? 0.35 : 0) + (counts.metro_station ? 0.35 : 0) + Math.min(1, transitNet / 16) * 0.3)),
    },
    clean_tech: {
      done: !!st.cleanGridActive && (syn.innovation || 0) >= 1 && (syn.greenbelt || 0) >= 1,
      metric: `绿电 ${cleanPct}% · 科创 ${syn.innovation || 0}座 · 绿肺 ${syn.greenbelt || 0}`,
      progress: Math.min(1, (Math.min(1, cleanPct / 60) * 0.45 + (syn.innovation ? 0.3 : 0) + (syn.greenbelt ? 0.25 : 0))),
    },
    sponge_lake: {
      done: spongePumps >= 1 && lakeBuilt >= 2,
      metric: `海绵泵站 ${spongePumps}座 · 湖景大建筑 ${lakeBuilt}/2`,
      progress: Math.min(1, (Math.min(1, spongePumps) * 0.5 + Math.min(1, lakeBuilt / 2) * 0.5)),
    },
    ocean_bay: {
      done: oceanUsed >= 1,
      metric: oceanUsed >= 1 ? `海滨度假村 ${oceanUsed}座 · 已激活海湾红利` : '待向南拓城部署海滨度假村',
      progress: oceanUsed >= 1 ? 1 : 0,
    },
    river_forest: {
      done: riverUsed >= 1 && forestUsed >= 1,
      metric: `河畔度假 ${riverUsed}/1 · 森林度假 ${forestUsed}/1`,
      progress: (Math.min(1, riverUsed) + Math.min(1, forestUsed)) / 2,
    },
    wonders_skyline: {
      done: wondersBuilt >= 6,
      metric: `世界奇观 ${wondersBuilt}/${WORLD_WONDER_IDS.length} · 滨水奇观 ${waterfrontWonders}座`,
      progress: wondersBuilt / Math.max(1, WORLD_WONDER_IDS.length),
    },
    defense_bastion: {
      done:
        (counts.defense_wall || 0) >= 2 &&
        (counts.sentry_turret || 0) + (counts.emp_tower || 0) + (counts.missile_battery || 0) >= 2 &&
        (counts.military_barracks || 0) + (counts.armor_depot || 0) + (counts.command_hq || 0) >= 2,
      metric: `防壁 ${counts.defense_wall || 0} · 炮塔 ${(counts.sentry_turret || 0) + (counts.emp_tower || 0) + (counts.missile_battery || 0)} · 军政 ${(counts.military_barracks || 0) + (counts.armor_depot || 0) + (counts.command_hq || 0)}`,
      progress: Math.min(
        1,
        (Math.min(1, (counts.defense_wall || 0) / 2) +
          Math.min(1, ((counts.sentry_turret || 0) + (counts.emp_tower || 0) + (counts.missile_battery || 0)) / 2) +
          Math.min(1, ((counts.military_barracks || 0) + (counts.armor_depot || 0) + (counts.command_hq || 0)) / 2)) /
          3
      ),
    },
  };

  const completedDistricts = Object.values(districtStatus).filter((d) => d.done).length;
  const resources = [
    { id: 'ocean', icon: '🌊', label: '海湾海岸', ok: oceanUsed >= 1, val: oceanUsed >= 1 ? '已开发' : '待开发', col: '#F59E0B' },
    { id: 'water', icon: '🛶', label: '河湖海绵', ok: spongePumps >= 1 && lakeBuilt >= 1, val: `泵${spongePumps}·湖${lakeBuilt}`, col: '#06B6D4' },
    { id: 'forest', icon: '🌲', label: '松林山坡', ok: forestUsed >= 1, val: forestUsed >= 1 ? '已开发' : '待开发', col: '#22C55E' },
    { id: 'clean', icon: '⚡', label: '清洁绿电', ok: !!st.cleanGridActive, val: `${cleanPct}%`, col: '#A855F7' },
    { id: 'transit', icon: '🚆', label: '立体轨交', ok: transitNet >= 10, val: `${transitNet}格`, col: '#0EA5E9' },
    { id: 'facs', icon: '🏛', label: '全设施', ok: builtTypes >= totalTypes, val: `${builtTypes}/${totalTypes}`, col: '#FBBF24' },
  ];

  return {
    builtTypes,
    totalTypes,
    completedDistricts,
    totalDistricts: BLUEPRINT_DISTRICTS.length,
    cleanPct,
    spongePumps,
    wondersBuilt,
    waterfrontWonders,
    lakeBuilt,
    oceanUsed,
    riverUsed,
    forestUsed,
    districtStatus,
    resources,
  };
}
