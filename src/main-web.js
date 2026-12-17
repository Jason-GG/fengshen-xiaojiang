// H5 入口
import { Game } from './game.js';
import { createPlatform } from './platform-web.js';

const canvas = document.getElementById('game');
const platform = createPlatform(canvas);
const game = new Game(platform);

platform.onPointer((type, x, y) => game.onPointer(type, x, y));
platform.onResize(() => game.resize());

// 方便调试与自动化测试
window.__YUNSHAN__ = game;

game.start();
