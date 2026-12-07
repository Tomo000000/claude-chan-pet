# 从图片四边做泛洪，把和边缘连通的近白色背景变透明；人物内部的白色衣服不受影响。
import sys
from PIL import Image, ImageDraw, ImageFilter
src, dst = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGBA')
w, h = im.size
mask_src = im.convert('RGB')
# 在副本上用洋红泛洪，只吞掉与边缘相连、接近白色的区域
probe = mask_src.copy()
for x in range(0, w, 8):
    for y in (0, h - 1):
        if sum(probe.getpixel((x, y))) > 3 * 235:
            ImageDraw.floodfill(probe, (x, y), (255, 0, 255), thresh=40)
for y in range(0, h, 8):
    for x in (0, w - 1):
        if sum(probe.getpixel((x, y))) > 3 * 235:
            ImageDraw.floodfill(probe, (x, y), (255, 0, 255), thresh=40)
bg = Image.new('L', (w, h), 0)
pp, bp = probe.load(), bg.load()
for y in range(h):
    for x in range(w):
        if pp[x, y] == (255, 0, 255):
            bp[x, y] = 255
# 边缘柔化一点，避免白边锯齿
alpha = bg.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1)).point(lambda v: 255 - v)
im.putalpha(alpha)
im.crop(im.getbbox()).save(dst)
print('saved', dst, im.crop(im.getbbox()).size)
