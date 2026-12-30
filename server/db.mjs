// 零外部依赖 Node 22 内置 node:sqlite 都市争霸联机数据库（现代城防快照、公平匹配、确定性战报、休战护盾、复仇与天梯）
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { getCityLeague, pickFallbackOpponents, computeCityCombatPower, normalizeArmy } from '../src/warfare.js';

function hashToken(token) {
  return createHash('sha256').update(String(token || '')).digest('hex');
}

function sanitizeCityId(id) {
  const clean = String(id || '').trim().toUpperCase();
  if (!/^[A-Z0-9_-]{4,24}$/.test(clean)) return '';
  return clean;
}

export class WarDatabase {
  constructor(dbPath = 'server/data/war.db') {
    if (dbPath !== ':memory:') {
      mkdirSync(dirname(dbPath), { recursive: true });
    }
    this.dbPath = dbPath;
    this.db = new DatabaseSync(dbPath);
    this._initSchema();
  }

  _initSchema() {
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS cities (
        city_id TEXT PRIMARY KEY,
        token_hash TEXT NOT NULL,
        city_name TEXT NOT NULL,
        banner TEXT NOT NULL,
        map_id TEXT NOT NULL,
        mayor_tier INTEGER NOT NULL,
        power INTEGER NOT NULL,
        elo INTEGER NOT NULL DEFAULT 1000,
        league TEXT NOT NULL DEFAULT 'pioneer',
        shield_until INTEGER NOT NULL DEFAULT 0,
        wins INTEGER NOT NULL DEFAULT 0,
        losses INTEGER NOT NULL DEFAULT 0,
        def_wins INTEGER NOT NULL DEFAULT 0,
        glory_medals INTEGER NOT NULL DEFAULT 0,
        snapshot_json TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_cities_power ON cities(power);
      CREATE INDEX IF NOT EXISTS idx_cities_elo ON cities(elo DESC);

      CREATE TABLE IF NOT EXISTS battles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        attacker_id TEXT NOT NULL,
        attacker_name TEXT NOT NULL,
        defender_id TEXT NOT NULL,
        defender_name TEXT NOT NULL,
        stars INTEGER NOT NULL,
        destruction_pct INTEGER NOT NULL,
        loot_cash INTEGER NOT NULL,
        loot_supplies INTEGER NOT NULL,
        attacker_elo_delta INTEGER NOT NULL,
        defender_elo_delta INTEGER NOT NULL,
        seed INTEGER NOT NULL,
        attacker_army_json TEXT NOT NULL,
        command_log_json TEXT NOT NULL,
        defender_snapshot_json TEXT NOT NULL,
        friendly INTEGER NOT NULL DEFAULT 0,
        revenge_of INTEGER,
        revenged INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_battles_atk ON battles(attacker_id, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_battles_def ON battles(defender_id, created_at DESC);
    `);
  }

  close() {
    try {
      this.db.close();
    } catch (e) {
      /* ignore */
    }
  }

  _hydrateCityRow(row) {
    if (!row) return null;
    let snap = {};
    try {
      snap = JSON.parse(row.snapshot_json);
    } catch (e) {
      snap = {};
    }
    return {
      ...snap,
      cityId: row.city_id,
      cityName: row.city_name,
      banner: row.banner,
      mapId: row.map_id,
      mayorTier: row.mayor_tier,
      power: row.power,
      elo: row.elo,
      league: row.league,
      shieldUntil: row.shield_until,
      wins: row.wins,
      losses: row.losses,
      defWins: row.def_wins,
      gloryMedals: row.glory_medals,
      updatedAt: row.updated_at,
      isNpc: false,
    };
  }

  upsertCity(snapshot, token, now = Date.now()) {
    if (!snapshot || typeof snapshot !== 'object') {
      return { ok: false, status: 400, error: '缺少城邦快照数据' };
    }
    const cityId = sanitizeCityId(snapshot.cityId);
    if (!cityId || cityId.startsWith('NPC-') || cityId.startsWith('AI-')) {
      return { ok: false, status: 400, error: '无效的城市战码 cityId' };
    }
    if (!token || String(token).length < 8) {
      return { ok: false, status: 401, error: '缺少城邦身份令牌' };
    }
    const tokenHash = hashToken(token);
    const existing = this.db.prepare('SELECT * FROM cities WHERE city_id = ?').get(cityId);
    if (existing && existing.token_hash !== tokenHash) {
      return { ok: false, status: 403, error: '城邦身份令牌不匹配，禁止越权覆盖' };
    }

    const buildings = Array.isArray(snapshot.buildings) ? snapshot.buildings.slice(0, 600) : [];
    const garrison = normalizeArmy(snapshot.garrison);
    const mayorTier = Math.max(1, Math.min(5, Math.floor(Number(snapshot.mayorTier) || 1)));
    const happiness = Math.max(0, Math.min(100, Math.round(Number(snapshot.happiness ?? 75))));
    const innovation = Math.max(0, Math.min(100, Math.round(Number(snapshot.innovation ?? 40))));
    const cityName = String(snapshot.cityName || '理想新城').trim().slice(0, 32) || '理想新城';
    const banner = String(snapshot.banner || '🏙').slice(0, 8);
    const mapId = ['sunny_bay', 'twin_rivers', 'emerald_coast'].includes(snapshot.mapId) ? snapshot.mapId : 'sunny_bay';

    // 服务端重新计算权威战力，防止客户端伪造战力刷低分段
    const power = computeCityCombatPower({ mayorTier, buildings, garrison, happiness, innovation });
    const elo = existing ? existing.elo : 1000;
    const league = getCityLeague(elo).id;
    const shieldUntil = existing ? existing.shield_until : 0;

    const cleanSnap = {
      version: 2,
      cityId,
      cityName,
      banner,
      mapId,
      mayorTier,
      population: Math.max(0, Math.round(Number(snapshot.population) || 0)),
      happiness,
      cash: Math.max(0, Math.round(Number(snapshot.cash) || 0)),
      warSupplies: Math.max(0, Math.round(Number(snapshot.warSupplies) || 0)),
      innovation,
      power,
      elo,
      league,
      shieldUntil,
      unlockedSectors: Array.isArray(snapshot.unlockedSectors) ? snapshot.unlockedSectors.slice(0, 36) : ['2,2', '3,2', '2,3', '3,3'],
      cityHallPos: Array.isArray(snapshot.cityHallPos) && snapshot.cityHallPos.length === 2 ? snapshot.cityHallPos : [23, 22],
      garrison,
      buildings,
      isNpc: false,
    };

    if (existing) {
      this.db
        .prepare(
          `UPDATE cities SET city_name=?, banner=?, map_id=?, mayor_tier=?, power=?, league=?, snapshot_json=?, updated_at=? WHERE city_id=?`
        )
        .run(cityName, banner, mapId, mayorTier, power, league, JSON.stringify(cleanSnap), now, cityId);
    } else {
      this.db
        .prepare(
          `INSERT INTO cities (city_id, token_hash, city_name, banner, map_id, mayor_tier, power, elo, league, shield_until, snapshot_json, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(cityId, tokenHash, cityName, banner, mapId, mayorTier, power, elo, league, shieldUntil, JSON.stringify(cleanSnap), now);
    }

    return { ok: true, city: this.getCity(cityId) };
  }

  verifyOwner(cityId, token) {
    const clean = sanitizeCityId(cityId);
    if (!clean || !token) return false;
    const row = this.db.prepare('SELECT token_hash FROM cities WHERE city_id = ?').get(clean);
    if (!row) return false;
    return row.token_hash === hashToken(token);
  }

  getCity(cityId) {
    const clean = sanitizeCityId(cityId);
    if (!clean) return null;
    const row = this.db.prepare('SELECT * FROM cities WHERE city_id = ?').get(clean);
    return this._hydrateCityRow(row);
  }

  findMatchmaking({ cityId = '', power = 500, excludeIds = [], now = Date.now(), limit = 3 }) {
    const selfId = sanitizeCityId(cityId);
    const exSet = new Set(excludeIds.map((x) => sanitizeCityId(x)).filter(Boolean));
    if (selfId) exSet.add(selfId);

    const p = Math.max(120, Math.round(Number(power) || 500));
    const rows = this.db
      .prepare('SELECT * FROM cities WHERE shield_until <= ? ORDER BY ABS(power - ?) ASC, updated_at DESC LIMIT 32')
      .all(now, p);

    const eligible = rows
      .filter((r) => !exSet.has(r.city_id))
      .map((r) => this._hydrateCityRow(r));

    // 优先选取 ±15% 战力匹配窗内的全网真实城邦
    const inBand = eligible.filter((c) => Math.abs(c.power - p) <= Math.max(140, p * 0.15));
    const outBand = eligible.filter((c) => Math.abs(c.power - p) > Math.max(140, p * 0.15));
    const picked = [...inBand, ...outBand].slice(0, limit);

    if (picked.length < limit) {
      const npcFill = pickFallbackOpponents(
        p,
        [...exSet, ...picked.map((c) => c.cityId)]
      ).slice(0, limit - picked.length);
      picked.push(...npcFill);
    }
    return picked;
  }

  recordVerifiedBattle({
    attackerId,
    attackerName,
    defenderId,
    defenderName,
    result,
    attackerArmy,
    commandLog,
    defenderSnapshot,
    friendly = false,
    revengeOf = null,
    now = Date.now(),
  }) {
    const info = this.db
      .prepare(
        `INSERT INTO battles (
          attacker_id, attacker_name, defender_id, defender_name,
          stars, destruction_pct, loot_cash, loot_supplies,
          attacker_elo_delta, defender_elo_delta, seed,
          attacker_army_json, command_log_json, defender_snapshot_json,
          friendly, revenge_of, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        attackerId,
        attackerName,
        defenderId,
        defenderName,
        result.stars,
        result.destructionPct,
        result.lootCash,
        result.lootSupplies,
        result.attackerEloDelta,
        result.defenderEloDelta,
        result.seed,
        JSON.stringify(attackerArmy || {}),
        JSON.stringify(commandLog || []),
        JSON.stringify(defenderSnapshot || {}),
        friendly ? 1 : 0,
        revengeOf || null,
        now
      );

    if (!friendly) {
      // 1) 更新攻方天梯 Elo、胜负场次、荣耀勋章，并主动破除攻方自身休战护盾
      const atkRow = this.db.prepare('SELECT elo, wins, losses, glory_medals FROM cities WHERE city_id = ?').get(attackerId);
      if (atkRow) {
        const nextElo = Math.max(400, atkRow.elo + result.attackerEloDelta);
        const nextLeague = getCityLeague(nextElo).id;
        this.db
          .prepare(
            `UPDATE cities SET elo=?, league=?, wins=?, losses=?, glory_medals=?, shield_until=0 WHERE city_id=?`
          )
          .run(
            nextElo,
            nextLeague,
            atkRow.wins + (result.stars >= 1 ? 1 : 0),
            atkRow.losses + (result.stars === 0 ? 1 : 0),
            atkRow.glory_medals + (result.gloryMedals || 0),
            attackerId
          );
      }

      // 2) 更新守方天梯 Elo、守城大捷数与自动休战护盾（8h/16h/24h）
      const defRow = this.db.prepare('SELECT elo, def_wins, shield_until FROM cities WHERE city_id = ?').get(defenderId);
      if (defRow) {
        const nextDefElo = Math.max(400, defRow.elo + result.defenderEloDelta);
        const nextDefLeague = getCityLeague(nextDefElo).id;
        const shieldUntil =
          result.shieldHours > 0
            ? Math.max(defRow.shield_until, now + result.shieldHours * 3600 * 1000)
            : defRow.shield_until;
        this.db
          .prepare(`UPDATE cities SET elo=?, league=?, def_wins=?, shield_until=? WHERE city_id=?`)
          .run(nextDefElo, nextDefLeague, defRow.def_wins + (result.stars === 0 ? 1 : 0), shieldUntil, defenderId);
      }

      if (revengeOf) {
        this.db.prepare('UPDATE battles SET revenged = 1 WHERE id = ?').run(Number(revengeOf));
      }
    }

    return Number(info.lastInsertRowid);
  }

  getInbox(cityId, limit = 25, now = Date.now()) {
    const clean = sanitizeCityId(cityId);
    if (!clean) return [];
    const rows = this.db
      .prepare('SELECT * FROM battles WHERE attacker_id = ? OR defender_id = ? ORDER BY created_at DESC LIMIT ?')
      .all(clean, clean, Math.max(1, Math.min(50, limit)));

    const maxRevengeMs = 48 * 3600 * 1000;
    return rows.map((r) => {
      const isDefense = r.defender_id === clean;
      const canRevenge = isDefense && !r.friendly && !r.revenged && now - r.created_at <= maxRevengeMs;
      return {
        battleId: r.id,
        role: isDefense ? 'defender' : 'attacker',
        attackerId: r.attacker_id,
        attackerName: r.attacker_name,
        defenderId: r.defender_id,
        defenderName: r.defender_name,
        stars: r.stars,
        destructionPct: r.destruction_pct,
        lootCash: r.loot_cash,
        lootSupplies: r.loot_supplies,
        attackerEloDelta: r.attacker_elo_delta,
        defenderEloDelta: r.defender_elo_delta,
        seed: r.seed,
        friendly: !!r.friendly,
        revengeOf: r.revenge_of,
        revenged: !!r.revenged,
        canRevenge,
        createdAt: r.created_at,
        replay: {
          attackerArmy: JSON.parse(r.attacker_army_json || '{}'),
          commandLog: JSON.parse(r.command_log_json || '[]'),
          defenderSnapshot: JSON.parse(r.defender_snapshot_json || '{}'),
        },
      };
    });
  }

  getLeaderboard(limit = 30) {
    const rows = this.db
      .prepare(
        `SELECT city_id, city_name, banner, map_id, mayor_tier, power, elo, league, wins, losses, def_wins, glory_medals, shield_until
         FROM cities ORDER BY elo DESC, power DESC LIMIT ?`
      )
      .all(Math.max(1, Math.min(100, limit)));

    return rows.map((r) => ({
      cityId: r.city_id,
      cityName: r.city_name,
      banner: r.banner,
      mapId: r.map_id,
      mayorTier: r.mayor_tier,
      power: r.power,
      elo: r.elo,
      league: r.league,
      wins: r.wins,
      losses: r.losses,
      defWins: r.def_wins,
      gloryMedals: r.glory_medals,
      shielded: r.shield_until > Date.now(),
      isNpc: false,
    }));
  }
}
