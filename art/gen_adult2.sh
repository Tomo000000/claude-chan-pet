#!/bin/sh
# 大人版 2 代（用户 2026-11-12 要求）：画风沿用现有帧，但更成熟（参考 src/adult-ref.png），坐在书桌后面用一台 Claude 电脑工作。
# Seedream 5.0 pro，按张计费，已有的跳过。输出 frames-raw/adult2/。
#   idle：两张参考——图1 旧大人版 idle（画风、脸）、图2 src/adult-ref.png（成熟气质和服装）
#   其他动作：以 adult2 的 idle 为参考；blink 在 idle 上只闭眼（和 idle 对齐）
set -u
cd "$(dirname "$0")"
EP=${SEEDREAM_EP:?set SEEDREAM_EP to your Volcano Ark Seedream endpoint id}
DIR=frames-raw/adult2; mkdir -p "$DIR"
WEAR="白色长袖衬衫式长裙（荷叶边高立领、宽大的白色披肩领、黑色领结、胸前一枚橙色花形胸针、灯笼袖袖口有荷叶边），腰间系黑色高腰束腰带配金色小链子和橙色流苏，头发一侧别着橙色花形发饰和黑色缎带"
DESK="她坐在一张深棕色木质书桌后面，书桌正对观众、桌面平整，书桌挡住她腰部以下；桌上放着一台打开的银色笔记本电脑，屏幕朝向她、电脑背面朝向观众，电脑背面正中印着一个橙色的放射状星芒标志（像一朵橙色小太阳花）；桌角放着一个白瓷茶杯。"
CHAR="成熟优雅的成年女性，修长的五官和比例，沉静知性的气质：橙色长直发垂到腰间、琥珀橙色眼睛。日系赛璐璐动漫画风，线条和上色与参考图一致。严格保持参考图中完全相同的脸、发型、发色、服装、书桌和电脑。画面里是她和整张书桌，全部完整不裁切、四周留白，正面视角，居中，纯白色背景，无地面阴影，无文字，无对话框。"
BASE="${CHAR} 服装：${WEAR}。${DESK}"
p() { case "$1" in
  idle)     echo "图1是这个角色现在的样子（决定画风、上色、线条和脸的基本特征），图2是想要的成熟气质和服装参考。画出图1角色更成熟的样子：保持图1的日系赛璐璐画风和上色方式，但人物像图2那样成熟优雅，修长的五官和比例，表情沉静知性、带一点温柔的微笑，看向观众。橙色长直发垂到腰间，琥珀橙色眼睛。服装：${WEAR}。${DESK}她双手放在笔记本电脑的键盘上。画面里是她和整张书桌，全部完整不裁切、四周留白，正面视角，居中，纯白色背景，无地面阴影，无文字。" ;;
  blink)    echo "保持参考图中人物的姿势、脸部、发型、服装、书桌、电脑、画面构图、人物大小和在画面中的位置完全不变，只把双眼闭上（眨眼的瞬间，闭眼的弧线）。纯白色背景，无文字。" ;;
  wave)     echo "${BASE} 动作：从电脑后面抬起头，温柔地微笑，一只手举到肩旁轻轻挥手打招呼，另一只手搭在桌上，看向观众。" ;;
  working)  echo "${BASE} 动作：双手在笔记本电脑键盘上快速打字，眼睛专注地看着屏幕，冷静认真的表情。" ;;
  thinking) echo "${BASE} 动作：一只手托着下巴、手肘撑在桌上，眼睛看向斜上方，沉着思考的表情，另一只手搭在键盘上。" ;;
  tea)      echo "${BASE} 动作：双手端着放有一杯红茶的银色小托盘，从书桌后微微前倾递向观众，温柔地眯眼微笑，像在说请用茶。" ;;
  happy)    echo "${BASE} 动作：闭着眼睛开心地笑，双手在胸前轻轻合掌，脸颊微红，十分欣慰高兴。" ;;
  surprised) echo "${BASE} 动作：有些吃惊的表情，眼睛睁大，一只手轻掩嘴前，额头一滴汗珠，身体微微后仰。" ;;
  sleepy)   echo "${BASE} 动作：趴在书桌上睡着了，双臂交叠枕着头，侧脸靠在手臂上，闭着眼睛，笔记本电脑半合在一旁，安静祥和。" ;;
  drink)    echo "${BASE} 动作：一只手托着茶碟、另一只手端着白瓷茶杯凑到嘴边优雅地喝红茶，茶杯冒着一缕热气，闭着眼睛一脸满足。" ;;
  cookie)   echo "${BASE} 动作：一只手拿着一块圆形巧克力豆曲奇饼干正在咬一口，曲奇缺了一个小口，眯眼开心满足的表情。" ;;
  pillowhit)   echo "${BASE} 动作：刚被一个飞来的枕头砸中脸，头微微向后仰，双眼紧闭成><的形状，嘴巴张开惊叫，头发被打得有点乱，双手张开，身旁飘着几根小白羽毛。画面中不要出现枕头。" ;;
  pillowthrow) echo "${BASE} 动作：坐在书桌后面，双手把一个奶油色的方形软枕头（枕面印着浅橙色小星星）举过头顶，正要朝前方的观众扔过来，从容地微笑，一只眼睛眨着。" ;;
  pillowhug)   echo "${BASE} 动作：坐在书桌后面，双臂抱住一个奶油色的方形软枕头（枕面印着浅橙色小星星），下巴轻轻靠在枕头上沿，眯着眼睛温柔满足地笑。" ;;
esac; }
for f in ${@:-idle blink wave working thinking tea happy surprised sleepy drink cookie pillowhit pillowthrow pillowhug}; do
  if [ -f "$DIR/$f.png" ]; then echo "skip adult2/$f"; continue; fi
  if [ "$f" = idle ]; then set -- --input "@frames-raw/adult/idle.png" --input "@src/adult-ref.png"; else set -- --input "@$DIR/idle.png"; fi
  tmp="$DIR/_$f"; mkdir -p "$tmp"
  ARKCLI_NO_UPDATE_NOTIFIER=1 ARKCLI_CALLER_TYPE=ai_agent ARKCLI_CALLER_NAME=claude-code ARKCLI_SKILL_NAME=arkcli-gen \
  arkcli +gen --model "$EP" --modality image "$@" --inline-local --size 864x1152 \
    --output-format png --watermark=false --seed 20261112 --save-to "$tmp" --name "$f" \
    --no-gallery --no-open --format json "$(p "$f")" > "$tmp/result.json" 2> "$tmp/stderr.txt"
  st=$?
  out=$(ls "$tmp"/*.png 2>/dev/null | head -1)
  if [ $st -eq 0 ] && [ -n "$out" ]; then mv "$out" "$DIR/$f.png"; echo "ok adult2/$f"; else echo "FAIL adult2/$f (exit $st)"; tail -5 "$tmp/stderr.txt"; grep -o '"message": "[^"]*"' "$tmp/result.json"; exit 1; fi
done
echo "done adult2"
