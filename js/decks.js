// The Projects page: each featured project is a deck, shown one at a time.
// The arrows, the pips, the arrow keys and swiping all change the deck.

const deckList = document.getElementById("deck-list");
const deckPips = document.getElementById("deck-pips");
const openDeckButton = document.getElementById("open-deck");
const SWIPE_DISTANCE = 45; // pixels a finger has to move sideways

const featuredProjects = CONTENT.projects.filter((project) => project.featured);
let currentDeck = 0;

function renderDeck(project) {
  const { color, pattern } = project.deck ?? { color: "#0b7fd0", pattern: "stripes" };
  const reward = project.reward ? `<div class="reward">${escapeHtml(project.reward)}</div>` : "";
  return `
    <article class="deck-slide">
      <div class="deck" style="--color: ${escapeHtml(color)}">
        <div class="deck-back ${escapeHtml(pattern)}"><span>${pixelArt(project.art)}</span></div>
      </div>
      <div class="deck-info">
        <h3>${escapeHtml(project.title)}</h3>
        <p>${escapeHtml(project.text)}</p>
        ${reward}
        <ul class="tags">${renderList(project.tags, (tag) => `<li>${escapeHtml(tag)}</li>`)}</ul>
      </div>
    </article>`;
}

// The small coloured buttons that jump straight to a deck
function renderPip(project, index) {
  const color = project.deck?.color ?? "#0b7fd0";
  return `<button data-deck="${index}" style="--color: ${escapeHtml(color)}" aria-label="${escapeHtml(project.title)}"></button>`;
}

function showDeck(index) {
  const count = featuredProjects.length;
  const slideFrom = index < currentDeck ? "from-left" : "from-right";
  currentDeck = (index + count) % count; // after the last deck comes the first

  // All decks stay in the page, on top of each other, so its height never changes
  [...deckList.children].forEach((slide, i) => {
    slide.className = i === currentDeck ? `deck-slide current ${slideFrom}` : "deck-slide";
  });
  [...deckPips.children].forEach((pip, i) => pip.setAttribute("aria-current", i === currentDeck));

  const project = featuredProjects[currentDeck];
  openDeckButton.dataset.project = project.id;
  openDeckButton.setAttribute("aria-label", `Open ${project.title}`);
}

function changeDeck(index) {
  showDeck(index);
  playEffect("changeDeck");
  document.getElementById("deck-status").textContent =
    `${featuredProjects[currentDeck].title}, ${currentDeck + 1} of ${featuredProjects.length}`;
}

function setUpDecks() {
  deckList.innerHTML = renderList(featuredProjects, renderDeck);
  deckPips.innerHTML = renderList(featuredProjects, renderPip);
  showDeck(0);

  document.getElementById("previous-deck").addEventListener("click", () => changeDeck(currentDeck - 1));
  document.getElementById("next-deck").addEventListener("click", () => changeDeck(currentDeck + 1));

  deckPips.addEventListener("click", (event) => {
    const pip = event.target.closest("[data-deck]");
    if (pip) changeDeck(Number(pip.dataset.deck));
  });

  // Clicking the deck itself does the same as the button below it
  deckList.addEventListener("click", (event) => {
    if (event.target.closest(".deck")) openDeckButton.click();
  });

  addEventListener("keydown", (event) => {
    if (document.getElementById("projects").hidden || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowLeft") changeDeck(currentDeck - 1);
    if (event.key === "ArrowRight") changeDeck(currentDeck + 1);
  });

  let touchStart = null;
  deckList.addEventListener("touchstart", (event) => (touchStart = event.touches[0]), { passive: true });
  deckList.addEventListener("touchend", (event) => {
    const touch = event.changedTouches[0];
    const sideways = touch.clientX - touchStart.clientX;
    const upDown = touch.clientY - touchStart.clientY;
    if (Math.abs(sideways) < SWIPE_DISTANCE || Math.abs(sideways) < Math.abs(upDown) * 1.5) return;
    changeDeck(currentDeck + (sideways < 0 ? 1 : -1));
  });
}
