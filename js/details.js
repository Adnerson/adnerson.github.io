// One project's own page: pictures, longer text and a table of facts.

const projectDetails = document.getElementById("project-details");
const pictureViewer = document.getElementById("picture-viewer");

function renderPictures(pictures) {
  if (!pictures.length) return "";
  const thumbnails = renderList(
    pictures,
    ([file, caption], i) => `
      <button class="thumbnail" data-picture="${i}" aria-label="${escapeHtml(caption)}">
        <img src="${escapeHtml(file)}" alt="">
      </button>`,
  );
  return `
    <div class="pictures">
      <button id="main-picture" aria-label="Show the picture at full size"><img></button>
      <p id="picture-caption" aria-live="polite"></p>
      ${pictures.length > 1 ? `<div class="thumbnails">${thumbnails}</div>` : ""}
    </div>`;
}

function renderDetails(project) {
  const facts = renderList(
    project.facts,
    ([label, value]) => `<dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd>`,
  );
  const paragraphs = renderList([project.text, ...project.details], (text) => `<p>${escapeHtml(text)}</p>`);
  const reward = project.reward ? `<div class="reward">${escapeHtml(project.reward)}</div>` : "";
  const chip = `<div class="poker-chip ${project.color}">${pixelArt(project.art)}</div>`;
  return `
    ${renderPictures(project.pictures) || chip}
    <div class="about-project">
      ${paragraphs}
      <dl>${facts}</dl>
      <ul class="tags">${renderList(project.tags, (tag) => `<li>${escapeHtml(tag)}</li>`)}</ul>
      ${reward}
      ${linkRow(project.links, project.color)}
    </div>`;
}

function showPicture(project, index) {
  const [file, caption] = project.pictures[index];
  const image = document.querySelector("#main-picture img");
  image.src = file;
  image.alt = caption;
  document.getElementById("picture-caption").textContent = caption;
  for (const thumbnail of projectDetails.querySelectorAll(".thumbnail")) {
    thumbnail.setAttribute("aria-pressed", thumbnail.dataset.picture === String(index));
  }
}

function showDetails(project) {
  document.getElementById("project-title").textContent = project.title;
  projectDetails.innerHTML = renderDetails(project);
  projectDetails.classList.toggle("with-pictures", project.pictures.length > 0);
  if (project.pictures.length) showPicture(project, 0);
  drawPixelArt();
}

projectDetails.addEventListener("click", (event) => {
  const thumbnail = event.target.closest(".thumbnail");
  if (thumbnail) {
    showPicture(lastProject, Number(thumbnail.dataset.picture));
    playEffect("moveCard");
  }
  if (event.target.closest("#main-picture")) {
    const { src, alt } = document.querySelector("#main-picture img");
    pictureViewer.innerHTML = `<button class="button orange">Close</button><img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}">`;
    pictureViewer.showModal();
    playEffect("pickCard");
  }
});

// A click anywhere closes the big picture
pictureViewer.addEventListener("click", () => pictureViewer.close());
// Leaving the page with the browser's back button closes it too
addEventListener("hashchange", () => pictureViewer.close());
