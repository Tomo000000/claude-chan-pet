// headless Chrome：截图 / 取 DOM。每次用全新的用户目录，localStorage 不会串到下一次。
// headless 里 rAF 和 CSS 过渡不走，测试页要关掉 transition；时间用 --virtual-time-budget 推进（不真等）。
const { execFileSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

function chrome(html, { png, dom = false, ms = 6000, w = 900, h = 600 }) {
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-chrome-'));
  const args = ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
    `--user-data-dir=${prof}`, `--window-size=${w},${h}`, `--virtual-time-budget=${ms}`, '--force-device-scale-factor=1'];
  if (png) args.push(`--screenshot=${path.resolve(png)}`);
  if (dom) args.push('--dump-dom');
  try { return execFileSync(CHROME, [...args, 'file://' + path.resolve(html)], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 60000, maxBuffer: 512 << 20 }); }
  finally { fs.rmSync(prof, { recursive: true, force: true }); }
}

/** 页里共用的确定性：固定随机数种子、把时钟拨到 at（之后按虚拟时间走） */
const determinism = (at, seed = 7) => `<script>(function(){
let s=${seed}>>>0;Math.random=function(){s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};
const RD=Date,off=${new Date(at).getTime()}-RD.now();class D extends RD{constructor(...a){if(a.length)super(...a);else super(RD.now()+off);}static now(){return RD.now()+off;}}window.Date=D;})()</script>`;

/** 按 "动作@毫秒,…" 安排鼠标动作：hover（移到她身上）、click（在她身上按下松开）、menu（右键）、leave、tap=<选择器> */
const actions = (rootSel, spec) => `<script>(function(){
const at=(ms,fn)=>setTimeout(fn,ms);
const c=()=>{const r=document.querySelector(${JSON.stringify(rootSel)}).getBoundingClientRect();return{clientX:r.left+r.width/2,clientY:r.top+r.height*.55,bubbles:true,button:0};};
const A={hover:()=>dispatchEvent(new MouseEvent('mousemove',c())),
  leave:()=>dispatchEvent(new MouseEvent('mousemove',{clientX:5,clientY:5,bubbles:true})),
  click:()=>{document.querySelector(${JSON.stringify(rootSel)}).dispatchEvent(new MouseEvent('mousedown',c()));dispatchEvent(new MouseEvent('mouseup',c()));},
  menu:()=>document.querySelector(${JSON.stringify(rootSel)}).dispatchEvent(new MouseEvent('contextmenu',c()))};
// tap=<选择器>：直接点页面里某个元素（如悬停按钮 .cc-btn.ol）
for(const p of ${JSON.stringify(spec || '')}.split(',').filter(Boolean)){const i=p.lastIndexOf('@'),a=i<0?p:p.slice(0,i),ms=i<0?3000:+p.slice(i+1);
  at(ms,a.startsWith('tap=')?()=>{const e=document.querySelector(a.slice(4));if(e)e.click();}:A[a]);}
})()</script>`;

/** 解析 --k v / --flag */
function argv(list) {
  const o = { _: [] };
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    if (a.startsWith('--')) { const k = a.slice(2); o[k] = list[i + 1] && !list[i + 1].startsWith('--') ? list[++i] : true; }
    else o._.push(a);
  }
  return o;
}

module.exports = { chrome, determinism, actions, argv };
