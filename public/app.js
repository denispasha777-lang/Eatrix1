const PROFILE_KEY = "eatrix-profile-v1";
const HISTORY_KEY = "eatrix-history-v1";
const MAX_FILE_SIZE = 7 * 1024 * 1024;

const chatPage = document.querySelector("#chat-page");
const historyPage = document.querySelector("#history-page");
const messages = document.querySelector("#messages");
const questionInput = document.querySelector("#question");
const imageInput = document.querySelector("#image-input");
const previewBox = document.querySelector("#upload-preview");
const previewImage = document.querySelector("#preview-image");
const sendButton = document.querySelector("#send-button");
const chatForm = document.querySelector("#chat-form");

let selectedFile = null;
let previewUrl = null;

function readProfile() {
  try {
    const value = JSON.parse(localStorage.getItem(PROFILE_KEY) || "{}");
    return value && typeof value === "object" && !Array.isArray(value)
      ? value
      : {};
  } catch {
    return {};
  }
}

function updateProfileChip() {
  const profile = readProfile();
  const configured = Object.values(profile).some(value =>
    Array.isArray(value) ? value.length > 0 : Boolean(value)
  );

  document.querySelector("#profile-chip-text").textContent =
    configured ? "Профиль настроен" : "Настроить профиль";
}

function getHistory() {
  try {
    const value = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    return Array.isArray(value)
      ? value.filter(item => item && typeof item === "object")
      : [];
  } catch {
    return [];
  }
}

function saveHistory(entry) {
  try {
    const history = getHistory();
    history.unshift({
      question: String(entry.question || "").slice(0, 1200),
      answer: String(entry.answer || "").slice(0, 5000),
      verdict: String(entry.verdict || ""),
      createdAt: new Date().toISOString()
    });

    localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 100)));
    return true;
  } catch {
    return false;
  }
}

function renderHistory() {
  const list = document.querySelector("#history-list");
  list.replaceChildren();

  const history = getHistory();

  if (!history.length) {
    const empty = document.createElement("div");
    empty.className = "history-empty";
    empty.textContent =
      "Здесь появятся ваши разборы. История хранится в этом браузере; фотографии не сохраняются.";
    list.appendChild(empty);
    return;
  }

  for (const item of history) {
    const card = document.createElement("article");
    card.className = "history-item";

    const top = document.createElement("div");
    top.className = "history-item-top";

    const date = document.createElement("span");
    const parsedDate = new Date(item.createdAt);
    date.textContent = Number.isNaN(parsedDate.getTime())
      ? "Дата неизвестна"
      : parsedDate.toLocaleString("ru-RU");

    const verdict = document.createElement("span");
    verdict.textContent = item.verdict
      ? `Отметка: ${item.verdict}`
      : "Разбор продукта";

    top.append(date, verdict);

    const question = document.createElement("p");
    question.textContent = `Ваш вопрос: ${item.question || "Оценить состав по фото"}`;

    const answer = document.createElement("p");
    answer.textContent = item.answer || "Ответ не сохранён.";

    card.append(top, question, answer);
    list.appendChild(card);
  }
}

function showPage() {
  const page = location.hash.slice(1);
  const isHistory = page === "history";

  chatPage.classList.toggle("active", !isHistory);
  historyPage.classList.toggle("active", isHistory);

  document.querySelectorAll(".nav-link[data-page]").forEach(link => {
    link.classList.toggle(
      "active",
      link.dataset.page === (isHistory ? "history" : "chat")
    );
  });

  document.querySelector("#page-title").textContent =
    isHistory ? "История запросов" : "Разбор продукта";

  document.querySelector("#top-eyebrow").textContent =
    isHistory ? "ВАШИ ПРЕДЫДУЩИЕ ПРОВЕРКИ" : "ПОМОЩНИК ПО СОСТАВУ";

  if (isHistory) renderHistory();
  updateProfileChip();
}

function addMessage(role, text, imageUrl = null, verdict = null) {
  const article = document.createElement("article");
  article.className =
    `message ${role === "user" ? "user-message" : "assistant-message"}`;

  if (role === "assistant") {
    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.textContent = "✳";
    article.appendChild(avatar);
  }

  const bubble = document.createElement("div");
  bubble.className = "bubble";

  if (imageUrl) {
    const img = document.createElement("img");
    img.className = "user-photo";
    img.src = imageUrl;
    img.alt = "Отправленное фото этикетки";
    bubble.appendChild(img);
  }

  if (verdict) {
    const label = document.createElement("span");
    label.className = `verdict-label ${verdict.toLowerCase()}`;
    label.textContent = verdict === "RED"
      ? "ВОЗМОЖНОЕ СОВПАДЕНИЕ · ПРОВЕРЬТЕ"
      : verdict === "YELLOW"
        ? "НУЖНО ПЕРЕПРОВЕРИТЬ"
        : "ЯВНЫХ СОВПАДЕНИЙ НЕ ЗАМЕЧЕНО";
    bubble.appendChild(label);
  }

  const paragraph = document.createElement("p");
  paragraph.textContent = text;
  bubble.appendChild(paragraph);

  article.appendChild(bubble);
  messages.appendChild(article);
  messages.scrollTop = messages.scrollHeight;

  return article;
}

function showTyping() {
  removeTyping();

  const article = document.createElement("article");
  article.className = "message assistant-message";
  article.id = "typing-indicator";

  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.textContent = "✳";

  const bubble = document.createElement("div");
  bubble.className = "bubble";

  const typing = document.createElement("span");
  typing.className = "typing";
  typing.setAttribute("aria-label", "Eatrix готовит ответ");

  for (let i = 0; i < 3; i += 1) {
    typing.appendChild(document.createElement("i"));
  }

  bubble.appendChild(typing);
  article.append(avatar, bubble);
  messages.appendChild(article);
  messages.scrollTop = messages.scrollHeight;
}

function removeTyping() {
  document.querySelector("#typing-indicator")?.remove();
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Не удалось прочитать изображение."));
    reader.readAsDataURL(file);
  });
}

function clearImage() {
  selectedFile = null;
  imageInput.value = "";

  if (previewUrl) {
    URL.revokeObjectURL(previewUrl);
    previewUrl = null;
  }

  previewImage.removeAttribute("src");
  previewBox.hidden = true;
}

document.querySelector("#attach-button").addEventListener("click", () => {
  imageInput.click();
});

imageInput.addEventListener("change", () => {
  const file = imageInput.files?.[0];
  if (!file) return;

  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    alert("Выберите фото в формате JPEG, PNG или WebP.");
    imageInput.value = "";
    return;
  }

  if (file.size > MAX_FILE_SIZE) {
    alert("Размер фото должен быть не больше 7 МБ.");
    imageInput.value = "";
    return;
  }

  if (previewUrl) URL.revokeObjectURL(previewUrl);

  selectedFile = file;
  previewUrl = URL.createObjectURL(file);
  previewImage.src = previewUrl;
  document.querySelector("#file-name").textContent = file.name;
  previewBox.hidden = false;
});

document.querySelector("#remove-image").addEventListener("click", clearImage);

questionInput.addEventListener("input", () => {
  questionInput.style.height = "auto";
  questionInput.style.height =
    `${Math.min(questionInput.scrollHeight, 110)}px`;
});

chatForm.addEventListener("submit", async event => {
  event.preventDefault();

  if (!selectedFile) {
    questionInput.placeholder = "Сначала добавьте фото этикетки";
    imageInput.focus();
    return;
  }

  const question =
    questionInput.value.trim() || "Оцени состав продукта по фото.";
  const file = selectedFile;
  let userMessage = null;

  sendButton.disabled = true;

  try {
    const image = await fileToDataUrl(file);

    userMessage = addMessage("user", question, image);
    showTyping();

    const response = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        image,
        profile: readProfile(),
        question
      })
    });

    const data = await response.json().catch(() => ({}));
    removeTyping();

    if (!response.ok) {
      throw new Error(data.error || "Не удалось выполнить анализ.");
    }

    if (typeof data.answer !== "string" || !data.answer.trim()) {
      throw new Error("Сервис вернул пустой ответ.");
    }

    const match = data.answer.match(/VERDICT:\s*(GREEN|YELLOW|RED)/i);
    const verdict = match ? match[1].toUpperCase() : null;
    const answer = data.answer
      .replace(/^\s*VERDICT:\s*(GREEN|YELLOW|RED)\s*/i, "")
      .trim();

    addMessage("assistant", answer || data.answer, null, verdict);

    if (!saveHistory({
      question,
      answer: answer || data.answer,
      verdict: verdict || "без цветовой отметки"
    })) {
      addMessage(
        "assistant",
        "Ответ получен, но браузер не смог сохранить его в историю."
      );
    }

    questionInput.value = "";
    questionInput.style.height = "34px";
    clearImage();
  } catch (error) {
    removeTyping();
    userMessage?.remove();

    addMessage(
      "assistant",
      `Не удалось получить анализ: ${error.message || "проверьте соединение и попробуйте ещё раз."}`
    );
    // Вопрос и выбранное фото остаются в форме для повторной отправки.
  } finally {
    sendButton.disabled = false;
    questionInput.focus();
  }
});

document.querySelector("#clear-chat").addEventListener("click", () => {
  messages.replaceChildren();

  const article = document.createElement("article");
  article.className = "message assistant-message";

  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.textContent = "✳";

  const bubble = document.createElement("div");
  bubble.className = "bubble";

  const text = document.createElement("p");
  text.textContent =
    "Чат очищен. Пришлите фото состава, и я помогу разобрать этикетку.";

  const hint = document.createElement("p");
  hint.className = "bubble-hint";
  hint.textContent = "Снимите список ингредиентов целиком, без бликов и размытия.";

  bubble.append(text, hint);
  article.append(avatar, bubble);
  messages.appendChild(article);
});

document.querySelector("#clear-history").addEventListener("click", () => {
  if (!confirm("Удалить историю запросов из этого браузера?")) return;

  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    alert("Браузер не разрешил удалить историю.");
  }

  renderHistory();
});

window.addEventListener("hashchange", showPage);
window.addEventListener("storage", event => {
  if (event.key === PROFILE_KEY) updateProfileChip();
});

updateProfileChip();
showPage();