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
  category("站外导流词", [
    ["微信",""],["vx",""],["V信",""],["加V",""],["wx",""],["qq",""],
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

  const byWord = new Map(words.map(entry => [entry.word.toLowerCase(), entry]));
  const escape = word => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = [...byWord.keys()].sort((a, b) => b.length - a.length).map(escape).join("|");
  function scan(text) {
    return Array.from(text.matchAll(new RegExp(pattern, "giu")), match => ({
      ...byWord.get(match[0].toLowerCase()), start: match.index, text: match[0]
    }));
  }
  function replace(text) {
    let end = 0;
    let result = "";
    for (const hit of scan(text)) {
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
  return { words, scan, replace, stats };
})();
if (typeof module !== "undefined" && module.exports) module.exports = NoteChecker;
