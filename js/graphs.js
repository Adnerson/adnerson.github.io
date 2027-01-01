// The Card stats page: bar graphs with a card on top of each bar.
// The first graph is about the projects. The rest use the counts in stats.js.

const MOST_BARS = 10; // small screens show fewer, see "Card stats" in style.css

// The cards for each kind of hand: a picture, or letters that make that hand
const HAND_CARDS = {
  Word: { text: "AZ" },
  "High card": { text: "A" },
  Pair: { text: "AA" },
  "Two pair": { text: "AALL" },
  "Three of a kind": { text: "AAA" },
  Flush: { art: "hearts" },
  "Full house": { art: "house" },
  "Four of a kind": { text: "AAAA" },
  "Five of a kind": { text: "AAAAA" },
  "Full name": { art: "dealer" },
};

// Tools without a picture get their first letter
const TOOL_ART = {
  KiCad: "board",
  Altium: "blocks",
  RF: "antenna",
  Power: "bolt",
  Flutter: "phone",
  VHDL: "chip",
  CocoTB: "flask",
  Python: "snake",
  DSP: "wave",
};

// Each graph has a tab, a line that says what it counts, the counts themselves,
// and a function that returns the label and card for one of the names in them.
const GRAPHS = [
  {
    tab: "Tools",
    legend: "Projects that use this",
    getCounts: countTools,
    getCard: (tool) => ({ label: tool, art: TOOL_ART[tool], text: tool[0] }),
  },
  {
    tab: "Projects",
    legend: "Times you opened this project",
    empty: "Open a project to start this graph.",
    getCounts: () => stats.projects,
    getCard(id) {
      const project = findProject(id);
      return { label: project.shortName, art: project.art };
    },
  },
  {
    tab: "Hands",
    legend: "Times you played this hand",
    empty: "Play a hand on the menu to start this graph.",
    getCounts: () => stats.hands,
    getCard: (hand) => ({ label: hand, ...HAND_CARDS[hand] }),
  },
  {
    tab: "Words",
    legend: "Times you spelled this word",
    empty: "Spell a word on the menu to start this graph.",
    getCounts: () => stats.words,
    getCard: (word) => ({ label: word, text: word.toUpperCase() }),
  },
  {
    tab: "Letters",
    legend: "Times you played this letter",
    empty: "Play a hand on the menu to start this graph.",
    getCounts: () => stats.letters,
    getCard: (letter) => ({ label: letter, text: letter }),
  },
  {
    tab: "Suits",
    legend: "Cards you played in this suit",
    empty: "Play a hand on the menu to start this graph.",
    getCounts: () => stats.suits,
    getCard: (suit) => ({ label: suit, art: suit }),
  },
];

const graphTabs = document.getElementById("graph-tabs");
const graphBars = document.getElementById("graph-bars");
let currentGraph = 0;

// Counts how many projects have each tag
function countTools() {
  const counts = {};
  for (const project of CONTENT.projects) {
    for (const tag of project.tags) addOne(counts, tag);
  }
  return counts;
}

function renderBar({ label, art, text }, count, highest, index) {
  const face = art ? pixelArt(art) : `<b style="--length: ${text.length}">${escapeHtml(text)}</b>`;
  return `
    <li>
      <span class="bar-card" aria-hidden="true"><span class="card-face" style="--index: ${index}">${face}</span></span>
      <span class="bar-count">${count}</span>
      <span class="bar" style="--share: ${count / highest}"></span>
      <span class="bar-label">${escapeHtml(label)}</span>
    </li>`;
}

function showGraph(index) {
  currentGraph = index;
  [...graphTabs.children].forEach((tab, i) => tab.setAttribute("aria-pressed", i === index));

  const { legend, empty, getCounts, getCard } = GRAPHS[index];
  const counts = getCounts();
  const names = mostCounted(counts).slice(0, MOST_BARS);
  const highest = counts[names[0]];

  const legendElement = document.getElementById("graph-legend");
  legendElement.textContent = names.length ? legend : empty;
  legendElement.classList.toggle("empty", !names.length);
  graphBars.innerHTML = renderList(names, (name) =>
    renderBar(getCard(name), counts[name], highest, names.indexOf(name)),
  );
  drawPixelArt();
}

function setUpGraphs() {
  graphTabs.innerHTML = renderList(GRAPHS, ({ tab }) => `<button class="button red">${tab}</button>`);
  graphTabs.addEventListener("click", (event) => {
    const tab = event.target.closest("button");
    if (tab) showGraph([...graphTabs.children].indexOf(tab));
  });
  showGraph(currentGraph);
  addEventListener("hashchange", () => showGraph(currentGraph));
}
