// 一条命令发版：npm run ship -- "这次改了什么" [--minor] [--skip-test]
//   1. npm test（--skip-test 跳过）
//   2. package.json 升版本（默认补丁号，--minor 升次版本）
//   3. 打包到 dist/claude-chan-pet-<版本>.vsix，旧包挪进 .backup/vsix/（只留最近 3 个）
//   4. code --install-extension 安装
//   5. git add -A 并提交「Claude娘 <版本>：<说明>」（.gitignore 管着不该进库的东西）
// 装完要重载 VS Code 两次：第一次扩展写入新注入脚本，第二次才生效。
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const run = (cmd, args, opt = {}) => execFileSync(cmd, args, { cwd: ROOT, stdio: 'inherit', ...opt });
const out = (cmd, args) => execFileSync(cmd, args, { cwd: ROOT, encoding: 'utf8' }).trim();

const argv = process.argv.slice(2);
const flags = new Set(argv.filter((a) => a.startsWith('--')));
const msg = argv.filter((a) => !a.startsWith('--')).join(' ').trim();
if (!msg) { console.error('用法：npm run ship -- "这次改了什么" [--minor] [--skip-test]'); process.exit(1); }
for (const f of ['.git/MERGE_HEAD', '.git/rebase-merge', '.git/rebase-apply'])
  if (fs.existsSync(path.join(ROOT, f))) { console.error('git 正在 merge/rebase，先处理完再发版'); process.exit(1); }

if (!flags.has('--skip-test')) run('npm', ['test']);

const pkgPath = path.join(ROOT, 'package.json');
const raw = fs.readFileSync(pkgPath, 'utf8'), pkg = JSON.parse(raw);
const [ma, mi, pa] = pkg.version.split('.').map(Number);
const ver = flags.has('--minor') ? `${ma}.${mi + 1}.0` : `${ma}.${mi}.${pa + 1}`;
fs.writeFileSync(pkgPath, raw.replace(`"version": "${pkg.version}"`, `"version": "${ver}"`));
console.log(`\n版本 ${pkg.version} → ${ver}`);

const dist = path.join(ROOT, 'dist'), vsix = path.join(dist, `claude-chan-pet-${ver}.vsix`);
fs.mkdirSync(dist, { recursive: true });
try {
  run('npx', ['--yes', '@vscode/vsce@3', 'package', '--allow-missing-repository', '--skip-license', '-o', vsix]);
} catch (e) {
  fs.writeFileSync(pkgPath, raw);   // 打包失败：版本号退回去
  throw e;
}
// 旧包挪走（不删），dist/ 和根目录里只留最近 3 个
const old = [...fs.readdirSync(dist).map((f) => path.join(dist, f)), ...fs.readdirSync(ROOT).map((f) => path.join(ROOT, f))]
  .filter((f) => /claude-chan-pet-[\d.]+\.vsix$/.test(f)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs).slice(3);
if (old.length) {
  const bk = path.join(ROOT, '.backup', 'vsix'); fs.mkdirSync(bk, { recursive: true });
  for (const f of old) fs.renameSync(f, path.join(bk, path.basename(f)));
  console.log(`旧安装包 ${old.length} 个挪进 .backup/vsix/`);
}

run('code', ['--install-extension', vsix, '--force']);

run('git', ['add', '-A']);
console.log(out('git', ['status', '--short']));
run('git', ['commit', '-q', '-m', `Claude娘 ${ver}：${msg}`]);
console.log(`\n已提交 ${out('git', ['log', '--oneline', '-1'])}`);
console.log('装好了：重载 VS Code 两次（第一次写入新注入脚本，第二次生效）。');
