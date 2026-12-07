#!/bin/sh
# 书桌版大人（adult2）的节日装和睡衣（用户 2026-11-12 要求）。Seedream 5.0 pro，按张计费，已有的跳过。
# 用法：sh gen_adult2_outfit.sh <xmas|newyear|pajama> [帧名...]   输出 frames-raw/adult2-<套装>/
#   idle 在 adult2 idle 上只换衣服（书桌、电脑、构图不变）；其余动作以该套 idle 为参考；blink 由 process_outfit.py 用 adult2 blink 的眼部合成。
set -u
cd "$(dirname "$0")"
EP=${SEEDREAM_EP:?set SEEDREAM_EP to your Volcano Ark Seedream endpoint id}
OUTFIT=$1; shift
case "$OUTFIT" in
  xmas)    WEAR="优雅的红白圣诞长裙：头戴红色圣诞帽（白色毛绒帽檐和白色毛球，帽尖垂向一侧），红色长袖连衣裙配白色毛绒镶边的领口和袖口，白色荷叶边披肩领，胸前绿色冬青叶与红色浆果胸针，不戴原来的花形发饰" ;;
  newyear) WEAR="优雅的中式新年装：红色立领长袖上衣带金色盘扣和金色祥云刺绣，红色长裙，头发两侧各戴一个红色中国结发饰垂着金色流苏，不戴原来的花形发饰和缎带" ;;
  pajama)  WEAR="奶油色与浅橙色竖条纹的长袖宽松丝质睡衣（翻领、白色纽扣），头戴奶油色睡帽（帽尖有橙色小绒球，软软地垂向一侧），不戴原来的花形发饰和缎带" ;;
  *) echo "unknown outfit $OUTFIT"; exit 2 ;;
esac
DIR=frames-raw/adult2-$OUTFIT; mkdir -p "$DIR"
DESK="她坐在一张深棕色木质书桌后面，书桌正对观众、桌面平整，书桌挡住她腰部以下；桌上放着一台打开的银色笔记本电脑，屏幕朝向她、电脑背面朝向观众，电脑背面正中印着一个橙色的放射状星芒标志（像一朵橙色小太阳花）；桌角放着一个白瓷茶杯。"
CHAR="成熟优雅的成年女性，修长的五官和比例，沉静知性的气质：橙色长直发垂到腰间、琥珀橙色眼睛。日系赛璐璐动漫画风，线条和上色与参考图一致。严格保持参考图中完全相同的脸、发型、发色、服装、书桌和电脑。画面里是她和整张书桌，全部完整不裁切、四周留白，正面视角，居中，纯白色背景，无地面阴影，无文字，无对话框。"
BASE="${CHAR} 服装：${WEAR}。${DESK}"
p() { case "$1" in
  idle)     echo "保持参考图中人物的姿势、表情、脸部、眼睛、发型、发色、书桌、电脑、茶杯、画面构图、人物大小和在画面中的位置完全不变，只把服装换成：${WEAR}。纯白色背景，无地面阴影，无文字。" ;;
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
if [ "$OUTFIT" = pajama ]; then   # 睡衣版不在书桌：半躺在床上抱着电脑加班（用户 2026-11-12 想法）
SCENE="她半躺坐在床上：背靠床头一个蓬松的奶油色大靠枕，床头是浅色木质床头板，奶油色的被子盖到腰部，膝上放着一台打开的银色笔记本电脑，屏幕朝向她、电脑背面朝向观众，电脑背面正中印着一个橙色的放射状星芒标志（像一朵橙色小太阳花）；床边的小床头柜上有一盏发出暖黄光的小台灯和一个白瓷马克杯。从床尾正面看过去，床头在她身后。"
CHAR="成熟优雅的成年女性，修长的五官和比例，沉静知性的气质：橙色长直发、琥珀橙色眼睛。日系赛璐璐动漫画风，线条和上色与参考图一致。严格保持参考图中完全相同的脸、发型、发色、睡衣、睡帽、床、靠枕和电脑。画面里是她和整张床的前半部分，全部完整不裁切、四周留白，正面视角，居中，纯白色背景，无地面阴影，无文字，无对话框。"
BASE="${CHAR} 服装：${WEAR}。${SCENE}"
p() { case "$1" in
  idle)     echo "参考图是这个角色（决定脸、发型、画风、上色和线条，人物大小和参考图差不多）。画出同一个人在深夜加班的样子：${CHAR} 服装：${WEAR}。${SCENE}她双手放在笔记本电脑键盘上，看向观众，带一点疲倦但温柔的微笑。" ;;
  blink)    echo "保持参考图中人物的姿势、脸部、发型、睡衣、床、电脑、画面构图、人物大小和在画面中的位置完全不变，只把双眼闭上（眨眼的瞬间，闭眼的弧线）。纯白色背景，无文字。" ;;
  wave)     echo "${BASE} 动作：从电脑屏幕上抬起头，温柔地微笑，一只手举到肩旁轻轻挥手，另一只手搭在电脑旁，看向观众。" ;;
  working)  echo "${BASE} 动作：双手在膝上的笔记本电脑键盘上打字，眼睛专注地看着屏幕，深夜加班有点困但很认真的表情，眼下淡淡的黑眼圈。" ;;
  thinking) echo "${BASE} 动作：一只手托着下巴，眼睛看向斜上方，沉着思考的表情，另一只手搭在键盘上。" ;;
  tea)      echo "${BASE} 动作：双手捧着一个冒着热气的白瓷马克杯递向观众，温柔地眯眼微笑，像在说喝点热的再睡吧。" ;;
  happy)    echo "${BASE} 动作：闭着眼睛开心地笑，双手在胸前轻轻合掌，脸颊微红，终于做完了的欣慰表情。" ;;
  surprised) echo "${BASE} 动作：有些吃惊的表情，眼睛睁大，一只手轻掩嘴前，额头一滴汗珠，身体微微后仰靠在靠枕上。" ;;
  sleepy)   echo "${BASE} 动作：靠在靠枕上睡着了，头歪向一侧，闭着眼睛，双手还搭在膝上的笔记本电脑上，电脑屏幕半合，被子滑到腰间，安静祥和。" ;;
  drink)    echo "${BASE} 动作：双手捧着白瓷马克杯凑到嘴边小口喝热牛奶，杯子冒着一缕热气，闭着眼睛一脸满足。" ;;
  cookie)   echo "${BASE} 动作：一只手拿着一块圆形巧克力豆曲奇饼干正在咬一口，曲奇缺了一个小口，眯眼开心满足的表情，床上掉了一点点饼干屑。" ;;
  pillowhit)   echo "${BASE} 动作：刚被一个飞来的枕头砸中脸，头向后仰靠到床头，双眼紧闭成><的形状，嘴巴张开惊叫，头发和睡帽被打得有点歪，双手张开，身旁飘着几根小白羽毛。画面中除了她背后的靠枕不要出现别的枕头。" ;;
  pillowthrow) echo "${BASE} 动作：在床上直起身，双手把一个奶油色的方形软枕头（枕面印着浅橙色小星星）举过头顶，正要朝前方的观众扔过来，调皮地笑，一只眼睛眨着；电脑被推到一旁。" ;;
  pillowhug)   echo "${BASE} 动作：双臂抱住一个奶油色的方形软枕头（枕面印着浅橙色小星星），下巴轻轻靠在枕头上沿，眯着眼睛温柔满足地笑；电脑被推到一旁。" ;;
esac; }
fi
ALL="idle wave working thinking tea happy surprised sleepy drink cookie"; [ "$OUTFIT" = pajama ] && ALL="$ALL blink pillowhit pillowthrow pillowhug"
for f in ${@:-$ALL}; do
  if [ -f "$DIR/$f.png" ]; then echo "skip adult2-$OUTFIT/$f"; continue; fi
  ref=$DIR/idle.png; [ "$f" = idle ] && ref=frames-raw/adult2/idle.png
  if [ ! -f "$ref" ]; then echo "FAIL adult2-$OUTFIT/$f: 缺参考图 $ref"; exit 1; fi
  tmp="$DIR/_$f"; mkdir -p "$tmp"
  ARKCLI_NO_UPDATE_NOTIFIER=1 ARKCLI_CALLER_TYPE=ai_agent ARKCLI_CALLER_NAME=claude-code ARKCLI_SKILL_NAME=arkcli-gen \
  arkcli +gen --model "$EP" --modality image --input "@$ref" --inline-local --size 864x1152 \
    --output-format png --watermark=false --seed 20261112 --save-to "$tmp" --name "$f" \
    --no-gallery --no-open --format json "$(p "$f")" > "$tmp/result.json" 2> "$tmp/stderr.txt"
  st=$?
  out=$(ls "$tmp"/*.png 2>/dev/null | head -1)
  if [ $st -eq 0 ] && [ -n "$out" ]; then mv "$out" "$DIR/$f.png"; echo "ok adult2-$OUTFIT/$f"; else echo "FAIL adult2-$OUTFIT/$f (exit $st)"; tail -5 "$tmp/stderr.txt"; grep -o '"message": "[^"]*"' "$tmp/result.json"; exit 1; fi
done
echo "done adult2-$OUTFIT"
