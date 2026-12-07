// 在 VS Code 的 workbench.html 里加/删一行 <script src="./claude-chan-<指纹>.js">，并写/删同目录的脚本。
// 文件名带内容指纹：VS Code 会缓存同名脚本，不换名字重载后仍跑旧版。
// 不依赖 vscode API，卸载脚本也能用。只动自己带标记的那一行，不碰其他扩展（如 background）的注入。
const fs = require('fs');
const crypto = require('crypto');
const path = require('path');

const TAG_START = '<!-- claude-chan-start -->';
const TAG_END = '<!-- claude-chan-end -->';
const TAG_RE = /\n?<!-- claude-chan-start -->[\s\S]*?<!-- claude-chan-end -->\n?/g;
const JS_RE = /^claude-chan(-[0-9a-f]{8})?\.js$/;

function workbenchHtml(appRoot) {
  for (const rel of ['out/vs/code/electron-browser/workbench/workbench.html', 'out/vs/code/electron-sandbox/workbench/workbench.html']) {
    const p = path.join(appRoot, rel);
    if (fs.existsSync(p)) return p;
  }
  throw new Error('找不到 workbench.html');
}

function apply(appRoot, script) {
  const html = workbenchHtml(appRoot);
  const dir = path.dirname(html);
  const name = `claude-chan-${crypto.createHash('sha1').update(script).digest('hex').slice(0, 8)}.js`;
  const jsPath = path.join(dir, name);
  let changed = false;
  if (!fs.existsSync(jsPath) || fs.readFileSync(jsPath, 'utf8') !== script) { fs.writeFileSync(jsPath, script, 'utf8'); changed = true; }
  const src = fs.readFileSync(html, 'utf8');
  const tag = `${TAG_START}<script src="./${name}"></script>${TAG_END}`;
  if (!src.includes(tag)) {
    fs.writeFileSync(html, src.replace(TAG_RE, '').replace('</html>', `${tag}\n</html>`), 'utf8');
    changed = true;
  }
  removeScripts(dir, name);
  return { changed, html, jsPath };
}

function remove(appRoot) {
  const html = workbenchHtml(appRoot);
  const src = fs.readFileSync(html, 'utf8');
  const next = src.replace(TAG_RE, '\n');
  if (next !== src) fs.writeFileSync(html, next, 'utf8');
  removeScripts(path.dirname(html), null);
}

/** 删掉旧的 claude-chan*.js（keep 除外） */
function removeScripts(dir, keep) {
  for (const f of fs.readdirSync(dir)) if (JS_RE.test(f) && f !== keep) try { fs.unlinkSync(path.join(dir, f)); } catch { }
}

module.exports = { apply, remove, workbenchHtml };
