// H5 网页版入口（支持桌面鼠标/滚轮缩放/键盘快捷键与移动端单指触控）
import { Game } from './game.js';
import { createPlatform } from './platform-web.js';

const canvas = document.getElementById('game');
const glCanvas = document.getElementById('game-3d');
const platform = createPlatform(canvas, glCanvas);
const game = new Game(platform);

platform.onPointer((type, x, y) => game.onPointer(type, x, y));
platform.onResize(() => game.resize());
if (typeof platform.onWheel === 'function') {
  platform.onWheel((dy) => game.onWheel(dy));
}
if (typeof platform.onPinch === 'function') {
  platform.onPinch((ratio) => game.onPinch(ratio));
}
if (typeof platform.onOrbit === 'function') {
  platform.onOrbit((dYaw, dPitch) => game.orbitBy(dYaw, dPitch));
}

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    e.preventDefault();
  }
  game.onKey(e.code, true);
});
window.addEventListener('keyup', (e) => {
  game.onKey(e.code, false);
});

// 暴露实例便于测试与自动化验证
window.__POCKET_MAYOR__ = game;

game.start();
