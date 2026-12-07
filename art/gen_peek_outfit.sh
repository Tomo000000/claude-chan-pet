#!/bin/sh
# 各套装的探头图（扒窗边时头上的装饰跟着衣服走）。Seedream 5.0 pro，按张计费，已有的跳过。
# 用法：sh gen_peek_outfit.sh <套装...>   输出 frames-raw/peek/<套装>/
#   Q 版套装（pajama/halloween/thanksgiving/xmas/newyear/birthday）：在女仆探头 idle 上只换头饰，只出 idle；
#     blink/happy 由 process_peek.py 把女仆探头图的脸贴过来（对不齐时再单独出：sh gen_peek_outfit.sh <套装> blink happy 不支持，直接手改脚本）。
#   adult：以书桌版大人 adult2 idle 为参考（2026-11-12 起；旧画风的原图在 frames-raw/old-adult-v1/peek/）出探头 idle，再出 blink、happy。adult-xmas/adult-newyear/adult-pajama：在大人探头 idle 上只换头饰。
set -u
cd "$(dirname "$0")"
EP=${SEEDREAM_EP:?set SEEDREAM_EP to your Volcano Ark Seedream endpoint id}
KEEP="保持参考图中人物的脸部、表情、眼睛、发型、头发、双手、画面构图、人物大小和在画面中的位置完全不变，"
TAIL="纯白色背景，无阴影，无文字。"
gen() {  # gen <输出目录> <帧名> <参考图> <提示词>
  if [ -f "$1/$2.png" ]; then echo "skip $1/$2"; return 0; fi
  tmp="$1/_$2"; mkdir -p "$tmp"
  ARKCLI_NO_UPDATE_NOTIFIER=1 ARKCLI_CALLER_TYPE=ai_agent ARKCLI_CALLER_NAME=claude-code ARKCLI_SKILL_NAME=arkcli-gen \
  arkcli +gen --model "$EP" --modality image --input "@$3" --inline-local --size 1152x864 \
    --output-format png --watermark=false --seed 20261111 --save-to "$tmp" --name "$2" \
    --no-gallery --no-open --format json "$4" > "$tmp/result.json" 2> "$tmp/stderr.txt"
  st=$?; out=$(ls "$tmp"/*.png 2>/dev/null | head -1)
  if [ $st -eq 0 ] && [ -n "$out" ]; then mv "$out" "$1/$2.png"; echo "ok $1/$2"; else echo "FAIL $1/$2 (exit $st)"; tail -5 "$tmp/stderr.txt"; return 1; fi
}
for o in "$@"; do
  DIR=frames-raw/peek/$o; mkdir -p "$DIR"; REF=frames-raw/peek/idle.png
  case "$o" in adult-*) REF=frames-raw/peek/adult/idle.png ;; esac
  case "$o" in
    pajama|adult-pajama) HEAD="去掉原来的花形发饰和缎带，改戴一顶奶油色睡帽（帽尖有橙色小绒球，软软地垂向一侧）" ;;
    xmas)         HEAD="去掉原来的花形发饰和缎带，改戴一个棕色驯鹿角发箍（鹿角上缠着小红莓和绿色冬青叶）" ;;
    adult-xmas)   HEAD="去掉原来的花形发饰和缎带，改戴一顶红色圣诞帽（白色毛绒帽檐和白色毛球，帽尖垂向一侧）" ;;
    newyear|adult-newyear) HEAD="去掉原来的花形发饰和缎带，改成头发两侧各戴一个红色中国结发饰、垂着金色流苏" ;;
    halloween)    HEAD="去掉原来的花形发饰和缎带，改戴一顶矮矮的黑色尖顶魔女帽（帽子上系橙色缎带并别着一个小南瓜灯装饰，帽尖弯向一侧）" ;;
    thanksgiving) HEAD="去掉原来的花形发饰和缎带，改戴一顶矮矮的深棕色宽檐清教徒帽（帽带上有金色方形扣）" ;;
    birthday)     HEAD="去掉原来的花形发饰和缎带，改成头顶斜戴一顶小小的金色皇冠、头发一侧系一个粉色大蝴蝶结缎带" ;;
    adult)
      gen "$DIR" idle frames-raw/adult2/idle.png "参考图中坐在书桌后的成熟优雅的成年女性角色（橙色长直发、琥珀橙色眼睛、头发一侧别着橙色花形发饰和黑色缎带），不要画书桌和电脑，严格保持完全相同的脸、发型、发色、发饰和日系赛璐璐画风。构图：她站在一堵墙后面，只从墙头探出头和脖子，两只手优雅地搭在墙头上，温柔沉稳地微笑着看向观众。画面最下方的边缘就是墙头：两只手平放搭在画面底边上，手指搭着底边，脖子和手腕在画面底边被直接截断，看不到肩膀、身体和墙。只画头、脖子、两只手，正面，左右对称居中，头顶上方留白，${TAIL}" || exit 1
      gen "$DIR" blink "$DIR/idle.png" "${KEEP}只把双眼闭上（眨眼的瞬间，闭眼的弧线）。${TAIL}" || exit 1
      gen "$DIR" happy "$DIR/idle.png" "保持参考图中人物的发型、手的位置、画面构图、人物大小和在画面中的位置完全不变，只把表情改成开心地眯眼笑、嘴巴微微张开像在说话，脸颊微红。${TAIL}" || exit 1
      continue ;;
    *) echo "unknown outfit $o"; exit 2 ;;
  esac
  gen "$DIR" idle "$REF" "${KEEP}只改头上的装饰：${HEAD}。头饰要完整画在画面内、不要被画面上边缘裁掉。${TAIL}" || exit 1
done
echo "done peek outfits"
