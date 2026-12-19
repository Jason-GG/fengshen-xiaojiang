// 《斩光 · SLASH DRIFT》极光星穹 Canvas 2D 渲染器（全场景极简高质 UX：主页、战斗、时停瞄准、首领战、肉鸽三选一、图鉴与结算）
import {
  LOGICAL_W,
  PALETTE,
  BLADE_STYLES,
  BLADE_MAP,
  ENEMY_TYPES,
  RELICS,
  RELIC_MAP,
  TAG_META,
  RARITY_META,
} from './config.js';

const FONT = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif';

function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawPolygon(ctx, cx, cy, r, sides, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = rot + (i * Math.PI * 2) / sides;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

// 原子分词换行：绝不拆断（65%→115%）、+35%、0.24 等数字/括号/符号组合，也不让标点落到行首
const ATOM_RE = /[（【「《]?[+-]?\d+(?:\.\d+)?%?(?:→\d+(?:\.\d+)?%?)?[）】」》]?|[（【「《].|[A-Za-z0-9._-]+|./g;
const NO_LINE_START = new Set(['，', '。', '！', '？', '、', '）', '】', '》', '；', '：', '·', '%']);

function wrapTextLines(ctx, text, maxW, maxLines = 2) {
  const tokens = String(text).match(ATOM_RE) || [];
  const lines = [];
  let line = '';
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    const test = line + tok;
    if (ctx.measureText(test).width > maxW && line) {
      if (NO_LINE_START.has(tok) && lines.length < maxLines - 1) {
        lines.push(test);
        line = '';
      } else {
        lines.push(line);
        line = tok.trimStart();
      }
      if (lines.length >= maxLines) break;
    } else {
      line = test;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}

function drawTextLines(ctx, text, x, y, maxW, lineH, maxLines = 2, align = 'left') {
  ctx.save();
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  const lines = wrapTextLines(ctx, text, maxW, maxLines);
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], x, y + i * lineH);
  }
  ctx.restore();
  return lines.length;
}

export class Renderer {
  constructor() {
    this.buttons = [];
    this.homeTime = 0;
    this.bossDisplayHp = 1;
  }

  addButton(x, y, w, h, label, onClick, disabled = false) {
    this.buttons.push({ x, y, w, h, label, onClick, disabled });
  }

  // 差异化矢量微图标（让 18 项圣遗物与流派均具备高辨识度）
  drawRelicGlyph(ctx, relicId, fallbackTag, cx, cy, r, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (relicId === 'wall_ricochet') {
      ctx.beginPath();
      ctx.moveTo(-r * 0.78, r * 0.55);
      ctx.lineTo(r * 0.55, -r * 0.15);
      ctx.lineTo(-r * 0.52, -r * 0.72);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(r * 0.68, -r * 0.72);
      ctx.lineTo(r * 0.68, r * 0.72);
      ctx.stroke();
      drawPolygon(ctx, r * 0.55, -r * 0.15, 3.2, 4, Math.PI / 4);
      ctx.fill();
    } else if (relicId === 'echo_phantom') {
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.moveTo(-r * 0.8, r * 0.35);
      ctx.lineTo(r * 0.35, -r * 0.8);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-r * 0.35, r * 0.8);
      ctx.lineTo(r * 0.8, -r * 0.35);
      ctx.stroke();
    } else if (relicId === 'blade_orbit') {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.58, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / 3;
        drawPolygon(ctx, Math.cos(a) * r * 0.75, Math.sin(a) * r * 0.75, 4.2, 3, a);
        ctx.fill();
      }
    } else if (relicId === 'singularity_pull') {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0.2, Math.PI * 1.45);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.48, Math.PI * 0.8, Math.PI * 2.1);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (relicId === 'cross_slash') {
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-r * 0.75, -r * 0.75);
      ctx.lineTo(r * 0.75, r * 0.75);
      ctx.moveTo(r * 0.75, -r * 0.75);
      ctx.lineTo(-r * 0.75, r * 0.75);
      ctx.stroke();
    } else if (relicId === 'frost_nova') {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.74, 0, Math.PI * 2);
      ctx.stroke();
      drawPolygon(ctx, 0, 0, r * 0.42, 6, 0);
      ctx.fill();
    } else if (relicId === 'shatter_ice') {
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.88);
        ctx.lineTo(0, r * 0.88);
        ctx.stroke();
        ctx.restore();
      }
      drawPolygon(ctx, 0, 0, r * 0.34, 4, Math.PI / 4);
      ctx.fill();
    } else if (relicId === 'parry_supernova') {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48);
        ctx.lineTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9);
        ctx.stroke();
      }
    } else if (relicId === 'phase_aegis' || relicId === 'shield_breaker') {
      drawPolygon(ctx, 0, 0, r * 0.8, 6, Math.PI / 6);
      ctx.stroke();
      if (relicId === 'shield_breaker') {
        ctx.beginPath();
        ctx.moveTo(-r * 0.75, r * 0.75);
        ctx.lineTo(r * 0.75, -r * 0.75);
        ctx.stroke();
      } else {
        drawPolygon(ctx, 0, 0, r * 0.38, 6, Math.PI / 6);
        ctx.fill();
      }
    } else if (relicId === 'vampire_edge') {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.86);
      ctx.quadraticCurveTo(r * 0.74, r * 0.1, 0, r * 0.86);
      ctx.quadraticCurveTo(-r * 0.74, r * 0.1, 0, -r * 0.86);
      ctx.fill();
    } else if (relicId === 'meteor_slam') {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? r * 0.9 : r * 0.36;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
    } else if (relicId === 'overcharge_core' || relicId === 'fever_surge') {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, -Math.PI * 0.8, Math.PI * 0.45);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.restore();
      this.drawGlyph(ctx, fallbackTag, cx, cy, r, color);
      return;
    }
    ctx.restore();
  }

  drawGlyph(ctx, kind, cx, cy, r, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (kind === 'blade') {
      ctx.rotate(-Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(-r * 0.9, 0);
      ctx.lineTo(r * 0.95, 0);
      ctx.lineTo(r * 0.35, -r * 0.38);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, -r * 0.42);
      ctx.lineTo(-r * 0.55, r * 0.42);
      ctx.stroke();
    } else if (kind === 'storm') {
      ctx.beginPath();
      ctx.moveTo(r * 0.25, -r * 0.95);
      ctx.lineTo(-r * 0.45, r * 0.08);
      ctx.lineTo(r * 0.08, r * 0.08);
      ctx.lineTo(-r * 0.25, r * 0.95);
      ctx.lineTo(r * 0.52, -r * 0.12);
      ctx.lineTo(-r * 0.02, -r * 0.12);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 'frost') {
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.9);
        ctx.lineTo(0, r * 0.9);
        ctx.stroke();
        ctx.restore();
      }
      drawPolygon(ctx, 0, 0, r * 0.34, 6, 0);
      ctx.fill();
    } else if (kind === 'blaze') {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.95);
      ctx.quadraticCurveTo(r * 0.78, -r * 0.1, r * 0.55, r * 0.58);
      ctx.quadraticCurveTo(0, r * 1.0, -r * 0.55, r * 0.58);
      ctx.quadraticCurveTo(-r * 0.78, -r * 0.1, 0, -r * 0.95);
      ctx.fill();
      ctx.fillStyle = '#060913';
      ctx.beginPath();
      ctx.arc(0, r * 0.25, r * 0.24, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'chrono') {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.48);
      ctx.lineTo(0, 0);
      ctx.lineTo(r * 0.42, r * 0.24);
      ctx.stroke();
    } else if (kind === 'heart') {
      ctx.beginPath();
      ctx.moveTo(0, r * 0.85);
      ctx.lineTo(r * 0.78, 0);
      ctx.lineTo(0, -r * 0.85);
      ctx.lineTo(-r * 0.78, 0);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 'pause') {
      ctx.fillRect(-r * 0.48, -r * 0.6, r * 0.32, r * 1.2);
      ctx.fillRect(r * 0.16, -r * 0.6, r * 0.32, r * 1.2);
    } else if (kind === 'soundOn' || kind === 'soundOff') {
      ctx.beginPath();
      ctx.moveTo(-r * 0.65, -r * 0.25);
      ctx.lineTo(-r * 0.22, -r * 0.25);
      ctx.lineTo(r * 0.2, -r * 0.62);
      ctx.lineTo(r * 0.2, r * 0.62);
      ctx.lineTo(-r * 0.22, r * 0.25);
      ctx.lineTo(-r * 0.65, r * 0.25);
      ctx.closePath();
      ctx.fill();
      if (kind === 'soundOn') {
        ctx.beginPath();
        ctx.arc(r * 0.22, 0, r * 0.42, -0.7, 0.7);
        ctx.stroke();
      } else {
        ctx.strokeStyle = PALETTE.coral;
        ctx.beginPath();
        ctx.moveTo(r * 0.36, -r * 0.35);
        ctx.lineTo(r * 0.82, r * 0.35);
        ctx.moveTo(r * 0.82, -r * 0.35);
        ctx.lineTo(r * 0.36, r * 0.35);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  render(ctx, game, H) {
    this.buttons = [];
    this.homeTime += 0.016;

    // 1. 深邃极光夜空底色
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#070C1A');
    bg.addColorStop(0.5, '#091124');
    bg.addColorStop(1, '#050811');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, LOGICAL_W, H);

    const auraColor =
      game.screen === 'playing' && game.engine
        ? game.engine.overdrive
          ? 'rgba(251, 191, 36, 0.14)'
          : game.engine.aim.active
            ? 'rgba(56, 189, 248, 0.16)'
            : 'rgba(56, 189, 248, 0.08)'
        : 'rgba(56, 189, 248, 0.12)';
    const glow = ctx.createRadialGradient(LOGICAL_W * 0.5, 110, 10, LOGICAL_W * 0.5, 140, 320);
    glow.addColorStop(0, auraColor);
    glow.addColorStop(1, 'rgba(6, 9, 19, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, LOGICAL_W, H);

    const hasModal = Boolean(
      game.overlay ||
        (game.engine &&
          (game.engine.state === 'drafting' || game.engine.state === 'gameover' || game.engine.state === 'victory'))
    );

    if (game.screen === 'home') {
      game.vfx.drawStars(ctx);
      this._renderHome(ctx, game, H);
    } else if (game.engine) {
      this._renderArenaScene(ctx, game, H, hasModal);
      if (game.overlay === 'pause') {
        this._renderPauseOverlay(ctx, game, H);
      } else if (game.engine.state === 'drafting') {
        this._renderDraftOverlay(ctx, game, H);
      } else if (game.engine.state === 'gameover' || game.engine.state === 'victory') {
        this._renderSummaryOverlay(ctx, game, H);
      }
    }

    if (game.overlay === 'codex') {
      this._renderCodexOverlay(ctx, game, H);
    }

    if (game.vfx.flashAlpha > 0.005) {
      ctx.save();
      ctx.globalAlpha = game.vfx.flashAlpha;
      ctx.fillStyle = game.vfx.flashColor;
      ctx.fillRect(0, 0, LOGICAL_W, H);
      ctx.restore();
    }
  }

  // ================= 首页主界面（垂直韵律均衡 · 零冗余弹窗） =================

  _renderHome(ctx, game, H) {
    const t = this.homeTime;
    const selectedBlade = BLADE_MAP[game.save.selectedBlade] || BLADE_STYLES[0];
    const cx = LOGICAL_W / 2;

    game.vfx.grid.draw(ctx, selectedBlade.color);

    // 顶部极简功能胶囊
    this._drawPillButton(ctx, 24, 24, 112, 38, '图鉴 CODEX', PALETTE.textMain, 'rgba(15, 23, 42, 0.78)', () => {
      game.openCodex();
    });
    const sndLabel = game.save.soundOn ? '音效 开' : '音效 关';
    this._drawPillButton(ctx, LOGICAL_W - 122, 24, 98, 38, sndLabel, game.save.soundOn ? PALETTE.cyan : PALETTE.textMuted, 'rgba(15, 23, 42, 0.78)', () => {
      game.toggleSound();
    });

    // 居中动态徽章（环轨与标语完全不交叠）
    const emblemY = Math.max(152, H * 0.215);
    ctx.save();
    ctx.translate(cx, emblemY);

    ctx.strokeStyle = selectedBlade.color;
    ctx.globalAlpha = 0.24;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 82, t * 0.45, t * 0.45 + Math.PI * 1.45);
    ctx.stroke();

    ctx.strokeStyle = PALETTE.gold;
    ctx.globalAlpha = 0.16;
    ctx.beginPath();
    ctx.arc(0, 0, 96, -t * 0.3, -t * 0.3 + Math.PI * 1.15);
    ctx.stroke();

    const orbG = ctx.createRadialGradient(0, 0, 4, 0, 0, 82);
    orbG.addColorStop(0, selectedBlade.color + '44');
    orbG.addColorStop(1, 'rgba(6, 9, 19, 0)');
    ctx.globalAlpha = 1;
    ctx.fillStyle = orbG;
    ctx.beginPath();
    ctx.arc(0, 0, 82, 0, Math.PI * 2);
    ctx.fill();

    // 对角切光刀芒
    ctx.save();
    ctx.rotate(-Math.PI / 5);
    const slashG = ctx.createLinearGradient(-118, 0, 118, 0);
    slashG.addColorStop(0, 'rgba(255,255,255,0)');
    slashG.addColorStop(0.5, selectedBlade.color);
    slashG.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = slashG;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-118, 0);
    ctx.lineTo(118, 0);
    ctx.stroke();
    ctx.restore();

    // 环绕演示剑灵（轨道半径 82px，始终在标语上方）
    const sx = Math.cos(t * 1.65) * 82;
    const sy = Math.sin(t * 1.65) * 82;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(t * 1.65 + Math.PI / 2);
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(9.5, 0);
    ctx.lineTo(-5.5, -5);
    ctx.lineTo(-2.5, 0);
    ctx.lineTo(-5.5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();

    // 标题排版
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 54px ${FONT}`;
    ctx.fillStyle = PALETTE.ivory;
    ctx.shadowColor = selectedBlade.color;
    ctx.shadowBlur = 22;
    ctx.fillText('斩 光', cx, emblemY - 8);
    ctx.shadowBlur = 0;

    ctx.font = `700 13px ${FONT}`;
    ctx.fillStyle = selectedBlade.accent;
    ctx.fillText('S L A S H   D R I F T', cx, emblemY + 32);

    ctx.font = `600 14px ${FONT}`;
    ctx.fillStyle = '#CBD5E1';
    ctx.fillText('按住时停瞄准 · 松手一闪断空', cx, emblemY + 114);
    ctx.restore();

    // 三流派剑灵选择器
    const selY = Math.max(emblemY + 164, H * 0.435);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `600 12px ${FONT}`;
    ctx.fillStyle = PALETTE.textMuted;
    ctx.fillText('选择剑灵流派 · SELECT BLADE', cx, selY - 18);
    ctx.restore();

    const cardW = 132;
    const cardH = 112;
    const gap = 14;
    const startX = cx - (cardW * 3 + gap * 2) / 2;

    BLADE_STYLES.forEach((b, idx) => {
      const bx = startX + idx * (cardW + gap);
      const active = b.id === selectedBlade.id;
      ctx.save();
      roundRectPath(ctx, bx, selY, cardW, cardH, 16);
      ctx.fillStyle = active ? 'rgba(20, 34, 62, 0.96)' : 'rgba(11, 18, 34, 0.74)';
      ctx.fill();
      ctx.lineWidth = active ? 2 : 1;
      ctx.strokeStyle = active ? b.color : 'rgba(148, 163, 184, 0.22)';
      ctx.stroke();

      if (active) {
        const g = ctx.createLinearGradient(bx, selY, bx, selY + cardH);
        g.addColorStop(0, b.color + '2A');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fill();
      }

      this.drawGlyph(ctx, 'blade', bx + cardW / 2, selY + 32, 16, b.color);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `800 17px ${FONT}`;
      ctx.fillStyle = active ? PALETTE.ivory : PALETTE.textMain;
      ctx.fillText(b.name, bx + cardW / 2, selY + 64);

      ctx.font = `700 10px ${FONT}`;
      ctx.fillStyle = b.color;
      ctx.fillText(b.en, bx + cardW / 2, selY + 84);

      ctx.font = `500 10.5px ${FONT}`;
      ctx.fillStyle = PALETTE.textMuted;
      ctx.fillText(`充能${b.maxCharges} · 晶心${b.maxHp}`, bx + cardW / 2, selY + 100);
      ctx.restore();

      this.addButton(bx, selY, cardW, cardH, `流派:${b.name}`, () => {
        game.selectBlade(b.id);
      });
    });

    // 当前剑灵简短特性条
    const infoY = selY + cardH + 14;
    ctx.save();
    roundRectPath(ctx, 28, infoY, LOGICAL_W - 56, 48, 12);
    ctx.fillStyle = 'rgba(13, 22, 42, 0.84)';
    ctx.fill();
    ctx.strokeStyle = selectedBlade.color + '44';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 13px ${FONT}`;
    ctx.fillStyle = selectedBlade.accent;
    ctx.fillText(selectedBlade.title, cx, infoY + 16);
    ctx.font = `500 12px ${FONT}`;
    ctx.fillStyle = PALETTE.textMain;
    ctx.fillText(selectedBlade.desc, cx, infoY + 35);
    ctx.restore();

    // 主 CTA 按钮：开始斩光
    const ctaY = infoY + 68;
    const ctaW = 324;
    const ctaH = 60;
    const ctaX = cx - ctaW / 2;
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.4);

    ctx.save();
    roundRectPath(ctx, ctaX, ctaY, ctaW, ctaH, 18);
    ctx.shadowColor = selectedBlade.color;
    ctx.shadowBlur = 18 + pulse * 10;
    const ctaG = ctx.createLinearGradient(ctaX, ctaY, ctaX + ctaW, ctaY + ctaH);
    ctaG.addColorStop(0, selectedBlade.color);
    ctaG.addColorStop(1, selectedBlade.id === 'crimson' ? '#F59E0B' : selectedBlade.id === 'prism' ? '#38BDF8' : '#818CF8');
    ctx.fillStyle = ctaG;
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 22px ${FONT}`;
    ctx.fillStyle = '#060913';
    ctx.fillText('开始斩光  PLAY', cx, ctaY + ctaH / 2 + 1);
    ctx.restore();

    this.addButton(ctaX, ctaY, ctaW, ctaH, '开始斩光', () => {
      game.startRun();
    });

    // 底部战绩数据胶囊
    const statsY = H - 80;

    // 宽裕竖屏空间展示三步极简心流指引卡（消除底部大块留白，强化上手直觉）
    const guideGap = statsY - (ctaY + ctaH);
    if (guideGap >= 92) {
      const gy = ctaY + ctaH + Math.round((guideGap - 54) / 2);
      const tips = [
        { k: '01 时停瞄准', v: '按住减速锁定连斩', c: PALETTE.cyan },
        { k: '02 击杀续能', v: '斩杀即返瞬闪充能', c: PALETTE.gold },
        { k: '03 斩光弹反', v: '切碎敌弹 3× 反杀', c: PALETTE.coral },
      ];
      const tw = 134;
      const tgap = 11;
      const tx0 = cx - (tw * 3 + tgap * 2) / 2;
      ctx.save();
      tips.forEach((tp, i) => {
        const tx = tx0 + i * (tw + tgap);
        roundRectPath(ctx, tx, gy, tw, 54, 12);
        ctx.fillStyle = 'rgba(11, 18, 34, 0.72)';
        ctx.fill();
        ctx.strokeStyle = tp.c + '33';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `800 11.5px ${FONT}`;
        ctx.fillStyle = tp.c;
        ctx.fillText(tp.k, tx + tw / 2, gy + 19);
        ctx.font = `500 10.5px ${FONT}`;
        ctx.fillStyle = '#CBD5E1';
        ctx.fillText(tp.v, tx + tw / 2, gy + 38);
      });
      ctx.restore();
    }

    ctx.save();
    roundRectPath(ctx, 28, statsY, LOGICAL_W - 56, 56, 14);
    ctx.fillStyle = 'rgba(11, 18, 34, 0.82)';
    ctx.fill();
    ctx.strokeStyle = PALETTE.borderSubtle;
    ctx.lineWidth = 1;
    ctx.stroke();

    const cols = [
      { label: '最高得分', val: game.save.bestScore.toLocaleString(), color: PALETTE.gold },
      { label: '最高波次', val: `W${String(game.save.bestWave).padStart(2, '0')}`, color: PALETTE.cyan },
      { label: '最高连斩', val: `×${game.save.bestCombo}`, color: PALETTE.coral },
    ];
    const colW = (LOGICAL_W - 56) / 3;
    cols.forEach((item, i) => {
      const ix = 28 + colW * (i + 0.5);
      if (i > 0) {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
        ctx.beginPath();
        ctx.moveTo(28 + colW * i, statsY + 12);
        ctx.lineTo(28 + colW * i, statsY + 44);
        ctx.stroke();
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `800 17px ${FONT}`;
      ctx.fillStyle = item.color;
      ctx.fillText(item.val, ix, statsY + 21);
      ctx.font = `500 11px ${FONT}`;
      ctx.fillStyle = PALETTE.textMuted;
      ctx.fillText(item.label, ix, statsY + 41);
    });
    ctx.restore();
  }

  // ================= 战斗竞技场与 HUD 渲染 =================

  _renderArenaScene(ctx, game, H, hasModal = false) {
    const e = game.engine;
    const a = e.arena;
    const vfx = game.vfx;

    ctx.save();
    ctx.translate(vfx.shakeX, vfx.shakeY);

    ctx.save();
    roundRectPath(ctx, a.x, a.y, a.w, a.h, 18);
    ctx.fillStyle = 'rgba(8, 13, 27, 0.8)';
    ctx.fill();
    ctx.clip();

    // 星尘裁切在竞技场内部，杜绝外框留白溢星
    vfx.drawStars(ctx);

    const gridColor = e.overdrive ? PALETTE.gold : e.aim.active ? PALETTE.cyan : e.blade.color;
    vfx.grid.draw(ctx, gridColor);

    if (e.aim.active && e.player.charges >= 1) {
      const vig = ctx.createRadialGradient(e.player.x, e.player.y, 40, e.player.x, e.player.y, 380);
      vig.addColorStop(0, 'rgba(56, 189, 248, 0.04)');
      vig.addColorStop(1, 'rgba(6, 16, 36, 0.56)');
      ctx.fillStyle = vig;
      ctx.fillRect(a.x, a.y, a.w, a.h);
    }

    this._drawHazards(ctx, e);

    for (const s of e.spawns) {
      const p = 1 - s.timer / s.maxTimer;
      const col = s.isBoss ? s.bossSpec.color : (ENEMY_TYPES[s.type]?.color || PALETTE.coral);
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = s.isBoss ? 3 : 2;
      ctx.globalAlpha = 0.25 + p * 0.7;
      ctx.beginPath();
      ctx.arc(s.x, s.y, (s.isBoss ? 48 : 24) * (1.5 - p * 0.65), 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(s.x, s.y, (s.isBoss ? 18 : 8) * p, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.globalAlpha = p * 0.4;
      ctx.fill();
      ctx.restore();
    }

    this._drawAnchorTethers(ctx, e);
    this._drawLasers(ctx, e);

    for (const o of e.orbs) {
      ctx.save();
      ctx.fillStyle = o.color;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(o.x, o.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (e.aim.active && e.aim.valid && e.aim.segments.length > 0 && !hasModal) {
      this._drawAimPreview(ctx, e);
    }

    for (const enemy of e.enemies) {
      this._drawEnemy(ctx, enemy, e);
    }

    this._drawBullets(ctx, e);
    this._drawPlayer(ctx, e);
    vfx.drawEffects(ctx);

    // 仅在无弹窗层时展示场内首领血条、横幅与手势提示（彻底避免透底重影）
    if (!hasModal) {
      const boss = e.enemies.find((en) => en.isBoss);
      if (boss) {
        this._drawBossBar(ctx, boss, a);
      }

      if (!e.save.guideSeen && e.dashes === 0 && e.wave === 1 && !e.aim.active) {
        this._drawOnboardingHint(ctx, e);
      }

      if (e.waveBannerTimer > 0) {
        this._drawWaveBanner(ctx, e, a);
      }

      if (vfx.banners.length > 0) {
        const b = vfx.banners[vfx.banners.length - 1];
        const p = Math.min(1, b.life / 0.35);
        ctx.save();
        ctx.globalAlpha = p;
        const by = a.y + (boss ? 62 : 20);
        roundRectPath(ctx, LOGICAL_W / 2 - 135, by, 270, 32, 16);
        ctx.fillStyle = 'rgba(10, 17, 34, 0.92)';
        ctx.fill();
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `800 13px ${FONT}`;
        ctx.fillStyle = b.color;
        ctx.fillText(b.text, LOGICAL_W / 2, by + 16);
        ctx.restore();
      }
    }

    ctx.restore(); // end arena clip

    // 竞技场发光边框
    ctx.save();
    roundRectPath(ctx, a.x, a.y, a.w, a.h, 18);
    ctx.strokeStyle = e.overdrive
      ? 'rgba(251, 191, 36, 0.55)'
      : e.aim.active
        ? 'rgba(56, 189, 248, 0.65)'
        : 'rgba(148, 163, 184, 0.24)';
    ctx.lineWidth = e.aim.active ? 2 : 1.3;
    ctx.stroke();
    ctx.restore();

    ctx.restore(); // end camera shake

    this._drawTopHUD(ctx, game, e);
  }

  _drawHazards(ctx, e) {
    for (const h of e.hazards) {
      if (h.kind === 'blaze_wake') {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.globalAlpha = Math.min(0.65, h.timer * 0.45);
        ctx.strokeStyle = '#F97316';
        ctx.lineWidth = 16;
        ctx.beginPath();
        ctx.moveTo(h.x1, h.y1);
        ctx.lineTo(h.x2, h.y2);
        ctx.stroke();
        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.restore();
      } else if (h.kind === 'bomber_blast') {
        const p = 1 - h.timer / h.maxTimer;
        ctx.save();
        ctx.strokeStyle = '#F43F5E';
        ctx.lineWidth = 2.5;
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(244, 63, 94, 0.18)';
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius * p, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (h.kind === 'singularity') {
        const p = h.timer / h.maxTimer;
        ctx.save();
        const g = ctx.createRadialGradient(h.x, h.y, 4, h.x, h.y, h.radius * 0.75);
        g.addColorStop(0, 'rgba(167, 139, 250, 0.45)');
        g.addColorStop(1, 'rgba(167, 139, 250, 0)');
        ctx.fillStyle = g;
        ctx.globalAlpha = p;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius * 0.75, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#A78BFA';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius * (0.25 + p * 0.55), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  _drawAnchorTethers(ctx, e) {
    const anchors = e.enemies.filter((en) => en.type === 'anchor' && en.frozen <= 0 && en.stunned <= 0);
    if (!anchors.length) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(129, 140, 248, 0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    for (const a of anchors) {
      for (const other of e.enemies) {
        if (other === a || other.isBoss) continue;
        if (Math.hypot(other.x - a.x, other.y - a.y) <= 175) {
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(other.x, other.y);
          ctx.stroke();
        }
      }
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  _drawLasers(ctx, e) {
    for (const l of e.lasers) {
      const ex = l.x + Math.cos(l.angle) * l.length;
      const ey = l.y + Math.sin(l.angle) * l.length;
      ctx.save();
      if (l.charge > 0) {
        const grad = ctx.createLinearGradient(l.x, l.y, ex, ey);
        grad.addColorStop(0, l.color);
        grad.addColorStop(0.8, l.color);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.strokeStyle = grad;
        ctx.globalAlpha = 0.4 + (1 - Math.min(1, l.charge)) * 0.55;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([9, 6]);
        ctx.beginPath();
        ctx.moveTo(l.x, l.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.lineCap = 'round';
        ctx.strokeStyle = l.color;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 18;
        ctx.beginPath();
        ctx.moveTo(l.x, l.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 5;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  _drawAimPreview(ctx, e) {
    const segs = e.aim.segments;
    const hitCount = e.aim.previewEnemyIds.length;
    const parryCount = e.aim.previewBulletIds.length;
    const col = hitCount >= 2 || parryCount > 0 ? PALETTE.gold : e.blade.color;

    ctx.save();
    ctx.lineCap = 'round';

    // 刀幅半透明预测光带
    ctx.strokeStyle = col;
    ctx.globalAlpha = 0.16;
    ctx.lineWidth = e.getSlashWidth() * 1.1;
    ctx.beginPath();
    segs.forEach((s, i) => {
      if (i === 0) ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
    });
    ctx.stroke();

    // 清晰激光瞄准中轴
    ctx.globalAlpha = 0.92;
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([10, 7]);
    ctx.beginPath();
    segs.forEach((s, i) => {
      if (i === 0) ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
    });
    ctx.stroke();
    ctx.setLineDash([]);

    // 墙壁折光反弹节点钻石光斑
    for (let i = 0; i < segs.length - 1; i++) {
      const s = segs[i];
      ctx.fillStyle = '#F8FAFC';
      ctx.strokeStyle = PALETTE.violet;
      ctx.lineWidth = 2;
      drawPolygon(ctx, s.x2, s.y2, 7, 4, Math.PI / 4);
      ctx.fill();
      ctx.stroke();
    }

    // 落点虚影预览圈
    const endX = e.aim.endX;
    const endY = e.aim.endY;
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(endX, endY, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.22;
    ctx.fill();

    // 居中旋转四角准星框（精准贴合敌机中心）
    const blockedSet = new Set(e.aim.previewShieldBlocks);
    for (const id of e.aim.previewEnemyIds) {
      const target = e.enemies.find((en) => en.id === id);
      if (!target) continue;
      const isBlocked = blockedSet.has(id);
      const rc = isBlocked ? PALETTE.amber : PALETTE.gold;
      const r = target.radius + 9;
      ctx.save();
      ctx.translate(target.x, target.y);
      ctx.rotate(this.homeTime * 2.2);
      ctx.strokeStyle = rc;
      ctx.lineWidth = 2.4;
      ctx.globalAlpha = 0.95;
      for (let q = 0; q < 4; q++) {
        const a0 = q * (Math.PI / 2) - 0.34;
        const a1 = q * (Math.PI / 2) + 0.34;
        ctx.beginPath();
        ctx.arc(0, 0, r, a0, a1);
        ctx.stroke();
      }
      ctx.restore();
    }

    for (const id of e.aim.previewBulletIds) {
      const b = e.bullets.find((bu) => bu.id === id);
      if (!b) continue;
      ctx.save();
      ctx.strokeStyle = PALETTE.cyan;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius + 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 自适应宽度 + 严格场内防裁切锁定标签
    if (hitCount > 0 || parryCount > 0) {
      const parts = [];
      if (hitCount > 0) parts.push(`×${hitCount} 锁定`);
      if (parryCount > 0) parts.push(`弹反 ×${parryCount}`);
      const badgeText = parts.join(' · ');

      ctx.globalAlpha = 1;
      ctx.font = `800 12px ${FONT}`;
      const bw = Math.max(76, Math.ceil(ctx.measureText(badgeText).width + 26));
      const bh = 26;
      const bx = Math.max(e.arena.x + bw / 2 + 10, Math.min(e.arena.x + e.arena.w - bw / 2 - 10, endX));
      const by = Math.max(e.arena.y + 56, endY - 42);

      roundRectPath(ctx, bx - bw / 2, by - bh / 2, bw, bh, 13);
      ctx.fillStyle = 'rgba(8, 14, 30, 0.94)';
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = col;
      ctx.fillText(badgeText, bx, by + 0.5);
    }

    ctx.restore();
  }

  _drawEnemy(ctx, en) {
    ctx.save();
    ctx.translate(en.x, en.y);

    if (en.type === 'lancer' && en.aiState === 'windup') {
      ctx.save();
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2.4;
      ctx.globalAlpha = 0.78;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(en.targetAngle) * 230, Math.sin(en.targetAngle) * 230);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    if (en.frozen > 0) {
      ctx.strokeStyle = PALETTE.ice;
      ctx.lineWidth = 2.4;
      drawPolygon(ctx, 0, 0, en.radius + 5, 6, en.spin * 0.3);
      ctx.stroke();
    } else if (en.stunned > 0) {
      ctx.strokeStyle = PALETTE.indigo;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, en.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const col = en.flash > 0 ? '#FFFFFF' : en.frozen > 0 ? PALETTE.ice : en.color;

    if (en.isBoss) {
      this._drawBossBody(ctx, en, col);
    } else if (en.shape === 'diamond') {
      ctx.rotate(en.angle);
      ctx.fillStyle = '#0D152B';
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(en.radius * 1.15, 0);
      ctx.lineTo(0, en.radius * 0.78);
      ctx.lineTo(-en.radius * 0.95, 0);
      ctx.lineTo(0, -en.radius * 0.78);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(2, 0, 4.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (en.shape === 'triangle') {
      ctx.rotate(en.angle);
      ctx.fillStyle = '#0D152B';
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.2;
      drawPolygon(ctx, 0, 0, en.radius, 3, 0);
      ctx.fill();
      ctx.stroke();
    } else if (en.shape === 'spear') {
      ctx.rotate(en.angle);
      ctx.fillStyle = '#18130B';
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(en.radius * 1.4, 0);
      ctx.lineTo(-en.radius * 0.85, en.radius * 0.75);
      ctx.lineTo(-en.radius * 0.35, 0);
      ctx.lineTo(-en.radius * 0.85, -en.radius * 0.75);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = en.aiState === 'windup' ? '#FFFFFF' : col;
      ctx.beginPath();
      ctx.arc(4, 0, 3.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (en.shape === 'hex') {
      ctx.rotate(en.spin * 0.6);
      ctx.fillStyle = '#170E24';
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.6;
      drawPolygon(ctx, 0, 0, en.radius, 6, 0);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (en.shape === 'octagon') {
      ctx.fillStyle = '#1B160C';
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.5;
      drawPolygon(ctx, 0, 0, en.radius * 0.92, 8, en.spin * 0.2);
      ctx.fill();
      ctx.stroke();
      if (!en.shieldBroken) {
        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, en.radius + 5, en.angle - 1.05, en.angle + 1.05);
        ctx.stroke();
      }
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (en.shape === 'star') {
      const pulse = 1 + 0.1 * Math.sin(this.homeTime * 9 + en.id);
      ctx.scale(pulse, pulse);
      ctx.rotate(en.spin);
      ctx.fillStyle = '#240B14';
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        const r = i % 2 === 0 ? en.radius * 1.1 : en.radius * 0.58;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (en.shape === 'nested') {
      ctx.rotate(en.spin * 0.5);
      ctx.fillStyle = '#091E1A';
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.4;
      drawPolygon(ctx, 0, 0, en.radius, 3, 0);
      ctx.fill();
      ctx.stroke();
      drawPolygon(ctx, 0, 0, en.radius * 0.72, 3, Math.PI);
      ctx.stroke();
    } else if (en.shape === 'obelisk') {
      ctx.rotate(en.spin * 0.4);
      ctx.fillStyle = '#150F2B';
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.5;
      drawPolygon(ctx, 0, 0, en.radius, 4, 0);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, en.radius * 0.5, 0, Math.PI * 2);
      ctx.stroke();
    } else if (en.shape === 'ring') {
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, en.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#0F112B';
      ctx.fill();
      ctx.fillStyle = '#C7D2FE';
      ctx.beginPath();
      ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    if (!en.isBoss && en.hp < en.maxHp) {
      const bw = Math.max(24, en.radius * 1.8);
      const bx = en.x - bw / 2;
      const by = en.y + en.radius + 7;
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(bx, by, bw, 4);
      ctx.fillStyle = en.color;
      ctx.fillRect(bx, by, bw * Math.max(0, en.hp / en.maxHp), 4);
      ctx.restore();
    }
  }

  _drawBossBody(ctx, boss, col) {
    const r = boss.radius;
    const g = ctx.createRadialGradient(0, 0, 6, 0, 0, r * 1.75);
    g.addColorStop(0, boss.color + '44');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.75, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.rotate(boss.petalAngle * 0.5);
    ctx.fillStyle = '#0B1022';
    ctx.strokeStyle = col;
    ctx.lineWidth = 3.2;
    drawPolygon(ctx, 0, 0, r, boss.type === 'void_weaver' ? 6 : 8, 0);
    ctx.fill();
    ctx.stroke();

    ctx.rotate(-boss.petalAngle * 1.1);
    ctx.strokeStyle = boss.accent || PALETTE.cyan;
    ctx.lineWidth = 2.2;
    drawPolygon(ctx, 0, 0, r * 0.62, 4, 0);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = boss.staggerTimer > 0 ? '#FFFFFF' : boss.phase === 2 ? '#FB7185' : col;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
    ctx.fill();

    if (boss.type === 'solar_sentinel' && boss.petalsAlive > 0) {
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';
      for (let i = 0; i < boss.petalsAlive; i++) {
        const a = boss.petalAngle + (i * Math.PI * 2) / boss.petalsAlive;
        ctx.beginPath();
        ctx.arc(0, 0, r + 14, a - 0.36, a + 0.36);
        ctx.stroke();
      }
    }

    if (boss.petalNodes && boss.petalNodes.length) {
      for (const node of boss.petalNodes) {
        if (!node.alive) continue;
        const na = boss.petalAngle + node.angleOffset;
        const nx = Math.cos(na) * (r + 32);
        const ny = Math.sin(na) * (r + 32);
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.4)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(nx, ny);
        ctx.stroke();
        ctx.fillStyle = '#1E1308';
        ctx.strokeStyle = '#FBBF24';
        ctx.lineWidth = 2.4;
        drawPolygon(ctx, nx, ny, 12, 4, na);
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  _drawBullets(ctx, e) {
    for (const b of e.bullets) {
      ctx.save();
      const g = ctx.createRadialGradient(b.x, b.y, 1, b.x, b.y, b.radius * 2.1);
      g.addColorStop(0, '#FFFFFF');
      g.addColorStop(0.45, b.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius * 2.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawPlayer(ctx, e) {
    const p = e.player;
    const col = e.overdrive ? PALETTE.gold : e.blade.color;

    ctx.save();
    ctx.translate(p.x, p.y);

    // 1. 场内直觉式充能环
    const ringR = 25;
    const segSpan = (Math.PI * 2) / p.maxCharges;
    const gap = 0.24;
    for (let i = 0; i < p.maxCharges; i++) {
      const a0 = -Math.PI / 2 + i * segSpan + gap / 2;
      const a1 = -Math.PI / 2 + (i + 1) * segSpan - gap / 2;
      const filled = i < p.charges;
      ctx.strokeStyle = filled ? col : 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = filled ? 3.2 : 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, ringR, a0, a1);
      ctx.stroke();

      if (!filled && i === p.charges) {
        const prog = Math.min(1, p.rechargeTimer / e.getRechargeTime());
        ctx.strokeStyle = col;
        ctx.globalAlpha = 0.6;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, ringR, a0, a0 + (a1 - a0) * prog);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }

    if (e.aim.active && p.focus < 0.99) {
      ctx.strokeStyle = '#7DD3FC';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, ringR + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p.focus);
      ctx.stroke();
    }

    if (p.barrier > 0) {
      ctx.strokeStyle = '#67E8F9';
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.72;
      drawPolygon(ctx, 0, 0, 21, 6, this.homeTime * 1.1);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 周天飞刃（靠近墙体时自动缩径，避免裁切）
    const orbitLv = e.relicLevel('blade_orbit');
    if (orbitLv > 0) {
      const count = 1 + orbitLv;
      const edgeDist = Math.min(p.x - e.arena.x, e.arena.x + e.arena.w - p.x, p.y - e.arena.y, e.arena.y + e.arena.h - p.y);
      const orbitR = Math.min(52, Math.max(32, edgeDist - 12));
      for (let i = 0; i < count; i++) {
        const a = p.orbitAngle + (i * Math.PI * 2) / count;
        const bx = Math.cos(a) * orbitR;
        const by = Math.sin(a) * orbitR;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(a + Math.PI / 2);
        ctx.fillStyle = PALETTE.cyanBright;
        ctx.beginPath();
        ctx.moveTo(9.5, 0);
        ctx.lineTo(-4.8, -3.8);
        ctx.lineTo(-2, 0);
        ctx.lineTo(-4.8, 3.8);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    const invulnBlink = p.invuln > 0 && Math.floor(this.homeTime * 22) % 2 === 0;
    const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, 28);
    aura.addColorStop(0, col + '66');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(p.angle);
    ctx.globalAlpha = invulnBlink ? 0.55 : 1;
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-9, -10.5);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-9, 10.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(2, 0, 3.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawBossBar(ctx, boss, arena) {
    const ratio = Math.max(0, boss.hp / boss.maxHp);
    this.bossDisplayHp += (ratio - this.bossDisplayHp) * 0.14;
    const barW = arena.w - 28;
    const bx = arena.x + 14;
    const by = arena.y + 10;

    ctx.save();
    roundRectPath(ctx, bx, by, barW, 36, 11);
    ctx.fillStyle = 'rgba(8, 13, 27, 0.9)';
    ctx.fill();
    ctx.strokeStyle = boss.color + '88';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `800 12px ${FONT}`;
    ctx.fillStyle = PALETTE.ivory;
    ctx.fillText(`BOSS · ${boss.name}`, bx + 12, by + 12.5);

    ctx.textAlign = 'right';
    ctx.font = `700 11px ${FONT}`;
    ctx.fillStyle = boss.phase === 2 ? PALETTE.coral : boss.color;
    ctx.fillText(boss.phase === 2 ? 'PHASE II · 狂澜' : `${Math.ceil(boss.hp)} / ${boss.maxHp}`, bx + barW - 12, by + 12.5);

    const tx = bx + 12;
    const ty = by + 23;
    const tw = barW - 24;
    roundRectPath(ctx, tx, ty, tw, 7, 3.5);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.92)';
    ctx.fill();

    roundRectPath(ctx, tx, ty, Math.max(4, tw * this.bossDisplayHp), 7, 3.5);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.fill();

    const hpG = ctx.createLinearGradient(tx, ty, tx + tw, ty);
    hpG.addColorStop(0, boss.color);
    hpG.addColorStop(1, boss.accent || PALETTE.coral);
    roundRectPath(ctx, tx, ty, Math.max(0, tw * ratio), 7, 3.5);
    ctx.fillStyle = hpG;
    ctx.fill();

    // 50% 二阶段菱形相位标
    const midX = tx + tw * 0.5;
    ctx.fillStyle = '#F8FAFC';
    drawPolygon(ctx, midX, ty + 3.5, 4, 4, 0);
    ctx.fill();
    ctx.restore();
  }

  _drawOnboardingHint(ctx, e) {
    const pulse = 0.5 + 0.5 * Math.sin(this.homeTime * 4);
    const y = e.arena.y + e.arena.h - 54;
    ctx.save();
    roundRectPath(ctx, LOGICAL_W / 2 - 152, y, 304, 36, 18);
    ctx.fillStyle = 'rgba(11, 18, 36, 0.88)';
    ctx.fill();
    ctx.strokeStyle = `rgba(56, 189, 248, ${0.38 + pulse * 0.4})`;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 13px ${FONT}`;
    ctx.fillStyle = PALETTE.cyanBright;
    ctx.fillText('按住拖拽瞄准敌人（触发时停）→ 松手斩光！', LOGICAL_W / 2, y + 18);
    ctx.restore();
  }

  _drawWaveBanner(ctx, e, arena) {
    const alpha = Math.min(1, e.waveBannerTimer / 0.45);
    const cy = arena.cy - 28;
    ctx.save();
    ctx.globalAlpha = alpha;
    const isBoss = e.wavePlan && e.wavePlan.isBoss;
    const accent = isBoss ? PALETTE.coral : PALETTE.cyan;

    const g = ctx.createLinearGradient(arena.x, cy, arena.x + arena.w, cy);
    g.addColorStop(0, 'rgba(6, 9, 19, 0)');
    g.addColorStop(0.2, 'rgba(10, 17, 34, 0.92)');
    g.addColorStop(0.8, 'rgba(10, 17, 34, 0.92)');
    g.addColorStop(1, 'rgba(6, 9, 19, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(arena.x, cy - 34, arena.w, 68);

    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(arena.x + 36, cy - 34);
    ctx.lineTo(arena.x + arena.w - 36, cy - 34);
    ctx.moveTo(arena.x + 36, cy + 34);
    ctx.lineTo(arena.x + arena.w - 36, cy + 34);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 24px ${FONT}`;
    ctx.fillStyle = PALETTE.ivory;
    ctx.fillText(e.waveBannerText, LOGICAL_W / 2, cy - 8);
    ctx.font = `600 13px ${FONT}`;
    ctx.fillStyle = accent;
    ctx.fillText(e.waveBannerSub, LOGICAL_W / 2, cy + 16);
    ctx.restore();
  }

  _drawTopHUD(ctx, game, e) {
    const padX = 18;
    const y = 12;
    const h = 72;

    ctx.save();
    roundRectPath(ctx, padX, y, LOGICAL_W - padX * 2, h, 16);
    ctx.fillStyle = 'rgba(11, 18, 34, 0.9)';
    ctx.fill();
    ctx.strokeStyle = e.overdrive ? 'rgba(251, 191, 36, 0.5)' : 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // 左侧：波次标 + 圣遗物数 + 晶心生命
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `800 12px ${FONT}`;
    ctx.fillStyle = PALETTE.cyan;
    ctx.fillText(`WAVE ${String(e.wave).padStart(2, '0')}`, padX + 14, y + 21);

    const relicTotal = Object.values(e.relics).reduce((a, b) => a + b, 0);
    if (relicTotal > 0) {
      ctx.font = `700 11px ${FONT}`;
      ctx.fillStyle = PALETTE.violet;
      ctx.fillText(`✦${relicTotal}`, padX + 82, y + 21);
    }

    for (let i = 0; i < e.player.maxHp; i++) {
      const hx = padX + 20 + i * 20;
      const hy = y + 48;
      const filled = i < e.player.hp;
      this.drawGlyph(ctx, 'heart', hx, hy, 7.2, filled ? PALETTE.coral : 'rgba(100, 116, 139, 0.35)');
    }
    if (e.player.barrier > 0) {
      this.drawGlyph(ctx, 'heart', padX + 20 + e.player.maxHp * 20 + 2, y + 48, 7.2, PALETTE.ice);
    }

    // 中央：得分 & 连击超载（底部留足 8px 呼吸感）
    ctx.textAlign = 'center';
    ctx.font = `900 22px ${FONT}`;
    ctx.fillStyle = PALETTE.ivory;
    ctx.fillText(e.score.toLocaleString(), LOGICAL_W / 2 + 8, y + 23);

    if (e.combo >= 2) {
      const comboCol = e.overdrive ? PALETTE.gold : PALETTE.cyanBright;
      const label = e.overdrive ? `×${e.combo} OVERDRIVE` : `×${e.combo} COMBO`;
      ctx.font = `800 12px ${FONT}`;
      ctx.fillStyle = comboCol;
      ctx.fillText(label, LOGICAL_W / 2 + 8, y + 46);

      const ratio = Math.max(0, Math.min(1, e.comboTimer / e.getComboDuration()));
      const bw = 96;
      roundRectPath(ctx, LOGICAL_W / 2 + 8 - bw / 2, y + 58, bw, 3.5, 2);
      ctx.fillStyle = 'rgba(30, 41, 59, 0.85)';
      ctx.fill();
      roundRectPath(ctx, LOGICAL_W / 2 + 8 - bw / 2, y + 58, bw * ratio, 3.5, 2);
      ctx.fillStyle = comboCol;
      ctx.fill();
    } else {
      ctx.font = `600 11px ${FONT}`;
      ctx.fillStyle = PALETTE.textMuted;
      ctx.fillText(`剩余敌机 ${e.enemies.length + e.spawns.length}`, LOGICAL_W / 2 + 8, y + 49);
    }

    ctx.restore();

    const pauseX = LOGICAL_W - padX - 46;
    const sndX = pauseX - 44;
    const btnY = y + 18;

    this._drawIconCircle(ctx, sndX, btnY, 36, game.save.soundOn ? 'soundOn' : 'soundOff', game.save.soundOn ? PALETTE.cyan : PALETTE.textMuted, '音效切换', () => {
      game.toggleSound();
    });
    this._drawIconCircle(ctx, pauseX, btnY, 36, 'pause', PALETTE.ivory, '暂停', () => {
      game.togglePause();
    });
  }

  _drawIconCircle(ctx, x, y, size, icon, color, label, onClick) {
    ctx.save();
    roundRectPath(ctx, x, y, size, size, 12);
    ctx.fillStyle = 'rgba(20, 31, 56, 0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    this.drawGlyph(ctx, icon, x + size / 2, y + size / 2, 9.5, color);
    ctx.restore();
    this.addButton(x, y, size, size, label, onClick);
  }

  _drawPillButton(ctx, x, y, w, h, text, textColor, bg, onClick, borderColor = 'rgba(148, 163, 184, 0.26)') {
    ctx.save();
    roundRectPath(ctx, x, y, w, h, 14);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 13.5px ${FONT}`;
    ctx.fillStyle = textColor;
    ctx.fillText(text, x + w / 2, y + h / 2 + 0.5);
    ctx.restore();
    this.addButton(x, y, w, h, text, onClick);
  }

  // ================= 肉鸽三选一圣遗物界面（垂直居中 + 底部当前构筑胶囊） =================

  _renderDraftOverlay(ctx, game, H) {
    const e = game.engine;
    const choices = e.draftChoices || [];

    ctx.save();
    ctx.fillStyle = 'rgba(4, 7, 16, 0.91)';
    ctx.fillRect(0, 0, LOGICAL_W, H);

    const cardW = 424;
    const cardH = 128;
    const gap = 16;
    const headerH = 88;
    const ownedEntries = Object.entries(e.relics);
    const footerH = 66;
    const totalH = headerH + choices.length * cardH + Math.max(0, choices.length - 1) * gap + 22 + footerH;
    const topY = Math.max(96, Math.round((H - totalH) / 2) + 18);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 12px ${FONT}`;
    ctx.fillStyle = PALETTE.emerald;
    ctx.fillText(`WAVE ${String(e.wave).padStart(2, '0')} CLEARED · 波次肃清`, LOGICAL_W / 2, topY);

    ctx.font = `900 28px ${FONT}`;
    ctx.fillStyle = PALETTE.ivory;
    ctx.fillText('抉择星穹圣遗物', LOGICAL_W / 2, topY + 34);

    ctx.font = `500 13px ${FONT}`;
    ctx.fillStyle = '#CBD5E1';
    ctx.fillText('点击任一圣遗物融入剑灵，立即开启下一波', LOGICAL_W / 2, topY + 62);
    ctx.restore();

    const startX = (LOGICAL_W - cardW) / 2;
    const startY = topY + headerH;

    choices.forEach((c, idx) => {
      const cy = startY + idx * (cardH + gap);
      const tag = TAG_META[c.tag] || TAG_META.blade;
      const rar = RARITY_META[c.rarity] || RARITY_META.common;

      ctx.save();
      roundRectPath(ctx, startX, cy, cardW, cardH, 18);
      ctx.fillStyle = 'rgba(15, 25, 48, 0.97)';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = tag.color + 'AA';
      ctx.stroke();

      const sideG = ctx.createLinearGradient(startX, cy, startX + 108, cy);
      sideG.addColorStop(0, tag.color + '28');
      sideG.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sideG;
      ctx.fill();

      // 左侧矢量图标框
      const iconCx = startX + 48;
      const iconCy = cy + cardH / 2;
      roundRectPath(ctx, iconCx - 28, iconCy - 28, 56, 56, 15);
      ctx.fillStyle = 'rgba(8, 14, 28, 0.92)';
      ctx.fill();
      ctx.strokeStyle = tag.color + '88';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      this.drawRelicGlyph(ctx, c.id, tag.icon, iconCx, iconCy, 17, tag.color);

      // 名称 + 稀有度与等级胶囊
      const tx = startX + 94;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = `800 19px ${FONT}`;
      ctx.fillStyle = PALETTE.ivory;
      ctx.fillText(c.name, tx, cy + 31);

      const pillX = startX + cardW - 144;
      roundRectPath(ctx, pillX, cy + 18, 54, 24, 12);
      ctx.fillStyle = rar.bg;
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.font = `700 11px ${FONT}`;
      ctx.fillStyle = rar.color;
      ctx.fillText(rar.label, pillX + 27, cy + 30.5);

      const lvX = startX + cardW - 82;
      roundRectPath(ctx, lvX, cy + 18, 64, 24, 12);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.fill();
      ctx.fillStyle = PALETTE.cyanBright;
      ctx.fillText(c.nextLevel > 1 ? `Lv.${c.nextLevel - 1}→${c.nextLevel}` : 'NEW Lv.1', lvX + 32, cy + 30.5);

      // 原子换行描述
      ctx.font = `500 13.5px ${FONT}`;
      ctx.fillStyle = '#E2E8F0';
      drawTextLines(ctx, c.desc, tx, cy + 63, cardW - 114, 21, 2, 'left');

      // 底部流派标
      ctx.textAlign = 'left';
      ctx.font = `700 11.5px ${FONT}`;
      ctx.fillStyle = tag.color;
      ctx.fillText(`#${tag.name}流派  ·  ${c.short}`, tx, cy + 108);
      ctx.restore();

      this.addButton(startX, cy, cardW, cardH, `圣遗物:${c.name}`, () => {
        game.pickRelic(c.id);
      });
    });

    // 底部「当前构筑」预览胶囊条（消除下方大留白，辅助流派协同决策）
    const footY = startY + choices.length * (cardH + gap) + 8;
    ctx.save();
    roundRectPath(ctx, startX, footY, cardW, 56, 14);
    ctx.fillStyle = 'rgba(13, 22, 42, 0.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `700 11.5px ${FONT}`;
    ctx.fillStyle = PALETTE.textMuted;
    ctx.fillText(`当前构筑 · ${e.blade.name}`, startX + 16, footY + 18);

    if (ownedEntries.length === 0) {
      ctx.font = `500 12px ${FONT}`;
      ctx.fillStyle = PALETTE.textDim;
      ctx.fillText('尚未装配圣遗物 — 选择首件核心构筑开启协同连击', startX + 16, footY + 39);
    } else {
      const summary = ownedEntries
        .slice(0, 4)
        .map(([id, lv]) => `${RELIC_MAP[id]?.name || id} Lv.${lv}`)
        .join('  ·  ');
      ctx.font = `600 12px ${FONT}`;
      ctx.fillStyle = PALETTE.cyanBright;
      ctx.fillText(ownedEntries.length > 4 ? `${summary} +${ownedEntries.length - 4}` : summary, startX + 16, footY + 39);
    }
    ctx.restore();
  }

  // ================= 暂停弹窗 =================

  _renderPauseOverlay(ctx, game, H) {
    const e = game.engine;
    ctx.save();
    ctx.fillStyle = 'rgba(4, 7, 16, 0.86)';
    ctx.fillRect(0, 0, LOGICAL_W, H);

    const mw = 376;
    const mh = 372;
    const mx = (LOGICAL_W - mw) / 2;
    const my = (H - mh) / 2;

    roundRectPath(ctx, mx, my, mw, mh, 22);
    ctx.fillStyle = 'rgba(13, 22, 42, 0.97)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 24px ${FONT}`;
    ctx.fillStyle = PALETTE.ivory;
    ctx.fillText('战局暂停 · PAUSED', LOGICAL_W / 2, my + 40);

    const owned = Object.entries(e.relics);
    ctx.font = `600 12px ${FONT}`;
    ctx.fillStyle = '#CBD5E1';
    ctx.fillText(`当前构筑圣遗物（${owned.length} 项）`, LOGICAL_W / 2, my + 74);

    if (owned.length === 0) {
      ctx.font = `500 13px ${FONT}`;
      ctx.fillStyle = PALETTE.textMuted;
      ctx.fillText('清扫当前波次即可抽取星穹圣遗物', LOGICAL_W / 2, my + 118);
    } else {
      const show = owned.slice(0, 6);
      show.forEach(([id, lv], i) => {
        const r = RELIC_MAP[id];
        if (!r) return;
        const col = i % 2;
        const row = Math.floor(i / 2);
        const rx = mx + 22 + col * 170;
        const ry = my + 94 + row * 34;
        const tag = TAG_META[r.tag] || TAG_META.blade;
        roundRectPath(ctx, rx, ry, 162, 28, 9);
        ctx.fillStyle = 'rgba(20, 33, 61, 0.9)';
        ctx.fill();
        ctx.strokeStyle = tag.color + '66';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.textAlign = 'left';
        ctx.font = `700 12px ${FONT}`;
        ctx.fillStyle = PALETTE.textMain;
        ctx.fillText(`${r.name} Lv.${lv}`, rx + 10, ry + 14.5);
      });
    }
    ctx.restore();

    const bx = mx + 36;
    const bw = mw - 72;
    this._drawPrimaryModalBtn(ctx, bx, my + 210, bw, 46, '继续斩光', PALETTE.cyan, () => game.togglePause());
    this._drawPillButton(ctx, bx, my + 266, bw, 40, '重新开始本局', PALETTE.textMain, 'rgba(30, 41, 59, 0.88)', () => {
      game.overlay = null;
      game.startRun();
    });
    this._drawPillButton(ctx, bx, my + 314, bw, 36, '返回主界面', PALETTE.textMuted, 'rgba(15, 23, 42, 0.85)', () => {
      game.goHome();
    });
  }

  // ================= 结算 / 胜利界面（动态高度 + 居中流式圣遗物胶囊 + 三阶 CTA 层次） =================

  _renderSummaryOverlay(ctx, game, H) {
    const e = game.engine;
    const isWin = e.state === 'victory';
    const accent = isWin ? PALETTE.gold : PALETTE.coral;

    ctx.save();
    ctx.fillStyle = 'rgba(4, 7, 16, 0.9)';
    ctx.fillRect(0, 0, LOGICAL_W, H);

    const owned = Object.entries(e.relics).slice(0, 6);
    const pillRows = owned.length > 0 ? Math.ceil(owned.length / 2) : 1;
    const relicSectionH = 26 + pillRows * 32;
    const buttonsH = isWin ? 164 : 108;

    const mw = 408;
    const mh = 268 + relicSectionH + buttonsH + 28;
    const mx = (LOGICAL_W - mw) / 2;
    const my = Math.max(36, Math.round((H - mh) / 2));

    roundRectPath(ctx, mx, my, mw, mh, 24);
    ctx.fillStyle = 'rgba(13, 21, 40, 0.98)';
    ctx.fill();
    ctx.strokeStyle = accent + '88';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 12px ${FONT}`;
    ctx.fillStyle = accent;
    ctx.fillText(isWin ? 'ALL 15 WAVES CONQUERED' : 'RUN COMPLETE', LOGICAL_W / 2, my + 32);

    ctx.font = `900 30px ${FONT}`;
    ctx.fillStyle = PALETTE.ivory;
    ctx.fillText(isWin ? '斩光封圣 · 通关！' : '星光暂歇', LOGICAL_W / 2, my + 66);

    // 2x2 关键战报卡片
    const metrics = [
      { label: '本局得分', val: e.score.toLocaleString(), color: PALETTE.gold },
      { label: '抵达波次', val: `WAVE ${String(e.wave).padStart(2, '0')}`, color: PALETTE.cyan },
      { label: '最高连斩', val: `×${e.maxCombo}`, color: PALETTE.coral },
      { label: '斩杀 / 弹反', val: `${e.kills} / ${e.parries}`, color: PALETTE.emerald },
    ];
    const cw = 176;
    const ch = 68;
    metrics.forEach((m, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const cx = mx + 22 + col * (cw + 12);
      const cy = my + 100 + row * (ch + 12);
      roundRectPath(ctx, cx, cy, cw, ch, 14);
      ctx.fillStyle = 'rgba(20, 32, 58, 0.88)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.font = `800 20px ${FONT}`;
      ctx.fillStyle = m.color;
      ctx.fillText(m.val, cx + cw / 2, cy + 25);
      ctx.font = `600 12px ${FONT}`;
      ctx.fillStyle = '#CBD5E1';
      ctx.fillText(m.label, cx + cw / 2, cy + 50);
    });

    // 本局构筑圣遗物（居中两列圆角胶囊，绝不越界！）
    const relicHeaderY = my + 266;
    ctx.textAlign = 'center';
    ctx.font = `700 12px ${FONT}`;
    ctx.fillStyle = '#CBD5E1';
    ctx.fillText(`本局构筑圣遗物（${Object.keys(e.relics).length}）`, LOGICAL_W / 2, relicHeaderY);

    if (owned.length > 0) {
      const pw = 174;
      const ph = 26;
      owned.forEach(([id, lv], idx) => {
        const r = RELIC_MAP[id];
        const tag = TAG_META[r?.tag] || TAG_META.blade;
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const rowItems = Math.min(2, owned.length - row * 2);
        const rowW = rowItems * pw + (rowItems - 1) * 12;
        const px = LOGICAL_W / 2 - rowW / 2 + col * (pw + 12);
        const py = relicHeaderY + 18 + row * 32;

        roundRectPath(ctx, px, py, pw, ph, 13);
        ctx.fillStyle = 'rgba(20, 34, 62, 0.92)';
        ctx.fill();
        ctx.strokeStyle = tag.color + '66';
        ctx.lineWidth = 1.1;
        ctx.stroke();

        ctx.fillStyle = tag.color;
        ctx.beginPath();
        ctx.arc(px + 14, py + ph / 2, 3.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.textAlign = 'left';
        ctx.font = `700 12px ${FONT}`;
        ctx.fillStyle = PALETTE.ivory;
        ctx.fillText(`${r ? r.name : id}`, px + 24, py + ph / 2 + 0.5);

        ctx.textAlign = 'right';
        ctx.font = `700 11px ${FONT}`;
        ctx.fillStyle = tag.color;
        ctx.fillText(`Lv.${lv}`, px + pw - 12, py + ph / 2 + 0.5);
      });
    } else {
      ctx.font = `500 12.5px ${FONT}`;
      ctx.fillStyle = PALETTE.textMuted;
      ctx.fillText('纯刃斩光挑战', LOGICAL_W / 2, relicHeaderY + 30);
    }
    ctx.restore();

    // 清晰三阶按钮层次 + 底部 24px 安全留白
    const bx = mx + 30;
    const bw = mw - 60;
    let btnY = relicHeaderY + relicSectionH + 10;

    if (isWin) {
      this._drawPrimaryModalBtn(ctx, bx, btnY, bw, 46, '进入无尽修罗 · ENDLESS', PALETTE.gold, () => {
        game.continueEndless();
      });
      btnY += 56;
      // 二级透明发光描边按钮（与主按钮清晰分层）
      this._drawPillButton(
        ctx,
        bx,
        btnY,
        bw,
        44,
        '再来一局 · RETRY',
        PALETTE.cyanBright,
        'rgba(56, 189, 248, 0.14)',
        () => game.startRun(),
        'rgba(56, 189, 248, 0.6)'
      );
      btnY += 54;
    } else {
      this._drawPrimaryModalBtn(ctx, bx, btnY, bw, 46, '再来一局 · RETRY', PALETTE.cyan, () => {
        game.startRun();
      });
      btnY += 56;
    }

    // 三级轻量返回按钮
    this._drawPillButton(
      ctx,
      bx,
      btnY,
      bw,
      38,
      '返回主界面',
      '#CBD5E1',
      'rgba(15, 23, 42, 0.72)',
      () => game.goHome(),
      'rgba(148, 163, 184, 0.22)'
    );
  }

  // ================= 星穹图鉴（统一图标框 + 舒适行距 + 清晰色彩分层） =================

  _renderCodexOverlay(ctx, game, H) {
    const tab = game.codexTab || 'relics';
    const page = game.codexPage || 0;

    ctx.save();
    ctx.fillStyle = 'rgba(4, 7, 16, 0.92)';
    ctx.fillRect(0, 0, LOGICAL_W, H);

    const mx = 18;
    const my = 28;
    const mw = LOGICAL_W - 36;
    const mh = H - 56;
    roundRectPath(ctx, mx, my, mw, mh, 22);
    ctx.fillStyle = 'rgba(12, 20, 38, 0.98)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `900 22px ${FONT}`;
    ctx.fillStyle = PALETTE.ivory;
    ctx.fillText('星穹图鉴 · CODEX', mx + 22, my + 34);
    ctx.restore();

    this._drawPillButton(ctx, mx + mw - 86, my + 16, 68, 34, '关闭', PALETTE.textMain, 'rgba(30, 41, 59, 0.92)', () => {
      game.closeCodex();
    });

    const tabW = (mw - 52) / 2;
    this._drawTabBtn(ctx, mx + 20, my + 64, tabW, 38, `圣遗物 (${RELICS.length})`, tab === 'relics', () => {
      game.codexTab = 'relics';
      game.codexPage = 0;
    });
    this._drawTabBtn(ctx, mx + 32 + tabW, my + 64, tabW, 38, '星穹敌机 (8)', tab === 'enemies', () => {
      game.codexTab = 'enemies';
      game.codexPage = 0;
    });

    const listY = my + 116;
    const pagerY = my + mh - 52;
    const availH = pagerY - listY - 12;
    const cardH = 88;
    const cardGap = 10;
    const perPage = Math.max(4, Math.min(7, Math.floor((availH + cardGap) / (cardH + cardGap))));

    if (tab === 'relics') {
      const totalPages = Math.max(1, Math.ceil(RELICS.length / perPage));
      const curPage = Math.min(page, totalPages - 1);
      const slice = RELICS.slice(curPage * perPage, (curPage + 1) * perPage);

      slice.forEach((r, idx) => {
        const cy = listY + idx * (cardH + cardGap);
        const tag = TAG_META[r.tag] || TAG_META.blade;
        const rar = RARITY_META[r.rarity] || RARITY_META.common;
        const seen = game.save.seenRelics.includes(r.id);

        ctx.save();
        roundRectPath(ctx, mx + 18, cy, mw - 36, cardH, 15);
        ctx.fillStyle = seen ? 'rgba(20, 32, 58, 0.94)' : 'rgba(15, 24, 44, 0.78)';
        ctx.fill();
        ctx.strokeStyle = seen ? tag.color + '66' : 'rgba(148, 163, 184, 0.2)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // 与三选一统一的圆角图标芯片
        roundRectPath(ctx, mx + 30, cy + 20, 48, 48, 13);
        ctx.fillStyle = 'rgba(8, 14, 28, 0.9)';
        ctx.fill();
        ctx.strokeStyle = tag.color + '77';
        ctx.lineWidth = 1.3;
        ctx.stroke();
        this.drawRelicGlyph(ctx, r.id, tag.icon, mx + 54, cy + 44, 14.5, tag.color);

        const tx = mx + 92;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = `800 15.5px ${FONT}`;
        ctx.fillStyle = PALETTE.ivory;
        ctx.fillText(r.name, tx, cy + 24);

        // 右上角分开渲染稀有度色 + 流派本色（消除颜色错配）
        ctx.textAlign = 'right';
        ctx.font = `700 11px ${FONT}`;
        ctx.fillStyle = tag.color;
        ctx.fillText(`#${tag.name}`, mx + mw - 30, cy + 24);

        ctx.fillStyle = rar.color;
        ctx.fillText(rar.label, mx + mw - 78, cy + 24);

        ctx.font = `500 12.5px ${FONT}`;
        ctx.fillStyle = '#CBD5E1';
        const lines = wrapTextLines(ctx, r.desc, mw - 126, 2);
        const descY = lines.length === 1 ? cy + 56 : cy + 49;
        drawTextLines(ctx, r.desc, tx, descY, mw - 126, 18.5, 2, 'left');
        ctx.restore();
      });

      this._drawPager(ctx, mx, pagerY, mw, curPage, totalPages, (nextP) => {
        game.codexPage = nextP;
      });
    } else {
      const enemies = Object.values(ENEMY_TYPES).filter((en) => en.id !== 'mini_shard');
      const totalPages = Math.max(1, Math.ceil(enemies.length / perPage));
      const curPage = Math.min(page, totalPages - 1);
      const slice = enemies.slice(curPage * perPage, (curPage + 1) * perPage);

      slice.forEach((en, idx) => {
        const cy = listY + idx * (cardH + cardGap);
        ctx.save();
        roundRectPath(ctx, mx + 18, cy, mw - 36, cardH, 15);
        ctx.fillStyle = 'rgba(20, 32, 58, 0.94)';
        ctx.fill();
        ctx.strokeStyle = en.color + '55';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        roundRectPath(ctx, mx + 30, cy + 20, 48, 48, 13);
        ctx.fillStyle = 'rgba(8, 14, 28, 0.9)';
        ctx.fill();
        ctx.strokeStyle = en.color + '77';
        ctx.lineWidth = 1.3;
        ctx.stroke();

        ctx.fillStyle = '#0B1224';
        ctx.strokeStyle = en.color;
        ctx.lineWidth = 2.4;
        drawPolygon(ctx, mx + 54, cy + 44, 14, en.shape === 'hex' ? 6 : en.shape === 'octagon' ? 8 : 4, 0);
        ctx.fill();
        ctx.stroke();

        const tx = mx + 92;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = `800 15.5px ${FONT}`;
        ctx.fillStyle = PALETTE.ivory;
        ctx.fillText(en.name, tx, cy + 24);

        ctx.textAlign = 'right';
        ctx.font = `700 11.5px ${FONT}`;
        ctx.fillStyle = en.color;
        ctx.fillText(en.role, mx + mw - 30, cy + 24);

        ctx.font = `500 12.5px ${FONT}`;
        ctx.fillStyle = '#CBD5E1';
        const lines = wrapTextLines(ctx, en.tip, mw - 126, 2);
        const descY = lines.length === 1 ? cy + 56 : cy + 49;
        drawTextLines(ctx, en.tip, tx, descY, mw - 126, 18.5, 2, 'left');
        ctx.restore();
      });

      this._drawPager(ctx, mx, pagerY, mw, curPage, totalPages, (nextP) => {
        game.codexPage = nextP;
      });
    }
  }

  _drawTabBtn(ctx, x, y, w, h, label, active, onClick) {
    ctx.save();
    roundRectPath(ctx, x, y, w, h, 12);
    ctx.fillStyle = active ? 'rgba(56, 189, 248, 0.2)' : 'rgba(15, 23, 42, 0.75)';
    ctx.fill();
    ctx.strokeStyle = active ? PALETTE.cyan : 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = active ? 1.6 : 1;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 13px ${FONT}`;
    ctx.fillStyle = active ? PALETTE.cyanBright : '#CBD5E1';
    ctx.fillText(label, x + w / 2, y + h / 2 + 0.5);
    ctx.restore();
    this.addButton(x, y, w, h, `标签:${label}`, onClick);
  }

  _drawPager(ctx, mx, y, mw, page, totalPages, onPage) {
    if (totalPages <= 1) return;
    this._drawPillButton(
      ctx,
      mx + 22,
      y,
      96,
      34,
      '上一页',
      page > 0 ? PALETTE.ivory : PALETTE.textMuted,
      page > 0 ? 'rgba(30, 41, 59, 0.92)' : 'rgba(15, 23, 42, 0.65)',
      () => {
        if (page > 0) onPage(page - 1);
      }
    );
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 13px ${FONT}`;
    ctx.fillStyle = '#CBD5E1';
    ctx.fillText(`${page + 1} / ${totalPages}`, mx + mw / 2, y + 17);
    ctx.restore();
    this._drawPillButton(
      ctx,
      mx + mw - 118,
      y,
      96,
      34,
      '下一页',
      page < totalPages - 1 ? PALETTE.ivory : PALETTE.textMuted,
      page < totalPages - 1 ? 'rgba(30, 41, 59, 0.92)' : 'rgba(15, 23, 42, 0.65)',
      () => {
        if (page < totalPages - 1) onPage(page + 1);
      }
    );
  }

  _drawPrimaryModalBtn(ctx, x, y, w, h, text, color, onClick) {
    ctx.save();
    roundRectPath(ctx, x, y, w, h, 14);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 16px ${FONT}`;
    ctx.fillStyle = '#060913';
    ctx.fillText(text, x + w / 2, y + h / 2 + 0.5);
    ctx.restore();
    this.addButton(x, y, w, h, text, onClick);
  }
}
