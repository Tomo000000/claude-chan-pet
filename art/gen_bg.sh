#!/bin/sh
# VS Code 背景图（用户 2026-11-12 要求）：大人版 Claude 在 18 世纪欧式书房的书桌后用羽毛笔写字。
# 图1 adult2 idle（画风、脸、坐姿）、图2 src/adult-ref.png（服装细节）。白底出图，再用 cutout.py 抠成透明。
# 用法：sh gen_bg.sh [名字]，输出 frames-raw/bg/<名字>.png，已有的跳过。
set -u
cd "$(dirname "$0")"
EP=${SEEDREAM_EP:?set SEEDREAM_EP to your Volcano Ark Seedream endpoint id}
N=${1:-quill}; DIR=frames-raw/bg; mkdir -p "$DIR"
[ -f "$DIR/$N.png" ] && { echo "skip bg/$N"; exit 0; }
P="图1是这个角色（决定画风、上色、线条、脸和发型），图2是她的服装参考。保持图1的日系赛璐璐动漫画风和完全相同的脸、橙色长直发、琥珀橙色眼睛、头侧的橙色花形发饰和黑色缎带，服装同图2的上半身：白色荷叶边高立领长裙、宽大的白色披肩领、黑色领结、橙色花形胸针、灯笼袖、黑色高腰束腰带配金色小链子和橙色流苏。成熟优雅的成年女性，沉静知性。场景：她坐在一张18世纪欧洲风格的雕花深色桃花心木大书桌后面的高背雕花扶手椅上，正在办公。她右手握着一支长长的白色羽毛笔，正在一张摊开的羊皮纸上书写，左手轻按纸边，目光低垂看着纸面，带一点温柔的微笑。桌上有：黄铜墨水瓶、点着蜡烛的黄铜烛台、红色火漆印章和几封封了火漆的信、一摞皮面精装古书、一卷卷起来的羊皮纸、一个小的黄铜地球仪、一只白瓷茶杯。没有电脑，没有任何现代物品。书桌正对观众，挡住她腰部以下，桌子正面有古典雕花镶板。画面里是她、椅子和整张书桌，全部完整不裁切，四周留白，正面视角，居中，纯白色背景，无地面阴影，无墙壁，无文字。"
tmp="$DIR/_$N"; mkdir -p "$tmp"
ARKCLI_NO_UPDATE_NOTIFIER=1 ARKCLI_CALLER_TYPE=ai_agent ARKCLI_CALLER_NAME=claude-code ARKCLI_SKILL_NAME=arkcli-gen \
arkcli +gen --model "$EP" --modality image --input "@frames-raw/adult2/idle.png" --input "@src/adult-ref.png" --inline-local --size 1536x2048 \
  --output-format png --watermark=false --seed ${SEED:-20261112} --save-to "$tmp" --name "$N" \
  --no-gallery --no-open --format json "$P" > "$tmp/result.json" 2> "$tmp/stderr.txt"
st=$?
out=$(ls "$tmp"/*.png 2>/dev/null | head -1)
if [ $st -eq 0 ] && [ -n "$out" ]; then mv "$out" "$DIR/$N.png"; echo "ok bg/$N"; else echo "FAIL (exit $st)"; tail -5 "$tmp/stderr.txt"; grep -o '"message": "[^"]*"' "$tmp/result.json"; exit 1; fi
