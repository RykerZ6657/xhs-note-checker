"use strict";
const $ = id => document.getElementById(id);
const draftKey = "xhs-checker.draft.v1";
const categories = [...new Set(NoteChecker.words.map(entry => entry.category))];
const dictionaryKey = "xhs-checker.dictionary.v1";
let customWords = [];
let scan = NoteChecker.scan;
let previous = null;

function draft() {
  return { title: $("title").value, body: $("body").value };
}
function resizeBody() {
  if (!window.matchMedia("(max-width: 720px)").matches) return;
  const body = $("body");
  body.style.removeProperty("--body-height");
  const border = body.offsetHeight - body.clientHeight;
  body.style.setProperty("--body-height", body.scrollHeight + border + "px");
}
window.addEventListener("resize", resizeBody);
function fill(value) {
  $("title").value = value.title;
  $("body").value = value.body;
  resizeBody();
}
function save() {
  try {
    localStorage.setItem(draftKey, JSON.stringify(draft()));
    $("saved").textContent = "草稿已保存到本机";
  } catch {
    $("saved").textContent = "本机存储不可用，请复制留存";
  }
}
const levelNames = { high: "建议修改", low: "留意语境" };
function badge(text, { category, level }) {
  const mark = document.createElement("mark");
  mark.className = category === "自定义" ? "custom-tone" : "tone" + categories.indexOf(category);
  mark.classList.add(level);
  mark.title = levelNames[level] + " · " + category;
  mark.textContent = text;
  return mark;
}
function preview(id, text, hits, placeholder) {
  const area = $(id);
  area.replaceChildren();
  area.classList.toggle("empty", !text);
  let end = 0;
  for (const hit of hits) {
    area.append(text.slice(end, hit.start), badge(hit.text, hit));
    end = hit.start + hit.text.length;
  }
  area.append(text.slice(end) || (!text ? placeholder : ""));
}
function render() {
  const { title, body } = draft();
  const titleHits = scan(title);
  const bodyHits = scan(body);
  const tips = NoteChecker.titleTips(title);
  $("titleTips").replaceChildren(...(tips.length ? tips : ["暂无标题建议"]).map(text => {
    const item = document.createElement("li");
    item.textContent = text;
    return item;
  }));
  const stats = NoteChecker.stats(body);
  for (const [id, count, limit] of [
    ["titleCount", Array.from(title).length, 20], ["bodyCount", stats.characters, 1000]
  ]) {
    $(id).textContent = count + " / " + limit;
    $(id).classList.toggle("over", count > limit);
  }
  for (const id of ["tags", "emoji", "paragraphs"]) $(id).textContent = stats[id];
  preview("previewTitle", title, titleHits, "标题预览");
  preview("previewBody", body, bodyHits, "正文预览");
  const hits = [...titleHits, ...bodyHits];
  const groups = { high: new Map(), low: new Map() };
  const counts = { high: 0, low: 0 };
  for (const hit of hits) {
    counts[hit.level]++;
    const grouped = groups[hit.level];
    const key = JSON.stringify([hit.category, hit.word]);
    if (!grouped.has(key)) grouped.set(key, { ...hit, count: 0 });
    grouped.get(key).count++;
  }
  $("status").textContent = !hits.length ? "未发现常见敏感词" : "建议修改 " + counts.high + " 处 · 留意语境 " + counts.low + " 处";
  $("status").classList.toggle("warn", counts.high > 0);
  $("status").classList.toggle("info", !counts.high && counts.low > 0);
  $("list").replaceChildren();
  if (!hits.length) {
    const empty = document.createElement("span");
    empty.className = "empty";
    empty.textContent = "未发现常见敏感词";
    $("list").append(empty);
  }
  for (const level of ["high", "low"]) {
    if (!counts[level]) continue;
    const heading = document.createElement("h4");
    heading.className = level;
    heading.textContent = levelNames[level] + " · " + counts[level] + " 处";
    $("list").append(heading);
    for (const hit of groups[level].values()) {
      const row = document.createElement("div");
      row.className = "hit";
      const label = document.createElement("span");
      label.textContent = hit.category + " · " + hit.count + " 次";
      row.append(badge(hit.word, hit), label);
      if (hit.suggestion || level === "high") {
        const tip = document.createElement("small");
        tip.textContent = hit.suggestion ? "建议替换为「" + hit.suggestion + "」" : "建议按实际情况手动改写";
        row.append(tip);
      }
      $("list").append(row);
    }
  }
  $("replace").disabled = !hits.some(hit => hit.suggestion);
  $("undo").hidden = !previous;
  $("copy").disabled = $("clear").disabled = !(title || body);
}
function update(message = "") {
  save();
  render();
  $("notice").textContent = message;
}
$("body").addEventListener("input", resizeBody);
for (const id of ["title", "body"]) {
  $(id).addEventListener("input", () => {
    previous = null;
    update();
  });
}
$("replace").onclick = () => {
  previous = draft();
  fill({ title: NoteChecker.replace(previous.title, scan), body: NoteChecker.replace(previous.body, scan) });
  update("已替换，请核对改写后的语意。");
};
$("undo").onclick = () => {
  if (!previous) return;
  fill(previous);
  previous = null;
  update("已撤销本次替换。");
};
$("clear").onclick = () => {
  if (!window.confirm("清空标题、正文和本机草稿？")) return;
  previous = null;
  fill({ title: "", body: "" });
  update("已清空。");
  $("title").focus();
};
$("copy").onclick = async () => {
  const { title, body } = draft();
  const combined = [title, body].filter(Boolean).join("\n\n");
  try {
    await navigator.clipboard.writeText(combined);
  } catch {
    const helper = document.createElement("textarea");
    helper.value = combined;
    helper.style.position = "fixed";
    helper.style.opacity = "0";
    document.body.append(helper);
    helper.select();
    let copied = false;
    try { copied = document.execCommand("copy"); } catch {} finally { helper.remove(); $("copy").focus(); }
    if (!copied) {
      $("notice").textContent = "浏览器未允许复制，请手动选择文字复制。";
      return;
    }
  }
  $("notice").textContent = "已复制标题和正文。";
};
try {
  const saved = JSON.parse(localStorage.getItem(draftKey));
  if (saved && typeof saved.title === "string" && typeof saved.body === "string") {
    fill(saved);
    $("saved").textContent = "已恢复本机草稿";
  }
} catch {
  $("saved").textContent = "未能读取本机草稿";
}
function refreshDictionary() {
  scan = NoteChecker.buildScanner(customWords.map(entry => ({ ...entry, category: "自定义" })));
  $("customList").replaceChildren(...customWords.map(({ word, suggestion }, index) => {
    const item = document.createElement("li");
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "删除";
    remove.setAttribute("aria-label", "删除词条 " + word);
    remove.onclick = () => {
      customWords.splice(index, 1);
      saveDictionary();
    };
    item.append(word + (suggestion ? " → " + suggestion : ""), remove);
    return item;
  }));
  render();
}
function saveDictionary() {
  try {
    localStorage.setItem(dictionaryKey, JSON.stringify(customWords));
    $("wordNotice").textContent = "词库已保存到本机";
  } catch {
    $("wordNotice").textContent = "本机存储不可用，词库更改仅在当前页面生效";
  }
  refreshDictionary();
}
$("wordForm").onsubmit = event => {
  event.preventDefault();
  const word = $("customWord").value.trim();
  if (!word || customWords.some(entry => entry.word.toLowerCase() === word.toLowerCase())) {
    $("wordNotice").textContent = word ? "词库中已有这个词" : "请输入要添加的词";
    $("customWord").focus();
    return;
  }
  customWords.push({ word, suggestion: $("customSuggestion").value.trim() });
  $("wordForm").reset();
  saveDictionary();
  $("customWord").focus();
};
try {
  const stored = JSON.parse(localStorage.getItem(dictionaryKey));
  if (Array.isArray(stored)) customWords = stored.filter(entry =>
    entry && typeof entry.word === "string" && entry.word.trim() && typeof entry.suggestion === "string");
} catch {
  $("wordNotice").textContent = "未能读取本机词库";
}
refreshDictionary();
