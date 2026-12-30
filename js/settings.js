// The visitor's settings, remembered in their browser between visits.

const TABLE_COLORS = {
  "Red and blue": ["#d8423b", "#1c74b8", "#263840"],
  "Green felt": ["#2f8f68", "#1f5f5a", "#173235"],
  "Purple and gold": ["#7a4bb0", "#c08a2c", "#2b2340"],
  Monochrome: ["#6d7b80", "#46555a", "#222c30"],
};

// Reading or writing localStorage can fail, for example in private windows.
// The site still works then, it just forgets.
function loadSaved(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Nothing to do
  }
}

const settings = {
  motion: !matchMedia("(prefers-reduced-motion: reduce)").matches,
  crt: true,
  music: true,
  effects: true,
  table: "Red and blue",
  ...loadSaved("settings", {}),
};

if (!TABLE_COLORS[settings.table]) {
  settings.table = "Red and blue";
}
