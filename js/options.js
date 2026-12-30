// The Options page and the speaker button.

const OPTION_BUTTONS = [
  { setting: "music", label: "Music", color: "orange" },
  { setting: "effects", label: "Sound effects", color: "orange" },
  { setting: "motion", label: "Motion", color: "blue" },
  { setting: "crt", label: "CRT screen", color: "green" },
  { setting: "table", label: "Table", color: "red" },
];

const optionList = document.getElementById("option-list");
const muteButton = document.getElementById("mute-button");

function renderOptions() {
  const buttons = renderList(
    OPTION_BUTTONS,
    ({ setting, label, color }) =>
      `<button class="button ${color}" data-setting="${setting}"><span>${label}</span><span></span></button>`,
  );
  const musicLinks = CONTENT.listen.length
    ? `${linkRow(CONTENT.listen, "grey")}<p>These open on Spotify and YouTube, and pause the site's own music.</p>`
    : "";
  const resetButton = `<button id="reset-secrets" class="button grey"><span>Reset secret cards</span><span></span></button>`;
  optionList.innerHTML = buttons + resetButton + musicLinks;
  updateResetButton();
}

// The reset button asks once more before it clears anything.
function updateResetButton(isAsking = false) {
  const button = document.getElementById("reset-secrets");
  button.classList.toggle("asking", isAsking);
  button.lastChild.textContent = isAsking ? "Sure?" : `${foundSecrets.length} found`;
}

function pressResetButton(button) {
  const isAsking = button.classList.contains("asking");
  if (isAsking) resetSecrets();
  updateResetButton(!isAsking && foundSecrets.length > 0);
}

addEventListener("hashchange", () => updateResetButton());

// Makes the whole site match the current settings.
function applySettings() {
  document.documentElement.classList.toggle("no-motion", !settings.motion);
  document.documentElement.classList.toggle("no-crt", !settings.crt);

  for (const button of optionList.querySelectorAll("[data-setting]")) {
    const value = settings[button.dataset.setting];
    const isSwitch = typeof value === "boolean";
    button.lastChild.textContent = isSwitch ? (value ? "On" : "Off") : value;
  }

  const isSoundOn = settings.music || settings.effects;
  muteButton.innerHTML = pixelArt(isSoundOn ? "soundOn" : "soundOff");
  muteButton.title = isSoundOn ? "Mute" : "Sound on";
  muteButton.setAttribute("aria-label", isSoundOn ? "Mute all sound" : "Turn sound on");
  drawPixelArt();

  updateSound();
  drawBackground();
}

function changeSettings(changes) {
  Object.assign(settings, changes);
  save("settings", settings);
  applySettings();
}

function nextTable() {
  const tables = Object.keys(TABLE_COLORS);
  return tables[(tables.indexOf(settings.table) + 1) % tables.length];
}

optionList.addEventListener("click", (event) => {
  const setting = event.target.closest("[data-setting]")?.dataset.setting;
  if (setting === "table") {
    changeSettings({ table: nextTable() });
  } else if (setting) {
    changeSettings({ [setting]: !settings[setting] });
  } else if (event.target.closest("#reset-secrets")) {
    pressResetButton(event.target.closest("#reset-secrets"));
  } else if (event.target.closest("a")) {
    changeSettings({ music: false }); // so two songs don't play at once
  }
});

muteButton.addEventListener("click", () => {
  const turnOn = !(settings.music || settings.effects);
  changeSettings({ music: turnOn, effects: turnOn });
});
