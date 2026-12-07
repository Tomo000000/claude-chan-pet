// 拼出要注入 VS Code 界面的脚本：media/float.js + 共用部分 media/shared.js + 内嵌帧图（data URL）+ 台词。
// extension.js 注入时用，test/shot.js 截图时也用同一份，保证测的就是装进去的。
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function buildFloatScript(extPath) {
  const media = path.join(extPath, 'media');
  const frames = {};   // "<套装>/<帧>" → data URL；media/float/<套装>/<帧>.webp
  for (const d of fs.readdirSync(path.join(media, 'float'), { withFileTypes: true })) {
    if (!d.isDirectory()) continue;
    for (const f of fs.readdirSync(path.join(media, 'float', d.name))) {
      if (f.endsWith('.webp')) frames[d.name + '/' + f.slice(0, -5)] = 'data:image/webp;base64,' + fs.readFileSync(path.join(media, 'float', d.name, f)).toString('base64');
    }
  }
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(media, 'lines.js'), 'utf8'), sandbox);
  // 用函数做替换：字符串替换会把内容里的 $& $' 当特殊符号
  return withShared(fs.readFileSync(path.join(media, 'float.js'), 'utf8'))
    .replace('/*__FRAMES__*/{}', () => JSON.stringify(frames))
    .replace('/*__LINES__*/{}', () => JSON.stringify(sandbox.window.CLAUDE_CHAN_LINES));
}

// 把 media/shared.js 塞进 float.js 里写着 __SHARED__ 标记的那一行（哦鲸鲸的 build.mjs 也调这个）
function withShared(src, shared = fs.readFileSync(path.join(__dirname, 'media', 'shared.js'), 'utf8')) {
  if (!src.includes('/*__SHARED__*/')) throw new Error('float.js 里找不到 /*__SHARED__*/');
  return src.replace(/^.*\/\*__SHARED__\*\/.*$/m, () => shared);
}

module.exports = { buildFloatScript, withShared };
