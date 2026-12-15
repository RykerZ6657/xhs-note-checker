"use strict";
const NoteChecker = (() => {
  const words = [];
  function category(name, entries) {
    for (const [word, suggestion = "", level = "high"] of entries) {
      words.push({ word, category: name, suggestion, level });
    }
  }
  const scopes = ["全网","全国","全省","全市","国内","全球","行业","业内"];
  const guarantees = ["百分百","百分之百","100%","100％"];
  category("广告法极限词", [
    ["最好"],["最便宜","比较便宜"],["最强"],["最佳","","low"],
    ["最快"],["最高","","low"],["最低","","low"],["最优"],["最贵","比较贵"],
    ["最安全","比较安全"],["最有效","比较有效"],["最划算","比较划算"],
    ...scopes.flatMap(scope => ["第一","首家","独一份"].map(rank => [scope + rank])),
    ["第一品牌"],["销量第一"],["排名第一"],["第一名","","low"],
    ["顶级","","low"],["国家级"],["世界级","","low"],["国家免检"],["绝对","真的","low"],["全网最低"],
    ["秒杀一切"],["秒杀全场"],["秒杀同行"],["纯天然","","low"],["无添加","","low"],
    ["极致","","low"],["史上","","low"],["首选","","low"],["独家","","low"],
    ["万能","","low"],["100%","","low"],["100％","","low"]
  ]);
  const platforms = ["抖音","快手","闲鱼","淘宝","拼多多","tb","pdd"];
  const addPrefixes = ["加","+","＋","➕"];
  const groupPrefixes = [...addPrefixes,"进"];
  const contactAliases = [
    "薇信","威信","徽信","V❤","V信","vx","威❤","薇❤","微❤","wei信","WeChat","wx","V我",
    "微信号","薇信号","加我微信","加我薇信",
    ...addPrefixes.flatMap(prefix =>
      ["V","vx","微","薇","微信","薇信","微信号","薇信号","V❤","微❤","薇❤"].map(word => prefix + word))
  ];
  category("站外导流词", [
    ...[...platforms,"微信","链接","二维码","手机号","私信我","链接在","qq","小黄车"].map(word => [word,"","low"]),
    ...platforms.flatMap(word => [[word + "搜"],[word + "搜索"],[word + "同名"]]),
    ...contactAliases.map(word => [word]),
    ...["vx","wx"].flatMap(prefix => [[prefix + "账号"],[prefix + "+账号"]]),
    ["扣扣"],["Q号"],["企鹅号"],["淘口令"],["店铺名搜"],["某宝"],["某音"],["某鱼"],
    ...groupPrefixes.flatMap(prefix => [[prefix + "群"],[prefix + "裙"]]),
    ...addPrefixes.map(prefix => [prefix + "QQ"]),
    ["滴滴我"],["私我"],["点我头像"],["点击我的头像"],
    ...["私信","私信我"].flatMap(prefix => ["领取","领资料","领福利","下单"].map(action => [prefix + action])),
    ...["扫二维码加","扫码加"].flatMap(prefix => ["","微信","薇信","V","群"].map(s => [prefix + s])),
    ...["主页","煮页"].flatMap(page => [
      [page + "链接"],[page + "有联系方式"],["看我" + page],["看" + page + "简介"],["看我" + page + "简介"],
      ...["微","薇","微信","薇信","V"].map(alias => [page + "有" + alias])
    ]),
    ["看煮页"],["戳左下角"],["评论区见链接"],
    ...["橱窗","小黄车"].flatMap(place => [[place + "下单"],[place + "购买"]])
  ]);
  category("医疗/功效夸大", [
    ["治疗","","low"],["根治"],["祛斑"],["药到病除"],["减肥神器"],
    ["立竿见影"],["无副作用"],["包治百病"],["包治"],["永久脱毛"],
    ["一用就好"],["药效神奇"],["永久美白"],["不反弹"],["永不反弹"],
    ...["近视","失眠","脱发","痘痘"].map(symptom => ["告别" + symptom]),
    ...guarantees.map(rate => [rate + "有效"])
  ]);
  category("诱导互动", [
    ["点赞抽奖"],["关注抽奖"],["转发抽奖"],
    ["评论区扣1"],["互粉"],["求关注"],["求点赞"],
    ["回关"],["互关"],["互赞"],["点赞领福利"],["关注领福利"]
  ]);
  category("虚假承诺/金钱", [
    ["稳赚不赔"],["稳赚"],["躺赚"],["零风险"],
    ["保本"],["保证收益"],["轻松暴富"],["一夜暴富"],["无风险"],["包过"],
    ...["无效","没效果","不见效"].flatMap(condition => [[condition + "退款"],[condition + "全额退款"]]),
    ...["保证","确保"].flatMap(promise => [[promise + "过审"],[promise + "通过审核"]]),
    ...guarantees.map(rate => [rate + "正品"])
  ]);

  const escape = word => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const gap = "[^\\S\\r\\n\\u2028\\u2029]*";
  const separators = "[\\t \\u3000.．·*＊|｜_\\-]*";
  // 词库用 ❤ 表示各色爱心。匹配原文，只有查词时才归一化，保留表情和账号的原始位置。
  const heart = /(?:❤\uFE0F?\u200D[🔥🩹]|[❤♥♡❣❥💌💓💔💕💖💗💘💙💚💛💜💝💞💟🖤🤍🤎🧡🩷🩵🩶]\uFE0F?)/gu;
  const flexible = word => Array.from(word, ch =>
    ch === "❤" ? heart.source : escape(ch) + (ch === "➕" ? "\\uFE0F?" : "")
  ).join(separators);
  // 只排除紧跟词条的正常语境。例外不消耗后文，后面的命中仍能被检查。
  const measurement = /(?:(?:气温|温度|室温|水温|体温|温|气压|海拔|时速|限速|风速|身高|深度|高度|长度)(?:为|是|达|约|可达|达到)?[ \t]*[:：]?[ \t]*(?:零下|[+−-])?[ \t]*[0-9零一二三四五六七八九十百两]|(?:零下|[+−-])?\d+(?:\.\d+)?[ \t]*(?:度|℃|°[CF]?|米|公里|千米))/;
  const composition = /(?:纯|精梳|有机|天然|全)?(?:棉|羊绒|羊毛|亚麻|真丝|桑蚕丝|蚕丝|聚酯纤维|涤纶|锦纶|氨纶|粘胶纤维|纤维素纤维)/;
  const normalSuffixes = new Map([
    ...scopes.map(scope => [scope + "第一", /次|届|批|场|站|天|步|季度/]),
    ["最好", /(?:吃|喝|看|听|闻|玩|笑|逛|穿|睡|拍|不要|别|先|再|能|要|是|早点|早些|提前|尽快|及时|记得|避免|选择|准备|带|把|让|去|来|用完|在|等|多|少|做|买|试试|搭配|保存|放在|咨询|检查|注意)/],
    ["最高", measurement], ["最低", measurement],
    ["绝对", /(?:值(?!得|钱)|零度)/],
    ["第一名", /字/], ["顶级", /域名/], ["首选", /项/],
    ["100%", composition], ["100％", composition],
    ["企鹅号", /子/], ["某宝", /贝/], ["保本", /微利|基金/],
    ["求关注", /(?:孩子|儿童|青少年|老人|老年人|学生|未成年人|心理|身心|健康|安全|教育|环保|环境|公益|动物保护|校园)/],
    ["万能", /青年旅店/],
    ["快手", ["快脚","菜"]],
    ["微信", ["支付","红包","小程序支付","扫码支付","付款","收款","读书","头像","表情","昵称","壁纸","聊天记录"]],
    ["包过", /期|敏|年/], ["互关", /心|爱|照/], ["qq", /弹/],
    ["看我主页", /面/], ["看我煮页", /面/], ["看煮页", /面/]
  ]);
  for (const prefix of groupPrefixes) {
    normalSuffixes.set(prefix + "群", /体|众|岛|山|落|像/);
    normalSuffixes.set(prefix + "裙", /子|摆|边|带|撑|腰|长|裤|装/);
  }
  for (const prefix of [...addPrefixes,"主页有","煮页有"]) {
    normalSuffixes.set(prefix + "V", /领(?!取|福利|资料|券|红包)/);
    normalSuffixes.set(prefix + "微", /糖|辣|甜|酸|咸|苦|笑|量|小|波|风|光|信/);
    normalSuffixes.set(prefix + "薇", /薇|信/);
  }

  function wordPattern(word, referral = false, beforeAccount = false) {
    const left = /^[a-z]/i.test(word) ? "(?<![a-z0-9])" : "";
    const right = !beforeAccount && /[a-z]$/i.test(word) ? "(?![a-z0-9])" : "";
    return left + (referral ? flexible(word) : escape(word)) + right;
  }
  const referralCategory = "站外导流词";
  const keyOf = text => text.replace(heart, "❤").replace(/[\t \u3000.．·*＊|｜_\-\uFE0F]/g, "").toLowerCase();
  const referrals = new Map(words.filter(entry => entry.category === referralCategory)
    .map(entry => [keyOf(entry.word), entry]));
  const literal = new RegExp(words.slice().sort((a, b) => b.word.length - a.word.length).map(entry => {
    const referral = entry.category === referralCategory;
    const suffix = normalSuffixes.get(entry.word);
    const alternatives = Array.isArray(suffix) ? suffix.map(flexible).join("|") : suffix && suffix.source;
    const exclusion = alternatives ? "(?!" + gap + "(?:" + alternatives + "))" : "";
    return wordPattern(entry.word, referral) + exclusion;
  }).join("|"), "giu");
  const byWord = new Map(words.map(entry => [entry.word.toLowerCase(), entry]));

  // 账号紧贴英文前缀时也要识别。前缀和账号分别保留原文坐标。
  const accountPrefix = ["微信","qq", ...contactAliases].sort((a, b) => b.length - a.length)
    .map(word => wordPattern(word, true, true)).join("|");
  const account = new RegExp("(?<![a-z])(" + accountPrefix + ")" +
    gap + "(?:[:：+＋]" + gap + ")?([a-z0-9][a-z0-9_-]{4,})(?![a-z0-9_-])", "giu");

  const number = "(?:[0-9０-９]+(?:[.．][0-9０-９]+)?|[零〇一二两三四五六七八九十百千]+(?:点[零〇一二三四五六七八九]+)?)";
  const phrase = (...parts) => new RegExp(parts.join(gap), "gi");
  const duration = "(?:" + number + "|半|(?<![a-z])N)" + gap +
    "(?:天|日|周|年|(?:个(?:" + gap + "半)?" + gap + ")?(?:月|星期|礼拜))内?";
  // 金额可省略单位，限制末尾，避免把人数、日期等截成金额。
  const income = "[日周月年](?:入|赚)";
  const threshold = "(?:超过|过|破)" + gap;
  const money = number + "(?:" + gap + "(?:万" + number + "|[wk万千百]))?";
  const amount = "(?:" + threshold + "[万千]|(?:" + threshold + ")?" + money + ")" +
    "(?![a-z0-9０-９零〇一二两三四五六七八九十百千万]|[.．][0-9０-９])" +
    "(?!" + gap + "(?:人(?!民币)|件|个|次|天|号|日(?!入|赚)|斤|公斤|名|勺|杯|瓶|袋))" +
    "(?:" + gap + "元)?(?:" + gap + "[+＋])?";
  const formats = [
    [/(?<!\d)1\d{10}(?!\d)/g, referralCategory, "手机号"],
    [/(?<![a-z0-9])no[.．]?[ \t]*1(?![a-z0-9]|[ \t]*(?:号)?航站楼)/gi, "广告法极限词", "NO.1"],
    [phrase(duration, "(?:瘦|减重?)(?:了|掉)?", number, "(?:斤|公斤|kg(?![a-z]))"), "医疗/功效夸大"],
    [phrase(duration, "(?:就能|就|可)?见效"), "医疗/功效夸大"],
    [phrase(income, amount), "虚假承诺/金钱"],
    [phrase(income, "N", "[wk万千元]"), "虚假承诺/金钱", "", "low"]
  ];

  function buildScanner(custom = []) {
    const personal = new Map();
    for (const entry of custom) {
      if (entry.word) personal.set(entry.word.toLowerCase(), {
        category: "自定义", suggestion: "", ...entry, level: "high"
      });
    }
    const customPattern = personal.size ? new RegExp([...personal.keys()]
      .sort((a, b) => b.length - a.length).map(word => wordPattern(word)).join("|"), "gi") : null;

    return text => {
      const candidates = [];
      // 相同区间按添加顺序保留，依次为自定义词、格式、账号和普通词条。
      if (customPattern) {
        for (const m of text.matchAll(customPattern)) {
          candidates.push({ ...personal.get(m[0].toLowerCase()), start: m.index, text: m[0] });
        }
      }
      for (const [pattern, category, word, level = "high"] of formats) {
        for (const m of text.matchAll(pattern)) {
          candidates.push({ word: word || m[0], category, suggestion: "", level,
            start: m.index, text: m[0] });
        }
      }
      for (const m of text.matchAll(account)) {
        candidates.push({ ...referrals.get(keyOf(m[1])), level: "high", start: m.index, text: m[1] });
        candidates.push({ word: "账号格式", category: referralCategory, suggestion: "", level: "high",
          text: m[2], start: m.index + m[0].length - m[2].length });
      }
      for (const m of text.matchAll(literal)) {
        const entry = byWord.get(m[0].toLowerCase()) || referrals.get(keyOf(m[0]));
        candidates.push({ ...entry, start: m.index, text: m[0] });
      }
      candidates.sort((a, b) => a.start - b.start || b.text.length - a.text.length);
      let end = 0;
      return candidates.filter(hit => {
        if (hit.start < end) return false;
        end = hit.start + hit.text.length;
        return true;
      });
    };
  }
  const scan = buildScanner();
  function replace(text, scanner = scan) {
    let end = 0;
    let result = "";
    for (const hit of scanner(text)) {
      result += text.slice(end, hit.start) + (hit.suggestion || hit.text);
      end = hit.start + hit.text.length;
    }
    return result + text.slice(end);
  }
  const emoji = /(?:[0-9#*]\uFE0F?\u20E3|\p{Regional_Indicator}{2}|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier}|[\u{E0020}-\u{E007F}])*(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})*)*)/gu;
  function stats(text) {
    return {
      characters: Array.from(text).length,
      tags: Array.from(text.matchAll(/#[\p{L}\p{N}_]+/gu)).length,
      emoji: Array.from(text.matchAll(emoji)).length,
      paragraphs: text.split(/\r\n?|\n/).filter(line => line.trim()).length
    };
  }
  function titleTips(title) {
    if (!title.trim()) return ["请填写标题"];
    const tips = [];
    if (Array.from(title).length > 20) tips.push("标题超过 20 字，建议精简");
    if (!/[\p{P}\p{S}\u20E3]/u.test(title)) tips.push("可以加 1 个表情增加吸引力");
    if ((title.match(/[!！]/g) || []).length > 3) tips.push("感叹号过多");
    return tips;
  }
  return { words, scan, buildScanner, replace, stats, titleTips };
})();
if (typeof module !== "undefined" && module.exports) module.exports = NoteChecker;
