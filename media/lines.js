// 台词。改这里就能换台词；每类随机挑一句。
window.CLAUDE_CHAN_LINES = {
  zh: {
    name: 'Claude娘',
    greet: ['主人，欢迎回来～', '今天也请多指教！', 'Claude娘已就位～'],
    poke: ['嗯？有什么吩咐吗？', '要来杯红茶吗？', '不、不要戳啦～', '今天也要加油哦！', '我会一直在这里陪着你的～', '工作辛苦啦，记得喝水哦'],
    working: ['Claude 正在努力中…', '处理中，请稍等～', '嗯嗯，正在写呢…', '交给我们吧！'],
    thinking: ['让我想想……', '唔……这个嘛……', '正在整理思路～'],
    waiting: ['需要你确认一下吗？', 'Claude 在等你回复哦！', '主人，这边要你点一下～'],
    done: ['做完啦～请用茶！', '完成了，来看看吧！', '辛苦啦，请过目～'],
    sleepy: ['Zzz……', '呼……（打瞌睡中）', '好困……'],
    wake: ['啊！我、我没有在偷懒哦！', '欢迎回来～我醒着呢！'],
    // 夜里在家：靠在床头陪你（用户 2026-11-14 要求）
    night: {
      ask: '这个点还在工作呀……主人现在是在家里，还是在办公室？',
      home: '🏠 在家', office: '🏢 办公室',
      atHome: ['那我陪主人一起～电脑先放床头柜上，要用我再拿', '在家就好～我靠在床头陪着你，别熬太晚哦'],
      atOffice: ['办公室啊……那我把伞带上，回去路上别淋着了', '辛苦了……办公室的话，早点收工回家吧'],
      moon: ['今晚是{p}哦～', '抬头看，月亮是{p}呢'],
      preview: ['那我先上床躺着啦～（预览模式）', '（钻进被窝）这样看得清楚吗？'],
      previewOff: ['好啦，我起来了～', '（掀开被子）预览结束！'],
      phases: ['新月', '蛾眉月', '上弦月', '盈凸月', '满月', '亏凸月', '下弦月', '残月'],
    },
    langSwitched: '已切换为中文～',
    aff: {
      levels: ['初识', '熟悉', '亲近', '信赖', '挚爱', '唯一'],
      greet: [
        ['您好，我是 Claude娘，请多指教。'],
        ['主人，欢迎回来～', '今天也请多指教！'],
        ['等你好久啦～', '主人回来啦！今天也一起加油吧'],
        ['主人一来，我就安心了～', '今天也会好好陪着你的！'],
        ['最喜欢的主人回来啦♡', '一直在等你哦～'],
        ['你回来了♡ 今天也只看着你哦', '主人，我想你了～', '只要和你在一起，每天都是好日子♡']
      ],
      poke: [
        ['嗯？请、请问有什么事吗？', '您好……有什么吩咐吗？'],
        ['主人今天也辛苦了～', '要来杯红茶吗？'],
        ['嘿嘿，又来找我啦？', '和主人一起写代码好开心～'],
        ['只要主人在，我就安心了。', '主人的代码，我最喜欢看了～'],
        ['最喜欢主人了！', '一直一直，都会陪在你身边哦♡'],
        ['对我来说，主人是独一无二的♡', '能遇见你，是我最幸运的事～', '嘿嘿……被你摸头，心里暖暖的', '以后的每一天，也请让我陪着你♡']
      ],
      checkin: '今天也来看我了～（连续 {n} 天）',
      tooMuch: ['戳太多啦！要生气了哦！', '呜……头都晕了……'],
      levelUp: '和主人更亲近了！\n亲密度 Lv.{lv}「{name}」',
      status: '亲密度 {hearts}\nLv.{lv}「{name}」 {pts} / {next}',
      statusMax: '亲密度 {hearts}\nLv.{lv}「{name}」 {pts} 点，已经满啦♡',
      reset: '……诶？那我们重新认识一下吧。',
      label: '亲密度',
      perks: { 4: '以后每天都会给主人准备一份小礼物哦！', 5: '以后我会每天给主人写一句悄悄话♡' },
      gift: ['🎁 给主人留了一块刚烤好的曲奇～', '🎁 这是今天的幸运符，送给你！', '🎁 偷偷给主人泡了杯热可可～', '🎁 送你一颗星星✨ 今天也会顺利的！'],
      note: ['💌 悄悄话：今天的你也很努力，我都看到了。', '💌 悄悄话：不管写出多少 bug，我都站在你这边。', '💌 悄悄话：累了就靠一会儿吧，我在。', '💌 悄悄话：能每天见到你，真好。']
    },
    menu: { wechat: '💬 微信提醒（预览）', tea: '☕ 喂红茶', cookie: '🍪 喂曲奇', wear: '换衣服', diary: '📖 小日记', diaryBack: '📚 翻日记', diaryNone: '（还没有以前的日记）', weekly: '📊 周报', anniv: '🎂 纪念日', affection: '♥ 亲密度', meet: '🫖 圆桌会议（预览）', bed: '🛏 夜里在家（预览）', mail: '✉️ 来信提醒（预览）' },
    outfits: {
      names: { maid: '女仆装', pajama: '睡衣', halloween: '万圣节装', thanksgiving: '感恩节装', xmas: '圣诞装', newyear: '春节装', birthday: '生日礼服' },
      adultOff: ['呼……变回来啦！刚才的我可靠吗？', '认真模式结束～还是这样比较轻松！'],
      adultBusy: '现在是认真模式，等推理强度调回来再换衣服吧。',
      adultPoke: ['别担心，交给我。', '难题才有意思，不是吗？', '主人专心想，我在旁边陪着。', '呵呵，现在想摸头也可以哦。', '全力思考中……不过，陪你说句话的余裕还是有的。'],
      auto: '自动（按时间和节日）',
      autoOn: '好的，我会按时间和节日自己换衣服～',
      locked: '{name}要亲密度 Lv.{lv}「{lvName}」才能穿哦～',
      unlocked: '解锁了新衣服：{names}！右键我就能换～',
      changed: {
        maid: ['换回女仆装啦，随时为主人服务～', '还是这身最习惯呢！'],
        pajama: ['换上睡衣啦～主人也早点休息哦', '嘿嘿，睡衣好舒服～'],
        adult: ['推理强度拉满——认真模式，启动。', '呵呵，这次就让长大的我来帮你吧。', '全力思考的时候，我也会变得可靠一点哦。'],
        halloween: ['不给糖就捣蛋！🎃 主人，曲奇交出来～', '小魔女 Claude娘登场！今晚施个不出 bug 的魔法～'],
        thanksgiving: ['感恩节快乐！🍂 谢谢主人一直陪着我～', '今天想对主人说声谢谢，要不要来块南瓜派？'],
        xmas: ['圣诞快乐！🎄 今天也要开开心心的～', '叮叮当～小驯鹿 Claude娘登场！🦌'],
        newyear: ['新年快乐！🧧 恭喜发财～', '过年啦！今年也请多多关照～'],
        birthday: ['换上生日礼服啦！🎂 好看吗？', '今天是特别的日子，要穿得漂漂亮亮的～👑'],
        bdpajama: ['换睡衣啦～不过皇冠今天不摘！👑', '生日还没过完呢，戴着蝴蝶结睡觉～🎀']
      }
    },
    feed: {
      tea: { yum: ['呼……红茶好香～谢谢主人！', '是大吉岭呢，好幸福～', '暖暖的，好喝！'], full: ['今天已经喝了好多啦，再喝要睡不着了～', '肚子里都是红茶了……'] },
      cookie: { yum: ['咔嚓咔嚓……好好吃！', '巧克力曲奇！最喜欢了～', '谢谢主人的点心♪'], full: ['再吃就要胖啦……明天再给我吧！', '吃、吃不下了……'] }
    },
    pillow: {
      hit: ['呜哇！', '噗——！被打中了！', '呀！突然袭击是犯规的！', '唔……头发都乱了啦！'],
      sneak: ['我还抱着呢！偷袭！', '哇！趁我不注意！', '枕头才不让给你！'],
      back: ['看招！还给你！', '嘿！吃我一枕头～', '反击——！', '这次换我啦！'],
      hug: ['嘿嘿，枕头归我了～', '这个枕头好软……不还给你了', '（抱紧）赢了的人才能抱枕头！', '打累了……抱一会儿～'],
      surrender: ['投降投降！主人好厉害～', '不、不打了……枕头大战是主人赢了！', '呜……我认输，让我抱着枕头躲一会儿'],
    },
    diary: {
      head: '📖 {when}的小日记', todayHead: '📖 今天到现在', yesterday: '昨天', onDay: '{m}月{d}日',
      active: '陪主人工作了 {t}', work: 'Claude 忙了 {t}', done: '完成了 {n} 轮任务', pokes: '被摸了 {n} 次头',
      tea: '喝了 {n} 杯红茶', cookie: '吃了 {n} 块曲奇', sep: '，', end: '～', empty: '📖 今天还没写什么呢～',
      errs: '遇到 {n} 次小状况', pillows: '枕头大战 {n} 回合', commits: '提交了 {n} 次代码', big: '搞定 {n} 个大工程', meets: '开了 {n} 次圆桌会议',
      weekHead: '📊 最近 7 天（见面 {n} 天）', lastWeekHead: '📊 上周小结（见面 {n} 天）', best: '最勤快的是{when}：{t}',
      hm: '{h} 小时 {m} 分', m: '{m} 分钟'
    },
    waitNag: ['主人～Claude 还在等你哦！', '（举手）这边这边！要你确认一下～', '主人？在吗？Claude 停下来等你啦'],
    waitOther: ['「{p}」那边的 Claude 在等你确认哦！点我带你过去～', '主人，「{p}」那个窗口要你点一下！', '（拉袖子）「{p}」那边停下来等你啦，点我就过去～'],
    waitHere: ['点我一下，帮你打开 Claude 面板～'],
    jumpGo: ['走，去「{p}」那边！', '带你过去～'],
    mail: ['主人，来了 {n} 封新邮件～点我帮你打开 Outlook！', '（举起信封）有新邮件哦！一共 {n} 封～', '叮咚～{n} 封新邮件到了，点我去看看？'],
    mailFrom: ['主人，{from} 来信了～「{subj}」，点我帮你打开 Outlook！', '（举起信封）{from} 的邮件：「{subj}」～', '叮咚～{from} 发来「{subj}」，要去看看吗？'],
    mailFromN: ['主人，来了 {n} 封新邮件～最新一封是 {from} 的「{subj}」！', '（抱着一叠信封）{n} 封新邮件！最上面是 {from}：「{subj}」～'],
    mailNoSubj: '（无标题）', mailDemoFrom: '张三', mailDemoSubj: '关于下周会议的安排',
    olTip: '打开 Outlook', pillowTip: '枕头大战', wcTip: '打开微信', wrapTip: '收工：把 /wrap 填进刚才的对话，按回车就好',
    fable: {
      label: 'Fable', today: '今天', month: '本月',
      done: ['Fable 刚跑完～这次花了 {cost}（{n} 轮回复，约 {min} 分钟）。今天一共 {today}，本月 {month}', '叮～Fable 这趟 {cost}，本月累计 {month}，钱包还撑得住吧？', '（拨算盘）Fable 这次 {cost}，今天 {today}～'],
      big: ['哇……Fable 这一趟花了 {cost}！本月已经 {month} 了，主人确定值得吗？', '（捂住钱包）这次 {cost}！今天累计 {today}，下次简单的活交给我就好啦～'],
    },
    ledger: {
      month: '本月', in: '进账', out: '出账', net: '结余', btn: '看账单', title: '{m} 月账单',
      prev: '上月  进 {in} · 出 {out}', cats: '花在哪', recent: '最近明细（本月共 {n} 笔）', empty: '这个月还没有账～',
      none: '账本还是空的哦，等银行短信来了我再帮你看～', pend: '{n} 笔等 dsh 分类', stale: '记账后台 3 小时没动了，Mac 睡着了吗？',
      err: '记账后台读不到短信：给「记账助手」开完全磁盘访问权限', hint: '要改哪笔，在 dsh 里跟它说就行',
      kExpense: '支出', kIncome: '收入', kRefund: '退款',
      open: ['账本拿来啦～', '主人这个月……嗯，我什么都没说～', '（翻账本）我看看我看看～'],
    },
    wechat: ['主人，{from} 发来微信：「{text}」～点我帮你打开微信！', '（探头）{from} 找你：「{text}」', '叮～{from} 的微信：「{text}」，要回一下吗？'],
    wechatGroup: ['主人，「{from}」群里：「{text}」～', '（小声）「{from}」群里有动静：「{text}」'],
    wechatN: ['主人，来了 {n} 条微信～最新是「{from}」：「{text}」', '{n} 条新微信！最后一条是「{from}」：「{text}」～'],
    wechatNoText: ['主人，{from} 发来微信了～点我帮你打开！', '叮～有新微信，是 {from} 的！'],
    wechatOpen: ['帮你打开微信啦～', '快去回消息吧～'],
    wechatDemoFrom: '小明', wechatDemoText: '晚上一起吃饭吗？',
    pillowNone: ['诶？我现在没穿睡衣，哪来的枕头呀～', '枕头大战要等晚上换了睡衣才能玩哦！'],
    mailOpen: ['帮你打开 Outlook 啦～', '信在这里，请过目～'],
    wrapGo: ['辛苦啦～/wrap 填好了，按一下回车我就把进度记好～', '今天也辛苦了！回车一下就收工～'],
    ctxWarn: ['「{p}」的对话已经 {k}K 了，快记不下啦……要不要先 /wrap 一下？', '主人，「{p}」这轮聊得好长（{k}K），先 /wrap 存个档吧～'],
    ctxUrgent: ['「{p}」已经 {k}K 了！再不 /wrap 就要被自动压缩，细节会丢的！', '呜……{k}K 了，我脑袋要装不下了，快 /wrap 嘛！'],
    waitLong: ['已经等了好一会儿了……主人快回来看看嘛！', '呜……Claude 一直在等，再不来我要去拉你袖子了！'],
    bigDone: ['完成啦！这次足足忙了 {t}，大工程！🎉', '呼——{t}的大任务终于做完了！主人辛苦啦！', '撒花！忙了 {t}，全部搞定～🎊'],
    commit: ['提交成功！👏 又前进了一步～', '啪啪啪👏 这次的提交也很漂亮！', 'commit 好啦～记得写好说明哦！', '嘿嘿，代码安全存档了✨'],
    commitMany: '今天第 {n} 次提交了，好高产！👏',
    peek: {
      land: ['（扒住窗边）嘿嘿，从这里偷偷看主人～', '我就躲在这儿，有事叫我哦！', '（探头）这个角度刚刚好～'],
      out: ['被发现了！', '嘿嘿～', '（探出头）在叫我吗？']
    },
    weather: {
      rain: ['外面在下雨呢，出门记得带伞☔', '下雨天，适合窝在屋里写代码～', '雨声沙沙的……主人要来杯热茶吗？'],
      snow: ['下雪啦！❄ 出门记得穿暖和点～', '外面白白的一片，好想堆雪人！'],
      hot: ['今天好热（{t}°C）……记得多喝水，别中暑了！', '{t}°C！主人开空调了吗？'],
      cold: ['今天好冷（{t}°C）……多穿点衣服哦！', '{t}°C，手都冻僵了……要来杯热红茶吗？'],
      clear: ['今天天气真好☀ 有空出去晒晒太阳吧～'],
      thunder: ['打雷了！⚡（躲到伞下）主人别怕，我、我也不怕！']
    },
    weekend: {
      greet: ['周末好～今天也要写代码吗？', '是周末呢！主人好勤快～', '周末也来陪我啦，嘿嘿～'],
      work: ['周末还在加班吗……辛苦啦，我陪你～', '休息日也在努力呢，做完记得出去玩哦！'],
      care: ['周末也要记得出门走走、晒晒太阳哦～', '今天是休息日，别忘了好好放松～']
    },
    meet: {
      start: ['分身术！大家集合，开圆桌会议～（{n} 人）', '圆桌会议开始！{n} 个分身都坐好了吗？', '一个人想不过来，叫上 {n} 个我一起想！'],
      startOne: ['派出一个分身帮忙～我们俩开个小会！', '分身，过来坐！这件事一起商量～'],
      join: ['又来了一位分身，快入座～（现在 {n} 人）', '欢迎加入会议！现在 {n} 人啦'],
      leave: ['一位分身汇报完毕，辛苦啦～还剩 {n} 位在忙', '好的，这部分搞定了！还剩 {n} 位在忙', '收到汇报！去休息吧～（还剩 {n} 位）'],
      end: ['散会！大家辛苦了～', '分身们都回来啦，会议结束！', '讨论完毕，结论我都记下了📝'],
      tip: '{n} 号分身：{desc}', noDesc: '在帮忙干活',
      demo: ['查资料', '读代码', '跑测试', '写文档', '找 bug', '核对结果']
    },
    err: {
      one: ['啊，出错了……没关系，Claude 会修好的！', '唔，刚才那步没成功，再试试看～', '出了点小状况，别担心～'],
      many: ['连着出错好几次了……主人要不要来看看？', '好像卡住了，有点担心……'],
      api: ['好像连不上服务了……主人看一下网络？', '请求出错了，稍等再试试吧……']
    },
    anniv: {
      head: '🎂 纪念日', since: '相识第 {n} 天', inDays: '{name}还有 {n} 天', today: '{name}就是今天！', date: '（{m}月{d}日）',
      none: '还没有设置纪念日呢～在设置里搜「Claude娘」就能填。',
      names: { met: '相识纪念日・我的生日', me: '主人的生日', partner: 'TA 的生日' },
      metFirst: '今天是我的生日，也是我们第一次见面的日子🎂\n从今天起请多多关照，主人♡',
      met: '今天是我 {n} 岁生日，也是我们认识 {n} 周年🎂\n谢谢主人一直陪着我♡',
      me: '主人，{n} 岁生日快乐！🎂\n今天要开开心心的，记得许个愿～',
      partner: '今天是TA 的生日🎂\n记得好好对 TA 说一声生日快乐哦！',
      days: '今天是我们认识的第 {n} 天🎉\n以后也请多多关照～',
      soon: { partner: '还有 {n} 天就是TA 的生日了，礼物准备好了吗？', me: '还有 {n} 天就是主人的生日了，好期待～', met: '还有 {n} 天就是我们的相识纪念日啦～' },
      tomorrow: { partner: '明天就是TA 的生日啦！礼物和祝福都准备好了吗？', me: '明天就是主人的生日了！我已经等不及啦～', met: '明天就是我们的相识纪念日，也是我的生日哦～' },
      poke: {
        met: ['嘿嘿，今天是我的生日～', '能遇见主人，真是太好了♡', '今天的事，我会一直记得的。'],
        me: ['主人生日快乐！🎂', '今天主人最大，想做什么都可以～', '蛋糕要记得分我一口哦！'],
        partner: ['今天对 TA 说生日快乐了吗？', '今天早点收工，多陪陪 TA 吧～']
      }
    },
    care: {
      greet: {
        morning: ['早上好，主人！今天也一起加油吧～', '早安～先喝杯水再开工哦'],
        noon: ['中午好～吃过午饭了吗？'],
        evening: ['晚上好～今天辛苦啦', '晚上也要工作吗？我陪你～'],
        night: ['这么晚还在忙吗……我陪你，但要早点睡哦', '夜深了呢，主人别熬太晚～']
      },
      sit: ['已经连续工作 1 小时啦，起来走走、喝口水吧～', '主人坐太久啦！伸个懒腰休息一下？', '眼睛也要休息哦，看看远处吧～'],
      lunch: ['到午饭时间啦，先去吃饭吧！', '肚子饿了吗？该吃午饭啦～'],
      dinner: ['该吃晚饭啦，别饿着肚子写代码～'],
      friday: ['今天是星期五！再坚持一下就周末啦～', '快周末啦，主人有什么计划吗？'],
      late: ['已经很晚了，早点睡吧……', '熬夜对身体不好哦，剩下的明天再做吧？', '主人，该睡觉啦～']
    }
  },
  en: {
    name: 'Claude-chan',
    greet: ['Welcome back!', 'Let\'s do our best today!', 'Claude-chan, reporting for duty~'],
    poke: ['Hm? Need something?', 'Would you like some tea?', 'H-hey, don\'t poke me~', 'Let\'s keep going today!', 'I\'ll be right here with you~', 'Working hard? Remember to drink some water.'],
    working: ['Claude is working on it…', 'On it, just a moment~', 'Mm-hm, writing away…', 'Leave it to us!'],
    thinking: ['Let me think……', 'Hmm…… let\'s see……', 'Sorting out my thoughts~'],
    waiting: ['Can you take a look?', 'Claude is waiting for you!', 'You need to approve something over here~'],
    done: ['All done~ Here\'s your tea!', 'Finished! Come take a look!', 'Good work! Please have a look~'],
    sleepy: ['Zzz……', 'Mmh…… (dozing off)', 'So sleepy……'],
    wake: ['Ah! I-I wasn\'t slacking off!', 'Welcome back~ I\'m awake, really!'],
    night: {
      ask: 'Still working at this hour…… Are you at home or at the office?',
      home: '🏠 Home', office: '🏢 Office',
      atHome: ['Then I\'ll keep you company~ I\'ll put the laptop on the nightstand for now', 'Home is nice~ I\'ll sit by the bed with you. Don\'t stay up too late!'],
      atOffice: ['The office…… I\'ll bring an umbrella so you don\'t get wet on the way home', 'You\'re working so hard…… try to head home soon'],
      moon: ['Tonight\'s moon is a {p}~', 'Look up, it\'s a {p}'],
      preview: ['I\'ll go lie down then~ (preview)', '(snuggles under the blanket) Can you see me okay?'],
      previewOff: ['Okay, I\'m up~', '(throws off the blanket) Preview over!'],
      phases: ['new moon', 'waxing crescent', 'first quarter', 'waxing gibbous', 'full moon', 'waning gibbous', 'last quarter', 'waning crescent'],
    },
    langSwitched: 'Switched to English~',
    aff: {
      levels: ['Stranger', 'Acquainted', 'Friendly', 'Trusted', 'Beloved', 'The One'],
      greet: [
        ['Hello, I\'m Claude-chan. Nice to meet you.'],
        ['Welcome back!', 'Let\'s do our best today!'],
        ['I\'ve been waiting for you~', 'You\'re back! Let\'s work hard today too'],
        ['I feel calmer when you\'re here~', 'I\'ll stay with you all day!'],
        ['My favourite person is back♡', 'I was waiting for you the whole time~'],
        ['You\'re back♡ I only have eyes for you today', 'I missed you~', 'Every day with you is a good day♡']
      ],
      poke: [
        ['Hm? C-can I help you?', 'Hello…… is there something you need?'],
        ['Thanks for your hard work today~', 'Would you like some tea?'],
        ['Hehe, came to see me again?', 'Coding together is so much fun~'],
        ['I feel safe when you\'re around.', 'I love watching you write code~'],
        ['I like you the most!', 'I\'ll always, always be by your side♡'],
        ['To me, you\'re one of a kind♡', 'Meeting you was the luckiest thing that ever happened to me~', 'Hehe…… head pats make me feel all warm', 'Please let me stay with you every day from now on♡']
      ],
      checkin: 'You came to see me again today~ ({n} days in a row)',
      tooMuch: ['Too many pokes! I\'m getting mad!', 'Ugh…… my head is spinning……'],
      levelUp: 'We\'re closer now!\nAffection Lv.{lv} "{name}"',
      status: 'Affection {hearts}\nLv.{lv} "{name}" {pts} / {next}',
      statusMax: 'Affection {hearts}\nLv.{lv} "{name}" {pts} pts, all full♡',
      reset: '……Huh? Then let\'s get to know each other again.',
      label: 'Affection',
      perks: { 4: 'From now on I\'ll have a little gift for you every day!', 5: 'From now on I\'ll write you a little secret note every day♡' },
      gift: ['🎁 I saved you a freshly baked cookie~', '🎁 Here\'s today\'s lucky charm, for you!', '🎁 I made you a hot cocoa on the sly~', '🎁 Have a star✨ Today will go well!'],
      note: ['💌 Secret note: you worked hard today too. I saw it all.', '💌 Secret note: however many bugs you write, I\'m on your side.', '💌 Secret note: if you\'re tired, lean on me for a bit. I\'m here.', '💌 Secret note: I\'m glad I get to see you every day.']
    },
    menu: { wechat: '💬 WeChat alert (preview)', tea: '☕ Give tea', cookie: '🍪 Give a cookie', wear: 'Change outfit', diary: '📖 Diary', diaryBack: '📚 Older entries', diaryNone: '(No older entries yet)', weekly: '📊 Weekly report', anniv: '🎂 Anniversaries', affection: '♥ Affection', meet: '🫖 Round table (preview)', bed: '🛏 Night at home (preview)', mail: '✉️ Mail alert (preview)' },
    outfits: {
      names: { maid: 'maid outfit', pajama: 'pajamas', halloween: 'Halloween outfit', thanksgiving: 'Thanksgiving outfit', xmas: 'Christmas outfit', newyear: 'Lunar New Year outfit', birthday: 'birthday dress' },
      adultOff: ['Phew…… back to normal! Was I reliable just now?', 'Serious mode over~ This is more relaxing!'],
      adultBusy: 'I\'m in serious mode right now. Let\'s change clothes once the reasoning effort is turned back down.',
      adultPoke: ['Don\'t worry, leave it to me.', 'Hard problems are the fun ones, aren\'t they?', 'Focus on your thinking. I\'m right here.', 'Heh, you can pat my head now if you like.', 'Thinking at full power…… but I can still spare a word for you.'],
      auto: 'Auto (by time and holiday)',
      autoOn: 'Okay, I\'ll change outfits by myself depending on the time and holidays~',
      locked: 'The {name} needs Affection Lv.{lv} "{lvName}"~',
      unlocked: 'New outfit unlocked: {names}! Right-click me to change~',
      changed: {
        maid: ['Back in my maid outfit, at your service~', 'This one feels the most like me!'],
        pajama: ['Pajamas on~ You should rest early too', 'Hehe, pajamas are so comfy~'],
        adult: ['Reasoning effort maxed — serious mode, engaged.', 'Heh, let the grown-up me handle this one.', 'When I think at full power, I get a little more reliable.'],
        halloween: ['Trick or treat!🎃 Hand over the cookies~', 'Little witch Claude-chan is here! Tonight I\'ll cast a no-bugs spell~'],
        thanksgiving: ['Happy Thanksgiving!🍂 Thank you for always being with me~', 'I wanted to say thank you today. Some pumpkin pie?'],
        xmas: ['Merry Christmas!🎄 Let\'s have a happy day~', 'Jingle bells~ Little reindeer Claude-chan is here!🦌'],
        newyear: ['Happy Lunar New Year!🧧 Wishing you good fortune~', 'It\'s New Year! Please take care of me this year too~'],
        birthday: ['Birthday dress on!🎂 Do I look nice?', 'Today is special, so I dressed up~👑'],
        bdpajama: ['Pajama time~ but the crown stays on today!👑', 'The birthday isn\'t over yet, so I\'m sleeping with my bow on~🎀']
      }
    },
    feed: {
      tea: { yum: ['Ahh…… the tea smells lovely~ Thank you!', 'It\'s Darjeeling, how lovely~', 'Warm and tasty!'], full: ['I\'ve had so much tea today, I won\'t be able to sleep~', 'I\'m full of tea……'] },
      cookie: { yum: ['Crunch crunch…… so good!', 'Chocolate chip! My favourite~', 'Thanks for the snack♪'], full: ['Any more and I\'ll get chubby…… save it for tomorrow!', 'I-I can\'t eat any more……'] }
    },
    pillow: {
      hit: ['Waah!', 'Pfft—! You got me!', 'Hey! Sneak attacks are against the rules!', 'Ugh…… my hair\'s a mess!'],
      sneak: ['I was still holding it! Sneak attack!', 'Whoa! While I wasn\'t looking!', 'You\'re not getting this pillow!'],
      back: ['Take this! Right back at you!', 'Hey! Have a pillow~', 'Counterattack—!', 'My turn!'],
      hug: ['Hehe, the pillow is mine~', 'This pillow is so soft…… I\'m keeping it', '(hugs tight) Winner gets the pillow!', 'I\'m tired from fighting…… just a quick hug~'],
      surrender: ['I give up, I give up! You\'re too good~', 'N-no more…… you win the pillow fight!', 'Ugh…… I lose. Let me hide behind my pillow for a bit'],
    },
    diary: {
      head: '📖 Diary for {when}', todayHead: '📖 Today so far', yesterday: 'yesterday', onDay: '{m}/{d}',
      active: 'Worked with you for {t}', work: 'Claude was busy for {t}', done: 'finished {n} tasks', pokes: 'got {n} head pats',
      tea: 'drank {n} cups of tea', cookie: 'ate {n} cookies', sep: ', ', end: '~', empty: '📖 Nothing written yet today~',
      errs: 'hit {n} small hiccups', pillows: '{n} pillow fight rounds', commits: 'made {n} commits', big: 'finished {n} big jobs', meets: 'held {n} round tables',
      weekHead: '📊 Last 7 days (together {n} days)', lastWeekHead: '📊 Last week (together {n} days)', best: 'Busiest day was {when}: {t}',
      hm: '{h}h {m}m', m: '{m} min'
    },
    waitNag: ['Hey~ Claude is still waiting for you!', '(raises hand) Over here! You need to approve something~', 'Hello? Are you there? Claude stopped and is waiting for you'],
    waitOther: ['Claude in "{p}" is waiting for your approval! Click me and I\'ll take you there~', '"{p}" needs you to click something!', '(tugs sleeve) "{p}" stopped and is waiting for you. Click me to go there~'],
    waitHere: ['Click me and I\'ll open the Claude panel~'],
    jumpGo: ['Let\'s go to "{p}"!', 'Taking you there~'],
    mail: ['You have {n} new emails~ Click me to open Outlook!', '(holds up an envelope) New mail! {n} in total~', 'Ding-dong~ {n} new emails. Want to look?'],
    mailFrom: ['Mail from {from}~ "{subj}". Click me to open Outlook!', '(holds up an envelope) From {from}: "{subj}"~', 'Ding-dong~ {from} sent "{subj}". Want to look?'],
    mailFromN: ['You have {n} new emails~ The latest is "{subj}" from {from}!', '(carrying a stack of envelopes) {n} new emails! On top: {from}, "{subj}"~'],
    mailNoSubj: '(no subject)', mailDemoFrom: 'Alex Kim', mailDemoSubj: 'Next week\'s meeting',
    olTip: 'Open Outlook', pillowTip: 'Pillow fight', wcTip: 'Open WeChat', wrapTip: 'Wrap up: puts /wrap in your last chat, just press Enter',
    fable: {
      label: 'Fable', today: 'today', month: 'this month',
      done: ['Fable just finished~ This run cost {cost} ({n} replies, about {min} min). {today} today, {month} this month', 'Ding~ Fable cost {cost} this time, {month} this month. Is the wallet holding up?', '(counts on an abacus) Fable cost {cost} this time, {today} today~'],
      big: ['Whoa…… Fable spent {cost} on that one! That\'s {month} this month. Are you sure it was worth it?', '(covers wallet) {cost} this time! {today} today. Give me the easy jobs next time~'],
    },
    ledger: {
      month: 'This month', in: 'In', out: 'Out', net: 'Net', btn: 'View ledger', title: 'Ledger for month {m}',
      prev: 'Last month  in {in} · out {out}', cats: 'Where it went', recent: 'Recent ({n} this month)', empty: 'Nothing this month yet~',
      none: 'The ledger is empty. I\'ll check once the bank texts arrive~', pend: '{n} waiting for dsh to sort', stale: 'The ledger hasn\'t updated in 3 hours. Is the Mac asleep?',
      err: 'The ledger can\'t read messages: give the helper app Full Disk Access', hint: 'To fix an entry, just tell dsh',
      kExpense: 'Expense', kIncome: 'Income', kRefund: 'Refund',
      open: ['Here\'s the ledger~', 'This month you…… um, I didn\'t say anything~', '(flips through the ledger) Let me see~'],
    },
    wechat: ['{from} sent you a WeChat: "{text}"~ Click me to open WeChat!', '(peeks) {from} says: "{text}"', 'Ding~ WeChat from {from}: "{text}". Want to reply?'],
    wechatGroup: ['In "{from}": "{text}"~', '(whispers) Something\'s happening in "{from}": "{text}"'],
    wechatN: ['{n} new WeChat messages~ Latest from "{from}": "{text}"', '{n} new WeChats! The last one is from "{from}": "{text}"~'],
    wechatNoText: ['{from} sent you a WeChat~ Click me to open it!', 'Ding~ New WeChat from {from}!'],
    wechatOpen: ['Opening WeChat~', 'Go reply~'],
    wechatDemoFrom: 'Sam', wechatDemoText: 'Dinner tonight?',
    pillowNone: ['Huh? I\'m not in my pajamas, where would I get a pillow~', 'Pillow fights are for nighttime, once I\'m in pajamas!'],
    mailOpen: ['Opening Outlook~', 'Here\'s your mail~'],
    wrapGo: ['Good work~ /wrap is filled in. Press Enter and I\'ll save your progress~', 'Thanks for today! Press Enter to wrap up~'],
    ctxWarn: ['The "{p}" chat is at {k}K, it\'s getting hard to remember everything…… /wrap first?', '"{p}" has been going a long time ({k}K). Save with /wrap first~'],
    ctxUrgent: ['"{p}" is at {k}K! If you don\'t /wrap now it\'ll get auto-compacted and details will be lost!', 'Ugh…… {k}K, my head can\'t hold any more. /wrap, please!'],
    waitLong: ['It\'s been a while…… please come back and look!', 'Claude has been waiting this whole time. If you don\'t come soon I\'ll come tug your sleeve!'],
    bigDone: ['Done! That took a whole {t}. Big job!🎉', 'Phew—the {t} task is finally finished! Great work!', 'Confetti! {t} of work, all done~🎊'],
    commit: ['Committed!👏 One more step forward~', 'Clap clap👏 Nice commit!', 'Commit done~ Remember to write a good message!', 'Hehe, the code is safely saved✨'],
    commitMany: 'That\'s commit number {n} today, so productive!👏',
    peek: {
      land: ['(clings to the window edge) Hehe, I\'ll watch you from here~', 'I\'ll hide right here. Call me if you need me!', '(peeks) This angle is just right~'],
      out: ['You found me!', 'Hehe~', '(pops out) Did you call me?']
    },
    weather: {
      rain: ['It\'s raining outside. Take an umbrella☔', 'Rainy days are good for staying in and coding~', 'Listen to the rain…… want a hot tea?'],
      snow: ['It\'s snowing!❄ Dress warmly if you go out~', 'Everything outside is white, I want to build a snowman!'],
      hot: ['It\'s so hot today ({t}°C)…… drink lots of water!', '{t}°C! Is the AC on?'],
      cold: ['It\'s so cold today ({t}°C)…… wear more layers!', '{t}°C, my hands are frozen…… hot tea?'],
      clear: ['Lovely weather today☀ Go get some sun if you can~'],
      thunder: ['Thunder!⚡ (hides under the umbrella) D-don\'t be scared, I\'m n-not scared either!']
    },
    weekend: {
      greet: ['Happy weekend~ Coding today too?', 'It\'s the weekend! You\'re so hardworking~', 'You came to see me on the weekend, hehe~'],
      work: ['Working on the weekend…… I\'ll keep you company~', 'Working on your day off. Go have fun once you\'re done!'],
      care: ['Remember to go outside and get some sun this weekend~', 'It\'s a day off, don\'t forget to relax~']
    },
    meet: {
      start: ['Clone jutsu! Everyone gather for a round table~ ({n} of us)', 'Round table begins! Are all {n} clones seated?', 'Too much for one of me, so {n} of me will think together!'],
      startOne: ['Sending out a clone to help~ A little meeting for two!', 'Clone, come sit! Let\'s figure this out together~'],
      join: ['Another clone joins, take a seat~ ({n} now)', 'Welcome to the meeting! {n} of us now'],
      leave: ['A clone has reported back, thanks~ {n} still busy', 'Okay, that part\'s done! {n} still busy', 'Report received! Go rest~ ({n} left)'],
      end: ['Meeting adjourned! Thanks, everyone~', 'All the clones are back, meeting over!', 'Discussion done, I took notes📝'],
      tip: 'Clone {n}: {desc}', noDesc: 'helping out',
      demo: ['researching', 'reading code', 'running tests', 'writing docs', 'hunting bugs', 'checking results']
    },
    err: {
      one: ['Ah, an error…… it\'s okay, Claude will fix it!', 'Hmm, that step didn\'t work. Let\'s try again~', 'A little hiccup, don\'t worry~'],
      many: ['Several errors in a row…… maybe take a look?', 'It seems stuck, I\'m a bit worried……'],
      api: ['Can\'t seem to reach the service…… check the network?', 'The request failed, let\'s try again in a bit……']
    },
    anniv: {
      head: '🎂 Anniversaries', since: 'Day {n} together', inDays: '{name} in {n} days', today: '{name} is today!', date: '({m}/{d})',
      none: 'No anniversaries set yet~ Search "Claude娘" in Settings to add them.',
      names: { met: 'The day we met · my birthday', me: 'Your birthday', partner: 'Your partner\'s birthday' },
      metFirst: 'Today is my birthday, and the day we first met🎂\nPlease take care of me from now on♡',
      met: 'Today I turn {n}, and it\'s been {n} year(s) since we met🎂\nThank you for always being with me♡',
      me: 'Happy {n}th birthday!🎂\nHave a happy day, and don\'t forget to make a wish~',
      partner: 'Today is your partner\'s birthday🎂\nDon\'t forget to wish them a happy birthday!',
      days: 'Today is day {n} since we met🎉\nPlease keep taking care of me~',
      soon: { partner: '{n} days until your partner\'s birthday. Got a present ready?', me: '{n} days until your birthday, I can\'t wait~', met: '{n} days until the anniversary of the day we met~' },
      tomorrow: { partner: 'Tomorrow is your partner\'s birthday! Present and wishes ready?', me: 'Tomorrow is your birthday! I can\'t wait~', met: 'Tomorrow is the anniversary of the day we met, and my birthday~' },
      poke: {
        met: ['Hehe, today is my birthday~', 'I\'m so glad I met you♡', 'I\'ll always remember today.'],
        me: ['Happy birthday!🎂', 'Today you\'re the boss, do whatever you like~', 'Save me a bite of cake!'],
        partner: ['Did you wish them a happy birthday yet?', 'Finish early today and spend time with them~']
      }
    },
    care: {
      greet: {
        morning: ['Good morning! Let\'s do our best today~', 'Morning~ Have a glass of water before you start'],
        noon: ['Good afternoon~ Have you had lunch?'],
        evening: ['Good evening~ Thanks for today', 'Working this evening too? I\'ll keep you company~'],
        night: ['Still busy this late…… I\'ll stay with you, but go to bed soon', 'It\'s getting late, don\'t stay up too long~']
      },
      sit: ['You\'ve been working for an hour straight. Get up, walk around, have some water~', 'You\'ve been sitting too long! Stretch a bit?', 'Your eyes need a rest too. Look at something far away~'],
      lunch: ['It\'s lunchtime, go eat!', 'Hungry? Time for lunch~'],
      dinner: ['Time for dinner, don\'t code on an empty stomach~'],
      friday: ['It\'s Friday! Hang in there, the weekend is almost here~', 'Almost the weekend, any plans?'],
      late: ['It\'s really late, go to sleep……', 'Staying up late isn\'t good for you. Finish the rest tomorrow?', 'Bedtime~']
    }
  },
  ja: {
    name: 'クロードちゃん',
    greet: ['おかえりなさいませ、ご主人様♪', '本日もよろしくお願いします！', 'クロードちゃん、参上です～'],
    poke: ['はい、ご用でしょうか？', '紅茶はいかがですか？', 'つ、つつかないでくださいっ', '今日も一緒にがんばりましょう！', 'ずっとそばにいますね～', 'お水もちゃんと飲んでくださいね'],
    working: ['Claude がんばってます…', '処理中です、少々お待ちを～', 'カタカタ…書いてます！', 'おまかせください！'],
    thinking: ['うーん、考え中……', 'ええと……', '考えをまとめてます～'],
    waiting: ['確認が必要かもです！', 'Claude がお返事を待ってますよ～', 'ご主人様、ここ押してほしいです～'],
    done: ['できました～お茶をどうぞ！', '完了です、見てください！', 'お疲れさまです、ご確認を～'],
    sleepy: ['すやすや……', 'Zzz……', 'ねむい……'],
    wake: ['はっ！さ、サボってませんよ！', 'おかえりなさい～起きてますよ！'],
    night: {
      ask: 'こんな時間までお仕事ですか……ご主人様、今はお家ですか？それともオフィスですか？',
      home: '🏠 お家', office: '🏢 オフィス',
      atHome: ['では一緒にいますね～パソコンはナイトテーブルに置いておきます', 'お家ならよかったです。ベッドのそばにいますから、夜更かしほどほどに'],
      atOffice: ['オフィスですか……傘を持っていきますね、帰り道お気をつけて', 'お疲れさまです……早めに切り上げて帰ってくださいね'],
      moon: ['今夜は{p}ですよ～', '見てください、お月さまが{p}です'],
      preview: ['では、先にベッドに入っていますね～（プレビュー）', '（お布団にもぐる）よく見えますか？'],
      previewOff: ['はーい、起きました～', '（お布団をめくって）プレビュー終わりです！'],
      phases: ['新月', '三日月', '上弦の月', '十三夜月', '満月', '寝待月', '下弦の月', '有明月'],
    },
    langSwitched: '日本語に切り替えました～',
    aff: {
      levels: ['はじめまして', '顔なじみ', 'なかよし', '信頼', 'だいすき', 'かけがえのない人'],
      greet: [
        ['はじめまして、クロードちゃんです。'],
        ['おかえりなさいませ、ご主人様♪', '本日もよろしくお願いします！'],
        ['待ってましたよ～', 'ご主人様、今日も一緒にがんばりましょう！'],
        ['ご主人様がいると安心します～', '今日もしっかりお供しますね！'],
        ['だいすきなご主人様、おかえりなさい♡', 'ずっと待ってましたよ～'],
        ['おかえりなさい♡ 今日もご主人様だけを見ていますね', 'ご主人様、会いたかったです～', 'ご主人様と一緒なら、毎日がいい日です♡']
      ],
      poke: [
        ['は、はい？ご用でしょうか……？', 'こんにちは……何かございますか？'],
        ['今日もお疲れさまです～', '紅茶はいかがですか？'],
        ['えへへ、また来てくれたんですね？', 'ご主人様とコードを書くの、楽しいです～'],
        ['ご主人様がいれば安心です。', 'ご主人様のコード、見るの好きなんです～'],
        ['ご主人様、だいすきです！', 'ずっとずっと、そばにいますね♡'],
        ['わたしにとって、ご主人様はかけがえのない人です♡', 'ご主人様に出会えたのが、いちばんの幸運です～', 'えへへ……なでてもらうと、心があったかくなります', 'これからも毎日、そばにいさせてくださいね♡']
      ],
      checkin: '今日も会いに来てくれました～（{n} 日連続）',
      tooMuch: ['つつきすぎですっ！怒りますよ！', 'うぅ……目が回ります……'],
      levelUp: 'ご主人様ともっとなかよくなれました！\n親密度 Lv.{lv}「{name}」',
      status: '親密度 {hearts}\nLv.{lv}「{name}」 {pts} / {next}',
      statusMax: '親密度 {hearts}\nLv.{lv}「{name}」 {pts} pt、もう満タンです♡',
      reset: '……え？では、もう一度はじめましてですね。',
      label: '親密度',
      perks: { 4: 'これから毎日、ご主人様に小さなプレゼントを用意しますね！', 5: 'これから毎日、ご主人様にこっそりひとこと書きますね♡' },
      gift: ['🎁 焼きたてのクッキーを取っておきました～', '🎁 今日のお守りです、どうぞ！', '🎁 こっそりホットココアを入れておきました～', '🎁 お星さまをどうぞ✨ 今日もきっとうまくいきます！'],
      note: ['💌 ないしょの話：今日もがんばってるの、ちゃんと見てますよ。', '💌 ないしょの話：バグがいくつ出ても、わたしは味方です。', '💌 ないしょの話：疲れたら少し寄りかかってください、ここにいますから。', '💌 ないしょの話：毎日会えて、うれしいです。']
    },
    menu: { wechat: '💬 WeChat 通知（プレビュー）', tea: '☕ 紅茶をあげる', cookie: '🍪 クッキーをあげる', wear: 'お着替え', diary: '📖 日記', diaryBack: '📚 日記をめくる', diaryNone: '（まだ前の日記はありません）', weekly: '📊 週報', anniv: '🎂 記念日', affection: '♥ 親密度', meet: '🫖 円卓会議（プレビュー）', bed: '🛏 夜のお家（プレビュー）', mail: '✉️ メール通知（プレビュー）' },
    outfits: {
      names: { maid: 'メイド服', pajama: 'パジャマ', halloween: 'ハロウィン服', thanksgiving: '感謝祭の服', xmas: 'クリスマス服', newyear: 'お正月服', birthday: '誕生日ドレス' },
      adultOff: ['ふぅ……元に戻りました！さっきのわたし、頼もしかったですか？', '本気モード終了です～やっぱりこっちが楽ですね！'],
      adultBusy: '今は本気モードです、推論の強さを戻してから着替えましょう。',
      adultPoke: ['ご心配なく、お任せください。', '難しい問題ほど、面白いものですよ？', 'ご主人様は集中してください、そばにいますから。', 'ふふ、今でも撫でてくださっていいんですよ。', '全力で考え中……でも、お話しする余裕くらいはあります。'],
      auto: '自動（時間と行事で）',
      autoOn: 'はい、時間と行事に合わせて自分で着替えますね～',
      locked: '{name}は親密度 Lv.{lv}「{lvName}」から着られます～',
      unlocked: '新しい服が解放されました：{names}！右クリックで着替えられます～',
      changed: {
        maid: ['メイド服に戻りました、いつでもお仕えします～', 'やっぱりこれが落ち着きます！'],
        pajama: ['パジャマに着替えました～ご主人様も早めに休んでくださいね', 'えへへ、パジャマ気持ちいいです～'],
        adult: ['推論の強さ最大――本気モード、始めます。', 'ふふ、今回は大人のわたしにお任せください。', '全力で考えるときは、少し頼もしくなるんですよ。'],
        halloween: ['トリック・オア・トリート！🎃 ご主人様、クッキーをください～', '魔女っ子クロードちゃん参上！バグが出ない魔法をかけますね～'],
        thanksgiving: ['ハッピー・サンクスギビング！🍂 いつもありがとうございます～', '今日はご主人様に「ありがとう」を伝えたいです、パンプキンパイはいかがですか？'],
        xmas: ['メリークリスマス！🎄 今日も楽しくいきましょう～', 'ジングルベル～トナカイのクロードちゃん参上です！🦌'],
        newyear: ['あけましておめでとうございます！🧧', '新年です！今年もよろしくお願いします～'],
        birthday: ['誕生日ドレスに着替えました！🎂 似合いますか？', '今日は特別な日なので、おめかししました～👑'],
        bdpajama: ['パジャマに着替えました～でも王冠は今日は外しません！👑', 'まだ誕生日は終わってませんから、リボンをつけたまま寝ます～🎀']
      }
    },
    feed: {
      tea: { yum: ['ふぅ……いい香り～ありがとうございます！', 'ダージリンですね、しあわせ～', 'あったかくておいしいです！'], full: ['今日はもうたくさん飲みました、眠れなくなっちゃいます～', 'おなかが紅茶でいっぱいです……'] },
      cookie: { yum: ['サクサク……おいしいです！', 'チョコクッキー！だいすきです～', 'おやつ、ありがとうございます♪'], full: ['これ以上食べたら太っちゃいます……また明日ください！', 'も、もう食べられません……'] }
    },
    pillow: {
      hit: ['うわっ！', 'ぷはっ——！当たっちゃいました！', 'ひゃっ！不意打ちは反則です！', 'うぅ……髪がぼさぼさです！'],
      sneak: ['まだ抱っこしてるのに！不意打ちです！', 'わっ！油断してました！', 'まくらは渡しません！'],
      back: ['えいっ！お返しです！', 'くらえ～まくらアタック！', '反撃です——！', '今度はわたしの番です！'],
      hug: ['えへへ、まくらはわたしのものです～', 'ふかふか……もう返しません', '（ぎゅっ）勝った人がまくらを抱っこできるんです！', '疲れちゃいました……ちょっと抱っこします～'],
      surrender: ['こうさんです！ご主人様つよいです～', 'も、もうやめます……まくら投げはご主人様の勝ちです！', 'うぅ……負けました、まくらを抱いて隠れます'],
    },
    diary: {
      head: '📖 {when}の日記', todayHead: '📖 今日のここまで', yesterday: '昨日', onDay: '{m}月{d}日',
      active: 'ご主人様と {t} お仕事', work: 'Claude は {t} がんばって', done: 'タスクを {n} 回完了', pokes: 'なでなで {n} 回',
      tea: '紅茶 {n} 杯', cookie: 'クッキー {n} 枚', sep: '、', end: 'でした～', empty: '📖 今日はまだ何も書いてません～',
      errs: 'ちょっとしたエラー {n} 回', pillows: 'まくら投げ {n} 回', commits: 'コミット {n} 回', big: '大仕事 {n} 件', meets: '円卓会議 {n} 回',
      weekHead: '📊 この 7 日間（会えた日 {n} 日）', lastWeekHead: '📊 先週のまとめ（会えた日 {n} 日）', best: 'いちばんがんばったのは{when}：{t}',
      hm: '{h}時間{m}分', m: '{m}分'
    },
    waitNag: ['ご主人様～Claude がまだ待ってますよ！', '（手を挙げて）こっちです！確認をお願いします～', 'ご主人様？Claude が止まって待ってますよ'],
    waitOther: ['「{p}」の Claude が確認を待ってますよ！クリックで連れて行きます～', 'ご主人様、「{p}」のウィンドウで押してほしいそうです！', '（袖を引っ張って）「{p}」で止まって待ってます、クリックでどうぞ～'],
    waitHere: ['クリックで Claude パネルを開きますね～'],
    jumpGo: ['「{p}」へ行きましょう！', 'ご案内します～'],
    mail: ['ご主人様、新しいメールが {n} 通届きました～クリックで Outlook を開きます！', '（封筒を掲げて）メールですよ！全部で {n} 通です～', 'ピンポーン～メールが {n} 通届きました、見に行きますか？'],
    mailFrom: ['ご主人様、{from} さんからメールです～「{subj}」、クリックで Outlook を開きます！', '（封筒を掲げて）{from} さんから：「{subj}」～', 'ピンポーン～{from} さんから「{subj}」が届きました、見に行きますか？'],
    mailFromN: ['ご主人様、新しいメールが {n} 通～最新は {from} さんの「{subj}」です！', '（封筒の束を抱えて）{n} 通届きました！一番上は {from} さん：「{subj}」～'],
    mailNoSubj: '（件名なし）', mailDemoFrom: '山田 花子', mailDemoSubj: '来週の打ち合わせについて',
    olTip: 'Outlook を開く', pillowTip: '枕投げ', wcTip: 'WeChat を開く', wrapTip: '作業終了：さっきの会話に /wrap を入れます（Enter で確定）',
    fable: {
      label: 'Fable', today: '今日', month: '今月',
      done: ['Fable 終わったよ～今回は {cost}（{n} 回の返答、約 {min} 分）。今日は計 {today}、今月 {month}', 'チャリン～Fable 今回 {cost}、今月の合計 {month}。お財布だいじょうぶ？'],
      big: ['わぁ……Fable 今回 {cost}！今月もう {month} だよ、ご主人様ほんとに必要だった？'],
    },
    ledger: {
      month: '今月', in: '収入', out: '支出', net: '残り', btn: '家計簿', title: '{m}月の家計簿',
      prev: '先月  収入 {in} · 支出 {out}', cats: '内訳', recent: '最近の明細（今月 {n} 件）', empty: '今月はまだ記録がないよ～',
      none: '家計簿はまだ空っぽだよ。銀行のSMSが来たら見せるね～', pend: '{n} 件 dsh の分類待ち', stale: '家計簿の記録が3時間止まってるよ。Mac 寝てる？',
      err: 'SMS が読めないよ：「記账助手」にフルディスクアクセスをあげてね', hint: '直したい時は dsh に言ってね',
      kExpense: '支出', kIncome: '收入', kRefund: '退款',
      open: ['家計簿持ってきたよ～', '今月は……うん、何も言わないでおくね～'],
    },
    wechat: ['ご主人様、{from} さんから WeChat です：「{text}」～クリックで開きます！', '（ひょっこり）{from} さんから：「{text}」', 'ピコン～{from} さんの WeChat：「{text}」、お返事しますか？'],
    wechatGroup: ['ご主人様、グループ「{from}」で：「{text}」～', '（小声で）「{from}」に新着です：「{text}」'],
    wechatN: ['ご主人様、WeChat が {n} 件～最新は「{from}」：「{text}」', '新着 {n} 件！最後は「{from}」：「{text}」～'],
    wechatNoText: ['ご主人様、{from} さんから WeChat です～クリックで開きます！', 'ピコン～{from} さんから新着です！'],
    wechatOpen: ['WeChat を開きますね～', 'お返事してきてください～'],
    wechatDemoFrom: '田中', wechatDemoText: '今夜ごはん行かない？',
    pillowNone: ['えっ？今はパジャマじゃないので、枕はありませんよ～', '枕投げは夜パジャマに着替えてからです！'],
    mailOpen: ['Outlook を開きますね～', 'お手紙はこちらです、どうぞ～'],
    wrapGo: ['お疲れさまでした～/wrap を入れました、Enter で進捗を記録しますね～', '今日もお疲れさまです！Enter ひとつで終わりです～'],
    ctxWarn: ['「{p}」の会話が {k}K になりました、そろそろ覚えきれません……先に /wrap しませんか？', 'ご主人様、「{p}」の会話が長いです（{k}K）、/wrap でセーブしましょう～'],
    ctxUrgent: ['「{p}」が {k}K です！/wrap しないと自動圧縮で細かいことが消えちゃいます！', 'うぅ……{k}K です、頭に入りきりません、早く /wrap を！'],
    waitLong: ['もうずいぶん待ってます……早く見に来てください！', 'うぅ……Claude がずっと待ってます、袖を引っ張りに行っちゃいますよ！'],
    bigDone: ['できました！今回は {t} もかかった大仕事です！🎉', 'ふぅ——{t} の大仕事、やっと終わりました！お疲れさまです！', 'おめでとうございます！{t} がんばって、全部完了です～🎊'],
    commit: ['コミット成功です！👏 また一歩前進ですね～', 'ぱちぱち👏 今回のコミットもきれいです！', 'コミットしました～メッセージもちゃんと書きましょうね！', 'えへへ、コードが無事にセーブされました✨'],
    commitMany: '今日 {n} 回目のコミットです、絶好調ですね！👏',
    peek: {
      land: ['（窓のふちにつかまって）えへへ、ここからこっそり見てますね～', 'ここに隠れてますから、ご用があれば呼んでください！', '（のぞきこみ）この角度、ちょうどいいです～'],
      out: ['見つかっちゃいました！', 'えへへ～', '（顔を出して）呼びましたか？']
    },
    weather: {
      rain: ['外は雨ですね、お出かけには傘を忘れずに☔', '雨の日はおうちでコードを書くのにぴったりです～', '雨の音がしますね……温かいお茶はいかがですか？'],
      snow: ['雪です！❄ お出かけは暖かくしてくださいね～', '外が真っ白です、雪だるま作りたいです！'],
      hot: ['今日は暑いです（{t}°C）……お水をたくさん飲んでくださいね！', '{t}°C！エアコンつけてますか？'],
      cold: ['今日は寒いです（{t}°C）……一枚多く着てくださいね！', '{t}°C、手が冷たいです……温かい紅茶はいかがですか？'],
      clear: ['今日はいいお天気です☀ 時間があったらお日さまを浴びてきてください～'],
      thunder: ['雷です！⚡（傘に隠れて）ご主人様、こわくないですよ、わ、わたしもこわくないです！']
    },
    weekend: {
      greet: ['週末ですね～今日もコードを書くんですか？', '週末なのに、ご主人様は働き者ですね！', '週末も会いに来てくれました、えへへ～'],
      work: ['週末もお仕事ですか……お疲れさまです、お供しますね～', '休みの日もがんばってますね、終わったら遊びに行ってください！'],
      care: ['週末はお外を歩いて、お日さまを浴びてくださいね～', '今日はお休みの日です、ちゃんとリラックスしてくださいね～']
    },
    meet: {
      start: ['分身の術！みんな集まって、円卓会議です～（{n} 人）', '円卓会議を始めます！分身 {n} 人、席につきましたか？', 'ひとりでは考えきれないので、わたし {n} 人で考えます！'],
      startOne: ['分身をひとり呼びました～ふたりでミニ会議です！', '分身さん、こちらへどうぞ！一緒に相談しましょう～'],
      join: ['分身がもうひとり来ました、お席へどうぞ～（いま {n} 人）', '会議へようこそ！これで {n} 人です'],
      leave: ['分身ひとり、報告完了です、お疲れさまです～あと {n} 人がんばってます', 'はい、この部分は完了です！あと {n} 人がんばってます', '報告を受け取りました！休んでくださいね～（あと {n} 人）'],
      end: ['解散です！みんなお疲れさまでした～', '分身がみんな戻りました、会議終了です！', '話し合い完了、結論はメモしました📝'],
      tip: '分身 {n} 号：{desc}', noDesc: 'お手伝い中',
      demo: ['調べもの', 'コードを読む', 'テスト実行', 'ドキュメント作成', 'バグ探し', '結果の確認']
    },
    err: {
      one: ['あっ、エラーです……大丈夫、Claude が直してくれます！', 'うーん、今のはうまくいきませんでしたね、もう一度～', 'ちょっとしたトラブルです、心配いりませんよ～'],
      many: ['エラーが続いてます……ご主人様、見ていただけますか？', '詰まっているみたいで、ちょっと心配です……'],
      api: ['サービスにつながらないみたいです……ネットワークを確認してください', 'リクエストでエラーです、少し待ってからもう一度……']
    },
    anniv: {
      head: '🎂 記念日', since: '出会って {n} 日目', inDays: '{name}まであと {n} 日', today: '{name}は今日です！', date: '（{m}月{d}日）',
      none: 'まだ記念日が設定されていません～設定で「Claude娘」を検索してください。',
      names: { met: '出会った記念日・わたしの誕生日', me: 'ご主人様の誕生日', partner: '大切な人の誕生日' },
      metFirst: '今日はわたしの誕生日で、ご主人様と初めて会った日です🎂\nこれからよろしくお願いします、ご主人様♡',
      met: '今日はわたしの {n} 歳の誕生日で、出会って {n} 周年です🎂\nいつも一緒にいてくれてありがとうございます♡',
      me: 'ご主人様、{n} 歳のお誕生日おめでとうございます！🎂\n今日は楽しく過ごしてくださいね～',
      partner: '今日は大切な人の誕生日です🎂\nちゃんと「おめでとう」を伝えてくださいね！',
      days: '今日で出会って {n} 日です🎉\nこれからもよろしくお願いします～',
      soon: { partner: 'あと {n} 日で大切な人の誕生日です、プレゼントの準備はできましたか？', me: 'あと {n} 日でご主人様の誕生日です、楽しみです～', met: 'あと {n} 日で出会った記念日ですよ～' },
      tomorrow: { partner: '明日は大切な人の誕生日です！プレゼントとお祝いの準備はできましたか？', me: '明日はご主人様の誕生日ですね！もう待ちきれません～', met: '明日は出会った記念日で、わたしの誕生日ですよ～' },
      poke: {
        met: ['えへへ、今日はわたしの誕生日です～', 'ご主人様に会えて、本当によかったです♡', '今日のこと、ずっと覚えていますね。'],
        me: ['お誕生日おめでとうございます！🎂', '今日はご主人様が主役です、何でもどうぞ～', 'ケーキ、ひとくち分けてくださいね！'],
        partner: ['大切な人に「おめでとう」は言いましたか？', '今日は早めに切り上げて、一緒に過ごしてあげてください～']
      }
    },
    care: {
      greet: {
        morning: ['おはようございます、ご主人様！今日もがんばりましょう～', 'おはようございます～まずはお水を一杯どうぞ'],
        noon: ['こんにちは～お昼ごはんは食べましたか？'],
        evening: ['こんばんは～今日もお疲れさまです', '夜もお仕事ですか？お供しますね～'],
        night: ['こんな時間までお仕事ですか……お供しますけど、早く寝てくださいね', '夜も更けましたね、夜更かしはほどほどに～']
      },
      sit: ['もう 1 時間も続けてますよ、少し歩いてお水を飲みましょう～', '座りすぎです！ちょっと伸びをしませんか？', '目も休ませてあげてください、遠くを見てみましょう～'],
      lunch: ['お昼の時間です、まずはごはんにしましょう！', 'おなか空いてませんか？お昼ですよ～'],
      dinner: ['晩ごはんの時間です、おなかを空かせたままコードを書かないでくださいね～'],
      friday: ['今日は金曜日！もう少しで週末ですよ～', 'もうすぐ週末ですね、何か予定はありますか？'],
      late: ['もう遅いですよ、早く寝ましょう……', '夜更かしは体に悪いです、続きは明日にしませんか？', 'ご主人様、もうおやすみの時間です～']
    }
  }
};
