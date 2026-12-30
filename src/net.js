// 双端都市争霸联机网络客户端（统一适配 H5 fetch 与微信小游戏 wx.request，离线自动无缝衔接 6 座现代 AI 电脑都市！）
import { pickFallbackOpponents, getAiRivalCities, getCityLeague } from './warfare.js';

export class WarNetClient {
  constructor(platform) {
    this.platform = platform;
    this.online = false;
    this.lastError = '';
    this.lastSyncAt = 0;
  }

  getApiBase() {
    if (this.platform && typeof this.platform.getWarApiBase === 'function') {
      return this.platform.getWarApiBase();
    }
    return '';
  }

  async _request(path, { method = 'GET', body = null, headers = {}, timeout = 6000 } = {}) {
    const base = this.getApiBase();
    if (!base || !this.platform || typeof this.platform.httpRequest !== 'function') {
      this.online = false;
      this.lastError = '离线模式（可随时畅玩 AI 电脑都市争霸）';
      return { ok: false, offline: true, error: this.lastError };
    }
    const url = `${base.replace(/\/+$/, '')}${path}`;
    const res = await this.platform.httpRequest({ url, method, body, headers, timeout });
    if (res && res.ok) {
      this.online = true;
      this.lastError = '';
      return res;
    }
    this.online = false;
    this.lastError = (res && res.error) || '联机服务器暂不可达，已切换本地 AI 对手池';
    return { ok: false, offline: true, error: this.lastError, status: res?.status || 0 };
  }

  async syncCity(snapshot, playerToken) {
    const res = await this._request('/cities/sync', {
      method: 'POST',
      body: { snapshot, token: playerToken },
    });
    if (res.ok && res.data) {
      this.lastSyncAt = Date.now();
      return { ok: true, online: true, city: res.data.city || res.data };
    }
    return { ok: false, online: false, error: res.error };
  }

  async fetchMatchmaking({ cityId, power, elo, excludeIds = [] }) {
    const q = new URLSearchParams({
      cityId: String(cityId || ''),
      power: String(Math.round(power || 500)),
      elo: String(Math.round(elo || 1000)),
      exclude: excludeIds.join(','),
    }).toString();
    const res = await this._request(`/matchmaking?${q}`, { method: 'GET' });
    if (res.ok && res.data && Array.isArray(res.data.opponents) && res.data.opponents.length > 0) {
      return { ok: true, online: true, opponents: res.data.opponents };
    }
    return {
      ok: true,
      online: false,
      opponents: pickFallbackOpponents(power || 500, [cityId, ...excludeIds]),
      note: '当前为离线/AI 电脑模拟对手池',
    };
  }

  async lookupWarCode(code) {
    const clean = String(code || '').trim().toUpperCase();
    if (!clean) return { ok: false, error: '请输入有效城市战码（如 MC-XXXXXX 或 AI-PORT01）' };
    // 先查内置 AI 电脑城邦战码
    const aiCity = getAiRivalCities().find((c) => c.cityId.toUpperCase() === clean);
    if (aiCity) return { ok: true, online: false, city: aiCity };

    const res = await this._request(`/cities/${encodeURIComponent(clean)}`, { method: 'GET' });
    if (res.ok && res.data && res.data.city) {
      return { ok: true, online: true, city: res.data.city };
    }
    return { ok: false, online: this.online, error: res.data?.error || res.error || '未找到该城市战码' };
  }

  async submitBattle({
    attackerCityId,
    playerToken,
    defenderCityId,
    attackerArmy,
    attackerHappiness,
    hasOrbitalRelay,
    hasCooldownRelay,
    seed,
    commandLog,
    friendly = false,
    revengeOf = null,
    localResult = null,
  }) {
    const defId = String(defenderCityId || '');
    if (defId.startsWith('AI-') || defId.startsWith('NPC-')) {
      return { ok: true, online: false, verified: false, result: localResult };
    }
    const res = await this._request('/battles/submit', {
      method: 'POST',
      body: {
        attackerCityId,
        token: playerToken,
        defenderCityId,
        attackerArmy,
        attackerHappiness,
        hasOrbitalRelay: !!hasOrbitalRelay,
        hasCooldownRelay: !!hasCooldownRelay,
        seed,
        commandLog,
        friendly,
        revengeOf,
      },
    });
    if (res.ok && res.data && res.data.result) {
      return { ok: true, online: true, verified: true, battleId: res.data.battleId, result: res.data.result };
    }
    return { ok: true, online: false, verified: false, result: localResult, error: res.error };
  }

  async fetchInbox(cityId) {
    const res = await this._request(`/battles/inbox?cityId=${encodeURIComponent(cityId || '')}`, { method: 'GET' });
    if (res.ok && res.data && Array.isArray(res.data.battles)) {
      return { ok: true, online: true, battles: res.data.battles };
    }
    return { ok: true, online: false, battles: [] };
  }

  async fetchLeaderboard(localCity = null) {
    const res = await this._request('/leaderboard', { method: 'GET' });
    if (res.ok && res.data && Array.isArray(res.data.leaders) && res.data.leaders.length > 0) {
      return { ok: true, online: true, leaders: res.data.leaders };
    }
    const fallback = getAiRivalCities().map((c) => ({
      cityId: c.cityId,
      cityName: c.cityName,
      banner: c.banner,
      elo: c.elo,
      power: c.power,
      league: c.league,
      mayorTier: c.mayorTier,
      isNpc: true,
    }));
    if (localCity) {
      fallback.push({
        cityId: localCity.cityId,
        cityName: localCity.cityName,
        banner: localCity.banner || '🏙',
        elo: localCity.elo || 1000,
        power: localCity.power || 200,
        league: getCityLeague(localCity.elo || 1000).id,
        mayorTier: localCity.mayorTier || 1,
        isSelf: true,
      });
    }
    fallback.sort((a, b) => b.elo - a.elo || b.power - a.power);
    return { ok: true, online: false, leaders: fallback };
  }
}
