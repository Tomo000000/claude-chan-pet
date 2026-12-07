#!/bin/sh
# 用 Seedream 5.0 pro（接入点见环境变量 SEEDREAM_EP）以 src/chibi-ref.png 为参考生成各状态帧。
# 用法：sh gen_frames.sh [帧名...]   不带参数则生成全部。已存在的帧跳过，不重复计费。
EP=${SEEDREAM_EP:?set SEEDREAM_EP to your Volcano Ark Seedream endpoint id}
BASE="参考图中的Q版女仆角色：橙色长卷发、黑橙相间的大花形发饰和缎带、黑色连衣裙配白色荷叶边围裙和橙色镶边、胸前橙色小花胸针与黑色领结、白色系带短靴。严格保持完全相同的角色设计、服装、配色、Q版二头身比例和画风。全身，居中，人物完整不裁切，纯白色背景，无地面阴影，无文字，无对话框。"
p() { case "$1" in
  wave)     echo "${BASE} 动作：开心地微笑，一只手举起向前方挥手打招呼，另一只手自然垂下，眼睛睁开看向观众。" ;;
  working)  echo "${BASE} 动作：双手捧着平板电脑，低头专注地看着屏幕并用手指快速点按，认真努力的表情，眉头微皱，嘴巴抿起。" ;;
  thinking) echo "${BASE} 动作：一只手食指轻抵下巴，头微微歪向一侧，眼睛看向斜上方，若有所思的表情。" ;;
  tea)      echo "${BASE} 动作：双手端着放有一杯红茶的银色小托盘，身体微微前倾递向观众，温柔地眯眼微笑，像在说请用茶。" ;;
  happy)    echo "${BASE} 动作：闭着眼睛开心地大笑，双手握拳举在胸前欢呼，脸颊泛红，身体轻轻跳起，非常开心。" ;;
  surprised) echo "${BASE} 动作：吃惊的表情，眼睛睁得圆圆的，双手捂在嘴前，额头一滴汗珠，有点慌张。" ;;
  sleepy)   echo "${BASE} 动作：坐在地上，双腿并拢侧放，抱着平板电脑打瞌睡，闭着眼睛，头微微低垂，嘴角一点口水，安静祥和。" ;;
esac; }
ALL="wave working thinking tea happy surprised sleepy"
for f in ${@:-$ALL}; do
  if [ -f "frames-raw/$f.png" ]; then echo "skip $f"; continue; fi
  mkdir -p "frames-raw/_$f"
  ARKCLI_NO_UPDATE_NOTIFIER=1 ARKCLI_CALLER_TYPE=ai_agent ARKCLI_CALLER_NAME=claude-code ARKCLI_SKILL_NAME=arkcli-gen \
  arkcli +gen --model "$EP" --modality image --input @src/chibi-ref.png --inline-local --size 864x1152 \
    --output-format png --watermark=false --seed 20261111 --save-to "frames-raw/_$f" --name "$f" \
    --no-gallery --no-open --format json "$(p "$f")" > "frames-raw/_$f/result.json" 2> "frames-raw/_$f/stderr.txt"
  st=$?
  out=$(ls "frames-raw/_$f"/*.png 2>/dev/null | head -1)
  if [ $st -eq 0 ] && [ -n "$out" ]; then mv "$out" "frames-raw/$f.png"; echo "ok $f"; else echo "FAIL $f (exit $st)"; cat "frames-raw/_$f/stderr.txt" | tail -5; grep -o '"message": "[^"]*"' "frames-raw/_$f/result.json"; break; fi
done
