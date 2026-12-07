#!/bin/sh
# 生成换装帧（Seedream 5.0 pro，接入点见环境变量 SEEDREAM_EP，按张计费）。
# 用法：sh gen_outfit.sh <maid|pajama|xmas|newyear|halloween|thanksgiving|birthday|bdpajama> [帧名...]
#   maid    只补喂食帧（drink/cookie），参考 src/chibi-ref.png，输出 frames-raw/
#   其他    先用女仆 idle 只换衣服得到该套 idle，再以它为参考生成动作帧，输出 frames-raw/<套装>/
# 送文件动画（agent-bridge 第 4 步，2026-11-12）：sh gen_outfit.sh maid send catch
# 枕头大战帧只给睡衣出：sh gen_outfit.sh pajama pillowhit pillowthrow pillowhug
# 雨天撑伞（2026-11-12）：sh gen_outfit.sh <套装> rainstand rainsit rainstand-blink rainsit-blink
# 夜里在家靠床头（2026-11-14）：sh gen_outfit.sh pajama bed bed-blink bedreach bedwork bedwork-blink
# 已存在的帧跳过，不重复计费。眨眼帧不生成，process.py 用女仆 blink 的眼部合成。
set -u
IDLEREF=frames-raw/idle.png   # 换装 idle 的参考（默认女仆 idle）
cd "$(dirname "$0")"
EP=${SEEDREAM_EP:?set SEEDREAM_EP to your Volcano Ark Seedream endpoint id}
OUTFIT=$1; shift
CHAR="Q版二头身少女角色：橙色长卷发、大眼睛。严格保持参考图中完全相同的脸、发型、发色、Q版二头身比例和画风。全身，居中，人物完整不裁切，纯白色背景，无地面阴影，无文字，无对话框。"
case "$OUTFIT" in
  maid)    DIR=frames-raw; REF=src/chibi-ref.png
           WEAR="黑橙相间的大花形发饰和缎带、黑色连衣裙配白色荷叶边围裙和橙色镶边、胸前橙色小花胸针与黑色领结、白色系带短靴"
           UMB="橙色雨伞，伞面中央印着一个深橙色八角星芒图案，伞面边缘一圈白色蕾丝花边，黑色弯柄" ;;
  pajama)  DIR=frames-raw/pajama; REF=frames-raw/pajama/idle.png
           WEAR="头戴奶油色睡帽（帽尖有橙色小绒球），穿奶油色与浅橙色竖条纹的长袖宽松睡衣和长睡裤，脚穿毛绒浅橙色拖鞋，不戴其他发饰"
           UMB="深蓝色夜空雨伞（不透明），伞面印着淡黄色小星星和一弯金色月亮，伞顶有一个小小的橙色星芒，浅橙色弯柄" ;;
  xmas)    DIR=frames-raw/xmas; REF=frames-raw/xmas/idle.png
           WEAR="圣诞驯鹿毛衣装：头戴棕色驯鹿角发箍（鹿角上缠着小红莓和绿色冬青叶），穿红绿相间雪花与驯鹿图案的宽松粗针织毛衣裙（高翻领、袖子长到盖住半个手掌），脖子上围一条白色毛绒长围巾，深绿色厚连裤袜，棕色毛绒雪地靴配白色毛边；去掉原来的花形发饰和缎带；完全不要女仆装元素：不要围裙、不要白色荷叶边、不要领结、不要女仆头饰"
           UMB="红绿扇面相间的圣诞雨伞，伞面印着白色雪花，伞顶有一个小小的橙色星芒，伞柄是红白条纹的拐杖糖形状" ;;
  newyear) DIR=frames-raw/newyear; REF=frames-raw/newyear/idle.png
           WEAR="中式春节红袄马面裙：红色对襟短袄带金色盘扣和白色毛绒立领，袄面绣金色祥云，下身红色马面裙绣金色祥云和福字纹样，腰间挂一个红色中国结和金色流苏，头发两侧各戴一个红色中国结发饰垂着金色流苏，红色绣花布鞋；去掉原来的花形发饰和缎带；完全不要女仆装元素：不要围裙、不要白色荷叶边、不要领结、不要女仆头饰"
           UMB="红色中式油纸伞，竹制伞骨，伞面用金色描画祥云和梅花，伞顶中央有一个小小的金橙色星芒，伞柄垂着金色流苏" ;;
  halloween) DIR=frames-raw/halloween; REF=frames-raw/halloween/idle.png
           WEAR="万圣节小魔女长裙：头戴黑色尖顶魔女帽（帽子上系橙色缎带并别着一个小南瓜灯装饰），黑紫渐变的及踝魔女长裙，裙摆印着金色小星星和弯月，肩上披着黑色斗篷（内衬是亮橙色），胸前一枚黑色蝙蝠形胸针，腰间挂一个南瓜灯形状的小提篮，橙黑横条纹长筒袜，黑色尖头短靴；去掉原来的花形发饰和缎带；完全不要女仆装元素：不要围裙、不要白色荷叶边、不要领结、不要女仆头饰"
           UMB="黑色雨伞，伞面印着橙色南瓜灯和紫色小蝙蝠，紫色伞边，伞顶有一个小小的橙色星芒，黑色弯柄" ;;
  thanksgiving) DIR=frames-raw/thanksgiving; REF=frames-raw/thanksgiving/idle.png
           WEAR="感恩节清教徒小礼服：头戴深棕色宽檐清教徒帽（帽带上有金色方形扣），深棕色及踝长裙，白色大方翻领和白色宽袖口，胸前别着一束由小南瓜、金黄麦穗和橙红色枫叶组成的胸花，深棕色系带短靴；去掉原来的花形发饰和缎带；完全不要女仆装元素：不要围裙、不要白色荷叶边、不要领结、不要女仆头饰"
           UMB="秋日橙棕色雨伞，伞面印着红色和橙色的枫叶，伞顶有一个小小的橙色星芒，木质弯柄" ;;
  birthday) DIR=frames-raw/birthday; REF=frames-raw/birthday/idle.png
           WEAR="生日派对礼服：头顶斜戴一顶小小的金色皇冠，头发上系着粉色大蝴蝶结缎带，奶油色与浅粉色层层蓬蓬纱裙礼服（裙摆点缀金色小星星），腰间系橙色缎带蝴蝶结，胸前一枚小草莓蛋糕形状的胸针，白色及肘蕾丝手套，粉色圆头小皮鞋，不戴其他发饰"
           UMB="浅粉色雨伞，伞面印着彩色彩带和五彩彩纸屑，伞顶有一个小小的橙色星芒并系着金色小蝴蝶结，白色弯柄" ;;
  bdpajama) DIR=frames-raw/bdpajama; REF=frames-raw/bdpajama/idle.png; IDLEREF=frames-raw/pajama/idle.png   # 生日当晚的睡衣：睡衣不变，头饰换成生日礼服的皇冠和蝴蝶结
           WEAR="奶油色与浅橙色竖条纹的长袖宽松睡衣和长睡裤，脚穿毛绒浅橙色拖鞋；不戴睡帽，头顶斜戴一顶小小的金色皇冠，头发上系着粉色大蝴蝶结缎带，不戴其他发饰"
           UMB="透明塑料雨伞，伞面印着浅橙色小星星、淡黄色弯月亮和五彩彩纸屑，伞顶有一个小小的橙色星芒并系着粉色小蝴蝶结，浅橙色弯柄" ;;
  *) echo "unknown outfit $OUTFIT"; exit 2 ;;
esac
mkdir -p "$DIR"
BASE="${CHAR} 服装：${WEAR}。"
p() { case "$1" in
  idle)     echo "保持参考图中人物的姿势、表情、脸部、眼睛、发型、Q版比例、画面构图、人物大小和在画面中的位置完全不变，只把服装换成：${WEAR}。纯白色背景，无地面阴影，无文字。" ;;
  wave)     echo "${BASE} 动作：开心地微笑，一只手举起向前方挥手打招呼，另一只手自然垂下，眼睛睁开看向观众。" ;;
  working)  echo "${BASE} 动作：双手捧着平板电脑，低头专注地看着屏幕并用手指快速点按，认真努力的表情，眉头微皱，嘴巴抿起。" ;;
  thinking) echo "${BASE} 动作：一只手食指轻抵下巴，头微微歪向一侧，眼睛看向斜上方，若有所思的表情。" ;;
  tea)      echo "${BASE} 动作：双手端着放有一杯红茶的银色小托盘，身体微微前倾递向观众，温柔地眯眼微笑，像在说请用茶。" ;;
  happy)    echo "${BASE} 动作：闭着眼睛开心地大笑，双手握拳举在胸前欢呼，脸颊泛红，身体轻轻跳起，非常开心。" ;;
  surprised) echo "${BASE} 动作：吃惊的表情，眼睛睁得圆圆的，双手捂在嘴前，额头一滴汗珠，有点慌张。" ;;
  sleepy)   echo "${BASE} 动作：坐在地上，双腿并拢侧放，抱着平板电脑打瞌睡，闭着眼睛，头微微低垂，嘴角一点口水，安静祥和。" ;;
  drink)    echo "${BASE} 动作：站着，双手捧着一只白瓷茶杯凑到嘴边小口喝红茶，茶杯冒着一缕热气，眯着眼睛一脸满足，脸颊微红。" ;;
  cookie)   echo "${BASE} 动作：站着，双手拿着一块圆形巧克力豆曲奇饼干正在咬一口，曲奇缺了一个小口，嘴边一点饼干屑，眯眼开心满足的表情。" ;;
  send)     echo "${BASE} 动作：身体微微侧向画面右侧，双手把一个米黄色牛皮纸文件夹（里面露出几页白色文件）朝右前方递出去，手臂伸直，开心地笑着，像在说交给你啦。" ;;
  catch)    echo "${BASE} 动作：双手把一个米黄色牛皮纸文件夹（里面露出几页白色文件）紧紧抱在胸前，像刚刚接住它，身体微微后仰，眯眼开心地笑，像在说收到啦。" ;;
  # 枕头大战（只有睡衣套用；枕头与 gen_props.sh 的道具一致）
  pillowhit)   echo "${BASE} 动作：刚被一个飞来的枕头砸中脸，头微微向后仰，双眼紧闭成><的形状，嘴巴张开惊叫，头发被打得有点乱翘，双手张开在身体两侧，身旁飘着几根小白羽毛。画面中不要出现枕头。" ;;
  pillowthrow) echo "${BASE} 动作：双手把一个奶油色的方形软枕头（枕面印着浅橙色小星星）高高举过头顶，身体微微后仰，正要朝前方的观众用力扔过来，调皮地咧嘴大笑，一只眼睛眨着。" ;;
  pillowhug)   echo "${BASE} 动作：站着，双臂紧紧抱住一个奶油色的方形软枕头（枕面印着浅橙色小星星），下巴埋在枕头上沿，眯着眼睛满足地笑，脸颊泛红，一副“枕头归我了”的得意样子。" ;;
  # 雨天（每套各两张；伞面花样按套装定，见 UMB；画面里不画雨滴，雨由 float.js 画）
  rainstand) echo "${BASE} 动作：站着，一只手把一把撑开的雨伞举在头顶上方（${UMB}），另一只手手心向上伸出像在接雨，抬头看着天空温柔地微笑。整把伞完整地在画面内不裁切，人物和伞整体缩小居中，画面中不要画雨滴、水洼和地面。" ;;
  rainsit)   echo "${BASE} 动作：一把撑开的雨伞（${UMB}）伞柄斜靠着放在地上，伞面像小屋顶一样罩在她头顶，她在伞下抱着膝盖缩成一团坐着躲雨，下巴搁在膝盖上，眼睛睁开安静地望着前方，有点无聊又有点乖巧。整把伞完整地在画面内不裁切，人物和伞整体缩小居中，画面中不要画雨滴、水洼和地面。" ;;
  # 夜里在家靠在床头（0.16.0，用户 2026-11-14 要求）：窗外的月亮/雨/雪由 float.js 画上去，图里窗玻璃留纯深蓝
  bed)      echo "${BASE} 场景：夜里的卧室。她靠坐在床头，背后垫着奶油色的枕头，钻在浅蓝灰色的被子里——被子一直拉到胸口，把腰以下、双腿和脚整个盖住，画面里看不到她的腿、脚和拖鞋，只露出上半身和搭在被子外面的双手，微笑着看向观众；床头板是浅木色的，画面左下角有一个浅木色小床头柜，柜面上放着一台合上的银白色笔记本电脑和一盏亮着的暖黄色小台灯；她身后是一面浅蓝灰色的墙，墙上画面右上方有一扇白色窗框的方形窗户，窗玻璃是纯深蓝色的夜空——窗户里绝对不要画月亮、星星、云、雨和窗帘。整个卧室小场景完整地在画面内不裁切、整体缩小居中，四周是纯白色背景，无文字。" ;;
  bedreach) echo "保持参考图的场景、构图、床、床头柜、台灯、窗户、墙、被子、人物大小和位置完全不变，只把她的动作改成：侧过身子向画面左下方的床头柜伸手，手刚握住柜面上那台合着的笔记本电脑，眼睛看着电脑，像是要把它拿到床上来。纯白色背景，无文字。" ;;
  bedwork)  echo "保持参考图的场景、构图、床、床头柜、台灯、窗户、墙、被子、人物大小和位置完全不变，只把她的动作改成：把那台笔记本电脑打开放在被子上的腿上，双手放在键盘上打字，屏幕的淡蓝白色光照在她脸上，表情认真；床头柜上的笔记本电脑已经不在柜面上了，台灯还亮着。纯白色背景，无文字。" ;;
  bed-blink|bedwork-blink) echo "保持参考图的画面完全不变：场景、床、床头柜、台灯、窗户、被子、人物姿势、衣服、发型、脸的位置和大小、构图、背景全部不动，只把人物的双眼改成安详地轻轻闭上（弯弯的闭眼线，带睫毛），嘴巴和表情的其他部分不变。纯白色背景。" ;;
  # 雨天图的眨眼：在该张原图上只闭眼（参考图是同名睁眼图），process_outfit.py 只取眼部贴回原图
  rainstand-blink|rainsit-blink) echo "保持参考图的画面完全不变：人物姿势、伞、衣服、发型、脸的位置和大小、构图、背景全部不动，只把人物的双眼改成安详地轻轻闭上（弯弯的闭眼线，带睫毛），嘴巴和表情的其他部分不变。纯白色背景。" ;;
esac; }
if [ "$OUTFIT" = maid ]; then ALL="drink cookie"; elif [ "$OUTFIT" = bdpajama ]; then ALL="idle wave working thinking tea happy surprised sleepy drink cookie pillowhit pillowthrow pillowhug"; else ALL="idle wave working thinking tea happy surprised sleepy drink cookie"; fi
for f in ${@:-$ALL}; do
  if [ -f "$DIR/$f.png" ]; then echo "skip $OUTFIT/$f"; continue; fi
  ref=$REF; [ "$f" = idle ] && ref=$IDLEREF
  case "$f" in *-blink) ref="$DIR/${f%-blink}.png" ;; esac
  case "$f" in bedreach|bedwork) ref="$DIR/bed.png" ;; esac   # 床上的动作都以 bed 为参考，场景才不会变
  if [ ! -f "$ref" ]; then echo "FAIL $OUTFIT/$f: 缺参考图 $ref"; exit 1; fi
  tmp="$DIR/_$f"; mkdir -p "$tmp"
  ARKCLI_NO_UPDATE_NOTIFIER=1 ARKCLI_CALLER_TYPE=ai_agent ARKCLI_CALLER_NAME=claude-code ARKCLI_SKILL_NAME=arkcli-gen \
  arkcli +gen --model "$EP" --modality image --input "@$ref" --inline-local --size 864x1152 \
    --output-format png --watermark=false --seed 20261111 --save-to "$tmp" --name "$f" \
    --no-gallery --no-open --format json "$(p "$f")" > "$tmp/result.json" 2> "$tmp/stderr.txt"
  st=$?
  out=$(ls "$tmp"/*.png 2>/dev/null | head -1)
  if [ $st -eq 0 ] && [ -n "$out" ]; then mv "$out" "$DIR/$f.png"; echo "ok $OUTFIT/$f"; else echo "FAIL $OUTFIT/$f (exit $st)"; tail -5 "$tmp/stderr.txt"; grep -o '"message": "[^"]*"' "$tmp/result.json"; exit 1; fi
done
echo "done $OUTFIT"
