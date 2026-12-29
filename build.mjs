// 构建脚本（理想之城 · POCKET MAYOR）：同时产出浏览器版（dist/web）、独立微信小游戏目录（dist/minigame）
// 以及仓库根目录可直接导入微信开发者工具的小游戏入口（game.js / game.json / project.config.json）
import { build } from 'esbuild';
import { mkdirSync, copyFileSync, writeFileSync, readFileSync, readdirSync, existsSync, unlinkSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const r = (p) => resolve(root, p);
const minify = process.argv.includes('--dev') ? false : true;

const APPID = 'wx80d32365549b7a9f';
const LIB_VERSION = '3.18.2';

mkdirSync(r('dist/web'), { recursive: true });
mkdirSync(r('dist/minigame'), { recursive: true });
mkdirSync(r('dist/web/assets'), { recursive: true });
mkdirSync(r('dist/minigame/assets'), { recursive: true });

// 同步静态高清精灵图集与插画至双端产物目录（并清理已替换的陈旧图集文件）
if (existsSync(r('assets'))) {
  const validAssets = new Set(readdirSync(r('assets')).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)));
  for (const outSub of ['dist/web/assets', 'dist/minigame/assets']) {
    for (const oldF of readdirSync(r(outSub))) {
      if (/\.(png|jpe?g|webp)$/i.test(oldF) && !validAssets.has(oldF)) {
        unlinkSync(r(`${outSub}/${oldF}`));
      }
    }
  }
  for (const f of validAssets) {
    copyFileSync(r(`assets/${f}`), r(`dist/web/assets/${f}`));
    copyFileSync(r(`assets/${f}`), r(`dist/minigame/assets/${f}`));
  }
}

// 1) H5 浏览器版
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

// 2) 微信小游戏版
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
    deviceOrientation: 'landscape',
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

writeFileSync(r('dist/minigame/game.json'), gameJson + '\n');
writeFileSync(
  r('dist/minigame/project.config.json'),
  JSON.stringify(
    {
      description: '理想之城 POCKET MAYOR - 2.5D 模拟市长城市建设小游戏',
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

// 3) 仓库根目录同步一份小游戏入口
copyFileSync(r('dist/minigame/game.js'), r('game.js'));
writeFileSync(r('game.json'), gameJson + '\n');
writeFileSync(
  r('project.config.json'),
  JSON.stringify(
    {
      description: '理想之城 POCKET MAYOR - 2.5D 模拟市长城市建设小游戏',
      packOptions: {
        ignore: [
          { type: 'folder', value: 'dist' },
          { type: 'folder', value: 'node_modules' },
          { type: 'folder', value: 'screenshots' },
          { type: 'folder', value: 'scripts' },
          { type: 'folder', value: 'server' },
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

console.log('构建完成：dist/web（H5 网页版）、dist/minigame 与仓库根目录（微信小游戏版）');
