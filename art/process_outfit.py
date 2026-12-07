"""把换装帧 / 喂食帧处理成浮动版用的小图：抠图 → 与女仆装同一缩放比例 → 贴底居中 → 204×240 webp。
用法：<dsh python> process_outfit.py <maid|pajama|xmas|newyear|halloween|thanksgiving|birthday|adult|adult2[-xmas|-newyear|-pajama](书桌版，输出到 adult[-套装]/)|adult-xmas|adult-newyear> [预览图路径]
  maid      只处理 frames-raw/drink.png、cookie.png、send.png、catch.png（有的才处理）
  其他套装  处理 frames-raw/<套装>/*.png；眨眼帧 = 该套 idle + 女仆 blink 的眼部（套装 idle 是在女仆 idle 上只换衣服得来的，脸部对齐）
输出到 ../media/float/<套装>/。缩放比例取自女仆 idle 原图与 media/frames/idle.webp，保证各套装大小一致。"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from process import cutout

RAW = f'{HERE}/frames-raw'
CW, CH = 400, 470          # 与 process.py 的大图画布一致
FW, FH = 204, 240          # 浮动版小图

outfit = sys.argv[1]
preview = sys.argv[2] if len(sys.argv) > 2 else None
src = RAW if outfit == 'maid' else f'{RAW}/{outfit}'
out = f'{HERE}/../media/float/{outfit.replace("adult2", "adult")}'   # 大人版 2 代（书桌版）adult2[-套装] 替换 adult[-套装]/
os.makedirs(out, exist_ok=True)

# 缩放系数：女仆 idle 抠图后的高度 → media/frames/idle.webp 里的高度
maid_idle = Image.open(f'{RAW}/idle.png')
bb = cutout(maid_idle).getbbox()
ref = Image.open(f'{HERE}/../media/frames/idle.webp').getbbox()
s = (ref[3] - ref[1]) / (bb[3] - bb[1])
if outfit.startswith('adult'):   # 大人版个子高：按大人版女仆 idle 撑满画布高度来定比例，各帧共用（大人版节日装也用它，大小一致）
    ab = cutout(Image.open(f'{RAW}/{"adult2" if outfit.startswith("adult2") else "adult"}/idle.png')).getbbox()
    s = (CH - 8) / (ab[3] - ab[1])
print('scale', round(s, 4))

names = [n for n in ['drink', 'cookie', 'send', 'catch', 'rainstand', 'rainsit', 'rainstand-blink', 'rainsit-blink'] if os.path.exists(f'{RAW}/{n}.png')] if outfit == 'maid' else [n[:-4] for n in sorted(os.listdir(src)) if n.endswith('.png')]
raw = {n: Image.open(f'{src}/{n}.png') for n in names if os.path.exists(f'{src}/{n}.png')}

if outfit != 'maid':
    # 眨眼：女仆 idle 与 blink 的差异区域就是眼睛，把女仆 blink 的眼部贴到本套 idle 上
    mi, mb = maid_idle.convert('RGB'), Image.open(f'{RAW}/blink.png').convert('RGB')
    fy0, fy1 = .2, .45
    if outfit.startswith('adult'):   # 大人版有自己生成的 blink（在 idle 上只闭眼），脸在画面更靠上的位置；大人版节日装借用它的眼部
        mi, mb, fy0, fy1 = Image.open(f'{RAW}/adult/idle.png').convert('RGB'), Image.open(f'{RAW}/adult/blink.png').convert('RGB'), .08, .32
        if outfit.startswith('adult2'):   # 书桌版用自己的 idle/blink；节日装同构图，借 adult2 的眼部
            mi, mb, fy0, fy1 = Image.open(f'{RAW}/adult2/idle.png').convert('RGB'), Image.open(f'{RAW}/adult2/blink.png').convert('RGB'), .05, .3
        if outfit.startswith('adult2-') and os.path.exists(f'{src}/blink.png'):   # 构图不同的（床上睡衣）有自己的 blink
            mi, mb, fy0, fy1 = Image.open(f'{src}/idle.png').convert('RGB'), Image.open(f'{src}/blink.png').convert('RGB'), .03, .6
        if mb.size != mi.size: mb = mb.resize(mi.size, Image.LANCZOS)
    d = np.asarray(ImageChops.difference(mi, mb).convert('L')) > 40
    H, W = d.shape
    face = d[int(H*fy0):int(H*fy1), int(W*.3):int(W*.7)]
    face = face & (face.sum(1) > 20)[:, None]   # 只留差异明显的行（就是眼睛），零星噪点会把框拉到领结
    face = face & (face.sum(0) > 3)[None, :]
    ys, xs = np.nonzero(face)
    y0, y1 = ys.min() + int(H*fy0) - 12, ys.max() + int(H*fy0) + 12
    x0, x1 = xs.min() + int(W*.3) - 12, xs.max() + int(W*.3) + 12
    mask = Image.new('L', mi.size, 0); ImageDraw.Draw(mask).rectangle((x0, y0, x1, y1), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(5))
    oi = raw['idle'].convert('RGB')
    if oi.size != mb.size: oi = oi.resize(mb.size, Image.LANCZOS)
    raw['blink'] = Image.composite(mb, oi, mask)
    print('eye patch', (x0, y0, x1, y1))

def longest_run(mask, gap):
    """一维布尔数组里最长的一段 True（中间断开不超过 gap 也算一段），返回 (起, 止)。"""
    idx = np.nonzero(mask)[0]
    if not len(idx): return None
    best, start = (idx[0], idx[0]), idx[0]
    for a, b in zip(idx, idx[1:]):
        if b - a > gap: start = b
        if b - start > best[1] - best[0]: best = (start, b)
    if idx[-1] - start > best[1] - best[0]: best = (start, idx[-1])
    return best

def eye_patch(open_im, shut_im):
    """雨天图的眨眼：shut_im 是在 open_im 上只闭眼出的图，取两者差别最集中的一块（眼睛），只把这块贴回 open_im。"""
    o, c = open_im.convert('RGB'), shut_im.convert('RGB')
    if c.size != o.size: c = c.resize(o.size, Image.LANCZOS)
    d = np.asarray(ImageChops.difference(o, c).convert('L')) > 40
    rows = longest_run(d.sum(1) > 15, 8)
    if not rows: return o
    band = d[rows[0]:rows[1] + 1]
    cols = longest_run(band.sum(0) > 2, 60)
    y0, y1, x0, x1 = rows[0] - 12, rows[1] + 12, cols[0] - 12, cols[1] + 12
    print('  eye patch', (x0, y0, x1, y1))
    mask = Image.new('L', o.size, 0); ImageDraw.Draw(mask).rectangle((x0, y0, x1, y1), fill=255)
    return Image.composite(c, o, mask.filter(ImageFilter.GaussianBlur(5)))

for n in [n for n in raw if n.endswith('-blink')]:
    if n[:-6] in raw: raw[n] = eye_patch(raw[n[:-6]], raw[n])

def despeckle(im, min_px=40):
    """去掉跟人物不相连的小碎块（原图背景的杂纹抠图后残留的小点）"""
    from collections import deque
    al = np.asarray(im)[:, :, 3].copy(); h, w = al.shape
    seen = np.zeros((h, w), bool)
    for sy, sx in zip(*np.nonzero(al > 8)):
        if seen[sy, sx]: continue
        seen[sy, sx] = True; q = deque([(sy, sx)]); pts = []
        while q:
            y, x = q.popleft(); pts.append((y, x))
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    ny, nx = y+dy, x+dx
                    if 0 <= ny < h and 0 <= nx < w and al[ny, nx] > 8 and not seen[ny, nx]:
                        seen[ny, nx] = True; q.append((ny, nx))
        if len(pts) < min_px:
            ys, xs = zip(*pts); al[list(ys), list(xs)] = 0
    out = im.copy(); out.putalpha(Image.fromarray(al)); return out

def keep_white(im, cut_im):
    """白手套之类贴着白底的白色部位会被背景漫灌一起抠掉（轮廓线有小缺口）。
    把深色轮廓线加粗 3px 堵住缺口，重新从边缘漫灌背景；原来被删、但离新背景超过 4px 的白色块补回来。"""
    from collections import deque
    a = np.asarray(im.convert('RGB')).astype(int); h, w = a.shape[:2]
    mn, mx = a.min(2), a.max(2)
    cand = (mn > 195) & (mx - mn < 14)
    line = Image.fromarray(((mx < 150) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7))
    free = cand & ~(np.asarray(line) > 0)
    bg = np.zeros((h, w), bool); q = deque()
    for y in range(h):
        for x in (0, w-1):
            if free[y, x] and not bg[y, x]: bg[y, x] = True; q.append((y, x))
    for x in range(w):
        for y in (0, h-1):
            if free[y, x] and not bg[y, x]: bg[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1,0),(-1,0),(0,1),(0,-1)):
            ny, nx = y+dy, x+dx
            if 0 <= ny < h and 0 <= nx < w and free[ny, nx] and not bg[ny, nx]: bg[ny, nx] = True; q.append((ny, nx))
    near = np.asarray(Image.fromarray((bg * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9))) > 0
    al = np.asarray(cut_im)[:, :, 3].copy()
    back = (al < 128) & ~near
    # 只补成块的（零星点不补）：要求 3x3 邻域大多也是 back
    dense = np.asarray(Image.fromarray((back * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3))) > 0
    dense = np.asarray(Image.fromarray((dense * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))) > 0
    al[dense] = 255
    out = im.convert('RGBA'); out.putalpha(Image.fromarray(al)); return out

KEEP_WHITE = {'birthday'}   # 有白手套的套装
STRICT_BG = {'adult2-pajama'}   # 白被子贴着白底：只认接近纯白的为背景
cut = {n: (cutout(im, 238, 9) if outfit in STRICT_BG else cutout(im)) for n, im in raw.items()}
if outfit in KEEP_WHITE:
    cut = {n: keep_white(raw[n], c) for n, c in cut.items()}
for n, im in cut.items():
    b = im.getbbox(); c = im.crop(b)
    k = min(CW / c.width, (CH - 4) / c.height) if n.startswith(('rain', 'bed')) else s   # 雨天带伞图和夜里的床铺场景都撑满画布
    if n.startswith('bed') and 'bed' in cut:     # 床上几张共用 bed 的外框，切帧时整个卧室场景不跳
        b = cut['bed'].getbbox(); c = im.crop(b); k = min(CW / c.width, (CH - 4) / c.height)
    elif n.endswith('-blink') and n[:-6] in cut:   # 雨天眨眼图按睁眼图的外框裁和缩放，叠上去不跳
        b = cut[n[:-6]].getbbox(); c = im.crop(b); k = min(CW / c.width, (CH - 4) / c.height)   # 雨天带伞图：伞占地方，撑满画布，人才不显小
    c = c.resize((round(c.width*k), round(c.height*k)), Image.LANCZOS)
    if c.width > CW: c = c.resize((CW, round(c.height*CW/c.width)), Image.LANCZOS)
    if c.height > CH - 4: c = c.resize((round(c.width*(CH-4)/c.height), CH-4), Image.LANCZOS)
    canvas = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
    rb = cut['idle'].getbbox() if n in ('idle', 'blink') and 'idle' in cut else b
    cx = round(((b[0]+b[2])/2 - (rb[0]+rb[2])/2) * s) if n in ('idle', 'blink') else 0
    canvas.alpha_composite(c, ((CW - c.width)//2 + cx, CH - c.height - 4))
    small = despeckle(canvas.resize((FW, FH), Image.LANCZOS))
    small.save(f'{out}/{n}.webp', 'WEBP', quality=90, method=6)
    print(n, c.size, os.path.getsize(f'{out}/{n}.webp')//1024, 'KB')

if preview:
    order = [n for n in ['idle','blink','wave','working','thinking','tea','happy','surprised','sleepy','drink','cookie','send','catch','pillowhit','pillowthrow','pillowhug','rainstand','rainstand-blink','rainsit','rainsit-blink','bed','bed-blink','bedreach','bedwork','bedwork-blink'] if os.path.exists(f'{out}/{n}.webp')]
    pv = Image.new('RGB', (FW*len(order), FH*2), (30, 30, 46))
    ImageDraw.Draw(pv).rectangle((0, FH, pv.width, FH*2), fill=(245, 240, 232))
    for i, n in enumerate(order):
        f = Image.open(f'{out}/{n}.webp'); pv.paste(f, (i*FW, 0), f); pv.paste(f, (i*FW, FH), f)
    pv.save(preview); print('preview', preview, order)
