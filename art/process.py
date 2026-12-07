"""把 frames-raw/*.png 处理成桌宠用的透明帧：去白底和地面阴影、统一缩放、贴底居中到同一画布。
用法：<dsh python> process.py   输出到 ../media/frames/*.webp 和 preview.png"""
import os
from PIL import Image, ImageDraw, ImageFilter, ImageChops
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
RAW, OUT = f'{HERE}/frames-raw', f'{HERE}/../media/frames'

def cutout(im, bg_min=195, bg_spread=14):
    """背景 = 与画布边缘连通的近背景色区域 + 被头发围住、颜色呈中性且接近背景的成块区域。
    围裙等米白色偏暖（R-B 约 15），用 R-B 区分，不会被误删。
    bg_min/bg_spread：连通背景的亮度下限和中性程度；床上睡衣这种贴着白底的大片白被子用更严的值（只认接近纯白的）。"""
    from collections import deque
    rgb = im.convert('RGB'); w, h = rgb.size
    a = np.asarray(rgb).astype(int)
    edge = np.concatenate([a[:4].reshape(-1,3), a[-4:].reshape(-1,3), a[:, :4].reshape(-1,3), a[:, -4:].reshape(-1,3)])
    bgc = np.median(edge, 0)
    mn, mx = a.min(2), a.max(2)
    warm = a[:, :, 0] - a[:, :, 2]
    dist = np.abs(a - bgc).max(2)
    # 连通背景（含浅灰地面阴影）：中性、偏亮
    cand = (mn > bg_min) & (mx - mn < bg_spread)
    # 封闭空隙候选：更严格，必须非常接近背景色且中性
    def components(mask):
        """逐个返回 mask 中的 4 连通块（像素列表, 是否碰到边缘）"""
        seen = np.zeros((h, w), bool)
        for sy, sx in zip(*np.nonzero(mask)):
            if seen[sy, sx]: continue
            seen[sy, sx] = True; q = deque([(sy, sx)]); pts = []; touch = False
            while q:
                y, x = q.popleft(); pts.append((y, x))
                if y in (0, h-1) or x in (0, w-1): touch = True
                for dy, dx in ((1,0),(-1,0),(0,1),(0,-1)):
                    ny, nx = y+dy, x+dx
                    if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not seen[ny, nx]:
                        seen[ny, nx] = True; q.append((ny, nx))
            yield pts, touch
    bg = np.zeros((h, w), bool)
    # 第 1 步：与边缘连通的背景（含浅灰阴影）
    for pts, touch in components(cand):
        if touch:
            ys, xs = zip(*pts); bg[list(ys), list(xs)] = True
    # 第 2 步：剩下的封闭空隙，颜色接近背景、基本中性、成块
    gap = (dist <= 14) & (np.abs(warm) <= 9) & ~bg
    # 头发橙色：R 高、G 中、B 低
    R, G, B = a[:, :, 0], a[:, :, 1], a[:, :, 2]
    hair = (R > 170) & (G > 60) & (G < 175) & (B < 130) & (R - B > 90)
    for pts, touch in components(gap):
        if len(pts) < 12: continue
        ys, xs = np.array(pts).T
        y0, y1, x0, x1 = max(ys.min()-3, 0), min(ys.max()+4, h), max(xs.min()-3, 0), min(xs.max()+4, w)
        comp = np.zeros((y1-y0, x1-x0), bool); comp[ys-y0, xs-x0] = True
        ring = np.asarray(Image.fromarray(comp.astype(np.uint8)*255).filter(ImageFilter.MaxFilter(5))) > 0
        ring &= ~comp
        # 再往外一圈，跳过抗锯齿的过渡色
        ring2 = np.asarray(Image.fromarray(ring.astype(np.uint8)*255).filter(ImageFilter.MaxFilter(5))) > 0
        ring2 &= ~ring & ~comp
        nb = ring2
        frac = (hair[y0:y1, x0:x1][nb] | bg[y0:y1, x0:x1][nb]).mean() if nb.any() else 0
        if frac >= 0.6:
            bg[ys, xs] = True
    m = Image.fromarray((bg * 255).astype(np.uint8))
    alpha = m.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(0.8)).point(lambda v: 255 - v)
    out = im.convert('RGBA'); out.putalpha(alpha)
    return out

def main():
    os.makedirs(OUT, exist_ok=True)
    raw = {n[:-4]: Image.open(f'{RAW}/{n}') for n in os.listdir(RAW) if n.endswith('.png')}
    # 眨眼帧 = 待机帧 + 眨眼图的眼部（两图已对齐）
    idle, blink = raw['idle'].convert('RGB'), raw['blink'].convert('RGB')
    d = np.asarray(ImageChops.difference(idle, blink).convert('L')) > 40
    H, W = d.shape
    face = d[int(H*.2):int(H*.45), int(W*.3):int(W*.7)]
    ys, xs = np.nonzero(face)
    y0, y1 = ys.min() + int(H*.2) - 12, ys.max() + int(H*.2) + 12
    x0, x1 = xs.min() + int(W*.3) - 12, xs.max() + int(W*.3) + 12
    mask = Image.new('L', idle.size, 0); ImageDraw.Draw(mask).rectangle((x0, y0, x1, y1), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(5))
    raw['blink'] = Image.composite(blink, idle, mask)
    print('eye patch', (x0, y0, x1, y1))

    cut = {n: cutout(im) for n, im in raw.items()}
    # 统一比例：以站立帧的平均高度为基准缩放到 440px，所有帧用同一缩放系数
    heights = [cut[n].getbbox()[3] - cut[n].getbbox()[1] for n in cut if n != 'sleepy']
    s = 440 / (sum(heights) / len(heights))
    CW, CH = 400, 470
    for n, im in cut.items():
        bb = im.getbbox(); c = im.crop(bb)
        c = c.resize((round(c.width*s), round(c.height*s)), Image.LANCZOS)
        if c.width > CW: c = c.resize((CW, round(c.height*CW/c.width)), Image.LANCZOS)
        canvas = Image.new('RGBA', (CW, CH), (0,0,0,0))
        # 待机/眨眼必须完全同位：两者用同一个包围盒定位
        ref_bb = cut['idle'].getbbox() if n in ('idle','blink') else bb
        cx = round(((bb[0]+bb[2])/2 - (ref_bb[0]+ref_bb[2])/2) * s) if n in ('idle','blink') else 0
        canvas.alpha_composite(c, ((CW - c.width)//2 + cx, CH - c.height - 4))
        canvas.save(f'{OUT}/{n}.webp', 'WEBP', quality=88, method=6)
        print(n, c.size, os.path.getsize(f'{OUT}/{n}.webp')//1024, 'KB')
    # 预览：深色和浅色底各一排
    names = ['idle','blink','wave','working','thinking','tea','happy','surprised','sleepy']
    pv = Image.new('RGB', (CW//2*len(names), CH), (30,30,46))
    ImageDraw.Draw(pv).rectangle((0, CH//2, pv.width, CH), fill=(245,240,232))
    for i, n in enumerate(names):
        f = Image.open(f'{OUT}/{n}.webp').resize((CW//2, CH//2))
        pv.paste(f, (i*CW//2, 0), f); pv.paste(f, (i*CW//2, CH//2), f)
    pv.save('frames-preview.png')


if __name__ == '__main__':
    main()
