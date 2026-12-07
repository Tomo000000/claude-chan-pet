// 两只桌宠共用的部分：Claude娘（本仓库 media/float.js）和哦鲸鲸（~/tools/dsh-whale-chan/media/float.js）。
// 不单独加载：拼脚本时把本文件原样塞进 float.js 里 /*__SHARED__*/ 那一行（Claude娘 build-float.js；哦鲸鲸 build.mjs 和 test/shot.mjs），
// 所以这里定义的名字在 float.js 的闭包里直接能用。
// 改这里两只都会变：改完两边都跑 npm test，哦鲸鲸再 node build.mjs 并重启 dsh，Claude娘照常打包安装。
// 只放两边逐字相同的东西；某一只特有的写回它自己的 float.js。

// ---- 小工具 ----
const dayStr = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const fmt = (t, o) => t.replace(/\{(\w+)\}/g, (_, k) => (k in o ? o[k] : ''));
const isPajamaO = (o) => o === 'pajama' || o === 'bdpajama' || o === 'adult-pajama';   // 睡衣（含生日当晚的睡衣，枕头大战都能玩）
const isAdultO = (o) => /^adult(-|$)/.test(o);   // 大人版（含大人版节日装 adult-xmas 等）
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

// 春节：除夕 → 元宵。2031 年以前查下面这张表；之后的年份用系统自带的农历（Intl 的 chinese 历法）算
const SPRING = { 2027: [1, 5], 2028: [0, 25], 2029: [1, 12], 2030: [1, 2], 2031: [0, 22] }; // 除夕的 [月(0 起), 日]
let lunarFmt = null;
try { lunarFmt = new Intl.DateTimeFormat('en-u-ca-chinese', { month: 'numeric', day: 'numeric' }); if (!/chinese/.test(lunarFmt.resolvedOptions().calendar)) lunarFmt = null; } catch { }
/** 农历 [月, 日, 是否闰月]；不支持返回 null */
function lunar(d) {
  if (!lunarFmt) return null;
  try {
    const o = {}; for (const p of lunarFmt.formatToParts(d)) o[p.type] = p.value;
    const m = parseInt(o.month, 10), day = parseInt(o.day, 10);
    return m && day ? [m, day, /bis|闰/.test(o.month)] : null;
  } catch { return null; }
}
/** 除夕到元宵（正月十五）返回 true；算不出来返回 null */
function isSpring(now) {
  const t = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12), l = lunar(t);
  if (!l) return null;
  if (l[0] === 1 && !l[2] && l[1] <= 15) return true;
  const n = lunar(new Date(t.getTime() + 86400000));   // 明天是正月初一 → 今天除夕
  return !!n && n[0] === 1 && !n[2] && n[1] === 1;
}
function festival(now = new Date()) {
  const m = now.getMonth(), d = now.getDate(), y = now.getFullYear();
  if (m === 11 && d >= 20 && d <= 26) return 'xmas';
  if (m === 9 && d >= 25) return 'halloween';                                   // 10/25–10/31
  if (m === 10) {                                                               // 感恩节：11 月第 4 个星期四，前后各 3 天
    const thu = 22 + (11 - new Date(y, 10, 1).getDay()) % 7;
    if (Math.abs(d - thu) <= 3) return 'thanksgiving';
  }
  if ((m === 11 && d === 31) || (m === 0 && d <= 2)) return 'newyear';
  const s = SPRING[y];   // 表里有的年份查表（系统农历在新月贴近午夜的年份会差一天，2027 年就是），之后的年份才用算法
  if (s) { const eve = new Date(y, s[0], s[1]), t = new Date(y, m, d); const k = (t - eve) / 86400000; if (k >= 0 && k <= 15) return 'newyear'; }
  else if (isSpring(now)) return 'newyear';
  return null;
}

/** 样式：P = 浮动根元素的 id 选择器，M = 右键菜单的 id 选择器，T = 主题色 { accent, rgb（accent 的 r,g,b）, paper（浅底）, ink（字色） }。
 *  各自特有的规则在 float.js 里接在后面。 */
const petCss = (P, M, T) => `
${P}{position:fixed;z-index:2500;width:var(--cc-w);height:var(--cc-h);right:24px;bottom:34px;
  cursor:grab;user-select:none;-webkit-user-select:none;transition:opacity .25s}
${P}.hidden{display:none}
${P}.dragging{cursor:grabbing}
${P} .cc-fig{position:absolute;inset:0;animation:cc-bob 3.2s ease-in-out infinite;transform-origin:50% 100%}
${P} .cc-fig img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:50% 100%;
  visibility:hidden;pointer-events:none;-webkit-user-drag:none;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}
${P} .cc-fig img.on{visibility:visible}
${P} .cc-fig.swap{animation:cc-swap .55s cubic-bezier(.3,.7,.4,1) 1,cc-bob 3.2s ease-in-out .55s infinite}
@keyframes cc-swap{0%{transform:scale(.15,1.1) rotate(0);filter:brightness(4) saturate(0);opacity:.2}45%{transform:scale(-1,1);filter:brightness(2.2) saturate(.4);opacity:1}100%{transform:scale(1,1);filter:none;opacity:1}}
${P} .cc-fig.hop{animation:cc-hop .5s ease-out 2,cc-bob 3.2s ease-in-out 1s infinite}
${P} .cc-fig.shake{animation:cc-shake .4s ease-in-out 2,cc-bob 3.2s ease-in-out .8s infinite}
${P} .cc-fig.sleep{animation:cc-breathe 4.5s ease-in-out infinite}
${P} .cc-bubble{position:absolute;right:55%;bottom:82%;max-width:230px;width:max-content;padding:5px 9px;border-radius:11px 11px 2px 11px;
  background:var(--vscode-editorHoverWidget-background,${T.paper});color:var(--vscode-editorHoverWidget-foreground,${T.ink});
  border:1px solid ${T.accent};box-shadow:0 2px 8px rgba(0,0,0,.3);font:12px/1.45 var(--vscode-font-family,sans-serif);
  white-space:pre-wrap;opacity:0;transform:translateY(4px);transition:opacity .25s,transform .25s;pointer-events:none}
${P} .cc-bubble.show{opacity:1;transform:none}
${P}.flip .cc-bubble{right:auto;left:55%;border-radius:11px 11px 11px 2px}
${P} .cc-zzz{position:absolute;right:8%;top:18%;color:${T.accent};font:600 12px var(--vscode-font-family,sans-serif);opacity:0;pointer-events:none}
${P} .cc-fig.sleep~.cc-zzz{animation:cc-zzz 2.6s ease-in-out infinite}
${P} .cc-heart{position:absolute;top:12%;color:#e8508a;font:600 12px var(--vscode-font-family,sans-serif);white-space:nowrap;
  pointer-events:none;text-shadow:0 1px 2px rgba(0,0,0,.35);animation:cc-heart 1.4s ease-out forwards}
${P} .cc-tip{position:absolute;left:50%;bottom:100%;margin-bottom:4px;transform:translate(-50%,4px);padding:6px 10px;border-radius:8px;
  width:max-content;background:var(--vscode-editorHoverWidget-background,${T.paper});color:var(--vscode-editorHoverWidget-foreground,${T.ink});
  border:1px solid #e8508a;box-shadow:0 2px 8px rgba(0,0,0,.3);font:12px/1.5 var(--vscode-font-family,sans-serif);
  opacity:0;transition:opacity .15s,transform .15s;pointer-events:none;text-align:center}
${P}.tipping .cc-tip{opacity:1;transform:translate(-50%,0)}
${P}.tipping .cc-bubble{opacity:0}
${P} .cc-bar{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:1}
${P} .cc-arc{position:absolute;box-sizing:border-box;border:1.5px dashed rgba(${T.rgb},.55);border-radius:50%;
  clip-path:inset(50% -2px -2px -2px);opacity:0;transform:scale(.85);transition:opacity .2s,transform .25s;pointer-events:none}
${P}.hov .cc-arc{opacity:1;transform:scale(1)}
${P} .cc-bar>.cc-btn{position:absolute;margin:-13px 0 0 -13px;opacity:0;pointer-events:none;scale:.4;
  transition:opacity .18s,scale .22s cubic-bezier(.3,1.5,.5,1),transform .1s;transition-delay:var(--d,0s)}
${P}.hov .cc-bar>.cc-btn{opacity:1;scale:1;pointer-events:auto}
${P} .cc-btn.ol{background:#0f6cbd;border-color:#0a4f8c;color:#fff;font:700 14px/1 "Segoe UI",var(--vscode-font-family,sans-serif)}
${P} .cc-btn.wc{background:#07c160;border-color:#05964a;color:#fff;font:700 13px/1 var(--vscode-font-family,sans-serif)}
${P} .cc-btn[data-tip]:hover::after{content:attr(data-tip);position:absolute;top:100%;left:50%;transform:translateX(-50%);margin-top:4px;
  padding:2px 6px;border-radius:5px;white-space:nowrap;font:11px/1.4 var(--vscode-font-family,sans-serif);color:var(--vscode-editorHoverWidget-foreground,${T.ink});
  background:var(--vscode-editorHoverWidget-background,${T.paper});border:1px solid ${T.accent};pointer-events:none}
${P} .cc-btn{position:relative;width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;
  font-size:14px;cursor:pointer;background:var(--vscode-editorHoverWidget-background,${T.paper});border:1px solid ${T.accent};
  box-shadow:0 2px 6px rgba(0,0,0,.3);transition:transform .1s}
${P} .cc-btn:hover{transform:scale(1.12)}
${P} .cc-btn:active{transform:scale(.95)}
${P} .cc-btn.empty{opacity:.45}
${P} .cc-btn.gone{display:none}
${P} .cc-btn img{width:19px;height:auto;pointer-events:none}
${P} .cc-btn b:empty{display:none}
${P} .cc-pillow{position:absolute;left:50%;top:0;pointer-events:none;z-index:3;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}
${P} .cc-btn b{position:absolute;right:-4px;bottom:-3px;min-width:12px;height:12px;padding:0 2px;border-radius:6px;
  background:#e8508a;color:#fff;font:600 9px/12px var(--vscode-font-family,sans-serif);text-align:center}
${P} .cc-tip-hearts{color:#e8508a;letter-spacing:1px}
${P} .cc-tip-bar{height:4px;margin:3px 0 2px;border-radius:2px;background:rgba(232,80,138,.2);overflow:hidden}
${P} .cc-tip-bar>div{height:100%;background:#e8508a;border-radius:2px}
${P} .cc-tip-pts{opacity:.75;font-size:11px}
${P} .cc-tip-anniv{opacity:.85;font-size:11px;white-space:pre-line;margin-top:2px}
${P} .cc-tip-anniv:empty{display:none}
${M}{position:fixed;z-index:2600;min-width:150px;padding:4px 0;border-radius:6px;
  background:var(--vscode-menu-background,${T.paper});color:var(--vscode-menu-foreground,${T.ink});
  border:1px solid var(--vscode-menu-border,${T.accent});box-shadow:0 4px 14px rgba(0,0,0,.35);
  font:12px/1.4 var(--vscode-font-family,sans-serif);user-select:none;-webkit-user-select:none}
${M} .cc-mi{padding:4px 14px;cursor:pointer;white-space:nowrap;display:flex;justify-content:space-between;gap:14px}
${M} .cc-mi:hover{background:var(--vscode-menu-selectionBackground,${T.accent});color:var(--vscode-menu-selectionForeground,#fff)}
${M} .cc-mi.off{opacity:.45}
${M} .cc-mi .cc-note{opacity:.7}
${M} .cc-sep{height:1px;margin:4px 0;background:var(--vscode-menu-separatorBackground,rgba(128,128,128,.35))}
${M} .cc-mh{padding:3px 14px 1px;opacity:.6;font-size:11px}
${P}.dragging{transition:opacity .25s}
${P} .cc-peek{display:none;position:absolute;left:50%;top:50%;width:var(--pk-w);height:var(--pk-h);pointer-events:none;
  transform:translate(-50%,-50%) rotate(var(--pk-r,0deg)) translateY(36%);transition:transform .3s cubic-bezier(.3,.7,.4,1);
  filter:drop-shadow(0 1px 3px rgba(0,0,0,.35))}
${P} .cc-peek img{position:absolute;inset:0;width:100%;height:100%;visibility:hidden}
${P} .cc-peek img.on{visibility:visible}
${P}[class*="cling-"]{transform:none}
${P}.cling-b,${P}.cling-t{width:var(--pk-w);height:var(--pk-h)}
${P}.cling-l,${P}.cling-r{width:var(--pk-h);height:var(--pk-w)}
${P}.cling-b{--pk-r:0deg}${P}.cling-t{--pk-r:180deg}${P}.cling-l{--pk-r:90deg}${P}.cling-r{--pk-r:-90deg}
${P}[class*="cling-"] .cc-peek{display:block}
${P}.peek-out .cc-peek{transform:translate(-50%,-50%) rotate(var(--pk-r,0deg)) translateY(0)}
${P}[class*="cling-"] .cc-fig,${P}[class*="cling-"] .cc-zzz,
${P}[class*="cling-"] .cc-bar,${P}[class*="cling-"] .cc-tip{display:none!important}
${P}.cling-b .cc-bubble{bottom:104%}
${P}.cling-t .cc-bubble{bottom:auto;top:104%;border-radius:2px 11px 11px 11px}
${P}.cling-l .cc-bubble{right:auto;left:104%;bottom:auto;top:20%;border-radius:2px 11px 11px 11px}
${P}.cling-r .cc-bubble{right:104%;bottom:auto;top:20%;border-radius:11px 2px 11px 11px}
${P} .cc-fig.sway{animation:cc-sway 1.1s ease-in-out infinite}
${P} .cc-drop{position:absolute;top:-20%;width:1.5px;height:9px;border-radius:1px;background:rgba(120,170,230,.75);pointer-events:none;
  animation:cc-drop .9s linear forwards}
${P} .cc-flake{position:absolute;top:-12%;color:#fff;font-size:11px;pointer-events:none;text-shadow:0 0 2px rgba(80,120,180,.8);
  animation:cc-flake 3.6s linear forwards}
@keyframes cc-sway{0%,100%{transform:rotate(0)}25%{transform:rotate(-4deg)}75%{transform:rotate(4deg)}}
@keyframes cc-drop{0%{opacity:0;transform:translateY(0)}15%{opacity:1}100%{opacity:.2;transform:translateY(140px)}}
@keyframes cc-flake{0%{opacity:0;transform:translate(0,0) rotate(0)}15%{opacity:1}100%{opacity:0;transform:translate(14px,150px) rotate(200deg)}}
${P} .cc-meet{position:absolute;left:50%;bottom:0;width:calc(var(--cc-w) * 3);height:var(--cc-h);transform:translateX(-50%);pointer-events:none}
${P}[class*="cling-"] .cc-meet{display:none}
${P} .cc-table{position:absolute;left:6%;right:6%;bottom:-3%;height:38%;border-radius:50%;z-index:5;opacity:0;
  transform:translateY(45%) scale(.4,.6);transition:opacity .3s,transform .5s cubic-bezier(.3,1.5,.5,1);
  background:radial-gradient(ellipse at 50% 35%,#b9875a 0%,#8a5a35 62%,#6b4326 100%);border:2px solid #4e2f1a;box-shadow:0 9px 0 #4e2f1a,0 13px 12px rgba(0,0,0,.4)}
${P} .cc-meet.on .cc-table{opacity:1;transform:none}
${P} .cc-table b{position:absolute;left:50%;top:14%;transform:translateX(-50%);font-size:calc(var(--cc-h) * .1);font-weight:400}
${P} .cc-table s{position:absolute;top:30%;font-size:calc(var(--cc-h) * .06);text-decoration:none}
${P}.meeting .cc-fig{translate:0 5%;transition:translate .45s cubic-bezier(.3,1.4,.5,1)}
${P} .cc-fig{transition:translate .45s ease-out}
${P}{transition:opacity .25s,transform .35s cubic-bezier(.3,.7,.4,1),translate .6s cubic-bezier(.3,.8,.4,1)}
${P} .cc-mini{position:absolute;width:calc(var(--cc-w) * .56);height:calc(var(--cc-h) * .56);transform:translate(-50%,0) scale(0);
  transition:transform .4s cubic-bezier(.3,1.6,.5,1),opacity .4s,left .5s,bottom .5s;filter:drop-shadow(0 1px 2px rgba(0,0,0,.35))}
${P} .cc-mini.in{transform:translate(-50%,0) scale(1)}
${P} .cc-mini.out{transform:translate(-50%,10%) scale(.2,.05);opacity:0;transition:transform .3s ease-in,opacity .3s ease-in}
${P} .cc-mini img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:50% 100%;visibility:hidden}
${P} .cc-mini img.on{visibility:visible}
${P} .cc-mini.bob img{animation:cc-bob 2.4s ease-in-out infinite}
${P} .cc-mini i{position:absolute;left:50%;top:-4%;transform:translateX(-50%);font:600 10px var(--vscode-font-family,sans-serif);font-style:normal;
  color:#fff;background:${T.accent};border-radius:7px;padding:0 5px;white-space:nowrap;opacity:.9}
${P} .cc-puff{position:absolute;width:calc(var(--cc-w) * .7);aspect-ratio:1;transform:translate(-50%,50%);pointer-events:none;z-index:6}
${P} .cc-puff i{position:absolute;left:50%;top:50%;width:34%;aspect-ratio:1;border-radius:50%;margin:-17% 0 0 -17%;
  background:radial-gradient(circle,#fff 0%,rgba(255,240,225,.95) 45%,rgba(255,220,190,0) 72%);animation:cc-puff .65s ease-out forwards}
${P} .cc-puff b{position:absolute;left:50%;top:50%;font-size:11px;font-weight:400;animation:cc-spark .7s ease-out forwards}
${P} .cc-visit{position:absolute;bottom:0;left:82%;width:var(--cc-w);height:var(--cc-h);transform:translate(-50%,0) scale(0);transform-origin:50% 100%;
  transition:transform .35s cubic-bezier(.3,1.5,.5,1);pointer-events:none;z-index:2}
${P} .cc-visit.in{transform:translate(-50%,0) scale(1)}
${P} .cc-visit.out{transform:translate(-50%,10%) scale(.2,.05);opacity:0;transition:transform .3s ease-in,opacity .3s ease-in}
${P} .cc-visit img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:50% 100%;visibility:hidden}
${P} .cc-visit img.on{visibility:visible}
${P} .cc-visit.flip img{transform:scaleX(-1)}
${P}.give-l .cc-fig img.on{transform:scaleX(-1)}
@keyframes cc-puff{0%{transform:translate(0,0) scale(.2);opacity:1}100%{transform:translate(var(--dx),var(--dy)) scale(1.4);opacity:0}}
@keyframes cc-spark{0%{transform:translate(-50%,-50%) scale(.3);opacity:1}100%{transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy))) scale(1);opacity:0}}
@keyframes cc-heart{0%{opacity:0;transform:translate(-50%,6px)}20%{opacity:1}100%{opacity:0;transform:translate(-50%,-30px)}}
@keyframes cc-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}
@keyframes cc-breathe{0%,100%{transform:scale(1,1)}50%{transform:scale(1.012,.988)}}
@keyframes cc-hop{0%,100%{transform:translateY(0)}40%{transform:translateY(-10px)}}
@keyframes cc-shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-3px)}75%{transform:translateX(3px)}}
@keyframes cc-zzz{0%{opacity:0;transform:translateY(5px)}40%{opacity:.9}100%{opacity:0;transform:translateY(-12px)}}
/* 夜里在家靠在床头时，背后那扇窗的窗外：月亮（按真实月相）/ 雨 / 雪，都是画上去的（用户 2026-11-14 要求） */
${P} .cc-win{position:absolute;overflow:hidden;pointer-events:none;opacity:0;transition:opacity .5s}
${P}.inbed .cc-win{opacity:1}
${P} .cc-win i{position:absolute;display:block;border-radius:50%}
${P} .cc-drop{width:1px;height:6px;border-radius:0!important;background:linear-gradient(rgba(170,200,255,0),rgba(170,200,255,.85));animation:cc-fall linear infinite}
${P} .cc-flake{width:2px;height:2px;background:#fff;opacity:.9;animation:cc-drift linear infinite}
@keyframes cc-fall{from{transform:translateY(-20%)}to{transform:translateY(120%)}}
@keyframes cc-drift{from{transform:translate(0,-20%)}to{transform:translate(5px,120%)}}
/* 问「在家还是办公室」时气泡里的两个按钮 */
${P} .cc-ask{display:flex;gap:5px;margin-top:6px;pointer-events:auto}
${P} .cc-ask button{flex:1;font:inherit;font-size:11px;padding:2px 7px;border-radius:7px;cursor:pointer;
  border:1px solid ${T.accent};background:transparent;color:inherit;white-space:nowrap}
${P} .cc-ask button:hover{background:rgba(${T.rgb},.18)}
`;
