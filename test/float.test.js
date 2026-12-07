// npm test：在仿 VS Code 的页面里跑注入脚本，查点击和自检（要本机有 Google Chrome，每项约 4 秒）。
const test = require('node:test');
const assert = require('node:assert');
const { shot } = require('./shot');

test('平时：不报错，自检不报警', () => {
  const r = shot('t-idle', { dom: true, ms: 25000 });
  assert.ok(r.found, '她没出现');
  assert.deepStrictEqual(r.errors, []);
  assert.deepStrictEqual(r.warns, []);
});

test('别的窗口在等确认：点她 → 点到状态栏铃铛里面的 a', () => {
  const r = shot('t-jump', { dom: true, jump: 1, bridge: 'state=waiting|wait=other:demo', act: 'click@4000' });
  assert.deepStrictEqual(r.clicked, ['claudechan-jump']);
});

test('有新信：点她 → 点到信封条目', () => {
  const r = shot('t-mail', { dom: true, bridge: 'mail=1-2', act: 'click@4000' });
  assert.deepStrictEqual(r.clicked, ['claudechan-mail']);
});

test('悬停按钮的 Outlook 键 → 点到藏起来的 Outlook 条目', () => {
  const r = shot('t-ol', { dom: true, act: 'hover@3000,tap=.cc-btn.ol@4000' });
  assert.deepStrictEqual(r.clicked, ['claudechan-outlook']);
});

test('有新微信：点她 → 点到微信条目', () => {
  const r = shot('t-wechat', { dom: true, bridge: 'wechat=1-1:' + encodeURIComponent('小明') + ':' + encodeURIComponent('晚上吃饭吗') + ':0', act: 'click@4000' });
  assert.deepStrictEqual(r.clicked, ['claudechan-wechat']);
});

test('悬停按钮的微信键 → 点到藏起来的微信条目', () => {
  const r = shot('t-wc', { dom: true, act: 'hover@3000,tap=.cc-btn.wc@4000' });
  assert.deepStrictEqual(r.clicked, ['claudechan-wechat-open']);
});

test('悬停按钮的收工键 → 点到藏起来的收工条目', () => {
  const r = shot('t-wrap', { dom: true, act: 'hover@3000,tap=.cc-btn.wr@4000' });
  assert.deepStrictEqual(r.clicked, ['claudechan-wrap']);
});

test('账单：悬停卡片有本月进出，点 ¥ 键打开详细账单；没账本时没有 ¥ 键', () => {
  const r = shot('t-ledger', { dom: true, ledger: 1, act: 'hover@3000,tap=.cc-btn.lg@4000' });
  assert.ok(r.ledger, '没打开账单面板');
  assert.match(r.tipLedger, /12,000/);
  assert.deepStrictEqual(r.errors, []);
  const n = shot('t-ledger-none', { dom: true, act: 'hover@3000,tap=.cc-btn.lg@4000' });
  assert.ok(!n.ledger);
  assert.strictEqual(n.tipLedger, '');
});

test('状态栏里没有桥：20 秒后自检在 console 报', () => {
  const r = shot('t-nobridge', { dom: true, nobridge: 1, ms: 25000 });
  assert.strictEqual(r.warns.length, 1);
  assert.match(r.warns[0], /自检/);
});
