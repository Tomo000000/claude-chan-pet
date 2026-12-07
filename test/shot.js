// 看 Claude娘的真实渲染：拼一个仿 VS Code 的页面（假状态栏 + 注入脚本），用 headless Chrome 截图。
//   node test/shot.js [名字] [--bridge "state=waiting|wait=other:foo"] [--at 2026-12-24T22:00] [--aff 150]
//                     [--act hover@3000,click@4000,tap=.cc-btn.ol@4500] [--ms 6000] [--size 900x600] [--dom] [--jump 1] [--nobridge 1]
// 输出 test/out/<名字>.png（--dom 时还打印页面里被点过的状态栏条目）。
// 假状态栏照 VS Code 的真实结构：外层 div.statusbar-item 和里面的 a.statusbar-item-label 都带 aria-label，
// 点击监听只挂在 a 上（0.19.1 的坑：点外层 div 没反应，旧测试页没模拟这一层所以没测出来）。
const fs = require('fs'), path = require('path');
const { buildFloatScript } = require('../build-float');
const { chrome, determinism, actions, argv } = require('./chrome');

const ROOT = path.join(__dirname, '..');
const BASE = 'state=idle|lang=zh|size=145|sleep=10|show=1|poke=0|aff=0|affreset=0|feed=0-|wear=0-|diary=0|anniv=0|dates=met:2026-11-11|weekly=0|err=0-|care=0|adult=0|wx=|commit=0-|relay=0-|dshjob=0-|ctx=0-|mail=0-|wechat=0-|pillow=0|wait=none:';

/** 合并桥字段：后面的覆盖前面的 */
function bridge(extra) {
  const m = new Map();
  for (const kv of (BASE + '|' + (extra || '')).split('|').filter(Boolean)) { const i = kv.indexOf('='); m.set(kv.slice(0, i), kv.slice(i + 1)); }
  return 'claudechan|' + [...m].map(([k, v]) => k + '=' + v).join('|');
}

const item = (label, text) => `<div class="statusbar-item right" aria-label="${label}"><a class="statusbar-item-label" role="button" aria-label="${label}" tabindex="-1">${text}</a></div>`;

// 假账本（--ledger 1），格式同 extension.js 的 checkLedger
const LEDGER = { m: '2026-11', in: 12000, out: 1843.6, refund: 88, prev: { in: 12000, out: 3120.5 }, n: 23, pend: 2, stale: 0, err: 0,
  cats: [['餐饮', 820.4, 14], ['交通', 312.5, 6], ['购物', 486, 2], ['订阅会员', 140, 2], ['其他', 84.7, 3]],
  items: [['11-23 19:05', '支出', 45, '拉扎斯网络科技（上海）有限公司', '餐饮', '中信 尾号4321'], ['11-23 12:34', '支出', 19.9, '瑞幸咖啡', '餐饮', '工行 尾号1234 微信'],
    ['11-22 10:00', '退款', 88, '淘宝网', '购物', '中信 尾号4321 支付宝'], ['11-22 09:00', '收入', 12000, '', '', '工行 尾号1234'],
    ['11-21 20:00', '还信用卡', 3000, '跨行还款', '', '工行 尾号1234'], ['11-21 08:10', '支出', 32.5, '滴滴出行', '交通', '工行 尾号1234 支付宝']] };

// 假 Fable 花费（--fable <这次美元>），格式同 extension.js 的 checkFable；最后一条回复在页面时间 3 分钟前，跑了 6 分钟
function fableData(o) {
  const t = Date.parse(o.at || '2026-11-14T15:00:00+08:00') - 3 * 60 * 1000, c = +o.fable || 1.37;
  return { say: 'c9493c01-x:' + c, today: +(c + 0.23).toFixed(2), month: +(c + 4.1).toFixed(2), total: +(c + 4.1).toFixed(2), last: { sid: 'c9493c01', usd: c, n: 33, t0: t - 6 * 60 * 1000, t, dir: '内部培训-回购' } };
}

function page(o) {
  const at = o.at || '2026-11-14T15:00:00+08:00';
  const aff = +(o.aff || 150);
  const label = bridge(o.bridge);
  const mailN = /\|mail=\d+-(\d+)/.exec(label), wcN = /\|wechat=\d+-(\d+)/.exec(label);
  return `<!doctype html><html><head><meta charset="utf-8">
<style>html,body{margin:0;height:100%;background:#1e1e1e;font-family:-apple-system,sans-serif}*{transition:none!important}
.part.statusbar{position:fixed;left:0;right:0;bottom:0;height:22px;background:#007acc;color:#fff;font-size:12px;display:flex;justify-content:flex-end}
.statusbar-item{display:flex;align-items:center;padding:0 5px}.statusbar-item-label{color:inherit;cursor:pointer}</style>
${determinism(at)}
</head><body>
<div class="monaco-workbench"><div class="part statusbar" id="sb">
${o.nobridge ? '' : item(label, '♥')}${o.jump ? item('claudechan-jump', '🔔') : ''}${mailN ? item('claudechan-mail', '✉ ' + mailN[1]) : ''}${wcN ? item('claudechan-wechat', '💬 ' + wcN[1]) : ''}${item('claudechan-outlook', 'O')}${item('claudechan-wechat-open', '微')}${item('claudechan-wrap', '收')}${o.ledger ? item('claudechan-ledger|' + encodeURIComponent(JSON.stringify(LEDGER)), '¥') : ''}${o.fable ? item('claudechan-fable|' + encodeURIComponent(JSON.stringify(fableData(o))), '$') : ''}
</div></div>
<pre id="cc-log" style="display:none"></pre>
<script>
addEventListener('error', (e) => { document.getElementById('cc-log').textContent += 'error ' + e.message + ' @' + e.lineno + '\\n'; });
const _w = console.warn; console.warn = (...a) => { document.getElementById('cc-log').textContent += 'warn ' + a.join(' ') + '\\n'; _w(...a); };
// 记下哪些状态栏条目真的被点到（只在 a 上挂监听，和 VS Code 一样）
for (const a of document.querySelectorAll('a.statusbar-item-label')) a.addEventListener('click', () => { document.getElementById('cc-log').textContent += 'clicked ' + a.getAttribute('aria-label') + '\\n'; });
const d = new Date();
localStorage.setItem('claudeChan.affection', JSON.stringify({ pts: ${aff}, checkin: d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(), pokeDay: '', fed: {} }));
localStorage.setItem('claudeChan.anniv', '{}');
</script>
<script>${buildFloatScript(ROOT)}</script>
${actions('#claude-chan-float', o.act)}
</body></html>`;
}

function shot(name, o = {}) {
  const out = path.join(__dirname, 'out'); fs.mkdirSync(out, { recursive: true });
  const html = path.join(out, name + '.html'), png = path.join(out, name + '.png');
  fs.writeFileSync(html, page(o));
  const [w, h] = String(o.size || '900x600').split('x').map(Number);
  chrome(html, { png, ms: +(o.ms || 6000), w, h });
  const res = { png };
  if (o.dom) {
    const dom = chrome(html, { dom: true, ms: +(o.ms || 6000), w, h });
    const log = (/<pre id="cc-log"[^>]*>([\s\S]*?)<\/pre>/.exec(dom) || [])[1] || '';
    res.clicked = [...log.matchAll(/clicked (\S+)/g)].map((m) => m[1]);
    res.warns = [...log.matchAll(/warn (.+)/g)].map((m) => m[1]);
    res.errors = [...log.matchAll(/error (.+)/g)].map((m) => m[1]);
    res.bubble = (/<div class="cc-bubble[^"]*">([\s\S]*?)<\/div>/.exec(dom) || [])[1] || '';
    res.ledger = /id="claude-chan-ledger"/.test(dom);
    res.tipLedger = (/<div class="cc-tip-ledger">([\s\S]*?)<\/div>/.exec(dom) || [])[1] || '';
    res.found = dom.includes('id="claude-chan-float"');
  }
  return res;
}

module.exports = { shot, bridge };

if (require.main === module) {
  const a = argv(process.argv.slice(2));
  const r = shot(a._[0] || 'shot', a);
  console.log(r.png);
  if (a.dom) console.log(JSON.stringify({ found: r.found, clicked: r.clicked, warns: r.warns, errors: r.errors, bubble: r.bubble }));
}
