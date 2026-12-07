#!/bin/sh
# 大人版的节日装（推理强度 max 又碰上节日时穿）。Seedream 5.0 pro，接入点同 gen_outfit.sh，按张计费，已存在的帧跳过。
# 用法：sh gen_adult_outfit.sh <xmas|newyear|pajama> [帧名...]
#   idle 在大人版女仆 idle（frames-raw/adult/idle.png）上只换衣服；其余动作以该套 idle 为参考。
#   眨眼帧不生成：process_outfit.py adult-<套装> 用大人版 blink 的眼部合成。输出 frames-raw/adult-<套装>/
set -u
cd "$(dirname "$0")"
EP=${SEEDREAM_EP:?set SEEDREAM_EP to your Volcano Ark Seedream endpoint id}
OUTFIT=$1; shift
case "$OUTFIT" in
  xmas)    WEAR="优雅的红白圣诞女仆装：头戴红色圣诞帽（白色毛绒帽檐和白色毛球），红色及膝连衣裙配白色毛绒镶边、白色荷叶边围裙，胸前绿色冬青叶与红色浆果胸针，红色短靴配白色毛边" ;;
  newyear) WEAR="优雅的中式新年女仆装：红色立领上衣带金色盘扣和金色祥云刺绣，红色及膝裙子配白色荷叶边围裙，头发两侧各戴一个红色中国结发饰垂着金色流苏，红色绣花布鞋" ;;
  pajama)  WEAR="奶油色与浅橙色竖条纹的长袖宽松睡衣和长睡裤，头戴奶油色睡帽（帽尖有橙色小绒球），脚穿毛绒浅橙色拖鞋，不戴其他发饰，不拿平板电脑" ;;
  *) echo "unknown outfit $OUTFIT"; exit 2 ;;
esac
DIR=frames-raw/adult-$OUTFIT; mkdir -p "$DIR"
CHAR="成熟优雅的成年女性角色，约六头身的修长比例：橙色长卷发、橙色眼睛。严格保持参考图中完全相同的脸、发型、发色、服装、身材比例和日系赛璐璐画风。全身，居中，人物从头到脚完整不裁切、四周留白，纯白色背景，无地面阴影，无文字，无对话框。"
BASE="${CHAR} 服装：${WEAR}。"
p() { case "$1" in
  idle)     echo "保持参考图中人物的姿势、表情、脸部、眼睛、发型、身材比例、画面构图、人物大小和在画面中的位置完全不变，只把服装换成：${WEAR}。纯白色背景，无地面阴影，无文字。" ;;
  wave)     echo "${BASE} 动作：温柔地微笑，一只手举到肩旁轻轻挥手打招呼，另一只手自然垂下，眼睛睁开看向观众。" ;;
  working)  echo "${BASE} 动作：站着，双手捧着平板电脑，低头专注地看着屏幕并用手指点按，冷静认真的表情。" ;;
  thinking) echo "${BASE} 动作：一只手托着另一只手的手肘，食指轻抵下巴，头微微歪向一侧，眼睛看向斜上方，沉着思考的表情。" ;;
  tea)      echo "${BASE} 动作：双手端着放有一杯红茶的银色小托盘，身体微微前倾递向观众，温柔地眯眼微笑，像在说请用茶。" ;;
  happy)    echo "${BASE} 动作：闭着眼睛开心地笑，双手在胸前轻轻合掌，脸颊微红，十分欣慰高兴。" ;;
  surprised) echo "${BASE} 动作：有些吃惊的表情，眼睛睁大，一只手轻掩嘴前，额头一滴汗珠。" ;;
  sleepy)   echo "${BASE} 动作：坐在地上，双腿并拢侧放，抱着平板电脑打瞌睡，闭着眼睛，头微微低垂，安静祥和。" ;;
  drink)    echo "${BASE} 动作：站着，一只手托着茶碟、另一只手端着白瓷茶杯凑到嘴边优雅地喝红茶，茶杯冒着一缕热气，闭着眼睛一脸满足。" ;;
  cookie)   echo "${BASE} 动作：站着，一只手拿着一块圆形巧克力豆曲奇饼干正在咬一口，曲奇缺了一个小口，眯眼开心满足的表情。" ;;
  pillowhit)   echo "${BASE} 动作：刚被一个飞来的枕头砸中脸，头微微向后仰，双眼紧闭成><的形状，嘴巴张开惊叫，头发被打得有点乱，双手张开在身体两侧，身旁飘着几根小白羽毛。画面中不要出现枕头。" ;;
  pillowthrow) echo "${BASE} 动作：双手把一个奶油色的方形软枕头（枕面印着浅橙色小星星）高高举过头顶，身体微微后仰，正要朝前方的观众扔过来，从容地微笑，一只眼睛眨着。" ;;
  pillowhug)   echo "${BASE} 动作：站着，双臂抱住一个奶油色的方形软枕头（枕面印着浅橙色小星星），下巴轻轻靠在枕头上沿，眯着眼睛温柔满足地笑。" ;;
esac; }
ALL="idle wave working thinking tea happy surprised sleepy drink cookie"; [ "$OUTFIT" = pajama ] && ALL="$ALL pillowhit pillowthrow pillowhug"
for f in ${@:-$ALL}; do
  if [ -f "$DIR/$f.png" ]; then echo "skip adult-$OUTFIT/$f"; continue; fi
  ref=$DIR/idle.png; [ "$f" = idle ] && ref=frames-raw/adult/idle.png
  if [ ! -f "$ref" ]; then echo "FAIL adult-$OUTFIT/$f: 缺参考图 $ref"; exit 1; fi
  tmp="$DIR/_$f"; mkdir -p "$tmp"
  ARKCLI_NO_UPDATE_NOTIFIER=1 ARKCLI_CALLER_TYPE=ai_agent ARKCLI_CALLER_NAME=claude-code ARKCLI_SKILL_NAME=arkcli-gen \
  arkcli +gen --model "$EP" --modality image --input "@$ref" --inline-local --size 864x1152 \
    --output-format png --watermark=false --seed 20261111 --save-to "$tmp" --name "$f" \
    --no-gallery --no-open --format json "$(p "$f")" > "$tmp/result.json" 2> "$tmp/stderr.txt"
  st=$?
  out=$(ls "$tmp"/*.png 2>/dev/null | head -1)
  if [ $st -eq 0 ] && [ -n "$out" ]; then mv "$out" "$DIR/$f.png"; echo "ok adult-$OUTFIT/$f"; else echo "FAIL adult-$OUTFIT/$f (exit $st)"; tail -5 "$tmp/stderr.txt"; grep -o '"message": "[^"]*"' "$tmp/result.json"; exit 1; fi
done
echo "done adult-$OUTFIT"
