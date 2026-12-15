const PROFILE_KEY = "eatrix-profile-v1";
const form = document.querySelector("#profile-form");

const ARRAY_FIELDS = ["allergies", "diets", "goals", "conditions"];
const TEXT_FIELDS = ["otherAllergies", "notes"];

function setStatus(message, isError = false) {
  const status = document.querySelector("#save-status");
  status.textContent = message;
  status.setAttribute("role", "status");
  status.style.color = isError ? "#99564a" : "";
}

function loadProfile() {
  let profile = {};

  try {
    const saved = JSON.parse(localStorage.getItem(PROFILE_KEY) || "{}");
    if (saved && typeof saved === "object" && !Array.isArray(saved)) {
      profile = saved;
    }
  } catch {
    try {
      localStorage.removeItem(PROFILE_KEY);
    } catch {
      // Хранилище может быть отключено браузером.
    }
  }

  for (const name of ARRAY_FIELDS) {
    const values = Array.isArray(profile[name]) ? profile[name] : [];

    form.querySelectorAll(`[name="${name}"]`).forEach(input => {
      input.checked = values.includes(input.value);
    });
  }

  for (const name of TEXT_FIELDS) {
    const field = form.elements.namedItem(name);
    if (field && typeof profile[name] === "string") {
      field.value = profile[name].slice(0, name === "notes" ? 500 : 300);
    }
  }
}

form.addEventListener("submit", event => {
  event.preventDefault();

  const profile = {};

  for (const name of ARRAY_FIELDS) {
    profile[name] = [...form.querySelectorAll(`[name="${name}"]:checked`)]
      .map(input => input.value)
      .slice(0, 12);
  }

  profile.otherAllergies =
    form.elements.namedItem("otherAllergies").value.trim().slice(0, 300);
  profile.notes =
    form.elements.namedItem("notes").value.trim().slice(0, 500);

  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    setStatus("Профиль сохранён в этом браузере.");
  } catch {
    setStatus(
      "Не удалось сохранить профиль. Проверьте настройки хранения браузера.",
      true
    );
  }
});

document.querySelector("#clear-profile").addEventListener("click", () => {
  if (!confirm("Удалить сохранённые настройки профиля?")) return;

  try {
    localStorage.removeItem(PROFILE_KEY);
    form.reset();
    setStatus("Настройки сброшены.");
  } catch {
    setStatus("Не удалось сбросить настройки.", true);
  }
});

window.addEventListener("storage", event => {
  if (event.key === PROFILE_KEY) loadProfile();
});

loadProfile();