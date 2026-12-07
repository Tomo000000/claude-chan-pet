#!/bin/sh
# 道具小图（Seedream 5.0 pro，按张计费，已有的跳过）。输出 frames-raw/props/<名>.png（白底），process_props.py 抠图缩小。
#   pillow  枕头大战扔的枕头（与 gen_outfit.sh 睡衣帧里抱的枕头同款）
#   umbrella 下雨天撑在她头上的伞
set -u
cd "$(dirname "$0")"
EP=${SEEDREAM_EP:?set SEEDREAM_EP to your Volcano Ark Seedream endpoint id}
DIR=frames-raw/props; mkdir -p "$DIR"
p() { case "$1" in
  pillow) echo "一个奶油色的方形软枕头，枕面印着浅橙色小星星，四角圆润蓬松，深棕色细描边，日系Q版赛璐璐插画风格，正面略带俯视角度，单独一个物体居中，纯白色背景，无阴影，无文字。" ;;
  umbrella) echo "一把撑开的橙色透明塑料雨伞，伞面上印着白色小圆点，伞面边缘挂着几颗小水珠，木色弯钩伞柄，从斜前方略微仰视的角度看，伞柄朝下，日系Q版赛璐璐插画风格，深棕色细描边，单独一个物体居中，纯白色背景，无阴影，无文字。" ;;
esac; }
for f in ${@:-pillow umbrella}; do
  if [ -f "$DIR/$f.png" ]; then echo "skip props/$f"; continue; fi
  tmp="$DIR/_$f"; mkdir -p "$tmp"
  ARKCLI_NO_UPDATE_NOTIFIER=1 ARKCLI_CALLER_TYPE=ai_agent ARKCLI_CALLER_NAME=claude-code ARKCLI_SKILL_NAME=arkcli-gen \
  arkcli +gen --model "$EP" --modality image --size 1024x1024 \
    --output-format png --watermark=false --seed 20261111 --save-to "$tmp" --name "$f" \
    --no-gallery --no-open --format json "$(p "$f")" > "$tmp/result.json" 2> "$tmp/stderr.txt"
  st=$?
  out=$(ls "$tmp"/*.png 2>/dev/null | head -1)
  if [ $st -eq 0 ] && [ -n "$out" ]; then mv "$out" "$DIR/$f.png"; echo "ok props/$f"; else echo "FAIL props/$f (exit $st)"; tail -5 "$tmp/stderr.txt"; grep -o '"message": "[^"]*"' "$tmp/result.json"; exit 1; fi
done
echo "done props"
