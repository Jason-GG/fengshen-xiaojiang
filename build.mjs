// 构建脚本（封神小将）：同时产出浏览器版（dist/web）、独立小游戏目录（dist/minigame）
// 以及仓库根目录可直接导入的小游戏入口（game.js / game.json / project.config.json）
import { build } from 'esbuild';
import { mkdirSync, copyFileSync, writeFileSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const r = (p) => resolve(root, p);
const minify = process.argv.includes('--dev') ? false : true;

const APPID = 'wx80d32365549b7a9f';
const LIB_VERSION = '3.18.2'; // 本机微信开发者工具当前可选稳定基础库

mkdirSync(r('dist/web'), { recursive: true });
mkdirSync(r('dist/minigame'), { recursive: true });

// 1) H5
await build({
  entryPoints: [r('src/main-web.js')],
  bundle: true,
  format: 'iife',
  target: ['es2018'],
  minify,
  outfile: r('dist/web/game.js'),
  logLevel: 'info',
});
copyFileSync(r('index.html'), r('dist/web/index.html'));

// 2) 微信小游戏
await build({
  entryPoints: [r('src/main-wechat.js')],
  bundle: true,
  format: 'iife',
  target: ['es2018'],
  minify,
  outfile: r('dist/minigame/game.js'),
  logLevel: 'info',
});

const gameJson = JSON.stringify(
  {
    deviceOrientation: 'portrait',
    showStatusBar: false,
    networkTimeout: {
      request: 10000,
      connectSocket: 10000,
      uploadFile: 10000,
      downloadFile: 10000,
    },
  },
  null,
  2
);

const baseSetting = {
  urlCheck: false,
  es6: true,
  enhance: true,
  postcss: false,
  minified: true,
  newFeature: true,
};

// dist/minigame：干净的独立小游戏项目目录
writeFileSync(r('dist/minigame/game.json'), gameJson + '\n');
writeFileSync(
  r('dist/minigame/project.config.json'),
  JSON.stringify(
    {
      description: '封神小将 - 原创水墨封神自走棋小游戏',
      packOptions: { ignore: [] },
      setting: baseSetting,
      compileType: 'game',
      libVersion: LIB_VERSION,
      appid: APPID,
      projectname: 'fengshen-xiaojiang',
      condition: {},
      editorSetting: { tabIndent: 'insertSpaces', tabSize: 2 },
    },
    null,
    2
  ) + '\n'
);
writeFileSync(
  r('dist/minigame/project.private.config.json'),
  JSON.stringify(
    {
      description: '项目私有配置文件。此文件中的内容将覆盖 project.config.json 中的相同字段。',
      projectname: 'fengshen-xiaojiang',
      libVersion: LIB_VERSION,
      setting: { compileHotReLoad: false, urlCheck: false },
    },
    null,
    2
  ) + '\n'
);

// 3) 仓库根目录同步一份小游戏入口：
//    这样在微信开发者工具里直接打开/导入整个 fengshen-xiaojiang 根目录并选择「小游戏」也能编译，
//    不需要再手动点进 dist/minigame；其余开发文件通过 packOptions.ignore 排除在上传包外。
copyFileSync(r('dist/minigame/game.js'), r('game.js'));
writeFileSync(r('game.json'), gameJson + '\n');
writeFileSync(
  r('project.config.json'),
  JSON.stringify(
    {
      description: '封神小将 - 原创水墨封神自走棋小游戏',
      packOptions: {
        ignore: [
          { type: 'folder', value: 'dist' },
          { type: 'folder', value: 'node_modules' },
          { type: 'folder', value: 'screenshots' },
          { type: 'folder', value: 'scripts' },
          { type: 'folder', value: 'src' },
          { type: 'folder', value: 'test' },
          { type: 'file', value: 'README.md' },
          { type: 'file', value: 'build.mjs' },
          { type: 'file', value: 'index.html' },
          { type: 'file', value: 'package.json' },
          { type: 'file', value: 'package-lock.json' },
        ],
      },
      setting: { ...baseSetting, compileHotReLoad: false },
      compileType: 'game',
      libVersion: LIB_VERSION,
      appid: APPID,
      projectname: 'fengshen-xiaojiang',
      condition: {},
      editorSetting: { tabIndent: 'insertSpaces', tabSize: 2 },
    },
    null,
    2
  ) + '\n'
);

// 根目录的私有配置由开发者工具维护；如果它把 libVersion 写成不兼容的值，至少保证项目名存在
try {
  const privPath = r('project.private.config.json');
  const priv = JSON.parse(readFileSync(privPath, 'utf8'));
  priv.projectname = priv.projectname || 'fengshen-xiaojiang';
  writeFileSync(privPath, JSON.stringify(priv, null, 2) + '\n');
} catch (e) {
  writeFileSync(
    r('project.private.config.json'),
    JSON.stringify(
      {
        libVersion: LIB_VERSION,
        projectname: 'fengshen-xiaojiang',
        setting: { compileHotReLoad: false, urlCheck: false },
      },
      null,
      2
    ) + '\n'
  );
}

console.log('构建完成：dist/web（浏览器试玩）、dist/minigame 与仓库根目录（微信小游戏）');
