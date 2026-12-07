// Fable 计价（用户 2026-12-04 要求），Claude娘（extension.js）和哦鲸鲸（~/tools/dsh-whale-chan/lib/index.js）共用。
// Fable 走 Console API key 按量扣钱（终端 claude-fable、dsh 派活 model:"fable"），两条路都在 ~/.claude/projects/*/*.jsonl
// 留下 model=claude-fable-* 的回复和 usage。这里增量读这些文件，按 API 价算美元。
// 订阅用不了 Fable，所以 since（默认 2026-12-03，开 Console key 那天）之后的 Fable 回复都算真花钱；更早的是订阅里试用的，不算。
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');

// 每百万 token 美元：输入 / 输出 / 缓存读 / 5 分钟缓存写 / 1 小时缓存写；fast 模式 ×2。
// 缓存写是按惯例倍率（1.25× / 2× 输入价）推的，官方没查到，所以是估算，以 Console 账单为准。
const PRICE = { 'claude-fable-5-2': [8, 40, 0.2, 10, 16], 'claude-fable-5-1': [10, 50, 0.25, 12.5, 20], 'claude-fable-5': [10, 50, 0.25, 12.5, 20] };
function fableCost(model, u) {
  const p = PRICE[model] || PRICE['claude-fable-5-2'], cc = u.cache_creation || {};
  const w5 = u.cache_creation ? cc.ephemeral_5m_input_tokens || 0 : u.cache_creation_input_tokens || 0, w1 = cc.ephemeral_1h_input_tokens || 0;
  const usd = ((u.input_tokens || 0) * p[0] + (u.output_tokens || 0) * p[1] + (u.cache_read_input_tokens || 0) * p[2] + w5 * p[3] + w1 * p[4]) / 1e6;
  return u.speed === 'fast' ? usd * 2 : usd;
}

// 一次 Fable 对话跑完（2 分钟没新回复）报一句。VS Code 各窗口和 dsh 都在扫，谁先在 $TMPDIR/claude-chan/ 抢到标记谁报（同来信去重）。
const SAY_AFTER = 2 * 60 * 1000, SAY_WITHIN = 30 * 60 * 1000;
const markDir = path.join(os.tmpdir(), 'claude-chan');
function claim(sig) {
  try { fs.mkdirSync(markDir, { recursive: true }); fs.writeFileSync(path.join(markDir, 'fable-said-' + sig.replace(/[^\w.-]/g, '_')), '', { flag: 'wx' }); return true; } catch { return false; }
}

/** 返回 scan(since='YYYY-MM-DD')：有 Fable 记录时给 { today, month, total, last:{sid,usd,n,t0,t,dir}, say }，没有给 null。
 *  say = 这次该由本进程报的那次对话的签名（sid:美元），没有就是 ''。 */
function createFableScanner(root = path.join(os.homedir(), '.claude', 'projects')) {
  const files = new Map(), seen = new Set(), msgs = [], mine = new Set();
  let busy = false, lastData = null;
  return async function scan(sinceStr = '2026-12-03') {
    if (busy) return lastData;
    busy = true;
    try {
      const since = Date.parse(sinceStr + 'T00:00:00') || 0;
      for (const d of await fs.promises.readdir(root).catch(() => [])) {
        const dir = path.join(root, d);
        for (const n of await fs.promises.readdir(dir).catch(() => [])) {
          if (!n.endsWith('.jsonl')) continue;
          const f = path.join(dir, n);
          const st = await fs.promises.stat(f).catch(() => null);
          if (!st || st.mtimeMs < since) continue;
          const rec = files.get(f) || { pos: 0, rest: '' };
          if (st.size < rec.pos) { rec.pos = 0; rec.rest = ''; }
          files.set(f, rec);
          if (st.size === rec.pos) continue;
          const fh = await fs.promises.open(f, 'r');
          try {
            const buf = Buffer.alloc(st.size - rec.pos);
            await fh.read(buf, 0, buf.length, rec.pos);
            rec.pos = st.size;
            const lines = (rec.rest + buf.toString('utf8')).split('\n');
            rec.rest = lines.pop();
            for (const l of lines) {
              if (!l.includes('claude-fable') || !l.includes('"usage"')) continue;
              let o; try { o = JSON.parse(l); } catch { continue; }
              const m = o.message || {};
              if (!String(m.model || '').startsWith('claude-fable') || !m.usage) continue;
              const t = Date.parse(o.timestamp || '') || st.mtimeMs;
              const key = (m.id || '') + '|' + (o.requestId || '');
              if (t < since || seen.has(key)) continue;   // 同一次回复按内容块拆成好几行，usage 一样，只算一次
              seen.add(key);
              msgs.push({ t, usd: fableCost(m.model, m.usage), sid: o.sessionId || n.slice(0, -6), cwd: o.cwd || '' });
            }
          } finally { await fh.close(); }
        }
      }
      if (!msgs.length) return (lastData = null);
      const now = new Date(), day0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime(), mon0 = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
      let today = 0, month = 0, total = 0; const sess = new Map();
      for (const x of msgs) {
        total += x.usd; if (x.t >= mon0) month += x.usd; if (x.t >= day0) today += x.usd;
        const s = sess.get(x.sid) || { sid: x.sid, usd: 0, n: 0, t0: x.t, t: 0, cwd: x.cwd };
        s.usd += x.usd; s.n++; s.t = Math.max(s.t, x.t); s.t0 = Math.min(s.t0, x.t); sess.set(x.sid, s);
      }
      const r2 = (v) => Math.round(v * 100) / 100;
      const last = [...sess.values()].sort((a, b) => b.t - a.t)[0], age = Date.now() - last.t;
      const sig = last.sid + ':' + r2(last.usd);
      if (r2(last.usd) >= 0.01 && age >= SAY_AFTER && age <= SAY_WITHIN && !mine.has(sig) && claim(sig)) mine.add(sig);
      return (lastData = { today: r2(today), month: r2(month), total: r2(total), say: mine.has(sig) ? sig : '',
        last: { sid: last.sid.slice(0, 8), usd: r2(last.usd), n: last.n, t0: last.t0, t: last.t, dir: path.basename(last.cwd || '') } });
    } finally { busy = false; }
  };
}

module.exports = { createFableScanner, fableCost, PRICE };
