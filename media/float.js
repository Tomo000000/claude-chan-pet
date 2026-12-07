// Claude娘 浮动版：由扩展注入到 VS Code 界面（workbench.html），浮在窗口上。
// 状态来源：扩展在状态栏放了一个条目，它的 aria-label 形如 "claudechan|state=working|lang=zh|size=145|show=1|poke=3|…"。
// 这里每 500ms 读一次。只用 DOM API（VS Code 启用了 Trusted Types，不能用 innerHTML）。
// 推理强度 max 时扩展在桥里给 adult=1，她变成大人版（帧在 adult/ 下，盖过所有换装）。
// 帧图键名为 "<套装>/<帧>"，如 "maid/idle"、"xmas/wave"；某套缺的帧回落到 maid。
// 跨窗口共享的数据都放 localStorage，并且每次读改写都现读（多个窗口同时在跑）。
(function () {
  'use strict';
  const FRAMES = /*__FRAMES__*/{};
  const LINES = /*__LINES__*/{};
  const POS_KEY = 'claudeChan.float.pos';
  const AFF_KEY = 'claudeChan.affection', DIARY_KEY = 'claudeChan.diary', CARE_KEY = 'claudeChan.care', OUTFIT_KEY = 'claudeChan.outfit', ANNIV_KEY = 'claudeChan.anniv';

  // ---- 小工具 ----
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v && typeof v === 'object' ? v : d; } catch { return d; } };
  const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };
  /*__SHARED__*/   // ← media/shared.js（小工具 dayStr/pick/fmt/el/festival… 和样式 petCss），拼脚本时塞进来

  // 状态栏条目：VS Code 把 aria-label 同时设在外层 div.statusbar-item 和里面的 a.statusbar-item-label 上，
  // 点击监听只挂在 a 上——点外层 div 什么都不会发生，所以必须找 a（0.19.1 修，之前点她跳窗口/开邮件也受影响）
  const statusLink = (label) => document.querySelector(`a.statusbar-item-label[aria-label="${label}"]`) || document.querySelector(`[aria-label="${label}"] a.statusbar-item-label`);

  function boot() {
    if (!document.body || document.getElementById('claude-chan-float')) return;

    const style = document.createElement('style');
    style.textContent = petCss('#claude-chan-float', '#claude-chan-menu', { accent: '#e8743b', rgb: '232,116,59', paper: '#fff8f0', ink: '#3a2a20' }) + `
.statusbar-item:has([aria-label="claudechan-outlook"]),.statusbar-item:has([aria-label="claudechan-wechat-open"]),.statusbar-item:has([aria-label^="claudechan-ledger|"]),.statusbar-item:has([aria-label^="claudechan-fable|"]),.statusbar-item:has([aria-label="claudechan-wrap"]){display:none!important}   /* 扩展放的 Outlook / 微信 / 账单 / 收工条目只给她用，不显示 */
#claude-chan-float .cc-tip-ledger{margin-top:3px;padding-top:3px;border-top:1px dashed rgba(232,116,59,.45);font-size:11px;white-space:nowrap}
#claude-chan-float .cc-tip-ledger:empty{display:none}
#claude-chan-float .cc-tip-fable{margin-top:2px;font-size:11px;white-space:nowrap}#claude-chan-float .cc-tip-fable:empty{display:none}
#claude-chan-float .cc-tip-fable b{color:#b5651d;font-weight:600}
#claude-chan-float .cc-tip-ledger .in{color:#3a9d5d}#claude-chan-float .cc-tip-ledger .out{color:#d9534f}
#claude-chan-float .cc-btn.lg{background:#f5b301;border-color:#c98f00;color:#fff;font:700 14px/1 var(--vscode-font-family,sans-serif)}
#claude-chan-float .cc-btn.wr{background:#7c6cf0;border-color:#5a4bd0;color:#fff;font:700 13px/1 var(--vscode-font-family,sans-serif)}
#claude-chan-ledger{position:fixed;z-index:2147483600;width:290px;max-height:min(460px,calc(100vh - 16px));display:flex;flex-direction:column;
  background:var(--vscode-editorHoverWidget-background,#fff8f0);color:var(--vscode-editorHoverWidget-foreground,#3a2a20);
  border:1px solid #e8743b;border-radius:10px;box-shadow:0 6px 20px rgba(0,0,0,.35);font:12px/1.45 var(--vscode-font-family,sans-serif)}
#claude-chan-ledger .lg-h{display:flex;align-items:center;padding:8px 10px 4px;font-weight:600;font-size:13px}
#claude-chan-ledger .lg-h span{flex:1}
#claude-chan-ledger .lg-x{cursor:pointer;opacity:.6;padding:0 4px;font-size:14px}#claude-chan-ledger .lg-x:hover{opacity:1}
#claude-chan-ledger .lg-sum{display:flex;gap:6px;padding:2px 10px 6px}
#claude-chan-ledger .lg-sum>div{flex:1;text-align:center;padding:4px 0;border-radius:6px;background:rgba(232,116,59,.1)}
#claude-chan-ledger .lg-sum b{display:block;font-size:14px}
#claude-chan-ledger .lg-sum small,#claude-chan-ledger .lg-mute{opacity:.65;font-size:11px}
#claude-chan-ledger .in{color:#3a9d5d}#claude-chan-ledger .out{color:#d9534f}
#claude-chan-ledger .lg-prev{padding:0 10px 4px;text-align:center}
#claude-chan-ledger .lg-body{overflow-y:auto;padding:0 10px 6px}
#claude-chan-ledger .lg-sec{margin:6px 0 3px;font-weight:600;opacity:.8}
#claude-chan-ledger .lg-cat{display:grid;grid-template-columns:58px 1fr 64px;align-items:center;gap:6px;margin:2px 0}
#claude-chan-ledger .lg-bar{height:6px;border-radius:3px;background:rgba(232,116,59,.15);overflow:hidden}
#claude-chan-ledger .lg-bar>i{display:block;height:100%;background:#e8743b;border-radius:3px}
#claude-chan-ledger .lg-cat em,#claude-chan-ledger .lg-it em{font-style:normal;text-align:right;font-variant-numeric:tabular-nums}
#claude-chan-ledger .lg-it{display:grid;grid-template-columns:74px 1fr 64px;gap:6px;padding:3px 0;border-top:1px solid rgba(128,128,128,.15)}
#claude-chan-ledger .lg-it span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#claude-chan-ledger .lg-it small{display:block;opacity:.6;font-size:10px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#claude-chan-ledger .lg-foot{padding:5px 10px 8px;border-top:1px solid rgba(128,128,128,.2);opacity:.75;font-size:11px;white-space:pre-line}
`;
    document.head.appendChild(style);

    const root = el('div'); root.id = 'claude-chan-float';
    const fig = el('div', 'cc-fig');
    const bubble = el('div', 'cc-bubble');
    const zzz = el('div', 'cc-zzz', 'z z z');
    const tip = el('div', 'cc-tip');
    const tipHead = el('div'), tipHearts = el('div', 'cc-tip-hearts'), tipBar = el('div', 'cc-tip-bar'), tipFill = el('div'), tipPts = el('div', 'cc-tip-pts'), tipAnniv = el('div', 'cc-tip-anniv');
    const tipLedger = el('div', 'cc-tip-ledger'), tipFable = el('div', 'cc-tip-fable');
    tipBar.appendChild(tipFill); tip.append(tipHead, tipHearts, tipBar, tipPts, tipAnniv, tipLedger, tipFable);
    // 悬停按钮沿半圆排在她身下（0.19.0，用户 2026-11-14 要求）：位置在 updateBar 里按她的大小算
    const bar = el('div', 'cc-bar'), arc = el('div', 'cc-arc'); bar.appendChild(arc);
    const btns = {};
    for (const [kind, icon] of [['tea', '☕'], ['cookie', '🍪']]) {
      const b = el('div', 'cc-btn', icon); const badge = el('b'); b.appendChild(badge); bar.appendChild(b); btns[kind] = { b, badge };
      b.addEventListener('mousedown', (e) => { e.stopPropagation(); e.preventDefault(); });
      b.addEventListener('contextmenu', (e) => { e.stopPropagation(); e.preventDefault(); });
      b.addEventListener('click', (e) => { e.stopPropagation(); userAct = Date.now(); root.classList.remove('tipping'); feed(kind); updateBar(); });
    }
    // 枕头：只有穿睡衣时显示（updateBar 里切换），点了就是枕头大战
    const pillowSrc = FRAMES['props/pillow'];
    const pillowBtn = el('div', 'cc-btn gone', pillowSrc ? null : '🛏️');
    if (pillowSrc) { const im = el('img'); im.src = pillowSrc; im.alt = ''; im.draggable = false; pillowBtn.appendChild(im); }
    pillowBtn.appendChild(el('b')); bar.appendChild(pillowBtn);
    pillowBtn.addEventListener('mousedown', (e) => { e.stopPropagation(); e.preventDefault(); });
    pillowBtn.addEventListener('contextmenu', (e) => { e.stopPropagation(); e.preventDefault(); });
    pillowBtn.addEventListener('click', (e) => { e.stopPropagation(); userAct = Date.now(); root.classList.remove('tipping'); pillowFight(); });
    // Outlook：点了去点状态栏里藏起来的 claudechan-outlook 条目（扩展那边 open -b com.microsoft.Outlook）
    const olBtn = el('div', 'cc-btn ol', 'O'); const olBadge = el('b'); olBtn.appendChild(olBadge); bar.appendChild(olBtn);
    olBtn.addEventListener('mousedown', (e) => { e.stopPropagation(); e.preventDefault(); });
    olBtn.addEventListener('contextmenu', (e) => { e.stopPropagation(); e.preventDefault(); });
    olBtn.addEventListener('click', (e) => {
      e.stopPropagation(); userAct = Date.now(); hideTip();
      const b = statusLink('claudechan-mail') || statusLink('claudechan-outlook');
      if (b) { b.click(); react('happy', pick(X('mailOpen')), 1500, 'hop', 2500); }
    });
    // 微信（用户 2026-11-15 要求）：有新微信时点 claudechan-wechat（顺便收起），没有就点藏起来的 claudechan-wechat-open
    const wcBtn = el('div', 'cc-btn wc', '微'); const wcBadge = el('b'); wcBtn.appendChild(wcBadge); bar.appendChild(wcBtn);
    wcBtn.addEventListener('mousedown', (e) => { e.stopPropagation(); e.preventDefault(); });
    wcBtn.addEventListener('contextmenu', (e) => { e.stopPropagation(); e.preventDefault(); });
    wcBtn.addEventListener('click', (e) => {
      e.stopPropagation(); userAct = Date.now(); hideTip();
      const b = statusLink('claudechan-wechat') || statusLink('claudechan-wechat-open');
      if (b) { b.click(); react('happy', pick(X('wechatOpen')), 1500, 'hop', 2500); }
    });
    // 收工（用户 2026-11-27 要求）：点藏起来的 claudechan-wrap，扩展打开最近的 Claude 对话并填好 /wrap，用户按回车
    const wrBtn = el('div', 'cc-btn wr', '收'); bar.appendChild(wrBtn);
    wrBtn.addEventListener('mousedown', (e) => { e.stopPropagation(); e.preventDefault(); });
    wrBtn.addEventListener('contextmenu', (e) => { e.stopPropagation(); e.preventDefault(); });
    wrBtn.addEventListener('click', (e) => {
      e.stopPropagation(); userAct = Date.now(); hideTip();
      const b = statusLink('claudechan-wrap');
      if (b) { b.click(); react('happy', pick(X('wrapGo')), 2500, 'hop', 3500); }
    });
    // 账单（用户 2026-11-23 要求）：有账本数据时才显示，点了在她旁边打开详细账单
    const lgBtn = el('div', 'cc-btn lg gone', '¥'); lgBtn.appendChild(el('b')); bar.appendChild(lgBtn);
    lgBtn.addEventListener('mousedown', (e) => { e.stopPropagation(); e.preventDefault(); });
    lgBtn.addEventListener('contextmenu', (e) => { e.stopPropagation(); e.preventDefault(); });
    lgBtn.addEventListener('click', (e) => { e.stopPropagation(); userAct = Date.now(); hideTip(); toggleLedger(); });
    // 扒窗边时的探头图（只有头、脖子、手；底边就是扒着的边沿），按贴的边旋转
    // 每套衣服可以有自己的探头图：FRAMES['peek-<套装>/<idle|blink|happy>']，没有就用女仆的 FRAMES['peek/…']
    const peekBox = el('div', 'cc-peek'), peekSets = {};
    for (const [name, src] of Object.entries(FRAMES)) {
      const m = /^(peek(?:-[\w-]+)?)\/(idle|blink|happy)$/.exec(name); if (!m) continue;
      const im = el('img'); im.src = src; im.alt = ''; im.draggable = false; peekBox.appendChild(im);
      (peekSets[m[1]] = peekSets[m[1]] || {})[m[2]] = im;
    }
    let peekImgs = peekSets.peek || {};
    // 圆桌会议：Claude 派出子代理（分身）时，有几个就坐几个小 Claude娘 围着圆桌开会
    const meetBox = el('div', 'cc-meet'), table = el('div', 'cc-table'); table.appendChild(el('b', null, '🫖'));
    for (const x of [22, 70]) { const c = el('s', null, '☕'); c.style.left = x + '%'; table.appendChild(c); }
    meetBox.appendChild(table);
    root.append(fig, meetBox, peekBox, zzz, bubble, tip, bar);
    document.body.appendChild(root);

    const imgs = {};
    for (const [name, src] of Object.entries(FRAMES)) {
      if (name.startsWith('props/') || name.startsWith('peek') || name.startsWith('whalechan/')) continue;   // 道具、探头图、来串门的鲸鱼娘都不是换装帧
      const im = el('img'); im.src = src; im.alt = ''; im.draggable = false;
      fig.appendChild(im); imgs[name] = im;
    }

    // ---- 尺寸与位置 ----
    let size = 145;
    function applySize(px) {
      size = Math.max(60, Math.min(400, px | 0));
      const h = Math.round(size * (isAdultO(outfit) ? 1.3 : 1));   // 大人版个子高 30%
      root.style.setProperty('--cc-h', h + 'px');
      root.style.setProperty('--cc-w', Math.round(h * 204 / 240) + 'px');
      // 探头图：头和全身图里的头差不多大（全身宽的 0.8）
      // 各套探头图的头一样大（图宽 204 对应这个宽度），戴高帽子的图更高 / 更宽，按图自己的尺寸等比放
      const im = peekImgs.idle, nw = (im && im.naturalWidth) || 204, nh = (im && im.naturalHeight) || 141;
      const pw = Math.round(size * 204 / 240 * .8 * nw / 204);
      root.style.setProperty('--pk-w', pw + 'px'); root.style.setProperty('--pk-h', Math.round(pw * nh / nw) + 'px');
      clampIntoView();
    }
    function clampIntoView() {
      const w = root.offsetWidth, h = root.offsetHeight;
      if (!w) return;
      if (edge) { setEdge(edge, edgeAt); return; }
      const x0 = root.offsetLeft, y0 = root.offsetTop;
      const x = Math.min(Math.max(0, x0), innerWidth - w), y = Math.min(Math.max(0, y0), innerHeight - h);
      if (x !== x0 || y !== y0) place(x, y);
      root.classList.toggle('flip', x + w / 2 < 260);
    }
    function place(x, y) {
      root.style.left = x + 'px'; root.style.top = y + 'px'; root.style.right = 'auto'; root.style.bottom = 'auto';
      root.classList.toggle('flip', x + root.offsetWidth / 2 < 260);
    }
    // ---- 扒窗口边（用户 2026-11-11 定）：把她拖出 VS Code 窗口上/下/左/右任一条边一截再松手，她就扒在那条边的里侧，
    // 只露出头、脖子和手（探头图，按边旋转：下边原样、上边 180°、左边 90°、右边 -90°）；平时只露到眼睛，鼠标靠近或她说话时整个探出来。
    // 注入的脚本只能画在 VS Code 窗口里面，所以总是扒在里侧。edgeAt = 沿着这条边的中心位置（占窗口宽/高的比例）。
    let edge = '', edgeAt = .5, peekNear = false, talking = false;
    const hasPeek = () => !window.__trioGroup && !!(peekSets.peek && peekSets.peek.idle);   // trio-float 编队时不扒边（位置归编队管）
    /** 换衣服后换成那套的探头图：本套 → 生日睡衣用生日的 → 大人版节日装用大人版的 → 女仆 */
    function pickPeekSet() {
      const name = ['peek-' + outfit, outfit === 'bdpajama' ? 'peek-birthday' : '', isAdultO(outfit) ? 'peek-adult' : '', 'peek'].find((k) => k && peekSets[k] && peekSets[k].idle);
      const set = peekSets[name] || {};
      if (set === peekImgs) return;
      for (const im of Object.values(peekImgs)) im.classList.remove('on');
      peekImgs = set; peekCur = '';
      applySize(size); peekFace();
    }
    function setEdge(e, at = edgeAt) {
      edge = e; edgeAt = Math.min(1, Math.max(0, at));
      for (const k of ['b', 't', 'l', 'r']) root.classList.toggle('cling-' + k, e === k);
      if (e) {
        const w = root.offsetWidth, h = root.offsetHeight;   // 加了 cling 类之后是探头图的框
        const along = (len, full) => Math.min(Math.max(0, edgeAt * full - len / 2), full - len);
        if (e === 'b' || e === 't') place(along(w, innerWidth), e === 'b' ? innerHeight - h : 0);
        else place(e === 'l' ? 0 : innerWidth - w, along(h, innerHeight));
        if (e === 't' || e === 'b') root.classList.toggle('flip', root.offsetLeft + w / 2 < 260);
      }
      updPeek(); peekFace();
    }
    function updPeek() { root.classList.toggle('peek-out', !!edge && !sleeping && (peekNear || talking)); }
    /** 探头图的表情：睡着闭眼，说话时笑，平时睁眼（偶尔眨眼） */
    let peekCur = '';
    function peekFace(n) {
      n = n || (sleeping ? 'blink' : talking ? 'happy' : 'idle');
      if (n === peekCur || !peekImgs[n]) return;
      if (peekImgs[peekCur]) peekImgs[peekCur].classList.remove('on');
      peekImgs[n].classList.add('on'); peekCur = n;
    }
    function savePos() {
      try { localStorage.setItem(POS_KEY, JSON.stringify({ x: root.offsetLeft / innerWidth, y: root.offsetTop / innerHeight, edge, at: edgeAt })); } catch { }
    }
    function restorePos() {
      try {
        const p = JSON.parse(localStorage.getItem(POS_KEY) || 'null'); if (!p) return;
        if (['b', 't', 'l', 'r'].includes(p.edge) && hasPeek()) setEdge(p.edge, typeof p.at === 'number' ? p.at : p.edge === 'l' || p.edge === 'r' ? p.y + .1 : p.x + .05);
        else { setEdge(''); place(p.x * innerWidth, p.y * innerHeight); }
      } catch { }
    }
    requestAnimationFrame(() => { restorePos(); clampIntoView(); });
    addEventListener('resize', () => { restorePos(); clampIntoView(); });

    // ---- 动画状态机 ----
    let lang = 'zh', base = 'idle', current = '', curKey = '', outfit = 'maid', reactionUntil = 0, sleeping = false, workTick = 0, hugUntil = 0, taskStart = 0, waitStart = 0, waitTick = 0;
    let wx = '', wxTemp = null, particleTimer = 0;   // 天气（setWeather 里设）
    let idleSince = Date.now(), lastActivity = Date.now(), sleepAfterMs = 10 * 60 * 1000, careOn = true;
    let bubbleTimer = 0, doneTimer = 0;
    const L = () => LINES[lang] || LINES.zh;
    const X = (k) => (L()[k] || LINES.zh[k]);

    // ---- 夜里在家：靠在床头，背后的窗外按天气画月亮 / 雨 / 雪（用户 2026-11-14 要求）----
    // 夜里（21–6 点）窗口在前台就问一句在家还是办公室：在家 → 她上床靠着床头陪你、干活时从床头柜拿电脑、雨天不撑伞；
    // 在办公室 → 一切照旧（该撑伞还是撑伞）。答案按「夜」存一天（凌晨 6 点前算前一天）。
    const NIGHT_KEY = 'claudeChan.night';
    const WIN = { left: 72.1, top: 12.5, w: 16.2, h: 23.8 };   // 窗玻璃在 pajama/bed.webp 里的位置（占画面 %）；换床图要用 art 里的量法重新量
    const N = () => L().night || LINES.zh.night;
    const nightDay = () => dayStr(Date.now() - 6 * 3600 * 1000);
    let night = load(NIGHT_KEY, {}) || {};
    const nightWhere = () => (night.day === nightDay() ? night.where || '' : '');
    let bedPreview = false, bedPrevWear = '';   // 右键「夜里在家（预览）」：不管几点、答没答过都先躺上去看看
    // 必须 isPajamaO：床上帧只有睡衣套有，换成别的衣服还当自己在床上的话，show() 会去找不存在的 <套装>/bed 而整个人不显示
    const inBed = () => (bedPreview || (isPajamaTime() && nightWhere() === 'home')) && isPajamaO(outfit) && !isAdultO(outfit) && !!imgs['pajama/bed'];
    if (window.__trioGroup) setInterval(() => { try { root.toggleAttribute('data-trio-bed', inBed()); } catch { } }, 1000);   // trio-float：三只都在床上就换成卧室合照
    function toggleBedPreview() {
      if (!bedPreview) {
        if (!isPajamaO(outfit)) {                 // 没穿睡衣先换上，关预览时换回去
          bedPrevWear = (load(OUTFIT_KEY, {}).wear) || 'auto';
          wear('pajama');
          if (!isPajamaO(outfit)) return;         // 没换成功（没解锁/大人版），wear() 已经说过原因了
        }
        bedPreview = true;
      } else {
        bedPreview = false;
        if (bedPrevWear) { const w = bedPrevWear; bedPrevWear = ''; wear(w); }
      }
      react(bedPreview ? 'happy' : 'wave', pick(bedPreview ? N().preview : N().previewOff), 2600, 'swap', 4000);
      render();
    }
    let reachUntil = 0;      // 从床头柜拿电脑的那一下
    function bedFrame() {
      if (!inBed()) return '';
      if (Date.now() < reachUntil) return 'bedreach';
      return base === 'working' ? 'bedwork' : 'bed';
    }

    const winBox = el('div', 'cc-win');
    winBox.style.cssText = `left:${WIN.left}%;top:${WIN.top}%;width:${WIN.w}%;height:${WIN.h}%`;
    fig.appendChild(winBox);   // 放在帧图之后，画在窗洞上面
    const SVGNS = 'http://www.w3.org/2000/svg';
    /** 月相 0=新月 .25=上弦 .5=满月 .75=下弦。参考新月 2000-01-06 18:14 UTC，朔望月 29.530588853 天 */
    function moonAge(t = Date.now()) {
      const syn = 29.530588853, ref = Date.UTC(2000, 0, 6, 18, 14);
      return (((t - ref) / 86400000 % syn) + syn) % syn / syn;
    }
    const phaseName = (p = moonAge()) => N().phases[Math.round(p * 8) % 8];
    /** 月亮亮的那块：外缘半圆 + 终止线椭圆（k>0 是月牙，k<0 是凸月） */
    function moonPath(r, p) {
      const k = Math.cos(2 * Math.PI * p), rx = Math.abs(k) * r, waxing = p < .5;
      return `M 0 ${-r} A ${r} ${r} 0 0 ${waxing ? 1 : 0} 0 ${r} A ${rx} ${r} 0 0 ${(k > 0) === waxing ? 0 : 1} 0 ${-r} Z`;
    }
    let winKind = '';
    function updateWin() {
      const bed = !!bedFrame();
      root.classList.toggle('inbed', bed);
      const kind = !bed ? '' : (wx === 'rain' || wx === 'thunder') ? 'rain' : wx === 'snow' ? 'snow' : 'moon';
      const key = kind + (kind === 'moon' ? Math.round(moonAge() * 48) : '');   // 月相变一格才重画
      if (key === winKind) return;
      winKind = key;
      while (winBox.firstChild) winBox.removeChild(winBox.firstChild);
      if (!kind) return;
      if (kind === 'moon') {
        const svg = document.createElementNS(SVGNS, 'svg');
        svg.setAttribute('viewBox', '-11 -11 22 22');
        svg.style.cssText = 'position:absolute;left:50%;top:30%;width:44%;transform:translate(-50%,-50%);overflow:visible';
        const dark = document.createElementNS(SVGNS, 'circle');
        dark.setAttribute('r', '9'); dark.setAttribute('fill', 'rgba(255,255,255,.08)');
        const lit = document.createElementNS(SVGNS, 'path');
        lit.setAttribute('d', moonPath(9, moonAge())); lit.setAttribute('fill', '#ffeab0');
        svg.append(dark, lit); winBox.appendChild(svg);
        for (let i = 0; i < 5; i++) {
          const st = el('i');
          st.style.cssText = `left:${6 + Math.random() * 88}%;top:${8 + Math.random() * 76}%;width:1px;height:1px;background:#fff;opacity:${(.35 + Math.random() * .5).toFixed(2)}`;
          winBox.appendChild(st);
        }
      } else {
        const rain = kind === 'rain';
        for (let i = 0; i < (rain ? 16 : 12); i++) {
          const d = el('i', rain ? 'cc-drop' : 'cc-flake');
          d.style.left = (Math.random() * 100).toFixed(1) + '%';
          d.style.animationDuration = (rain ? .45 + Math.random() * .35 : 2.6 + Math.random() * 2).toFixed(2) + 's';
          d.style.animationDelay = (-Math.random() * 3).toFixed(2) + 's';
          winBox.appendChild(d);
        }
      }
    }

    // 问了没答就一直挂着（用户 2026-12-03 要求）：中途说别的话临时盖一下，说完回到这个问题；答了、别的窗口答了、或到早上 6 点才收起。
    let askOpen = false;
    function showAsk() {
      bubble.textContent = N().ask; bubble.classList.add('show'); talking = true; updPeek(); peekFace();
      const box = el('div', 'cc-ask');
      for (const w of ['home', 'office']) {
        const b = el('button', null, N()[w]);
        b.addEventListener('mousedown', (e) => { e.stopPropagation(); e.preventDefault(); });
        b.addEventListener('click', (e) => { e.stopPropagation(); userAct = Date.now(); answerNight(w); });
        box.appendChild(b);
      }
      bubble.appendChild(box);
    }
    function closeAsk() {
      if (!askOpen) return;
      askOpen = false;
      if (bubble.querySelector('.cc-ask')) { bubble.classList.remove('show'); talking = false; updPeek(); peekFace(); }
    }
    function askNight() {
      if (askOpen) return;
      askOpen = true; urgentAt = Date.now();
      holdUntil = Date.now() + HOLD_MS;
      clearTimeout(bubbleTimer); showAsk();
    }
    function answerNight(where) {
      askOpen = false;
      night = { day: nightDay(), where }; store(NIGHT_KEY, night);
      let line = pick(where === 'home' ? N().atHome : N().atOffice);
      if (where === 'home' && wx !== 'rain' && wx !== 'thunder' && wx !== 'snow') line += '\n' + fmt(pick(N().moon), { p: phaseName() });
      react(where === 'home' ? 'happy' : 'wave', line, 3000, 'hop', 6000);
      render();
    }

    function show(n) {
      if (inBed() && !String(n).startsWith('bed')) {   // 在床上时别因为说句话就蹦回站姿；床上帧找不到就维持原帧，别让她整个消失
        const bf = bedFrame();
        if (bf && [outfit + '/' + bf, 'pajama/' + bf].some((x) => imgs[x])) n = bf;
      }
      // 缺帧回落：大人版节日装 → 大人版、生日睡衣 → 睡衣，最后都回落女仆
      const k = [outfit + '/' + n, isAdultO(outfit) ? 'adult/' + n : '', isPajamaO(outfit) ? 'pajama/' + n : '', 'maid/' + n].find((x) => x && imgs[x]);
      if (!imgs[k] || curKey === k) return;
      if (imgs[curKey]) imgs[curKey].classList.remove('on');
      imgs[k].classList.add('on'); curKey = k; current = n;
    }
    // 说话排队：自动冒出来的话（问候、日记、状态、关怀…）不互相打断，前一句至少露面 HOLD_MS 再轮到下一句；
    // 主人亲手触发的（点她、喂食、菜单、命令）立刻说，并清掉排着的。userAct = 最近一次亲手操作的时刻。
    const HOLD_MS = 3800, speakQ = [];
    // 要紧的话（等你确认、做完了、出错）插队先说但不清队列（urgentAt）；干活时的碎碎念遇到排队就不说了（sayLow）。
    let userAct = 0, urgentAt = 0, holdUntil = 0, qTimer = 0;
    const byUser = () => Date.now() - userAct < 80;
    const mustWait = () => !byUser() && Date.now() - urgentAt >= 80 && Date.now() < holdUntil;
    const sayLow = (t, ms) => { if (!mustWait() && !speakQ.length) say(t, ms); };
    function enqueue(fn) {
      if (speakQ.length >= 5) speakQ.shift();
      speakQ.push(fn);
      clearTimeout(qTimer); qTimer = setTimeout(drain, Math.max(30, holdUntil - Date.now()));
    }
    function drain() {
      if (!speakQ.length) return;
      if (Date.now() < holdUntil) { clearTimeout(qTimer); qTimer = setTimeout(drain, holdUntil - Date.now() + 10); return; }
      speakQ.shift()();
      if (speakQ.length) { clearTimeout(qTimer); qTimer = setTimeout(drain, Math.max(30, holdUntil - Date.now() + 10)); }
    }
    function say(t, ms = 4200) {
      if (mustWait()) { enqueue(() => say(t, ms)); return; }
      if (byUser()) speakQ.length = 0;
      holdUntil = Date.now() + Math.min(ms, HOLD_MS);
      bubble.textContent = t; bubble.classList.add('show'); talking = true; updPeek(); peekFace();
      clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => { if (askOpen) { showAsk(); return; } bubble.classList.remove('show'); talking = false; updPeek(); peekFace(); }, ms);
    }
    function anim(c) { fig.classList.remove('hop', 'shake', 'swap'); void fig.offsetWidth; if (c) fig.classList.add(c); }
    function setSleep(on) {
      if (sleeping === on) return; sleeping = on; fig.classList.toggle('sleep', on); updPeek(); peekFace();
      if (on) { show('sleepy'); say(pick(L().sleepy), 3500); }
    }
    function react(f, line, ms, c, sayMs) {
      if (line && mustWait()) { enqueue(() => react(f, line, ms, c, sayMs)); return; }
      reactionUntil = Date.now() + ms; show(f); if (line) say(line, sayMs || Math.max(4200, ms)); anim(c); setTimeout(render, ms + 20);
    }
    function wake(withLine) {
      lastActivity = Date.now();
      if (!sleeping) return false;
      setSleep(false);
      if (withLine) { react('surprised', pick(L().wake), 2600, 'shake'); return true; }
      render(); return false;
    }
    function render() {
      const bedF = bedFrame();            // 夜里在家：靠在床头，盖过睡觉帧和撑伞
      updateWin();
      if (bedF) { show(sleeping ? 'bed-blink' : bedF); return; }
      if (sleeping) { show('sleepy'); return; }
      if (Date.now() < reactionUntil) return;
      if (Date.now() < hugUntil && isPajamaO(outfit) && imgs['pajama/pillowhug']) { show('pillowhug'); return; }
      show(base === 'working' ? (workTick % 3 === 2 ? 'thinking' : 'working')
        : base === 'waiting' ? (waitTick % 2 ? 'wave' : 'surprised') : base === 'done' ? 'tea' : idleFrame());
    }
    // 雨天/雷雨天闲着：撑伞站着，闲满 RAIN_SIT_MS 抱膝坐在伞下（2026-11-12 起整张图带伞；大人版在书桌后不撑伞）
    const RAIN_SIT_MS = 5 * 60 * 1000;
    function idleFrame() {
      if ((wx !== 'rain' && wx !== 'thunder') || isAdultO(outfit)) return 'idle';
      return Date.now() - idleSince >= RAIN_SIT_MS ? 'rainsit' : 'rainstand';
    }
    function floatText(text, delay = 0) {
      setTimeout(() => {
        const h = el('div', 'cc-heart', text);
        h.style.left = (35 + Math.random() * 30) + '%';
        root.appendChild(h); setTimeout(() => h.remove(), 1500);
      }, delay);
    }

    // ---- 亲密度 ----
    const LEVELS = [0, 30, 100, 250, 500, 1000];   // Lv.4 起每天一份小礼物 + 生日礼服；Lv.5 起每天一句悄悄话
    const hearts = (lv) => '♥'.repeat(lv + 1) + '♡'.repeat(LEVELS.length - 1 - lv);
    const POKE_DAILY_CAP = 15, FEED_DAILY_CAP = 3, DONE_GAP_MS = 60 * 1000, COMPANY_GAP_MS = 30 * 60 * 1000;
    const A = () => L().aff || LINES.zh.aff;
    const levelOf = (pts) => { let i = 0; while (i + 1 < LEVELS.length && pts >= LEVELS[i + 1]) i++; return i; };
    function loadAff() {
      let a = load(AFF_KEY, null);
      if (!a || typeof a.pts !== 'number') a = { pts: 0, streak: 0, checkin: '', pokeDay: '', pokeGain: 0, lastDoneAt: 0, lastCompanyAt: Date.now() };
      if (a.pokeDay !== dayStr()) { a.pokeDay = dayStr(); a.pokeGain = 0; a.fed = {}; }
      a.fed = a.fed || {};
      return a;
    }
    function saveAff(a) { store(AFF_KEY, a); updateTitle(a); }
    const level = () => levelOf(loadAff().pts);
    function updateTitle(a = loadAff()) {
      const lv = levelOf(a.pts), next = LEVELS[lv + 1];
      tipHead.textContent = `${A().label} Lv.${lv}「${A().levels[lv]}」`;
      tipHearts.textContent = hearts(lv);
      tipFill.style.width = (next ? Math.min(100, (a.pts - LEVELS[lv]) / (next - LEVELS[lv]) * 100) : 100) + '%';
      tipPts.textContent = next ? `${a.pts} / ${next}` : `${a.pts} ♥ MAX`;
      tipAnniv.textContent = annivTip();
      const lg = ledgerData(); tipLedger.textContent = '';
      if (lg) {
        const G = X('ledger');
        tipLedger.append(el('span', null, G.month + ' '), el('span', 'in', G.in + ' ' + money(lg.in)), el('span', null, ' · '), el('span', 'out', G.out + ' ' + money(lg.out)));
      }
      const fb = fableData(), FB = X('fable'); tipFable.textContent = '';
      if (fb && fb.month > 0) tipFable.append(el('span', null, FB.label + ' '), el('b', null, usd(fb.today)), el('span', null, ' ' + FB.today + ' · '), el('b', null, usd(fb.month)), el('span', null, ' ' + FB.month));
    }
    // ---- Fable 计价（用户 2026-12-04 要求）：extension 读 Claude 对话记录按 API 价算好，放在 claudechan-fable| 条目里 ----
    function fableData() {
      const b = document.querySelector('[aria-label^="claudechan-fable|"]');
      if (!b) return null;
      try { return JSON.parse(decodeURIComponent(b.getAttribute('aria-label').slice('claudechan-fable|'.length))); } catch { return null; }
    }
    function usd(v) { v = +v || 0; return '$' + (v > 0 && v < 0.01 ? '<0.01' : v.toFixed(2)); }
    // 一次 Fable 对话跑完（2 分钟没新回复）报一句花了多少：extension 抢到标记（VS Code 各窗口和哦鲸鲸只有一个报）才给 say；
    // 本窗口再用 localStorage 记一下，同一次只报一次
    const FABLE_SAID_KEY = 'claudeChan.fableSaid';
    function fableTick() {
      const fb = fableData(), l = fb && fb.last, sig = fb && fb.say;
      if (!sig || !l || sleeping || mustWait()) return;
      if ((load(FABLE_SAID_KEY, {}) || {}).sig === sig) return;
      store(FABLE_SAID_KEY, { sig });
      const mins = Math.max(1, Math.round((l.t - l.t0) / 60000));
      react(l.usd >= 5 ? 'surprised' : 'wave', fmt(pick(l.usd >= 5 ? X('fable').big : X('fable').done), { cost: usd(l.usd), today: usd(fb.today), month: usd(fb.month), n: l.n, min: mins, dir: l.dir || '' }), 2600, '', 6500);
    }
    // ---- 账单 ----
    function ledgerData() {
      const b = document.querySelector('[aria-label^="claudechan-ledger|"]');
      if (!b) return null;
      try { return JSON.parse(decodeURIComponent(b.getAttribute('aria-label').slice('claudechan-ledger|'.length))); } catch { return null; }
    }
    // 卡片居中在她头顶，贴窗边时会出界：量一下往里挪
    function fitTip() {
      tip.style.marginLeft = '0px';
      const r = tip.getBoundingClientRect();
      const dx = r.left < 4 ? 4 - r.left : r.right > innerWidth - 4 ? innerWidth - 4 - r.right : 0;
      tip.style.marginLeft = dx + 'px';
    }
    function money(v) { return '¥' + (Math.round((+v || 0) * 100) / 100).toLocaleString('zh-CN', { maximumFractionDigits: 2 }); }
    let ledgerBox = null;
    function closeLedger() { if (ledgerBox) { ledgerBox.remove(); ledgerBox = null; } }
    function toggleLedger() {
      if (ledgerBox) { closeLedger(); return; }
      const d = ledgerData(), G = X('ledger');
      if (!d) { react('surprised', G.none, 2000, ''); return; }
      const box = el('div'); box.id = 'claude-chan-ledger';
      const stop = (e) => e.stopPropagation();
      box.addEventListener('mousedown', stop); box.addEventListener('click', stop); box.addEventListener('contextmenu', stop);
      const h = el('div', 'lg-h'); h.append(el('span', null, fmt(G.title, { m: +d.m.slice(5) })));
      const x = el('div', 'lg-x', '×'); x.addEventListener('click', closeLedger); h.append(x);
      const cell = (label, v, cls) => { const c = el('div'); c.append(el('small', null, label), el('b', cls, money(v))); return c; };
      const sum = el('div', 'lg-sum');
      sum.append(cell(G.in, d.in, 'in'), cell(G.out, d.out, 'out'), cell(G.net, d.in - d.out, d.in - d.out >= 0 ? 'in' : 'out'));
      const prev = el('div', 'lg-prev lg-mute', fmt(G.prev, { in: money(d.prev.in), out: money(d.prev.out) }));
      const body = el('div', 'lg-body');
      const cats = d.cats.filter((c) => c[1] > 0);
      if (cats.length) {
        body.append(el('div', 'lg-sec', G.cats));
        const top = cats[0][1];
        for (const [name, amt, n] of cats) {
          const row = el('div', 'lg-cat'), barEl = el('div', 'lg-bar'), fill = el('i');
          fill.style.width = Math.max(3, amt / top * 100) + '%'; barEl.append(fill);
          row.append(el('span', null, name), barEl, el('em', null, money(amt)));
          row.dataset.n = n; body.append(row);
        }
      }
      body.append(el('div', 'lg-sec', fmt(G.recent, { n: d.n })));
      if (!d.items.length) body.append(el('div', 'lg-mute', G.empty));
      for (const [t, kind, amt, mer, cat, via] of d.items) {
        const row = el('div', 'lg-it'), mid = el('span', null, mer || kind);
        mid.append(el('small', null, [cat, kind !== G.kExpense && mer ? kind : '', via].filter(Boolean).join(' · ')));
        const sign = kind === G.kIncome || kind === G.kRefund ? '+' : kind === G.kExpense ? '-' : '';
        row.append(el('span', 'lg-mute', t), mid, el('em', sign === '+' ? 'in' : sign === '-' ? 'out' : 'lg-mute', sign + money(amt).slice(1)));
        body.append(row);
      }
      const notes = [];
      if (d.err) notes.push(G.err); else if (d.stale) notes.push(G.stale);
      if (d.pend) notes.push(fmt(G.pend, { n: d.pend }));
      notes.push(G.hint);
      box.append(h, sum, prev, body, el('div', 'lg-foot', notes.join('\n')));
      document.body.appendChild(box); ledgerBox = box;
      // 放在她旁边：左边放得下放左边，否则放右边；底边和她对齐
      const r = root.getBoundingClientRect(), b = box.getBoundingClientRect();
      const left = r.left - b.width - 8 >= 4 ? r.left - b.width - 8 : Math.min(r.right + 8, innerWidth - b.width - 4);
      box.style.left = Math.max(4, left) + 'px';
      box.style.top = Math.max(4, Math.min(r.bottom - b.height, innerHeight - b.height - 4)) + 'px';
      show('happy'); anim('hop'); setTimeout(() => { if (!talking) show(idleFrame()); }, 1500);   // 不说话：气泡会被面板挡住
    }
    /** 加分。mutate 可在同一次读改写里顺便改别的字段，返回 false 表示这次不加。 */
    function gain(n, mutate) {
      const a = loadAff(), before = levelOf(a.pts);
      if (mutate && mutate(a) === false) return false;
      a.pts += n; saveAff(a);
      if (n) floatText('♥ +' + n);
      const after = levelOf(a.pts);
      if (after > before) setTimeout(() => {
        const unlock = Object.keys(UNLOCK).filter((o) => UNLOCK[o] === after && hasOutfit(o)).map((o) => X('outfits').names[o]);
        react('happy', fmt(A().levelUp, { lv: after, name: A().levels[after] }) + (unlock.length ? '\n' + fmt(X('outfits').unlocked, { names: unlock.join('、') }) : '') + ((A().perks || {})[after] ? '\n' + A().perks[after] : ''), 4500, 'hop', 7000);
        for (let i = 0; i < 5; i++) floatText('♥', i * 160);
        updateOutfit(false);
      }, 900);
      return true;
    }
    function showAffection() {
      const a = loadAff(), lv = levelOf(a.pts), next = LEVELS[lv + 1];
      wake(false);
      react('happy', fmt(next ? A().status : A().statusMax, { hearts: hearts(lv), lv, name: A().levels[lv], pts: a.pts, next }), 4500, 'hop');
    }
    function resetAffection() {
      try { localStorage.removeItem(AFF_KEY); } catch { }
      saveAff(loadAff());
      react('surprised', A().reset, 3000, 'shake');
      updateOutfit(false);
    }

    // ---- 生日 / 纪念日 ----
    // 日期由扩展设置经桥传来（dates=met:2026-11-11,me:…,partner:…）。met 既是相识纪念日也是她的生日。
    // 当天庆祝（加分每天每项一次，跨窗口用 localStorage 去重）；提前几天提醒；相识满 100 天等整数日也庆祝。
    const MILESTONES = [100, 200, 300, 500, 1000, 1500, 2000, 3000];
    const REMIND = { partner: [7, 3, 1], me: [3, 1], met: [3, 1] };
    const BONUS = { met: 10, me: 10, days: 5 };
    let dates = {}, datesRaw = '';
    function setDates(raw) {
      datesRaw = raw; dates = {};
      for (const kv of raw.split(',')) { const m = /^(\w+):(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(kv); if (m) dates[m[1]] = { y: +m[2], m: +m[3] - 1, d: +m[4] }; }
    }
    const day0 = (now = new Date()) => new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dayGap = (a, b) => Math.round((a - b) / 86400000);
    /** 相识第几天（当天算第 1 天）；没设或还没到返回 0 */
    function knownDay() { const p = dates.met; if (!p) return 0; const n = dayGap(day0(), new Date(p.y, p.m, p.d)) + 1; return n > 0 ? n : 0; }
    /** 各纪念日的下一次：{id, days(还有几天，0=今天), years(到那天满几年), m, d}，按远近排序；相识第 100 天等整数日另加 {id:'days', days:0, n} */
    function events() {
      const t0 = day0(), out = [];
      for (const id of ['met', 'me', 'partner']) {
        const p = dates[id]; if (!p) continue;
        let next = new Date(t0.getFullYear(), p.m, p.d);
        if (next < t0) next = new Date(t0.getFullYear() + 1, p.m, p.d);
        if (next.getFullYear() < p.y) continue;
        out.push({ id, days: dayGap(next, t0), years: next.getFullYear() - p.y, m: p.m + 1, d: p.d });
      }
      const k = knownDay();
      if (MILESTONES.includes(k)) out.push({ id: 'days', days: 0, n: k });
      return out.sort((a, b) => a.days - b.days);
    }
    function markSaid(id) {
      const s = load(ANNIV_KEY, {});
      if (s.day !== dayStr()) { s.day = dayStr(); s.said = []; }
      if (s.said.includes(id)) return false;
      s.said.push(id); store(ANNIV_KEY, s); return true;
    }
    const wasSaid = (id) => { const s = load(ANNIV_KEY, {}); return s.day === dayStr() && (s.said || []).includes(id); };
    function annivLine(e) {
      const N = X('anniv');
      if (e.id === 'met') return e.years ? fmt(N.met, { n: e.years }) : N.metFirst;
      if (e.id === 'me') return fmt(N.me, { n: e.years });
      if (e.id === 'days') return fmt(N.days, { n: e.n });
      return N.partner;
    }
    function celebrate(list) {
      wake(false);
      react('happy', list.map(annivLine).join('\n\n'), 6000, 'hop', 6500);
      ['🎂', '🎉', '✨', '♥', '🎉', '✨'].forEach((t, i) => floatText(t, i * 220));
      for (const e of list) if (markSaid(e.id) && BONUS[e.id]) setTimeout(() => gain(BONUS[e.id]), 1200);
    }
    /** 提前提醒（每项每天一次）；返回说完大约要多久 */
    function remindSoon(evs, delay = 0) {
      const N = X('anniv');
      for (const e of evs) {
        if (!(REMIND[e.id] || []).includes(e.days) || !markSaid('soon-' + e.id)) continue;
        const line = e.days === 1 ? N.tomorrow[e.id] : fmt(N.soon[e.id], { n: e.days });
        setTimeout(() => react('wave', line, 3000, '', 6500), delay); delay += 7000;
      }
      return delay;
    }
    /** 窗口一直开着跨过零点时补上庆祝和提醒；只在有焦点的窗口里说 */
    function annivTick() {
      if (!greeted || sleeping || !document.hasFocus() || Date.now() < reactionUntil) return;
      const evs = events(), fresh = evs.filter((e) => e.days === 0 && !wasSaid(e.id));
      if (fresh.length) celebrate(fresh); else remindSoon(evs);
    }
    function annivTip() {
      const N = X('anniv'), k = knownDay(), parts = [];
      if (k) parts.push(fmt(N.since, { n: k }));
      const e = events().find((x) => x.id !== 'days' && x.days <= 30);
      if (e) parts.push('🎂 ' + fmt(e.days ? N.inDays : N.today, { name: N.names[e.id], n: e.days }));
      return parts.join('\n');
    }
    function showAnniv() {
      wake(false);
      const N = X('anniv'), k = knownDay(), evs = events().filter((e) => e.id !== 'days');
      if (!evs.length) { react('surprised', N.none, 3000, ''); return; }
      const rows = evs.map((e) => fmt(e.days ? N.inDays : N.today, { name: N.names[e.id], n: e.days }) + (e.days ? fmt(N.date, { m: e.m, d: e.d }) : ''));
      react('happy', [N.head].concat(k ? [fmt(N.since, { n: k })] : [], rows).join('\n'), 3000, 'hop', 9000);
    }

    // ---- 小日记：按天记录（陪伴时长、Claude 干活时长、完成轮数、摸头、喂食）----
    function diaryAdd(field, n = 1, gate) {
      const d = load(DIARY_KEY, { days: {} }); d.days = d.days || {};
      const now = Date.now();
      if (gate) { if (now - (d[gate.key] || 0) < gate.ms) return; d[gate.key] = now; }
      const k = dayStr(); const day = d.days[k] = d.days[k] || {};
      day[field] = (day[field] || 0) + n;
      const keys = Object.keys(d.days); if (keys.length > 40) for (const old of keys.sort((x, y) => new Date(x) - new Date(y)).slice(0, keys.length - 40)) delete d.days[old];
      store(DIARY_KEY, d);
    }
    function dur(sec) {
      const D = X('diary'), h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
      return h ? fmt(D.hm, { h, m }) : fmt(D.m, { m: Math.max(1, m) });
    }
    function diaryText(day) {
      const D = X('diary'), parts = [];
      if (day.active >= 60) parts.push(fmt(D.active, { t: dur(day.active) }));
      if (day.work >= 60) parts.push(fmt(D.work, { t: dur(day.work) }));
      if (day.done) parts.push(fmt(D.done, { n: day.done }));
      if (day.big) parts.push(fmt(D.big, { n: day.big }));
      if (day.commits) parts.push(fmt(D.commits, { n: day.commits }));
      if (day.meets) parts.push(fmt(D.meets, { n: day.meets }));
      if (day.pokes) parts.push(fmt(D.pokes, { n: day.pokes }));
      if (day.tea) parts.push(fmt(D.tea, { n: day.tea }));
      if (day.cookie) parts.push(fmt(D.cookie, { n: day.cookie }));
      if (day.pillows) parts.push(fmt(D.pillows, { n: day.pillows }));
      if (day.errs) parts.push(fmt(D.errs, { n: day.errs }));
      return parts.length ? parts.join(D.sep) + D.end : '';
    }
    /** 最近一天（今天之前）有记录的日记；返回 [日期, 那天] */
    function lastDiary() {
      const d = load(DIARY_KEY, { days: {} }), today = dayStr();
      const keys = Object.keys(d.days || {}).filter((k) => k !== today).sort((x, y) => new Date(y) - new Date(x));
      for (const k of keys) if (diaryText(d.days[k])) return [k, d.days[k]];
      return null;
    }
    function whenText(k) {
      const D = X('diary');
      if (k === dayStr(Date.now() - 86400000)) return D.yesterday;
      const [, m, dd] = k.split('-'); return fmt(D.onDay, { m, d: dd });
    }
    function showDiary() {
      wake(false);
      const D = X('diary'), d = load(DIARY_KEY, { days: {} }), today = (d.days || {})[dayStr()] || {};
      const t = diaryText(today), last = lastDiary();
      let text = t ? D.todayHead + '\n' + t : D.empty;
      if (last) text += '\n\n' + fmt(D.head, { when: whenText(last[0]) }) + '\n' + diaryText(last[1]);
      react('happy', text, 3000, 'hop', 9000);
    }

    /** 翻日记：有记录的日子（新的在前，不含今天，最多 14 天） */
    function pastDiaryDays() {
      const d = load(DIARY_KEY, { days: {} }).days || {}, today = dayStr();
      return Object.keys(d).filter((k) => k !== today && diaryText(d[k])).sort((x, y) => new Date(y) - new Date(x)).slice(0, 14);
    }
    function showDiaryDay(k) {
      wake(false);
      const day = (load(DIARY_KEY, { days: {} }).days || {})[k];
      if (day) react('happy', fmt(X('diary').head, { when: whenText(k) }) + '\n' + diaryText(day), 3000, 'hop', 9000);
    }

    /** 周报：最近 7 天（含今天）或今天之前的 7 天 */
    function weekly(includeToday) {
      const D = X('diary'), days = load(DIARY_KEY, { days: {} }).days || {}, sum = {};
      let n = 0, best = null;
      for (let i = 0; i < 7; i++) {
        const k = dayStr(Date.now() - (i + (includeToday ? 0 : 1)) * 86400000), day = days[k]; if (!day) continue;
        n++; for (const [f, v] of Object.entries(day)) sum[f] = (sum[f] || 0) + v;
        if ((day.active || 0) > (best ? best[1] : 59)) best = [k, day.active];
      }
      const t = diaryText(sum); if (!t) return '';
      return fmt(includeToday ? D.weekHead : D.lastWeekHead, { n }) + '\n' + t + (best && n > 1 ? '\n' + fmt(D.best, { when: whenText(best[0]), t: dur(best[1]) }) : '');
    }
    function showWeekly() { wake(false); react('happy', weekly(true) || X('diary').empty, 3000, 'hop', 12000); }

    // ---- 换装 ----
    const UNLOCK = { pajama: 2, xmas: 3, newyear: 3, halloween: 3, thanksgiving: 3, birthday: 4 };   // 手动穿需要的亲密度等级
    const hasOutfit = (o) => o === 'maid' || !!imgs[o + '/idle'];
    const isBirthday = () => events().some((e) => e.days === 0 && (e.id === 'met' || e.id === 'me'));
    const isNight = (h = new Date().getHours()) => h >= 23 || h < 6;
    const isPajamaTime = (h = new Date().getHours()) => h >= 21 || h < 6;   // 用户 2026-11-11 要求 21 点换睡衣
    let firstOutfit = true, adult = false;
    function wantedOutfit() {
      const lv = level(), fest = festival(), manual = (load(OUTFIT_KEY, {}).wear) || 'auto';
      // 晚上睡衣优先，盖过节日装和白天选的衣服（用户 2026-11-23 报：换上节日装后晚上不换睡衣）；只有今晚亲手选的衣服照穿到天亮
      const tonight = manual !== 'auto' && load(OUTFIT_KEY, {}).night === nightDay();
      const sleepy = isPajamaTime() && lv >= UNLOCK.pajama && !tonight;
      if (adult && hasOutfit('adult')) {   // 推理强度 max：大人版，盖过换装；碰上节日（或手动选了节日装）有大人版节日装就穿
        const night = isPajamaTime() && lv >= UNLOCK.pajama ? 'pajama' : '';   // 大人版也会在晚上换睡衣（和 Q 版一样睡衣优先）
        const f = (sleepy ? [night, fest, manual] : [fest, manual, night]).find((x) => x && hasOutfit('adult-' + x));
        return f ? 'adult-' + f : 'adult';
      }
      if (isBirthday() && hasOutfit('birthday') && (manual === 'auto' || manual === 'birthday')) {
        // 生日当晚到了换睡衣的点：穿睡衣，但头上还戴着生日的皇冠和蝴蝶结（用户 2026-11-11 要求）
        if (isPajamaTime() && lv >= UNLOCK.pajama && hasOutfit('bdpajama')) return 'bdpajama';
        return 'birthday';
      }   // 她的生日 / 主人生日
      if (sleepy && hasOutfit('pajama')) return 'pajama';
      if (manual !== 'auto' && hasOutfit(manual) && (manual === 'maid' || lv >= UNLOCK[manual] || manual === fest)) return manual;
      if (fest && hasOutfit(fest)) return fest;
      if (isPajamaTime() && lv >= UNLOCK.pajama && hasOutfit('pajama')) return 'pajama';
      return 'maid';
    }
    function updateOutfit(withLine = true) {
      const o = wantedOutfit();
      if (o === outfit) return;
      const prev = outfit, O = X('outfits');
      outfit = o; const n = current || 'idle'; curKey = ''; current = '';
      for (const im of Object.values(imgs)) im.classList.remove('on');
      show(n);
      if (isAdultO(prev) !== isAdultO(o)) applySize(size);
      pickPeekSet();
      if (!isPajamaO(o)) hugUntil = 0;
      updateBar();
      if (withLine && !firstOutfit) { const toA = isAdultO(o), fromA = isAdultO(prev);
        react(toA ? 'wave' : 'happy', pick(fromA && !toA ? O.adultOff : (O.changed[o] || O.changed[toA ? 'adult' : 'maid'])), 2600, 'swap', 5000); for (let i = 0; i < 5; i++) floatText('✨', i * 110); }
    }
    function wear(o) {
      const O = X('outfits');
      if (o !== 'auto' && o !== 'maid') {
        if (!hasOutfit(o)) return;
        if (level() < UNLOCK[o] && festival() !== o && !(o === 'birthday' && isBirthday())) {
          react('surprised', fmt(O.locked, { name: O.names[o], lv: UNLOCK[o], lvName: A().levels[UNLOCK[o]] }), 2600, 'shake');
          return;
        }
      }
      store(OUTFIT_KEY, o !== 'auto' && isPajamaTime() ? { wear: o, night: nightDay() } : { wear: o });   // 晚上亲手选的记下是哪一晚
      if (isAdultO(outfit)) { const was = outfit; updateOutfit(true); if (outfit === was) react('wave', O.adultBusy, 2600, ''); return; }
      const before = outfit; updateOutfit(true);
      if (outfit === before) react('happy', o === 'auto' ? O.autoOn : pick(O.changed[outfit]), 2400, 'hop');
    }

    // ---- 喂食 ----
    function feed(kind) {   // 'tea' | 'cookie'
      if (wake(true)) return;
      const F = X('feed')[kind];
      const ok = gain(2, (a) => { if ((a.fed[kind] || 0) >= FEED_DAILY_CAP) return false; a.fed[kind] = (a.fed[kind] || 0) + 1; });
      if (ok) { diaryAdd(kind); floatText(kind === 'tea' ? '☕' : '🍪'); }
      if (ok) react(kind === 'tea' ? 'drink' : 'cookie', pick(F.yum), 3600, '');
      else react('surprised', pick(F.full), 2600, 'shake');
    }

    // ---- 枕头大战（用户 2026-11-11 要求：只在穿睡衣时，悬停按钮栏里有枕头）----
    // 主人扔枕头 → 砸中她 → 她扔回来 → 抱着枕头一阵子（HUG_MS）；短时间连扔好几次她就认输，抱得更久
    const HUG_MS = 30 * 1000, SURRENDER_N = 4, SURRENDER_WINDOW_MS = 40 * 1000;
    let pillowBusy = false; const recentPillows = [];
    function pillowEl() {
      if (!pillowSrc) return null;
      const p = el('img', 'cc-pillow'); p.src = pillowSrc; p.alt = ''; p.draggable = false;
      p.style.width = Math.round(size * .3) + 'px'; root.appendChild(p); return p;
    }
    function fly(p, frames, ms, easing, done) {
      if (!p || !p.animate) { if (p) p.remove(); done && done(); return; }
      const a = p.animate(frames, { duration: ms, easing, fill: 'forwards' });
      a.onfinish = () => { p.remove(); done && done(); };
    }
    function hugPillow(line, ms) {
      pillowBusy = false;
      hugUntil = Date.now() + ms;
      react('pillowhug', line, 1500, '', 4200);
      setTimeout(render, ms + 20);
    }
    function pillowFight() {
      if (pillowBusy || !isPajamaO(outfit) || !imgs['pajama/pillowhit']) return;
      if (wake(true)) return;
      pillowBusy = true; setTimeout(() => { pillowBusy = false; }, 6000);   // 保险：中途出岔子也别卡死
      const P = X('pillow'), now = Date.now(), wasHugging = now < hugUntil;
      recentPillows.push(now); while (recentPillows.length && now - recentPillows[0] > SURRENDER_WINDOW_MS) recentPillows.shift();
      hugUntil = 0;
      const H = fig.offsetHeight || size, w = Math.round(size * .3), face = H * .2 - w * .4;
      // 1. 枕头从按钮栏转着飞到她脸上
      fly(pillowEl(), [
        { transform: `translate(-50%, ${H + 6}px) rotate(-25deg) scale(1.15)` },
        { transform: `translate(-50%, ${face}px) rotate(190deg) scale(.95)` },
      ], 420, 'cubic-bezier(.3,.7,.5,1)', () => {
        diaryAdd('pillows');
        react('pillowhit', pick(wasHugging ? P.sneak : P.hit), 1300, 'shake', 1800);
        floatText('💥');
        gain(1, (a) => { if (a.pokeGain >= POKE_DAILY_CAP) return false; a.pokeGain++; });
        setTimeout(() => {
          if (!isPajamaO(outfit)) { pillowBusy = false; render(); return; }
          if (recentPillows.length >= SURRENDER_N) {   // 认输：不扔了，抱着枕头躲起来
            recentPillows.length = 0;
            hugPillow(pick(P.surrender), HUG_MS * 2); return;
          }
          // 2. 举起枕头扔回来（朝屏幕外的主人飞，越飞越大）
          react('pillowthrow', pick(P.back), 700, 'hop', 1800);
          setTimeout(() => {
            fly(pillowEl(), [
              { transform: `translate(-50%, ${-w * .35}px) rotate(0deg) scale(1)`, opacity: 1 },
              { transform: `translate(-60%, ${H * .35}px) rotate(-20deg) scale(2.4)`, opacity: 1, offset: .75 },
              { transform: `translate(-65%, ${H * .5}px) rotate(-28deg) scale(3)`, opacity: 0 },
            ], 600, 'ease-in');
            react('happy', '', 700, 'hop');
            // 3. 扔完了：抱着枕头一阵子
            setTimeout(() => { if (isPajamaO(outfit)) hugPillow(pick(P.hug), HUG_MS); else { pillowBusy = false; render(); } }, 690);
          }, 600);
        }, 1300);
      });
    }

    // ---- 送文件（agent-bridge 第 4 步，用户 2026-11-12 改成串门）：桥 relay=<序号>-<catch|back>:<do|review> ----
    // 她本人会去 dsh 串门（鲸鱼娘那边画她）：派活时这边先躲起来，dsh 那边接完活约 5 秒后抱着文件夹回来；
    // 做完时这边先说"送过去"、躲起来（这时 dsh 那边她出现递文件），过一会儿回来。两边不会同时有两个她。
    const RELAY = {
      zh: { catchDo: ['从哦鲸鲸那接活回来啦～开始干活！'], catchReview: ['从哦鲸鲸那接了成品～开始复核！', '拿到啦，我仔细检查一下～'],
        backDo: ['做完啦，我给哦鲸鲸送过去～'], backReview: ['复核完了，我送去给哦鲸鲸～'], home: ['送到啦～我回来了', '交给哦鲸鲸啦～'] },
      ja: { catchDo: ['クジラちゃんからお仕事をもらってきました～始めます！'], catchReview: ['クジラちゃんの成果物、チェックします～'],
        backDo: ['できました、クジラちゃんに届けてきます～'], backReview: ['チェック完了、クジラちゃんに届けてきます～'], home: ['届けてきました～ただいま'] },
      en: { catchDo: ['Got a job from Whale-chan~ Starting now!'], catchReview: ['Got Whale-chan\'s work~ Reviewing it now!', 'Got it, let me check carefully~'],
        backDo: ['Done, taking it to Whale-chan~'], backReview: ['Review done, taking it to Whale-chan~'], home: ['Delivered~ I\'m back', 'Handed it to Whale-chan~'] },
    };
    const poseOr = (n, alt) => (isAdultO(outfit) && !imgs[outfit + '/' + n] && !imgs['adult/' + n] ? alt : n);
    let relayTimers = [];
    const laterR = (ms, fn) => relayTimers.push(setTimeout(fn, ms));
    function away(ms, back) {   // 去 dsh 串门：淡出，ms 后淡入
      root.style.transition = 'opacity .35s'; root.style.opacity = '0';
      laterR(ms, () => { root.style.opacity = ''; laterR(400, () => { root.style.transition = ''; }); back && back(); });
    }
    function onRelay(v) {
      const [what, kind] = v.split(':'), R = RELAY[lang] || RELAY.zh, rv = kind === 'review';
      relayTimers.forEach(clearTimeout); relayTimers = []; root.style.opacity = ''; root.style.transition = '';
      wake(false); urgentAt = Date.now(); userAct = Date.now();
      if (what === 'catch') {
        away(5400, () => { urgentAt = Date.now(); react(poseOr('catch', 'happy'), pick(rv ? R.catchReview : R.catchDo), 2600, 'hop', 4500); });
      } else {
        react(poseOr('send', 'wave'), pick(rv ? R.backReview : R.backDo), 1800, 'hop', 2000);
        laterR(1900, () => away(5200, () => { urgentAt = Date.now(); react('happy', pick(R.home), 1800, 'hop', 3500); }));
      }
    }

    // ---- 反向送文件（Claude 派活给 dsh，2026-11-12 定）：桥 dshjob=<序号>-<send|back>:<dsh窗口中心x> ----
    // send：Claude 把活派给 dsh 了——哦鲸鲸从 dsh 窗口所在的那一侧冒出来，她把文件夹递过去（send），
    //   哦鲸鲸接住（catch）说一句，噗地走了（这时 dsh 那边的她正在淡出，两边不会同时有两个她）。
    // back：dsh 做完了——等 1.9 秒（dsh 那边先说完"送过去"），哦鲸鲸抱着文件夹出现，递过来（send），
    //   她接住（catch）说"收到，我来复核"，哦鲸鲸走掉。
    const RELAY_DSH = {
      zh: { give: ['这批交给你啦，哦鲸鲸～', '这个拜托你啦！', '活来啦，接住～'],
        take: ['哦鲸鲸：收到～我回去做啦', '哦鲸鲸：接到啦，这就去～'],
        back: ['哦鲸鲸：做好啦，给 Claude娘～', '哦鲸鲸：成品在这，交给你复核～'],
        home: ['收到，我来复核～', '收到啦，我仔细看看～'] },
      ja: { give: ['これ、お願いします～', 'お仕事です、受け取って～'],
        take: ['クジラちゃん：了解です、がんばります～', 'クジラちゃん：受け取りました～'],
        back: ['クジラちゃん：できました、どうぞ～', 'クジラちゃん：これ、チェックお願いします～'],
        home: ['届いた、チェックします～', '受け取りました～'] },
      en: { give: ['This batch is yours, Whale-chan~', 'Please take care of this!', 'Job incoming, catch~'],
        take: ['Whale-chan: Got it~ heading back to work', 'Whale-chan: Received, on my way~'],
        back: ['Whale-chan: Done, here you go Claude-chan~', 'Whale-chan: Here\'s the result, please review~'],
        home: ['Got it, I\'ll review~', 'Received, let me take a careful look~'] },
    };
    let dshTimers = [], dshVisitor = null, dshSide = 'r';
    const laterD = (ms, fn) => dshTimers.push(setTimeout(fn, ms));
    /** dsh 窗口在她的哪一侧：拿 dsh 窗口中心 x 和她自己在屏幕上的中心比 */
    function dshSideOf(dx) {
      if (dx === '' || dx === undefined || !Number.isFinite(+dx)) return 'r';
      const r = root.getBoundingClientRect(), me = (window.screenX || 0) + r.left + r.width / 2;
      return +dx < me ? 'l' : 'r';
    }
    function dshVisitorEl() {
      const v = el('div', 'cc-visit'), ims = {};
      for (const n of ['idle', 'wave', 'send', 'catch', 'happy']) {
        const src = FRAMES['whalechan/' + n]; if (!src) continue;
        const im = el('img'); im.src = src; im.alt = ''; im.draggable = false; v.appendChild(im); ims[n] = im;
      }
      if (!ims.idle) return null;
      v.style.left = dshSide === 'l' ? '18%' : '82%'; v.style.bottom = '0%';   // puff 按内联 left/bottom 定位
      // 鲸鱼娘的 send 帧朝右递：站在右边（递给左边的 Claude娘）时翻转
      return { el: v, show: (n) => { const k = ims[n] ? n : 'idle'; v.classList.toggle('flip', k === 'send' && dshSide === 'r'); for (const [x, im] of Object.entries(ims)) im.classList.toggle('on', x === k); } };
    }
    function dshVisitIn(pose) {
      dshVisitOut(true);
      if (edge || !(dshVisitor = dshVisitorEl())) return false;
      dshVisitor.show(pose); meetBox.appendChild(dshVisitor.el);   // 不加 .on：那会把圆桌和茶壶也显示出来
      nudgeForMeet(1.35); requestAnimationFrame(() => dshVisitor && dshVisitor.el.classList.add('in')); puff(dshVisitor.el);
      return true;
    }
    function dshVisitOut(now) {
      const v = dshVisitor; dshVisitor = null; root.classList.remove('give-l');
      if (!v) return;
      if (now) { v.el.remove(); } else { puff(v.el); v.el.classList.add('out'); setTimeout(() => v.el.remove(), 400); }
      if (!minis.size) nudgeForMeet(0);
    }
    function onDshJob(v) {
      const [what, dx] = v.split(':'), R = RELAY_DSH[lang] || RELAY_DSH.zh;
      dshSide = dshSideOf(dx);
      dshTimers.forEach(clearTimeout); dshTimers = []; root.style.opacity = ''; root.style.transition = '';
      wake(false); urgentAt = Date.now(); userAct = Date.now();
      if (what === 'send') {
        const here = dshVisitIn('wave');
        if (!here) { react(poseOr('send', 'wave'), pick(R.give), 1800, 'hop', 2000); return; }
        if (dshSide === 'l') root.classList.add('give-l');
        react(poseOr('send', 'wave'), pick(R.give), 1800, 'hop', 1800);
        laterD(1300, () => dshVisitor && dshVisitor.show('catch'));
        laterD(1500, () => { urgentAt = Date.now(); say(pick(R.take), 2200); });
        laterD(4900, () => dshVisitOut());
      } else {
        laterD(1900, () => {   // 等 VS Code 外面的她先说完"送过去"、在 dsh 那边淡出
          const here = dshVisitIn('catch');
          if (!here) { react(poseOr('catch', 'happy'), pick(R.home), 2600, 'hop', 4500); return; }
          urgentAt = Date.now(); say(pick(R.back), 1500);
          laterD(1400, () => dshVisitor && dshVisitor.show('send'));
          laterD(2300, () => { if (dshVisitor) dshVisitor.show('wave'); root.classList.remove('give-l'); urgentAt = Date.now(); react(poseOr('catch', 'happy'), pick(R.home), 2600, 'hop', 4500); });
          laterD(4500, () => dshVisitOut());
        });
      }
    }

    // ---- 戳、问候 ----
    const recentPokes = [];
    function poke() {
      if (wake(true)) return;
      const now = Date.now();
      recentPokes.push(now); while (recentPokes.length && now - recentPokes[0] > 8000) recentPokes.shift();
      if (recentPokes.length >= 6) { recentPokes.length = 0; react('surprised', pick(A().tooMuch), 2600, 'shake'); return; }
      diaryAdd('pokes');
      const lv = level();
      const dayOf = events().filter((e) => e.days === 0 && X('anniv').poke[e.id]);
      const line = isAdultO(outfit) && Math.random() < .6 ? pick(X('outfits').adultPoke)
        : dayOf.length && Math.random() < .5 ? pick(X('anniv').poke[pick(dayOf).id])
        : Math.random() < .6 ? pick(A().poke[lv]) : pick(L().poke);
      const f = Math.random() < .5 ? 'happy' : 'wave';
      react(f, line, 2600, f === 'happy' ? 'hop' : '');
      gain(1, (a) => { if (a.pokeGain >= POKE_DAILY_CAP) return false; a.pokeGain++; });
    }
    const isWeekend = (d = new Date()) => d.getDay() === 0 || d.getDay() === 6;
    function timeSlot(h = new Date().getHours()) { return h >= 5 && h < 11 ? 'morning' : h >= 11 && h < 14 ? 'noon' : h >= 18 && h < 23 ? 'evening' : isNight(h) ? 'night' : null; }
    function greet() {
      const a = loadAff(), today = dayStr(), slot = timeSlot(), C = X('care');
      const evs = events(), dayOf = evs.filter((e) => e.days === 0);
      let t = 2800;   // 下一句话的时间点
      if (dayOf.length) { celebrate(dayOf); t = 6800; }
      else react('wave', isWeekend() && Math.random() < .5 ? pick(X('weekend').greet) : slot && Math.random() < .6 ? pick(C.greet[slot]) : pick(A().greet[levelOf(a.pts)]), 2600);
      if (a.checkin !== today) {
        let streak = 0;
        const ok = gain(0, (b) => {
          if (b.checkin === today) return false;  // 别的窗口刚签过
          b.streak = b.checkin === dayStr(Date.now() - 86400000) ? (b.streak || 0) + 1 : 1;
          b.checkin = today; streak = b.streak;
          b.pts += 2 + Math.min(streak, 7);       // 签到 3～9 点，连续越久越多
        });
        if (ok) {
          floatText('♥ +' + (2 + Math.min(streak, 7)), 0);
          setTimeout(() => say(fmt(A().checkin, { n: streak }), 3500), t); t += 4000;
          const last = lastDiary();
          if (last) { setTimeout(() => react('happy', fmt(X('diary').head, { when: whenText(last[0]) }) + '\n' + diaryText(last[1]), 2600, '', 9000), t); t += 9500; }
        }
      }
      const lv = levelOf(loadAff().pts);
      if (lv >= 4 && markSaid('gift')) { setTimeout(() => { react('happy', pick(A().gift), 2600, 'hop', 6000); floatText('🎁'); }, t); t += 6500; }   // Lv.4：每天一份小礼物
      if (lv >= 5 && markSaid('note')) { setTimeout(() => { react('wave', pick(A().note), 2600, '', 7000); floatText('💌'); }, t); t += 7500; }   // Lv.5：每天一句悄悄话
      if (new Date().getDay() === 1 && markSaid('weekly')) { const w = weekly(false); if (w) { setTimeout(() => react('happy', w, 2600, '', 12000), t); t += 12500; } }   // 周一：上周小结
      if (document.hasFocus()) remindSoon(evs, t);   // 没焦点的窗口留给 annivTick 以后再说
    }

    // ---- 作息关怀：久坐提醒 + 按时间的台词（只在当前有焦点的窗口里说，避免多窗口重复）----
    const SIT_MS = 60 * 60 * 1000, BREAK_MS = 10 * 60 * 1000, LATE_GAP_MS = 45 * 60 * 1000;
    function careTick() {
      if (!careOn || sleeping || !document.hasFocus() || Date.now() - lastActivity > 60 * 1000) return;
      if (Date.now() < reactionUntil) return;
      const now = Date.now(), c = load(CARE_KEY, {}), C = X('care'), d = new Date(), h = d.getHours(), mi = d.getMinutes();
      if (!c.lastActiveAt || now - c.lastActiveAt > BREAK_MS) c.sessionStart = now;
      c.lastActiveAt = now;
      if (c.day !== dayStr()) { c.day = dayStr(); c.said = []; }
      let line = null, frame = 'wave';
      const once = (k) => { if (c.said.includes(k)) return false; c.said.push(k); return true; };
      if (now - c.sessionStart >= SIT_MS && now - (c.lastSit || 0) >= SIT_MS) { c.lastSit = now; line = pick(C.sit); frame = 'tea'; }
      else if ((h === 11 && mi >= 45 || h === 12) && once('lunch')) line = pick(C.lunch);
      else if ((h === 18 && mi >= 15 || h === 19 && mi < 30) && once('dinner')) line = pick(C.dinner);
      else if (d.getDay() === 5 && h >= 15 && h < 19 && once('friday')) { line = pick(C.friday); frame = 'happy'; }
      else if (isWeekend(d) && h >= 14 && h < 18 && once('weekend')) { line = pick(X('weekend').care); frame = 'happy'; }
      else if ((h >= 23 || h < 5) && now - (c.lastLate || 0) >= LATE_GAP_MS) { c.lastLate = now; line = pick(C.late); frame = 'surprised'; }
      store(CARE_KEY, c);
      if (line) react(frame, line, 3000, frame === 'happy' ? 'hop' : '', 6500);
    }

    // ---- 出错时担心：扩展在会话记录里看到新的工具报错 / 请求报错时，桥里的 err 计数变一次 ----
    // 报错很常见（grep 没匹配也算），所以一分钟内最多担心一次；3 分钟内第 3 次起换成更担心的台词。
    const errTimes = []; let lastWorry = 0;
    function onError(kind) {
      const now = Date.now(), E = X('err');
      errTimes.push(now); while (errTimes[0] < now - 180000) errTimes.shift();
      diaryAdd('errs', 1, { key: 'lastErrAt', ms: 2500 });
      if (now - lastWorry < 60000) return;
      lastWorry = now; wake(false); urgentAt = now;
      const many = errTimes.length >= 3; if (many) errTimes.length = 0;
      react('surprised', pick(kind === 'api' ? E.api : many ? E.many : E.one), 2600, 'shake', 5000);
    }

    // ---- Claude 额度快用完（agent-bridge 第 2 步）：桥 quota=<5h|week>:<百分比>:<重置ms>，同一个额度窗口所有窗口加起来只说一次 ----
    const QUOTA_KEY = 'claudeChan.quotaSaid';
    let quotaRaw = '';
    function onQuota(raw) {
      const [kind, pct, reset] = raw.split(':'); if (!kind || !reset) return;
      const said = load(QUOTA_KEY, { keys: [] }), key = kind + '_' + reset;
      if (said.keys.includes(key)) return;
      store(QUOTA_KEY, { keys: said.keys.filter((k) => +k.split('_')[1] > Date.now()).concat(key) });
      const ja = lang === 'ja', d = new Date(+reset), hm = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
      const when = kind === '5h' ? hm : `${d.getMonth() + 1}/${d.getDate()} ${hm}`;
      const what = kind === '5h' ? (ja ? '5 時間の' : '5 小时') : (ja ? '今週の' : '这周的');
      wake(false); urgentAt = Date.now();
      react('surprised', lang === 'en' ? `You've used ${pct}% of your ${kind === '5h' ? '5-hour' : 'weekly'} Claude limit!\nUntil it resets at ${when}, hand the rest to Whale-chan in dsh~`
        : ja ? `ご主人様、${what}使用量がもう ${pct}% です！\n${when} にリセットされるまで、残りは dsh のクジラちゃんに頼んでくださいね。`
        : `主人，${what}额度已经用了 ${pct}% 啦！\n${when} 重置前，剩下的活去 dsh 找哦鲸鲸接着做吧～`, 3000, 'shake', 8000);
    }

    // ---- git 提交：扩展看到新的 commit 就在桥里给 commit=<序号>-<短哈希>；同一个提交多个窗口都看到时只算一次 ----
    function onCommit(sha) {
      const d = load(DIARY_KEY, { days: {} }), seen = d.commitShas || [];
      if (seen.includes(sha)) return;
      d.commitShas = seen.concat(sha).slice(-30); store(DIARY_KEY, d);
      diaryAdd('commits');
      const n = ((load(DIARY_KEY, { days: {} }).days || {})[dayStr()] || {}).commits || 1;
      wake(false);
      react('happy', n >= 5 && n % 5 === 0 ? fmt(X('commitMany'), { n }) : pick(X('commit')), 2600, 'hop', 4500);
      ['👏', '✨', '👏'].forEach((t, i) => floatText(t, i * 200));
      gain(1, (a) => { if (Date.now() - (a.lastCommitAt || 0) < DONE_GAP_MS) return false; a.lastCommitAt = Date.now(); });
    }

    // ---- 天气：扩展查 Open-Meteo，桥里给 wx=<rain|snow|thunder|clear|cloudy>:<气温> ----
    // 下雨/打雷飘雨滴（闲着时换撑伞图，见 idleFrame），下雪飘雪花；天气变了说一句（每种每天一次，只在有焦点的窗口）
    function setWeather(raw) {
      const [kind, t] = raw.split(':'); const prevKind = wx;
      wx = kind || ''; wxTemp = t === undefined || t === '' ? null : Math.round(+t);
      for (const c of [...root.classList]) if (c.startsWith('wx-')) root.classList.remove(c);
      if (wx) root.classList.add('wx-' + wx);
      clearInterval(particleTimer);
      if (wx === 'rain' || wx === 'thunder' || wx === 'snow') particleTimer = setInterval(particle, wx === 'snow' ? 900 : 260);
      if (wx !== prevKind) { setTimeout(weatherTalk, 4000); render(); }
    }
    function particle() {
      if (root.classList.contains('hidden') || sleeping && Math.random() < .5) return;
      const snow = wx === 'snow', p = el('div', snow ? 'cc-flake' : 'cc-drop', snow ? '❄' : null);
      p.style.left = (5 + Math.random() * 90) + '%';
      root.appendChild(p); setTimeout(() => p.remove(), snow ? 3700 : 1000);
    }
    function weatherTalk() {
      if (!greeted || sleeping || !document.hasFocus() || Date.now() < reactionUntil) return;
      const W = X('weather');
      let k = wx === 'rain' || wx === 'snow' || wx === 'thunder' ? wx : null;
      if (!k && wxTemp !== null && wxTemp >= 33) k = 'hot';
      if (!k && wxTemp !== null && wxTemp <= 3) k = 'cold';
      if (!k && wx === 'clear' && timeSlot() === 'morning') k = 'clear';
      if (!k || !W[k] || !markSaid('wx-' + k)) return;
      react(k === 'thunder' ? 'surprised' : k === 'clear' || k === 'snow' ? 'happy' : 'wave', fmt(pick(W[k]), { t: wxTemp }), 2600, k === 'thunder' ? 'shake' : '', 6000);
    }

    // ---- 圆桌会议（用户 2026-11-12 要求）：桥 meet=<个数>:<id>~<任务>,…（扩展扫最新会话的 subagents/）----
    // 有几个分身在忙，就有几个小 Claude娘 坐在桌后（沿桌子后半圈排开）；分身做完一个就起身离席；全走光说散会。
    const minis = new Map();   // id → {el, desc, timer}
    const MINI_FRAMES = ['working', 'thinking', 'working', 'idle', 'happy'];
    let meetRaw = '0', meetCount = 0, demoTimers = [];
    function miniEl(no) {
      const m = el('div', 'cc-mini bob'), ims = {};
      for (const n of ['working', 'thinking', 'idle', 'happy', 'wave', 'blink']) {
        const src = FRAMES['maid/' + n]; if (!src) continue;
        const im = el('img'); im.src = src; im.alt = ''; im.draggable = false; m.appendChild(im); ims[n] = im;
      }
      m.appendChild(el('i', null, String(no)));
      m.style.animationDelay = (-Math.random() * 2) + 's';
      const showM = (n) => { for (const [k, im] of Object.entries(ims)) im.classList.toggle('on', k === n); };
      showM('wave');
      return { el: m, show: showM };
    }
    function layoutMinis() {
      // 她坐在圆桌正后方；分身左右交替（1 左、2 右、3 左、4 右…）：1、2 紧挨着她坐在桌后，越往后的越靠桌子两头、
      // 坐得越靠前（画面上低一点、在前一层），像围着圆桌坐（用户 2026-11-12 要求 3、4 别躲在 1、2 后面，要在桌边）
      const list = [...minis.values()].filter((x) => !x.leaving).sort((p, q) => p.no - q.no), pairs = Math.ceil(list.length / 2);
      let reach = 0;
      list.forEach((x, i) => {
        const side = i % 2 ? 1 : -1, k = i >> 1, t = pairs > 1 ? k / (pairs - 1) : 0;
        const off = .64 + .42 * t;   // 离她中心的距离（单位：她自己的宽度）；桌子半宽约 1.3
        reach = Math.max(reach, off + .3);
        x.el.style.left = (50 + side * off / 3 * 100) + '%';   // 会议区宽 = 她的 3 倍
        x.el.style.bottom = (16 - 8 * t) + '%';
        x.el.style.zIndex = String(2 + k);
      });
      nudgeForMeet(list.length ? reach : 0);
    }
    /** 开会时她要是贴着窗口边，往里挪一点，让两边的分身都露得出来；散会挪回去（只是视觉偏移，不改存的位置） */
    function nudgeForMeet(reach) {
      const w = root.offsetWidth;
      if (!reach || edge || !w) { root.style.translate = ''; return; }
      const need = w * reach - w / 2, l = root.offsetLeft, r = innerWidth - l - w;
      const dx = Math.max(0, need - l) - Math.max(0, need - r);
      root.style.translate = dx ? `${Math.round(dx)}px 0` : '';
    }
    /** 分身出场 / 退场的一团烟 */
    function puff(mini) {
      const p = el('div', 'cc-puff'); p.style.left = mini.style.left; p.style.bottom = `calc(${mini.style.bottom} + var(--cc-h) * .2)`;
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2 + Math.random() * .5, c = el('i');
        c.style.setProperty('--dx', Math.round(Math.cos(a) * 26) + 'px'); c.style.setProperty('--dy', Math.round(Math.sin(a) * 18) + 'px');
        c.style.animationDelay = (i * 18) + 'ms'; p.appendChild(c);
      }
      for (let i = 0; i < 3; i++) {
        const sp = el('b', null, '✨');
        sp.style.setProperty('--dx', Math.round((Math.random() - .5) * 60) + 'px'); sp.style.setProperty('--dy', Math.round(-14 - Math.random() * 26) + 'px');
        p.appendChild(sp);
      }
      meetBox.appendChild(p); setTimeout(() => p.remove(), 800);
    }
    function setMeet(list) {   // list: [{id, desc}]
      const L2 = X('meet'), before = [...minis.values()].filter((x) => !x.leaving).length;
      const ids = new Set(list.map((a) => a.id));
      let joined = 0, left = 0;
      for (const a of list) {
        if (minis.has(a.id)) continue;
        const no = minis.size ? Math.max(...[...minis.values()].map((x) => x.no)) + 1 : 1;
        const mm = miniEl(no), rec = { ...mm, no, desc: a.desc, leaving: false };
        meetBox.insertBefore(mm.el, table); minis.set(a.id, rec);
        // 先让桌子升起来（第一次开会时），再左右交替一个个“噗”地冒出来
        const delay = (before ? 0 : 450) + joined * 280; joined++;
        setTimeout(() => { if (rec.leaving) return; puff(mm.el); mm.el.classList.add('in'); }, delay);
        rec.timer = setInterval(() => { if (!rec.leaving) rec.show(Math.random() < .12 ? 'blink' : pick(MINI_FRAMES)); }, 2200 + Math.random() * 1800);
        setTimeout(() => !rec.leaving && rec.show('working'), 900);
      }
      for (const [id, rec] of minis) {
        if (ids.has(id) || rec.leaving) continue;
        rec.leaving = true; left++; clearInterval(rec.timer); rec.show('happy');
        setTimeout(() => { puff(rec.el); rec.el.classList.add('out'); }, 700);
        setTimeout(() => {
          rec.el.remove(); minis.delete(id); layoutMinis();
          if (!minis.size) { meetBox.classList.remove('on'); root.classList.remove('meeting'); }
        }, 1100);
      }
      const now = [...minis.values()].filter((x) => !x.leaving).length;
      meetCount = now;
      const tips = list.filter((a) => joined && minis.get(a.id) && !minis.get(a.id).said).map((a) => { const r = minis.get(a.id); r.said = true; return fmt(L2.tip, { n: r.no, desc: a.desc || L2.noDesc }); });
      const tipText = tips.length ? '\n' + tips.slice(0, 4).join('\n') : '';
      layoutMinis();
      if (now) { meetBox.classList.add('on'); root.classList.add('meeting'); }
      if (!before && now) {
        wake(false); urgentAt = Date.now();
        react('wave', fmt(pick(now === 1 ? L2.startOne : L2.start), { n: now }) + tipText, 2600, 'hop', 6500);
        if (!demoTimers.length) diaryAdd('meets', 1, { key: 'lastMeetAt', ms: 60 * 1000 });   // 预览不记日记
      } else if (joined && before) say(fmt(pick(L2.join), { n: now }) + tipText, 5000);
      else if (left && now) say(fmt(pick(L2.leave), { n: now }), 4000);
      else if (left && !now && before) { urgentAt = Date.now(); react('happy', pick(L2.end), 2600, 'hop', 4500); }
    }
    function parseMeet(raw) {
      const i = raw.indexOf(':'); if (i < 0) return [];
      return raw.slice(i + 1).split(',').filter(Boolean).map((t) => { const j = t.indexOf('~'); return { id: t.slice(0, j), desc: t.slice(j + 1) }; });
    }
    /** 预览：3 个分身陆续入座，然后一个个做完离席（右键菜单 / 命令面板） */
    function meetDemo() {
      demoTimers.forEach(clearTimeout); demoTimers = [];
      const D = X('meet').demo, ids = ['demo4', 'demo3', 'demo2', 'demo1'];   // slice(4-n) 先取后面几个，后加入的 demo4 排最前
      const steps = [[0, 3], [5000, 4], [11000, 3], [15000, 2], [19000, 1], [23000, 0]];
      for (const [t, n] of steps) demoTimers.push(setTimeout(() => setMeet(ids.slice(4 - n).map((id) => ({ id, desc: D[ids.indexOf(id)] }))), t));
      demoTimers.push(setTimeout(() => { demoTimers = []; setMeet(parseMeet(meetRaw)); }, 26000));
    }

    // ---- 悬停卡片 ----
    updateTitle();
    let tipTimer = 0;
    const hideTip = () => { clearTimeout(tipTimer); root.classList.remove('tipping', 'hov'); };
    function updateBar() {
      const fed = loadAff().fed;
      for (const [kind, { b, badge }] of Object.entries(btns)) {
        const left = Math.max(0, FEED_DAILY_CAP - (fed[kind] || 0));
        badge.textContent = left; b.classList.toggle('empty', left === 0);
      }
      pillowBtn.classList.toggle('gone', !(isPajamaO(outfit) && imgs['pajama/pillowhit']));
      const mi = document.querySelector('[aria-label="claudechan-mail"]');
      olBadge.textContent = mi ? (mi.textContent.match(/\d+/) || [''])[0] : '';
      const wi = document.querySelector('[aria-label="claudechan-wechat"]');
      wcBadge.textContent = wi ? (wi.textContent.match(/\d+/) || [''])[0] : '';
      wcBtn.dataset.tip = X('wcTip');
      const tips = { tea: X('menu').tea, cookie: X('menu').cookie };
      for (const [k, { b }] of Object.entries(btns)) b.dataset.tip = tips[k];
      olBtn.dataset.tip = X('olTip'); pillowBtn.dataset.tip = X('pillowTip'); wrBtn.dataset.tip = X('wrapTip');
      lgBtn.classList.toggle('gone', !ledgerData()); lgBtn.dataset.tip = X('ledger').btn;
      // 半圆：圆心在她身体中间，下半个椭圆，按钮从左到右均匀排开；下方放不下就把椭圆压扁，按钮收到脚边
      const w = root.offsetWidth, h = root.offsetHeight, r = root.getBoundingClientRect();
      const cx = w / 2, cy = h * .5, rx = w / 2 + 20;
      const room = innerHeight - r.bottom - 16;
      const ry = Math.max(h * .3, Math.min(h / 2 + 16, h / 2 + room));
      Object.assign(arc.style, { left: cx - rx + 'px', top: cy - ry + 'px', width: 2 * rx + 'px', height: 2 * ry + 'px' });
      const list = [...bar.querySelectorAll('.cc-btn')].filter((b) => !b.classList.contains('gone'));
      list.forEach((b, i) => {
        const a = Math.PI * (1 - (i + .5) / list.length);   // 从左（π）到右（0），下半圈
        b.style.left = cx + rx * Math.cos(a) + 'px'; b.style.top = cy + ry * Math.sin(a) + 'px';
        b.style.setProperty('--d', (i * .04).toFixed(2) + 's');
      });
    }
    // 不用 mouseenter（在 VS Code 界面里不可靠），改为窗口级 mousemove 自己判断鼠标是否在她身上
    let hovering = false;
    function hoverCheck(e) {
      if (root.classList.contains('hidden') || menu) return;
      if (edge) { if (hovering) { hovering = false; hideTip(); } return; }   // 扒窗边时不弹亲密度卡片和按钮栏
      const r = root.getBoundingClientRect(), ar = arc.getBoundingClientRect();
      const inR = (q, p = 0) => e.clientX >= q.left - p && e.clientX <= q.right + p && e.clientY >= q.top - p && e.clientY <= q.bottom + p;
      // 半圆按钮显示时，椭圆下半圈外框（加上按钮半径）里都算悬停
      const inside = inR(r) || (root.classList.contains('hov') && inR({ left: ar.left, right: ar.right, top: (ar.top + ar.bottom) / 2, bottom: ar.bottom }, 16));
      if (inside === hovering) return;
      hovering = inside;
      if (!inside) { hideTip(); return; }
      clearTimeout(tipTimer);
      tipTimer = setTimeout(() => { if (hovering && !drag && !menu) { updateTitle(); updateBar(); root.classList.add('tipping', 'hov'); fitTip(); } }, 350);
    }
    document.addEventListener('mouseleave', () => { hovering = false; hideTip(); });

    // ---- 右键菜单 ----
    let menu = null;
    function closeMenu() { if (menu) { menu.remove(); menu = null; } }
    function openMenu(x, y) {
      closeMenu(); hideTip();
      const M = X('menu'), O = X('outfits'), lv = level(), fest = festival(), manual = (load(OUTFIT_KEY, {}).wear) || 'auto';
      menu = el('div'); menu.id = 'claude-chan-menu';
      const item = (label, note, fn, off) => {
        const it = el('div', 'cc-mi' + (off ? ' off' : '')); it.append(el('span', null, label)); if (note) it.append(el('span', 'cc-note', note));
        it.addEventListener('mousedown', (e) => { e.stopPropagation(); e.preventDefault(); });
        it.addEventListener('click', (e) => { e.stopPropagation(); userAct = Date.now(); closeMenu(); fn(); });
        menu.appendChild(it);
      };
      menu.appendChild(el('div', 'cc-mh', M.wear));
      item((manual === 'auto' ? '● ' : '○ ') + O.auto, '', () => wear('auto'));
      for (const o of ['maid', 'pajama', 'halloween', 'thanksgiving', 'xmas', 'newyear', 'birthday']) {
        if (!hasOutfit(o)) continue;
        const locked = o !== 'maid' && lv < UNLOCK[o] && fest !== o && !(o === 'birthday' && isBirthday());
        item((manual === o ? '● ' : '○ ') + O.names[o], locked ? '🔒 Lv.' + UNLOCK[o] : (outfit === o ? '✓' : ''), () => wear(o), locked);
      }
      menu.appendChild(el('div', 'cc-sep'));
      item(M.diary, '', showDiary);
      const past = pastDiaryDays();
      item(M.diaryBack, past.length ? '▸' : '', () => past.length ? openDiaryMenu(x, y, past) : react('surprised', M.diaryNone, 2000, ''), !past.length);
      item(M.weekly, '', showWeekly);
      item(M.anniv, '', showAnniv);
      item(M.affection, '', showAffection);
      item(M.meet, '', meetDemo);
      item(M.wechat, '', () => onWechat('1:' + encodeURIComponent(X('wechatDemoFrom')) + ':' + encodeURIComponent(X('wechatDemoText')) + ':0'));
      item(M.mail, '', () => onMail('2:' + encodeURIComponent(X('mailDemoFrom')) + ':' + encodeURIComponent(X('mailDemoSubj'))));
      if (imgs['pajama/bed']) item(M.bed, bedPreview ? '✓' : '', toggleBedPreview);
      document.body.appendChild(menu);
      const r = menu.getBoundingClientRect();
      menu.style.left = Math.max(4, Math.min(x, innerWidth - r.width - 4)) + 'px';
      menu.style.top = Math.max(4, Math.min(y, innerHeight - r.height - 4)) + 'px';
    }
    /** 翻日记的二级菜单：列出最近有记录的日子，点哪天说哪天 */
    function openDiaryMenu(x, y, days) {
      closeMenu();
      menu = el('div'); menu.id = 'claude-chan-menu';
      menu.appendChild(el('div', 'cc-mh', X('menu').diaryBack));
      for (const k of days) {
        const it = el('div', 'cc-mi'); it.append(el('span', null, whenText(k)));
        it.addEventListener('mousedown', (e) => { e.stopPropagation(); e.preventDefault(); });
        it.addEventListener('click', (e) => { e.stopPropagation(); userAct = Date.now(); closeMenu(); showDiaryDay(k); });
        menu.appendChild(it);
      }
      document.body.appendChild(menu);
      const r = menu.getBoundingClientRect();
      menu.style.left = Math.max(4, Math.min(x, innerWidth - r.width - 4)) + 'px';
      menu.style.top = Math.max(4, Math.min(y, innerHeight - r.height - 4)) + 'px';
    }
    root.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); openMenu(e.clientX, e.clientY); });
    addEventListener('mousedown', (e) => { if (menu && !menu.contains(e.target)) closeMenu(); }, true);
    addEventListener('keydown', (e) => { if (menu && e.key === 'Escape') closeMenu(); }, true);
    addEventListener('mousedown', (e) => { if (ledgerBox && !ledgerBox.contains(e.target) && !lgBtn.contains(e.target)) closeLedger(); }, true);
    addEventListener('keydown', (e) => { if (ledgerBox && e.key === 'Escape') closeLedger(); }, true);
    addEventListener('blur', closeMenu);

    // ---- 眨眼、状态 ----
    const BLINKS = { idle: 'blink', rainstand: 'rainstand-blink', rainsit: 'rainsit-blink', bed: 'bed-blink', bedwork: 'bedwork-blink' };
    (function blinkLoop() {
      setTimeout(() => {
        if (edge && peekCur === 'idle') { peekFace('blink'); setTimeout(() => peekCur === 'blink' && !sleeping && peekFace('idle'), 140); }
        else if (BLINKS[current] && !sleeping) {   // 站着和雨天撑伞（rainstand/rainsit 的眨眼帧叫 <帧>-blink）都会眨眼
          const o = current, c = BLINKS[o], blink = (ms) => { show(c); setTimeout(() => current === c && show(o), ms); };
          blink(140);
          if (Math.random() < .25) setTimeout(() => { if (current === o) blink(120); }, 320);
        }
        blinkLoop();
      }, 2600 + Math.random() * 3800);
    })();
    // 一轮任务从进入 working 算起（中途等确认也算在内），做完时超过 BIG_TASK_MS 就是大工程
    const BIG_TASK_MS = 10 * 60 * 1000;
    // 等确认的会话在哪（桥 wait=<here|other|none>:<项目名>）：other 时她说出项目名，点她就跳过去
    let waitWhere = 'none', waitName = '';
    const waitLine = () => waitWhere === 'other' ? fmt(pick(X('waitOther')), { p: waitName }) : null;
    function jumpToWaiting() {
      const b = statusLink('claudechan-jump');
      if (!b) return false;
      b.click();
      react('wave', fmt(pick(waitWhere === 'other' ? X('jumpGo') : X('waitHere')), { p: waitName }), 1500, 'hop', 2500);
      return true;
    }
    /** 上下文快满（桥 ctx=<序号>-<档>:<K token>:<项目>）：提醒先 /wrap */
    function onCtx(raw) {
      const [tier, k, p] = raw.split(':');
      wake(false); urgentAt = Date.now();
      react(tier === '2' ? 'surprised' : 'wave', fmt(pick(X(tier === '2' ? 'ctxUrgent' : 'ctxWarn')), { k, p: p || 'Claude' }), 2600, 'shake', 8000);
    }
    /** 来邮件（桥 mail=<序号>-<新增封数>:<未读总数>）：举着信封说一声；右下角有信封时点她就打开 Outlook */
    // 0.18.0 起读 Mail.app 数据库时是 mail=<序号>-<新增封数>:<发件人>:<标题>（后两段 encodeURIComponent），读不到库时退回旧格式只有封数
    function onMail(raw) {
      const [ns, f, t] = raw.split(':'), n = +ns || 1;
      const dec = (v) => { try { return decodeURIComponent(v || ''); } catch { return ''; } };
      const from = dec(f), subj = dec(t);
      wake(false); urgentAt = Date.now();
      for (let i = 0; i < Math.min(n, 3); i++) floatText('✉️', i * 250);
      const line = from ? fmt(pick(X(n > 1 ? 'mailFromN' : 'mailFrom')), { n, from, subj: subj || X('mailNoSubj') }) : fmt(pick(X('mail')), { n });
      react(poseOr('catch', 'wave'), line, 2600, 'hop', 7000);
    }
    /** 新微信（桥 wechat=<序号>-<条数>:<人名或群名>:<内容>:<群聊 1/0>，后三段 encodeURIComponent；关了预览时内容为空） */
    function onWechat(raw) {
      const [ns, f, t, g] = raw.split(':'), n = +ns || 1;
      const dec = (v) => { try { return decodeURIComponent(v || ''); } catch { return ''; } };
      const from = dec(f), text0 = dec(t), text = text0.length > 40 ? text0.slice(0, 40) + '…' : text0;
      wake(false); urgentAt = Date.now();
      for (let i = 0; i < Math.min(n, 3); i++) floatText('💬', i * 250);
      const key = !text ? 'wechatNoText' : n > 1 ? 'wechatN' : g === '1' ? 'wechatGroup' : 'wechat';
      react(poseOr('catch', 'wave'), fmt(pick(X(key)), { n, from, text }), 2600, 'hop', 7000);
    }
    function openWechat() {
      const b = statusLink('claudechan-wechat');
      if (!b) return false;
      b.click(); react('happy', pick(X('wechatOpen')), 1500, 'hop', 2500);
      return true;
    }
    function openMail() {
      const b = statusLink('claudechan-mail');
      if (!b) return false;
      b.click(); react('happy', pick(X('mailOpen')), 1500, 'hop', 2500);
      return true;
    }
    function onState(s) {
      const prev = base; base = s; if (s !== prev) idleSince = Date.now(); wake(false); clearTimeout(doneTimer);
      if (s === 'working' && prev !== 'working' && inBed()) reachUntil = Date.now() + 800;   // 在床上开工：先伸手去床头柜拿电脑
      if ((s === 'working' || s === 'waiting') && !taskStart) taskStart = Date.now();
      if (s === 'working' && prev !== 'working') {
        workTick = 0;
        if (prev !== 'waiting' && isWeekend() && markSaid('weekendWork')) say(pick(X('weekend').work), 5000);
        else sayLow(pick(L().working));
      }
      if (s === 'waiting' || s === 'done') urgentAt = Date.now();
      if (s === 'waiting' && prev !== 'waiting') { waitStart = Date.now(); waitTick = 0; say(waitLine() || pick(L().waiting), 6000); anim('shake'); }
      if (s !== 'waiting') { waitStart = 0; fig.classList.remove('sway'); }
      const took = s === 'done' && taskStart ? Date.now() - taskStart : 0;
      if (s === 'idle' || s === 'done') taskStart = 0;
      if (s === 'done' && took >= BIG_TASK_MS) bigDone(took);
      else if (s === 'done') {
        say(pick(L().done), 6000); anim('hop');
        gain(2, (a) => { if (Date.now() - (a.lastDoneAt || 0) < DONE_GAP_MS) return false; a.lastDoneAt = Date.now(); });
        diaryAdd('done', 1, { key: 'lastDoneAt', ms: DONE_GAP_MS });
      }
      if (s === 'done') doneTimer = setTimeout(() => { if (base === 'done') { base = 'idle'; idleSince = Date.now(); render(); } }, 15000);
      render();
    }
    /** 大工程做完：撒花 + 多加点亲密度（跨窗口用时间戳去重） */
    function bigDone(ms) {
      react('happy', fmt(pick(X('bigDone')), { t: dur(ms / 1000) }), 3000, 'hop', 7000);
      ['🎉', '✨', '🎊', '♥', '🎉', '✨', '🎊'].forEach((t, i) => floatText(t, i * 180));
      gain(5, (a) => { if (Date.now() - (a.lastBigAt || 0) < DONE_GAP_MS) return false; a.lastBigAt = Date.now(); a.lastDoneAt = Date.now(); });
      diaryAdd('done', 1, { key: 'lastDoneAt', ms: DONE_GAP_MS });
      diaryAdd('big', 1, { key: 'lastBigAt', ms: DONE_GAP_MS });
    }
    /** 等确认时：一会儿举手一会儿着急地晃，每 20 秒催一句，超过 1 分钟更着急 */
    function waitingTick() {
      if (base !== 'waiting' || sleeping) return;
      waitTick++;
      if (Date.now() >= reactionUntil) fig.classList.add('sway');
      if (waitTick % 5 === 0) {
        urgentAt = Date.now();
        const long = Date.now() - waitStart > 60 * 1000;
        react(long ? 'surprised' : 'wave', (waitTick % 10 === 0 && waitLine()) || pick(long ? X('waitLong') : X('waitNag')), 2200, '', 5000);
        fig.classList.add('sway');
      } else render();
    }
    setInterval(() => {
      if (base === 'working') { workTick++; render(); if (workTick % 6 === 0) sayLow(pick(workTick % 12 === 0 ? L().thinking : L().working), 3000); }
      // 夜里窗口在前台就问一句在家还是在办公室（用户 2026-11-14 要求；11-18 改成不用等干活）
      if (askOpen) { const n = load(NIGHT_KEY, {}) || {}; if (n.day === nightDay()) night = n; }   // 别的窗口答过了也收起
      if (askOpen && (!isPajamaTime() || nightWhere())) closeAsk();
      if (isPajamaTime() && !nightWhere() && !sleeping && document.hasFocus() && !mustWait()) askNight();
      if (!sleeping && base === 'idle' && Date.now() - lastActivity > sleepAfterMs) setSleep(true);
      const active = document.hasFocus() && Date.now() - lastActivity < 60 * 1000;
      if (!sleeping && document.hasFocus() && Date.now() - lastActivity < 5 * 60 * 1000)
        gain(1, (a) => { if (Date.now() - (a.lastCompanyAt || 0) < COMPANY_GAP_MS) return false; a.lastCompanyAt = Date.now(); });
      if (active) diaryAdd('active', 4, { key: 'lastActiveTick', ms: 3500 });
      if (base === 'working') diaryAdd('work', 4, { key: 'lastWorkTick', ms: 3500 });
      waitingTick();
      if (base === 'idle' && current.startsWith('rain')) render();   // 闲久了从撑伞站着换成坐下
      careTick();
    }, 4000);
    setInterval(() => { updateOutfit(true); annivTick(); if (wx) weatherTalk(); fableTick(); }, 60 * 1000);
    addEventListener('keydown', () => { lastActivity = Date.now(); if (sleeping) wake(true); }, true);

    // ---- 拖动 & 点击 ----
    let drag = null;
    root.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      hideTip();
      const r = root.getBoundingClientRect();
      drag = { dx: e.clientX - r.left, dy: e.clientY - r.top, sx: e.clientX, sy: e.clientY, moved: false };
      e.preventDefault(); e.stopPropagation();
    });
    addEventListener('mousemove', (e) => {
      lastActivity = Date.now();
      hoverCheck(e);
      if (edge && !drag) {
        const r = root.getBoundingClientRect(), pad = 50;
        const near = e.clientX >= r.left - pad && e.clientX <= r.right + pad && e.clientY >= r.top - pad && e.clientY <= r.bottom + pad;
        if (near !== peekNear) {
          peekNear = near; updPeek();
          if (near && !talking && !sleeping && Math.random() < .3) say(pick(X('peek').out), 1800);
        }
      }
      if (!drag) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 4) return;
      drag.moved = true; root.classList.add('dragging'); root.style.translate = '';   // 开会时为了让位挪的偏移，拖动时先去掉
      if (edge) { setEdge(''); drag.dx = root.offsetWidth / 2; drag.dy = root.offsetHeight / 2; }   // 从窗边拽下来，变回全身
      const fw = root.offsetWidth, fh = root.offsetHeight;
      // 允许往四条边外拖出一截（松手时据此判断扒哪条边）
      const lim = hasPeek() ? .45 : 0;
      place(Math.min(Math.max(-fw * lim, e.clientX - drag.dx), innerWidth - fw * (1 - lim)), Math.min(Math.max(-fh * lim, e.clientY - drag.dy), innerHeight - fh * (1 - lim)));
    }, true);
    addEventListener('mouseup', () => {
      if (!drag) return;
      const moved = drag.moved; drag = null; root.classList.remove('dragging');
      if (moved) {
        const x = root.offsetLeft, y = root.offsetTop, w = root.offsetWidth, h = root.offsetHeight;
        // 哪条边拖出去得最多（超过自身 12% 才算）
        const over = [['l', -x / w], ['r', (x + w - innerWidth) / w], ['t', -y / h], ['b', (y + h - innerHeight) / h]].sort((a, b) => b[1] - a[1])[0];
        if (hasPeek() && over[1] > .12) {
          const e2 = over[0], at = e2 === 'l' || e2 === 'r' ? (y + h * .2) / innerHeight : (x + w / 2) / innerWidth;   // 左右边对齐她头的高度
          userAct = Date.now(); setEdge(e2, at); peekNear = true; updPeek(); wake(false); say(pick(X('peek').land), 4000);
        } else clampIntoView();
        if (minis.size) layoutMinis();   // 还在开会：按新位置重新让位
        savePos();
        return;
      }
      userAct = Date.now();
      if (base === 'waiting' && waitWhere !== 'none' && jumpToWaiting()) return;
      if (openMail() || openWechat()) return;
      poke();
    }, true);
    root.addEventListener('dblclick', (e) => { e.stopPropagation(); });

    // ---- 读取扩展传来的状态（状态栏条目的 aria-label）----
    // 计数器类字段（poke/aff/affreset/feed/wear/diary/anniv/weekly/err）值一变就触发一次；feed/wear 形如 "3-tea"。
    let lastLabel = '', greeted = false, wxRaw = '';
    const counters = {};
    const bumped = (o, k) => { const v = o[k], prev = counters[k]; if (v !== undefined) counters[k] = v; return v !== undefined && prev !== undefined && v !== prev; };
    const arg = (v) => v.slice(v.indexOf('-') + 1);
    function readBridge() {
      const b = document.querySelector('[aria-label^="claudechan|"]');
      if (!b) return null;
      const label = b.getAttribute('aria-label');
      if (label === lastLabel) return null;
      lastLabel = label;
      const o = {};
      for (const kv of label.split('|').slice(1)) { const i = kv.indexOf('='); o[kv.slice(0, i)] = kv.slice(i + 1); }
      return o;
    }
    // 自检：VS Code 改了状态栏的结构时，读桥/点条目会悄悄失效（0.19.1 就栽过一次），开窗 20 秒后查一遍，不对就在开发者工具的 console 里报
    setTimeout(() => {
      const miss = [];
      if (!document.querySelector('[aria-label^="claudechan|"]')) miss.push('桥条目 [aria-label^="claudechan|"]');
      if (!statusLink('claudechan-outlook')) miss.push('a.statusbar-item-label[aria-label="claudechan-outlook"]');
      if (!statusLink('claudechan-wrap')) miss.push('a.statusbar-item-label[aria-label="claudechan-wrap"]');
      if (!statusLink('claudechan-wechat-open')) miss.push('a.statusbar-item-label[aria-label="claudechan-wechat-open"]');
      if (miss.length) console.warn('[Claude娘] 自检：找不到 ' + miss.join('、') + '，VS Code 状态栏结构可能变了，点她跳窗口/开邮件会失效');
    }, 20000);
    // 桥要过半秒才读得到；先用上次记下的日期和大人版状态选衣服，免得生日 / max 时开窗口先闪一下女仆装
    const BOOT_KEY = 'claudeChan.boot';
    { const b = load(BOOT_KEY, {}); if (typeof b.dates === 'string') setDates(b.dates); adult = b.adult === true; }
    updateOutfit(false); firstOutfit = false;
    show('idle');
    setInterval(() => {
      const o = readBridge();
      if (!o) return;
      root.classList.toggle('hidden', o.show === '0');
      if (o.size && +o.size !== size) applySize(+o.size);
      if (o.sleep) sleepAfterMs = +o.sleep * 60000;
      if (o.care) careOn = o.care === '1';
      if (o.adult !== undefined && (o.adult === '1') !== adult) { adult = o.adult === '1'; wake(false); updateOutfit(greeted); }
      if (o.adult !== undefined || o.dates !== undefined) { const b = load(BOOT_KEY, {}); if (b.dates !== o.dates || b.adult !== (o.adult === '1')) store(BOOT_KEY, { dates: o.dates || '', adult: o.adult === '1' }); }
      if (o.lang && o.lang !== lang) { const first = !greeted; lang = o.lang; updateTitle(); if (!first) react('happy', L().langSwitched, 2000, 'hop'); }
      if (o.dates !== undefined && o.dates !== datesRaw) { setDates(o.dates); updateTitle(); firstOutfit = !greeted; updateOutfit(greeted); firstOutfit = false; }   // 生日礼服看日期
      if (!greeted) { greeted = true; setTimeout(greet, 600); }
      if (o.wait !== undefined) {
        const i = o.wait.indexOf(':'), w = i < 0 ? o.wait : o.wait.slice(0, i), n = i < 0 ? '' : o.wait.slice(i + 1);
        const changed = w !== waitWhere || n !== waitName; waitWhere = w; waitName = n;
        if (changed && base === 'waiting' && o.state === 'waiting' && w === 'other') { urgentAt = Date.now(); say(waitLine(), 6000); }   // 换了一个窗口在等
      }
      if (o.state && o.state !== base) onState(o.state);
      if (['poke', 'aff', 'affreset', 'feed', 'wear', 'diary', 'anniv', 'weekly'].some((k) => o[k] !== undefined && counters[k] !== undefined && o[k] !== counters[k])) userAct = Date.now();   // 命令面板触发的也算亲手操作
      if (bumped(o, 'poke')) { wake(false); poke(); }
      if (bumped(o, 'aff')) showAffection();
      if (bumped(o, 'affreset')) resetAffection();
      if (bumped(o, 'feed')) feed(arg(o.feed));
      if (bumped(o, 'pillow')) { userAct = Date.now(); if (isPajamaO(outfit) && imgs['pajama/pillowhit']) pillowFight(); else react('surprised', pick(X('pillowNone')), 2200, 'shake'); }   // Touch Bar 扔枕头
      if (bumped(o, 'wear')) wear(arg(o.wear));
      if (bumped(o, 'diary')) showDiary();
      if (bumped(o, 'anniv')) showAnniv();
      if (bumped(o, 'weekly')) showWeekly();
      if (bumped(o, 'err')) onError(arg(o.err));
      if (bumped(o, 'commit')) onCommit(arg(o.commit));
      if (o.meet !== undefined && o.meet !== meetRaw) { meetRaw = o.meet; if (!demoTimers.length || !minis.size) setMeet(parseMeet(o.meet)); }
      if (bumped(o, 'meetdemo')) { userAct = Date.now(); meetDemo(); }
      if (o.wx !== undefined && o.wx !== wxRaw) { wxRaw = o.wx; setWeather(o.wx); }
      if (bumped(o, 'relay')) onRelay(arg(o.relay));
      if (bumped(o, 'dshjob')) onDshJob(arg(o.dshjob));
      if (bumped(o, 'ctx')) onCtx(arg(o.ctx));
      if (bumped(o, 'mail')) onMail(arg(o.mail));
      if (bumped(o, 'wechat')) onWechat(arg(o.wechat));
      if (o.quota !== undefined && o.quota !== quotaRaw) { quotaRaw = o.quota; if (o.quota) setTimeout(() => onQuota(o.quota), 4000); }   // 等开场问候说完
    }, 500);
    applySize(145);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 1500));
  else setTimeout(boot, 1500);
})();
