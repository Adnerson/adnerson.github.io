// Fills the page with the text from content.js, and switches between
// the menu and all the other pages.

// --- Building the HTML ---

// Makes text safe to put inside HTML
function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);
}

// Joins the HTML made for each item in a list
function renderList(items, renderItem) {
  return items.map(renderItem).join("");
}

function linkButton(label, url, color) {
  return `<a class="button ${color}" href="${escapeHtml(url)}" target="_blank" rel="noopener">${escapeHtml(label)}</a>`;
}

function linkRow(links, color) {
  if (!links.length) return "";
  return `<div class="button-row">${renderList(links, ([label, url]) => linkButton(label, url, color))}</div>`;
}

// Used for both Experience and Education
function renderHistory(title, entries) {
  if (!entries.length) return "";
  const rows = renderList(entries, (entry) => {
    const details = [entry.place, entry.note].filter(Boolean).join(". ");
    return `
      <li>
        <time>${escapeHtml(entry.when)}</time>
        <div>${escapeHtml(entry.role)}<small>${escapeHtml(details)}</small></div>
      </li>`;
  });
  return `<h3>${title}</h3><ul class="history">${rows}</ul>`;
}

function renderAbout() {
  const name = escapeHtml(CONTENT.name);
  const portrait = CONTENT.photo
    ? `<div class="poker-chip portrait"><img src="${escapeHtml(CONTENT.photo)}" alt="Portrait of ${name}"></div>`
    : "";
  const paragraphs = renderList(CONTENT.about, (text) => `<p>${escapeHtml(text)}</p>`);
  return `
    <div>${portrait}${paragraphs}</div>
    <div>${renderHistory("Experience", CONTENT.experience)}${renderHistory("Education", CONTENT.education)}</div>`;
}

// The logo buttons in the corner of the menu
function renderContact() {
  const { github, linkedin, email } = CONTENT.contact;
  const entry = (name, url) =>
    url
      ? `<a class="${name.toLowerCase()}" href="${escapeHtml(url)}" target="_blank" rel="noopener" aria-label="${name}" title="${name}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${LOGOS[name]}"/></svg>
        </a>`
      : "";
  return entry("GitHub", github) + entry("LinkedIn", linkedin) + entry("Email", email && `mailto:${email}`);
}

function renderContent() {
  document.getElementById("name").textContent = CONTENT.name;
  document.getElementById("tagline").textContent = CONTENT.tagline;
  document.getElementById("see-all").textContent = `See all ${CONTENT.projects.length} projects`;
  document.getElementById("about-content").innerHTML = renderAbout();
  document.getElementById("contact-links").innerHTML = renderContact();

  const profileButton = document.getElementById("profile-button");
  if (CONTENT.photo) {
    profileButton.innerHTML = `<img src="${escapeHtml(CONTENT.photo)}" alt=""><span>${escapeHtml(CONTENT.name)}</span>`;
  } else {
    profileButton.hidden = true;
  }
}

// --- Moving between pages ---
// The page shown follows the end of the address: #projects, #about and so on.
// One project's own page is #project/ and then its id.

let lastMenuButton = null; // gets the focus back when the visitor returns to the menu
let currentPage = "home"; // the id of the page on screen
let lastProject = null; // the project whose page is open, if any

// Where Back goes from each page. Opening a page from a different one changes
// this. Pages that aren't here go back to the menu.
const backPages = {
  "all-projects": "collection",
  secrets: "collection",
  stats: "collection",
  "card-stats": "collection",
  project: "all-projects",
};

function findProject(id) {
  return CONTENT.projects.find((project) => project.id === id);
}

function openProject(id) {
  backPages.project = currentPage;
  location.hash = `project/${id}`;
}

function openPage(name) {
  backPages[name] = currentPage;
  location.hash = name;
}

function goBack() {
  location.hash = backPages[currentPage] ?? "home";
}

function showCurrentPage() {
  const [name, id] = location.hash.slice(1).split("/");
  const isPage = [...document.querySelectorAll("section.page")].some((page) => page.id === name);
  let current = isPage ? name : "home";

  lastProject = current === "project" ? findProject(id) : null;
  if (lastProject) {
    showDetails(lastProject);
    recordProject(lastProject);
  } else if (current === "project") {
    current = "all-projects"; // the address has an unknown id
  }

  for (const page of document.querySelectorAll(".page")) {
    page.hidden = page.id !== current;
  }
  document.getElementById("options-button").hidden = current === "options";
  scrollTo(0, 0);
  currentPage = current;
}

addEventListener("hashchange", () => {
  const closedProject = lastProject;
  const closedPage = currentPage;
  showCurrentPage();

  // Back from a project, return to its place in the list
  const listButton =
    closedProject && document.querySelector(`#${currentPage} [data-project="${closedProject.id}"]`);
  if (listButton) {
    listButton.scrollIntoView({ block: "center" });
    listButton.focus({ preventScroll: true });
    return;
  }

  // Back from any other page, return to the button that opened it
  const openingButton =
    currentPage === "home"
      ? lastMenuButton
      : document.querySelector(`#${currentPage} [data-page="${closedPage}"]`);
  const focusTarget = openingButton ?? document.querySelector(`#${currentPage} h2`);
  focusTarget?.focus({ preventScroll: true });
});

document.addEventListener("click", (event) => {
  const menuButton = event.target.closest("[data-page]");
  if (menuButton) {
    if (!menuButton.closest("section, #unlock-notice")) lastMenuButton = menuButton;
    openPage(menuButton.dataset.page);
  }
  const detailsButton = event.target.closest(".details-button");
  if (detailsButton) openProject(detailsButton.dataset.project);
  if (event.target.closest(".back")) goBack();
});

addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || document.getElementById("home").hidden === false) return;
  if (document.getElementById("picture-viewer").open) return; // Escape only closes the picture
  playEffect("cancel");
  goBack();
});
