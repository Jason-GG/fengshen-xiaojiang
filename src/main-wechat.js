// 微信小游戏入口
import { Game } from './game.js';
import { createPlatform } from './platform-wechat.js';

const platform = createPlatform();
const game = new Game(platform);

platform.onPointer((type, x, y) => game.onPointer(type, x, y));
platform.onResize(() => game.resize());
if (typeof platform.onPinch === 'function') {
  platform.onPinch((ratio) => game.onPinch(ratio));
}
if (typeof platform.onOrbit === 'function') {
  platform.onOrbit((dYaw, dPitch) => game.orbitBy(dYaw, dPitch));
}

if (typeof GameGlobal !== 'undefined') {
  GameGlobal.__POCKET_MAYOR__ = game;
}

game.start();
