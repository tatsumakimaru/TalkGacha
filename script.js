const draw = document.querySelector("#draw");
const reset = document.querySelector("#reset");
const topic = document.querySelector("#topic");
const label = draw.querySelector("span");
const left = document.querySelector("#left");
const total = document.querySelector("#total");
const category = document.querySelector("#category");
const hint = document.querySelector("#hint");
const warning = document.querySelector("#warning");
const key = "talkGacha.history.v2";
const legacyKey = "talkGacha.history.v1";
const historyIds = new Set();
const initial = topic.textContent;

function validMaster() {
  if (typeof topics === "undefined" || typeof categories === "undefined" ||
      !Array.isArray(topics) || !Array.isArray(categories)) return false;
  return categories.length === 10 && topics.length === 300 &&
    new Set(categories.map(c => c?.id)).size === categories.length &&
    categories.every(c => c?.id && c.name &&
      topics.filter(t => t?.categoryId === c.id).length === 30) &&
    topics.every(t => /^T\d{3}$/.test(t?.id) && typeof t.text === "string" && t.text.trim()) &&
    new Set(topics.map(t => t.id)).size === topics.length &&
    new Set(topics.map(t => t.text.trim())).size === topics.length;
}

function save() {
  try {
    localStorage.setItem(key, JSON.stringify({
      version: 2, historyIds: [...historyIds], selectedCategory: category.value
    }));
  } catch {
    warning.textContent = "履歴を保存できません。次回は出題済みのお題が出ることがあります。";
  }
}

function restore() {
  let raw;
  try {
    raw = localStorage.getItem(key);
    if (raw === null) {
      const old = localStorage.getItem(legacyKey);
      if (old === null) return;
      const ids = JSON.parse(old);
      if (!Array.isArray(ids)) throw new Error();
      for (const i of ids) {
        if (Number.isInteger(i) && i >= 0 && i < 50) {
          historyIds.add("T" + String(i + 1).padStart(3, "0"));
        }
      }
      save();
      return;
    }
    const data = JSON.parse(raw);
    if (data.version !== 2 || !Array.isArray(data.historyIds)) throw new Error();
    for (const id of data.historyIds) {
      if (topics.some(t => t.id === id)) historyIds.add(id);
    }
    if (categories.some(c => c.id === data.selectedCategory)) {
      category.value = data.selectedCategory;
    }
  } catch {
    warning.textContent = "履歴を読み込めませんでした。今回は最初から始めます。";
  }
}

function selectedTopics() {
  return topics.filter(t => category.value === "ALL" || t.categoryId === category.value);
}

function render(message = initial) {
  const group = selectedTopics();
  const remaining = group.filter(t => !historyIds.has(t.id)).length;
  left.textContent = remaining;
  total.textContent = group.length;
  topic.textContent = message;
  draw.disabled = remaining === 0;
  label.textContent = remaining ? "ガチャを引く" : "全問終了！";
  hint.textContent = remaining ? "" : historyIds.size === topics.length
    ? "全300問を出題しました。リセットするともう一度遊べます。"
    : "このカテゴリーは全問終了です。他のカテゴリーを選べます。";
  category.disabled = reset.disabled = false;
}

function start() {
  for (const c of categories) category.add(new Option(c.name, c.id));
  category.value = "ALL";
  restore();
  const lastId = [...historyIds].at(-1);
  const last = selectedTopics().find(t => t.id === lastId);
  render(last?.text);

  category.addEventListener("change", () => {
    render();
    save();
  });

  draw.addEventListener("click", () => {
    if (draw.disabled) return;
    const pool = selectedTopics().filter(t => !historyIds.has(t.id));
    if (!pool.length) return render();
    draw.disabled = reset.disabled = category.disabled = true;
    topic.classList.remove("pop");
    document.body.classList.add("rolling");
    topic.textContent = "抽選中…";
    const delay = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 780;
    setTimeout(() => {
      const chosen = pool[Math.floor(Math.random() * pool.length)];
      historyIds.add(chosen.id);
      save();
      document.body.classList.remove("rolling");
      render(chosen.text);
      topic.classList.add("pop");
    }, delay);
  });

  reset.addEventListener("click", () => {
    if (!confirm(`全カテゴリーの出題履歴${historyIds.size}件を削除し、全300問に戻しますか？\nこの操作は取り消せません。`)) return;
    historyIds.clear();
    save();
    render();
  });
}

if (validMaster()) {
  start();
} else {
  topic.textContent = "お題を読み込めません。topics.js の配置と内容をご確認ください。";
  category.disabled = reset.disabled = draw.disabled = true;
}
