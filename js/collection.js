// The Collection menu, and its page with every project as a card. Picking a card
// whose info box is already open goes to that project's own page.

function renderCollectionCard(project, index) {
  return `
    <button class="joker ${project.rarity.toLowerCase()}" data-project="${escapeHtml(project.id)}"
      aria-label="${escapeHtml(project.title)}" aria-describedby="collection-info">
      <span class="card-face" style="--index: ${index}">
        <span class="joker-art">${pixelArt(project.art)}</span>
        <span class="joker-name">${escapeHtml(project.shortName)}</span>
      </span>
    </button>`;
}

function renderCollectionInfo(project) {
  const hint = hasHover ? "Click to open" : "Tap again to open";
  return `
    <h3>${escapeHtml(project.title)}</h3>
    <p>${highlight(project.effect)}</p>
    <ul class="tags">${renderList(project.tags, (tag) => `<li>${escapeHtml(tag)}</li>`)}</ul>
    <b class="${project.rarity.toLowerCase()}">${escapeHtml(project.rarity)}</b>
    <small>${hint}</small>`;
}

function setUpCollection() {
  document.getElementById("project-count").textContent = `${CONTENT.projects.length} cards`;
  document.getElementById("deck-count").textContent = `${featuredProjects.length} decks`;
  document.getElementById("skill-count").textContent = `${CONTENT.skills.length} cards`;

  const list = document.getElementById("collection-list");
  list.innerHTML = renderList(CONTENT.projects, renderCollectionCard);
  document.getElementById("collection-hint").textContent = hasHover
    ? "Hover over a card to see what it does, and click to open it. Drag to move it."
    : "Tap a card to see what it does, and again to open it. Hold and drag to move it.";

  const hideInfo = connectInfoBox(
    list,
    document.getElementById("collection-info"),
    (card) => renderCollectionInfo(findProject(card.dataset.project)),
    (card) => openProject(card.dataset.project),
  );
  makeDraggable(list, hideInfo);
  makeTiltable(list);
}
