#!/bin/sh
# 扒窗边用的"探头"帧：只有头、脖子和两只手，手扒在画面底边那条边沿上（身体在边沿外看不见）。
# float.js 按贴的是哪条边把它旋转（下边原样、上边转 180°、左右转 ±90°）。Seedream 5.0 pro，按张计费，已有的跳过。
# idle 以女仆 idle 为参考；blink（只闭眼）和 happy（开心说话）以探头 idle 为参考。输出 frames-raw/peek/，处理用 process_peek.py。
set -u
cd "$(dirname "$0")"
EP=${SEEDREAM_EP:?set SEEDREAM_EP to your Volcano Ark Seedream endpoint id}
DIR=frames-raw/peek; mkdir -p "$DIR"
p() { case "$1" in
  idle)  echo "参考图中的Q版二头身少女（橙色长卷发、大眼睛、黑橙相间的大花形发饰和缎带），严格保持完全相同的脸、发型、发色、发饰和画风。构图：她躲在一堵墙后面，只从墙头探出头和脖子，两只小手扒在墙头上，好奇地看着观众，嘴巴微微张开，可爱的表情。画面最下方的边缘就是墙头：两只手平放扒在画面底边上，手指搭着底边，脖子和手腕在画面底边被直接截断，看不到肩膀、身体和墙。只画头、脖子、两只手，正面，左右对称居中，纯白色背景，无阴影，无文字。" ;;
  blink) echo "保持参考图中人物的脸部、发型、手、画面构图、人物大小和在画面中的位置完全不变，只把双眼闭上（眨眼的瞬间，闭眼的弧线）。纯白色背景，无阴影，无文字。" ;;
  happy) echo "保持参考图中人物的发型、手的位置、画面构图、人物大小和在画面中的位置完全不变，只把表情改成开心地眯眼笑、嘴巴张开像在说话，脸颊微红。纯白色背景，无阴影，无文字。" ;;
esac; }
for f in ${@:-idle blink happy}; do
  if [ -f "$DIR/$f.png" ]; then echo "skip peek/$f"; continue; fi
  ref=$DIR/idle.png; [ "$f" = idle ] && ref=frames-raw/idle.png
  tmp="$DIR/_$f"; mkdir -p "$tmp"
  ARKCLI_NO_UPDATE_NOTIFIER=1 ARKCLI_CALLER_TYPE=ai_agent ARKCLI_CALLER_NAME=claude-code ARKCLI_SKILL_NAME=arkcli-gen \
  arkcli +gen --model "$EP" --modality image --input "@$ref" --inline-local --size 1152x864 \
    --output-format png --watermark=false --seed 20261111 --save-to "$tmp" --name "$f" \
    --no-gallery --no-open --format json "$(p "$f")" > "$tmp/result.json" 2> "$tmp/stderr.txt"
  st=$?
  out=$(ls "$tmp"/*.png 2>/dev/null | head -1)
  if [ $st -eq 0 ] && [ -n "$out" ]; then mv "$out" "$DIR/$f.png"; echo "ok peek/$f"; else echo "FAIL peek/$f (exit $st)"; tail -5 "$tmp/stderr.txt"; grep -o '"message": "[^"]*"' "$tmp/result.json"; exit 1; fi
done
echo "done peek"
