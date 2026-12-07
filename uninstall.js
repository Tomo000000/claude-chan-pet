// VS Code 卸载本扩展时运行：把注入的 Claude娘 从 workbench.html 里移除。
const path = require('path');
const fs = require('fs');
const patcher = require('./patcher');
for (const appRoot of [
  '/Applications/Visual Studio Code.app/Contents/Resources/app',
  path.join(process.env.HOME || '', 'Applications/Visual Studio Code.app/Contents/Resources/app'),
]) {
  try { if (fs.existsSync(appRoot)) patcher.remove(appRoot); } catch { }
}
