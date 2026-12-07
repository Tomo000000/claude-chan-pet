#!/bin/sh
# 背景图带环境版（用户 2026-11-12 要求）：以 frames-raw/bg/quill.png 为参考，人物和书桌不变，补上 18 世纪欧式书房。
# 输出 frames-raw/bg/<名字>.png（默认 room），已有的跳过。之后用 process_bg.py 羽化边缘。
set -u
cd "$(dirname "$0")"
EP=${SEEDREAM_EP:?set SEEDREAM_EP to your Volcano Ark Seedream endpoint id}
N=${1:-room}; DIR=frames-raw/bg; mkdir -p "$DIR"
[ -f "$DIR/$N.png" ] && { echo "skip bg/$N"; exit 0; }
P="严格保持参考图中的人物（脸、橙色长直发、发饰、服装、握羽毛笔书写的姿势）、高背雕花椅、雕花桃花心木书桌和桌上所有物品完全不变，保持相同的日系赛璐璐动漫画风、线条和上色。把纯白背景换成一间完整的18世纪欧洲风格书房（洛可可/乔治亚时期的办公室）：她身后是深色胡桃木护墙板和顶到天花板的书架，摆满皮面古书；左侧一扇高大的格子落地窗，厚重的墨绿色天鹅绒窗帘用金色流苏束起，柔和的日光从窗外斜照进来；墙上挂着镀金画框的风景油画和一面古典挂钟；角落有一个大的落地地球仪和一座大理石壁炉，壁炉台上放着烛台；头顶垂下黄铜枝形吊灯；地上铺着深红色波斯地毯和人字拼木地板。温暖的烛光与日光，色调沉稳典雅。横幅构图，人物和书桌位于画面中间偏右，书桌完整不裁切，房间向左侧和上方延伸。没有任何现代物品，无文字。"
tmp="$DIR/_$N"; mkdir -p "$tmp"
ARKCLI_NO_UPDATE_NOTIFIER=1 ARKCLI_CALLER_TYPE=ai_agent ARKCLI_CALLER_NAME=claude-code ARKCLI_SKILL_NAME=arkcli-gen \
arkcli +gen --model "$EP" --modality image --input "@frames-raw/bg/quill.png" --inline-local --size 2048x1536 \
  --output-format png --watermark=false --seed ${SEED:-20261112} --save-to "$tmp" --name "$N" \
  --no-gallery --no-open --format json "$P" > "$tmp/result.json" 2> "$tmp/stderr.txt"
st=$?
out=$(ls "$tmp"/*.png 2>/dev/null | head -1)
if [ $st -eq 0 ] && [ -n "$out" ]; then mv "$out" "$DIR/$N.png"; echo "ok bg/$N"; else echo "FAIL (exit $st)"; tail -5 "$tmp/stderr.txt"; grep -o '"message": "[^"]*"' "$tmp/result.json"; exit 1; fi
