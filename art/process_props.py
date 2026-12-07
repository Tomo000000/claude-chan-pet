"""道具小图：frames-raw/props/<名>.png（白底）→ 抠图、裁边、缩到 PW 宽 → ../media/float/props/<名>.webp。
用法：<dsh python> process_props.py [名...]（默认全部）。float.js 用 FRAMES['props/<名>']，不当成换装帧。"""
import os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from process import cutout
PW = 96
src, out = f'{HERE}/frames-raw/props', f'{HERE}/../media/float/props'
os.makedirs(out, exist_ok=True)
for n in sys.argv[1:] or [f[:-4] for f in sorted(os.listdir(src)) if f.endswith('.png')]:
    im = cutout(Image.open(f'{src}/{n}.png'))
    im = im.crop(im.getbbox())
    im = im.resize((PW, round(im.height * PW / im.width)), Image.LANCZOS)
    im.save(f'{out}/{n}.webp', 'WEBP', quality=90, method=6)
    print(n, im.size, os.path.getsize(f'{out}/{n}.webp'), 'B')
