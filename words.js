"use strict";
const NoteChecker = (() => {
  const words = [];
  function category(name, entries) {
    for (const [word, suggestion] of entries) words.push({ word, category: name, suggestion });
  }
  category("广告法极限词", [
    ["最好",""],["最便宜","比较便宜"],["最强",""],["最佳",""],
    ["最快",""],["最高",""],["最低",""],["最优",""],["最贵","比较贵"],
    ["最安全","比较安全"],["最有效","比较有效"],["最划算","比较划算"],
    ["第一品牌",""],["全网第一",""],["销量第一",""],["排名第一",""],["第一名",""],["顶级",""],["极致",""],["国家级",""],
    ["绝对","真的"],["100%",""],["全网最低",""],["史上",""],
    ["首选",""],["独家",""],["万能",""]
  ]);
  const contactAliases = ["微信", "薇信", "威信", "徽信", "V❤", "V信", "vx", "威❤", "➕V", "+V", "加V", "wei信", "WeChat", "wx"];
  category("站外导流词", [
    ...contactAliases.map(word => [word, ""]), ["qq",""], ["扣扣",""], ["Q号",""], ["企鹅号",""],
    ...["抖音","快手","闲鱼","淘口令","店铺名搜","某宝","某音","tb","pdd"].map(word => [word, ""]),
    ["淘宝",""],["拼多多",""],["私信我",""],["链接在",""],
    ["链接",""],["二维码",""],["手机号",""]
  ]);
  category("医疗/功效夸大", [
    ["治疗",""],["根治",""],["祛斑",""],["药到病除",""],["减肥神器",""],
    ["立竿见影",""],["无副作用",""],["包治百病",""],["包治",""],["永久脱毛",""],
    ["一用就好",""],["药效神奇",""]
  ]);
  category("诱导互动", [
    ["点赞抽奖",""],["关注抽奖",""],["转发抽奖",""],
    ["评论区扣1",""],["互粉",""],["求关注",""],["求点赞",""],
    ["回关",""],["互赞",""],["点赞领福利",""],["关注领福利",""]
  ]);
  category("虚假承诺/金钱", [
    ["稳赚不赔",""],["稳赚",""],["躺赚",""],["日入过万",""],["零风险",""],
    ["保本",""],["保证收益",""],["轻松暴富",""],["一夜暴富",""],["月入十万",""],["无风险",""]
  ]);

  const escape = word => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const gap = "[^\\S\\r\\n\\u2028\\u2029]*";
  const separators = "[\\t \\u3000.．·*＊|｜_\\-]*";
  const flexible = word => Array.from(word, ch => escape(ch) + (/[❤➕]/u.test(ch) ? "\\uFE0F?" : "")).join(separators);
  function wordPattern(word, allowSeparators) {
    const left = /^[a-z]/i.test(word) ? "(?<![a-z0-9])" : "";
    const right = /[a-z]$/i.test(word) ? "(?![a-z0-9])" : "";
    return left + (allowSeparators ? flexible(word) : escape(word)) + right;
  }
  const normalSuffixes = new Map([
    ["快手", ["快脚", "菜"]],
    ["微信", ["支付", "红包", "小程序支付", "扫码支付", "付款", "收款"]]
  ]);
  function referralPattern(word) {
    const suffixes = normalSuffixes.get(word);
    const exclusion = suffixes ? "(?!" + gap + "(?:" + suffixes.map(flexible).join("|") + "))" : "";
    return wordPattern(word, true) + exclusion;
  }
  const accountPrefix = contactAliases.map(referralPattern).join("|");
  const account = new RegExp("(?<![a-z])(?:" + accountPrefix + ")" +
    gap + "[:：]?" + gap + "([a-z0-9]{5,})", "gi");

  const referrals = new Map(words.filter(entry => entry.category === "站外导流词")
    .map(entry => [entry.word.toLowerCase(), entry]));
  function buildScanner(custom = []) {
    const entries = new Map();
    for (const entry of [...words, ...custom]) {
      if (entry.word) entries.set(entry.word.toLowerCase(), entry);
    }
    const patterns = [...entries.values()].sort((a, b) => b.word.length - a.word.length).map(entry => {
      return referrals.has(entry.word.toLowerCase()) ? referralPattern(entry.word) : wordPattern(entry.word, false);
    });
    const literal = new RegExp(patterns.join("|"), "gi");
    return text => {
      const candidates = [];
      for (const m of text.matchAll(literal)) {
        const raw = m[0].toLowerCase();
        const entry = entries.get(raw) || referrals.get(raw.replace(/[\t \u3000.．·*＊|｜_\-\uFE0F]/g, ""));
        candidates.push({ ...entry, start: m.index, text: m[0] });
      }
      for (const m of text.matchAll(account)) {
        candidates.push({ word: "账号格式", category: "站外导流词", suggestion: "",
          text: m[1], start: m.index + m[0].length - m[1].length });
      }
      for (const m of text.matchAll(/(?<!\d)1\d{10}(?!\d)/g)) {
        candidates.push({ word: "手机号", category: "站外导流词", suggestion: "", text: m[0], start: m.index });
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
