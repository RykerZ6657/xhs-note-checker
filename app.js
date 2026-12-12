"use strict";
const $ = id => document.getElementById(id);
const draftKey = "xhs-checker.draft.v1";
const categories = [...new Set(NoteChecker.words.map(entry => entry.category))];
let previous = null;

function draft() {
  return { title: $("title").value, body: $("body").value };
}
function fill(value) {
  $("title").value = value.title;
  $("body").value = value.body;
}
function save() {
  try {
    localStorage.setItem(draftKey, JSON.stringify(draft()));
    $("saved").textContent = "草稿已保存到本机";
  } catch {
    $("saved").textContent = "本机存储不可用，请复制留存";
  }
}
function badge(text, category) {
  const mark = document.createElement("mark");
  mark.className = "tone" + categories.indexOf(category);
  mark.title = category;
  mark.textContent = text;
  return mark;
}
function preview(id, text, hits, placeholder) {
  const area = $(id);
  area.replaceChildren();
  area.classList.toggle("empty", !text);
  let end = 0;
  for (const hit of hits) {
    area.append(text.slice(end, hit.start), badge(hit.text, hit.category));
    end = hit.start + hit.text.length;
  }
  area.append(text.slice(end) || (!text ? placeholder : ""));
}
function render() {
  const { title, body } = draft();
  const titleHits = NoteChecker.scan(title);
  const bodyHits = NoteChecker.scan(body);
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
  const grouped = new Map();
  for (const hit of hits) {
    if (!grouped.has(hit.word)) grouped.set(hit.word, { ...hit, count: 0 });
    grouped.get(hit.word).count++;
  }
  $("status").textContent = hits.length ? "发现 " + grouped.size + " 个敏感词，共 " + hits.length + " 处" : "未发现常见敏感词";
  $("status").classList.toggle("warn", hits.length > 0);
  $("list").replaceChildren();
  if (!hits.length) {
    const empty = document.createElement("span");
    empty.className = "empty";
    empty.textContent = "暂无命中记录";
    $("list").append(empty);
  }
  for (const hit of grouped.values()) {
    const row = document.createElement("div");
    row.className = "hit";
    const label = document.createElement("span");
    label.textContent = hit.category + " · " + hit.count + " 次";
    const tip = document.createElement("small");
    tip.textContent = hit.suggestion ? "建议替换为「" + hit.suggestion + "」" : "建议按实际情况手动改写";
    row.append(badge(hit.word, hit.category), label, tip);
    $("list").append(row);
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
for (const id of ["title", "body"]) {
  $(id).addEventListener("input", () => {
    previous = null;
    update();
  });
}
$("replace").onclick = () => {
  previous = draft();
  fill({ title: NoteChecker.replace(previous.title), body: NoteChecker.replace(previous.body) });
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
render();
