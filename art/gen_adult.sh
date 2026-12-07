#!/bin/sh
# 生成"大人版"帧（推理强度 max 时的形态）。Seedream 5.0 pro，接入点同 gen_outfit.sh，按张计费，已存在的帧跳过。
# 用法：sh gen_adult.sh [帧名...]
#   idle 以女仆 idle 为参考画成成年版；其余动作以大人版 idle 为参考；blink 是在大人版 idle 上"只闭眼"，两张对齐。
set -u
cd "$(dirname "$0")"
EP=${SEEDREAM_EP:?set SEEDREAM_EP to your Volcano Ark Seedream endpoint id}
DIR=frames-raw/adult; mkdir -p "$DIR"
WEAR="黑橙相间的大花形发饰和缎带、黑色及膝连衣裙配白色荷叶边围裙和橙色镶边、胸前橙色小花胸针与黑色领结、白色系带短靴"
CHAR="成熟优雅的成年女性角色，约六头身的修长比例：橙色长卷发、橙色眼睛。严格保持参考图中完全相同的脸、发型、发色、服装、身材比例和日系赛璐璐画风。全身，居中，人物从头到脚完整不裁切、四周留白，纯白色背景，无地面阴影，无文字，无对话框。"
BASE="${CHAR} 服装：${WEAR}。"
p() { case "$1" in
  idle)     echo "把参考图中的Q版角色画成她长大后的成年版本：成熟优雅的成年女性，约六头身的修长比例，表情温柔沉稳，带一点自信的微笑，眼睛睁开看向观众。保持相同的橙色长卷发、橙色眼睛、发饰和画风，服装：${WEAR}。端正站立，一只手拿着平板电脑抱在身前，另一只手自然垂下。全身，居中，人物从头到脚完整不裁切、四周留白，纯白色背景，无地面阴影，无文字。" ;;
  blink)    echo "保持参考图中人物的姿势、脸部、发型、服装、画面构图、人物大小和在画面中的位置完全不变，只把双眼闭上（眨眼的瞬间，闭眼的弧线）。纯白色背景，无地面阴影，无文字。" ;;
  wave)     echo "${BASE} 动作：温柔地微笑，一只手举到肩旁轻轻挥手打招呼，另一只手自然垂下，眼睛睁开看向观众。" ;;
  working)  echo "${BASE} 动作：站着，双手捧着平板电脑，低头专注地看着屏幕并用手指点按，冷静认真的表情。" ;;
  thinking) echo "${BASE} 动作：一只手托着另一只手的手肘，食指轻抵下巴，头微微歪向一侧，眼睛看向斜上方，沉着思考的表情。" ;;
  tea)      echo "${BASE} 动作：双手端着放有一杯红茶的银色小托盘，身体微微前倾递向观众，温柔地眯眼微笑，像在说请用茶。" ;;
  happy)    echo "${BASE} 动作：闭着眼睛开心地笑，双手在胸前轻轻合掌，脸颊微红，十分欣慰高兴。" ;;
  surprised) echo "${BASE} 动作：有些吃惊的表情，眼睛睁大，一只手轻掩嘴前，额头一滴汗珠。" ;;
  sleepy)   echo "${BASE} 动作：坐在地上，双腿并拢侧放，抱着平板电脑打瞌睡，闭着眼睛，头微微低垂，安静祥和。" ;;
  drink)    echo "${BASE} 动作：站着，一只手托着茶碟、另一只手端着白瓷茶杯凑到嘴边优雅地喝红茶，茶杯冒着一缕热气，闭着眼睛一脸满足。" ;;
  cookie)   echo "${BASE} 动作：站着，一只手拿着一块圆形巧克力豆曲奇饼干正在咬一口，曲奇缺了一个小口，眯眼开心满足的表情。" ;;
esac; }
for f in ${@:-idle blink wave working thinking tea happy surprised sleepy drink cookie}; do
  if [ -f "$DIR/$f.png" ]; then echo "skip adult/$f"; continue; fi
  ref=$DIR/idle.png; [ "$f" = idle ] && ref=frames-raw/idle.png
  if [ ! -f "$ref" ]; then echo "FAIL adult/$f: 缺参考图 $ref"; exit 1; fi
  tmp="$DIR/_$f"; mkdir -p "$tmp"
  ARKCLI_NO_UPDATE_NOTIFIER=1 ARKCLI_CALLER_TYPE=ai_agent ARKCLI_CALLER_NAME=claude-code ARKCLI_SKILL_NAME=arkcli-gen \
  arkcli +gen --model "$EP" --modality image --input "@$ref" --inline-local --size 864x1152 \
    --output-format png --watermark=false --seed 20261111 --save-to "$tmp" --name "$f" \
    --no-gallery --no-open --format json "$(p "$f")" > "$tmp/result.json" 2> "$tmp/stderr.txt"
  st=$?
  out=$(ls "$tmp"/*.png 2>/dev/null | head -1)
  if [ $st -eq 0 ] && [ -n "$out" ]; then mv "$out" "$DIR/$f.png"; echo "ok adult/$f"; else echo "FAIL adult/$f (exit $st)"; tail -5 "$tmp/stderr.txt"; grep -o '"message": "[^"]*"' "$tmp/result.json"; exit 1; fi
done
echo "done adult"
