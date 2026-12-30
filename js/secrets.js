// The secret cards in the Collection. They lie face down until the visitor
// plays the right hand on the menu. content.js lists them.

const secretList = document.getElementById("secret-list");
const collectionButton = document.querySelector('nav [data-page="collection"]');
const unlockNotice = document.getElementById("unlock-notice");
const NOTICE_TIME = 6000; // milliseconds the notice stays on screen

let foundSecrets = loadSaved("secrets", []); // the hands that have unlocked a card
let noticeTimer = null;

function isFound(secret) {
  return foundSecrets.includes(secret.hand);
}

// --- Showing the cards ---

function renderSecretFace(secret, index) {
  const face = isFound(secret)
    ? `<span class="joker-art">${pixelArt(secret.art)}</span>
       <span class="joker-name">${escapeHtml(secret.name)}</span>`
    : `<span class="card-back">?</span>`;
  return `<span class="card-face" style="--index: ${index}">${face}</span>`;
}

function renderSecretInfo(secret) {
  if (!isFound(secret)) {
    return `<h3>Locked</h3><p>${highlight(secret.hint)}</p><b class="grey">Secret</b>`;
  }
  return `<h3>${escapeHtml(secret.name)}</h3><p>${highlight(secret.effect)}</p><b class="secret">Secret</b>`;
}

// Turns over the cards that have been found
function updateSecrets() {
  for (const card of secretList.children) {
    const index = Number(card.dataset.secret);
    const secret = CONTENT.secrets[index];
    card.className = isFound(secret) ? "joker secret" : "joker locked";
    card.hidden = secret.hidden && !isFound(secret);
    card.setAttribute("aria-label", isFound(secret) ? secret.name : "Locked card");
    card.innerHTML = renderSecretFace(secret, index);
  }
  drawPixelArt();

  const known = CONTENT.secrets.filter((secret) => !secret.hidden || isFound(secret));
  const total = known.length;
  const found = known.filter(isFound).length;
  document.getElementById("secret-hint").textContent =
    found === total
      ? `You found all ${total}. Nice hands!`
      : `Found ${found} of ${total}. Play the right hands on the menu to turn over the rest.`;
}

// The "!" on the menu's Collection button
function setBadge(isVisible) {
  collectionButton.classList.toggle("has-badge", isVisible);
  save("unseenSecret", isVisible);
}

// --- Unlocking ---

// Call with the name of every hand that scores, such as "Flush" or "yam"
function unlockSecret(handName) {
  const secret = CONTENT.secrets.find(({ hand }) => hand === handName);
  if (!secret || isFound(secret)) return;

  foundSecrets = [...foundSecrets, secret.hand];
  save("secrets", foundSecrets);
  updateSecrets();
  setBadge(true);

  unlockNotice.innerHTML = `${pixelArt(secret.art)}<span>Secret card found: ${escapeHtml(secret.name)}</span>`;
  drawPixelArt();
  unlockNotice.classList.add("visible");
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(hideNotice, NOTICE_TIME);
  playEffect("unlock", { delay: 0.5 });
}

// Turns every secret card face down again
function resetSecrets() {
  foundSecrets = [];
  save("secrets", foundSecrets);
  updateSecrets();
  setBadge(false);
  hideNotice();
}

function hideNotice() {
  unlockNotice.classList.remove("visible");
}

// --- Starting it ---

function setUpSecrets() {
  secretList.innerHTML = renderList(
    CONTENT.secrets,
    (_, index) => `<button data-secret="${index}" aria-describedby="secret-info"></button>`,
  );
  updateSecrets();
  setBadge(loadSaved("unseenSecret", false));

  const hideInfo = connectInfoBox(secretList, document.getElementById("secret-info"), (card) =>
    renderSecretInfo(CONTENT.secrets[card.dataset.secret]),
  );
  makeDraggable(secretList, hideInfo);
  makeTiltable(secretList);

  // The notice goes straight to the secret cards, which are below the projects
  unlockNotice.addEventListener("click", () => {
    addEventListener("hashchange", () => secretList.scrollIntoView({ block: "center" }), { once: true });
  });

  addEventListener("hashchange", () => {
    hideNotice();
    if (location.hash === "#collection") setBadge(false);
  });
}
