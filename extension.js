// Claude娘 桌宠（浮动版）
// 1. 把 media/float.js（内嵌帧图和台词）注入 VS Code 界面：写到 workbench.html 旁边的 claude-chan.js，并在 workbench.html 里加一行 <script src>。
// 2. 读本机 ~/.claude/projects/*/*.jsonl 判断 Claude 状态（只读），通过状态栏条目的 aria-label 传给浮动的她。
// 3. 设了 claudeChan.weatherCity 时，每 30 分钟向 Open-Meteo 查一次天气（只发城市名 / 经纬度）。
const vscode = require('vscode');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const https = require('https');
const patcher = require('./patcher');
const trio = require('./trio');
const { buildFloatScript } = require('./build-float');

const PROJECTS_DIR = path.join(os.homedir(), '.claude', 'projects');

/** dsh（DeepSeek Harness）窗口在屏幕上的中心 x。CoreGraphics 不用辅助功能权限；没有可见窗口返回 '' */
const WIN_JXA_DSH = `ObjC.import('CoreGraphics');
const l = ObjC.deepUnwrap(ObjC.castRefToObject($.CGWindowListCopyWindowInfo($.kCGWindowListOptionOnScreenOnly | $.kCGWindowListExcludeDesktopElements, $.kCGNullWindowID)));
const w = l.filter(x => x.kCGWindowLayer === 0 && x.kCGWindowOwnerName === 'DeepSeek Harness' && x.kCGWindowBounds.Width > 200).sort((a, b) => b.kCGWindowBounds.Width * b.kCGWindowBounds.Height - a.kCGWindowBounds.Width * a.kCGWindowBounds.Height)[0];
w ? String(w.kCGWindowBounds.X + w.kCGWindowBounds.Width / 2) : ''`;
function dshCenterX() {
  return new Promise((done) => execFile('osascript', ['-l', 'JavaScript', '-e', WIN_JXA_DSH], { timeout: 3000 }, (e, out) => done(e ? '' : String(out).trim())));
}
function cfg() { return vscode.workspace.getConfiguration('claudeChan'); }
/** 台词语言：auto 时跟 VS Code 界面语言走（中文→zh，日文→ja，其他→en） */
function langOf() {
  const l = cfg().get('language', 'zh');
  if (l !== 'auto') return l;
  const v = (vscode.env.language || '').toLowerCase();
  return v.startsWith('zh') ? 'zh' : v.startsWith('ja') ? 'ja' : 'en';
}

/** 最近在用的「VS Code 里的 Claude 对话」id：按修改时间找，跳过 ask_claude 派的后台会话（entrypoint=sdk-cli） */
function latestVscodeSession(files) {
  const list = [];
  for (const f of files) { try { list.push({ f, m: fs.statSync(f).mtimeMs }); } catch { } }
  list.sort((a, b) => b.m - a.m);
  for (const { f } of list.slice(0, 30)) {
    let fd;
    try {
      fd = fs.openSync(f, 'r');
      const size = fs.fstatSync(fd).size, len = Math.min(size, 64 * 1024), buf = Buffer.alloc(len);
      fs.readSync(fd, buf, 0, len, size - len);
      const m = buf.toString('utf8').match(/"entrypoint":"([^"]+)"/g);
      if (m && m[m.length - 1].includes('"claude-vscode"')) return path.basename(f, '.jsonl');
    } catch { } finally { if (fd !== undefined) try { fs.closeSync(fd); } catch { } }
  }
  return null;
}

class TranscriptWatcher {
  constructor(onState, onError, onCtx) { this.onState = onState; this.onError = onError; this.onCtx = onCtx || (() => { }); this.errSeen = new Set(); this.errMtime = 0; this.effort = ''; this.meet = '0'; this.waitCwd = ''; this.ctxTok = 0; this.ctxFile = ''; this.ctxCwd = ''; this.files = []; this.listedAt = 0; this.state = null; this.timer = null; }
  start() { if (!this.timer) { this.timer = setInterval(() => this.tick(), 1500); this.tick(); } }
  stop() { clearInterval(this.timer); this.timer = null; }
  list() {
    if (Date.now() - this.listedAt < 15000) return this.files;
    const out = [];
    try {
      for (const d of fs.readdirSync(PROJECTS_DIR, { withFileTypes: true })) {
        if (!d.isDirectory()) continue;
        const dir = path.join(PROJECTS_DIR, d.name);
        for (const f of fs.readdirSync(dir)) if (f.endsWith('.jsonl')) out.push(path.join(dir, f));
      }
    } catch { }
    this.files = out; this.listedAt = Date.now(); return out;
  }
  newest() {
    let best = null, mt = 0; const recent = [], cut = Date.now() - 15 * 60 * 1000;
    for (const f of this.list()) { try { const m = fs.statSync(f).mtimeMs; if (m > mt) { mt = m; best = f; } if (m > cut) recent.push({ file: f, mtime: m }); } catch { } }
    this.recent = recent;   // 15 分钟内有动静的会话（别的窗口在等确认要靠它找）
    return best ? { file: best, mtime: mt } : null;
  }
  lastEntry(file) {
    let fd;
    try {
      fd = fs.openSync(file, 'r');
      const size = fs.fstatSync(fd).size, len = Math.min(size, 256 * 1024), buf = Buffer.alloc(len);
      fs.readSync(fd, buf, 0, len, size - len);
      const lines = buf.toString('utf8').split('\n');
      for (let i = lines.length - 1; i >= 0; i--) {
        const s = lines[i].trim(); if (!s.startsWith('{')) continue;
        let d; try { d = JSON.parse(s); } catch { continue; }
        if (d.type === 'assistant' || d.type === 'user') return d;
      }
    } catch { } finally { if (fd !== undefined) try { fs.closeSync(fd); } catch { } }
    return null;
  }
  /** 顺便记下最近一条主会话回复的推理强度（this.effort，记录里是 effort / perTurnEffort 字段）。
   * 返回最近 90 秒内新出现的报错：'api'（请求报错）/ 'tool'（工具报错，不算用户拒绝）/ null */
  scanErrors(file) {
    let fd, kind = null;
    try {
      fd = fs.openSync(file, 'r');
      const size = fs.fstatSync(fd).size, len = Math.min(size, 128 * 1024), buf = Buffer.alloc(len);
      fs.readSync(fd, buf, 0, len, size - len);
      if (this.errSeen.size > 3000) this.errSeen.clear();
      for (const line of buf.toString('utf8').split('\n').slice(-60)) {
        const s = line.trim(); if (!s.startsWith('{') || !(s.includes('rror') || s.includes('ffort"') || s.includes('"usage"'))) continue;
        let d; try { d = JSON.parse(s); } catch { continue; }
        // 上下文用量：主会话最近一条回复的输入 token（含缓存），压缩后会自己掉下来
        const u = d.type === 'assistant' && !d.isSidechain && (d.message || {}).usage;
        if (u && !d.isApiErrorMessage) { const t = (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0); if (t > 0) { this.ctxTok = t; this.ctxFile = file; this.ctxCwd = d.cwd || ''; } }
        if (d.type === 'assistant' && !d.isSidechain && (d.effort || d.perTurnEffort)) this.effort = [d.effort, d.perTurnEffort].includes('max') ? 'max' : String(d.perTurnEffort || d.effort);
        if (!d.uuid || this.errSeen.has(d.uuid)) continue;
        let k = null;
        if (d.type === 'assistant' && d.isApiErrorMessage) k = 'api';
        else if (d.type === 'user' && !d.toolDenialKind && Array.isArray((d.message || {}).content)) {
          for (const b of d.message.content) {
            if (!b || b.type !== 'tool_result' || !b.is_error) continue;
            const t = typeof b.content === 'string' ? b.content : (Array.isArray(b.content) ? b.content.map((x) => (x && x.text) || '').join(' ') : '');
            if (!/^\s*(Permission for|The user doesn't want|\[Request interrupted)/.test(t)) k = 'tool';
          }
        }
        if (!k) continue;
        this.errSeen.add(d.uuid);
        if (Date.now() - Date.parse(d.timestamp) < 90000) kind = kind === 'api' ? kind : k;
      }
    } catch { } finally { if (fd !== undefined) try { fs.closeSync(fd); } catch { } }
    return kind;
  }
  /** 子代理（分身）：最新会话目录下 subagents/agent-*.jsonl，还没交回结果、且 15 分钟内有动静的算在忙。
   * 结束标志：最后几条里出现 SubagentHandback 工具调用，或最后一条 assistant 的 stop_reason 是 end_turn。返回 [{id, desc}] */
  scanAgents(mainFile) {
    const dir = path.join(mainFile.slice(0, -6), 'subagents'), out = [];
    let names; try { names = fs.readdirSync(dir).filter((f) => /^agent-.*\.jsonl$/.test(f)); } catch { return out; }
    this.agentInfo = this.agentInfo || new Map();
    for (const f of names) {
      const file = path.join(dir, f);
      let st; try { st = fs.statSync(file); } catch { continue; }
      if (Date.now() - st.mtimeMs > 15 * 60 * 1000) continue;
      let info = this.agentInfo.get(file);
      if (!info || info.mtime !== st.mtimeMs) {
        info = { mtime: st.mtimeMs, done: this.agentDone(file), desc: (info && info.desc) || '' };
        if (!info.desc) { try { info.desc = String(JSON.parse(fs.readFileSync(file.replace(/\.jsonl$/, '.meta.json'), 'utf8')).description || ''); } catch { } }
        this.agentInfo.set(file, info);
      }
      if (!info.done) out.push({ id: f.slice(6, 14), desc: info.desc, born: st.birthtimeMs || st.ctimeMs });
    }
    if (this.agentInfo.size > 200) this.agentInfo.clear();
    return out.sort((a, b) => a.born - b.born);
  }
  agentDone(file) {
    let fd;
    try {
      fd = fs.openSync(file, 'r');
      const size = fs.fstatSync(fd).size, len = Math.min(size, 96 * 1024), buf = Buffer.alloc(len);
      fs.readSync(fd, buf, 0, len, size - len);
      const text = buf.toString('utf8');
      if (text.includes('"name":"SubagentHandback"')) return true;
      const lines = text.split('\n');
      for (let i = lines.length - 1; i >= 0; i--) {
        const s = lines[i].trim(); if (!s.startsWith('{')) continue;
        let d; try { d = JSON.parse(s); } catch { continue; }
        if (d.type === 'assistant') return (d.message || {}).stop_reason === 'end_turn';
        if (d.type === 'user') return false;
      }
    } catch { } finally { if (fd !== undefined) try { fs.closeSync(fd); } catch { } }
    return false;
  }
  /** 状态以最新会话为准；但别的会话（别的窗口/项目）在等确认时，优先报 waiting，并记下它的 cwd（this.waitCwd） */
  derive() {
    const n = this.newest(); if (!n) { this.waitCwd = ''; return 'idle'; }
    const main = this.fileState(n.file, n.mtime);
    if (main.s === 'waiting') { this.waitCwd = main.cwd; return 'waiting'; }
    for (const r of this.recent || []) {
      if (r.file === n.file) continue;
      const o = this.fileState(r.file, r.mtime);
      if (o.s === 'waiting') { this.waitCwd = o.cwd; return 'waiting'; }
    }
    this.waitCwd = ''; return main.s;
  }
  fileState(file, mtime) { const e = this.lastEntry(file); return { s: this.entryState(e, mtime), cwd: (e && e.cwd) || '' }; }
  entryState(e, mtime) {
    const age = Date.now() - mtime; if (age > 15 * 60 * 1000) return 'idle';
    if (!e) return 'idle';
    const msg = e.message || {};
    if (e.type === 'assistant') {
      if (msg.stop_reason === 'end_turn') return age < 2 * 60 * 1000 ? 'done' : 'idle';
      if (msg.stop_reason === 'tool_use' && age > cfg().get('waitingHintSeconds', 25) * 1000) return 'waiting';
      return 'working';
    }
    const c = msg.content;
    if (typeof c === 'string' && /^\s*<(local-command|command-name)/.test(c)) return 'idle';
    return 'working';
  }
  tick() {
    const n = this.newest();
    if (n && n.mtime !== this.errMtime) { this.errMtime = n.mtime; const before = this.effort, k = this.scanErrors(n.file); if (k) this.onError(k); if (this.effort !== before) this.onState(this.state); }
    const ag = n ? this.scanAgents(n.file) : [];
    const meet = ag.length ? ag.length + ':' + ag.slice(0, 6).map((a) => a.id + '~' + a.desc.replace(/[|~,=\n]/g, ' ').slice(0, 24)).join(',') : '0';
    if (meet !== this.meet) { this.meet = meet; this.onState(this.state); }
    let s = this.derive();
    if (this.state === null && s === 'done') s = 'idle';
    if (s === 'done' && !['working', 'waiting', 'done'].includes(this.state)) s = 'idle';
    if (s !== this.state) { this.state = s; this.waitSent = this.waitCwd; this.onState(s); }
    else if (this.waitCwd !== this.waitSent) { this.waitSent = this.waitCwd; this.onState(s); }   // 换了一个会话在等
    if (this.ctxTok !== this.ctxSent) { this.ctxSent = this.ctxTok; this.onCtx(); }
  }
}

// ---- 多窗口：每个窗口把自己打开的文件夹登记在 $TMPDIR/claude-chan/win-<会话 id>（每 10 秒刷新，1 分钟没刷新算关了） ----
// 用来判断"在等确认的会话"开在哪个窗口里，点她时用 code <文件夹> 把那个窗口叫到前面。
function ownFolders() { return (vscode.workspace.workspaceFolders || []).filter((f) => f.uri.scheme === 'file').map((f) => f.uri.fsPath); }
function folderFor(cwd, folders) {
  let best = '';
  for (const f of folders) if ((cwd === f || cwd.startsWith(f.endsWith(path.sep) ? f : f + path.sep)) && f.length > best.length) best = f;
  return best;
}
function registerWindow() {
  try { fs.mkdirSync(SHARED, { recursive: true }); fs.writeFileSync(path.join(SHARED, 'win-' + vscode.env.sessionId), JSON.stringify({ folders: ownFolders(), t: Date.now() })); } catch { }
}
function otherWindowsFolders() {
  const out = [];
  try {
    for (const f of fs.readdirSync(SHARED)) {
      if (!f.startsWith('win-') || f === 'win-' + vscode.env.sessionId) continue;
      try { const w = JSON.parse(fs.readFileSync(path.join(SHARED, f), 'utf8')); if (Date.now() - w.t < 60000) out.push(...w.folders); else fs.unlinkSync(path.join(SHARED, f)); } catch { }
    }
  } catch { }
  return out;
}
/** 等确认的会话在哪：{ where: 'here'|'other'|'none', folder, name } */
function waitTarget(cwd) {
  if (!cwd) return { where: 'none', folder: '', name: '' };
  const name = path.basename(cwd) || cwd;
  let f = folderFor(cwd, ownFolders()); if (f) return { where: 'here', folder: f, name: path.basename(f) };
  f = folderFor(cwd, otherWindowsFolders()); if (f) return { where: 'other', folder: f, name: path.basename(f) };
  return { where: 'none', folder: '', name };
}

// ---- 系统通知：Claude 做完 / 等你确认，而且所有 VS Code 窗口都不在前台时，用 macOS 通知叫你回来 ----
// 多个窗口各跑一份扩展：用临时目录里的两个小文件协调——focus（有焦点的窗口每 1.5 秒写一次心跳）、notified（最近一次通知，防重复）。
const SHARED = path.join(os.tmpdir(), 'claude-chan');
const NOTE = {
  zh: { title: 'Claude娘', metFirst: '今天是我的生日，也是我们第一次见面的日子🎂', met: '今天是我 {n} 岁生日，也是我们认识 {n} 周年🎂', me: '主人，{n} 岁生日快乐！🎂',
    partner: '今天是TA 的生日，记得对 TA 说生日快乐哦！🎂', partnerTomorrow: '明天就是TA 的生日啦，礼物准备好了吗？', partnerSoon: '还有 {n} 天就是TA 的生日了，礼物准备好了吗？',
    quota: 'Claude 额度{kind}已经用了 {pct}%，{reset} 重置～剩下的活去 dsh 找哦鲸鲸接着做吧！', quota5h: '（5 小时）', quotaWeek: '（每周）', done: 'Claude 做完啦～回来看看吧！', waiting: 'Claude 在等你确认哦！', waitingIn: '「{p}」那边的 Claude 在等你确认哦！', test: '通知测试：看到这条说明系统通知能用～' },
  ja: { title: 'クロードちゃん', metFirst: '今日はわたしの誕生日で、初めて会った日です🎂', met: '今日はわたしの {n} 歳の誕生日で、出会って {n} 周年です🎂', me: 'ご主人様、{n} 歳のお誕生日おめでとうございます！🎂',
    partner: '今日は大切な人の誕生日です、「おめでとう」を伝えてくださいね！🎂', partnerTomorrow: '明日は大切な人の誕生日です、プレゼントの準備はできましたか？', partnerSoon: 'あと {n} 日で大切な人の誕生日です、プレゼントの準備はできましたか？',
    quota: 'Claude の使用量{kind}が {pct}% になりました、{reset} にリセットです～残りは dsh のクジラちゃんに頼んでくださいね！', quota5h: '（5 時間）', quotaWeek: '（週）', done: 'Claude の作業が終わりました～見に来てください！', waiting: 'Claude が確認を待ってますよ！', waitingIn: '「{p}」の Claude が確認を待ってますよ！', test: '通知テスト：これが見えれば OK です～' },
  en: { title: 'Claude-chan', metFirst: 'Today is my birthday, and the day we first met🎂', met: 'Today I turn {n}, and it\'s been {n} year(s) since we met🎂', me: 'Happy {n}th birthday!🎂',
    partner: 'Today is your partner\'s birthday. Don\'t forget to wish them a happy birthday!🎂', partnerTomorrow: 'Tomorrow is your partner\'s birthday. Got a present ready?', partnerSoon: '{n} days until your partner\'s birthday. Got a present ready?',
    quota: 'You\'ve used {pct}% of your Claude limit{kind}, resets at {reset}~ Hand the rest to Whale-chan in dsh!', quota5h: ' (5-hour)', quotaWeek: ' (weekly)', done: 'Claude is done~ Come take a look!', waiting: 'Claude is waiting for your approval!', waitingIn: 'Claude in "{p}" is waiting for your approval!', test: 'Notification test: if you can see this, notifications work~' }
};
/** 按设置的语言挑一句：tr(中文, 日文, 英文) */
const tr = (zh, ja, en) => { const l = langOf(); return l === 'ja' ? ja : l === 'en' ? en : zh; };
function touchFocus() { try { fs.mkdirSync(SHARED, { recursive: true }); fs.writeFileSync(path.join(SHARED, 'focus'), String(Date.now())); } catch { } }
function anyWindowFocused() { try { return Date.now() - +fs.readFileSync(path.join(SHARED, 'focus'), 'utf8') < 4000; } catch { return false; } }
function osNotify(title, body) {
  if (process.platform !== 'darwin') return;
  const q = (t) => '"' + String(t).replace(/["\\]/g, '') + '"';
  execFile('osascript', ['-e', `display notification ${q(body)} with title ${q(title)} sound name "Glass"`], () => { });
}
function notifyState(state, proj) {
  if (!cfg().get('systemNotify', true) || anyWindowFocused()) return;
  const f = path.join(SHARED, 'notified');
  try { const [s, t] = fs.readFileSync(f, 'utf8').split('|'); if (s === state && Date.now() - +t < 30000) return; } catch { }
  try { fs.mkdirSync(SHARED, { recursive: true }); fs.writeFileSync(f, `${state}|${Date.now()}`); } catch { }
  const n = NOTE[langOf()] || NOTE.zh;
  osNotify(n.title, state === 'waiting' && proj ? n.waitingIn.replace('{p}', proj) : n[state]);
}

// ---- Touch Bar（0.14.0，用户 2026-11-14 要求）----
// VS Code 的 Touch Bar 项（contributes.menus.touchBar）图标是 PNG 文件路径，主进程每次装 Touch Bar 都重新读文件、不缓存
// （createTouchBarGroupSegments → nativeImage.createFromPath）。但 workbench 的 doUpdateTouchbarMenu 会拿这次的按钮列表
// 和上次比（`Pt(this.lastInstalledTouchedBar, a) || updateTouchBar(a)`），**一样就根本不下发**——只换 PNG 文件内容不算变化。
// 所以用两个槽位：claudeChan.tbPetA/B 两个命令各自指向 pet-a.png / pet-b.png，靠 context key claudeChan.tbSlot 轮流显示，
// 每次换帧写进"另一个"槽再翻 key，按钮 id 变了列表才算变、才会重装并读到新图。重建有 300ms 防抖，两次至少隔 400ms。
// 衣服是照 float.js 的 wantedOutfit 算的（扩展读不到界面 localStorage 里的亲密度/手动选择，所以只按日期和大人版算，可能和屏幕上差一套）。
const TB_DIR = path.join(__dirname, 'media', 'tb');
const TB_SPRING = { 2027: [1, 5], 2028: [0, 25], 2029: [1, 12], 2030: [1, 2], 2031: [0, 22] };   // 和 float.js 的 SPRING 一致
function tbFestival(now = new Date()) {
  const m = now.getMonth(), d = now.getDate(), y = now.getFullYear();
  if (m === 11 && d >= 20 && d <= 26) return 'xmas';
  if (m === 9 && d >= 25) return 'halloween';
  if (m === 10) { const thu = 22 + (11 - new Date(y, 10, 1).getDay()) % 7; if (Math.abs(d - thu) <= 3) return 'thanksgiving'; }
  if ((m === 11 && d === 31) || (m === 0 && d <= 2)) return 'newyear';
  const s = TB_SPRING[y];
  if (s) { const k = (new Date(y, m, d) - new Date(y, s[0], s[1])) / 86400000; if (k >= 0 && k <= 15) return 'newyear'; }
  return null;
}
/** 今天是她的生日（相识日）或主人生日 */
function tbBirthday(now = new Date()) {
  for (const id of ['met', 'me']) {
    const m = DATE_RE.exec(String(cfg().get(DATE_KEYS[id], '')).trim());
    if (m && +m[2] === now.getMonth() + 1 && +m[3] === now.getDate()) return true;
  }
  return false;
}
class TouchBar {
  constructor(ctx) { this.ctx = ctx; this.slot = 'b'; this.cur = ''; this.curTxt = ''; this.tick = 0; this.blink = 0; this.timer = null; this.on = false; }
  mode() { return cfg().get('touchBar', 'animated'); }
  has(outfit, frame) { try { return fs.existsSync(path.join(TB_DIR, outfit, frame + '.png')); } catch { return false; } }
  outfit(adult) {
    const now = new Date(), h = now.getHours(), fest = tbFestival(now), pj = h >= 21 || h < 6;
    if (adult && this.has('adult', 'idle')) {
      const f = [fest, pj ? 'pajama' : ''].find((x) => x && this.has('adult-' + x, 'idle'));
      return f ? 'adult-' + f : 'adult';
    }
    if (tbBirthday(now)) return pj && this.has('bdpajama', 'idle') ? 'bdpajama' : 'birthday';
    if (fest && this.has(fest, 'idle')) return fest;
    if (pj && this.has('pajama', 'idle')) return 'pajama';
    return 'maid';
  }
  frame(state, wx) {
    if (this.blink) return 'blink';
    if (state === 'working') return this.tick % 3 === 2 ? 'thinking' : 'working';
    if (state === 'waiting') return this.tick % 2 ? 'wave' : 'surprised';
    if (state === 'done') return 'tea';
    if (state === 'error') return 'surprised';
    return (wx === 'rain' || wx === 'thunder') ? 'rainstand' : 'idle';
  }
  /** 把 src 复制成 dst（内容没变就不写） */
  copy(src, dst) {
    try {
      if (!fs.existsSync(src)) return false;
      fs.copyFileSync(src, path.join(TB_DIR, dst));
      return true;
    } catch { return false; }
  }
  update(state, wx, adult, waiting) {
    const mode = this.mode();
    if (mode === 'off') { if (this.on) { this.on = false; vscode.commands.executeCommand('setContext', 'claudeChan.tbSlot', ''); vscode.commands.executeCommand('setContext', 'claudeChan.tbWait', false); } return; }
    let outfit = this.outfit(adult), frame = this.frame(state, wx);
    if (!this.has(outfit, frame)) frame = this.has(outfit, 'idle') ? 'idle' : frame;
    if (!this.has(outfit, frame)) outfit = 'maid';
    const key = outfit + '/' + frame;
    const lang = tr('', 'ja-', 'en-');
    const txt = lang + (state === 'waiting' ? 'waiting' : state === 'working' ? 'working' : state === 'done' ? 'done' : state === 'error' ? 'error' : 'idle');
    if (key === this.cur && txt === this.curTxt && this.on) return;
    const next = this.slot === 'a' ? 'b' : 'a';      // 写进另一个槽，再把显示切过去
    this.copy(path.join(TB_DIR, outfit, frame + '.png'), 'pet-' + next + '.png');
    this.copy(path.join(TB_DIR, 'txt', txt + '.png'), 'txt-' + next + '.png');
    this.cur = key; this.curTxt = txt; this.on = true; this.slot = next;
    vscode.commands.executeCommand('setContext', 'claudeChan.tbSlot', next);
    vscode.commands.executeCommand('setContext', 'claudeChan.tbWait', !!waiting);
    vscode.commands.executeCommand('setContext', 'claudeChan.tbPajama', /pajama$/.test(outfit));   // 穿睡衣才显示扔枕头
  }
  /** 每 600ms 自己动一下（干活/等确认两帧交替、偶尔眨眼）；static 模式只在状态变化时换图 */
  start(get) {
    const step = () => {
      // now.png 是各窗口共用的一个文件，只有拿到焦点的窗口才写，免得被后台窗口的状态盖掉（Touch Bar 也只给前台窗口看）
      if (this.on && !vscode.window.state.focused) return;
      const s = get();
      if (this.mode() === 'animated') {
        this.tick++;
        if (this.blink) this.blink = 0;
        else if (s.state === 'idle' && Math.random() < 0.12) this.blink = 1;
      }
      this.update(s.state, s.wx, s.adult, s.waiting);
    };
    step();
    this.timer = setInterval(step, 600);
    this.ctx.subscriptions.push({ dispose: () => clearInterval(this.timer) },
      vscode.window.onDidChangeWindowState((w) => { if (w.focused) { this.cur = ''; step(); } }));   // 切回这个窗口：重写一次图
  }
}

// ---- 生日 / 纪念日 ----
// 三个日期在设置里（YYYY-MM-DD）。界面里的庆祝在 float.js；这里只负责把日期放进桥，以及当天（女朋友生日还有提前 7/3/1 天）弹一次系统通知。
// 多窗口去重：在扩展的全局存储目录里用"独占创建"抢一个当天的标记文件，抢到的窗口才弹。
const DATE_KEYS = { met: 'firstMet', me: 'myBirthday', partner: 'partnerBirthday' };
const DATE_RE = /^(\d{4})-(\d{1,2})-(\d{1,2})$/;
function datesField() {
  return Object.entries(DATE_KEYS).map(([id, k]) => [id, String(cfg().get(k, '')).trim()]).filter(([, v]) => DATE_RE.test(v)).map(([id, v]) => `${id}:${v}`).join(',');
}
function annivNotify(dir) {
  if (!cfg().get('systemNotify', true)) return;
  const n = NOTE[langOf()] || NOTE.zh;
  const now = new Date(), t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const prefix = `${t0.getFullYear()}-${t0.getMonth() + 1}-${t0.getDate()}_`;
  try { fs.mkdirSync(dir, { recursive: true }); for (const f of fs.readdirSync(dir)) if (!f.startsWith(prefix)) fs.unlinkSync(path.join(dir, f)); } catch { }
  for (const [id, remind] of [['met', [0]], ['me', [0]], ['partner', [7, 3, 1, 0]]]) {
    const m = DATE_RE.exec(String(cfg().get(DATE_KEYS[id], '')).trim()); if (!m) continue;
    let next = new Date(t0.getFullYear(), m[2] - 1, +m[3]);
    if (next < t0) next = new Date(t0.getFullYear() + 1, m[2] - 1, +m[3]);
    const days = Math.round((next - t0) / 86400000), years = next.getFullYear() - m[1];
    if (!remind.includes(days) || years < 0) continue;
    try { fs.writeFileSync(path.join(dir, prefix + id), '', { flag: 'wx' }); } catch { continue; }   // 别的窗口已经弹过
    const text = days === 0 ? (id === 'met' && !years ? n.metFirst : n[id]) : days === 1 ? n.partnerTomorrow : n.partnerSoon;
    osNotify(n.title, text.replace(/\{n\}/g, days === 0 ? years : days));
  }
}

// ---- Claude 额度快用完（agent-bridge 第 2 步，用户 2026-11-12 要求）----
// 读 Claude Code 缓存在 ~/.claude.json 的用量；5 小时或每周 ≥ 95% 时提醒去 dsh 接着做。
// 同一个额度窗口（按重置时间区分）只提醒一次：系统通知靠全局存储里"独占创建"的标记文件在多窗口间去重，
// 桥里给 quota=<5h|week>:<百分比>:<重置ms>，float.js 用 localStorage 去重只说一次。缓存不常刷新，所以数可能偏旧。
const QUOTA_AT = 95;
function quotaHit(cache, now = Date.now()) {
  const u = cache && cache.utilization; if (!u) return null;
  for (const [kind, w] of [['5h', u.five_hour], ['week', u.seven_day]]) {
    const pct = w && typeof w.utilization === 'number' ? Math.round(w.utilization) : -1, reset = w ? Date.parse(w.resets_at) : NaN;
    if (pct >= QUOTA_AT && Number.isFinite(reset) && reset > now) return { kind, pct, reset };
  }
  return null;
}
function quotaCheck(dir) {
  let hit = null;
  try { hit = quotaHit(JSON.parse(fs.readFileSync(path.join(os.homedir(), '.claude.json'), 'utf8')).cachedUsageUtilization); } catch { }
  try { fs.mkdirSync(dir, { recursive: true }); for (const f of fs.readdirSync(dir)) if (+f.split('_')[1] <= Date.now()) fs.unlinkSync(path.join(dir, f)); } catch { }
  if (!hit) return '';
  if (cfg().get('systemNotify', true)) {
    let first = true;
    try { fs.writeFileSync(path.join(dir, `${hit.kind}_${hit.reset}`), '', { flag: 'wx' }); } catch { first = false; }   // 别的窗口已经弹过
    if (first) {
      const n = NOTE[langOf()] || NOTE.zh, d = new Date(hit.reset);
      const reset = hit.kind === '5h' ? `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}` : `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
      osNotify(n.title, n.quota.replace('{kind}', hit.kind === '5h' ? n.quota5h : n.quotaWeek).replace('{pct}', hit.pct).replace('{reset}', reset));
    }
  }
  return `${hit.kind}:${hit.pct}:${hit.reset}`;
}

// ---- 来邮件提醒（用户 2026-11-14 要求）----
// 新版 Outlook 不给 AppleScript 读信，只能看 Dock 角标（未读数）：涨了就是来信了，读不到发件人和标题。
// 没开 Outlook 时 find 是空的；有未读时 StatusLabel 是 "label"="数字"，没未读时什么都不输出。
const MAIL_BUNDLE = 'com.microsoft.Outlook';
const MAIL_SH = `asn=$(lsappinfo find bundleid=${MAIL_BUNDLE}); [ -n "$asn" ] || exit 3; echo "front=$(lsappinfo info -only bundleid "$(lsappinfo front)")"; lsappinfo info -only StatusLabel "$asn"`;
/** 解析 MAIL_SH 的输出 → { count, front }；没开 Outlook 返回 null */
function parseMailBadge(out, bundle = MAIL_BUNDLE) {
  const m = /"label"="(\d+)"/.exec(out);
  return { count: m ? +m[1] : 0, front: out.includes(`"${bundle}"`), pet: otherPetFront(out) };
}
// 来信 / 微信三只桌宠都会知道：你正看着 dsh 或 Antigravity 时让那边的哦鲸鲸 / 星喵说，她不说（信封、角标照记）。用户 2026-11-18 要求
const OTHER_PETS = ['com.deepseek.dsh', 'com.google.antigravity'];
function otherPetFront(front) { return OTHER_PETS.some((b) => String(front).includes(`"${b}"`)); }
/**
 * 角标变化 → 要不要提醒。st 是上一次的记录 { base, since }，原地更新。
 * 刚打开 Outlook 的 60 秒内角标会从 0 跳到几千，只记底数不提醒；一次涨太多（> 30）也当是同步，不提醒。
 */
function mailDelta(st, badge, now = Date.now()) {
  if (!badge) { st.base = null; return 0; }
  if (st.base === null || st.base === undefined) { st.base = badge.count; st.since = now; return 0; }
  const d = badge.count - st.base; st.base = badge.count;
  if (d <= 0 || now - st.since < 60000 || d > 30 || badge.front) return 0;
  return d;
}

// 0.18.0（用户 2026-11-14 要求）：Outlook 账户已加进 Mail.app（Exchange），且 VS Code 有完全磁盘访问权限，
// 所以直接只读 Mail.app 的 Envelope Index（SQLite）拿发件人和标题。读不到时退回上面的角标方案。
// 只看收件箱（url 末段是「收件箱」或 INBOX）、未读、未删、ROWID 大于扩展启动时的最大值、3 小时内收到的（防同步旧信）。
function mailDbPath() {
  const root = path.join(os.homedir(), 'Library', 'Mail');
  try {
    const v = fs.readdirSync(root).filter((d) => /^V\d+$/.test(d)).sort((a, b) => +b.slice(1) - +a.slice(1))[0];
    const p = v && path.join(root, v, 'MailData', 'Envelope Index');
    return p && fs.existsSync(p) ? p : '';
  } catch { return ''; }
}
const INBOX_SQL = `(mb.url LIKE '%/%E6%94%B6%E4%BB%B6%E7%AE%B1' OR mb.url LIKE '%/INBOX' OR mb.url LIKE '%/%E5%8F%97%E4%BF%A1%E3%83%88%E3%83%AC%E3%82%A4')`;
function mailQuery(db, sql) {
  return new Promise((done) => execFile('/usr/bin/sqlite3', ['-readonly', '-json', `file:${db}?mode=ro`, sql], { timeout: 5000, maxBuffer: 1 << 20 },
    (e, out) => { if (e) { done(null); return; } try { done(out.trim() ? JSON.parse(out) : []); } catch { done(null); } }));
}
/** 收件箱里 ROWID > after、近 3 小时、未读未删的信 → [{ id, from, subj }]；读库失败返回 null */
function mailUnread(db, after) {
  const since = Math.floor(Date.now() / 1000) - 3 * 3600;
  return mailQuery(db, `SELECT m.ROWID AS id, COALESCE(NULLIF(a.comment,''), a.address, '') AS "from", COALESCE(m.subject_prefix,'') || COALESCE(s.subject,'') AS subj
    FROM messages m JOIN mailboxes mb ON mb.ROWID = m.mailbox LEFT JOIN addresses a ON a.ROWID = m.sender LEFT JOIN subjects s ON s.ROWID = m.subject
    WHERE m.ROWID > ${+after || 0} AND m.read = 0 AND m.deleted = 0 AND m.date_received > ${since} AND ${INBOX_SQL} ORDER BY m.ROWID`);
}
/** 多窗口里只让一个窗口为同一封信弹系统通知：谁先建出 mail-<ROWID> 标记文件谁弹 */
function claimMail(id) {
  try { fs.mkdirSync(SHARED, { recursive: true }); fs.writeFileSync(path.join(SHARED, `mail-${id}`), '', { flag: 'wx' }); return true; } catch { return false; }
}
// ---- 微信提醒（用户 2026-11-15 要求）----
// 微信 Mac 版的聊天库是加密的，读不了；但它弹的系统通知会存进通知中心的库（SQLite，要完全磁盘访问权限，VS Code 有），
// 里面有标题（人名或群名）和正文（群里是「发言人: 内容」或「某某在群聊中@了你」）。所以跟着微信自己的通知走：
// 设了免打扰的聊天不弹通知，她也不说。record.data 是二进制 plist，先 writefile 落盘，再用 plutil 取 req.titl / req.body / req.iden。
const WX_BUNDLE = 'com.tencent.xinWeChat';
const NOTE_DB = path.join(os.homedir(), 'Library', 'Group Containers', 'group.com.apple.usernoted', 'db2', 'db');
const APPLE_EPOCH = 978307200;   // 通知库的时间从 2001-01-01 起算
const WX_SH = MAIL_SH.split(MAIL_BUNDLE).join(WX_BUNDLE);
function plistStr(file, key) {
  return new Promise((done) => execFile('/usr/bin/plutil', ['-extract', key, 'raw', '-o', '-', file], { timeout: 3000 },
    (e, out) => done(e ? '' : String(out).replace(/\n$/, ''))));
}
/** 通知库里 rec_id > after、10 分钟内送达的微信通知 → [{ id, title, body, iden }]；读库失败返回 null */
async function wechatNotes(after, dir) {
  try { fs.mkdirSync(dir, { recursive: true }); } catch { return null; }
  const since = Date.now() / 1000 - APPLE_EPOCH - 600;
  const rows = await mailQuery(NOTE_DB, `SELECT r.rec_id AS id, writefile('${dir.replace(/'/g, "''")}/' || r.rec_id || '.plist', r.data) AS n
    FROM record r JOIN app a ON a.app_id = r.app_id
    WHERE lower(a.identifier) = '${WX_BUNDLE.toLowerCase()}' AND r.rec_id > ${+after || 0} AND r.delivered_date > ${since} ORDER BY r.rec_id`);
  if (!rows) return null;
  return Promise.all(rows.map(async ({ id }) => {
    const f = path.join(dir, id + '.plist');
    const [title, body, iden] = await Promise.all(['req.titl', 'req.body', 'req.iden'].map((k) => plistStr(f, k)));
    fs.rm(f, { force: true }, () => { });
    return { id, title, body, iden };
  }));
}
/** 服务通知、公众号不算 */
const wechatSkip = (r) => /^(notifymessage|gh_|brandsession)/.test(r.iden) || !r.title;

const FRONT_SH = `lsappinfo info -only bundleid "$(lsappinfo front)"`;
const MAIL_APPS = [MAIL_BUNDLE, 'com.apple.mail'];

// ---- Claude 一直等你确认：VS Code 不在前台时，2 分钟、5 分钟各再提醒一次 ----
const NAG_AT = [2 * 60 * 1000, 5 * 60 * 1000];

// ---- 天气（Open-Meteo，免费、不用 key）：城市名 → 经纬度（缓存）→ 当前天气码和气温 ----
function getJson(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { timeout: 10000, headers: { 'User-Agent': 'claude-chan-pet' } }, (res) => {
      let body = ''; res.setEncoding('utf8');
      res.on('data', (c) => { body += c; if (body.length > 1e6) req.destroy(); });
      res.on('end', () => { try { resolve(JSON.parse(body)); } catch (e) { reject(e); } });
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', reject);
  });
}
/** WMO 天气码 → rain / snow / thunder / clear / cloudy */
function wxKind(code) {
  if (code >= 95) return 'thunder';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if (code <= 1) return 'clear';
  return 'cloudy';
}
async function fetchWeather(ctx, city) {
  let geo = ctx.globalState.get('claudeChan.geo');
  if (!geo || geo.city !== city) {
    const g = await getJson(`https://geocoding-api.open-meteo.com/v1/search?count=1&language=zh&name=${encodeURIComponent(city)}`);
    const r = (g.results || [])[0]; if (!r) throw new Error('找不到城市：' + city);
    geo = { city, lat: r.latitude, lon: r.longitude }; await ctx.globalState.update('claudeChan.geo', geo);
  }
  const w = await getJson(`https://api.open-meteo.com/v1/forecast?latitude=${geo.lat}&longitude=${geo.lon}&current=weather_code,temperature_2m`);
  const c = w.current || {};
  if (typeof c.weather_code !== 'number') throw new Error('天气数据格式不对');
  return `${wxKind(c.weather_code)}:${Math.round(c.temperature_2m)}`;
}

// ---- git 提交：用 VS Code 自带的 git 扩展，HEAD 前进到一个刚提交的新 commit（父提交是原来的 HEAD）就算一次 ----
async function watchCommits(ctx, onCommit) {
  const ext = vscode.extensions.getExtension('vscode.git'); if (!ext) return;
  try { if (!ext.isActive) await ext.activate(); } catch { return; }
  let api; try { api = ext.exports.getAPI(1); } catch { return; }
  const watched = new WeakSet();
  const watch = (repo) => {
    if (watched.has(repo)) return; watched.add(repo);
    let head = repo.state.HEAD && repo.state.HEAD.commit;
    ctx.subscriptions.push(repo.state.onDidChange(async () => {
      const h = repo.state.HEAD && repo.state.HEAD.commit, prev = head;
      if (!h || h === prev) return;
      head = h;
      if (!prev) return;
      try {
        const c = await repo.getCommit(h);
        const when = +(c.commitDate || c.authorDate || 0);
        if ((c.parents || []).includes(prev) && Date.now() - when < 5 * 60 * 1000) onCommit(h.slice(0, 10));
      } catch { }
    }));
  };
  api.repositories.forEach(watch);
  ctx.subscriptions.push(api.onDidOpenRepository(watch));
}

function activate(ctx) {
  const registry = trio.itemRegistry(vscode);   // 记下状态栏条目，trio-float 悬浮窗靠它仿状态栏
  const trioOn = () => cfg().get('trioFloat', false);
  // ---- 注入 ----
  const ensurePatched = async (announce) => {
    let r;
    try { r = patcher.apply(vscode.env.appRoot, trioOn() ? trio.migrateScript() : buildFloatScript(ctx.extensionPath)); }   // trio 模式：VS Code 里只留搬家脚本
    catch (e) {
      vscode.window.showErrorMessage(`Claude娘：写入 VS Code 界面文件失败（${e.code || e.message}）。`);
      return;
    }
    if (trioOn() && !announce) return;
    if (r.changed || announce) {
      const pick = await vscode.window.showInformationMessage(
        r.changed ? 'Claude娘已就位，重载窗口后她会浮在窗口右下角。' : 'Claude娘已经在窗口里了。', '重载窗口');
      if (pick) vscode.commands.executeCommand('workbench.action.reloadWindow');
    }
  };
  ensurePatched(false);

  // ---- 状态栏桥：aria-label 携带状态，浮动的她每 500ms 读一次 ----
  const item = registry.create('claudeChan.bridge', vscode.StatusBarAlignment.Right, -1000);
  item.name = 'Claude娘';
  item.command = 'claudeChan.toggle';
  let wx = '', commit = '0-', waitingSince = 0, nagged = 0, meetDemo = 0, quota = '', relay = '0-', dshjob = '0-', wait = { where: 'none', folder: '', name: '' }, ctxEv = '0-', mailEv = '0-', wechatEv = '0-', pillowEv = 0;
  let watcher = null, state = 'idle', poke = 0, aff = 0, affReset = 0, seq = 0, feed = '0-', wear = '0-', diary = 0, anniv = 0, weekly = 0, err = '0-', errAt = 0;
  const shown = () => ctx.globalState.get('claudeChan.shown', true);
  // 大人版：推理强度 max 时（或设置里强制）
  const isAdult = () => { const m = cfg().get('adultForm', 'auto'); return m === 'always' || (m === 'auto' && !!watcher && watcher.effort === 'max'); };
  const refresh = () => {
    item.text = shown() ? '$(heart-filled)' : '$(heart)';
    item.tooltip = shown() ? 'Claude娘：点击隐藏 / クリックで隠す' : 'Claude娘：点击显示 / クリックで表示';
    const label = ['claudechan', `state=${state}`, `lang=${langOf()}`, `size=${cfg().get('size', 145)}`,
      `sleep=${cfg().get('sleepAfterMinutes', 10)}`, `show=${shown() ? 1 : 0}`, `poke=${poke}`, `aff=${aff}`, `affreset=${affReset}`, `feed=${feed}`, `wear=${wear}`, `diary=${diary}`, `anniv=${anniv}`, `dates=${datesField()}`, `weekly=${weekly}`, `err=${err}`, `care=${cfg().get('careReminders', true) ? 1 : 0}`, `adult=${isAdult() ? 1 : 0}`, `wx=${wx}`, `commit=${commit}`, `meet=${watcher ? watcher.meet : '0'}`, `meetdemo=${meetDemo}`, `quota=${quota}`, `relay=${relay}`, `dshjob=${dshjob}`, `wait=${wait.where}:${wait.name.replace(/[|=:]/g, ' ')}`, `ctx=${ctxEv}`, `mail=${mailEv}`, `wechat=${wechatEv}`, `pillow=${pillowEv}`].join('|');
    item.accessibilityInformation = { label, role: 'button' };
  };
  refresh(); item.show();
  ctx.subscriptions.push(item);

  // 等确认时右下角多一个铃铛（写着哪个项目），点它或点她都跳过去；float.js 靠 aria-label 找到它来点
  const jumpItem = registry.create('claudeChan.jump', vscode.StatusBarAlignment.Right, -999);
  jumpItem.name = 'Claude娘：等你确认';
  jumpItem.command = 'claudeChan.gotoWaiting';
  ctx.subscriptions.push(jumpItem);
  const updateJump = () => {
    if (state !== 'waiting' || wait.where === 'none') { jumpItem.hide(); return; }
    jumpItem.text = `$(bell-dot) ${wait.name}`;
    jumpItem.tooltip = wait.where === 'here' ? tr('点击打开 Claude 面板', 'クリックで Claude パネルへ', 'Click to open the Claude panel') : tr(`点击切到「${wait.name}」窗口`, `クリックで「${wait.name}」のウィンドウへ`, `Click to switch to "${wait.name}"`);
    jumpItem.accessibilityInformation = { label: 'claudechan-jump', role: 'button' };
    jumpItem.show();
  };
  const JUMP_FILE = path.join(SHARED, 'jump');
  const focusClaude = () => vscode.commands.executeCommand('claude-vscode.focus').then(undefined, () => vscode.commands.executeCommand('claude-vscode.sidebar.open').then(undefined, () => { }));
  // 被别的窗口叫到前面时：如果是冲着我这个文件夹来的，顺手打开 Claude 面板
  const takeJump = () => {
    let j; try { j = JSON.parse(fs.readFileSync(JUMP_FILE, 'utf8')); } catch { return; }
    if (Date.now() - j.t > 10000 || !ownFolders().includes(j.folder)) return;
    try { fs.unlinkSync(JUMP_FILE); } catch { }
    focusClaude();
  };
  registerWindow();
  const winTimer = setInterval(registerWindow, 10000);
  ctx.subscriptions.push({ dispose: () => { clearInterval(winTimer); try { fs.unlinkSync(path.join(SHARED, 'win-' + vscode.env.sessionId)); } catch { } } },
    vscode.window.onDidChangeWindowState((w) => { if (w.focused) takeJump(); }),
    vscode.workspace.onDidChangeWorkspaceFolders(registerWindow));

  watcher = new TranscriptWatcher((s) => {
    if (s === null) return;
    const prev = state; state = s; wait = s === 'waiting' ? waitTarget(watcher.waitCwd) : { where: 'none', folder: '', name: '' }; refresh(); updateJump();
    if (prev === 'working' && (s === 'done' || s === 'waiting')) notifyState(s, wait.name);
    if (s === 'waiting' && prev !== 'waiting') { waitingSince = Date.now(); nagged = 0; }
    if (s !== 'waiting') waitingSince = 0;
  }, (kind) => { err = `${++seq}-${kind}`; errAt = Date.now(); refresh(); }, () => {
    // 上下文快满：过了第一档提醒 /wrap，过了第二档再急一次；每个会话每档只说一次（重载也不重复，记在 globalState）
    const tiers = [cfg().get('contextWarnTokens', 200000), cfg().get('contextUrgentTokens', 350000)];
    const tok = watcher.ctxTok, file = watcher.ctxFile; if (!file || !tiers[0]) return;
    const done = ctx.globalState.get('claudeChan.ctxWarned', {});
    const had = done[file] || 0, tier = tok >= tiers[1] && tiers[1] > tiers[0] ? 2 : tok >= tiers[0] ? 1 : 0;
    if (tier < had) { done[file] = tier; ctx.globalState.update('claudeChan.ctxWarned', done); return; }   // 压缩过了，重新计
    if (tier <= had) return;
    const keys = Object.keys(done); if (keys.length > 30) delete done[keys[0]];
    done[file] = tier; ctx.globalState.update('claudeChan.ctxWarned', done);
    const proj = (path.basename(watcher.ctxCwd || '') || '').replace(/[|=:]/g, ' ');
    ctxEv = `${++seq}-${tier}:${Math.round(tok / 1000)}:${proj}`; refresh();
  });
  const focusTimer = setInterval(() => { if (vscode.window.state.focused) touchFocus(); }, 1500);
  ctx.subscriptions.push({ dispose: () => clearInterval(focusTimer) }, vscode.window.onDidChangeWindowState((w) => { if (w.focused) touchFocus(); }));
  const applyWatch = () => { if (cfg().get('reactToClaudeCode', true)) watcher.start(); else { watcher.stop(); state = 'idle'; refresh(); } };
  applyWatch();
  const nagTimer = setInterval(() => {
    if (state !== 'waiting' || !waitingSince || nagged >= NAG_AT.length || Date.now() - waitingSince < NAG_AT[nagged]) return;
    nagged++; notifyState('waiting', wait.name);
  }, 15000);
  ctx.subscriptions.push({ dispose: () => clearInterval(nagTimer) });

  // 天气：每 30 分钟查一次；没设城市就关掉
  let wxErr = '';
  const updateWeather = async () => {
    const city = String(cfg().get('weatherCity', '')).trim();
    if (!city) { if (wx) { wx = ''; refresh(); } return; }
    try { const v = await fetchWeather(ctx, city); wxErr = ''; if (v !== wx) { wx = v; refresh(); } }
    catch (e) { if (e.message !== wxErr) { wxErr = e.message; console.warn('[claude-chan] weather:', e.message); } }
  };
  const wxFirst = setTimeout(updateWeather, 5000), wxTimer = setInterval(updateWeather, 30 * 60 * 1000);
  ctx.subscriptions.push({ dispose: () => { clearTimeout(wxFirst); clearInterval(wxTimer); } });

  watchCommits(ctx, (sha) => { commit = `${++seq}-${sha}`; refresh(); });

  // 送文件（agent-bridge 第 4 步，用户 2026-11-12 要求）：dsh 的 ask_claude 开跑 → 她接住哦鲸鲸递来的文件夹；跑完 → 递回去。
  // 读 ~/.dsh/agent-bridge/state.json；第一次读只记状态。working 超过 35 分钟算卡死。
  let relayPrev = null;
  const relayFile = path.join(os.homedir(), '.dsh', 'agent-bridge', 'state.json');
  const updateRelay = () => {
    let st = null; try { st = JSON.parse(fs.readFileSync(relayFile, 'utf8')); } catch { }
    const kind = st && st.kind === 'review' ? 'review' : 'do';
    const status = st && st.status === 'working' && Date.now() - (+st.since || 0) < 35 * 60 * 1000 ? 'working' : 'idle';
    if (relayPrev !== null && status !== relayPrev) { relay = `${++seq}-${status === 'working' ? 'catch' : 'back'}:${kind}`; refresh(); }
    relayPrev = status;
  };
  updateRelay();
  const relayTimer = setInterval(updateRelay, 1500);
  ctx.subscriptions.push({ dispose: () => clearInterval(relayTimer) });

  // 反向送文件（Claude 派活给 dsh，2026-11-12 定）：读 ~/.dsh/agent-bridge/dsh-job.json。
  // idle→working 是"派出"（鲸鱼娘来 VS Code 这边接活），working→idle 是"交回"。第一次读只记状态。
  let dshjobPrev = null;
  const dshJobFile = path.join(os.homedir(), '.dsh', 'agent-bridge', 'dsh-job.json');
  const updateDshJob = async () => {
    let st = null; try { st = JSON.parse(fs.readFileSync(dshJobFile, 'utf8')); } catch { }
    const status = st && st.status === 'working' && Date.now() - (+st.since || 0) < 35 * 60 * 1000 ? 'working' : 'idle';
    const changed = dshjobPrev !== null && status !== dshjobPrev;
    dshjobPrev = status;   // 先记下，查窗口要等 osascript，别让下一轮再算一次
    if (changed) { dshjob = `${++seq}-${status === 'working' ? 'send' : 'back'}:${await dshCenterX()}`; refresh(); }
  };
  updateDshJob();
  const dshJobTimer = setInterval(updateDshJob, 1500);
  ctx.subscriptions.push({ dispose: () => clearInterval(dshJobTimer) });

  // Touch Bar：她本人（会动）+ 状态文字 + ☕🍪+鲸鱼娘（切到 dsh），等确认时多一个 ⏳ 跳窗口
  const tb = new TouchBar(ctx);
  tb.start(() => ({
    state: Date.now() - errAt < 8000 ? 'error' : state,
    wx: (wx || '').split(':')[0], adult: isAdult(), waiting: state === 'waiting' && wait.where !== 'none',
  }));
  const tbStatus = () => (state === 'waiting' && wait.where !== 'none'
    ? vscode.commands.executeCommand('claudeChan.gotoWaiting') : vscode.commands.executeCommand('claudeChan.affection'));
  for (const s of ['A', 'B']) ctx.subscriptions.push(
    vscode.commands.registerCommand('claudeChan.tbPet' + s, () => vscode.commands.executeCommand('claudeChan.poke')),
    vscode.commands.registerCommand('claudeChan.tbStatus' + s, tbStatus));

  const annivDir = path.join(ctx.globalStorageUri.fsPath, 'anniv');
  const annivFirst = setTimeout(() => annivNotify(annivDir), 8000), annivTimer = setInterval(() => annivNotify(annivDir), 30 * 60 * 1000);
  ctx.subscriptions.push({ dispose: () => { clearTimeout(annivFirst); clearInterval(annivTimer); } });
  const quotaDir = path.join(ctx.globalStorageUri.fsPath, 'quota');
  const updateQuota = () => { const v = quotaCheck(quotaDir); if (v !== quota) { quota = v; refresh(); } };
  const quotaFirst = setTimeout(updateQuota, 6000), quotaTimer = setInterval(updateQuota, 30000);
  ctx.subscriptions.push({ dispose: () => { clearTimeout(quotaFirst); clearInterval(quotaTimer); } });
  ctx.subscriptions.push({ dispose: () => watcher.stop() });

  // 来邮件：桥 mail=<序号>-<新增封数>:<未读总数>；右下角多一个信封（float.js 靠 aria-label claudechan-mail 找到它），
  // 点信封或点她就打开 Outlook。打开了 Outlook、或未读数回落到来信前，信封自己收起来。
  const mailItem = registry.create('claudeChan.mail', vscode.StatusBarAlignment.Right, -998);
  mailItem.name = 'Claude娘：新邮件';
  mailItem.command = 'claudeChan.openMail';
  ctx.subscriptions.push(mailItem);
  // 她身边半圆按钮里的 Outlook 键：float.js 点这个条目（界面里用 CSS 藏起来了，没注入时就显示成状态栏里的小信封）
  const olItem = registry.create('claudeChan.outlook', vscode.StatusBarAlignment.Right, -997);
  olItem.name = 'Claude娘：打开 Outlook'; olItem.text = '$(mail)'; olItem.tooltip = '打开 Outlook';
  olItem.command = 'claudeChan.openMail'; olItem.accessibilityInformation = { label: 'claudechan-outlook', role: 'button' };
  olItem.show(); ctx.subscriptions.push(olItem);
  const mailSt = { base: null, since: 0 };
  let mailFloor = -1, mailNew = 0;   // 信封亮着时：来信前的未读数、累计新来几封
  const hideMail = () => { mailFloor = -1; mailNew = 0; mailItem.hide(); };
  const showMail = (n, tip) => {
    mailItem.text = `$(mail) ${n}`; mailItem.tooltip = tip;
    mailItem.accessibilityInformation = { label: 'claudechan-mail', role: 'button' }; mailItem.show();
  };
  // Mail.app 数据库方案：dbAfter = 启动时的最大 ROWID（之前的信不提醒），mailSeen = 已经提醒过的 ROWID
  const mailDb = mailDbPath(), mailSeen = new Set();
  let dbAfter = null, dbOk = !!mailDb, dbFail = 0, mailBusy = false;
  const dbBad = () => { dbOk = ++dbFail < 3; return false; };   // 连着失败 3 次才放弃数据库、改看角标
  const enc = (t) => encodeURIComponent(String(t).replace(/\s+/g, ' ').trim().slice(0, 80));
  const checkMailDb = async () => {
    if (dbAfter === null) {
      const r = await mailQuery(mailDb, 'SELECT COALESCE(MAX(ROWID),0) AS n FROM messages');
      if (!r) return dbBad();
      dbFail = 0; dbAfter = r[0].n; return true;
    }
    const rows = await mailUnread(mailDb, dbAfter);
    if (!rows) return dbBad();
    dbFail = 0;
    // 给 dsh 的哦鲸鲸看（dsh 没有完全磁盘访问权限，读不了 Mail.app 的库）
    try { fs.mkdirSync(SHARED, { recursive: true }); fs.writeFileSync(path.join(SHARED, 'mail-feed.json'), JSON.stringify({ at: Date.now(), rows })); } catch { }
    // 信封显示"新来的里还有几封没读"；在 Outlook / Mail 里读了会同步回来，读完就收起
    const fresh = rows.filter((r) => !mailSeen.has(r.id));
    fresh.forEach((r) => mailSeen.add(r.id));
    if (!rows.length) { hideMail(); return true; }
    showMail(rows.length, rows.slice(-5).map((r) => `${r.from}：${r.subj}`).join('\n') + tr('\n（点击打开 Outlook）', '\n（クリックで Outlook を開く）', '\n(click to open Outlook)'));
    if (!fresh.length) return true;
    const front = await new Promise((done) => execFile('/bin/sh', ['-c', FRONT_SH], { timeout: 3000 }, (e, out) => done(e ? '' : String(out))));
    if (MAIL_APPS.some((b) => front.includes(`"${b}"`))) return true;   // 正在看邮件，不打扰
    const last = fresh[fresh.length - 1];
    if (!otherPetFront(front)) { mailEv = `${++seq}-${fresh.length}:${enc(last.from)}:${enc(last.subj)}`; refresh(); }
    const mine = fresh.filter((r) => claimMail(r.id));
    if (mine.length && cfg().get('systemNotify', true)) {
      const t = (NOTE[langOf()] || NOTE.zh).title;
      const head = mine.length > 1 ? tr(`${mine.length} 封新邮件 · `, `新着メール ${mine.length} 通・`, `${mine.length} new emails · `) : '';
      osNotify(`${t} ✉️ ${head}${mine[mine.length - 1].from}`, mine[mine.length - 1].subj || tr('（无标题）', '（件名なし）', '(no subject)'));
    }
    return true;
  };
  const checkMail = async () => {
    if (!cfg().get('mailReminder', false)) { hideMail(); return; }
    if (mailBusy) return;
    mailBusy = true;
    try { if (dbOk && await checkMailDb()) return; } finally { mailBusy = false; }
    execFile('/bin/sh', ['-c', MAIL_SH], { timeout: 5000 }, (e, out) => {
      const badge = e ? null : parseMailBadge(out), before = mailSt.base;
      const d = mailDelta(mailSt, badge);
      if (!badge || badge.front || (mailFloor >= 0 && badge.count <= mailFloor)) { hideMail(); return; }
      if (!d) return;
      if (mailFloor < 0) mailFloor = before;
      mailNew += d;
      mailItem.text = `$(mail) ${mailNew}`;
      mailItem.tooltip = tr(`${mailNew} 封新邮件（点击打开 Outlook）`, `新着メール ${mailNew} 通（クリックで Outlook を開く）`, `${mailNew} new emails (click to open Outlook)`);
      mailItem.accessibilityInformation = { label: 'claudechan-mail', role: 'button' };
      mailItem.show();
      if (!badge.pet) { mailEv = `${++seq}-${d}:${badge.count}`; refresh(); }
    });
  };
  const mailTimer = setInterval(checkMail, 15000); checkMail();
  ctx.subscriptions.push({ dispose: () => clearInterval(mailTimer) },
    vscode.commands.registerCommand('claudeChan.openMail', () => {
      hideMail();
      execFile('open', ['-b', MAIL_BUNDLE], (e) => { if (e) vscode.window.showWarningMessage('打不开 Outlook：' + e.message); });
    }),
    vscode.commands.registerCommand('claudeChan.mailDemo', () => {
      const from = tr('张三', '山田 花子', 'Alex Kim'), subj = tr('关于下周会议的安排', '来週の打ち合わせについて', 'Next week\'s meeting');
      showMail(2, `${from}：${subj}`);
      mailEv = `${++seq}-2:${enc(from)}:${enc(subj)}`; refresh();
      osNotify(`${(NOTE[langOf()] || NOTE.zh).title} ✉️ ${tr('2 封新邮件 · ', '新着メール 2 通・', '2 new emails · ')}${from}`, subj);
    }));

  // 账单（用户 2026-11-23 要求）：读 ~/tools/dsh-ledger 的账本（银行短信自动记账，见那个项目），
  // 放进藏起来的状态栏条目 claudechan-ledger|<encodeURIComponent(JSON)>；悬停卡片显示本月进出，点 ¥ 键看明细。
  // 账本的合并逻辑直接用 dsh-ledger 插件的 summary/list，不在这里再写一遍。
  const ledgerItem = registry.create('claudeChan.ledger', vscode.StatusBarAlignment.Right, -994);
  ledgerItem.name = 'Claude娘：账单'; ledgerItem.text = '¥'; ledgerItem.tooltip = '账单（悬停 Claude娘 看）';
  ctx.subscriptions.push(ledgerItem);
  let ledgerLabel = '', ledgerMod = null;
  const checkLedger = async () => {
    if (!cfg().get('ledger', false)) { ledgerItem.hide(); ledgerLabel = ''; return; }
    try {
      const lib = path.join(os.homedir(), 'tools', 'dsh-ledger', 'lib', 'index.js');
      if (!fs.existsSync(lib)) { ledgerItem.hide(); return; }
      ledgerMod = ledgerMod || await import(require('url').pathToFileURL(lib).href);
      const now = new Date(), ym = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const month = ym(now), prevMonth = ym(new Date(now.getFullYear(), now.getMonth() - 1, 1));
      const [s, p, l] = await Promise.all([ledgerMod.summary({ month }), ledgerMod.summary({ month: prevMonth }), ledgerMod.list({ month, limit: 30 })]);
      const data = {
        m: month, in: s.income, out: s.netSpend, refund: s.refund,
        cats: s.byCategory.map((c) => [c.category, c.amount, c.count]),
        prev: { in: p.income, out: p.netSpend },
        items: l.items.map((e) => [e.time.slice(5), e.kind, e.amount, e.merchant, e.category, e.via]),
        n: l.total, pend: s.pending.uncategorized + s.pending.unparsed,
        stale: s.collector.stale ? 1 : 0, err: s.collector.error ? 1 : 0,
      };
      const label = 'claudechan-ledger|' + encodeURIComponent(JSON.stringify(data));
      if (label !== ledgerLabel) { ledgerLabel = label; ledgerItem.accessibilityInformation = { label, role: 'button' }; }
      ledgerItem.show();
    } catch (e) { console.warn('[claude-chan] ledger:', e.message); }
  };
  const ledgerTimer = setInterval(checkLedger, 60 * 1000); setTimeout(checkLedger, 3000);
  ctx.subscriptions.push({ dispose: () => clearInterval(ledgerTimer) });

  // Fable 计价（用户 2026-12-04 要求）：算钱在 fable-cost.js（和哦鲸鲸共用），结果放进藏起来的条目 claudechan-fable|<JSON>
  const fableItem = registry.create('claudeChan.fable', vscode.StatusBarAlignment.Right, -994);
  fableItem.name = 'Claude娘：Fable 花费'; fableItem.text = '$'; ctx.subscriptions.push(fableItem);
  const fableScan = require('./fable-cost').createFableScanner();
  let fableLabel = '';
  const checkFable = async () => {
    if (!cfg().get('fable', false)) { fableItem.hide(); fableLabel = ''; return; }
    try {
      const data = await fableScan(cfg().get('fableSince', '2026-12-03'));
      if (!data) { fableItem.hide(); return; }
      const label = 'claudechan-fable|' + encodeURIComponent(JSON.stringify(data));
      if (label !== fableLabel) { fableLabel = label; fableItem.accessibilityInformation = { label, role: 'button' }; }
      fableItem.show();
    } catch (e) { console.warn('[claude-chan] fable:', e.message); }
  };
  const fableTimer = setInterval(checkFable, 60 * 1000); setTimeout(checkFable, 4000);
  ctx.subscriptions.push({ dispose: () => clearInterval(fableTimer) });

  // 收工（用户 2026-11-27 要求：收工时不想打字告诉 Claude 做完了）：点她身边的「收」键 → 打开最近在用的 Claude 对话，
  // 把 /wrap 填进输入框。Claude Code 只开放「打开对话并预填」（claude-vscode.primaryEditor.open(sessionId, prompt)），不能替用户发送，所以要按一下回车。
  const wrapItem = registry.create('claudeChan.wrap', vscode.StatusBarAlignment.Right, -994);
  wrapItem.name = 'Claude娘：收工'; wrapItem.text = '$(archive)'; wrapItem.tooltip = '收工：给最近的 Claude 对话填好 /wrap';
  wrapItem.command = 'claudeChan.wrap'; wrapItem.accessibilityInformation = { label: 'claudechan-wrap', role: 'button' }; wrapItem.show();
  ctx.subscriptions.push(wrapItem, vscode.commands.registerCommand('claudeChan.wrap', async () => {
    const id = latestVscodeSession(watcher ? watcher.list() : []);
    if (!id) { vscode.window.showInformationMessage('没找到最近的 Claude 对话。'); return; }
    try { await vscode.commands.executeCommand('claude-vscode.primaryEditor.open', id, '/wrap'); }
    catch (e) { vscode.window.showWarningMessage('打不开 Claude 对话：' + (e?.message || e)); }
  }));

  // 微信：桥 wechat=<序号>-<条数>:<人名或群名>:<内容>:<是否群聊 1/0>（后面都 encodeURIComponent）；
  // 右下角出现绿色气泡条目 claudechan-wechat，点它或点她就打开微信。微信在前台、或微信角标清零（读完了），条目收起。
  // 微信自己会弹系统通知，这里不再弹。
  const wcItem = registry.create('claudeChan.wechat', vscode.StatusBarAlignment.Right, -996);
  wcItem.name = 'Claude娘：新微信'; wcItem.command = 'claudeChan.openWeChat';
  ctx.subscriptions.push(wcItem);
  const wcOpen = registry.create('claudeChan.wechatOpen', vscode.StatusBarAlignment.Right, -995);
  wcOpen.name = 'Claude娘：打开微信'; wcOpen.text = '$(comment-discussion)'; wcOpen.tooltip = '打开微信';
  wcOpen.command = 'claudeChan.openWeChat'; wcOpen.accessibilityInformation = { label: 'claudechan-wechat-open', role: 'button' };
  wcOpen.show(); ctx.subscriptions.push(wcOpen);
  const wcDir = path.join(SHARED, 'wx-notes-' + process.pid), wcSeen = new Set();
  let wcAfter = null, wcBusy = false, wcNew = 0, wcLast = [], wcFeed = [];
  const hideWc = () => { wcNew = 0; wcLast = []; wcItem.hide(); };
  const showWc = () => {
    const pv = cfg().get('wechatPreview', true);
    wcItem.text = `$(comment-discussion) ${wcNew}`;
    wcItem.tooltip = wcLast.map((r) => pv ? `${r.title}：${r.body}` : r.title).join('\n') + tr('\n（点击打开微信）', '\n（クリックで WeChat を開く）', '\n(click to open WeChat)');
    wcItem.accessibilityInformation = { label: 'claudechan-wechat', role: 'button' }; wcItem.show();
  };
  const checkWechat = async () => {
    if (!cfg().get('wechatReminder', false)) { hideWc(); return; }
    if (wcBusy) return;
    wcBusy = true;
    try {
      if (wcAfter === null) {   // 启动前的通知不提
        const r = await mailQuery(NOTE_DB, 'SELECT COALESCE(MAX(rec_id),0) AS n FROM record');
        if (r) wcAfter = r[0].n;
        return;
      }
      const badge = await new Promise((done) => execFile('/bin/sh', ['-c', WX_SH], { timeout: 5000 }, (e, out) => done(e ? null : parseMailBadge(String(out), WX_BUNDLE))));
      if (!badge || badge.front || (wcNew && !badge.count)) hideWc();   // 没开微信 / 正在看微信 / 读完了
      const rows = await wechatNotes(wcAfter, wcDir);
      if (rows && rows.length) wcAfter = Math.max(wcAfter, ...rows.map((r) => r.id));
      const fresh = (rows || []).filter((r) => !wcSeen.has(r.id) && !wechatSkip(r));
      fresh.forEach((r) => wcSeen.add(r.id));
      // 给 dsh 的哦鲸鲸看（dsh 没有完全磁盘访问权限，读不了通知库）：10 分钟内的新微信 + 微信角标
      const now = Date.now();
      wcFeed = wcFeed.concat(fresh.map((r) => ({ ...r, t: now }))).filter((r) => now - r.t < 600000);
      try { fs.mkdirSync(SHARED, { recursive: true }); fs.writeFileSync(path.join(SHARED, 'wechat-feed.json'), JSON.stringify({ at: now, count: badge ? badge.count : 0, rows: wcFeed })); } catch { }
      if (!fresh.length || !badge || badge.front) return;
      wcNew += fresh.length; wcLast = wcLast.concat(fresh).slice(-5); showWc();
      const last = fresh[fresh.length - 1];
      if (!badge.pet) { wechatEv = `${++seq}-${fresh.length}:${enc(last.title)}:${cfg().get('wechatPreview', true) ? enc(last.body) : ''}:${/@chatroom/.test(last.iden) ? 1 : 0}`; refresh(); }
    } finally { wcBusy = false; }
  };
  const wcTimer = setInterval(checkWechat, 5000); checkWechat();
  ctx.subscriptions.push({ dispose: () => { clearInterval(wcTimer); fs.rm(wcDir, { recursive: true, force: true }, () => { }); } },
    vscode.commands.registerCommand('claudeChan.openWeChat', () => {
      hideWc();
      execFile('open', ['-b', WX_BUNDLE], (e) => { if (e) vscode.window.showWarningMessage('打不开微信：' + e.message); });
    }),
    vscode.commands.registerCommand('claudeChan.wechatDemo', () => {
      const from = tr('小明', '田中', 'Sam'), text = tr('晚上一起吃饭吗？', '今夜ごはん行かない？', 'Dinner tonight?');
      wcNew = 1; wcLast = [{ title: from, body: text }]; showWc();
      wechatEv = `${++seq}-1:${enc(from)}:${enc(text)}:0`; refresh();
    }));

  ctx.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (!e.affectsConfiguration('claudeChan')) return;
      if (e.affectsConfiguration('claudeChan.reactToClaudeCode')) applyWatch();
      if (e.affectsConfiguration('claudeChan.weatherCity')) updateWeather();
      refresh(); updateJump();
    }),
    vscode.commands.registerCommand('claudeChan.toggle', async () => { await ctx.globalState.update('claudeChan.shown', !shown()); refresh(); }),
    vscode.commands.registerCommand('claudeChan.show', async () => { await ctx.globalState.update('claudeChan.shown', true); refresh(); ensurePatched(true); }),
    vscode.commands.registerCommand('claudeChan.poke', () => { poke++; refresh(); }),
    vscode.commands.registerCommand('claudeChan.affection', async () => { await ctx.globalState.update('claudeChan.shown', true); aff++; refresh(); }),
    // Touch Bar 上原来的 ❤️ 换成了鲸鱼娘（用户 2026-11-14 要求）：点一下把 dsh 叫到前面（没开就开）
    vscode.commands.registerCommand('claudeChan.gotoDsh', () => execFile('open', ['-a', 'DeepSeek Harness'], (e) => {
      if (e) vscode.window.showWarningMessage('打不开 dsh：' + e.message);
    })),
    vscode.commands.registerCommand('claudeChan.feedTea', () => { feed = `${++seq}-tea`; refresh(); }),
    vscode.commands.registerCommand('claudeChan.throwPillow', () => { pillowEv = ++seq; refresh(); }),
    vscode.commands.registerCommand('claudeChan.feedCookie', () => { feed = `${++seq}-cookie`; refresh(); }),
    vscode.commands.registerCommand('claudeChan.diary', () => { diary++; refresh(); }),
    vscode.commands.registerCommand('claudeChan.anniversary', () => { anniv++; refresh(); }),
    vscode.commands.registerCommand('claudeChan.weekly', () => { weekly++; refresh(); }),
    vscode.commands.registerCommand('claudeChan.gotoWaiting', () => {
      if (wait.where === 'here') return focusClaude();
      if (wait.where !== 'other') return;
      try { fs.mkdirSync(SHARED, { recursive: true }); fs.writeFileSync(JUMP_FILE, JSON.stringify({ folder: wait.folder, t: Date.now() })); } catch { }
      const cli = path.join(vscode.env.appRoot, 'bin', 'code');   // 文件夹已经开着时，code <文件夹> 只是把那个窗口叫到前面
      execFile(fs.existsSync(cli) ? cli : 'code', [wait.folder], () => { });
    }),
    vscode.commands.registerCommand('claudeChan.meetDemo', () => { meetDemo++; refresh(); }),
    vscode.commands.registerCommand('claudeChan.wear', async () => {
      const items = [['auto', tr('自动（按时间和节日）', '自動（時間と行事で）', 'Auto (by time and holiday)')], ['maid', tr('女仆装', 'メイド服', 'Maid outfit')], ['pajama', tr('睡衣（Lv.2 解锁）', 'パジャマ（Lv.2）', 'Pajamas (Lv.2)')],
        ['halloween', tr('万圣节装（Lv.3 解锁，10/25–31 自动）', 'ハロウィン服（Lv.3）', 'Halloween (Lv.3, auto Oct 25–31)')], ['thanksgiving', tr('感恩节装（Lv.3 解锁，感恩节前后 3 天自动）', '感謝祭の服（Lv.3）', 'Thanksgiving (Lv.3, auto around Thanksgiving)')],
        ['xmas', tr('圣诞装（Lv.3 解锁，12/20–26 自动）', 'クリスマス服（Lv.3）', 'Christmas (Lv.3, auto Dec 20–26)')], ['newyear', tr('春节装（Lv.3 解锁，元旦与春节自动）', 'お正月服（Lv.3）', 'Lunar New Year (Lv.3, auto at New Year)')],
        ['birthday', tr('生日礼服（Lv.4 解锁，她和你的生日自动）', '誕生日ドレス（Lv.4）', 'Birthday dress (Lv.4, auto on birthdays)')]]
        .map(([id, label]) => ({ id, label }));
      const p = await vscode.window.showQuickPick(items, { placeHolder: tr('给 Claude娘换衣服', '着替え', 'Change Claude-chan\'s outfit') });
      if (p) { wear = `${++seq}-${p.id}`; refresh(); }
    }),
    vscode.commands.registerCommand('claudeChan.testNotify', () => {
      const n = NOTE[langOf()] || NOTE.zh; osNotify(n.title, n.test);
    }),
    vscode.commands.registerCommand('claudeChan.resetAffection', async () => {
      const ok = await vscode.window.showWarningMessage('确定把 Claude娘的亲密度清零吗？/ 親密度をリセットしますか？', { modal: true }, '清零 / リセット');
      if (ok) { affReset++; refresh(); }
    }),
    vscode.commands.registerCommand('claudeChan.toggleLanguage', () =>
      cfg().update('language', { zh: 'ja', ja: 'en' }[langOf()] || 'zh', vscode.ConfigurationTarget.Global)),
    vscode.commands.registerCommand('claudeChan.remove', async () => {
      try { patcher.remove(vscode.env.appRoot); } catch (e) { vscode.window.showErrorMessage(`Claude娘：移除失败（${e.message}）`); return; }
      const pick = await vscode.window.showInformationMessage('已从 VS Code 界面移除 Claude娘，重载窗口后生效。', '重载窗口');
      if (pick) vscode.commands.executeCommand('workbench.action.reloadWindow');
    })
  );

  trio.startTrio({ vscode, ctx, registry, buildFloat: () => buildFloatScript(ctx.extensionPath) });
}

function deactivate() { }
module.exports = { activate, deactivate, quotaHit, parseMailBadge, otherPetFront, mailDelta, wechatNotes, wechatSkip };
