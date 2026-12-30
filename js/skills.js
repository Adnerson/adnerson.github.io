// The Skills page: a table of cards that can be dragged into any order.

const SKILL_COLORS = {
  Hardware: "red",
  Code: "blue",
  Tools: "orange",
  Theory: "green",
};

function skillColor(skill) {
  return SKILL_COLORS[skill.type] ?? "grey";
}

function renderSkill(skill, index) {
  const type = `<span class="skill-type">${escapeHtml(skill.type)}</span>`;
  return `
    <button class="skill ${skillColor(skill)}" data-skill="${index}" aria-describedby="skill-info">
      <span class="card-face" style="--index: ${index}">
        ${type}
        ${pixelArt(skill.art)}
        <span class="skill-name">${escapeHtml(skill.name)}</span>
        ${type}
      </span>
    </button>`;
}

function renderSkillInfo(skill) {
  return `
    <h3>${escapeHtml(skill.name)}</h3>
    <p>${highlight(skill.text)}</p>
    <b class="${skillColor(skill)}">${escapeHtml(skill.type)}</b>`;
}

// --- Starting it ---

function setUpSkills() {
  const list = document.getElementById("skill-list");
  list.innerHTML = renderList(CONTENT.skills, renderSkill);
  document.getElementById("skill-hint").textContent = hasHover
    ? "Hover over a card to read about it. Drag to move it."
    : "Tap a card to read about it. Hold and drag to move it.";

  const hideInfo = connectInfoBox(list, document.getElementById("skill-info"), (card) =>
    renderSkillInfo(CONTENT.skills[card.dataset.skill]),
  );
  makeDraggable(list, hideInfo);
  makeTiltable(list);
}
