// 交给 ~/tools/trio-float 置顶悬浮窗显示（2026-12-04，设置 claudeChan.trioFloat，默认开）。
// float.js 一行不改：悬浮窗里仿一个隐藏的 VS Code 状态栏（div.statusbar-item > a.statusbar-item-label[aria-label]），
// 条目内容每 500ms 从这里的 /labels 拉，点它就 POST /act 让扩展执行该条目的命令。
// 本机 HTTP 127.0.0.1:47232/claude-chan/{client,labels,act,migrate}，除 ws 搬家外都要带 x-cc-token；
// 登记 ~/Library/Caches/trio-float/pets/claude.json。多个 VS Code 窗口只有先占到端口的那个出声，它关了别的接手。
// 搬家：她的存档原来在 VS Code 界面的 localStorage（claudeChan.*）。VS Code 界面只许连 ws:，所以注入一小段脚本
// 经 ws://127.0.0.1:47232/claude-chan/migrate-ws 把它们送出来，存 globalStorage/trio-migrate.json；悬浮窗第一次拿到后写进自己的 localStorage。
const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

const PORT = 47232;
const PETS_DIR = path.join(os.homedir(), 'Library/Caches/trio-float/pets');
const TOKEN = crypto.randomBytes(16).toString('hex');

/** 包一层 createStatusBarItem：记下所有条目和它们是否 show 着 */
function itemRegistry(vscode) {
  const items = [];
  const create = (...a) => {
    const it = vscode.window.createStatusBarItem(...a), rec = { it, vis: false };
    const show = it.show.bind(it), hide = it.hide.bind(it);
    it.show = () => { rec.vis = true; show(); };
    it.hide = () => { rec.vis = false; hide(); };
    items.push(rec);
    return it;
  };
  const labels = () => items.filter(r => r.vis && r.it.accessibilityInformation && r.it.accessibilityInformation.label).map(r => r.it.accessibilityInformation.label);
  const find = (label) => items.find(r => r.vis && r.it.accessibilityInformation && r.it.accessibilityInformation.label === label);
  return { create, labels, find };
}

/** VS Code 界面里注入的搬家脚本：送一次 localStorage 里 claudeChan.* 的全部内容；顺手藏起只给她用的条目 */
function migrateScript() {
  return `/* Claude娘 搬家（trio-float）：由 trio.js 生成 */
(function () {
  try {
    var st = document.createElement('style');
    st.textContent = '.statusbar-item:has([aria-label="claudechan-outlook"]),.statusbar-item:has([aria-label="claudechan-wechat-open"]),.statusbar-item:has([aria-label^="claudechan-ledger|"]),.statusbar-item:has([aria-label^="claudechan-fable|"]),.statusbar-item:has([aria-label="claudechan-wrap"]),.statusbar-item:has([aria-label^="claudechan|"]){display:none!important}';
    (document.head || document.documentElement).appendChild(st);
  } catch (e) {}
  var dump = {};
  try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('claudeChan.') === 0) dump[k] = localStorage.getItem(k); } } catch (e) { return; }
  var tries = 0;
  (function send() {
    try {
      var ws = new WebSocket('ws://127.0.0.1:${PORT}/claude-chan/migrate-ws');
      ws.onopen = function () { ws.send(JSON.stringify(dump)); setTimeout(function () { ws.close(); }, 1000); };
      ws.onerror = function () { if (++tries < 20) setTimeout(send, 15000); };
    } catch (e) {}
  })();
})();
`;
}

/** 悬浮窗里跑的 client：仿状态栏 + 搬家 + float 脚本 */
function clientScript(floatScript, base, ver) {
  return `(function () {
  if (window.__ccTrio && window.__ccTrio.ver === ${JSON.stringify(ver)}) return 'same';
  try { window.__ccTrio && window.__ccTrio.destroy(); } catch (e) {}
  var timers = [], intervals = [];
  var setTimeout = function () { var id = window.setTimeout.apply(window, arguments); timers.push(id); if (timers.length > 500) timers.splice(0, 250); return id; };
  var setInterval = function () { var id = window.setInterval.apply(window, arguments); intervals.push(id); return id; };
  var BASE = ${JSON.stringify(base)}, H = { 'x-cc-token': ${JSON.stringify(TOKEN)} };
  var bar = document.createElement('div'); bar.id = 'cc-trio-statusbar'; bar.style.display = 'none'; document.body.appendChild(bar);
  window.__ccTrio = { ver: ${JSON.stringify(ver)}, destroy: function () {
    intervals.forEach(clearInterval); timers.forEach(clearTimeout);
    ['claude-chan-float', 'claude-chan-menu', 'cc-trio-statusbar'].forEach(function (id) { var e = document.getElementById(id); if (e) e.remove(); });
    document.querySelectorAll('style').forEach(function (s) { if (s.textContent.indexOf('#claude-chan-float') >= 0) s.remove(); });
  } };
  var els = {};
  var keyOf = function (l) { return l.indexOf('claudechan|') === 0 ? 'bridge' : l.split('|')[0]; };
  function sync(list) {
    var seen = {};
    list.forEach(function (l) {
      var k = keyOf(l); seen[k] = 1;
      var e = els[k];
      if (!e) {
        var d = document.createElement('div'); d.className = 'statusbar-item';
        var a = document.createElement('a'); a.className = 'statusbar-item-label'; d.appendChild(a); bar.appendChild(d);
        e = els[k] = { d: d, a: a, l: '' };
        a.addEventListener('click', function () { fetch(BASE + '/act', { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, H), body: JSON.stringify({ l: e.l }) }).then(poll).catch(function () {}); });
      }
      if (e.l !== l) { e.l = l; e.d.setAttribute('aria-label', l); e.a.setAttribute('aria-label', l); }
    });
    Object.keys(els).forEach(function (k) { if (!seen[k]) { els[k].d.remove(); delete els[k]; } });
  }
  async function poll() {
    try { var r = await fetch(BASE + '/labels', { cache: 'no-store', headers: H }); if (r.ok) sync(await r.json()); } catch (e) {}
  }
  // 搬家：VS Code 那边的存档到了就写进来并重载一次（只做一次）
  var MK = 'claudeChan.__trioMigrated';
  async function migrate() {
    if (localStorage.getItem(MK)) return;
    try {
      var r = await fetch(BASE + '/migrate', { cache: 'no-store', headers: H });
      var d = r.ok ? await r.json() : null;
      if (!d) return;
      Object.keys(d).forEach(function (k) { if (k.indexOf('claudeChan.') === 0 && typeof d[k] === 'string') localStorage.setItem(k, d[k]); });
      localStorage.setItem(MK, new Date().toISOString());
      location.reload();
    } catch (e) {}
  }
  setInterval(migrate, 10000);
  (async function () {
    await migrate();
    await poll();
    setInterval(poll, 500);
${floatScript}
  })();
  return 'injected';
})()`;
}

/** 收一条 ws 文本消息（只够浏览器发的单帧、带掩码的情况） */
function readWsMessage(socket, onText) {
  let buf = Buffer.alloc(0);
  socket.on('data', (c) => {
    buf = Buffer.concat([buf, c]);
    if (buf.length > 8e6) return socket.destroy();
    if (buf.length < 2) return;
    let len = buf[1] & 0x7f, off = 2;
    if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); off = 4; }
    else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); off = 10; }
    const masked = buf[1] & 0x80;
    if (buf.length < off + (masked ? 4 : 0) + len) return;
    const mask = masked ? buf.slice(off, off + 4) : null; off += masked ? 4 : 0;
    const data = Buffer.from(buf.slice(off, off + len));
    if (mask) for (let i = 0; i < data.length; i++) data[i] ^= mask[i & 3];
    if ((buf[0] & 0x0f) === 1) onText(data.toString('utf8'));
    socket.end();
  });
  socket.on('error', () => { });
}

function startTrio({ vscode, ctx, registry, buildFloat, log = () => { } }) {
  const enabled = () => vscode.workspace.getConfiguration('claudeChan').get('trioFloat', false);
  const migFile = path.join(ctx.globalStorageUri.fsPath, 'trio-migrate.json');
  let server = null, port = 0, cache = null;
  const base = () => `http://127.0.0.1:${port}/claude-chan`;
  const client = () => {
    const f = buildFloat();
    if (!cache || cache.f !== f) cache = { f, code: clientScript(f, base(), crypto.createHash('sha1').update(f + base() + TOKEN).digest('hex').slice(0, 10)) };
    return cache.code;
  };
  const register = () => {
    try {
      fs.mkdirSync(PETS_DIR, { recursive: true, mode: 0o700 });
      const f = path.join(PETS_DIR, 'claude.json');
      fs.writeFileSync(f + '.tmp', JSON.stringify({ id: 'claude', name: 'Claude娘', base: base(), header: 'x-cc-token', token: TOKEN, app: 'Visual Studio Code', pid: process.pid }), { mode: 0o600 });
      fs.renameSync(f + '.tmp', f);
    } catch (e) { log('trio register failed ' + e.message); }
  };
  const readBody = (req) => new Promise((ok) => { let b = ''; req.setEncoding('utf8'); req.on('data', (c) => { b += c; if (b.length > 1e5) req.destroy(); }); req.on('end', () => { try { ok(JSON.parse(b || '{}')); } catch { ok({}); } }); req.on('error', () => ok({})); });
  const loopback = (req) => { const r = String(req.socket.remoteAddress || ''); return r.startsWith('127.') || r === '::1' || r.startsWith('::ffff:127.'); };

  async function handle(req, res) {
    const send = (code, type, body) => { res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' }); res.end(body); };
    if (!loopback(req) || req.headers.origin) return send(403, 'text/plain', 'forbidden');
    if (req.headers['x-cc-token'] !== TOKEN) return send(403, 'text/plain', 'forbidden');
    const p = new URL(req.url, 'http://x').pathname.replace(/^\/claude-chan/, '');
    if (req.method === 'GET' && p === '/client') return send(200, 'application/javascript; charset=utf-8', client());
    if (req.method === 'GET' && p === '/labels') return send(200, 'application/json', JSON.stringify(registry.labels()));
    if (req.method === 'GET' && p === '/migrate') { let d = 'null'; try { d = fs.readFileSync(migFile, 'utf8'); } catch { } return send(200, 'application/json', d); }
    if (req.method === 'POST' && p === '/act') {
      const b = await readBody(req), r = typeof b.l === 'string' && registry.find(b.l);
      const cmd = r && r.it.command;
      if (!cmd) return send(404, 'text/plain', 'no item');
      if (typeof cmd === 'string') vscode.commands.executeCommand(cmd); else vscode.commands.executeCommand(cmd.command, ...(cmd.arguments || []));
      return send(200, 'text/plain', 'ok');
    }
    return send(404, 'text/plain', 'not found');
  }

  const listen = () => {
    if (server || !enabled()) return;
    const s = http.createServer((req, res) => { handle(req, res).catch(() => { try { res.writeHead(500); res.end(); } catch { } }); });
    s.on('upgrade', (req, socket) => {   // 搬家 ws：只收 VS Code 界面（vscode-file://）来的
      if (!loopback(req) || !/^\/claude-chan\/migrate-ws/.test(req.url) || !/^vscode-file:/.test(String(req.headers.origin || ''))) return socket.destroy();
      const acc = crypto.createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
      socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${acc}\r\n\r\n`);
      readWsMessage(socket, (text) => {
        try {
          const d = JSON.parse(text);
          if (!d || typeof d !== 'object' || fs.existsSync(migFile)) return;
          const clean = {}; for (const k of Object.keys(d)) if (k.startsWith('claudeChan.') && typeof d[k] === 'string') clean[k] = d[k];
          if (!Object.keys(clean).length) return;
          fs.mkdirSync(path.dirname(migFile), { recursive: true });
          fs.writeFileSync(migFile, JSON.stringify(clean));
          log('trio migrated ' + Object.keys(clean).length + ' keys');
        } catch { }
      });
    });
    s.on('error', () => { server = null; });   // 端口被别的窗口占着：过会儿再试（它关了就接手）
    s.listen(PORT, '127.0.0.1', () => { server = s; port = s.address().port; register(); log('trio listening ' + port); });
    server = s;
  };
  listen();
  const t = setInterval(() => { if (!server || !server.listening) { server = null; listen(); } }, 30000);
  ctx.subscriptions.push({ dispose: () => { clearInterval(t); try { server && server.close(); } catch { } } });
  return { enabled };
}

module.exports = { itemRegistry, startTrio, migrateScript, clientScript };
