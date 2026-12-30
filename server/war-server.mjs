// 独立运行的《理想之城 · 都市争霸》全网联机对战服务器（零外部依赖 Node 22 + node:sqlite + 确定性回放防作弊裁定！）
import http from 'node:http';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WarDatabase } from './db.mjs';
import { verifySiegeReplay, normalizeArmy, summarizeCityDefense, computeArmyTechBonus } from '../src/warfare.js';

const MAX_BODY_BYTES = 256 * 1024;

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolveBody, rejectBody) => {
    let total = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        rejectBody(Object.assign(new Error('请求体过大'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) {
        resolveBody({});
        return;
      }
      try {
        resolveBody(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch (e) {
        rejectBody(Object.assign(new Error('JSON 格式错误'), { status: 400 }));
      }
    });
    req.on('error', (err) => rejectBody(err));
  });
}

// 供 scripts/serve.mjs 与独立服务器共用的 /api/* 路由器（返回 true 表示已接管该请求）
export function createWarApiHandler(db) {
  return async function handleWarApi(req, res) {
    const rawUrl = req.url || '/';
    const parsed = new URL(rawUrl, 'http://localhost');
    const pathname = parsed.pathname;
    if (!pathname.startsWith('/api/')) return false;

    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      });
      res.end();
      return true;
    }

    try {
      // 1) 健康检查
      if (req.method === 'GET' && pathname === '/api/health') {
        sendJson(res, 200, { ok: true, service: 'city-clash-war-server', ts: Date.now() });
        return true;
      }

      // 2) 上传 / 同步城邦防线快照
      if (req.method === 'POST' && pathname === '/api/cities/sync') {
        const body = await readJsonBody(req);
        const out = db.upsertCity(body.snapshot, body.token);
        if (!out.ok) {
          sendJson(res, out.status || 400, { ok: false, error: out.error });
          return true;
        }
        sendJson(res, 200, { ok: true, city: out.city });
        return true;
      }

      // 3) 公平联机匹配（±15% 战力、跳过休战护盾与自身、不足 3 座自动以 NPC 帝国补位）
      if (req.method === 'GET' && pathname === '/api/matchmaking') {
        const cityId = parsed.searchParams.get('cityId') || '';
        const power = Number(parsed.searchParams.get('power') || 500);
        const exclude = (parsed.searchParams.get('exclude') || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        const opponents = db.findMatchmaking({ cityId, power, excludeIds: exclude, limit: 3 });
        sendJson(res, 200, { ok: true, opponents });
        return true;
      }

      // 4) 按城邦战码精确查询（用于好友约战或复仇目标加载）
      if (req.method === 'GET' && pathname.startsWith('/api/cities/')) {
        const code = decodeURIComponent(pathname.slice('/api/cities/'.length));
        const city = db.getCity(code);
        if (!city) {
          sendJson(res, 404, { ok: false, error: '未找到该城邦战码' });
          return true;
        }
        sendJson(res, 200, { ok: true, city });
        return true;
      }

      // 5) 提交攻城战指令日志 -> 服务端 100% 确定性重放验证防作弊 -> 结算 Elo、掠夺与休战护盾！
      if (req.method === 'POST' && pathname === '/api/battles/submit') {
        const body = await readJsonBody(req);
        const attackerId = String(body.attackerCityId || '').trim().toUpperCase();
        const defenderId = String(body.defenderCityId || '').trim().toUpperCase();
        const friendly = !!body.friendly;
        const revengeOf = body.revengeOf ? Number(body.revengeOf) : null;

        if (!attackerId || !defenderId || attackerId === defenderId) {
          sendJson(res, 400, { ok: false, error: '无效的攻守城邦编号' });
          return true;
        }
        const attackerCity = db.getCity(attackerId);
        if (!attackerCity || !db.verifyOwner(attackerId, body.token)) {
          sendJson(res, 403, { ok: false, error: '攻方城邦未同步或令牌校验失败' });
          return true;
        }
        const defenderCity = db.getCity(defenderId);
        if (!defenderCity) {
          sendJson(res, 404, { ok: false, error: '守方城邦不存在' });
          return true;
        }
        if (!friendly && !revengeOf && defenderCity.shieldUntil > Date.now()) {
          sendJson(res, 409, { ok: false, error: '对方城邦正处于休战护盾保护期内' });
          return true;
        }

        const attackerArmy = normalizeArmy(body.attackerArmy);
        const commandLog = Array.isArray(body.commandLog) ? body.commandLog.slice(0, 400) : [];
        const seed = (Number(body.seed) >>> 0) || 20261229;
        const atkDefSummary = summarizeCityDefense(attackerCity.buildings || []);
        const attackerTechBonus = computeArmyTechBonus(attackerCity.buildings || []);
        const hasOrbitalRelay = !!(body.hasOrbitalRelay && atkDefSummary.hasOrbitalRelay);
        const hasCooldownRelay = !!(body.hasCooldownRelay && atkDefSummary.hasCooldownRelay);

        // 服务端用共享确定性引擎无头重放并裁定权威战果！
        const verifiedResult = verifySiegeReplay({
          defenderSnapshot: defenderCity,
          attackerArmy,
          attackerHappiness: attackerCity.happiness ?? 75,
          attackerName: attackerCity.cityName,
          attackerCityId: attackerCity.cityId,
          attackerTechBonus,
          hasOrbitalRelay,
          hasCooldownRelay,
          seed,
          commandLog,
          friendly,
          revengeOf,
        });

        const battleId = db.recordVerifiedBattle({
          attackerId: attackerCity.cityId,
          attackerName: attackerCity.cityName,
          defenderId: defenderCity.cityId,
          defenderName: defenderCity.cityName,
          result: verifiedResult,
          attackerArmy,
          commandLog,
          defenderSnapshot: defenderCity,
          friendly,
          revengeOf,
        });

        sendJson(res, 200, {
          ok: true,
          verified: true,
          battleId,
          result: verifiedResult,
          attacker: db.getCity(attackerCity.cityId),
          defender: db.getCity(defenderCity.cityId),
        });
        return true;
      }

      // 6) 战报收件箱与 48 小时复仇列表
      if (req.method === 'GET' && pathname === '/api/battles/inbox') {
        const cityId = parsed.searchParams.get('cityId') || '';
        const battles = db.getInbox(cityId, 25);
        sendJson(res, 200, { ok: true, battles });
        return true;
      }

      // 7) 帝国全网天梯排行榜
      if (req.method === 'GET' && pathname === '/api/leaderboard') {
        const leaders = db.getLeaderboard(30);
        sendJson(res, 200, { ok: true, leaders });
        return true;
      }

      sendJson(res, 404, { ok: false, error: 'API 路径不存在' });
      return true;
    } catch (err) {
      sendJson(res, err?.status || 500, { ok: false, error: err?.message || '服务器内部错误' });
      return true;
    }
  };
}

export function startWarServer({ port = Number(process.env.PORT || 8787), host = process.env.HOST || '0.0.0.0', dbPath = process.env.WAR_DB_PATH || 'server/data/war.db' } = {}) {
  const db = new WarDatabase(dbPath);
  const apiHandler = createWarApiHandler(db);
  const server = http.createServer(async (req, res) => {
    const handled = await apiHandler(req, res);
    if (!handled) {
      sendJson(res, 404, { ok: false, error: 'Not Found' });
    }
  });
  return new Promise((resolveStart, rejectStart) => {
    server.once('error', rejectStart);
    server.listen(port, host, () => {
      const addr = server.address();
      const actualPort = typeof addr === 'object' && addr ? addr.port : port;
      resolveStart({
        server,
        db,
        port: actualPort,
        url: `http://${host === '0.0.0.0' ? '127.0.0.1' : host}:${actualPort}`,
        close: () =>
          new Promise((done) => {
            server.close(() => {
              db.close();
              done();
            });
          }),
      });
    });
  });
}

const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isMain) {
  startWarServer().then(({ url, db }) => {
    console.log(`⚔ 理想之城·都市争霸全网联机服务器已启动：${url}/api/health（SQLite: ${db.dbPath}）`);
  });
}
