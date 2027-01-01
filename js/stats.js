// Counts what the visitor does on the site, and shows it on the Stats page.
// The counts are kept in their own browser and are never sent anywhere.

const HAND_KINDS = 10; // how many kinds of hands there are, from "High card" to "Full name"

const stats = {
  handsPlayed: 0,
  cardsPlayed: 0,
  cardsDiscarded: 0,
  // These count each thing by name, such as { Flush: 2, Pair: 5 }
  hands: {},
  words: {},
  letters: {},
  suits: {},
  projects: {},
  ...loadSaved("stats", {}),
};

function addOne(counts, name) {
  counts[name] = (counts[name] ?? 0) + 1;
}

// --- Counting ---

// Call with a hand that has just scored, and all the cards that were played
function recordHand(hand, cards) {
  // Hands that spell a word are named after it, in quotes
  const isWord = hand.name.startsWith('"');
  addOne(stats.hands, isWord ? "Word" : hand.name);
  if (isWord) addOne(stats.words, hand.name.replaceAll('"', ""));

  for (const card of cards) {
    addOne(stats.letters, card.dataset.letter);
    addOne(stats.suits, card.dataset.suit);
  }
  stats.handsPlayed += 1;
  stats.cardsPlayed += cards.length;
  save("stats", stats);
}

function recordDiscard(cardCount) {
  stats.cardsDiscarded += cardCount;
  save("stats", stats);
}

function recordProject(project) {
  addOne(stats.projects, project.id);
  save("stats", stats);
}

// --- The Stats page ---

// The names in a list of counts, highest count first
function mostCounted(counts) {
  return Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
}

function renderStat(label, value, count) {
  const extra = count ? ` <small>(${count})</small>` : "";
  return `<div class="stat"><dt>${label}</dt><dd>${escapeHtml(value)}${extra}</dd></div>`;
}

function renderProgress({ label, done, total }) {
  const percent = Math.floor((done / total) * 100);
  return `
    <div class="stat">
      <dt>${label}</dt>
      <dd class="progress" style="--percent: ${percent}%">${percent}% <small>(${done}/${total})</small></dd>
    </div>`;
}

// Everything that can be completed
function findProgress() {
  const secrets = CONTENT.secrets.filter((secret) => !secret.hidden || isFound(secret));
  // A hidden secret's word isn't counted until it's found, or the total would give it away
  const hiddenWords = CONTENT.secrets
    .filter((secret) => secret.hidden && !isFound(secret))
    .map((secret) => secret.hand.toUpperCase());

  return [
    {
      label: "Projects opened",
      done: CONTENT.projects.filter((project) => stats.projects[project.id]).length,
      total: CONTENT.projects.length,
    },
    { label: "Secret cards", done: secrets.filter(isFound).length, total: secrets.length },
    { label: "Kinds of hands", done: Object.keys(stats.hands).length, total: HAND_KINDS },
    {
      label: "Words spelled",
      done: Object.keys(stats.words).length,
      total: [...WORDS].filter((word) => !hiddenWords.includes(word)).length,
    },
  ];
}

function updateStats() {
  const [topHand] = mostCounted(stats.hands);
  const [topWord] = mostCounted(stats.words);
  document.getElementById("stat-list").innerHTML =
    renderStat("Best hand", bestScore) +
    renderStat("Hands played", stats.handsPlayed) +
    renderStat("Most played hand", topHand ?? "None yet", stats.hands[topHand]) +
    renderStat("Favorite word", topWord ?? "None yet", stats.words[topWord]) +
    renderStat("Cards played", stats.cardsPlayed) +
    renderStat("Cards discarded", stats.cardsDiscarded);

  const progress = findProgress();
  const overall = {
    label: "Progress",
    done: progress.reduce((sum, { done }) => sum + done, 0),
    total: progress.reduce((sum, { total }) => sum + total, 0),
  };
  document.getElementById("progress-list").innerHTML = renderList([overall, ...progress], renderProgress);
}

function setUpStats() {
  updateStats();
  addEventListener("hashchange", updateStats);
}
