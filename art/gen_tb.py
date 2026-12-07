"""Touch Bar 用的 PNG 图标（0.14.0，用户 2026-11-14 要求）。
用法：<dsh python> gen_tb.py
- VS Code 的 Touch Bar 项只认 PNG 文件路径（主进程 nativeImage.createFromPath，每次菜单重建都重新读文件、不缓存），
  所以把 media/float/<套装>/<帧>.webp 预先转成 media/tb/<套装>/<帧>.png（高 60px，和 VS Code 自带的 back-tb.png 同规格）。
  运行时 extension.js 只是把当前该显示的那张复制成 media/tb/now.png，再翻一下 context key 逼菜单重建。
- 另外渲染状态文字 media/tb/txt/<状态>.png（PingFang 白字）和按钮图标 media/tb/ui/<名>.png（Apple Color Emoji）。
"""
import os, sys
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
FLOAT = os.path.join(ROOT, 'media', 'float')
OUT = os.path.join(ROOT, 'media', 'tb')
H = 60                      # Touch Bar 图标高度（@2x，AppKit 会缩到 30pt）
FRAMES = ['idle', 'blink', 'working', 'thinking', 'wave', 'surprised', 'tea', 'happy', 'sleepy',
          'rainstand', 'rainsit']
CJK = '/System/Library/Fonts/STHeiti Medium.ttc'
EMOJI = '/System/Library/Fonts/Apple Color Emoji.ttc'


def frame_png(src, dst):
    im = Image.open(src).convert('RGBA')
    bb = im.getbbox()
    if bb:
        im = im.crop(bb)
    w = max(1, round(im.width * H / im.height))
    im = im.resize((w, H), Image.LANCZOS)
    im.save(dst)
    return im.size


def text_png(text, dst, size=30, color=(236, 238, 243, 255)):
    f = ImageFont.truetype(CJK, size)
    tmp = Image.new('RGBA', (10, 10))
    bb = ImageDraw.Draw(tmp).textbbox((0, 0), text, font=f)
    im = Image.new('RGBA', (bb[2] - bb[0] + 8, H), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((4 - bb[0], (H - (bb[3] - bb[1])) // 2 - bb[1]), text, font=f, fill=color)
    im.save(dst)
    return im.size


def emoji_png(ch, dst):
    """Apple Color Emoji 是点阵字体，PIL 只认几档固定字号（20/26/32/40/48/64/96/160），用 96 再缩到 H。"""
    f = ImageFont.truetype(EMOJI, 96)
    im = Image.new('RGBA', (160, 160), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((10, 10), ch, font=f, embedded_color=True)
    bb = im.getbbox()
    if bb:
        im = im.crop(bb)
    im = im.resize((round(im.width * H / im.height), H), Image.LANCZOS)
    im.save(dst)
    return im.size


os.makedirs(OUT, exist_ok=True)
n = 0
for outfit in sorted(os.listdir(FLOAT)):
    d = os.path.join(FLOAT, outfit)
    if not os.path.isdir(d) or outfit in ('props', 'whalechan') or outfit.startswith('peek'):
        continue
    od = os.path.join(OUT, outfit)
    os.makedirs(od, exist_ok=True)
    got = []
    for fr in FRAMES:
        src = os.path.join(d, fr + '.webp')
        if os.path.exists(src):
            frame_png(src, os.path.join(od, fr + '.png'))
            got.append(fr)
            n += 1
    print(outfit, len(got), ' '.join(got))

td = os.path.join(OUT, 'txt'); os.makedirs(td, exist_ok=True)
for key, s in {'idle': '待命中', 'working': '干活中…', 'waiting': '等你确认 →',
               'done': '做完啦！', 'error': '出错了…',
               'ja-idle': '待機中', 'ja-working': 'お仕事中…', 'ja-waiting': '確認待ち →',
               'ja-done': '完了です！', 'ja-error': 'エラー…',
               'en-idle': 'Standing by', 'en-working': 'Working…', 'en-waiting': 'Needs you →',
               'en-done': 'Done!', 'en-error': 'Error…'}.items():
    print('txt', key, text_png(s, os.path.join(td, key + '.png')))

ud = os.path.join(OUT, 'ui'); os.makedirs(ud, exist_ok=True)
for key, ch in {'tea': '☕', 'cookie': '🍪', 'heart': '❤️', 'wait': '⏳', 'pillow': '🛏'}.items():
    try:
        print('ui', key, emoji_png(ch, os.path.join(ud, key + '.png')))
    except Exception as e:
        print('ui FAIL', key, e)

# 0.20.0（用户 2026-11-14 要求）：扔枕头用她的枕头道具图，Outlook 键画成和悬停按钮一样的蓝底白 O
print('ui pillow', frame_png(os.path.join(FLOAT, 'props', 'pillow.webp'), os.path.join(ud, 'pillow.png')))
def outlook_png(dst):
    im = Image.new('RGBA', (H, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((4, 4, H - 4, H - 4), radius=12, fill=(15, 108, 189, 255))
    f = ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc', 38, index=1)
    bb = d.textbbox((0, 0), 'O', font=f)
    d.text(((H - (bb[2] - bb[0])) / 2 - bb[0], (H - (bb[3] - bb[1])) / 2 - bb[1]), 'O', font=f, fill=(255, 255, 255, 255))
    im.save(dst); return im.size
print('ui outlook', outlook_png(os.path.join(ud, 'outlook.png')))

# 切到 dsh 的按钮用鲸鱼娘本人（0.15.4，用户 2026-11-14 要求把 ❤️ 换成 dsh）
print('ui dsh', frame_png(os.path.join(FLOAT, 'whalechan', 'idle.webp'), os.path.join(ud, 'dsh.png')))

# now.png / status.png：装包时的占位图，运行时被 extension.js 覆盖
import shutil
for _s in ('a', 'b'): shutil.copy(os.path.join(OUT, 'maid', 'idle.png'), os.path.join(OUT, 'pet-%s.png' % _s))
for _s in ('a', 'b'): shutil.copy(os.path.join(td, 'idle.png'), os.path.join(OUT, 'txt-%s.png' % _s))
print('frames', n)
