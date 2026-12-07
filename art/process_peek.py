"""扒窗边的探头帧 → ../media/float/peek/（女仆）和 ../media/float/peek-<套装>/（各套装），底边就是扒着的边沿。
用法：<dsh python> process_peek.py [预览图]
- 女仆 frames-raw/peek/{idle,blink,happy}.png、大人版 frames-raw/peek/adult/ 同样三张：各自处理。
  画面底部那条"墙头"细线和它下面的部分切掉，三张统一按 idle 的框裁；blink 只取眼部贴回 idle，避免眨眼跳动。
- 其他套装 frames-raw/peek/<套装>/idle.png 是在女仆（adult-* 是在大人版）探头 idle 上只换头饰得来的，脸没动：
  blink / happy 直接把底图那套的脸（眼睛到嘴）贴过来。会打印脸部对齐误差 face diff，明显偏大（>12）说明生成时人物挪了位置，要重出。
- 各套输出宽度 = 204 × 本套裁剪宽 / 底图那套裁剪宽，头一样大；帽子高的图更高。float.js 按图自身尺寸摆。"""
import os, sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from process import cutout
PW = 204
SRC, OUT = f'{HERE}/frames-raw/peek', f'{HERE}/../media/float'

def diff_box(a, b, y0f, y1f, x0f=.2, x1f=.8, pad=14):
    d = np.asarray(ImageChops.difference(a, b).convert('L')) > 40
    H, W = d.shape
    f = d[int(H*y0f):int(H*y1f), int(W*x0f):int(W*x1f)]
    f = f & (f.sum(1) > 20)[:, None]; f = f & (f.sum(0) > 3)[None, :]
    ys, xs = np.nonzero(f)
    return (xs.min() + int(W*x0f) - pad, ys.min() + int(H*y0f) - pad, xs.max() + int(W*x0f) + pad, ys.max() + int(H*y0f) + pad)

def patch(src, dst, box, blur=6):
    m = Image.new('L', dst.size, 0); ImageDraw.Draw(m).rectangle(box, fill=255)
    return Image.composite(src, dst, m.filter(ImageFilter.GaussianBlur(blur)))

def ledge_of(cut_idle):
    al = np.asarray(cut_idle)[:, :, 3] > 0; H = al.shape[0]; rows = al.mean(1)
    y = next((y for y in range(H - 1, int(H*.6), -1) if rows[y] > .6), None)   # 从下往上找，别把脸部的宽行当成墙头
    return y if y is not None else max(np.nonzero(al.any(1))[0]) + 1

def save_set(name, cut, ledge, base_w=None, base_x=None):
    """按三张的并集框裁（底边 = 墙头线）。base_w/base_x：底图那套的裁剪宽和左右范围，用来保持头一样大"""
    box = None
    for n, c in cut.items():
        a = np.asarray(c).copy(); a[ledge:, :, 3] = 0; cut[n] = Image.fromarray(a)
        b = cut[n].getbbox(); box = b if box is None else (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
    x0, x1 = box[0], box[2]
    if base_x: x0, x1 = min(x0, base_x[0]), max(x1, base_x[1])
    box = (x0, box[1], x1, ledge)
    wout = PW if not base_w else round(PW * (x1 - x0) / base_w)
    out = f'{OUT}/{name}'; os.makedirs(out, exist_ok=True)
    for n, c in cut.items():
        c = c.crop(box); c = c.resize((wout, round(c.height * wout / c.width)), Image.LANCZOS)
        c.save(f'{out}/{n}.webp', 'WEBP', quality=90, method=6)
    print(name, c.size, os.path.getsize(f'{out}/idle.webp') // 1024, 'KB')
    return (x1 - x0), (x0, x1)

def load3(d):
    raw = {n: Image.open(f'{d}/{n}.png').convert('RGB') for n in ('idle', 'blink', 'happy')}
    for n in raw:
        if raw[n].size != raw['idle'].size: raw[n] = raw[n].resize(raw['idle'].size, Image.LANCZOS)
    return raw

def full_set(d, name):
    """有自己三张图的（女仆、大人版）。返回 (raw, 脸部框, 墙头线, 裁剪宽, 左右范围)"""
    raw = load3(d)
    eye = diff_box(raw['idle'], raw['blink'], .25, .85)
    raw['blink'] = patch(raw['blink'], raw['idle'], eye)
    face = diff_box(raw['idle'], raw['happy'], .25, .9)
    face = (min(face[0], eye[0]), min(face[1], eye[1]), max(face[2], eye[2]), max(face[3], eye[3]))
    cut = {n: cutout(im) for n, im in raw.items()}
    ledge = ledge_of(cut['idle'])
    w, xr = save_set(name, cut, ledge)
    print(' ', name, 'eye', eye, 'face', face, 'ledge', ledge)
    return raw, face, ledge, w, xr

bases = {'maid': full_set(SRC, 'peek')}
if os.path.exists(f'{SRC}/adult/idle.png'): bases['adult'] = full_set(f'{SRC}/adult', 'peek-adult')
for o in sorted(os.listdir(SRC)):
    d = f'{SRC}/{o}'
    if o.startswith('_') or o == 'adult' or not os.path.exists(f'{d}/idle.png'): continue
    key = 'adult' if o.startswith('adult-') else 'maid'
    if key not in bases: print('skip', o, '(缺底图)'); continue
    braw, face, ledge, bw, bx = bases[key]
    idle = Image.open(f'{d}/idle.png').convert('RGB')
    if idle.size != braw['idle'].size: idle = idle.resize(braw['idle'].size, Image.LANCZOS)
    fd = np.asarray(ImageChops.difference(idle.crop(face), braw['idle'].crop(face)).convert('L')).mean()
    raw = {'idle': idle, 'blink': patch(braw['blink'], idle, face), 'happy': patch(braw['happy'], idle, face)}
    cut = {n: cutout(im) for n, im in raw.items()}
    save_set('peek-' + o, cut, min(ledge, ledge_of(cut['idle'])) if abs(ledge_of(cut['idle']) - ledge) < 12 else ledge, bw, bx)
    print(' ', o, 'face diff', round(float(fd), 1), '(偏大说明没对齐)' if fd > 12 else '')

if len(sys.argv) > 1:
    names = sorted(n for n in os.listdir(OUT) if n.startswith('peek'))
    ims = [[Image.open(f'{OUT}/{n}/{f}.webp') for f in ('idle', 'blink', 'happy')] for n in names]
    cw = max(i[0].width for i in ims) + 6; ch = max(i[0].height for i in ims) + 6
    pv = Image.new('RGB', (cw * 3, ch * len(ims)), (30, 30, 46))
    for r, row in enumerate(ims):
        if r % 2: ImageDraw.Draw(pv).rectangle((0, r * ch, pv.width, (r + 1) * ch), fill=(245, 240, 232))
        for i, f in enumerate(row): pv.paste(f, (i * cw + (cw - f.width) // 2, (r + 1) * ch - f.height), f)
    pv.save(sys.argv[1]); print('preview', names)
